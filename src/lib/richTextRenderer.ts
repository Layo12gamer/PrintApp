import { PT_PER_MM, SCENE_PX_PER_MM } from './paperFormats';
import {
  drawRoundedRectIndividual,
  normalizeCornerRadiiMm,
} from './vectorLibrary';
import {
  isImageElement,
  type CornerRadiiMm,
  type ImageWrapMode,
  type PageDocument,
  type StrokeStyle,
  type TextAlignType,
} from '../types/print';

export interface TextWrapObstacle {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  wrapMode: ImageWrapMode;
}

interface InlineStyleState {
  fontFamily: string;
  fontSizePt: number;
  color: string;
  textGradientCss?: string;
  backgroundColor?: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  script: 'normal' | 'sup' | 'sub';
  letterSpacingPt?: number;
  textShadowCss?: string;
  textStrokeColor?: string;
  textStrokeWidthPx?: number;
}

interface TextRun {
  kind: 'text' | 'tab' | 'br';
  text: string;
  style: InlineStyleState;
}

interface ParsedBlock {
  runs: TextRun[];
  align: TextAlignType;
  lineHeight: number;
  spaceBeforePt: number;
  spaceAfterPt: number;
  indentLevel: number;
  marginLeftMm: number;
  listType: 'none' | 'ul' | 'ol';
  listIndex: number;
  backgroundColor?: string;
  borderColor?: string;
  borderLeftColor?: string;
  borderWidthMm?: number;
  tableRows?: string[][];
}

interface MeasuredWordToken {
  kind: 'word' | 'space' | 'tab';
  text: string;
  widthPx: number;
  fontSizePt: number;
  style: InlineStyleState;
}

interface LaidOutLine {
  tokens: MeasuredWordToken[];
  widthPx: number;
  heightPx: number;
  maxAscentPx: number;
  endsWithBreak: boolean;
}

const DEFAULT_INLINE_STYLE: InlineStyleState = {
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSizePt: 12,
  color: '#000000',
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
  script: 'normal',
  letterSpacingPt: 0,
};

function ptToMm(pt: number): number {
  return pt / PT_PER_MM;
}

function parseCssLengthToPt(val: string | undefined, fallbackPt: number): number {
  if (!val) return fallbackPt;
  const trimmed = val.trim().toLowerCase();
  const num = parseFloat(trimmed);
  if (!Number.isFinite(num)) return fallbackPt;
  if (trimmed.endsWith('pt')) return num;
  if (trimmed.endsWith('mm')) return num * PT_PER_MM;
  if (trimmed.endsWith('cm')) return num * 10 * PT_PER_MM;
  if (trimmed.endsWith('px')) {
    // RichTextSurface renders at SCENE_PX_PER_MM (4 px/mm)
    return (num / SCENE_PX_PER_MM) * PT_PER_MM;
  }
  return num;
}

function parseCssLengthToMm(val: string | undefined, fallbackMm: number): number {
  if (!val) return fallbackMm;
  const trimmed = val.trim().toLowerCase();
  const num = parseFloat(trimmed);
  if (!Number.isFinite(num)) return fallbackMm;
  if (trimmed.endsWith('mm')) return num;
  if (trimmed.endsWith('cm')) return num * 10;
  if (trimmed.endsWith('pt')) return ptToMm(num);
  if (trimmed.endsWith('px')) return num / SCENE_PX_PER_MM;
  return ptToMm(num);
}

function parseInlineStyleFromElement(
  el: HTMLElement,
  parent: InlineStyleState
): InlineStyleState {
  const next: InlineStyleState = { ...parent };
  const tag = el.tagName.toLowerCase();

  if (tag === 'b' || tag === 'strong') next.bold = true;
  if (tag === 'i' || tag === 'em') next.italic = true;
  if (tag === 'u') next.underline = true;
  if (tag === 's' || tag === 'strike' || tag === 'del') next.strikethrough = true;
  if (tag === 'a') {
    next.color = '#6D28D9';
    next.underline = true;
  }
  if (tag === 'sup') next.script = 'sup';
  if (tag === 'sub') next.script = 'sub';

  if (tag === 'h1') {
    next.bold = true;
    next.fontSizePt = 18;
    next.color = '#1E40AF';
  } else if (tag === 'h2') {
    next.bold = true;
    next.fontSizePt = 14;
    next.color = '#1E3A8A';
  } else if (tag === 'h3') {
    next.bold = true;
    next.fontSizePt = 12;
    next.color = '#334155';
  }

  if (tag === 'font') {
    const fColor = el.getAttribute('color');
    const fFace = el.getAttribute('face');
    const fSize = el.getAttribute('size');
    if (fColor) next.color = fColor;
    if (fFace) next.fontFamily = fFace;
    if (fSize) {
      const sizeMap: Record<string, number> = {
        '1': 8,
        '2': 10,
        '3': 12,
        '4': 14,
        '5': 18,
        '6': 24,
        '7': 36,
      };
      if (sizeMap[fSize]) next.fontSizePt = sizeMap[fSize];
    }
  }

  const s = el.style;
  if (s.fontFamily) next.fontFamily = s.fontFamily;
  if (s.fontSize) next.fontSizePt = parseCssLengthToPt(s.fontSize, next.fontSizePt);
  const attrGrad = el.getAttribute('data-text-gradient');
  if (s.backgroundImage && s.backgroundImage.includes('gradient(')) {
    next.textGradientCss = s.backgroundImage;
  } else if (attrGrad && attrGrad.includes('gradient(')) {
    next.textGradientCss = attrGrad;
  } else if (s.backgroundImage === 'none') {
    next.textGradientCss = undefined;
  }
  if (s.color && s.color !== 'transparent' && s.color !== 'rgba(0, 0, 0, 0)') {
    next.color = s.color;
    if (!s.backgroundImage?.includes('gradient(') && !attrGrad?.includes('gradient(')) {
      next.textGradientCss = undefined;
    }
  }
  if (
    s.backgroundColor &&
    s.backgroundColor !== 'transparent' &&
    s.backgroundColor !== 'rgba(0, 0, 0, 0)'
  ) {
    next.backgroundColor = s.backgroundColor;
  }
  if (s.fontWeight) {
    const fw = s.fontWeight.toLowerCase();
    if (fw === 'bold' || fw === 'bolder' || parseInt(fw, 10) >= 600) {
      next.bold = true;
    } else if (fw === 'normal' || parseInt(fw, 10) < 500) {
      next.bold = false;
    }
  }
  if (s.fontStyle) {
    next.italic = s.fontStyle.toLowerCase() === 'italic';
  }
  const deco = `${s.textDecoration || ''} ${s.textDecorationLine || ''}`.toLowerCase();
  if (deco.includes('underline')) next.underline = true;
  if (deco.includes('line-through')) next.strikethrough = true;
  if (deco.includes('none')) {
    next.underline = false;
    next.strikethrough = false;
  }
  if (s.verticalAlign === 'super') next.script = 'sup';
  if (s.verticalAlign === 'sub') next.script = 'sub';
  if (s.letterSpacing && s.letterSpacing !== 'normal') {
    next.letterSpacingPt = Math.max(0, parseCssLengthToPt(s.letterSpacing, 0));
  }
  if (s.textShadow && s.textShadow !== 'none') {
    next.textShadowCss = s.textShadow;
  }
  const strokeAttrColor = el.getAttribute('data-outline-color');
  const strokeAttrWidth = el.getAttribute('data-outline-width');
  const webkitStroke = s.getPropertyValue('-webkit-text-stroke') || '';
  if (strokeAttrColor) {
    next.textStrokeColor = strokeAttrColor;
    next.textStrokeWidthPx = parseFloat(strokeAttrWidth || '1') || 1;
  } else if (webkitStroke && webkitStroke !== '0px') {
    const match = webkitStroke.match(/^([\d.]+)px\s+(.+)$/);
    if (match) {
      next.textStrokeWidthPx = parseFloat(match[1]) || 1;
      next.textStrokeColor = match[2];
    }
  }

  return next;
}

function collectRuns(
  node: Node,
  currentStyle: InlineStyleState,
  runs: TextRun[]
) {
  if (node.nodeType === Node.TEXT_NODE) {
    const raw = (node.nodeValue ?? '').replace(/\r/g, '');
    if (!raw) return;
    // Split on tabs so tab stops align properly
    const segments = raw.split('\t');
    segments.forEach((seg, idx) => {
      if (idx > 0) {
        runs.push({ kind: 'tab', text: '', style: currentStyle });
      }
      if (seg.length > 0) {
        runs.push({
          kind: 'text',
          text: seg.replace(/\u00A0/g, ' '),
          style: currentStyle,
        });
      }
    });
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') {
    runs.push({ kind: 'br', text: '', style: currentStyle });
    return;
  }

  if (el.getAttribute('data-tab') === 'true') {
    runs.push({ kind: 'tab', text: '', style: currentStyle });
    return;
  }

  // Nested lists inside <li> are flattened separately at block extraction level
  if (tag === 'ul' || tag === 'ol') {
    return;
  }

  const nextStyle = parseInlineStyleFromElement(el, currentStyle);
  el.childNodes.forEach((child) => collectRuns(child, nextStyle, runs));
}

function parseBlockStyle(
  el: HTMLElement,
  listType: 'none' | 'ul' | 'ol',
  listIndex: number,
  indentLevel: number
): ParsedBlock {
  const s = el.style;
  const tag = el.tagName.toLowerCase();
  const baseStyle = parseInlineStyleFromElement(el, DEFAULT_INLINE_STYLE);

  let align: TextAlignType = 'left';
  if (s.textAlign === 'center' || s.textAlign === 'right' || s.textAlign === 'justify') {
    align = s.textAlign;
  } else {
    const attrAlign = el.getAttribute('align');
    if (attrAlign === 'center' || attrAlign === 'right' || attrAlign === 'justify') {
      align = attrAlign;
    }
  }

  let lineHeight = 1.32;
  if (s.lineHeight) {
    const lh = parseFloat(s.lineHeight);
    if (Number.isFinite(lh)) {
      if (s.lineHeight.endsWith('pt') || s.lineHeight.endsWith('px')) {
        const lhPt = parseCssLengthToPt(s.lineHeight, baseStyle.fontSizePt * 1.32);
        lineHeight = Math.max(0.9, lhPt / Math.max(6, baseStyle.fontSizePt));
      } else {
        lineHeight = Math.max(0.9, Math.min(4, lh));
      }
    }
  }

  const spaceBeforePt = s.marginTop
    ? parseCssLengthToPt(s.marginTop, 0)
    : tag === 'h1'
      ? 8
      : tag === 'h2'
        ? 6
        : 0;

  const spaceAfterPt = s.marginBottom
    ? parseCssLengthToPt(s.marginBottom, 4)
    : tag === 'h1' || tag === 'h2'
      ? 4
      : 4;

  const marginLeftMm = s.marginLeft
    ? parseCssLengthToMm(s.marginLeft, 0)
    : s.paddingLeft
      ? parseCssLengthToMm(s.paddingLeft, 0)
      : 0;

  const bg =
    s.backgroundColor &&
    s.backgroundColor !== 'transparent' &&
    s.backgroundColor !== 'rgba(0, 0, 0, 0)'
      ? s.backgroundColor
      : undefined;

  const borderLeftColor =
    s.borderLeftColor && s.borderLeftWidth && parseFloat(s.borderLeftWidth) > 0
      ? s.borderLeftColor
      : tag === 'blockquote'
        ? '#2563EB'
        : undefined;

  const hasFullBorder =
    (s.borderWidth && parseFloat(s.borderWidth) > 0) ||
    (s.border && s.border !== 'none' && !s.border.includes('0px'));

  const borderColor = hasFullBorder ? s.borderColor || '#334155' : undefined;
  const borderWidthMm = hasFullBorder
    ? Math.max(0.25, parseCssLengthToMm(s.borderWidth || '1px', 0.35))
    : undefined;

  // Do not propagate block backgroundColor into child spans unless span explicitly sets highlight
  const childBaseStyle: InlineStyleState = {
    ...baseStyle,
    backgroundColor: undefined,
  };

  const runs: TextRun[] = [];
  el.childNodes.forEach((child) => collectRuns(child, childBaseStyle, runs));

  return {
    runs,
    align,
    lineHeight,
    spaceBeforePt,
    spaceAfterPt,
    indentLevel,
    marginLeftMm,
    listType,
    listIndex,
    backgroundColor: bg,
    borderColor,
    borderLeftColor,
    borderWidthMm,
  };
}

function parseHtmlToBlocks(html: string): ParsedBlock[] {
  if (!html || !html.trim() || typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocks: ParsedBlock[] = [];

  const walk = (container: HTMLElement, listDepth: number) => {
    let olCounter = 1;
    container.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.nodeValue ?? '').trim();
        if (text) {
          blocks.push({
            runs: [{ kind: 'text', text, style: DEFAULT_INLINE_STYLE }],
            align: 'left',
            lineHeight: 1.32,
            spaceBeforePt: 0,
            spaceAfterPt: 4,
            indentLevel: listDepth,
            marginLeftMm: 0,
            listType: 'none',
            listIndex: 0,
          });
        }
        return;
      }

      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();

      if (tag === 'ul' || tag === 'ol') {
        let liIndex = 1;
        el.childNodes.forEach((child) => {
          if (
            child.nodeType === Node.ELEMENT_NODE &&
            (child as HTMLElement).tagName.toLowerCase() === 'li'
          ) {
            const li = child as HTMLElement;
            const b = parseBlockStyle(li, tag, liIndex++, listDepth);
            blocks.push(b);
            // Check nested sub-lists inside <li>
            li.childNodes.forEach((sub) => {
              if (sub.nodeType === Node.ELEMENT_NODE) {
                const subTag = (sub as HTMLElement).tagName.toLowerCase();
                if (subTag === 'ul' || subTag === 'ol') {
                  walk(sub as HTMLElement, listDepth + 1);
                }
              }
            });
          } else if (
            child.nodeType === Node.ELEMENT_NODE &&
            ((child as HTMLElement).tagName.toLowerCase() === 'ul' ||
              (child as HTMLElement).tagName.toLowerCase() === 'ol')
          ) {
            walk(child as HTMLElement, listDepth + 1);
          }
        });
        return;
      }

      if (tag === 'table') {
        const tableRows: string[][] = [];
        el.querySelectorAll('tr').forEach((tr) => {
          const rowCells: string[] = [];
          tr.querySelectorAll('th, td').forEach((cell) => {
            rowCells.push((cell.textContent || '').trim());
          });
          if (rowCells.length > 0) tableRows.push(rowCells);
        });
        if (tableRows.length > 0) {
          blocks.push({
            runs: [],
            align: 'left',
            lineHeight: 1.3,
            spaceBeforePt: 4,
            spaceAfterPt: 6,
            indentLevel: listDepth,
            marginLeftMm: 0,
            listType: 'none',
            listIndex: 0,
            tableRows,
          });
        }
        return;
      }

      if (
        tag === 'p' ||
        tag === 'div' ||
        tag === 'h1' ||
        tag === 'h2' ||
        tag === 'h3' ||
        tag === 'h4' ||
        tag === 'blockquote'
      ) {
        // Check if div wraps block children
        const hasBlockChildren = Array.from(el.children).some((c) =>
          ['p', 'div', 'h1', 'h2', 'h3', 'ul', 'ol', 'blockquote', 'table'].includes(
            c.tagName.toLowerCase()
          )
        );
        if (tag === 'div' && hasBlockChildren) {
          walk(el, listDepth);
        } else {
          blocks.push(parseBlockStyle(el, 'none', olCounter++, listDepth));
        }
        return;
      }

      // Inline root fallback
      const runs: TextRun[] = [];
      collectRuns(el, DEFAULT_INLINE_STYLE, runs);
      if (runs.length > 0) {
        blocks.push({
          runs,
          align: 'left',
          lineHeight: 1.32,
          spaceBeforePt: 0,
          spaceAfterPt: 4,
          indentLevel: listDepth,
          marginLeftMm: 0,
          listType: 'none',
          listIndex: 0,
        });
      }
    });
  };

  walk(doc.body, 0);
  return blocks;
}

function buildCanvasFontString(style: InlineStyleState, pxPerMm: number): string {
  const scale = style.script === 'normal' ? 1 : 0.68;
  const fontPx = Math.max(4, ptToMm(style.fontSizePt * scale) * pxPerMm);
  const weight = style.bold ? 'bold ' : '';
  const italic = style.italic ? 'italic ' : '';
  return `${italic}${weight}${fontPx.toFixed(2)}px ${style.fontFamily}`;
}

function formatListMarker(
  listType: 'ul' | 'ol',
  index: number,
  depth: number
): string {
  if (listType === 'ul') {
    const bullets = ['•', '◦', '▪'];
    return bullets[depth % bullets.length];
  }
  const mode = depth % 3;
  if (mode === 1) {
    const alpha = 'abcdefghijklmnopqrstuvwxyz';
    return `${alpha[(index - 1) % alpha.length]}.`;
  }
  if (mode === 2) {
    const romans = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
    return `${romans[(index - 1) % romans.length] ?? index}.`;
  }
  return `${index}.`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function measureStyledText(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: InlineStyleState,
  pxPerMm: number
): number {
  const baseW = ctx.measureText(text).width;
  const lsPt = style.letterSpacingPt ?? 0;
  if (lsPt <= 0 || text.length <= 1) return baseW;
  const lsPx = ptToMm(lsPt) * pxPerMm;
  return baseW + lsPx * Math.max(0, text.length - 1);
}

export interface RichTextRenderOptions {
  html: string;
  widthMm: number;
  heightMm: number;
  pxPerMm: number;
  backgroundColor?: string;
  border?: StrokeStyle;
  cornerRadiusMm?: number;
  cornerRadiiMm?: CornerRadiiMm;
  flipX?: boolean;
  flipY?: boolean;
  paddingMm?: number;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  clipToHeight?: boolean;
  wrapObstacles?: TextWrapObstacle[];
  defaultFontSizePt?: number;
}

export function renderRichHtmlToCanvas(
  opts: RichTextRenderOptions
): HTMLCanvasElement {
  const {
    html,
    widthMm,
    heightMm,
    pxPerMm,
    backgroundColor,
    border,
    cornerRadiusMm = 0,
    cornerRadiiMm,
    flipX = false,
    flipY = false,
    paddingMm = 2,
    verticalAlign = 'top',
    clipToHeight = true,
    wrapObstacles = [],
    defaultFontSizePt = DEFAULT_INLINE_STYLE.fontSizePt,
  } = opts;

  const wPx = Math.max(12, Math.round(widthMm * pxPerMm));
  const hPx = Math.max(12, Math.round(heightMm * pxPerMm));
  const padPx = Math.max(0, paddingMm * pxPerMm);
  const radiiMm = normalizeCornerRadiiMm(
    { cornerRadiiMm, cornerRadiusMm },
    widthMm,
    heightMm
  );
  const radiiPx: CornerRadiiMm = {
    tl: radiiMm.tl * pxPerMm,
    tr: radiiMm.tr * pxPerMm,
    br: radiiMm.br * pxPerMm,
    bl: radiiMm.bl * pxPerMm,
  };

  const canvas = document.createElement('canvas');
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext('2d')!;

  if (backgroundColor && backgroundColor !== 'transparent') {
    ctx.save();
    drawRoundedRectIndividual(ctx, 0, 0, wPx, hPx, radiiPx);
    ctx.fillStyle = backgroundColor;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (clipToHeight) {
    drawRoundedRectIndividual(ctx, 0, 0, wPx, hPx, radiiPx);
    ctx.clip();
  }

  const blocks = parseHtmlToBlocks(html);
  const contentWidthPx = Math.max(12, wPx - padPx * 2);
  const tabStopPx = 12.7 * pxPerMm; // Standard 0.5 inch tab stop

  const getObstacleSpanAtY = (
    yPx: number,
    lineHeightPx: number,
    baseLeftPx: number,
    baseWidthPx: number
  ): { leftPx: number; widthPx: number; jumpToYPx?: number } => {
    if (!wrapObstacles.length) return { leftPx: baseLeftPx, widthPx: baseWidthPx };
    const padWrapPx = 2.5 * pxPerMm;
    let curLeft = baseLeftPx;
    let curRight = baseLeftPx + baseWidthPx;

    for (const obs of wrapObstacles) {
      if (obs.wrapMode === 'inline' || obs.wrapMode === 'behind' || obs.wrapMode === 'in-front') {
        continue;
      }
      const oy1 = obs.yMm * pxPerMm - padWrapPx;
      const oy2 = (obs.yMm + obs.heightMm) * pxPerMm + padWrapPx;
      if (yPx + lineHeightPx <= oy1 || yPx >= oy2) continue;

      if (obs.wrapMode === 'top-bottom') {
        return { leftPx: baseLeftPx, widthPx: baseWidthPx, jumpToYPx: oy2 + 1 };
      }

      const ox1 = obs.xMm * pxPerMm - padWrapPx;
      const ox2 = (obs.xMm + obs.widthMm) * pxPerMm + padWrapPx;
      const leftAvail = ox1 - curLeft;
      const rightAvail = curRight - ox2;
      if (leftAvail < 18 * pxPerMm && rightAvail < 18 * pxPerMm) {
        return { leftPx: baseLeftPx, widthPx: baseWidthPx, jumpToYPx: oy2 + 1 };
      }
      if (rightAvail >= leftAvail) {
        curLeft = Math.max(curLeft, ox2);
      } else {
        curRight = Math.min(curRight, ox1);
      }
    }
    return {
      leftPx: curLeft,
      widthPx: Math.max(16, curRight - curLeft),
    };
  };

  interface LayoutBlock {
    block: ParsedBlock;
    lines: LaidOutLine[];
    blockLeftOffsetPx: number;
    markerText?: string;
    totalHeightPx: number;
    spaceBeforePx: number;
    spaceAfterPx: number;
    tableHeightPx?: number;
  }

  const laidOutBlocks: LayoutBlock[] = [];
  let totalDocumentHeightPx = 0;

  for (const block of blocks) {
    if (block.tableRows && block.tableRows.length > 0) {
      const rowHeightPx = 7.5 * pxPerMm;
      const tableHeightPx = block.tableRows.length * rowHeightPx;
      const spaceBeforePx = ptToMm(block.spaceBeforePt) * pxPerMm;
      const spaceAfterPx = ptToMm(block.spaceAfterPt) * pxPerMm;
      laidOutBlocks.push({
        block,
        lines: [],
        blockLeftOffsetPx: block.marginLeftMm * pxPerMm,
        totalHeightPx: tableHeightPx,
        spaceBeforePx,
        spaceAfterPx,
        tableHeightPx,
      });
      totalDocumentHeightPx += spaceBeforePx + tableHeightPx + spaceAfterPx;
      continue;
    }

    const listIndentPx =
      (block.listType !== 'none' ? (block.indentLevel + 1) * 7 : block.indentLevel * 7) *
      pxPerMm;
    const blockLeftOffsetPx = listIndentPx + block.marginLeftMm * pxPerMm;
    const estYForBlock = padPx + totalDocumentHeightPx;
    const span = getObstacleSpanAtY(
      estYForBlock,
      ptToMm(block.runs[0]?.style.fontSizePt ?? 11) * pxPerMm * block.lineHeight,
      padPx + blockLeftOffsetPx,
      Math.max(16, contentWidthPx - blockLeftOffsetPx)
    );
    const availLineWidthPx = Math.max(16, span.widthPx);

    const lines: LaidOutLine[] = [];
    let currentTokens: MeasuredWordToken[] = [];
    let currentX = 0;

    const finalizeLine = (endsWithBreak: boolean) => {
      // Trim trailing spaces on line wrap
      while (
        !endsWithBreak &&
        currentTokens.length > 0 &&
        currentTokens[currentTokens.length - 1].kind === 'space'
      ) {
        currentX -= currentTokens.pop()!.widthPx;
      }

      let maxFontPt = 11;
      for (const tok of currentTokens) {
        if (tok.fontSizePt > maxFontPt) maxFontPt = tok.fontSizePt;
      }
      if (currentTokens.length === 0 && block.runs[0]) {
        maxFontPt = block.runs[0].style.fontSizePt;
      }

      const fontPx = ptToMm(maxFontPt) * pxPerMm;
      const lineHeightPx = fontPx * block.lineHeight;
      lines.push({
        tokens: currentTokens,
        widthPx: Math.max(0, currentX),
        heightPx: lineHeightPx,
        maxAscentPx: fontPx * 0.85,
        endsWithBreak,
      });
      currentTokens = [];
      currentX = 0;
    };

    for (const run of block.runs) {
      if (run.kind === 'br') {
        finalizeLine(true);
        continue;
      }
      if (run.kind === 'tab') {
        const nextStop =
          Math.floor(currentX / Math.max(4, tabStopPx) + 1) * tabStopPx;
        const tabW = Math.max(tabStopPx * 0.25, nextStop - currentX);
        if (currentX + tabW > availLineWidthPx && currentTokens.length > 0) {
          finalizeLine(false);
        }
        currentTokens.push({
          kind: 'tab',
          text: '',
          widthPx: tabW,
          fontSizePt: run.style.fontSizePt,
          style: run.style,
        });
        currentX += tabW;
        continue;
      }

      ctx.font = buildCanvasFontString(run.style, pxPerMm);
      const parts = run.text.split(/( +)/);
      for (const part of parts) {
        if (!part) continue;
        const isSpace = /^ +$/.test(part);
        const w = measureStyledText(ctx, part, run.style, pxPerMm);
        if (
          !isSpace &&
          currentX + w > availLineWidthPx &&
          currentTokens.length > 0
        ) {
          finalizeLine(false);
        }

        // If a single word is wider than line, break by character
        if (!isSpace && w > availLineWidthPx && currentTokens.length === 0) {
          let chunk = '';
          for (const ch of part) {
            const cw = measureStyledText(ctx, chunk + ch, run.style, pxPerMm);
            if (cw > availLineWidthPx && chunk.length > 0) {
              const chunkW = measureStyledText(ctx, chunk, run.style, pxPerMm);
              currentTokens.push({
                kind: 'word',
                text: chunk,
                widthPx: chunkW,
                fontSizePt: run.style.fontSizePt,
                style: run.style,
              });
              currentX += chunkW;
              finalizeLine(false);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          if (chunk) {
            const cw = measureStyledText(ctx, chunk, run.style, pxPerMm);
            currentTokens.push({
              kind: 'word',
              text: chunk,
              widthPx: cw,
              fontSizePt: run.style.fontSizePt,
              style: run.style,
            });
            currentX += cw;
          }
          continue;
        }

        if (isSpace && currentTokens.length === 0) {
          // Leading space after wrap
          continue;
        }

        currentTokens.push({
          kind: isSpace ? 'space' : 'word',
          text: part,
          widthPx: w,
          fontSizePt: run.style.fontSizePt,
          style: run.style,
        });
        currentX += w;
      }
    }

    finalizeLine(true);

    const spaceBeforePx = ptToMm(block.spaceBeforePt) * pxPerMm;
    const spaceAfterPx = ptToMm(block.spaceAfterPt) * pxPerMm;
    const linesHeightPx = lines.reduce((acc, l) => acc + l.heightPx, 0);

    laidOutBlocks.push({
      block,
      lines,
      blockLeftOffsetPx,
      markerText:
        block.listType !== 'none'
          ? formatListMarker(block.listType, block.listIndex, block.indentLevel)
          : undefined,
      totalHeightPx: linesHeightPx,
      spaceBeforePx,
      spaceAfterPx,
    });

    totalDocumentHeightPx += spaceBeforePx + linesHeightPx + spaceAfterPx;
  }

  let cursorY = padPx;
  const innerHeightPx = Math.max(0, hPx - padPx * 2);
  if (verticalAlign === 'middle' && totalDocumentHeightPx < innerHeightPx) {
    cursorY = padPx + (innerHeightPx - totalDocumentHeightPx) / 2;
  } else if (verticalAlign === 'bottom' && totalDocumentHeightPx < innerHeightPx) {
    cursorY = padPx + (innerHeightPx - totalDocumentHeightPx);
  }

  for (const lb of laidOutBlocks) {
    cursorY += lb.spaceBeforePx;
    const { block, lines, blockLeftOffsetPx, markerText } = lb;

    if (block.tableRows && block.tableRows.length > 0) {
      const rowH = 7.5 * pxPerMm;
      const colCount = Math.max(1, ...block.tableRows.map((r) => r.length));
      const tblLeft = padPx + blockLeftOffsetPx;
      const tblW = Math.max(20, contentWidthPx - blockLeftOffsetPx);
      const colW = tblW / colCount;
      const fontPx = Math.max(6, ptToMm(10) * pxPerMm);
      ctx.save();
      ctx.font = `${fontPx.toFixed(1)}px "Segoe UI", system-ui, sans-serif`;
      ctx.lineWidth = Math.max(0.8, 0.25 * pxPerMm);
      ctx.strokeStyle = '#CBD5E1';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      block.tableRows.forEach((row, rIdx) => {
        const ry = cursorY + rIdx * rowH;
        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const cx = tblLeft + cIdx * colW;
          ctx.strokeRect(cx, ry, colW, rowH);
          const cellTxt = row[cIdx] || '';
          if (cellTxt) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx + 1.5, ry + 1, colW - 3, rowH - 2);
            ctx.clip();
            ctx.fillStyle = '#1E293B';
            ctx.fillText(cellTxt, cx + 2.2 * pxPerMm, ry + rowH / 2);
            ctx.restore();
          }
        }
      });
      ctx.restore();
      cursorY += block.tableRows.length * rowH + lb.spaceAfterPx;
      continue;
    }

    const baseBoxLeft = padPx + blockLeftOffsetPx;
    const baseBoxWidth = Math.max(12, contentWidthPx - blockLeftOffsetPx);
    const wrapBand = getObstacleSpanAtY(
      cursorY,
      lines[0]?.heightPx ?? 6 * pxPerMm,
      baseBoxLeft,
      baseBoxWidth
    );
    if (wrapBand.jumpToYPx && wrapBand.jumpToYPx > cursorY) {
      cursorY = wrapBand.jumpToYPx;
    }
    const afterJumpBand = getObstacleSpanAtY(
      cursorY,
      lines[0]?.heightPx ?? 6 * pxPerMm,
      baseBoxLeft,
      baseBoxWidth
    );
    const boxLeft = afterJumpBand.leftPx;
    const boxWidth = afterJumpBand.widthPx;

    // Paragraph shading / background
    if (block.backgroundColor) {
      ctx.fillStyle = block.backgroundColor;
      ctx.fillRect(
        padPx + block.marginLeftMm * pxPerMm,
        cursorY - 1,
        contentWidthPx - block.marginLeftMm * pxPerMm,
        lb.totalHeightPx + 2
      );
    }

    // Paragraph border or quote left accent
    if (block.borderLeftColor) {
      ctx.fillStyle = block.borderLeftColor;
      ctx.fillRect(
        padPx + block.marginLeftMm * pxPerMm,
        cursorY,
        Math.max(2, 0.9 * pxPerMm),
        lb.totalHeightPx
      );
    }
    if (block.borderColor) {
      ctx.strokeStyle = block.borderColor;
      ctx.lineWidth = Math.max(1, (block.borderWidthMm ?? 0.35) * pxPerMm);
      ctx.strokeRect(
        padPx + block.marginLeftMm * pxPerMm,
        cursorY - 1,
        contentWidthPx - block.marginLeftMm * pxPerMm,
        lb.totalHeightPx + 2
      );
    }

    // Draw list marker on first line
    if (markerText && lines[0]) {
      const markerStyle = block.runs[0]?.style ?? DEFAULT_INLINE_STYLE;
      ctx.font = buildCanvasFontString(markerStyle, pxPerMm);
      ctx.fillStyle = markerStyle.color;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'right';
      const markerX = boxLeft - 2.2 * pxPerMm;
      const baselineY =
        cursorY + lines[0].heightPx * 0.5 + lines[0].maxAscentPx * 0.42;
      ctx.fillText(markerText, markerX, baselineY);
      ctx.textAlign = 'left';
    }

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const isLastLine = li === lines.length - 1 || line.endsWithBreak;
      const baselineY =
        cursorY + line.heightPx * 0.5 + line.maxAscentPx * 0.42;

      let lineStartX = boxLeft;
      let extraSpacePerGap = 0;

      if (block.align === 'center') {
        lineStartX = boxLeft + Math.max(0, (boxWidth - line.widthPx) / 2);
      } else if (block.align === 'right') {
        lineStartX = boxLeft + Math.max(0, boxWidth - line.widthPx);
      } else if (block.align === 'justify' && !isLastLine) {
        const spaceCount = line.tokens.filter((t) => t.kind === 'space').length;
        if (spaceCount > 0 && boxWidth > line.widthPx) {
          extraSpacePerGap = (boxWidth - line.widthPx) / spaceCount;
        }
      }

      let x = lineStartX;
      for (const tok of line.tokens) {
        if (tok.kind === 'tab') {
          x += tok.widthPx;
          continue;
        }
        if (tok.kind === 'space') {
          if (tok.style.backgroundColor) {
            ctx.fillStyle = tok.style.backgroundColor;
            ctx.fillRect(
              x,
              cursorY + 1,
              tok.widthPx + extraSpacePerGap,
              line.heightPx - 2
            );
          }
          x += tok.widthPx + extraSpacePerGap;
          continue;
        }

        const fontPx = ptToMm(tok.style.fontSizePt) * pxPerMm;
        const drawY =
          tok.style.script === 'sup'
            ? baselineY - fontPx * 0.32
            : tok.style.script === 'sub'
              ? baselineY + fontPx * 0.2
              : baselineY;

        if (tok.style.backgroundColor) {
          ctx.fillStyle = tok.style.backgroundColor;
          ctx.fillRect(x, cursorY + 1, tok.widthPx, line.heightPx - 2);
        }

        ctx.save();
        ctx.font = buildCanvasFontString(tok.style, pxPerMm);
        let resolvedTextFill: string | CanvasGradient =
          tok.style.color === 'transparent' ? '#000000' : tok.style.color;
        if (tok.style.textGradientCss) {
          const css = tok.style.textGradientCss;
          const colors = css.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g) ?? [];
          if (colors.length >= 2) {
            const topY = drawY - fontPx * 0.85;
            const botY = drawY + fontPx * 0.2;
            const tokW = Math.max(4, tok.widthPx);
            if (css.startsWith('radial-gradient')) {
              const cx = x + tokW / 2;
              const cy = (topY + botY) / 2;
              const r = Math.max(tokW, fontPx) * 0.65;
              const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
              colors.forEach((c, idx) => rg.addColorStop(idx / (colors.length - 1), c));
              resolvedTextFill = rg;
            } else {
              const angMatch = css.match(/(-?\d+(?:\.\d+)?)deg/i);
              const deg = angMatch ? parseFloat(angMatch[1]) : 135;
              const rad = ((deg - 90) * Math.PI) / 180;
              const cx = x + tokW / 2;
              const cy = (topY + botY) / 2;
              const halfLen = (Math.abs(Math.cos(rad)) * tokW + Math.abs(Math.sin(rad)) * fontPx) / 2;
              const lg = ctx.createLinearGradient(
                cx - Math.cos(rad) * halfLen,
                cy - Math.sin(rad) * halfLen,
                cx + Math.cos(rad) * halfLen,
                cy + Math.sin(rad) * halfLen
              );
              colors.forEach((c, idx) => lg.addColorStop(idx / (colors.length - 1), c));
              resolvedTextFill = lg;
            }
          }
        }
        ctx.fillStyle = resolvedTextFill;
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';

        if (tok.style.textShadowCss) {
          ctx.shadowColor = 'rgba(109, 40, 217, 0.35)';
          ctx.shadowBlur = Math.max(2, fontPx * 0.14);
          ctx.shadowOffsetX = Math.max(1, fontPx * 0.06);
          ctx.shadowOffsetY = Math.max(1, fontPx * 0.06);
        }

        const lsPt = tok.style.letterSpacingPt ?? 0;
        const lsPx = lsPt > 0 ? ptToMm(lsPt) * pxPerMm : 0;

        const drawTokenText = (mode: 'fill' | 'stroke') => {
          if (lsPx > 0 && tok.text.length > 1) {
            let cx = x;
            for (const ch of tok.text) {
              if (mode === 'stroke') ctx.strokeText(ch, cx, drawY);
              else ctx.fillText(ch, cx, drawY);
              cx += ctx.measureText(ch).width + lsPx;
            }
          } else {
            if (mode === 'stroke') ctx.strokeText(tok.text, x, drawY);
            else ctx.fillText(tok.text, x, drawY);
          }
        };

        if (tok.style.textStrokeColor && (tok.style.textStrokeWidthPx ?? 0) > 0) {
          ctx.strokeStyle = tok.style.textStrokeColor;
          ctx.lineWidth = Math.max(
            1,
            ((tok.style.textStrokeWidthPx ?? 1) / SCENE_PX_PER_MM) * pxPerMm
          );
          ctx.lineJoin = 'round';
          drawTokenText('stroke');
        }
        drawTokenText('fill');
        ctx.restore();

        if (tok.style.underline) {
          ctx.strokeStyle = resolvedTextFill;
          ctx.lineWidth = Math.max(1, fontPx * 0.07);
          ctx.beginPath();
          ctx.moveTo(x, drawY + fontPx * 0.14);
          ctx.lineTo(x + tok.widthPx, drawY + fontPx * 0.14);
          ctx.stroke();
        }

        if (tok.style.strikethrough) {
          ctx.strokeStyle = resolvedTextFill;
          ctx.lineWidth = Math.max(1, fontPx * 0.07);
          ctx.beginPath();
          ctx.moveTo(x, drawY - fontPx * 0.28);
          ctx.lineTo(x + tok.widthPx, drawY - fontPx * 0.28);
          ctx.stroke();
        }

        x += tok.widthPx;
      }

      cursorY += line.heightPx;
    }

    cursorY += lb.spaceAfterPx;
  }

  ctx.restore();

  if (border?.enabled && border.widthMm > 0) {
    const bw = Math.max(1, border.widthMm * pxPerMm);
    ctx.save();
    ctx.strokeStyle = border.color;
    ctx.lineWidth = bw;
    if (border.style === 'dashed') {
      ctx.setLineDash([bw * 3, bw * 2]);
    }
    drawRoundedRectIndividual(ctx, bw / 2, bw / 2, wPx - bw, hPx - bw, radiiPx);
    ctx.stroke();
    ctx.restore();
  }

  if (flipX || flipY) {
    const flipped = document.createElement('canvas');
    flipped.width = canvas.width;
    flipped.height = canvas.height;
    const fctx = flipped.getContext('2d')!;
    fctx.translate(flipX ? canvas.width : 0, flipY ? canvas.height : 0);
    fctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    fctx.drawImage(canvas, 0, 0);
    return flipped;
  }

  return canvas;
}

export function getElementWrapMode(
  el: PageDocument['elements'][number]
): 'inline' | 'square' | 'tight' | 'top-bottom' | 'behind' | 'in-front' {
  if (el.kind === 'image' || el.kind === 'shape' || el.kind === 'icon') {
    return el.wrapMode ?? 'in-front';
  }
  return 'in-front';
}

export function extractWrapObstaclesForPage(
  page: PageDocument
): TextWrapObstacle[] {
  const obstacles: TextWrapObstacle[] = [];
  for (const el of page.elements) {
    if (el.visible === false) continue;
    if (el.kind !== 'image' && el.kind !== 'shape' && el.kind !== 'icon') continue;
    const mode = el.wrapMode ?? 'in-front';
    if (mode === 'square' || mode === 'tight' || mode === 'top-bottom') {
      obstacles.push({
        xMm: el.centerXMm - el.widthMm / 2 - page.marginsMm.left,
        yMm: el.centerYMm - el.heightMm / 2 - page.marginsMm.top,
        widthMm: el.widthMm,
        heightMm: el.heightMm,
        wrapMode: mode,
      });
    }
  }
  return obstacles;
}

export function renderPageDocumentBodyToCanvas(
  page: PageDocument,
  pxPerMm: number
): HTMLCanvasElement | null {
  if (!page.documentContent?.enabled || !page.documentContent.html.trim()) {
    return null;
  }
  const printableW = Math.max(
    10,
    page.widthMm - page.marginsMm.left - page.marginsMm.right
  );
  const printableH = Math.max(
    10,
    page.heightMm - page.marginsMm.top - page.marginsMm.bottom
  );
  return renderRichHtmlToCanvas({
    html: page.documentContent.html,
    widthMm: printableW,
    heightMm: printableH,
    pxPerMm,
    paddingMm: 0,
    verticalAlign: 'top',
    clipToHeight: true,
    wrapObstacles: extractWrapObstaclesForPage(page),
    defaultFontSizePt: 11,
  });
}
