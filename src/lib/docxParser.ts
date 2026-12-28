import JSZip from 'jszip';
import type {
  ImageCropRect,
  MarginsMm,
  PageImageElement,
  PageTextElement,
  PaperOrientation,
  PaperPresetId,
  HeaderFooterBandConfig,
} from '../types/print';

export interface DocxExtractedAsset {
  tempId: string;
  relId: string;
  name: string;
  mimeType: string;
  widthPx: number;
  heightPx: number;
  blob: Blob;
  dataUrl: string;
}

export interface DocxParsedPage {
  pageNumber: number;
  widthMm: number;
  heightMm: number;
  orientation: PaperOrientation;
  paperPreset: PaperPresetId;
  marginsMm: MarginsMm;
  headerDistanceMm: number;
  footerDistanceMm: number;
  headerStyle?: Partial<HeaderFooterBandConfig>;
  footerStyle?: Partial<HeaderFooterBandConfig>;
  html: string;
  floatingImages: Array<{
    tempAssetId: string;
    element: Omit<PageImageElement, 'assetId'>;
  }>;
  floatingTextBoxes: PageTextElement[];
  importNotes: string[];
  headerText?: string;
  footerText?: string;
}

export interface ParsedDocxDocument {
  pages: DocxParsedPage[];
  assets: DocxExtractedAsset[];
  notes: string[];
}

function twipsToMm(twips: number): number {
  return (twips / 1440) * 25.4;
}

function emuToMm(emu: number): number {
  return (emu / 914400) * 25.4;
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
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function guessMimeType(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'image/png';
}

function normalizeHighlightColor(val: string | null): string | undefined {
  if (!val || val === 'none') return undefined;
  const map: Record<string, string> = {
    yellow: '#FEF08A',
    green: '#BBF7D0',
    cyan: '#A5F3FC',
    magenta: '#F5D0FE',
    blue: '#BFDBFE',
    red: '#FECACA',
    darkBlue: '#DBEAFE',
    darkCyan: '#CCFBF1',
    darkGreen: '#DCFCE7',
    darkMagenta: '#F3E8FF',
    darkRed: '#FEE2E2',
    darkYellow: '#FEF3C7',
    lightGray: '#E2E8F0',
    darkGray: '#CBD5E1',
  };
  return map[val] || (val.startsWith('#') ? val : `#${val}`);
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function readImageDimensions(
  blob: Blob
): Promise<{ widthPx: number; heightPx: number }> {
  try {
    const bitmap = await createImageBitmap(blob);
    const dims = { widthPx: bitmap.width, heightPx: bitmap.height };
    bitmap.close();
    return dims;
  } catch {
    return { widthPx: 400, heightPx: 300 };
  }
}

function getChildByLocalName(el: Element, localName: string): Element | undefined {
  return Array.from(el.children).find(
    (c) => (c.localName || c.nodeName.split(':').pop() || '').toLowerCase() === localName.toLowerCase()
  );
}

function getFirstDescendant(el: Element, localName: string): Element | undefined {
  const list = el.getElementsByTagName('*');
  for (let i = 0; i < list.length; i++) {
    const node = list[i];
    const ln = (node.localName || node.nodeName.split(':').pop() || '').toLowerCase();
    if (ln === localName.toLowerCase()) return node;
  }
  return undefined;
}

function getAllDescendants(el: Element, localName: string): Element[] {
  const result: Element[] = [];
  const list = el.getElementsByTagName('*');
  for (let i = 0; i < list.length; i++) {
    const node = list[i];
    const ln = (node.localName || node.nodeName.split(':').pop() || '').toLowerCase();
    if (ln === localName.toLowerCase()) result.push(node);
  }
  return result;
}

interface StyleMeta {
  name?: string;
  fontSizePt?: number;
  fontFamily?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right' | 'justify';
}

export async function parseDocxToStructuredPages(
  arrayBuffer: ArrayBuffer
): Promise<ParsedDocxDocument> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const documentXmlFile = zip.file('word/document.xml');
  if (!documentXmlFile) {
    throw new Error('No se encontró word/document.xml en el archivo Word.');
  }

  const parser = new DOMParser();
  const xmlText = await documentXmlFile.async('text');
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('No se pudo analizar la estructura XML del documento Word.');
  }

  const body = getFirstDescendant(xmlDoc.documentElement, 'body');
  if (!body) {
    throw new Error('El documento Word no contiene un cuerpo legible.');
  }

  // 1. Read relationships (word/_rels/document.xml.rels)
  const relMap = new Map<string, { type: string; target: string }>();
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (relsFile) {
    const relsXml = parser.parseFromString(await relsFile.async('text'), 'application/xml');
    const relNodes = getAllDescendants(relsXml.documentElement, 'Relationship');
    for (const rn of relNodes) {
      const id = rn.getAttribute('Id') || '';
      const target = rn.getAttribute('Target') || '';
      const type = rn.getAttribute('Type') || '';
      if (id && target) relMap.set(id, { type, target });
    }
  }

  // 2. Extract embedded images referenced by relationships
  const assets: DocxExtractedAsset[] = [];
  const assetByRelId = new Map<string, DocxExtractedAsset>();
  for (const [relId, rel] of relMap.entries()) {
    if (rel.type.includes('/image') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(rel.target)) {
      const normalizedPath = rel.target.startsWith('/')
        ? rel.target.slice(1)
        : rel.target.startsWith('word/')
          ? rel.target
          : `word/${rel.target.replace(/^\.\.\//, '')}`;
      const mediaFile = zip.file(normalizedPath);
      if (mediaFile) {
        const mime = guessMimeType(normalizedPath);
        const rawBytes = await mediaFile.async('uint8array');
        const blob = new Blob([rawBytes.slice()], { type: mime });
        const dims = await readImageDimensions(blob);
        const dataUrl = await blobToDataUrl(blob);
        const extracted: DocxExtractedAsset = {
          tempId: crypto.randomUUID(),
          relId,
          name: normalizedPath.split('/').pop() || `imagen-${relId}.png`,
          mimeType: mime,
          widthPx: dims.widthPx,
          heightPx: dims.heightPx,
          blob,
          dataUrl,
        };
        assets.push(extracted);
        assetByRelId.set(relId, extracted);
      }
    }
  }

  // 3. Parse word/styles.xml for fonts/sizes/headings
  const stylesMap = new Map<string, StyleMeta>();
  let defaultParagraphStyleMeta: StyleMeta | undefined;
  const stylesFile = zip.file('word/styles.xml');
  if (stylesFile) {
    try {
      const stylesXml = parser.parseFromString(await stylesFile.async('text'), 'application/xml');
      const styleEls = getAllDescendants(stylesXml.documentElement, 'style');
      for (const st of styleEls) {
        const styleId = st.getAttribute('w:styleId') || st.getAttribute('styleId') || '';
        if (!styleId) continue;
        const nameEl = getChildByLocalName(st, 'name');
        const rPr = getChildByLocalName(st, 'rPr');
        const pPr = getChildByLocalName(st, 'pPr');
        const meta: StyleMeta = {
          name: nameEl?.getAttribute('w:val') || nameEl?.getAttribute('val') || styleId,
        };
        if (rPr) {
          const sz = getChildByLocalName(rPr, 'sz');
          const szVal = parseInt(sz?.getAttribute('w:val') || sz?.getAttribute('val') || '', 10);
          if (Number.isFinite(szVal) && szVal > 0) meta.fontSizePt = szVal / 2;
          const fonts = getChildByLocalName(rPr, 'rFonts');
          const ff =
            fonts?.getAttribute('w:ascii') ||
            fonts?.getAttribute('w:hAnsi') ||
            fonts?.getAttribute('ascii');
          if (ff) meta.fontFamily = ff;
          const color = getChildByLocalName(rPr, 'color');
          const cVal = color?.getAttribute('w:val') || color?.getAttribute('val');
          if (cVal && cVal !== 'auto') meta.color = `#${cVal}`;
          if (getChildByLocalName(rPr, 'b')) meta.bold = true;
          if (getChildByLocalName(rPr, 'i')) meta.italic = true;
        }
        if (pPr) {
          const jc = getChildByLocalName(pPr, 'jc');
          const jVal = (jc?.getAttribute('w:val') || jc?.getAttribute('val') || '').toLowerCase();
          if (jVal === 'center' || jVal === 'right' || jVal === 'left') meta.align = jVal;
          else if (jVal === 'both') meta.align = 'justify';
        }
        stylesMap.set(styleId, meta);
        const styleType = st.getAttribute('w:type') || st.getAttribute('type') || '';
        const isDefault = st.getAttribute('w:default') === '1' || st.getAttribute('default') === '1';
        if (isDefault && (!styleType || styleType === 'paragraph')) {
          defaultParagraphStyleMeta = meta;
        }
      }
    } catch {
      // styles.xml optional
    }
  }

  // 4. Parse page dimensions & margins from w:sectPr
  const sectPr = getFirstDescendant(body, 'sectPr');
  let widthMm = 210;
  let heightMm = 297;
  let marginsMm: MarginsMm = { top: 20, right: 20, bottom: 20, left: 20 };
  let headerDistanceMm = 12.7;
  let footerDistanceMm = 12.7;

  if (sectPr) {
    const pgSz = getChildByLocalName(sectPr, 'pgSz');
    if (pgSz) {
      const wTw = parseInt(pgSz.getAttribute('w:w') || pgSz.getAttribute('w') || '', 10);
      const hTw = parseInt(pgSz.getAttribute('w:h') || pgSz.getAttribute('h') || '', 10);
      if (Number.isFinite(wTw) && wTw > 500) widthMm = Number(twipsToMm(wTw).toFixed(1));
      if (Number.isFinite(hTw) && hTw > 500) heightMm = Number(twipsToMm(hTw).toFixed(1));
    }
    const pgMar = getChildByLocalName(sectPr, 'pgMar');
    if (pgMar) {
      const readMar = (attr: string, fallback: number) => {
        const raw = parseInt(
          pgMar.getAttribute(`w:${attr}`) || pgMar.getAttribute(attr) || '',
          10
        );
        return Number.isFinite(raw) ? Math.max(4, Number(twipsToMm(raw).toFixed(1))) : fallback;
      };
      marginsMm = {
        top: readMar('top', 20),
        right: readMar('right', 20),
        bottom: readMar('bottom', 20),
        left: readMar('left', 20),
      };
      const readDistance = (attr: 'header' | 'footer', fallback: number) => {
        const raw = parseInt(pgMar!.getAttribute(`w:${attr}`) || pgMar!.getAttribute(attr) || '', 10);
        return Number.isFinite(raw) ? Math.max(2, Number(twipsToMm(raw).toFixed(1))) : fallback;
      };
      headerDistanceMm = readDistance('header', 12.7);
      footerDistanceMm = readDistance('footer', 12.7);
    }
  }

  // Resolve the section's linked Word header/footer parts and retain their
  // typography instead of flattening every band to unstyled plain text.
  const readSectionBand = async (kind: 'header' | 'footer'): Promise<{
    text: string;
    style: Partial<HeaderFooterBandConfig>;
  }> => {
    const referenceTag = kind === 'header' ? 'headerReference' : 'footerReference';
    const refEl = getAllDescendants(sectPr || body, referenceTag).find((el) =>
      (el.getAttribute('w:type') || el.getAttribute('type') || 'default') === 'default'
    );
    const relId = refEl?.getAttribute('r:id') || refEl?.getAttribute('id') || '';
    const target = relId ? relMap.get(relId)?.target : '';
    if (!target) return { text: '', style: {} };
    const normalizedPath = target.startsWith('/') ? target.slice(1)
      : target.startsWith('word/') ? target : `word/${target.replace(/^\.\.\//, '')}`;
    const part = zip.file(normalizedPath);
    if (!part) return { text: '', style: {} };
    try {
      const bandXml = parser.parseFromString(await part.async('text'), 'application/xml');
      const paragraphs = getAllDescendants(bandXml.documentElement, 'p');
      const text = paragraphs.map((paragraph) =>
        getAllDescendants(paragraph, 't').map((node) => node.textContent || '').join('')
      ).filter(Boolean).join(' · ');
      const firstParagraph = paragraphs[0];
      const pPr = firstParagraph ? getChildByLocalName(firstParagraph, 'pPr') : undefined;
      const jc = pPr ? getChildByLocalName(pPr, 'jc') : undefined;
      const alignVal = (jc?.getAttribute('w:val') || jc?.getAttribute('val') || '').toLowerCase();
      const align = alignVal === 'center' ? 'center' : alignVal === 'right' ? 'right' : 'left';
      const firstRun = firstParagraph ? getFirstDescendant(firstParagraph, 'r') : undefined;
      const rPr = firstRun ? getChildByLocalName(firstRun, 'rPr') : undefined;
      const fonts = rPr ? getChildByLocalName(rPr, 'rFonts') : undefined;
      const fontFamily = fonts?.getAttribute('w:ascii') || fonts?.getAttribute('w:hAnsi') || fonts?.getAttribute('ascii');
      const sz = rPr ? getChildByLocalName(rPr, 'sz') : undefined;
      const szVal = parseInt(sz?.getAttribute('w:val') || sz?.getAttribute('val') || '', 10);
      const colorEl = rPr ? getChildByLocalName(rPr, 'color') : undefined;
      const colorVal = colorEl?.getAttribute('w:val') || colorEl?.getAttribute('val') || '';
      const style: Partial<HeaderFooterBandConfig> = {
        align,
        ...(fontFamily ? { fontFamily } : {}),
        ...(Number.isFinite(szVal) && szVal > 0 ? { fontSizePt: szVal / 2 } : {}),
        ...(colorVal && colorVal !== 'auto' ? { color: `#${colorVal}` } : {}),
        bold: Boolean(rPr && getChildByLocalName(rPr, 'b')),
        italic: Boolean(rPr && getChildByLocalName(rPr, 'i')),
      };
      return { text, style };
    } catch {
      return { text: '', style: {} };
    }
  };
  const [headerBand, footerBand] = await Promise.all([
    readSectionBand('header'),
    readSectionBand('footer'),
  ]);
  const headerText = headerBand.text;
  const footerText = footerBand.text;

  const orientation: PaperOrientation = widthMm > heightMm ? 'horizontal' : 'vertical';
  const paperPreset = matchPaperPreset(widthMm, heightMm);
  const printableWMm = Math.max(40, widthMm - marginsMm.left - marginsMm.right);
  const printableHMm = Math.max(60, heightMm - marginsMm.top - marginsMm.bottom);

  // 5. Walk w:body children into logical blocks split into pages
  interface PageBucket {
    htmlParts: string[];
    floatingImages: Array<{
      tempAssetId: string;
      element: Omit<PageImageElement, 'assetId'>;
    }>;
    floatingTextBoxes: PageTextElement[];
    estimatedHeightMm: number;
  }

  const pages: PageBucket[] = [{ htmlParts: [], floatingImages: [], floatingTextBoxes: [], estimatedHeightMm: 0 }];
  let currentPage = pages[0];
  let unsupportedCount = 0;
  // Floating objects are staged while a paragraph is parsed, then attached
  // only after pagination decides which page owns that paragraph.
  let pendingFloatingImages: PageBucket['floatingImages'] = [];
  let pendingFloatingTextBoxes: PageTextElement[] = [];

  const pushNewPage = () => {
    const next: PageBucket = { htmlParts: [], floatingImages: [], floatingTextBoxes: [], estimatedHeightMm: 0 };
    pages.push(next);
    currentPage = next;
  };

  const renderRunElement = (r: Element, inheritedMeta?: StyleMeta): { html: string; hasPageBreak: boolean; estImageMm: number } => {
    let hasPageBreak = false;
    let estImageMm = 0;

    // Detect explicit page break inside run
    const brs = getAllDescendants(r, 'br');
    if (getFirstDescendant(r, 'lastRenderedPageBreak')) hasPageBreak = true;
    for (const br of brs) {
      const bType = (br.getAttribute('w:type') || br.getAttribute('type') || '').toLowerCase();
      if (bType === 'page') hasPageBreak = true;
    }

    // Check embedded drawings inside run
    const drawings = getAllDescendants(r, 'drawing');
    let drawingHtml = '';
    for (const d of drawings) {
      const blip = getFirstDescendant(d, 'blip');
      const rId = blip?.getAttribute('r:embed') || blip?.getAttribute('embed') || '';
      const asset = rId ? assetByRelId.get(rId) : undefined;
      if (!asset) continue;

      const extent = getFirstDescendant(d, 'extent');
      const cxEmu = parseInt(extent?.getAttribute('cx') || '', 10);
      const cyEmu = parseInt(extent?.getAttribute('cy') || '', 10);
      let imgWMm = Number.isFinite(cxEmu) && cxEmu > 0 ? emuToMm(cxEmu) : 70;
      let imgHMm = Number.isFinite(cyEmu) && cyEmu > 0 ? emuToMm(cyEmu) : (imgWMm * asset.heightPx) / Math.max(1, asset.widthPx);

      const srcRect = getFirstDescendant(d, 'srcRect');
      let crop: ImageCropRect | undefined;
      if (srcRect && asset.widthPx > 0 && asset.heightPx > 0) {
        const l = parseInt(srcRect.getAttribute('l') || '0', 10) / 100000;
        const t = parseInt(srcRect.getAttribute('t') || '0', 10) / 100000;
        const r = parseInt(srcRect.getAttribute('r') || '0', 10) / 100000;
        const b = parseInt(srcRect.getAttribute('b') || '0', 10) / 100000;
        if (l > 0 || t > 0 || r > 0 || b > 0) {
          const xPx = Math.round(l * asset.widthPx);
          const yPx = Math.round(t * asset.heightPx);
          const wPx = Math.max(16, Math.round((1 - l - r) * asset.widthPx));
          const hPx = Math.max(16, Math.round((1 - t - b) * asset.heightPx));
          crop = { xPx, yPx, widthPx: wPx, heightPx: hPx };
          imgHMm = Number((imgWMm * (hPx / Math.max(1, wPx))).toFixed(1));
        }
      }

      if (imgWMm > printableWMm) {
        const ratio = printableWMm / imgWMm;
        imgWMm = printableWMm;
        imgHMm *= ratio;
      }

      const anchorEl = getFirstDescendant(d, 'anchor');
      if (anchorEl) {
        // Floating wrapped Word image -> emit as floating PageImageElement
        const wrapNone = getFirstDescendant(anchorEl, 'wrapNone');
        const behindDoc = anchorEl.getAttribute('behindDoc') === '1';
        const wrapMode = behindDoc ? 'behind' : wrapNone ? 'in-front' : 'square';
        const positionH = getFirstDescendant(anchorEl, 'positionH');
        const positionV = getFirstDescendant(anchorEl, 'positionV');
        const hOffsetEl = positionH ? getFirstDescendant(positionH, 'posOffset') : undefined;
        const vOffsetEl = positionV ? getFirstDescendant(positionV, 'posOffset') : undefined;
        const hAlign = positionH ? getFirstDescendant(positionH, 'align')?.textContent?.trim() : '';
        const vAlign = positionV ? getFirstDescendant(positionV, 'align')?.textContent?.trim() : '';
        const hRelative = positionH?.getAttribute('relativeFrom') || 'column';
        const vRelative = positionV?.getAttribute('relativeFrom') || 'paragraph';
        const hOffsetMm = hOffsetEl ? emuToMm(parseInt(hOffsetEl.textContent || '0', 10)) : 0;
        const vOffsetMm = vOffsetEl ? emuToMm(parseInt(vOffsetEl.textContent || '0', 10)) : 0;
        const hRegionStart = hRelative === 'page' ? 0 : marginsMm.left;
        const hRegionWidth = hRelative === 'page' ? widthMm : printableWMm;
        const vRegionStart = vRelative === 'page' ? 0
          : vRelative === 'margin' ? marginsMm.top
          : marginsMm.top + currentPage.estimatedHeightMm;
        const vRegionHeight = vRelative === 'page' ? heightMm
          : vRelative === 'margin' ? printableHMm
          : Math.max(imgHMm, 5.6);
        const alignedX = hAlign === 'center' ? hRegionStart + (hRegionWidth - imgWMm) / 2
          : hAlign === 'right' ? hRegionStart + hRegionWidth - imgWMm
          : hRegionStart + hOffsetMm;
        const alignedY = vAlign === 'center' ? vRegionStart + (vRegionHeight - imgHMm) / 2
          : vAlign === 'bottom' ? vRegionStart + vRegionHeight - imgHMm
          : vRegionStart + vOffsetMm;
        const centerXMm = Math.max(imgWMm / 2, Math.min(widthMm - imgWMm / 2, alignedX + imgWMm / 2));
        const centerYMm = Math.max(imgHMm / 2, Math.min(heightMm - imgHMm / 2, alignedY + imgHMm / 2));
        pendingFloatingImages.push({
          tempAssetId: asset.tempId,
          element: {
            kind: 'image',
            id: crypto.randomUUID(),
            name: asset.name,
            centerXMm,
            centerYMm,
            widthMm: Number(imgWMm.toFixed(1)),
            heightMm: Number(imgHMm.toFixed(1)),
            angle: 0,
            opacity: 1,
            naturalWidthPx: asset.widthPx,
            naturalHeightPx: asset.heightPx,
            lockAspectRatio: true,
            wrapMode,
            anchorMode: 'move-with-text',
            crop,
          },
        });
      } else {
        // Inline Word image -> render directly inside HTML paragraph
        drawingHtml += `<img src="${asset.dataUrl}" data-asset-id="${asset.tempId}" alt="${escapeHtml(asset.name)}" style="width:${imgWMm.toFixed(1)}mm;height:${imgHMm.toFixed(1)}mm;max-width:100%;display:inline-block;vertical-align:middle;margin:2mm 1mm;" />`;
        estImageMm += imgHMm + 3;
      }
    }

    // Word text boxes (w:txbxContent) are independent drawing objects. The
    // previous importer ignored them completely, which made whole pages such
    // as synopses disappear. Keep them as editable positioned text elements.
    for (const drawing of drawings) {
      const txbx = getFirstDescendant(drawing, 'txbxContent');
      if (!txbx) continue;
      const anchor = getFirstDescendant(drawing, 'anchor');
      const extent = getFirstDescendant(drawing, 'extent');
      const cx = parseInt(extent?.getAttribute('cx') || '', 10);
      const cy = parseInt(extent?.getAttribute('cy') || '', 10);
      const boxW = Math.max(18, Math.min(printableWMm, Number.isFinite(cx) && cx > 0 ? emuToMm(cx) : 90));
      const boxH = Math.max(8, Math.min(printableHMm, Number.isFinite(cy) && cy > 0 ? emuToMm(cy) : 45));
      const posH = anchor ? getFirstDescendant(anchor, 'positionH') : undefined;
      const posV = anchor ? getFirstDescendant(anchor, 'positionV') : undefined;
      const hOffset = posH ? getFirstDescendant(posH, 'posOffset') : undefined;
      const vOffset = posV ? getFirstDescendant(posV, 'posOffset') : undefined;
      const hAlign = posH ? getFirstDescendant(posH, 'align')?.textContent?.trim() : '';
      const vAlign = posV ? getFirstDescendant(posV, 'align')?.textContent?.trim() : '';
      const hRelative = posH?.getAttribute('relativeFrom') || 'column';
      const vRelative = posV?.getAttribute('relativeFrom') || 'paragraph';
      const xRegionStart = hRelative === 'page' ? 0 : marginsMm.left;
      const xRegionWidth = hRelative === 'page' ? widthMm : printableWMm;
      const yRegionStart = vRelative === 'page' ? 0
        : vRelative === 'margin' ? marginsMm.top
        : marginsMm.top + currentPage.estimatedHeightMm;
      const yRegionHeight = vRelative === 'page' ? heightMm
        : vRelative === 'margin' ? printableHMm
        : Math.max(boxH, 5.6);
      const x = hAlign === 'center' ? xRegionStart + (xRegionWidth - boxW) / 2
        : hAlign === 'right' ? xRegionStart + xRegionWidth - boxW
        : xRegionStart + (hOffset ? emuToMm(parseInt(hOffset.textContent || '0', 10)) : 0);
      const y = vAlign === 'center' ? yRegionStart + (yRegionHeight - boxH) / 2
        : vAlign === 'bottom' ? yRegionStart + yRegionHeight - boxH
        : yRegionStart + (vOffset ? emuToMm(parseInt(vOffset.textContent || '0', 10)) : 0);

      const paragraphs = getAllDescendants(txbx, 'p');
      const html = paragraphs.map((paragraph) => {
        const pPr = getChildByLocalName(paragraph, 'pPr');
        const jc = pPr ? getChildByLocalName(pPr, 'jc') : undefined;
        const align = jc?.getAttribute('w:val') || jc?.getAttribute('val') || 'left';
        const runs = getAllDescendants(paragraph, 'r').map((run) => {
          const text = getAllDescendants(run, 't').map((node) => node.textContent || '').join('');
          if (!text) return '';
          const props = getChildByLocalName(run, 'rPr');
          const fonts = props ? getChildByLocalName(props, 'rFonts') : undefined;
          const font = fonts?.getAttribute('w:ascii') || fonts?.getAttribute('w:hAnsi');
          const size = props ? getChildByLocalName(props, 'sz') : undefined;
          const halfPoints = parseInt(size?.getAttribute('w:val') || '', 10);
          const color = props ? getChildByLocalName(props, 'color') : undefined;
          const colorValue = color?.getAttribute('w:val');
          const styles = [
            font ? `font-family:${escapeHtml(font)},sans-serif` : '',
            Number.isFinite(halfPoints) && halfPoints > 0 ? `font-size:${halfPoints / 2}pt` : '',
            colorValue && colorValue !== 'auto' ? `color:#${colorValue}` : '',
          ].filter(Boolean).join(';');
          let value = escapeHtml(text);
          if (styles) value = `<span style="${styles}">${value}</span>`;
          if (props && getChildByLocalName(props, 'b')) value = `<strong>${value}</strong>`;
          if (props && getChildByLocalName(props, 'i')) value = `<em>${value}</em>`;
          if (props && getChildByLocalName(props, 'u')) value = `<u>${value}</u>`;
          return value;
        }).join('');
        return `<p style="text-align:${['left','center','right','justify'].includes(align) ? align : 'left'};margin:0 0 2mm 0;">${runs || '<br />'}</p>`;
      }).join('');
      if (html.trim()) {
        pendingFloatingTextBoxes.push({
          kind: 'text',
          id: crypto.randomUUID(),
          name: 'Cuadro de texto importado de Word',
          centerXMm: Math.max(boxW / 2, Math.min(widthMm - boxW / 2, x + boxW / 2)),
          centerYMm: Math.max(boxH / 2, Math.min(heightMm - boxH / 2, y + boxH / 2)),
          widthMm: boxW,
          heightMm: boxH,
          angle: 0,
          opacity: 1,
          visible: true,
          html,
          backgroundColor: 'transparent',
          paddingMm: 1,
          verticalAlign: 'top',
        });
      }
    }

    const rPr = getChildByLocalName(r, 'rPr');
    const isBold = Boolean(rPr && getChildByLocalName(rPr, 'b')) || Boolean(inheritedMeta?.bold);
    const isItalic = Boolean(rPr && getChildByLocalName(rPr, 'i')) || Boolean(inheritedMeta?.italic);
    const uEl = rPr ? getChildByLocalName(rPr, 'u') : undefined;
    const isUnderline = Boolean(uEl && (uEl.getAttribute('w:val') || 'single') !== 'none');
    const isStrike = Boolean(rPr && getChildByLocalName(rPr, 'strike'));

    let fontSizePt = inheritedMeta?.fontSizePt;
    let fontFamily = inheritedMeta?.fontFamily;
    let color = inheritedMeta?.color;
    let bgColor: string | undefined;

    if (rPr) {
      const sz = getChildByLocalName(rPr, 'sz');
      const szVal = parseInt(sz?.getAttribute('w:val') || sz?.getAttribute('val') || '', 10);
      if (Number.isFinite(szVal) && szVal > 0) fontSizePt = szVal / 2;

      const rFonts = getChildByLocalName(rPr, 'rFonts');
      const ff =
        rFonts?.getAttribute('w:ascii') ||
        rFonts?.getAttribute('w:hAnsi') ||
        rFonts?.getAttribute('ascii');
      if (ff) fontFamily = ff;

      const cEl = getChildByLocalName(rPr, 'color');
      const cVal = cEl?.getAttribute('w:val') || cEl?.getAttribute('val');
      if (cVal && cVal !== 'auto') color = `#${cVal}`;

      const hi = getChildByLocalName(rPr, 'highlight');
      if (hi) {
        bgColor = normalizeHighlightColor(hi.getAttribute('w:val') || hi.getAttribute('val'));
      }
    }

    const tNodes = getAllDescendants(r, 't');
    let text = '';
    for (const t of tNodes) {
      text += t.textContent || '';
    }
    const tabs = getAllDescendants(r, 'tab');
    const tabPrefix = tabs.length > 0 ? '&nbsp;&nbsp;&nbsp;&nbsp;' : '';

    let safe = text ? escapeHtml(text) : '';
    if (safe) {
      const inlineStyles: string[] = [];
      if (fontFamily) inlineStyles.push(`font-family:${escapeHtml(fontFamily)}, sans-serif`);
      if (fontSizePt) inlineStyles.push(`font-size:${fontSizePt}pt`);
      if (color) inlineStyles.push(`color:${color}`);
      if (bgColor) inlineStyles.push(`background-color:${bgColor}`);
      if (isUnderline) inlineStyles.push('text-decoration:underline');
      if (isStrike) inlineStyles.push('text-decoration:line-through');

      if (inlineStyles.length > 0) {
        safe = `<span style="${inlineStyles.join(';')}">${safe}</span>`;
      }
      if (isBold) safe = `<strong>${safe}</strong>`;
      if (isItalic) safe = `<em>${safe}</em>`;
    }

    const lineBreakHtml = brs
      .filter((br) => (br.getAttribute('w:type') || br.getAttribute('type') || '').toLowerCase() !== 'page')
      .map(() => '<br />')
      .join('');
    return {
      html: `${tabPrefix}${drawingHtml}${safe}${lineBreakHtml}`,
      hasPageBreak,
      estImageMm,
    };
  };

  const renderParagraphElement = (pEl: Element): { html: string; pageBreakBefore: boolean; pageBreakAfter: boolean; estMm: number } => {
    const pPr = getChildByLocalName(pEl, 'pPr');
    const pStyleEl = pPr ? getChildByLocalName(pPr, 'pStyle') : undefined;
    const styleId = pStyleEl?.getAttribute('w:val') || pStyleEl?.getAttribute('val') || '';
    const styleMeta = (styleId ? stylesMap.get(styleId) : undefined) ?? defaultParagraphStyleMeta;
    const styleName = `${styleId} ${styleMeta?.name || ''}`.toLowerCase();

    let tag: 'p' | 'h1' | 'h2' | 'h3' = 'p';
    if (/heading\s*1|t[ií]tulo\s*1|\btitle\b/.test(styleName)) tag = 'h1';
    else if (/heading\s*2|t[ií]tulo\s*2|\bsubtitle\b/.test(styleName)) tag = 'h2';
    else if (/heading\s*3|t[ií]tulo\s*3/.test(styleName)) tag = 'h3';

    let align = styleMeta?.align || 'left';
    if (pPr) {
      const jc = getChildByLocalName(pPr, 'jc');
      const jVal = (jc?.getAttribute('w:val') || jc?.getAttribute('val') || '').toLowerCase();
      if (jVal === 'center' || jVal === 'right' || jVal === 'left') align = jVal;
      else if (jVal === 'both') align = 'justify';
    }

    const pageBreakBefore = Boolean(pPr && getChildByLocalName(pPr, 'pageBreakBefore'));
    const paragraphSection = pPr ? getChildByLocalName(pPr, 'sectPr') : undefined;
    const sectionType = paragraphSection ? getChildByLocalName(paragraphSection, 'type') : undefined;
    const sectionBreakType = sectionType?.getAttribute('w:val') || sectionType?.getAttribute('val') || 'nextPage';
    const hasSectionPageBreak = Boolean(paragraphSection && sectionBreakType !== 'continuous');
    const hasListNum = Boolean(pPr && getChildByLocalName(pPr, 'numPr'));
    const framePr = pPr ? getChildByLocalName(pPr, 'framePr') : undefined;
    const dropCapMode = framePr?.getAttribute('w:dropCap') || framePr?.getAttribute('dropCap') || '';
    const dropCapLines = Math.max(2, Math.min(6, parseInt(framePr?.getAttribute('w:lines') || framePr?.getAttribute('lines') || '3', 10) || 3));
    const ind = pPr ? getChildByLocalName(pPr, 'ind') : undefined;
    const spacing = pPr ? getChildByLocalName(pPr, 'spacing') : undefined;
    const leftIndent = parseInt(ind?.getAttribute('w:left') || ind?.getAttribute('left') || '0', 10);
    const firstLineIndent = parseInt(ind?.getAttribute('w:firstLine') || ind?.getAttribute('firstLine') || '0', 10);
    const hangingIndent = parseInt(ind?.getAttribute('w:hanging') || ind?.getAttribute('hanging') || '0', 10);
    const beforeTwips = parseInt(spacing?.getAttribute('w:before') || spacing?.getAttribute('before') || '0', 10);
    const afterTwips = parseInt(spacing?.getAttribute('w:after') || spacing?.getAttribute('after') || '0', 10);
    const lineRule = spacing?.getAttribute('w:lineRule') || spacing?.getAttribute('lineRule') || '';
    const lineTwips = parseInt(spacing?.getAttribute('w:line') || spacing?.getAttribute('line') || '0', 10);

    let innerHtml = '';
    let pageBreakAfter = hasSectionPageBreak;
    let estImageMm = 0;

    for (const child of Array.from(pEl.children)) {
      const cn = (child.localName || child.nodeName.split(':').pop() || '').toLowerCase();
      if (cn === 'r') {
        const res = renderRunElement(child, styleMeta);
        innerHtml += res.html;
        if (res.hasPageBreak) pageBreakAfter = true;
        estImageMm += res.estImageMm;
      } else if (cn === 'hyperlink') {
        const relId = child.getAttribute('r:id') || child.getAttribute('id') || '';
        const href = relId ? relMap.get(relId)?.target : '';
        let linkInner = '';
        for (const rChild of Array.from(child.children)) {
          const rName = (rChild.localName || '').toLowerCase();
          if (rName === 'r') {
            const res = renderRunElement(rChild, styleMeta);
            linkInner += res.html;
          }
        }
        if (linkInner) {
          innerHtml += href
            ? `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">${linkInner}</a>`
            : linkInner;
        }
      } else if (cn === 'ins') {
        for (const rChild of getAllDescendants(child, 'r')) {
          const res = renderRunElement(rChild, styleMeta);
          innerHtml += res.html;
        }
      }
    }

    const plainTextLen = innerHtml.replace(/<[^>]+>/g, '').trim().length;
    const charsPerLine = Math.max(32, Math.floor(printableWMm * 0.52));
    const lines = Math.max(1, Math.ceil(plainTextLen / charsPerLine));
    const lineMm = tag === 'h1' ? 8.5 : tag === 'h2' ? 7 : 5.6;
    const estMm = Math.max(lineMm, lines * lineMm + estImageMm + 2.5);

    const styleAttrs: string[] = [];
    if (align !== 'left') styleAttrs.push(`text-align:${align}`);
    if (hasListNum) styleAttrs.push('padding-left:6mm');

    if (leftIndent > 0) styleAttrs.push(`margin-left:${twipsToMm(leftIndent).toFixed(2)}mm`);
    if (firstLineIndent > 0) styleAttrs.push(`text-indent:${twipsToMm(firstLineIndent).toFixed(2)}mm`);
    if (hangingIndent > 0) styleAttrs.push(`text-indent:-${twipsToMm(hangingIndent).toFixed(2)}mm`);
    if (beforeTwips > 0) styleAttrs.push(`margin-top:${twipsToMm(beforeTwips).toFixed(2)}mm`);
    if (afterTwips > 0) styleAttrs.push(`margin-bottom:${twipsToMm(afterTwips).toFixed(2)}mm`);
    if (lineTwips > 0) styleAttrs.push(`line-height:${lineRule === 'exact' ? twipsToMm(lineTwips).toFixed(2) + 'mm' : (lineTwips / 240).toFixed(2)}`);
    if (dropCapMode && innerHtml.trim()) {
      const firstText = innerHtml.match(/^(.*?<\/span>|.*?<\/strong>|.*?<\/em>|[^<]+)/);
      if (firstText?.[0]) {
        const token = firstText[0];
        const plain = token.replace(/<[^>]+>/g, '');
        const initial = Array.from(plain)[0];
        if (initial) {
          const escapedInitial = escapeHtml(initial);
          const remainder = token.startsWith('<') ? token.replace(/>([^<\s])/, '>') : token.slice(initial.length);
          const capHtml = `<span data-printapp-dropcap="true"  style="display:inline-block;font-size:${(dropCapLines * 1.25).toFixed(1)}em;line-height:1;font-weight:700;vertical-align:baseline;">${escapedInitial}</span>`;
          innerHtml = innerHtml.replace(token, capHtml + remainder);
          styleAttrs.push('display:flow-root');
        }
      }
    }
    const bulletPrefix = hasListNum && innerHtml.trim() ? '• ' : '';
    const styleStr = styleAttrs.length > 0 ? ` style="${styleAttrs.join(';')}"` : '';
    const html = innerHtml.trim()
      ? `<${tag}${styleStr}>${bulletPrefix}${innerHtml}</${tag}>`
      : '<p><br></p>';

    return { html, pageBreakBefore, pageBreakAfter, estMm };
  };

  for (const child of Array.from(body.children)) {
    pendingFloatingImages = [];
    pendingFloatingTextBoxes = [];
    const ln = (child.localName || child.nodeName.split(':').pop() || '').toLowerCase();
    if (ln === 'p') {
      const pRes = renderParagraphElement(child);
      if (pRes.pageBreakBefore && (currentPage.htmlParts.length > 0 || currentPage.floatingImages.length > 0 || currentPage.floatingTextBoxes.length > 0)) {
        pushNewPage();
      }
      if (
        currentPage.estimatedHeightMm + pRes.estMm > printableHMm &&
        currentPage.htmlParts.length > 0
      ) {
        pushNewPage();
      }
      currentPage.htmlParts.push(pRes.html);
      currentPage.floatingImages.push(...pendingFloatingImages);
      currentPage.floatingTextBoxes.push(...pendingFloatingTextBoxes);
      currentPage.estimatedHeightMm += pRes.estMm;
      if (pRes.pageBreakAfter) {
        pushNewPage();
      }
    } else if (ln === 'tbl') {
      const rows = getAllDescendants(child, 'tr');
      let tableHtml = '<table border="1" style="border-collapse:collapse;width:100%;margin:4pt 0;"><tbody>';
      for (const row of rows) {
        tableHtml += '<tr>';
        for (const cell of Array.from(row.children)) {
          const cln = (cell.localName || '').toLowerCase();
          if (cln !== 'tc') continue;
          const tcPr = getChildByLocalName(cell, 'tcPr');
          const shd = tcPr ? getChildByLocalName(tcPr, 'shd') : undefined;
          const fillHex = shd?.getAttribute('w:fill') || shd?.getAttribute('fill');
          const cellBg =
            fillHex && fillHex !== 'auto' && fillHex !== 'FFFFFF'
              ? `background-color:#${fillHex};`
              : '';
          const gridSpanEl = tcPr ? getChildByLocalName(tcPr, 'gridSpan') : undefined;
          const colspanVal = parseInt(
            gridSpanEl?.getAttribute('w:val') || gridSpanEl?.getAttribute('val') || '1',
            10
          );
          const colspanAttr = colspanVal > 1 ? ` colspan="${colspanVal}"` : '';
          const cellPs = Array.from(cell.children)
            .filter((c) => (c.localName || '').toLowerCase() === 'p')
            .map((p) => renderParagraphElement(p).html)
            .join('');
          tableHtml += `<td${colspanAttr} style="padding:4px 6px;border:1px solid #cbd5e1;${cellBg}">${cellPs || '&nbsp;'}</td>`;
        }
        tableHtml += '</tr>';
      }
      tableHtml += '</tbody></table>';
      const estTblMm = Math.max(12, rows.length * 8 + 4);
      if (
        currentPage.estimatedHeightMm + estTblMm > printableHMm &&
        currentPage.htmlParts.length > 0
      ) {
        pushNewPage();
      }
      currentPage.htmlParts.push(tableHtml);
      currentPage.floatingImages.push(...pendingFloatingImages);
      currentPage.floatingTextBoxes.push(...pendingFloatingTextBoxes);
      currentPage.estimatedHeightMm += estTblMm;
    } else if (ln !== 'sectpr') {
      unsupportedCount++;
    }
  }

  // Drop trailing blank page generated by a trailing <w:br w:type="page"/>
  while (
    pages.length > 1 &&
    pages[pages.length - 1].htmlParts.every((h) => h === '<p><br></p>') &&
    pages[pages.length - 1].floatingImages.length === 0
  ) {
    pages.pop();
  }

  const globalNotes: string[] = [];
  if (unsupportedCount > 0) {
    globalNotes.push(
      'Algunos bloques especiales de Word (p. ej. controles XML avanzados) se omitieron para mantener el documento limpio y editable.'
    );
  }

  return {
    pages: pages.map((p, idx) => ({
      pageNumber: idx + 1,
      widthMm,
      heightMm,
      orientation,
      paperPreset,
      marginsMm,
      headerDistanceMm,
      footerDistanceMm,
      headerStyle: headerBand.style,
      footerStyle: footerBand.style,
      html: p.htmlParts.join('\n') || '<p><br></p>',
      floatingImages: p.floatingImages,
      floatingTextBoxes: p.floatingTextBoxes,
      headerText,
      footerText,
      importNotes: globalNotes,
    })),
    assets,
    notes: globalNotes,
  };
}

/**
 * Backward-compatible single HTML extractor used by quick text-box helpers.
 */
export async function parseDocxToHtml(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const parsed = await parseDocxToStructuredPages(arrayBuffer);
    return parsed.pages.map((p) => p.html).join('\n<hr />\n');
  } catch (err) {
    console.error('Error parsing docx with JSZip:', err);
    throw new Error(
      'No se pudo procesar el archivo Word. Asegúrate de que sea un archivo .docx válido.'
    );
  }
}
