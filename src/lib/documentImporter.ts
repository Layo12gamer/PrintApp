import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createDefaultPage, getPaperDimensionsForPreset } from './paperFormats';
import { saveImageAsset } from './db';
import { parseDocxToStructuredPages } from './docxParser';
import { renderPageDocumentBodyToCanvas } from './richTextRenderer';
import type {
  ImageAsset,
  HeaderFooterBandConfig,
  MarginsMm,
  PageDocument,
  PageElement,
  PageImageElement,
  PageTextElement,
  PaperOrientation,
  PaperPresetId,
} from '../types/print';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export type ImportFileKind = 'pdf' | 'docx' | 'txt';

export interface PendingImportedImage {
  tempId: string;
  name: string;
  mimeType: string;
  widthPx: number;
  heightPx: number;
  blob: Blob;
}

export interface ParsedImportPage {
  pageNumber: number;
  title: string;
  previewDataUrl: string;
  widthMm: number;
  heightMm: number;
  orientation: PaperOrientation;
  paperPreset: PaperPresetId;
  marginsMm: MarginsMm;
  documentContent?: { enabled: boolean; html: string };
  elements: PageElement[];
  pendingImages: PendingImportedImage[];
  importNotes: string[];
  customHeader?: string;
  customFooter?: string;
  customHeaderStyle?: Partial<HeaderFooterBandConfig>;
  customFooterStyle?: Partial<HeaderFooterBandConfig>;
  headerDistanceMm?: number;
  footerDistanceMm?: number;
}

export interface ParsedImportDocument {
  fileName: string;
  fileKind: ImportFileKind;
  totalPages: number;
  pages: ParsedImportPage[];
  globalNotes: string[];
}

function ptToMm(pt: number): number {
  return (pt * 25.4) / 72;
}

function matchPaperPreset(widthMm: number, heightMm: number): PaperPresetId {
  const s = Math.min(widthMm, heightMm);
  const l = Math.max(widthMm, heightMm);
  if (Math.abs(s - 210) < 4 && Math.abs(l - 297) < 5) return 'A4';
  if (Math.abs(s - 215.9) < 4 && Math.abs(l - 279.4) < 5) return 'Carta';
  if (Math.abs(s - 216) < 4 && Math.abs(l - 330) < 6) return 'Oficio';
  if (Math.abs(s - 215.9) < 4 && Math.abs(l - 355.6) < 6) return 'Legal';
  if (Math.abs(s - 297) < 5 && Math.abs(l - 420) < 6) return 'A3';
  return 'Personalizado';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function canvasHasVisibleInk(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  // Downsample check for speed
  const stepX = Math.max(1, Math.floor(canvas.width / 160));
  const stepY = Math.max(1, Math.floor(canvas.height / 220));
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let y = 0; y < canvas.height; y += stepY) {
    for (let x = 0; x < canvas.width; x += stepX) {
      const idx = (y * canvas.width + x) * 4;
      const a = data[idx + 3];
      if (a > 12) {
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        if (r < 246 || g < 246 || b < 246) {
          return true;
        }
      }
    }
  }
  return false;
}

async function canvasToBlob(canvas: HTMLCanvasElement, mime = 'image/png'): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo convertir el lienzo de página importada.'));
    }, mime);
  });
}

function createTextSuppressedCtxProxy(realCtx: CanvasRenderingContext2D): CanvasRenderingContext2D {
  return new Proxy(realCtx, {
    get(target, prop) {
      if (prop === 'fillText' || prop === 'strokeText') {
        return () => {};
      }
      const value = Reflect.get(target, prop);
      if (typeof value === 'function') {
        return value.bind(target);
      }
      return value;
    },
    set(target, prop, value) {
      return Reflect.set(target, prop, value);
    },
  });
}

interface ExtractedPdfSpan {
  str: string;
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  fontFamily: string;
}

function buildEditableTextBoxesFromSpans(
  spans: ExtractedPdfSpan[],
  pageWidthMm: number
): PageTextElement[] {
  const valid = spans
    .filter((s) => s.str.trim().length > 0)
    .sort((a, b) => a.yMm - b.yMm || a.xMm - b.xMm);

  if (valid.length === 0) return [];

  // Group spans into visual lines (baseline tolerance ~2.2mm)
  interface LineGroup {
    yMm: number;
    hMm: number;
    spans: ExtractedPdfSpan[];
  }
  const lines: LineGroup[] = [];
  for (const sp of valid) {
    const existing = lines.find((l) => Math.abs(l.yMm - sp.yMm) <= Math.max(1.8, sp.hMm * 0.45));
    if (existing) {
      existing.spans.push(sp);
      existing.yMm = (existing.yMm + sp.yMm) / 2;
      existing.hMm = Math.max(existing.hMm, sp.hMm);
    } else {
      lines.push({ yMm: sp.yMm, hMm: sp.hMm, spans: [sp] });
    }
  }

  for (const l of lines) {
    l.spans.sort((a, b) => a.xMm - b.xMm);
  }
  lines.sort((a, b) => a.yMm - b.yMm);

  // Split horizontally separated columns on the same line or merge paragraphs vertically
  interface TextBlockGroup {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    lines: ExtractedPdfSpan[][];
  }

  // First split each line into horizontal segments if gap > 14mm (multi-column safety)
  interface LineSegment {
    minX: number;
    maxX: number;
    yMm: number;
    hMm: number;
    spans: ExtractedPdfSpan[];
  }
  const segments: LineSegment[] = [];
  for (const l of lines) {
    let seg: ExtractedPdfSpan[] = [];
    for (const sp of l.spans) {
      if (seg.length === 0) {
        seg.push(sp);
        continue;
      }
      const prev = seg[seg.length - 1];
      const gap = sp.xMm - (prev.xMm + prev.wMm);
      if (gap > 12) {
        segments.push({
          minX: seg[0].xMm,
          maxX: prev.xMm + prev.wMm,
          yMm: l.yMm,
          hMm: Math.max(...seg.map((x) => x.hMm)),
          spans: seg,
        });
        seg = [sp];
      } else {
        seg.push(sp);
      }
    }
    if (seg.length > 0) {
      const last = seg[seg.length - 1];
      segments.push({
        minX: seg[0].xMm,
        maxX: last.xMm + last.wMm,
        yMm: l.yMm,
        hMm: Math.max(...seg.map((x) => x.hMm)),
        spans: seg,
      });
    }
  }

  const blocks: TextBlockGroup[] = [];
  for (const seg of segments) {
    const segFontPt = seg.spans[0]?.fontSizePt ?? 11;
    const match = blocks.find((b) => {
      const vertGap = seg.yMm - b.maxY;
      const prevFontPt = b.lines[b.lines.length - 1][0]?.fontSizePt ?? segFontPt;
      const sameFontScale = Math.abs(prevFontPt - segFontPt) <= 2.5;
      const horizOverlap =
        Math.min(b.maxX, seg.maxX) - Math.max(b.minX, seg.minX) > -6 ||
        Math.abs(b.minX - seg.minX) < 10;
      return vertGap >= -2 && vertGap <= Math.max(4.5, seg.hMm * 1.45) && sameFontScale && horizOverlap;
    });

    if (match) {
      match.minX = Math.min(match.minX, seg.minX);
      match.maxX = Math.max(match.maxX, seg.maxX);
      match.maxY = Math.max(match.maxY, seg.yMm + seg.hMm);
      match.lines.push(seg.spans);
    } else {
      blocks.push({
        minX: seg.minX,
        minY: seg.yMm,
        maxX: seg.maxX,
        maxY: seg.yMm + seg.hMm,
        lines: [seg.spans],
      });
    }
  }

  return blocks.map((b, idx) => {
    const padX = 1.2;
    const widthMm = Math.max(14, Math.min(pageWidthMm - b.minX, b.maxX - b.minX + padX * 2));
    const heightMm = Math.max(6.5, b.maxY - b.minY + 3.2);
    const blockCenterX = b.minX + (b.maxX - b.minX) / 2;
    const isCentered =
      b.maxX - b.minX < pageWidthMm * 0.72 &&
      Math.abs(blockCenterX - pageWidthMm / 2) < 5.5 &&
      b.minX > 22;
    const isRightAligned =
      !isCentered &&
      b.maxX > pageWidthMm - 28 &&
      b.minX > pageWidthMm * 0.45 &&
      b.maxX - b.minX < pageWidthMm * 0.42;
    const alignCss = isCentered
      ? 'text-align:center;'
      : isRightAligned
        ? 'text-align:right;'
        : '';

    const htmlLines = b.lines.map((lineSpans) => {
      const parts: string[] = [];
      for (let i = 0; i < lineSpans.length; i++) {
        const sp = lineSpans[i];
        if (i > 0) {
          const prev = lineSpans[i - 1];
          const gap = sp.xMm - (prev.xMm + prev.wMm);
          if (gap > 1.0 && !prev.str.endsWith(' ') && !sp.str.startsWith(' ')) {
            parts.push(' ');
          }
        }
        let html = escapeHtml(sp.str);
        const styles = [`font-size:${sp.fontSizePt.toFixed(1)}pt`, 'color:#000000'];
        if (sp.fontFamily) styles.push(`font-family:${escapeHtml(sp.fontFamily)}, sans-serif`);
        html = `<span style="${styles.join(';')}">${html}</span>`;
        if (sp.bold) html = `<strong>${html}</strong>`;
        if (sp.italic) html = `<em>${html}</em>`;
        parts.push(html);
      }
      return `<p style="margin:0 0 1.4pt 0;${alignCss}">${parts.join('')}</p>`;
    });

    return {
      kind: 'text' as const,
      id: crypto.randomUUID(),
      name: `Texto PDF ${idx + 1}`,
      centerXMm: Number((Math.max(0, b.minX - padX * 0.5) + widthMm / 2).toFixed(2)),
      centerYMm: Number((b.minY + heightMm / 2).toFixed(2)),
      widthMm: Number(widthMm.toFixed(2)),
      heightMm: Number(heightMm.toFixed(2)),
      angle: 0,
      opacity: 1,
      html: htmlLines.join(''),
      backgroundColor: 'transparent',
      paddingMm: 0.5,
      verticalAlign: 'top',
    };
  });
}

async function runOcrFallback(canvas: HTMLCanvasElement): Promise<string | null> {
  try {
    const tesseract = await import('tesseract.js');
    const workerPromise = (async () => {
      const worker = await tesseract.createWorker('spa+eng');
      try {
        const result = await worker.recognize(canvas);
        return result?.data?.text?.trim() || null;
      } finally {
        await worker.terminate();
      }
    })();
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 12000)
    );
    return await Promise.race([workerPromise, timeoutPromise]);
  } catch {
    return null;
  }
}

async function parsePdfFile(file: File): Promise<ParsedImportDocument> {
  const buf = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
  const pdf = await loadingTask.promise;

  const pages: ParsedImportPage[] = [];
  const globalNotes: string[] = [];
  let hadScannedPage = false;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    let pdfPage;
    try {
      pdfPage = await pdf.getPage(pageNum);
    } catch {
      globalNotes.push(`No se pudo leer la página ${pageNum} del PDF.`);
      continue;
    }
    const vp1 = pdfPage.getViewport({ scale: 1 });
    const widthMm = Number(ptToMm(vp1.width).toFixed(1));
    const heightMm = Number(ptToMm(vp1.height).toFixed(1));
    const orientation: PaperOrientation = widthMm > heightMm ? 'horizontal' : 'vertical';
    const paperPreset = matchPaperPreset(widthMm, heightMm);
    const marginsMm: MarginsMm = { top: 10, right: 10, bottom: 10, left: 10 };

    // 1. Render crisp thumbnail preview (with full content)
    const thumbScale = Math.min(1.6, 420 / Math.max(1, vp1.width));
    const thumbVp = pdfPage.getViewport({ scale: thumbScale });
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = Math.max(1, Math.round(thumbVp.width));
    thumbCanvas.height = Math.max(1, Math.round(thumbVp.height));
    const thumbCtx = thumbCanvas.getContext('2d')!;
    thumbCtx.fillStyle = '#FFFFFF';
    thumbCtx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
    await pdfPage.render({
      canvasContext: thumbCtx,
      viewport: thumbVp,
      canvas: thumbCanvas,
    }).promise;
    const previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.85);

    // 2. Extract text content with physical page coordinates
    const textContent = await pdfPage.getTextContent();
    const stylesRecord = (textContent.styles || {}) as Record<
      string,
      { fontFamily?: string }
    >;
    const spans: ExtractedPdfSpan[] = [];

    for (const rawItem of textContent.items) {
      if (!('str' in rawItem) || !rawItem.str.trim()) continue;
      const tx = pdfjsLib.Util.transform(vp1.transform, rawItem.transform);
      const fontHeightPt = Math.max(5, Math.hypot(tx[2], tx[3]));
      const fontSizePt = Math.min(72, Math.max(6, fontHeightPt * 0.92));
      const xMm = ptToMm(tx[4]);
      const baselineYMm = ptToMm(tx[5]);
      const hMm = ptToMm(fontHeightPt);
      const yMm = Math.max(0, baselineYMm - hMm * 0.85);
      const wMm = Math.max(1.5, ptToMm(rawItem.width || fontHeightPt * 0.5 * rawItem.str.length));

      const fontName = rawItem.fontName || '';
      const fontMeta = stylesRecord[fontName];
      const combinedName = `${fontName} ${fontMeta?.fontFamily || ''}`.toLowerCase();

      spans.push({
        str: rawItem.str,
        xMm,
        yMm,
        wMm,
        hMm,
        fontSizePt,
        bold: /bold|black|heavy|semibold|medi/.test(combinedName),
        italic: /italic|oblique/.test(combinedName),
        fontFamily: fontMeta?.fontFamily?.replace(/['"]/g, '') || 'sans-serif',
      });
    }

    const elements: PageElement[] = [];
    const pendingImages: PendingImportedImage[] = [];
    const importNotes: string[] = [];

    // 3. Render graphics/images layer at 2x DPI (suppressing text if editable text exists)
    const renderScale = Math.min(2.2, 1800 / Math.max(1, vp1.width, vp1.height));
    const layerVp = pdfPage.getViewport({ scale: renderScale });
    const layerCanvas = document.createElement('canvas');
    layerCanvas.width = Math.max(1, Math.round(layerVp.width));
    layerCanvas.height = Math.max(1, Math.round(layerVp.height));
    const realLayerCtx = layerCanvas.getContext('2d')!;
    realLayerCtx.fillStyle = '#FFFFFF';
    realLayerCtx.fillRect(0, 0, layerCanvas.width, layerCanvas.height);

    const hasSelectableText = spans.length > 0;
    const renderCtx = hasSelectableText
      ? createTextSuppressedCtxProxy(realLayerCtx)
      : realLayerCtx;

    await pdfPage.render({
      canvasContext: renderCtx,
      viewport: layerVp,
      canvas: layerCanvas,
    }).promise;

    if (!hasSelectableText || canvasHasVisibleInk(layerCanvas)) {
      const bgBlob = await canvasToBlob(layerCanvas, 'image/png');
      const tempId = crypto.randomUUID();
      pendingImages.push({
        tempId,
        name: `${file.name.replace(/\.pdf$/i, '')}-pag-${pageNum}.png`,
        mimeType: 'image/png',
        widthPx: layerCanvas.width,
        heightPx: layerCanvas.height,
        blob: bgBlob,
      });
      const bgImageEl: PageImageElement = {
        kind: 'image',
        id: crypto.randomUUID(),
        assetId: tempId,
        name: hasSelectableText
          ? `Gráficos y fondo (Pág. ${pageNum})`
          : `Página escaneada (Pág. ${pageNum})`,
        centerXMm: Number((widthMm / 2).toFixed(2)),
        centerYMm: Number((heightMm / 2).toFixed(2)),
        widthMm,
        heightMm,
        angle: 0,
        opacity: 1,
        naturalWidthPx: layerCanvas.width,
        naturalHeightPx: layerCanvas.height,
        lockAspectRatio: true,
        wrapMode: 'behind',
        anchorMode: 'fixed-page',
      };
      elements.push(bgImageEl);
    }

    if (hasSelectableText) {
      const textBoxes = buildEditableTextBoxesFromSpans(spans, widthMm);
      elements.push(...textBoxes);
    } else {
      hadScannedPage = true;
      const ocrText = await runOcrFallback(layerCanvas);
      if (ocrText) {
        elements.push({
          kind: 'text',
          id: crypto.randomUUID(),
          name: `Texto OCR (Pág. ${pageNum})`,
          centerXMm: Number((widthMm / 2).toFixed(2)),
          centerYMm: Number((heightMm / 2).toFixed(2)),
          widthMm: Number((widthMm - 24).toFixed(2)),
          heightMm: Number((heightMm - 24).toFixed(2)),
          angle: 0,
          opacity: 1,
          html: ocrText
            .split(/\n+/)
            .filter(Boolean)
            .map((line) => `<p>${escapeHtml(line)}</p>`)
            .join(''),
          backgroundColor: 'rgba(255,255,255,0.86)',
          paddingMm: 3,
          verticalAlign: 'top',
        });
        importNotes.push(
          'Página escaneada procesada con OCR automático. Puedes editar el texto reconocido sobre la imagen original.'
        );
      } else {
        importNotes.push(
          'Esta página del PDF está compuesta por imagen escaneada sin capa de texto digital.'
        );
      }
    }

    pages.push({
      pageNumber: pageNum,
      title: `PDF Pág. ${pageNum}`,
      previewDataUrl,
      widthMm,
      heightMm,
      orientation,
      paperPreset,
      marginsMm,
      documentContent: { enabled: true, html: '<p><br></p>' },
      elements,
      pendingImages,
      importNotes,
    });
  }

  if (hadScannedPage) {
    globalNotes.push(
      'Algunas páginas del PDF eran imágenes escaneadas; las capas gráficas se conservaron intactas.'
    );
  }

  return {
    fileName: file.name,
    fileKind: 'pdf',
    totalPages: pages.length,
    pages,
    globalNotes,
  };
}

function renderDocxThumbnailPreview(page: ParsedImportPage): string {
  const thumbW = 240;
  const thumbH = Math.round((thumbW * page.heightMm) / Math.max(1, page.widthMm));
  const canvas = document.createElement('canvas');
  canvas.width = thumbW;
  canvas.height = thumbH;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, thumbW, thumbH);

  const pxPerMm = thumbW / Math.max(1, page.widthMm);
  if (page.documentContent?.enabled && page.documentContent.html.trim()) {
    const tempPage: PageDocument = {
      id: 'preview',
      title: page.title,
      selectedForPrint: true,
      paperPreset: page.paperPreset,
      orientation: page.orientation,
      widthMm: page.widthMm,
      heightMm: page.heightMm,
      marginsMm: page.marginsMm,
      spacingMm: 5,
      elements: [],
      documentContent: page.documentContent,
    };
    const bodyCanvas = renderPageDocumentBodyToCanvas(tempPage, pxPerMm);
    if (bodyCanvas) {
      ctx.drawImage(
        bodyCanvas,
        page.marginsMm.left * pxPerMm,
        page.marginsMm.top * pxPerMm
      );
    }
  }

  // Draw small subtle line placeholders for any embedded images in preview
  page.elements.forEach((el) => {
    if (el.kind === 'image') {
      ctx.fillStyle = '#EDE9FE';
      ctx.strokeStyle = '#C4B5FD';
      const x = (el.centerXMm - el.widthMm / 2) * pxPerMm;
      const y = (el.centerYMm - el.heightMm / 2) * pxPerMm;
      ctx.fillRect(x, y, el.widthMm * pxPerMm, el.heightMm * pxPerMm);
      ctx.strokeRect(x, y, el.widthMm * pxPerMm, el.heightMm * pxPerMm);
    }
  });

  return canvas.toDataURL('image/png');
}

async function parseDocxFile(file: File): Promise<ParsedImportDocument> {
  const buf = await file.arrayBuffer();
  const parsed = await parseDocxToStructuredPages(buf);

  const pages: ParsedImportPage[] = parsed.pages.map((docPage) => {
    const pendingImages: PendingImportedImage[] = [];
    const elements: PageElement[] = [];

    for (const fi of docPage.floatingImages) {
      const asset = parsed.assets.find((a) => a.tempId === fi.tempAssetId);
      if (asset) {
        pendingImages.push({
          tempId: asset.tempId,
          name: asset.name,
          mimeType: asset.mimeType,
          widthPx: asset.widthPx,
          heightPx: asset.heightPx,
          blob: asset.blob,
        });
        elements.push({
          ...fi.element,
          assetId: asset.tempId,
        });
      }
    }

    const importPage: ParsedImportPage = {
      pageNumber: docPage.pageNumber,
      title: `Word Pág. ${docPage.pageNumber}`,
      previewDataUrl: '',
      widthMm: docPage.widthMm,
      heightMm: docPage.heightMm,
      orientation: docPage.orientation,
      paperPreset: docPage.paperPreset,
      marginsMm: docPage.marginsMm,
      headerDistanceMm: docPage.headerDistanceMm,
      footerDistanceMm: docPage.footerDistanceMm,
      customHeader: docPage.headerText,
      customFooter: docPage.footerText,
      customHeaderStyle: docPage.headerText ? {
        align: docPage.headerStyle?.align ?? 'left',
        fontFamily: docPage.headerStyle?.fontFamily,
        fontSizePt: docPage.headerStyle?.fontSizePt,
        bold: docPage.headerStyle?.bold,
        italic: docPage.headerStyle?.italic,
        color: docPage.headerStyle?.color,
      } : undefined,
      customFooterStyle: docPage.footerText ? {
        align: docPage.footerStyle?.align ?? 'right',
        fontFamily: docPage.footerStyle?.fontFamily,
        fontSizePt: docPage.footerStyle?.fontSizePt,
        bold: docPage.footerStyle?.bold,
        italic: docPage.footerStyle?.italic,
        color: docPage.footerStyle?.color,
      } : undefined,
      documentContent: {
        enabled: true,
        html: docPage.html,
      },
      elements,
      pendingImages,
      importNotes: docPage.importNotes,
    };
    importPage.previewDataUrl = renderDocxThumbnailPreview(importPage);
    return importPage;
  });

  return {
    fileName: file.name,
    fileKind: 'docx',
    totalPages: pages.length,
    pages,
    globalNotes: parsed.notes,
  };
}

async function parseTxtFile(file: File): Promise<ParsedImportDocument> {
  const text = await file.text();
  const dims = getPaperDimensionsForPreset('A4', 'vertical');
  const marginsMm: MarginsMm = { top: 20, right: 20, bottom: 20, left: 20 };
  const paragraphs = text.split(/\r?\n/);
  const linesPerPage = 38;
  const pages: ParsedImportPage[] = [];

  for (let i = 0; i < Math.max(1, paragraphs.length); i += linesPerPage) {
    const chunk = paragraphs.slice(i, i + linesPerPage);
    const html =
      chunk
        .map((line) => (line.trim() ? `<p>${escapeHtml(line)}</p>` : '<p><br></p>'))
        .join('') || '<p><br></p>';
    const importPage: ParsedImportPage = {
      pageNumber: pages.length + 1,
      title: `Texto Pág. ${pages.length + 1}`,
      previewDataUrl: '',
      widthMm: dims.widthMm,
      heightMm: dims.heightMm,
      orientation: 'vertical',
      paperPreset: 'A4',
      marginsMm,
      documentContent: { enabled: true, html },
      elements: [],
      pendingImages: [],
      importNotes: [],
    };
    importPage.previewDataUrl = renderDocxThumbnailPreview(importPage);
    pages.push(importPage);
  }

  return {
    fileName: file.name,
    fileKind: 'txt',
    totalPages: pages.length,
    pages,
    globalNotes: [],
  };
}

export async function parseDocumentForImport(file: File): Promise<ParsedImportDocument> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePdfFile(file);
  }
  if (
    lower.endsWith('.docx') ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return parseDocxFile(file);
  }
  if (lower.endsWith('.txt') || file.type.startsWith('text/')) {
    return parseTxtFile(file);
  }
  if (lower.endsWith('.doc')) {
    throw new Error(
      'El formato binario antiguo (.doc) no es compatible directamente. Guárdalo como .docx o .pdf e inténtalo de nuevo.'
    );
  }
  throw new Error('Formato de documento no compatible. Usa archivos PDF, DOCX o TXT.');
}

/**
 * Persists referenced pending images to IndexedDB and converts selected pages
 * into real Print App PageDocument instances preserving original page order!
 */
export async function materializeSelectedImportPages(
  parsed: ParsedImportDocument,
  selectedPageNumbers?: number[]
): Promise<PageDocument[]> {
  const allowedSet = selectedPageNumbers?.length
    ? new Set(selectedPageNumbers)
    : null;

  // Always preserve original ascending document order regardless of click order
  const chosenPages = parsed.pages
    .filter((p) => (allowedSet ? allowedSet.has(p.pageNumber) : true))
    .sort((a, b) => a.pageNumber - b.pageNumber);

  const createdPages: PageDocument[] = [];
  for (const impPage of chosenPages) {
    const tempToRealAssetId = new Map<string, string>();
    for (const img of impPage.pendingImages) {
      const realId = crypto.randomUUID();
      const asset: ImageAsset = {
        id: realId,
        name: img.name,
        mimeType: img.mimeType,
        sizeBytes: img.blob.size,
        widthPx: img.widthPx,
        heightPx: img.heightPx,
        blob: img.blob,
        createdAt: Date.now(),
      };
      await saveImageAsset(asset);
      tempToRealAssetId.set(img.tempId, realId);
    }

    const mappedElements: PageElement[] = impPage.elements.map((el) => {
      if (el.kind === 'image' || !el.kind) {
        const imgEl = el as PageImageElement;
        return {
          ...imgEl,
          id: crypto.randomUUID(),
          assetId: tempToRealAssetId.get(imgEl.assetId) ?? imgEl.assetId,
        };
      }
      return { ...el, id: crypto.randomUUID() };
    });

    const base = createDefaultPage(impPage.pageNumber, {
      preset: impPage.paperPreset,
      orientation: impPage.orientation,
      customWidthMm: impPage.widthMm,
      customHeightMm: impPage.heightMm,
    });

    createdPages.push({
      ...base,
      title: impPage.title,
      widthMm: impPage.widthMm,
      heightMm: impPage.heightMm,
      marginsMm: impPage.marginsMm,
      documentContent: impPage.documentContent ?? { enabled: true, html: '<p><br></p>' },
      uniqueHeader: Boolean(impPage.customHeader),
      customHeader: impPage.customHeader,
      customHeaderStyle: impPage.customHeaderStyle,
      uniqueFooter: Boolean(impPage.customFooter),
      customFooter: impPage.customFooter,
      customFooterStyle: impPage.customFooterStyle,
      elements: mappedElements,
      thumbnailDataUrl: impPage.previewDataUrl,
      importNotes: impPage.importNotes.length > 0 ? impPage.importNotes : undefined,
    });
  }

  return createdPages;
}
