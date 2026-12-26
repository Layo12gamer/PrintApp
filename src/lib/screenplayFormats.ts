import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type {
  ScreenplayBlock,
  ScreenplayDocument,
  ScreenplayElementType,
  ScreenplayFormatSettings,
} from '../types/print';
import {
  createDefaultCoverPage,
  createScreenplayBlock,
  createScreenplayFormatSettings,
  detectBlockTypeOnInput,
  parseSceneHeading,
  renumberScenesSequentially,
  syncCharactersFromBlocks,
} from './screenplayEngine';
import { getScreenplayPaperDimensions, paginateScreenplay } from './screenplayPagination';

export interface ScreenplayExportOptions {
  includeCoverPage?: boolean;
  includeNotes?: boolean;
  showSceneNumbers?: boolean;
  showPageNumbers?: boolean;
  watermarkText?: string;
  includeElements?: Record<ScreenplayElementType, boolean>;
}

function filterDocumentForExport(
  doc: ScreenplayDocument,
  opts?: ScreenplayExportOptions
): ScreenplayDocument {
  const includeNotes = opts?.includeNotes ?? doc.format.includeNotesInExport;
  const filteredBlocks = doc.blocks.filter((b) => {
    if (b.type === 'note' && !includeNotes) return false;
    if (opts?.includeElements && opts.includeElements[b.type] === false) return false;
    return true;
  });

  return {
    ...doc,
    blocks: filteredBlocks,
    format: {
      ...doc.format,
      showSceneNumbers: opts?.showSceneNumbers ?? doc.format.showSceneNumbers,
      showPageNumbers: opts?.showPageNumbers ?? doc.format.showPageNumbers,
      includeNotesInExport: includeNotes,
    },
    coverPage: {
      ...doc.coverPage,
      enabled: opts?.includeCoverPage ?? doc.coverPage.enabled,
    },
    watermarkText: opts?.watermarkText ?? doc.watermarkText,
  };
}

function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

export async function exportScreenplayToPdfBlob(
  doc: ScreenplayDocument,
  projectName: string,
  opts?: ScreenplayExportOptions
): Promise<Blob> {
  const prepared = filterDocumentForExport(doc, opts);
  const paginated = paginateScreenplay(prepared, {
    includeNotes: prepared.format.includeNotesInExport,
  });

  const pdf = await PDFDocument.create();
  pdf.setTitle(prepared.coverPage.title || projectName);
  pdf.setAuthor(prepared.coverPage.author || 'Print App');
  pdf.setCreator('Print App — Studio de Guion');

  const fontRegular = await pdf.embedFont(StandardFonts.Courier);
  const fontBold = await pdf.embedFont(StandardFonts.CourierBold);
  const fontItalic = await pdf.embedFont(StandardFonts.CourierOblique);
  const fontBoldItalic = await pdf.embedFont(StandardFonts.CourierBoldOblique);

  const pickFont = (bold: boolean, italic: boolean) => {
    if (bold && italic) return fontBoldItalic;
    if (bold) return fontBold;
    if (italic) return fontItalic;
    return fontRegular;
  };

  const paper = getScreenplayPaperDimensions(prepared.format.paperSize);
  const pageWidthPt = paper.widthInch * 72;
  const pageHeightPt = paper.heightInch * 72;
  const fontSizePt = prepared.format.fontSizePt || 12;
  const lineHeightPt = prepared.format.lineHeightPt || 12;
  const topMarginPt = prepared.format.marginsInch.top * 72;

  const drawWatermark = (pdfPage: ReturnType<typeof pdf.addPage>) => {
    const wm = prepared.watermarkText?.trim();
    if (!wm) return;
    const safeWm = sanitizePdfText(wm.toUpperCase());
    const wmSize = 46;
    const textW = fontBold.widthOfTextAtSize(safeWm, wmSize);
    pdfPage.drawText(safeWm, {
      x: Math.max(40, (pageWidthPt - textW * 0.7) / 2),
      y: pageHeightPt * 0.38,
      size: wmSize,
      font: fontBold,
      color: rgb(0.84, 0.84, 0.86),
      rotate: degrees(40),
      opacity: 0.45,
    });
  };

  // Optional industry cover page
  if (prepared.coverPage.enabled) {
    const cover = pdf.addPage([pageWidthPt, pageHeightPt]);
    drawWatermark(cover);
    const title = sanitizePdfText((prepared.coverPage.title || projectName).toUpperCase());
    const titleW = fontBold.widthOfTextAtSize(title, 14);
    cover.drawText(title, {
      x: (pageWidthPt - titleW) / 2,
      y: pageHeightPt * 0.62,
      size: 14,
      font: fontBold,
      color: rgb(0.08, 0.08, 0.1),
    });

    if (prepared.coverPage.credit) {
      const credit = sanitizePdfText(prepared.coverPage.credit);
      const cw = fontRegular.widthOfTextAtSize(credit, 12);
      cover.drawText(credit, {
        x: (pageWidthPt - cw) / 2,
        y: pageHeightPt * 0.56,
        size: 12,
        font: fontRegular,
        color: rgb(0.15, 0.15, 0.18),
      });
    }

    if (prepared.coverPage.author) {
      const author = sanitizePdfText(prepared.coverPage.author);
      const aw = fontRegular.widthOfTextAtSize(author, 12);
      cover.drawText(author, {
        x: (pageWidthPt - aw) / 2,
        y: pageHeightPt * 0.525,
        size: 12,
        font: fontRegular,
        color: rgb(0.08, 0.08, 0.1),
      });
    }

    if (prepared.coverPage.source) {
      const src = sanitizePdfText(prepared.coverPage.source);
      const sw = fontRegular.widthOfTextAtSize(src, 11);
      cover.drawText(src, {
        x: (pageWidthPt - sw) / 2,
        y: pageHeightPt * 0.46,
        size: 11,
        font: fontRegular,
        color: rgb(0.25, 0.25, 0.28),
      });
    }

    const bottomLeftLines = [
      prepared.coverPage.draftDate,
      prepared.coverPage.contact,
      prepared.coverPage.copyright,
    ].filter(Boolean);
    bottomLeftLines.forEach((line, idx) => {
      cover.drawText(sanitizePdfText(line), {
        x: 1.5 * 72,
        y: 1.25 * 72 + (bottomLeftLines.length - 1 - idx) * 14,
        size: 10.5,
        font: fontRegular,
        color: rgb(0.2, 0.2, 0.24),
      });
    });
  }

  for (const page of paginated.pages) {
    const pdfPage = pdf.addPage([pageWidthPt, pageHeightPt]);
    drawWatermark(pdfPage);

    // Header / Page number
    const showNum =
      prepared.format.showPageNumbers &&
      (page.pageNumber > 1 || prepared.format.firstPageNumbered);
    if (showNum) {
      const numStr = `${page.pageNumber}.`;
      const nw = fontRegular.widthOfTextAtSize(numStr, fontSizePt);
      pdfPage.drawText(numStr, {
        x: pageWidthPt - 72 - nw,
        y: pageHeightPt - 36,
        size: fontSizePt,
        font: fontRegular,
        color: rgb(0.15, 0.15, 0.18),
      });
    }
    if (prepared.format.headerText) {
      pdfPage.drawText(sanitizePdfText(prepared.format.headerText), {
        x: prepared.format.marginsInch.left * 72,
        y: pageHeightPt - 36,
        size: 10,
        font: fontRegular,
        color: rgb(0.45, 0.45, 0.5),
      });
    }
    if (prepared.format.footerText) {
      pdfPage.drawText(sanitizePdfText(prepared.format.footerText), {
        x: prepared.format.marginsInch.left * 72,
        y: 34,
        size: 10,
        font: fontRegular,
        color: rgb(0.45, 0.45, 0.5),
      });
    }

    let cursorLine = 0;
    for (const slice of page.slices) {
      cursorLine += slice.spaceBeforeLines;
      const font = pickFont(slice.bold, slice.italic);
      const xLeft = slice.leftInch * 72;
      const xRightBound = pageWidthPt - slice.rightInch * 72;

      slice.lines.forEach((rawLine, lineIdx) => {
        const y = pageHeightPt - topMarginPt - cursorLine * lineHeightPt - fontSizePt;
        const text = sanitizePdfText(rawLine);
        const textWidth = font.widthOfTextAtSize(text, fontSizePt);

        let drawX = xLeft;
        if (slice.align === 'right') {
          drawX = Math.max(xLeft, xRightBound - textWidth);
        } else if (slice.align === 'center') {
          drawX = xLeft + Math.max(0, (xRightBound - xLeft - textWidth) / 2);
        }

        if (slice.type === 'note') {
          pdfPage.drawRectangle({
            x: xLeft - 4,
            y: y - 2,
            width: Math.max(120, xRightBound - xLeft + 8),
            height: lineHeightPt,
            color: rgb(0.99, 0.96, 0.85),
          });
        }

        pdfPage.drawText(text, {
          x: drawX,
          y,
          size: fontSizePt,
          font,
          color: slice.type === 'note' ? rgb(0.35, 0.28, 0.08) : rgb(0.06, 0.06, 0.08),
        });

        // Scene numbers on left/right margin on first line of scene heading
        if (
          slice.type === 'scene' &&
          lineIdx === 0 &&
          prepared.format.showSceneNumbers &&
          slice.sceneNumber
        ) {
          const sn = sanitizePdfText(slice.sceneNumber);
          if (
            prepared.format.sceneNumberPosition === 'left' ||
            prepared.format.sceneNumberPosition === 'both'
          ) {
            pdfPage.drawText(sn, {
              x: 0.75 * 72,
              y,
              size: fontSizePt,
              font: fontBold,
              color: rgb(0.18, 0.18, 0.22),
            });
          }
          if (
            prepared.format.sceneNumberPosition === 'right' ||
            prepared.format.sceneNumberPosition === 'both'
          ) {
            pdfPage.drawText(sn, {
              x: pageWidthPt - 0.75 * 72,
              y,
              size: fontSizePt,
              font: fontBold,
              color: rgb(0.18, 0.18, 0.22),
            });
          }
        }

        cursorLine += 1;
      });
    }
  }

  const bytes = await pdf.save();
  const ab = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(ab).set(bytes);
  return new Blob([ab], { type: 'application/pdf' });
}

export function exportScreenplayToTxt(
  doc: ScreenplayDocument,
  projectName: string,
  opts?: ScreenplayExportOptions
): string {
  const prepared = filterDocumentForExport(doc, opts);
  const paginated = paginateScreenplay(prepared, {
    includeNotes: prepared.format.includeNotesInExport,
  });

  const out: string[] = [];
  if (prepared.coverPage.enabled) {
    out.push('');
    out.push(' '.repeat(24) + (prepared.coverPage.title || projectName).toUpperCase());
    if (prepared.coverPage.credit) out.push(' '.repeat(28) + prepared.coverPage.credit);
    if (prepared.coverPage.author) out.push(' '.repeat(26) + prepared.coverPage.author);
    if (prepared.coverPage.draftDate) out.push('\n' + prepared.coverPage.draftDate);
    out.push('\n' + '='.repeat(65) + '\n');
  }

  for (const page of paginated.pages) {
    if (prepared.format.showPageNumbers && (page.pageNumber > 1 || prepared.format.firstPageNumbered)) {
      out.push(' '.repeat(58) + `${page.pageNumber}.`);
    }
    for (const slice of page.slices) {
      for (let s = 0; s < slice.spaceBeforeLines; s++) out.push('');
      const indentChars = Math.max(0, Math.round((slice.leftInch - 1.5) * 10));
      slice.lines.forEach((line, idx) => {
        let prefix = ' '.repeat(indentChars);
        if (slice.align === 'right') {
          prefix = ' '.repeat(Math.max(0, 60 - line.length));
        } else if (slice.align === 'center') {
          prefix = ' '.repeat(Math.max(0, Math.floor((60 - line.length) / 2)));
        }
        const sn =
          slice.type === 'scene' && idx === 0 && prepared.format.showSceneNumbers && slice.sceneNumber
            ? `${slice.sceneNumber}  `
            : '';
        out.push(
          slice.type === 'note' ? `${prefix}[[${line}]]` : `${sn}${prefix}${line}`
        );
      });
    }
    out.push('\n' + '-'.repeat(65) + '\n');
  }

  return out.join('\n');
}

export function exportScreenplayToFountain(
  doc: ScreenplayDocument,
  projectName: string,
  opts?: ScreenplayExportOptions
): string {
  const prepared = filterDocumentForExport(doc, opts);
  const lines: string[] = [];

  if (prepared.coverPage.enabled) {
    lines.push(`Title: ${prepared.coverPage.title || projectName}`);
    if (prepared.coverPage.credit) lines.push(`Credit: ${prepared.coverPage.credit}`);
    if (prepared.coverPage.author) lines.push(`Author: ${prepared.coverPage.author}`);
    if (prepared.coverPage.source) lines.push(`Source: ${prepared.coverPage.source}`);
    if (prepared.coverPage.draftDate) lines.push(`Draft date: ${prepared.coverPage.draftDate}`);
    if (prepared.coverPage.contact) lines.push(`Contact: ${prepared.coverPage.contact}`);
    if (prepared.coverPage.copyright) lines.push(`Copyright: ${prepared.coverPage.copyright}`);
    lines.push('');
  }

  for (let i = 0; i < prepared.blocks.length; i++) {
    const b = prepared.blocks[i];
    const txt = b.text.trim();
    if (!txt) continue;

    switch (b.type) {
      case 'scene': {
        const upper = txt.toUpperCase();
        const needsDot = !/^(INT\.|EXT\.|INT\/EXT\.|INT\.\/EXT\.|I\/E\.)/i.test(upper);
        const sn = prepared.format.showSceneNumbers && b.sceneNumber ? ` #${b.sceneNumber}#` : '';
        lines.push(`${needsDot ? '.' : ''}${upper}${sn}`, '');
        break;
      }
      case 'action':
        lines.push(txt, '');
        break;
      case 'character':
        lines.push(txt.toUpperCase());
        break;
      case 'parenthetical': {
        const wrapped = txt.startsWith('(') ? txt : `(${txt})`;
        lines.push(wrapped);
        break;
      }
      case 'dialogue': {
        const nextType = prepared.blocks[i + 1]?.type;
        lines.push(txt);
        if (nextType !== 'parenthetical' && nextType !== 'dialogue') {
          lines.push('');
        }
        break;
      }
      case 'transition': {
        const upper = txt.toUpperCase();
        const needsGt = !upper.endsWith('TO:') && !upper.endsWith('A:');
        lines.push(`${needsGt ? '> ' : ''}${upper}`, '');
        break;
      }
      case 'shot':
        lines.push(`.${txt.toUpperCase()}`, '');
        break;
      case 'act':
        lines.push(`# ${txt.toUpperCase()}`, '');
        break;
      case 'note':
        lines.push(`[[${txt}]]`, '');
        break;
    }
  }

  return lines.join('\n');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const FDX_TYPE_MAP: Record<ScreenplayElementType, string> = {
  scene: 'Scene Heading',
  action: 'Action',
  character: 'Character',
  dialogue: 'Dialogue',
  parenthetical: 'Parenthetical',
  transition: 'Transition',
  shot: 'Shot',
  act: 'New Act',
  note: 'General',
};

export function exportScreenplayToFdx(
  doc: ScreenplayDocument,
  projectName: string,
  opts?: ScreenplayExportOptions
): string {
  const prepared = filterDocumentForExport(doc, opts);
  const paragraphsXml = prepared.blocks
    .map((b) => {
      const fdxType = FDX_TYPE_MAP[b.type] || 'Action';
      const snAttr = b.type === 'scene' && b.sceneNumber ? ` Number="${escapeXml(b.sceneNumber)}"` : '';
      const rawText = b.type === 'note' ? `[NOTA] ${b.text}` : b.text;
      return `    <Paragraph Type="${fdxType}"${snAttr}>\n      <Text>${escapeXml(rawText)}</Text>\n    </Paragraph>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<FinalDraft DocumentType="Script" Template="No" Version="5">
  <Content>
${paragraphsXml}
  </Content>
  <TitlePage>
    <Content>
      <Paragraph Alignment="Center">
        <Text>${escapeXml(prepared.coverPage.title || projectName)}</Text>
      </Paragraph>
      <Paragraph Alignment="Center">
        <Text>${escapeXml(prepared.coverPage.author || '')}</Text>
      </Paragraph>
    </Content>
  </TitlePage>
</FinalDraft>
`;
}

export function exportScreenplayToRtf(
  doc: ScreenplayDocument,
  projectName: string,
  opts?: ScreenplayExportOptions
): string {
  const prepared = filterDocumentForExport(doc, opts);
  const escapeRtf = (s: string) =>
    s
      .replace(/\\/g, '\\\\')
      .replace(/\{/g, '\\{')
      .replace(/\}/g, '\\}')
      .replace(/[\u0080-\uFFFF]/g, (ch) => `\\u${ch.charCodeAt(0)}?`);

  const body = prepared.blocks
    .map((b) => {
      const rule = prepared.format.elements[b.type];
      const leftTwips = Math.round(Math.max(0, rule.leftInch - 1.5) * 1440);
      const rightTwips = Math.round(Math.max(0, rule.rightInch - 1.0) * 1440);
      const align = rule.align === 'right' ? '\\qr' : rule.align === 'center' ? '\\qc' : '\\ql';
      const boldOn = rule.bold ? '\\b ' : '';
      const boldOff = rule.bold ? '\\b0' : '';
      const italOn = rule.italic ? '\\i ' : '';
      const italOff = rule.italic ? '\\i0' : '';
      const txt = rule.uppercase ? b.text.toUpperCase() : b.text;
      return `\\pard${align}\\li${leftTwips}\\ri${rightTwips}\\sb${rule.spaceBeforeLines * 240} ${boldOn}${italOn}${escapeRtf(txt)}${italOff}${boldOff}\\par`;
    })
    .join('\n');

  return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0\\fmodern\\fcharset0 Courier New;}}\\paperw12240\\paperh15840\\margl2160\\margr1440\\margt1440\\margb1440\\f0\\fs24\n{\\info{\\title ${escapeRtf(projectName)}}}\n${body}\n}`;
}

export function exportScreenplayToHtml(
  doc: ScreenplayDocument,
  projectName: string,
  opts?: ScreenplayExportOptions
): string {
  const prepared = filterDocumentForExport(doc, opts);
  const paginated = paginateScreenplay(prepared, {
    includeNotes: prepared.format.includeNotesInExport,
  });

  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const pagesHtml = paginated.pages
    .map((page) => {
      const slicesHtml = page.slices
        .map((slice) => {
          const marginLeftIn = slice.leftInch - prepared.format.marginsInch.left;
          const marginRightIn = slice.rightInch - prepared.format.marginsInch.right;
          const mt = `${slice.spaceBeforeLines * 12}pt`;
          const fw = slice.bold ? '700' : '400';
          const fs = slice.italic ? 'italic' : 'normal';
          const bg = slice.type === 'note' ? 'background:#fef3c7;padding:4px 8px;border-radius:4px;' : '';
          return `<div style="margin-top:${mt};margin-left:${marginLeftIn}in;margin-right:${marginRightIn}in;text-align:${slice.align};font-weight:${fw};font-style:${fs};${bg}">${slice.lines.map(escapeHtml).join('<br/>')}</div>`;
        })
        .join('');
      return `<section class="page"><div class="pg-num">${
        prepared.format.showPageNumbers && (page.pageNumber > 1 || prepared.format.firstPageNumbered)
          ? `${page.pageNumber}.`
          : ''
      }</div>${slicesHtml}</section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(prepared.coverPage.title || projectName)}</title>
<style>
  body { background:#e2e8f0; margin:0; padding:32px 16px; font-family:'Courier Prime','Courier New',monospace; font-size:12pt; line-height:12pt; color:#111; }
  .page { width:8.5in; min-height:11in; background:#fff; margin:0 auto 24px; padding:1in 1in 1in 1.5in; box-sizing:border-box; box-shadow:0 10px 30px rgba(0,0,0,0.12); position:relative; }
  .pg-num { position:absolute; top:0.5in; right:1in; }
  @media print { body { background:#fff; padding:0; } .page { box-shadow:none; margin:0; page-break-after:always; } }
</style>
</head>
<body>${pagesHtml}</body>
</html>`;
}

export interface ScreenplayImportResult {
  document: ScreenplayDocument;
  importedBlocksCount: number;
  detectedFormat: 'fdx' | 'fountain' | 'txt';
  warnings: string[];
}

export function importFdxScreenplay(xmlText: string, format?: ScreenplayFormatSettings): ScreenplayImportResult {
  const warnings: string[] = [];
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    throw new Error('El archivo FDX no tiene un XML válido.');
  }

  const fdxToType: Record<string, ScreenplayElementType> = {
    'Scene Heading': 'scene',
    Action: 'action',
    Character: 'character',
    Dialogue: 'dialogue',
    Parenthetical: 'parenthetical',
    Transition: 'transition',
    Shot: 'shot',
    'New Act': 'act',
    Act: 'act',
    General: 'note',
  };

  const paragraphs = Array.from(doc.querySelectorAll('Content > Paragraph'));
  const blocks: ScreenplayBlock[] = [];
  let unsupportedCount = 0;

  for (const p of paragraphs) {
    const rawType = p.getAttribute('Type') || 'Action';
    const mapped = fdxToType[rawType];
    if (!mapped && rawType) unsupportedCount += 1;
    const texts = Array.from(p.querySelectorAll('Text'))
      .map((t) => t.textContent ?? '')
      .join('');
    const clean = texts.trim();
    if (!clean) continue;
    const sn = p.getAttribute('Number') || undefined;
    blocks.push(createScreenplayBlock(mapped ?? 'action', clean, sn ? { sceneNumber: sn } : undefined));
  }

  if (unsupportedCount > 0) {
    warnings.push(`${unsupportedCount} párrafo(s) con tipo FDX no estándar se importaron como Acción.`);
  }
  if (blocks.length === 0) {
    blocks.push(createScreenplayBlock('scene', 'INT. ESCENA IMPORTADA - DÍA', { sceneNumber: '1' }));
    warnings.push('No se encontraron bloques de contenido; se creó una escena inicial.');
  }

  const finalBlocks = renumberScenesSequentially(blocks);
  const screenplay: ScreenplayDocument = {
    blocks: finalBlocks,
    characters: syncCharactersFromBlocks(finalBlocks, []),
    sceneNotes: {},
    format: format ?? createScreenplayFormatSettings('cine'),
    coverPage: createDefaultCoverPage(),
    viewMode: 'pages',
  };

  return {
    document: screenplay,
    importedBlocksCount: finalBlocks.length,
    detectedFormat: 'fdx',
    warnings,
  };
}

export function importFountainScreenplay(
  text: string,
  format?: ScreenplayFormatSettings
): ScreenplayImportResult {
  const warnings: string[] = [];
  const rawLines = text.replace(/\r\n/g, '\n').split('\n');
  const cover = createDefaultCoverPage();
  let startLine = 0;

  // Parse optional Fountain title page metadata
  const metaRe = /^(Title|Credit|Author|Authors|Source|Draft date|Contact|Copyright):\s*(.*)$/i;
  let sawMeta = false;
  for (let i = 0; i < Math.min(rawLines.length, 20); i++) {
    const line = rawLines[i].trim();
    if (!line && sawMeta) {
      startLine = i + 1;
      break;
    }
    const m = line.match(metaRe);
    if (m) {
      sawMeta = true;
      cover.enabled = true;
      const k = m[1].toLowerCase();
      const v = m[2].trim();
      if (k === 'title') cover.title = v.toUpperCase();
      else if (k === 'credit') cover.credit = v;
      else if (k === 'author' || k === 'authors') cover.author = v;
      else if (k === 'source') cover.source = v;
      else if (k === 'draft date') cover.draftDate = v;
      else if (k === 'contact') cover.contact = v;
      else if (k === 'copyright') cover.copyright = v;
      startLine = i + 1;
    } else if (i === 0) {
      break;
    }
  }

  const blocks: ScreenplayBlock[] = [];
  let inDialogueBlock = false;

  for (let i = startLine; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      inDialogueBlock = false;
      continue;
    }

    // Notes [[note]]
    const noteMatch = trimmed.match(/^\[\[(.*)\]\]$/);
    if (noteMatch) {
      blocks.push(createScreenplayBlock('note', noteMatch[1].trim()));
      inDialogueBlock = false;
      continue;
    }

    // Sections / Acts (# ACT I)
    if (/^#+\s+/.test(trimmed)) {
      blocks.push(createScreenplayBlock('act', trimmed.replace(/^#+\s+/, '').toUpperCase()));
      inDialogueBlock = false;
      continue;
    }

    // Forced scene heading (.SHOT or scene) or standard INT./EXT.
    if (/^\.(?!\.)/.test(trimmed) || /^(INT\.|EXT\.|INT\/EXT\.|INT\.\/EXT\.|I\/E\.)\s+/i.test(trimmed)) {
      const clean = trimmed.replace(/^\./, '').replace(/\s*#[^#]+#\s*$/, '').trim();
      const parsed = parseSceneHeading(clean);
      const type: ScreenplayElementType = parsed.prefix ? 'scene' : 'shot';
      blocks.push(createScreenplayBlock(type, clean.toUpperCase()));
      inDialogueBlock = false;
      continue;
    }

    // Transitions
    if (/^>\s*/.test(trimmed) && !/<$/.test(trimmed)) {
      blocks.push(createScreenplayBlock('transition', trimmed.replace(/^>\s*/, '').toUpperCase()));
      inDialogueBlock = false;
      continue;
    }
    if (/^[A-ZÁÉÍÓÚÑ\s]{3,28}:$/.test(trimmed)) {
      blocks.push(createScreenplayBlock('transition', trimmed));
      inDialogueBlock = false;
      continue;
    }

    // Parenthetical inside dialogue
    if (inDialogueBlock && trimmed.startsWith('(') && trimmed.endsWith(')')) {
      blocks.push(createScreenplayBlock('parenthetical', trimmed));
      continue;
    }

    // Dialogue lines immediately after character/parenthetical
    if (inDialogueBlock) {
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'dialogue') {
        prev.text = `${prev.text}\n${trimmed}`;
      } else {
        blocks.push(createScreenplayBlock('dialogue', trimmed));
      }
      continue;
    }

    // Character cue: forced @NAME or uppercase line followed by non-empty line
    const nextLine = rawLines[i + 1]?.trim() ?? '';
    const isForcedChar = trimmed.startsWith('@');
    const isUppercaseChar =
      nextLine.length > 0 &&
      trimmed.length <= 42 &&
      trimmed === trimmed.toUpperCase() &&
      /[A-ZÁÉÍÓÚÑ]/.test(trimmed) &&
      !/[.!?]$/.test(trimmed);

    if (isForcedChar || isUppercaseChar) {
      blocks.push(createScreenplayBlock('character', trimmed.replace(/^@/, '').toUpperCase()));
      inDialogueBlock = true;
      continue;
    }

    blocks.push(createScreenplayBlock('action', trimmed));
  }

  if (blocks.length === 0) {
    blocks.push(createScreenplayBlock('action', text.trim() || 'Escena inicial'));
    warnings.push('El archivo Fountain estaba vacío o no contenía bloques reconocibles.');
  }

  const finalBlocks = renumberScenesSequentially(blocks);
  return {
    document: {
      blocks: finalBlocks,
      characters: syncCharactersFromBlocks(finalBlocks, []),
      sceneNotes: {},
      format: format ?? createScreenplayFormatSettings('cine'),
      coverPage: cover,
      viewMode: 'pages',
    },
    importedBlocksCount: finalBlocks.length,
    detectedFormat: 'fountain',
    warnings,
  };
}

export function importTxtScreenplay(
  text: string,
  format?: ScreenplayFormatSettings
): ScreenplayImportResult {
  const res = importFountainScreenplay(text, format);
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  // Enhance heuristic for indented TXT files where character/dialogue were spaced
  const enhancedBlocks: ScreenplayBlock[] = [];
  let inDialogue = false;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      inDialogue = false;
      continue;
    }
    const leadingSpaces = raw.length - raw.trimStart().length;
    const prevType = enhancedBlocks[enhancedBlocks.length - 1]?.type;
    const autoType = detectBlockTypeOnInput(trimmed, 'action', prevType);

    if (autoType === 'scene') {
      enhancedBlocks.push(createScreenplayBlock('scene', trimmed.toUpperCase()));
      inDialogue = false;
      continue;
    }
    if (autoType === 'transition' || leadingSpaces >= 38) {
      enhancedBlocks.push(createScreenplayBlock('transition', trimmed.toUpperCase()));
      inDialogue = false;
      continue;
    }
    if (
      (leadingSpaces >= 18 && trimmed === trimmed.toUpperCase() && trimmed.length <= 38) ||
      (!inDialogue &&
        trimmed === trimmed.toUpperCase() &&
        trimmed.length <= 36 &&
        /[A-ZÁÉÍÓÚÑ]/.test(trimmed) &&
        (lines[i + 1]?.trim()?.length ?? 0) > 0 &&
        !/[.!?]$/.test(trimmed))
    ) {
      enhancedBlocks.push(createScreenplayBlock('character', trimmed));
      inDialogue = true;
      continue;
    }
    if (inDialogue && trimmed.startsWith('(') && trimmed.endsWith(')')) {
      enhancedBlocks.push(createScreenplayBlock('parenthetical', trimmed));
      continue;
    }
    if (inDialogue || leadingSpaces >= 8) {
      const prev = enhancedBlocks[enhancedBlocks.length - 1];
      if (prev && prev.type === 'dialogue') {
        prev.text = `${prev.text}\n${trimmed}`;
      } else {
        enhancedBlocks.push(createScreenplayBlock('dialogue', trimmed));
      }
      inDialogue = true;
      continue;
    }
    enhancedBlocks.push(createScreenplayBlock('action', trimmed));
  }

  const chosen = enhancedBlocks.length >= res.document.blocks.length ? enhancedBlocks : res.document.blocks;
  const finalBlocks = renumberScenesSequentially(chosen);
  return {
    document: {
      ...res.document,
      blocks: finalBlocks,
      characters: syncCharactersFromBlocks(finalBlocks, []),
    },
    importedBlocksCount: finalBlocks.length,
    detectedFormat: 'txt',
    warnings: res.warnings,
  };
}
