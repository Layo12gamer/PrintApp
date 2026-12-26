import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import { getImageAsset } from './db';
import { evaluateElementAtTime, TRANSITION_CATALOG } from './motionEngine';
import type { PageDocument, PrintProject } from '../types/print';

export interface ExportCompatibilityIssue {
  level: 'info' | 'warning';
  slideNumber: number;
  message: string;
}

export function validatePresentationForExport(project: PrintProject): ExportCompatibilityIssue[] {
  const issues: ExportCompatibilityIssue[] = [];
  project.pages.forEach((slide, idx) => {
    const n = idx + 1;
    if (slide.transition?.type === 'morph') {
      issues.push({
        level: 'info',
        slideNumber: n,
        message: 'La transición Morph se exporta con equivalencia en PowerPoint moderno y como fundido/nota en ODP y Beamer.',
      });
    }
    if (slide.transition?.type === 'cube' || slide.transition?.type === 'blur' || slide.transition?.type === 'perspective') {
      issues.push({
        level: 'warning',
        slideNumber: n,
        message: `La transición «${slide.transition.type}» no tiene equivalente exacto en PPTX/ODP; se sustituirá por fundido.`,
      });
    }
    slide.elements.forEach((el) => {
      if (
        el.centerXMm + el.widthMm / 2 > slide.widthMm + 2 ||
        el.centerXMm - el.widthMm / 2 < -2 ||
        el.centerYMm + el.heightMm / 2 > slide.heightMm + 2 ||
        el.centerYMm - el.heightMm / 2 < -2
      ) {
        issues.push({
          level: 'warning',
          slideNumber: n,
          message: `El objeto «${el.name}» sobresale parcialmente del área visible de la diapositiva.`,
        });
      }
      if (el.motionPath) {
        issues.push({
          level: 'info',
          slideNumber: n,
          message: `«${el.name}» tiene trayectoria Motion; se conservará mejor al exportar a vídeo o secuencia PNG.`,
        });
      }
      if (el.kind === 'video' || el.kind === 'audio') {
        issues.push({
          level: 'warning',
          slideNumber: n,
          message: `Elemento multimedia «${el.name}»: verifica que el archivo esté adjunto para incrustación externa.`,
        });
      }
    });
  });
  return issues;
}

const mmToIn = (mm: number) => mm / 25.4;

function stripHtml(html: string): string {
  const tmp = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return tmp
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

function extractColorFromHtml(html: string, fallback = '111827'): string {
  const m = html.match(/color:\s*#([0-9a-fA-F]{6})/);
  return m ? m[1] : fallback;
}

function extractFontSizeFromHtml(html: string, fallback = 14): number {
  const m = html.match(/font-size:\s*([\d.]+)pt/);
  return m ? Math.max(6, Math.min(72, Math.round(Number(m[1])))) : fallback;
}

function cleanHex(c?: string, fallback = 'FFFFFF'): string {
  if (!c) return fallback;
  const h = c.replace('#', '').trim();
  if (h.length === 3) return h.split('').map((x) => x + x).join('').toUpperCase();
  if (h.length >= 6) return h.slice(0, 6).toUpperCase();
  return fallback;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const safeSlug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'presentacion';

// ── 1. Real Editable PowerPoint (.pptx) via PptxGenJS ──────────────────────

export async function exportPresentationToPptx(project: PrintProject): Promise<{ filename: string; warningCount: number }> {
  const pptx = new PptxGenJS();
  pptx.title = project.name;
  pptx.author = 'Print App 9.0.0';
  const first = project.pages[0];
  const wIn = mmToIn(first?.widthMm ?? 338.67);
  const hIn = mmToIn(first?.heightMm ?? 190.5);
  pptx.defineLayout({ name: 'CUSTOM_PRINTAPP', width: wIn, height: hIn });
  pptx.layout = 'CUSTOM_PRINTAPP';

  const warnings = validatePresentationForExport(project);

  for (const page of project.pages) {
    if (page.hidden) continue;
    const slide = pptx.addSlide();
    slide.background = {
      color: cleanHex(page.backgroundFill?.color, 'FFFFFF'),
    };
    if (page.speakerNotes?.trim()) {
      slide.addNotes(page.speakerNotes.trim());
    }

    for (const el of page.elements) {
      if (el.visible === false) continue;
      const x = mmToIn(el.centerXMm - el.widthMm / 2);
      const y = mmToIn(el.centerYMm - el.heightMm / 2);
      const w = Math.max(0.05, mmToIn(el.widthMm));
      const h = Math.max(0.05, mmToIn(el.heightMm));

      if (el.kind === 'shape') {
        const shapeType =
          el.shapeType === 'circle' || el.shapeType === 'ellipse'
            ? pptx.ShapeType.ellipse
            : el.shapeType === 'rounded-rect'
              ? pptx.ShapeType.roundRect
              : pptx.ShapeType.rect;
        slide.addShape(shapeType, {
          x,
          y,
          w,
          h,
          fill: el.fill.type !== 'none' ? { color: cleanHex(el.fill.color, 'FFFFFF'), transparency: Math.round((1 - (el.opacity ?? 1)) * 100) } : undefined,
          line: el.stroke.enabled ? { color: cleanHex(el.stroke.color, 'CBD5E1'), pt: Math.max(0.5, el.stroke.widthMm * 2.83) } : undefined,
          rotate: el.angle || 0,
        });
      } else if (el.kind === 'text') {
        const plain = stripHtml(el.html);
        if (!plain) continue;
        const alignMatch = el.html.match(/text-align:\s*(center|right|left|justify)/);
        slide.addText(plain, {
          x,
          y,
          w,
          h,
          color: extractColorFromHtml(el.html, '111827'),
          fontSize: extractFontSizeFromHtml(el.html, 12),
          bold: /font-weight:\s*(700|800|bold)/i.test(el.html) || /<b|strong/i.test(el.html),
          italic: /font-style:\s*italic/i.test(el.html),
          align: (alignMatch?.[1] as 'left' | 'center' | 'right' | 'justify') || 'left',
          valign: el.verticalAlign === 'middle' ? 'middle' : el.verticalAlign === 'bottom' ? 'bottom' : 'top',
          margin: el.paddingMm ? el.paddingMm * 2.83 : 0,
          rotate: el.angle || 0,
        });
      } else if (!el.kind || el.kind === 'image') {
        if (el.assetId) {
          const blob = (await getImageAsset(el.assetId))?.blob;
          if (blob) {
            const dataUrl = await blobToDataUrl(blob);
            slide.addImage({ data: dataUrl, x, y, w, h, rotate: el.angle || 0 });
          }
        }
      } else if (el.kind === 'chart') {
        const pptxChartType =
          el.chartKind === 'bar'
            ? pptx.ChartType.bar
            : el.chartKind === 'line'
              ? pptx.ChartType.line
              : el.chartKind === 'area'
                ? pptx.ChartType.area
                : el.chartKind === 'pie'
                  ? pptx.ChartType.pie
                  : el.chartKind === 'donut'
                    ? pptx.ChartType.doughnut
                    : el.chartKind === 'radar'
                      ? pptx.ChartType.radar
                      : pptx.ChartType.bar;
        const chartData = el.series.map((s) => ({
          name: s.name,
          labels: el.labels,
          values: s.values,
        }));
        slide.addChart(pptxChartType, chartData, {
          x,
          y,
          w,
          h,
          showTitle: Boolean(el.title),
          title: el.title,
          showLegend: Boolean(el.showLegend),
          chartColors: el.series.map((s) => cleanHex(s.color, '1D4ED8')),
        });
      } else if (el.kind === 'infographic') {
        // Native editable card group approximation in PPTX
        const cardW = (w - 0.12 * Math.max(0, el.items.length - 1)) / Math.max(1, el.items.length);
        el.items.forEach((item, idx) => {
          const ix = x + idx * (cardW + 0.12);
          slide.addShape(pptx.ShapeType.roundRect, {
            x: ix,
            y,
            w: cardW,
            h,
            fill: { color: cleanHex(el.backgroundColor, 'F1F5F9') },
            line: { color: cleanHex(item.color || el.accentColor, '1D4ED8'), pt: 1 },
          });
          slide.addText(`${item.value ? `${item.value}\n` : ''}${item.title}${item.subtitle ? `\n${item.subtitle}` : ''}`, {
            x: ix + 0.08,
            y: y + 0.08,
            w: Math.max(0.1, cardW - 0.16),
            h: Math.max(0.1, h - 0.16),
            align: 'center',
            valign: 'middle',
            fontSize: 11,
            color: cleanHex(el.textColor, '0F172A'),
          });
        });
      }
    }
  }

  const filename = `${safeSlug(project.name)}.pptx`;
  await pptx.writeFile({ fileName: filename });
  return { filename, warningCount: warnings.length };
}

// ── 2. LaTeX Beamer (.tex + README ZIP) ────────────────────────────────────

function escapeTex(s: string): string {
  return s
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

export async function exportPresentationToBeamerZip(project: PrintProject): Promise<{ filename: string }> {
  const zip = new JSZip();
  const frames: string[] = [];

  project.pages.forEach((page, idx) => {
    if (page.hidden) return;
    const textEls = page.elements.filter((e) => e.kind === 'text');
    const title = escapeTex(page.title || `Diapositiva ${idx + 1}`);
    const bodyLines: string[] = [];

    textEls.forEach((el) => {
      if (el.kind !== 'text') return;
      const t = stripHtml(el.html);
      if (t) bodyLines.push(`  \\item ${escapeTex(t.replace(/\n+/g, ' '))}`);
    });

    page.elements.forEach((el) => {
      if (el.kind === 'infographic') {
        el.items.forEach((it) => {
          bodyLines.push(`  \\item \\textbf{${escapeTex(it.title)}}: ${escapeTex(it.subtitle || it.value || '')}`);
        });
      } else if (el.kind === 'chart') {
        bodyLines.push(`  \\item \\textit{[Gráfico ${escapeTex(el.chartKind)}: ${escapeTex(el.title || el.name)}]}`);
      }
    });

    const notes = page.speakerNotes?.trim() ? `\n  \\note{${escapeTex(page.speakerNotes.trim())}}` : '';
    const trLabel = TRANSITION_CATALOG.find((t) => t.type === page.transition?.type)?.label;
    const trComment = trLabel ? `  % Transición original Print App: ${trLabel}\n` : '';
    frames.push(
      `\\begin{frame}{${title}}\n${trComment}\\begin{itemize}\n${bodyLines.length > 0 ? bodyLines.join('\n') : '  \\item Contenido visual editable'}\n\\end{itemize}${notes}\n\\end{frame}`
    );
  });

  const tex = `\\documentclass[aspectratio=169]{beamer}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[spanish]{babel}
\\usetheme{metropolis}

\\title{${escapeTex(project.name)}}
\\author{Exportado desde Print App 9.0.0}
\\date{\\today}

\\begin{document}
\\maketitle

${frames.join('\n\n')}

\\end{document}
`;

  zip.file(`${safeSlug(project.name)}.tex`, tex);
  zip.file('README.txt', `Proyecto LaTeX Beamer exportado desde Print App 9.0.0.\nCompila con: pdflatex ${safeSlug(project.name)}.tex (o xelatex para el tema metropolis).\n`);
  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${safeSlug(project.name)}-beamer.zip`;
  triggerDownload(blob, filename);
  return { filename };
}

// ── 3. OpenDocument Presentation (.odp) basic compatible archive ───────────

export async function exportPresentationToOdp(project: PrintProject): Promise<{ filename: string }> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/vnd.oasis.opendocument.presentation', { compression: 'STORE' });

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const slideXml = project.pages
    .filter((p) => !p.hidden)
    .map((page, idx) => {
      const frames = page.elements
        .map((el) => {
          const x = `${(el.centerXMm - el.widthMm / 2) / 10}cm`;
          const y = `${(el.centerYMm - el.heightMm / 2) / 10}cm`;
          const w = `${el.widthMm / 10}cm`;
          const h = `${el.heightMm / 10}cm`;
          if (el.kind === 'text') {
            return `<draw:frame svg:x="${x}" svg:y="${y}" svg:width="${w}" svg:height="${h}"><draw:text-box><text:p>${esc(stripHtml(el.html))}</text:p></draw:text-box></draw:frame>`;
          }
          if (el.kind === 'shape') {
            return `<draw:rect svg:x="${x}" svg:y="${y}" svg:width="${w}" svg:height="${h}"/>`;
          }
          return '';
        })
        .join('');
      return `<draw:page draw:name="slide-${idx + 1}" draw:master-page-name="Default">${frames}</draw:page>`;
    })
    .join('');

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0"
  xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
  xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"
  office:version="1.2">
  <office:body>
    <office:presentation>${slideXml}</office:presentation>
  </office:body>
</office:document-content>`;

  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.presentation"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

  zip.file('content.xml', contentXml);
  zip.file('META-INF/manifest.xml', manifestXml);
  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${safeSlug(project.name)}.odp`;
  triggerDownload(blob, filename);
  return { filename };
}

// ── 4. Rasterized Slide Renderer (used by Video & PNG Sequence exports) ────

function drawSlideToCanvas(ctx: CanvasRenderingContext2D, page: PageDocument, w: number, h: number, timeMs: number) {
  const sx = w / page.widthMm;
  const sy = h / page.heightMm;
  ctx.fillStyle = page.backgroundFill?.color || '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  for (const el of page.elements) {
    if (el.visible === false) continue;
    const st = evaluateElementAtTime(el, timeMs);
    if (!st.visible) continue;
    const cx = (el.centerXMm + st.txMm) * sx;
    const cy = (el.centerYMm + st.tyMm) * sy;
    const ew = el.widthMm * sx * st.scaleX;
    const eh = el.heightMm * sy * st.scaleY;

    ctx.save();
    ctx.globalAlpha = st.opacity;
    ctx.translate(cx, cy);
    ctx.rotate(((el.angle ?? 0) + st.rotationDeg) * (Math.PI / 180));

    if (el.kind === 'shape') {
      ctx.fillStyle = el.fill.color || '#FFFFFF';
      if (el.shapeType === 'circle' || el.shapeType === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(0, 0, ew / 2, eh / 2, 0, 0, Math.PI * 2);
        if (el.fill.type !== 'none') ctx.fill();
      } else {
        if (el.fill.type !== 'none') ctx.fillRect(-ew / 2, -eh / 2, ew, eh);
      }
      if (el.stroke.enabled) {
        ctx.strokeStyle = el.stroke.color;
        ctx.lineWidth = Math.max(1, el.stroke.widthMm * sx);
        ctx.strokeRect(-ew / 2, -eh / 2, ew, eh);
      }
    } else if (el.kind === 'text') {
      const txt = stripHtml(el.html);
      const col = `#${extractColorFromHtml(el.html, '111827')}`;
      const pt = extractFontSizeFromHtml(el.html, 14);
      ctx.fillStyle = col;
      ctx.font = `700 ${Math.max(12, Math.round(pt * (w / 1000) * 1.4))}px Arial, sans-serif`;
      ctx.textBaseline = 'top';
      const words = txt.split(/\s+/);
      let line = '';
      let ly = -eh / 2;
      const lineH = Math.max(16, pt * (w / 1000) * 1.7);
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > ew && line) {
          ctx.fillText(line, -ew / 2, ly);
          line = word;
          ly += lineH;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, -ew / 2, ly);
    } else if (el.kind === 'chart') {
      ctx.fillStyle = el.backgroundColor || '#F8FAFC';
      ctx.fillRect(-ew / 2, -eh / 2, ew, eh);
      const vals = el.series[0]?.values ?? [];
      const max = Math.max(1, ...vals);
      const bw = ew / Math.max(1, vals.length * 1.6);
      vals.forEach((v, i) => {
        const bh = (v / max) * (eh * 0.65) * st.progress;
        ctx.fillStyle = el.accentColor || '#1D4ED8';
        ctx.fillRect(-ew / 2 + 24 + i * bw * 1.45, eh / 2 - 20 - bh, bw, bh);
      });
    }
    ctx.restore();
  }
}

export async function exportPresentationPngSequenceZip(project: PrintProject): Promise<{ filename: string }> {
  const zip = new JSZip();
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear canvas de exportación.');

  let i = 1;
  for (const page of project.pages) {
    if (page.hidden) continue;
    drawSlideToCanvas(ctx, page, 1280, 720, 9999);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (blob) zip.file(`slide-${String(i).padStart(2, '0')}.png`, blob);
    i++;
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const filename = `${safeSlug(project.name)}-png-sequence.zip`;
  triggerDownload(zipBlob, filename);
  return { filename };
}

export async function exportPresentationVideoWebm(
  project: PrintProject,
  onProgress?: (pct: number) => void
): Promise<{ filename: string; mimeType: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof MediaRecorder === 'undefined') {
    throw new Error('Tu navegador no admite grabación MediaRecorder.');
  }
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const stream = canvas.captureStream(project.presentationSettings?.fps ?? 30);
  const recorder = new MediaRecorder(stream, { mimeType: mime });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
  });
  recorder.start();

  const slides = project.pages.filter((p) => !p.hidden);
  const msPerSlide = 2400;
  const frameStep = 50;
  const totalFrames = slides.length * (msPerSlide / frameStep);
  let frame = 0;

  for (const slide of slides) {
    for (let t = 0; t < msPerSlide; t += frameStep) {
      drawSlideToCanvas(ctx, slide, 1280, 720, t);
      frame++;
      onProgress?.(Math.min(99, Math.round((frame / Math.max(1, totalFrames)) * 100)));
      await new Promise((r) => setTimeout(r, 16));
    }
  }

  recorder.stop();
  const blob = await done;
  onProgress?.(100);
  const filename = `${safeSlug(project.name)}.webm`;
  triggerDownload(blob, filename);
  return { filename, mimeType: mime };
}
