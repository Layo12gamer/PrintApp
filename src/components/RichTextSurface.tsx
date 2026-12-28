import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { CURSOR_URI } from '../lib/cursors';
import { SCENE_PX_PER_MM } from '../lib/paperFormats';
import type { TextWrapObstacle } from '../lib/richTextRenderer';
import { normalizeCornerRadiiMm } from '../lib/vectorLibrary';
import type {
  CornerRadiiMm,
  StrokeStyle,
  TextAlignType,
  TextStyleDefinition,
} from '../types/print';

export interface CapturedInlineFormat {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  fontFamily: string;
  fontSizePt: number;
  color: string;
  textGradient?: string;
  backgroundColor?: string;
}

export interface ActiveTextFormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  superscript: boolean;
  subscript: boolean;
  fontFamily: string;
  fontSizePt: number;
  color: string;
  highlightColor: string;
  align: TextAlignType;
  lineHeight: number;
  spaceBeforePt: number;
  spaceAfterPt: number;
  hasParagraphBorder: boolean;
  paragraphBgColor: string;
  styleTag: string;
  letterSpacingPt: number;
  hasTextShadow: boolean;
  hasTextOutline: boolean;
}

export const DEFAULT_ACTIVE_FORMAT: ActiveTextFormatState = {
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
  superscript: false,
  subscript: false,
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSizePt: 20,
  color: '#000000',
  highlightColor: 'transparent',
  align: 'left',
  lineHeight: 1.35,
  spaceBeforePt: 0,
  spaceAfterPt: 6,
  hasParagraphBorder: false,
  paragraphBgColor: 'transparent',
  styleTag: 'normal',
  letterSpacingPt: 0,
  hasTextShadow: false,
  hasTextOutline: false,
};

export interface RichTextCommandApi {
  focus: () => void;
  focusAtClientPoint: (clientX: number, clientY: number) => void;
  focusAtEdge: (edge: 'start' | 'end') => void;
  toggleBold: () => void;
  toggleItalic: () => void;
  toggleUnderline: () => void;
  toggleStrikethrough: () => void;
  toggleSuperscript: () => void;
  toggleSubscript: () => void;
  setTextColor: (hex: string) => void;
  setHighlightColor: (hex: string | null) => void;
  setFontFamily: (family: string) => void;
  setFontSizePt: (pt: number) => void;
  setLetterSpacingPt: (pt: number) => void;
  toggleTextShadow: () => void;
  toggleTextOutline: () => void;
  transformCase: (mode: 'upper' | 'lower' | 'capitalize' | 'sentence') => void;
  clearFormatting: () => void;
  captureFormatPainter: () => CapturedInlineFormat | null;
  applyFormatPainter: (fmt: CapturedInlineFormat) => void;
  setAlign: (align: TextAlignType) => void;
  changeIndent: (delta: 1 | -1) => void;
  toggleBulletList: () => void;
  toggleNumberedList: () => void;
  insertMultilevelItem: () => void;
  setLineHeight: (lh: number) => void;
  setParagraphSpacing: (beforePt: number, afterPt: number) => void;
  toggleParagraphBorder: (enabled: boolean, color?: string) => void;
  setParagraphBackground: (color: string | null) => void;
  insertTabStop: () => void;
  applyTextStyle: (style: TextStyleDefinition) => void;
  insertTable: (rows: number, cols: number) => void;
  insertInlineImage: (
    url: string,
    widthMm: number,
    heightMm: number,
    assetId?: string,
    name?: string
  ) => void;
  insertHyperlink: (url: string, label?: string) => void;
  selectAll: () => void;
  getSelectedTextAndHtml: () => { text: string; html: string };
  deleteSelection: () => void;
  insertCleanHtmlOrText: (html: string, plainText?: string) => void;
  splitAtCaretForPageBreak: () => string;
}

interface RichTextSurfaceProps {
  html: string;
  widthMm: number;
  heightMm: number;
  zoom: number;
  leftMm: number;
  topMm: number;
  angle?: number;
  paddingMm?: number;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  backgroundColor?: string;
  border?: StrokeStyle;
  cornerRadiusMm?: number;
  cornerRadiiMm?: CornerRadiiMm;
  spellCheck: boolean;
  interactive: boolean;
  wrapObstacles?: TextWrapObstacle[];
  autoPaginateOverflow?: boolean;
  formatPainterArmed: CapturedInlineFormat | null;
  onConsumeFormatPainter: () => void;
  onChangeHtml: (nextHtml: string) => void;
  onSelectionFormatChange: (state: ActiveTextFormatState) => void;
  onFocusSurface?: () => void;
  onBlurSurface?: () => void;
  onOverflowContent?: (overflowHtml: string) => void;
  onRequestPageBreak?: (trailingHtml: string) => void;
  onRequestMergePreviousPage?: () => void;
  onPasteImageBlob?: (blob: Blob) => void;
  onContextMenuRequested?: (
    e: React.MouseEvent,
    hasTextSelection: boolean
  ) => void;
  defaultFontSizePt?: number;
  className?: string;
}

const CSS_PX_PER_MM = 96 / 25.4;

function rgbToHex(rgb: string): string {
  if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') {
    return 'transparent';
  }
  if (rgb.startsWith('#')) return rgb.toUpperCase();
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return '#000000';
  const r = Number(m[0]).toString(16).padStart(2, '0');
  const g = Number(m[1]).toString(16).padStart(2, '0');
  const b = Number(m[2]).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`.toUpperCase();
}

function pxToPt(pxStr: string): number {
  const px = parseFloat(pxStr);
  if (!Number.isFinite(px)) return 11;
  return Math.max(6, Math.round((px * 72) / 96));
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizePastedHtml(rawHtml: string): string {
  if (!rawHtml || typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  doc.querySelectorAll('script, style, meta, link, xml, title, head').forEach((n) => n.remove());

  const allowedTags = new Set([
    'P',
    'BR',
    'DIV',
    'SPAN',
    'STRONG',
    'B',
    'EM',
    'I',
    'U',
    'S',
    'STRIKE',
    'H1',
    'H2',
    'H3',
    'H4',
    'UL',
    'OL',
    'LI',
    'BLOCKQUOTE',
    'TABLE',
    'THEAD',
    'TBODY',
    'TR',
    'TD',
    'TH',
    'A',
    'IMG',
    'SUP',
    'SUB',
  ]);

  const cleanNode = (node: Node) => {
    if (node.nodeType === Node.COMMENT_NODE) {
      node.parentNode?.removeChild(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const children = Array.from(el.childNodes);
    children.forEach(cleanNode);

    if (!allowedTags.has(el.tagName)) {
      const parent = el.parentNode;
      if (parent) {
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);
      }
      return;
    }

    // Keep only safe, clean inline styles
    const preserved: string[] = [];
    if (el.style.color) preserved.push(`color:${el.style.color}`);
    const inlineGrad =
      el.style.backgroundImage?.includes('gradient(')
        ? el.style.backgroundImage
        : el.getAttribute('data-text-gradient') || '';
    if (inlineGrad.includes('gradient(')) {
      preserved.push(`background-image:${inlineGrad}`);
      preserved.push('-webkit-background-clip:text');
      preserved.push('background-clip:text');
      preserved.push('-webkit-text-fill-color:transparent');
    }
    if (el.style.backgroundColor && el.style.backgroundColor !== 'transparent') {
      preserved.push(`background-color:${el.style.backgroundColor}`);
    }
    if (el.style.fontWeight) preserved.push(`font-weight:${el.style.fontWeight}`);
    if (el.style.fontStyle) preserved.push(`font-style:${el.style.fontStyle}`);
    if (el.style.fontSize) preserved.push(`font-size:${el.style.fontSize}`);
    if (el.style.fontFamily) preserved.push(`font-family:${el.style.fontFamily}`);
    if (el.style.textAlign) preserved.push(`text-align:${el.style.textAlign}`);
    if (el.style.textDecoration) preserved.push(`text-decoration:${el.style.textDecoration}`);

    const href = el.tagName === 'A' ? el.getAttribute('href') : null;
    const src = el.tagName === 'IMG' ? el.getAttribute('src') : null;
    const alt = el.tagName === 'IMG' ? el.getAttribute('alt') : null;

    Array.from(el.attributes).forEach((attr) => el.removeAttribute(attr.name));
    if (preserved.length > 0) el.setAttribute('style', preserved.join(';'));
    if (href && /^https?:|^mailto:/i.test(href)) {
      el.setAttribute('href', href);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noreferrer');
    }
    if (src) el.setAttribute('src', src);
    if (alt) el.setAttribute('alt', alt);
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

function getSelectedBlockElements(root: HTMLElement): HTMLElement[] {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return [];
  const range = sel.getRangeAt(0);
  if (!root.contains(range.commonAncestorContainer)) return [];

  const blocks: HTMLElement[] = [];
  const blockTags = new Set([
    'P',
    'DIV',
    'H1',
    'H2',
    'H3',
    'H4',
    'BLOCKQUOTE',
    'LI',
  ]);

  const findBlock = (node: Node | null): HTMLElement | null => {
    let cur: Node | null = node;
    while (cur && cur !== root) {
      if (
        cur.nodeType === Node.ELEMENT_NODE &&
        blockTags.has((cur as HTMLElement).tagName)
      ) {
        return cur as HTMLElement;
      }
      cur = cur.parentNode;
    }
    return null;
  };

  root.querySelectorAll('p, div, h1, h2, h3, h4, blockquote, li').forEach((el) => {
    try {
      if (range.intersectsNode(el) && el.parentElement !== null) {
        const hasChildBlocks = el.querySelector('p, li, h1, h2, h3, blockquote');
        if (!hasChildBlocks) {
          blocks.push(el as HTMLElement);
        }
      }
    } catch {
      // Ignore detached node
    }
  });

  if (blocks.length === 0) {
    const fallback = findBlock(sel.anchorNode);
    if (fallback) blocks.push(fallback);
  }
  return blocks;
}

export const RichTextSurface = forwardRef<
  RichTextCommandApi,
  RichTextSurfaceProps
>(
  (
    {
      html,
      widthMm,
      heightMm,
      zoom,
      leftMm,
      topMm,
      angle = 0,
      paddingMm = 0,
      verticalAlign = 'top',
      backgroundColor = 'transparent',
      border,
      cornerRadiusMm = 0,
      cornerRadiiMm,
      spellCheck,
      interactive,
      wrapObstacles = [],
      autoPaginateOverflow = false,
      formatPainterArmed,
      onConsumeFormatPainter,
      onChangeHtml,
      onSelectionFormatChange,
      onFocusSurface,
      onBlurSurface,
      onOverflowContent,
      onRequestPageBreak,
      onRequestMergePreviousPage,
      onPasteImageBlob,
      onContextMenuRequested,
      defaultFontSizePt = 12,
      className = '',
    },
    ref
  ) => {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const lastEmittedHtmlRef = useRef<string>(html);
    const savedRangeRef = useRef<Range | null>(null);
    const overflowGuardRef = useRef(false);
    const emitFrameRef = useRef<number | null>(null);
    const wrapFrameRef = useRef<number | null>(null);
    const selectionFrameRef = useRef<number | null>(null);

    const serializeCleanHtml = useCallback((sourceEl: HTMLElement): string => {
      const clone = sourceEl.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('[data-wrap-pad]').forEach((node) => {
        const el = node as HTMLElement;
        const origPl = el.getAttribute('data-wrap-orig-pl') ?? '';
        const origPr = el.getAttribute('data-wrap-orig-pr') ?? '';
        const origMt = el.getAttribute('data-wrap-orig-mt') ?? '';
        el.style.paddingLeft = origPl;
        el.style.paddingRight = origPr;
        el.style.marginTop = origMt;
        el.removeAttribute('data-wrap-pad');
        el.removeAttribute('data-wrap-orig-pl');
        el.removeAttribute('data-wrap-orig-pr');
        el.removeAttribute('data-wrap-orig-mt');
      });
      return clone.innerHTML;
    }, []);

    const applyWrapObstaclesToDom = useCallback(() => {
      const root = editorRef.current;
      if (!root) return;

      // Reset any previously applied temporary wrap padding first
      root.querySelectorAll('[data-wrap-pad]').forEach((node) => {
        const b = node as HTMLElement;
        b.style.paddingLeft = b.getAttribute('data-wrap-orig-pl') ?? '';
        b.style.paddingRight = b.getAttribute('data-wrap-orig-pr') ?? '';
        b.style.marginTop = b.getAttribute('data-wrap-orig-mt') ?? '';
        b.removeAttribute('data-wrap-pad');
        b.removeAttribute('data-wrap-orig-pl');
        b.removeAttribute('data-wrap-orig-pr');
        b.removeAttribute('data-wrap-orig-mt');
      });

      const activeObs = wrapObstacles.filter(
        (o) =>
          o.wrapMode === 'square' ||
          o.wrapMode === 'tight' ||
          o.wrapMode === 'top-bottom'
      );
      if (activeObs.length === 0) return;

      const rootRect = root.getBoundingClientRect();
      if (rootRect.width <= 0) return;
      const cssToMm = widthMm / rootRect.width;

      const blocks = Array.from(
        root.querySelectorAll('p, h1, h2, h3, h4, blockquote, ul, ol')
      ) as HTMLElement[];

      for (const block of blocks) {
        if (block.parentElement && block.parentElement.closest('p, h1, h2, h3, h4, blockquote, ul, ol')) {
          continue;
        }
        const bRect = block.getBoundingClientRect();
        const bTopMm = (bRect.top - rootRect.top) * cssToMm;
        const bBottomMm = (bRect.bottom - rootRect.top) * cssToMm;

        let extraLeftMm = 0;
        let extraRightMm = 0;
        let pushTopMm = 0;

        for (const obs of activeObs) {
          const padMm = 2.5;
          const oy1 = obs.yMm - padMm;
          const oy2 = obs.yMm + obs.heightMm + padMm;
          if (bBottomMm <= oy1 || bTopMm >= oy2) continue;

          if (obs.wrapMode === 'top-bottom' || obs.widthMm > widthMm * 0.72) {
            pushTopMm = Math.max(pushTopMm, oy2 - bTopMm);
            continue;
          }

          const obsCenterX = obs.xMm + obs.widthMm / 2;
          if (obsCenterX <= widthMm / 2) {
            extraLeftMm = Math.max(extraLeftMm, obs.xMm + obs.widthMm + padMm);
          } else {
            extraRightMm = Math.max(
              extraRightMm,
              Math.max(0, widthMm - obs.xMm + padMm)
            );
          }
        }

        if (extraLeftMm > 0 || extraRightMm > 0 || pushTopMm > 0) {
          block.setAttribute('data-wrap-pad', 'true');
          block.setAttribute('data-wrap-orig-pl', block.style.paddingLeft || '');
          block.setAttribute('data-wrap-orig-pr', block.style.paddingRight || '');
          block.setAttribute('data-wrap-orig-mt', block.style.marginTop || '');
          if (extraLeftMm > 0) block.style.paddingLeft = `${extraLeftMm.toFixed(1)}mm`;
          if (extraRightMm > 0) block.style.paddingRight = `${extraRightMm.toFixed(1)}mm`;
          if (pushTopMm > 0) block.style.marginTop = `${pushTopMm.toFixed(1)}mm`;
        }
      }
    }, [wrapObstacles, widthMm]);

    // Sync incoming html prop without disturbing caret while typing
    useEffect(() => {
      const el = editorRef.current;
      if (!el) return;
      const currentClean = serializeCleanHtml(el);
      if (html !== lastEmittedHtmlRef.current || currentClean !== html) {
        const isFocused = document.activeElement === el;
        if (!isFocused || html !== lastEmittedHtmlRef.current) {
          let caretCharOffset: number | null = null;
          if (isFocused) {
            const sel = window.getSelection();
            if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
              try {
                const range = sel.getRangeAt(0);
                const pre = document.createRange();
                pre.selectNodeContents(el);
                pre.setEnd(range.startContainer, range.startOffset);
                caretCharOffset = pre.toString().length;
              } catch {
                caretCharOffset = null;
              }
            }
          }

          el.innerHTML = html || '<p><br></p>';
          lastEmittedHtmlRef.current = html || '<p><br></p>';
          applyWrapObstaclesToDom();

          if (isFocused && caretCharOffset !== null) {
            try {
              const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
              let remaining = caretCharOffset;
              let targetNode: Node | null = walker.nextNode();
              let lastTextNode: Node | null = null;
              while (targetNode) {
                lastTextNode = targetNode;
                const len = targetNode.textContent?.length ?? 0;
                if (remaining <= len) {
                  const r = document.createRange();
                  r.setStart(targetNode, Math.max(0, remaining));
                  r.collapse(true);
                  const sel = window.getSelection();
                  sel?.removeAllRanges();
                  sel?.addRange(r);
                  savedRangeRef.current = r.cloneRange();
                  break;
                }
                remaining -= len;
                targetNode = walker.nextNode();
              }
              if (!targetNode && lastTextNode) {
                const r = document.createRange();
                r.setStart(lastTextNode, lastTextNode.textContent?.length ?? 0);
                r.collapse(true);
                const sel = window.getSelection();
                sel?.removeAllRanges();
                sel?.addRange(r);
                savedRangeRef.current = r.cloneRange();
              }
            } catch {
              // ignore caret restoration failures
            }
          }
        }
      }
    }, [html, serializeCleanHtml, applyWrapObstaclesToDom]);

    useEffect(() => {
      applyWrapObstaclesToDom();
    }, [applyWrapObstaclesToDom]);

    const checkOverflowPagination = useCallback(() => {
      if (!autoPaginateOverflow || !onOverflowContent || overflowGuardRef.current) return;
      const el = editorRef.current;
      if (!el) return;
      if (el.scrollHeight <= el.clientHeight + 6) return;
      if (el.children.length <= 1) return;

      overflowGuardRef.current = true;
      try {
        const popped: string[] = [];
        while (el.scrollHeight > el.clientHeight + 6 && el.children.length > 1) {
          const last = el.lastElementChild as HTMLElement | null;
          if (!last) break;
          // Clone clean node without wrap padding before removing
          const cleanLast = last.cloneNode(true) as HTMLElement;
          cleanLast.removeAttribute('data-wrap-pad');
          cleanLast.removeAttribute('data-wrap-orig-pl');
          cleanLast.removeAttribute('data-wrap-orig-pr');
          cleanLast.removeAttribute('data-wrap-orig-mt');
          popped.unshift(cleanLast.outerHTML);
          last.remove();
        }
        if (popped.length > 0) {
          const remainingClean = serializeCleanHtml(el) || '<p><br></p>';
          lastEmittedHtmlRef.current = remainingClean;
          onChangeHtml(remainingClean);
          onOverflowContent(popped.join('\n'));
        }
      } finally {
        overflowGuardRef.current = false;
      }
    }, [autoPaginateOverflow, onOverflowContent, onChangeHtml, serializeCleanHtml]);

    // Coalesce rapid keystrokes into one DOM serialization/state update per
    // animation frame. This avoids cloning and diffing the whole document for
    // every key while keeping edits responsive and lossless.
    const flushChange = useCallback(() => {
      if (emitFrameRef.current !== null) {
        cancelAnimationFrame(emitFrameRef.current);
        emitFrameRef.current = null;
      }
      const el = editorRef.current;
      if (!el) return;
      const next = serializeCleanHtml(el);
      if (next !== lastEmittedHtmlRef.current) {
        lastEmittedHtmlRef.current = next;
        onChangeHtml(next);
      }
      if (autoPaginateOverflow) {
        requestAnimationFrame(() => checkOverflowPagination());
      }
    }, [onChangeHtml, serializeCleanHtml, autoPaginateOverflow, checkOverflowPagination]);

    const emitChange = useCallback(() => {
      if (emitFrameRef.current !== null) return;
      emitFrameRef.current = requestAnimationFrame(() => {
        emitFrameRef.current = null;
        flushChange();
      });
    }, [flushChange]);

    const scheduleInputWork = useCallback(() => {
      if (wrapFrameRef.current !== null) return;
      wrapFrameRef.current = requestAnimationFrame(() => {
        wrapFrameRef.current = null;
        applyWrapObstaclesToDom();
      });
    }, [applyWrapObstaclesToDom]);

    useEffect(() => () => {
      if (emitFrameRef.current !== null) cancelAnimationFrame(emitFrameRef.current);
      if (wrapFrameRef.current !== null) cancelAnimationFrame(wrapFrameRef.current);
      if (selectionFrameRef.current !== null) cancelAnimationFrame(selectionFrameRef.current);
    }, []);

    const saveSelection = useCallback(() => {
      const el = editorRef.current;
      const sel = window.getSelection();
      if (!el || !sel || sel.rangeCount === 0) return;
      const r = sel.getRangeAt(0);
      if (el.contains(r.commonAncestorContainer)) {
        savedRangeRef.current = r.cloneRange();
      }
    }, []);

    const restoreSelection = useCallback(() => {
      const el = editorRef.current;
      if (!el) return;
      el.focus();
      const sel = window.getSelection();
      if (
        sel &&
        savedRangeRef.current &&
        el.contains(savedRangeRef.current.commonAncestorContainer)
      ) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      }
    }, []);

    const inspectSelectionFormat = useCallback(() => {
      const el = editorRef.current;
      const sel = window.getSelection();
      if (!el || !sel || sel.rangeCount === 0) return;
      if (!el.contains(sel.anchorNode)) return;

      saveSelection();

      let anchorEl: HTMLElement | null =
        sel.anchorNode?.nodeType === Node.ELEMENT_NODE
          ? (sel.anchorNode as HTMLElement)
          : sel.anchorNode?.parentElement ?? el;
      if (!anchorEl || !el.contains(anchorEl)) anchorEl = el;

      const cs = window.getComputedStyle(anchorEl);
      const blocks = getSelectedBlockElements(el);
      const blockEl = blocks[0] ?? anchorEl;
      const bcs = window.getComputedStyle(blockEl);

      const deco = `${cs.textDecorationLine || cs.textDecoration || ''}`.toLowerCase();
      const bold =
        cs.fontWeight === 'bold' || parseInt(cs.fontWeight, 10) >= 600;
      const italic = cs.fontStyle === 'italic';

      let align: TextAlignType = 'left';
      if (
        bcs.textAlign === 'center' ||
        bcs.textAlign === 'right' ||
        bcs.textAlign === 'justify'
      ) {
        align = bcs.textAlign;
      }

      const fontSizePt = pxToPt(cs.fontSize);
      const lhPx = parseFloat(bcs.lineHeight);
      const bFontPx = parseFloat(bcs.fontSize) || 14.6;
      const lineHeight = Number.isFinite(lhPx)
        ? Number((lhPx / bFontPx).toFixed(2))
        : 1.35;

      const hasParagraphBorder =
        parseFloat(bcs.borderTopWidth || '0') > 0 &&
        bcs.borderStyle !== 'none';

      const lsRaw = cs.letterSpacing;
      const letterSpacingPt =
        lsRaw && lsRaw !== 'normal' ? Math.max(0, pxToPt(lsRaw)) : 0;
      const hasTextShadow = Boolean(cs.textShadow && cs.textShadow !== 'none');
      const webkitStroke = cs.getPropertyValue('-webkit-text-stroke-width');
      const hasTextOutline =
        Boolean(anchorEl.getAttribute('data-outline-color')) ||
        Boolean(anchorEl.closest('[data-outline-color]')) ||
        (Boolean(webkitStroke) && parseFloat(webkitStroke) > 0);

      // Walk ancestors inside editor to detect text gradient even when caret is inside nested <b>/<i>/<u>
      let detectedGradient: string | null = null;
      let walkEl: HTMLElement | null = anchorEl;
      while (walkEl && el.contains(walkEl)) {
        const wAttrGrad = walkEl.getAttribute('data-text-gradient');
        const wInlineBg = walkEl.style.backgroundImage;
        const wComp = window.getComputedStyle(walkEl);
        if (wInlineBg === 'none') {
          break;
        }
        if (wAttrGrad && wAttrGrad.includes('gradient(')) {
          detectedGradient = wAttrGrad;
          break;
        }
        if (wInlineBg && wInlineBg.includes('gradient(')) {
          detectedGradient = wInlineBg;
          break;
        }
        if (wComp.backgroundImage && wComp.backgroundImage.includes('gradient(')) {
          detectedGradient = wComp.backgroundImage;
          break;
        }
        if (walkEl === el) break;
        walkEl = walkEl.parentElement;
      }

      const resolvedHexColor = rgbToHex(cs.color);

      onSelectionFormatChange({
        bold,
        italic,
        underline: deco.includes('underline') || document.queryCommandState('underline'),
        strikethrough:
          deco.includes('line-through') || document.queryCommandState('strikeThrough'),
        superscript: document.queryCommandState('superscript'),
        subscript: document.queryCommandState('subscript'),
        fontFamily: cs.fontFamily || DEFAULT_ACTIVE_FORMAT.fontFamily,
        fontSizePt,
        color: detectedGradient
          ? detectedGradient
          : resolvedHexColor === 'transparent'
            ? '#000000'
            : resolvedHexColor,
        highlightColor: rgbToHex(cs.backgroundColor),
        align,
        lineHeight,
        spaceBeforePt: pxToPt(bcs.marginTop || '0px'),
        spaceAfterPt: pxToPt(bcs.marginBottom || '0px'),
        hasParagraphBorder,
        paragraphBgColor: rgbToHex(bcs.backgroundColor),
        styleTag: blockEl.getAttribute('data-style-tag') || 'normal',
        letterSpacingPt,
        hasTextShadow,
        hasTextOutline,
      });
    }, [onSelectionFormatChange, saveSelection]);

    const applyInlineCssToSelection = useCallback(
      (
        styles: Partial<CSSStyleDeclaration>,
        dataAttrs?: Record<string, string | null>
      ) => {
        restoreSelection();
        const el = editorRef.current;
        const sel = window.getSelection();
        if (!el || !sel || sel.rangeCount === 0) return;

        const range = sel.getRangeAt(0);
        if (!el.contains(range.commonAncestorContainer)) return;

        const applyAttrs = (target: HTMLElement) => {
          if (!dataAttrs) return;
          for (const [k, v] of Object.entries(dataAttrs)) {
            if (v === null) target.removeAttribute(k);
            else target.setAttribute(k, v);
          }
        };

        if (range.collapsed) {
          const span = document.createElement('span');
          Object.assign(span.style, styles);
          applyAttrs(span);
          span.appendChild(document.createTextNode('\u200B'));
          range.insertNode(span);
          const nextRange = document.createRange();
          nextRange.setStart(span.firstChild!, 1);
          nextRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(nextRange);
        } else {
          const span = document.createElement('span');
          Object.assign(span.style, styles);
          applyAttrs(span);
          const fragment = range.extractContents();
          fragment.querySelectorAll('span, font, b, strong, i, em, u, s, strike').forEach((child) => {
            const c = child as HTMLElement;
            if (styles.fontSize) c.style.fontSize = '';
            if (styles.fontFamily) c.style.fontFamily = '';
            if (styles.color || styles.backgroundImage) {
              c.style.color = '';
              c.style.backgroundImage = '';
              c.style.backgroundClip = '';
              c.style.removeProperty('-webkit-background-clip');
              c.style.removeProperty('-webkit-text-fill-color');
              c.removeAttribute('color');
              c.removeAttribute('data-text-gradient');
            }
            if (styles.backgroundColor !== undefined) {
              c.style.backgroundColor = '';
            }
          });
          span.appendChild(fragment);
          range.insertNode(span);
          const nextRange = document.createRange();
          nextRange.selectNodeContents(span);
          sel.removeAllRanges();
          sel.addRange(nextRange);
        }

        saveSelection();
        emitChange();
        inspectSelectionFormat();
      },
      [emitChange, inspectSelectionFormat, restoreSelection, saveSelection]
    );

    const runExec = useCallback(
      (command: string, value?: string) => {
        restoreSelection();
        document.execCommand(command, false, value);
        saveSelection();
        emitChange();
        inspectSelectionFormat();
      },
      [emitChange, inspectSelectionFormat, restoreSelection, saveSelection]
    );

    const ensureRootHasParagraph = useCallback(() => {
      const el = editorRef.current;
      if (!el) return;
      if (!el.innerHTML.trim() || el.innerHTML === '<br>') {
        el.innerHTML =
          '<p style="font-size:11pt;line-height:1.35;margin:0 0 6pt 0;"><br></p>';
      }
    }, []);

    const focusAtEdge = useCallback(
      (edge: 'start' | 'end') => {
        const el = editorRef.current;
        if (!el) return;
        ensureRootHasParagraph();
        el.focus();
        const sel = window.getSelection();
        if (!sel) return;
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(edge === 'start');
        sel.removeAllRanges();
        sel.addRange(range);
        saveSelection();
        inspectSelectionFormat();
      },
      [ensureRootHasParagraph, inspectSelectionFormat, saveSelection]
    );

    const focusAtClientPoint = useCallback(
      (clientX: number, clientY: number) => {
        const el = editorRef.current;
        if (!el) return;
        ensureRootHasParagraph();
        el.focus();

        const sel = window.getSelection();
        if (!sel) return;

        // 1. Direct hit test via browser caret APIs when clicking right over text/empty line
        const docAny = document as unknown as {
          caretRangeFromPoint?: (x: number, y: number) => Range | null;
          caretPositionFromPoint?: (
            x: number,
            y: number
          ) => { offsetNode: Node; offset: number } | null;
        };

        let rawRange: Range | null = null;
        if (typeof docAny.caretRangeFromPoint === 'function') {
          const r = docAny.caretRangeFromPoint(clientX, clientY);
          if (r && el.contains(r.startContainer)) rawRange = r;
        } else if (typeof docAny.caretPositionFromPoint === 'function') {
          const pos = docAny.caretPositionFromPoint(clientX, clientY);
          if (pos && el.contains(pos.offsetNode)) {
            const r = document.createRange();
            r.setStart(pos.offsetNode, pos.offset);
            r.collapse(true);
            rawRange = r;
          }
        }

        if (rawRange && rawRange.startContainer.nodeType === Node.TEXT_NODE) {
          const txt = rawRange.startContainer.textContent ?? '';
          if (txt.length > 0) {
            const probe = document.createRange();
            const s = Math.max(0, Math.min(txt.length - 1, rawRange.startOffset));
            const e = Math.min(txt.length, s + 1);
            probe.setStart(rawRange.startContainer, s);
            probe.setEnd(rawRange.startContainer, e);
            const rect = probe.getBoundingClientRect();
            if (
              rect.height > 0 &&
              clientY >= rect.top - 4 &&
              clientY <= rect.bottom + 4 &&
              clientX >= rect.left - 24 &&
              clientX <= rect.right + 24
            ) {
              sel.removeAllRanges();
              sel.addRange(rawRange);
              saveSelection();
              inspectSelectionFormat();
              return;
            }
          }
        }

        // 2. Snap to the nearest available line/block geometrically
        const blockCandidates = Array.from(
          el.querySelectorAll('p, h1, h2, h3, h4, blockquote, li, td, th')
        ).filter((node) => {
          return !node.querySelector('p, h1, h2, h3, h4, blockquote, li, td, th');
        }) as HTMLElement[];

        const blocks = blockCandidates.length > 0 ? blockCandidates : [el];

        let bestBlock: HTMLElement | null = null;
        let bestDistY = Infinity;
        let bestDistX = Infinity;

        for (const blk of blocks) {
          const rect = blk.getBoundingClientRect();
          if (rect.height <= 0 && rect.width <= 0) continue;
          const dy =
            clientY < rect.top
              ? rect.top - clientY
              : clientY > rect.bottom
                ? clientY - rect.bottom
                : 0;
          const dx =
            clientX < rect.left
              ? rect.left - clientX
              : clientX > rect.right
                ? clientX - rect.right
                : 0;
          if (dy < bestDistY - 0.5 || (Math.abs(dy - bestDistY) <= 0.5 && dx < bestDistX)) {
            bestDistY = dy;
            bestDistX = dx;
            bestBlock = blk;
          }
        }

        if (bestBlock) {
          const walker = document.createTreeWalker(bestBlock, NodeFilter.SHOW_TEXT);
          const textNodes: Text[] = [];
          let curNode = walker.nextNode();
          while (curNode) {
            if ((curNode.textContent?.length ?? 0) > 0) {
              textNodes.push(curNode as Text);
            }
            curNode = walker.nextNode();
          }

          if (textNodes.length === 0) {
            const r = document.createRange();
            r.setStart(bestBlock, 0);
            r.collapse(true);
            sel.removeAllRanges();
            sel.addRange(r);
            saveSelection();
            inspectSelectionFormat();
            return;
          }

          let chosenNode: Text = textNodes[0];
          let chosenOffset = 0;
          let bestScore = Infinity;
          const charRange = document.createRange();

          for (const tn of textNodes) {
            const len = tn.textContent?.length ?? 0;
            for (let i = 0; i < len; i++) {
              charRange.setStart(tn, i);
              charRange.setEnd(tn, i + 1);
              const cr = charRange.getBoundingClientRect();
              if (cr.width === 0 && cr.height === 0) continue;
              const dy =
                clientY < cr.top
                  ? cr.top - clientY
                  : clientY > cr.bottom
                    ? clientY - cr.bottom
                    : 0;
              const distLeft = Math.abs(clientX - cr.left);
              const scoreLeft = dy * 1000 + distLeft;
              if (scoreLeft < bestScore) {
                bestScore = scoreLeft;
                chosenNode = tn;
                chosenOffset = i;
              }
              const distRight = Math.abs(clientX - cr.right);
              const scoreRight = dy * 1000 + distRight;
              if (scoreRight < bestScore) {
                bestScore = scoreRight;
                chosenNode = tn;
                chosenOffset = i + 1;
              }
            }
          }

          const finalRange = document.createRange();
          finalRange.setStart(chosenNode, chosenOffset);
          finalRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(finalRange);
          saveSelection();
          inspectSelectionFormat();
          return;
        }

        focusAtEdge('end');
      },
      [ensureRootHasParagraph, focusAtEdge, inspectSelectionFormat, saveSelection]
    );

    const captureCurrentFormat = useCallback((): CapturedInlineFormat | null => {
      const el = editorRef.current;
      const sel = window.getSelection();
      if (!el || !sel || sel.rangeCount === 0) return null;
      let target: HTMLElement | null =
        sel.anchorNode?.nodeType === Node.ELEMENT_NODE
          ? (sel.anchorNode as HTMLElement)
          : sel.anchorNode?.parentElement ?? el;
      if (!target || !el.contains(target)) target = el;
      const cs = window.getComputedStyle(target);
      const deco = `${cs.textDecorationLine || cs.textDecoration || ''}`.toLowerCase();
      let grad: string | undefined;
      let w: HTMLElement | null = target;
      while (w && el.contains(w)) {
        const attrGrad = w.getAttribute('data-text-gradient');
        if (w.style.backgroundImage === 'none') break;
        if (attrGrad?.includes('gradient(')) {
          grad = attrGrad;
          break;
        }
        if (w.style.backgroundImage?.includes('gradient(')) {
          grad = w.style.backgroundImage;
          break;
        }
        if (w === el) break;
        w = w.parentElement;
      }
      return {
        bold: cs.fontWeight === 'bold' || parseInt(cs.fontWeight, 10) >= 600,
        italic: cs.fontStyle === 'italic',
        underline: deco.includes('underline'),
        strikethrough: deco.includes('line-through'),
        fontFamily: cs.fontFamily || 'Arial, Helvetica, sans-serif',
        fontSizePt: pxToPt(cs.fontSize),
        color: rgbToHex(cs.color) === 'transparent' ? '#000000' : rgbToHex(cs.color),
        textGradient: grad,
        backgroundColor:
          rgbToHex(cs.backgroundColor) === 'transparent'
            ? undefined
            : rgbToHex(cs.backgroundColor),
      };
    }, []);

    const applyCapturedFormat = useCallback(
      (fmt: CapturedInlineFormat) => {
        const textDeco = [
          fmt.underline ? 'underline' : '',
          fmt.strikethrough ? 'line-through' : '',
        ]
          .filter(Boolean)
          .join(' ');
        if (fmt.textGradient) {
          applyInlineCssToSelection(
            {
              fontWeight: fmt.bold ? 'bold' : 'normal',
              fontStyle: fmt.italic ? 'italic' : 'normal',
              textDecoration: textDeco || 'none',
              fontFamily: fmt.fontFamily,
              fontSize: `${fmt.fontSizePt}pt`,
              backgroundImage: fmt.textGradient,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
              WebkitTextFillColor: 'transparent',
              backgroundColor: fmt.backgroundColor || 'transparent',
            } as Partial<CSSStyleDeclaration>,
            { 'data-text-gradient': fmt.textGradient }
          );
        } else {
          applyInlineCssToSelection(
            {
              fontWeight: fmt.bold ? 'bold' : 'normal',
              fontStyle: fmt.italic ? 'italic' : 'normal',
              textDecoration: textDeco || 'none',
              fontFamily: fmt.fontFamily,
              fontSize: `${fmt.fontSizePt}pt`,
              color: fmt.color,
              backgroundImage: 'none',
              backgroundClip: 'border-box',
              WebkitBackgroundClip: 'border-box',
              WebkitTextFillColor: fmt.color,
              backgroundColor: fmt.backgroundColor || 'transparent',
            } as Partial<CSSStyleDeclaration>,
            { 'data-text-gradient': null }
          );
        }
      },
      [applyInlineCssToSelection]
    );

    const splitAtCaretForPageBreak = useCallback((): string => {
      const el = editorRef.current;
      if (!el) return '<p><br></p>';
      restoreSelection();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) {
        return '<p><br></p>';
      }
      const range = sel.getRangeAt(0);
      const tailRange = document.createRange();
      tailRange.setStart(range.endContainer, range.endOffset);
      tailRange.setEndAfter(el.lastChild || el);
      const extracted = tailRange.extractContents();
      const tmp = document.createElement('div');
      tmp.appendChild(extracted);
      const trailingHtml = tmp.innerHTML.trim() || '<p><br></p>';
      ensureRootHasParagraph();
      emitChange();
      return trailingHtml;
    }, [emitChange, ensureRootHasParagraph, restoreSelection]);

    useImperativeHandle(
      ref,
      () => ({
        focus: () => {
          editorRef.current?.focus();
          ensureRootHasParagraph();
        },
        focusAtClientPoint,
        focusAtEdge,
        toggleBold: () => runExec('bold'),
        toggleItalic: () => runExec('italic'),
        toggleUnderline: () => runExec('underline'),
        toggleStrikethrough: () => runExec('strikeThrough'),
        toggleSuperscript: () => runExec('superscript'),
        toggleSubscript: () => runExec('subscript'),
        setTextColor: (colorOrGrad: string) => {
          if (colorOrGrad.includes('gradient(')) {
            applyInlineCssToSelection(
              {
                backgroundImage: colorOrGrad,
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
              } as Partial<CSSStyleDeclaration>,
              { 'data-text-gradient': colorOrGrad }
            );
          } else {
            applyInlineCssToSelection(
              {
                color: colorOrGrad,
                backgroundImage: 'none',
                backgroundClip: 'border-box',
                WebkitBackgroundClip: 'border-box',
                WebkitTextFillColor: colorOrGrad,
              } as Partial<CSSStyleDeclaration>,
              { 'data-text-gradient': null }
            );
          }
        },
        setHighlightColor: (hex: string | null) =>
          applyInlineCssToSelection({
            backgroundColor: hex ?? 'transparent',
          }),
        setFontFamily: (family: string) =>
          applyInlineCssToSelection({ fontFamily: family }),
        setFontSizePt: (pt: number) =>
          applyInlineCssToSelection({ fontSize: `${pt}pt` }),
        setLetterSpacingPt: (pt: number) =>
          applyInlineCssToSelection({
            letterSpacing: pt > 0 ? `${pt}pt` : 'normal',
          }),
        toggleTextShadow: () => {
          const el = editorRef.current;
          const sel = window.getSelection();
          let activeShadow = false;
          if (el && sel && sel.anchorNode) {
            const target =
              sel.anchorNode.nodeType === Node.ELEMENT_NODE
                ? (sel.anchorNode as HTMLElement)
                : sel.anchorNode.parentElement;
            if (target) {
              const s = window.getComputedStyle(target).textShadow;
              activeShadow = Boolean(s && s !== 'none');
            }
          }
          applyInlineCssToSelection({
            textShadow: activeShadow
              ? 'none'
              : '1px 1px 3px rgba(109, 40, 217, 0.38)',
          });
        },
        toggleTextOutline: () => {
          restoreSelection();
          const el = editorRef.current;
          const sel = window.getSelection();
          if (!el || !sel || sel.rangeCount === 0) return;
          const range = sel.getRangeAt(0);
          if (!el.contains(range.commonAncestorContainer)) return;
          const target =
            sel.anchorNode?.nodeType === Node.ELEMENT_NODE
              ? (sel.anchorNode as HTMLElement)
              : sel.anchorNode?.parentElement;
          const isAlready = Boolean(
            target?.closest('[data-outline-color]') ||
              (target &&
                parseFloat(
                  window
                    .getComputedStyle(target)
                    .getPropertyValue('-webkit-text-stroke-width') || '0'
                ) > 0)
          );
          if (range.collapsed) {
            const span = document.createElement('span');
            if (!isAlready) {
              span.setAttribute('data-outline-color', '#6D28D9');
              span.setAttribute('data-outline-width', '1.2');
              span.style.setProperty('-webkit-text-stroke', '1.2px #6D28D9');
            }
            span.appendChild(document.createTextNode('\u200B'));
            range.insertNode(span);
          } else {
            const span = document.createElement('span');
            const frag = range.extractContents();
            frag.querySelectorAll('[data-outline-color]').forEach((node) => {
              const h = node as HTMLElement;
              h.removeAttribute('data-outline-color');
              h.removeAttribute('data-outline-width');
              h.style.removeProperty('-webkit-text-stroke');
            });
            if (!isAlready) {
              span.setAttribute('data-outline-color', '#6D28D9');
              span.setAttribute('data-outline-width', '1.2');
              span.style.setProperty('-webkit-text-stroke', '1.2px #6D28D9');
            } else {
              span.style.setProperty('-webkit-text-stroke', '0px');
            }
            span.appendChild(frag);
            range.insertNode(span);
            const nextRange = document.createRange();
            nextRange.selectNodeContents(span);
            sel.removeAllRanges();
            sel.addRange(nextRange);
          }
          saveSelection();
          emitChange();
          inspectSelectionFormat();
        },
        transformCase: (mode) => {
          restoreSelection();
          const el = editorRef.current;
          const sel = window.getSelection();
          if (!el || !sel || sel.rangeCount === 0) return;
          const range = sel.getRangeAt(0);
          if (range.collapsed) return;
          const selectedText = range.toString();
          if (!selectedText) return;
          let nextText = selectedText;
          if (mode === 'upper') nextText = selectedText.toLocaleUpperCase('es-MX');
          else if (mode === 'lower') nextText = selectedText.toLocaleLowerCase('es-MX');
          else if (mode === 'capitalize') {
            nextText = selectedText
              .toLocaleLowerCase('es-MX')
              .replace(/(^|\s)\S/g, (c) => c.toLocaleUpperCase('es-MX'));
          } else if (mode === 'sentence') {
            nextText = selectedText
              .toLocaleLowerCase('es-MX')
              .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toLocaleUpperCase('es-MX'));
          }
          document.execCommand('insertText', false, nextText);
          emitChange();
          inspectSelectionFormat();
        },
        clearFormatting: () => {
          restoreSelection();
          document.execCommand('removeFormat');
          const el = editorRef.current;
          if (el) {
            const blocks = getSelectedBlockElements(el);
            blocks.forEach((b) => {
              b.removeAttribute('data-style-tag');
              b.style.backgroundColor = '';
              b.style.border = '';
              b.style.borderLeft = '';
              b.style.paddingLeft = '';
              b.style.fontWeight = '';
              b.style.fontStyle = '';
              b.style.fontSize = '11pt';
              b.style.color = '#000000';
              b.style.backgroundImage = '';
              b.removeAttribute('data-text-gradient');
            });
          }
          saveSelection();
          emitChange();
          inspectSelectionFormat();
        },
        captureFormatPainter: captureCurrentFormat,
        applyFormatPainter: applyCapturedFormat,
        setAlign: (align: TextAlignType) => {
          restoreSelection();
          const el = editorRef.current;
          if (!el) return;
          const blocks = getSelectedBlockElements(el);
          if (blocks.length > 0) {
            blocks.forEach((b) => {
              b.style.textAlign = align;
            });
          } else {
            const cmd =
              align === 'center'
                ? 'justifyCenter'
                : align === 'right'
                  ? 'justifyRight'
                  : align === 'justify'
                    ? 'justifyFull'
                    : 'justifyLeft';
            document.execCommand(cmd);
          }
          emitChange();
          inspectSelectionFormat();
        },
        changeIndent: (delta: 1 | -1) => {
          restoreSelection();
          const el = editorRef.current;
          if (!el) return;
          const sel = window.getSelection();
          const insideList =
            sel?.anchorNode &&
            (sel.anchorNode.nodeType === Node.ELEMENT_NODE
              ? (sel.anchorNode as HTMLElement)
              : sel.anchorNode.parentElement
            )?.closest('li');
          if (insideList) {
            document.execCommand(delta > 0 ? 'indent' : 'outdent');
          } else {
            const blocks = getSelectedBlockElements(el);
            blocks.forEach((b) => {
              const curMm = parseFloat(b.style.marginLeft) || 0;
              const nextMm = Math.max(0, Math.min(80, curMm + delta * 8));
              b.style.marginLeft = `${nextMm}mm`;
            });
          }
          emitChange();
          inspectSelectionFormat();
        },
        toggleBulletList: () => runExec('insertUnorderedList'),
        toggleNumberedList: () => runExec('insertOrderedList'),
        insertMultilevelItem: () => {
          restoreSelection();
          const sel = window.getSelection();
          const insideList =
            sel?.anchorNode &&
            (sel.anchorNode.nodeType === Node.ELEMENT_NODE
              ? (sel.anchorNode as HTMLElement)
              : sel.anchorNode.parentElement
            )?.closest('li');
          if (!insideList) {
            document.execCommand('insertOrderedList');
          }
          document.execCommand('indent');
          emitChange();
          inspectSelectionFormat();
        },
        setLineHeight: (lh: number) => {
          restoreSelection();
          const el = editorRef.current;
          if (!el) return;
          getSelectedBlockElements(el).forEach((b) => {
            b.style.lineHeight = String(lh);
          });
          emitChange();
          inspectSelectionFormat();
        },
        setParagraphSpacing: (beforePt: number, afterPt: number) => {
          restoreSelection();
          const el = editorRef.current;
          if (!el) return;
          getSelectedBlockElements(el).forEach((b) => {
            b.style.marginTop = `${Math.max(0, beforePt)}pt`;
            b.style.marginBottom = `${Math.max(0, afterPt)}pt`;
          });
          emitChange();
          inspectSelectionFormat();
        },
        toggleParagraphBorder: (enabled: boolean, color = '#334155') => {
          restoreSelection();
          const el = editorRef.current;
          if (!el) return;
          getSelectedBlockElements(el).forEach((b) => {
            if (enabled) {
              b.style.border = `1px solid ${color}`;
              b.style.padding = '3pt 5pt';
            } else {
              b.style.border = '';
              b.style.borderLeft = '';
              b.style.padding = '';
            }
          });
          emitChange();
          inspectSelectionFormat();
        },
        setParagraphBackground: (color: string | null) => {
          restoreSelection();
          const el = editorRef.current;
          if (!el) return;
          getSelectedBlockElements(el).forEach((b) => {
            b.style.backgroundColor = color ?? '';
            if (color && !b.style.padding) {
              b.style.padding = '2pt 4pt';
            }
          });
          emitChange();
          inspectSelectionFormat();
        },
        insertTabStop: () => {
          restoreSelection();
          document.execCommand(
            'insertHTML',
            false,
            '<span data-tab="true" style="display:inline-block;width:12.7mm;">\t</span>'
          );
          emitChange();
        },
        applyTextStyle: (style: TextStyleDefinition) => {
          restoreSelection();
          const el = editorRef.current;
          if (!el) return;
          const tagMap: Record<string, string> = {
            h1: 'H1',
            h2: 'H2',
            h3: 'H3',
            quote: 'BLOCKQUOTE',
          };
          const targetTag = tagMap[style.tag] || 'P';
          document.execCommand('formatBlock', false, targetTag);
          const blocks = getSelectedBlockElements(el);
          blocks.forEach((b) => {
            b.setAttribute('data-style-tag', style.tag);
            b.style.fontFamily = style.fontFamily;
            b.style.fontSize = `${style.fontSizePt}pt`;
            b.style.color = style.color;
            b.style.fontWeight = style.bold ? 'bold' : 'normal';
            b.style.fontStyle = style.italic ? 'italic' : 'normal';
            b.style.textDecoration = style.underline ? 'underline' : 'none';
            b.style.textAlign = style.align;
            b.style.lineHeight = String(style.lineHeight);
            b.style.marginTop = `${style.spaceBeforePt}pt`;
            b.style.marginBottom = `${style.spaceAfterPt}pt`;
            b.style.backgroundColor = style.backgroundColor || '';
            if (style.borderLeftColor) {
              b.style.borderLeft = `3px solid ${style.borderLeftColor}`;
              b.style.paddingLeft = '6pt';
            } else {
              b.style.borderLeft = '';
              b.style.paddingLeft = '';
            }
          });
          emitChange();
          inspectSelectionFormat();
        },
        insertTable: (rows: number, cols: number) => {
          restoreSelection();
          const rCount = Math.max(1, Math.min(20, rows));
          const cCount = Math.max(1, Math.min(12, cols));
          let htmlTable =
            '<table style="border-collapse:collapse;width:100%;margin:4pt 0;"><tbody>';
          for (let r = 0; r < rCount; r++) {
            htmlTable += '<tr>';
            for (let c = 0; c < cCount; c++) {
              htmlTable +=
                '<td style="border:1px solid #cbd5e1;padding:4px 6px;min-width:14mm;">&nbsp;</td>';
            }
            htmlTable += '</tr>';
          }
          htmlTable += '</tbody></table><p><br></p>';
          document.execCommand('insertHTML', false, htmlTable);
          saveSelection();
          emitChange();
          inspectSelectionFormat();
        },
        insertInlineImage: (url, imgWMm, imgHMm, assetId, name) => {
          restoreSelection();
          const safeAlt = escapeHtmlText(name || 'Imagen');
          const safeUrl = url.replace(/"/g, '&quot;');
          const attrId = assetId ? ` data-asset-id="${escapeHtmlText(assetId)}"` : '';
          document.execCommand(
            'insertHTML',
            false,
            `<img src="${safeUrl}"${attrId} alt="${safeAlt}" style="width:${imgWMm.toFixed(1)}mm;height:${imgHMm.toFixed(1)}mm;max-width:100%;display:inline-block;vertical-align:middle;margin:1.5mm 2mm;" />`
          );
          saveSelection();
          emitChange();
          inspectSelectionFormat();
        },
        insertHyperlink: (url: string, label?: string) => {
          restoreSelection();
          const sel = window.getSelection();
          const selectedText = sel && !sel.isCollapsed ? sel.toString() : '';
          const linkText = escapeHtmlText(label || selectedText || url);
          const safeHref = url.replace(/"/g, '&quot;');
          document.execCommand(
            'insertHTML',
            false,
            `<a href="${safeHref}" target="_blank" rel="noreferrer" style="color:#6D28D9;text-decoration:underline;">${linkText}</a>`
          );
          saveSelection();
          emitChange();
          inspectSelectionFormat();
        },
        selectAll: () => {
          const el = editorRef.current;
          if (!el) return;
          el.focus();
          const sel = window.getSelection();
          if (!sel) return;
          const r = document.createRange();
          r.selectNodeContents(el);
          sel.removeAllRanges();
          sel.addRange(r);
          saveSelection();
          inspectSelectionFormat();
        },
        getSelectedTextAndHtml: () => {
          const sel = window.getSelection();
          if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
            return { text: '', html: '' };
          }
          const range = sel.getRangeAt(0);
          const frag = range.cloneContents();
          const tmp = document.createElement('div');
          tmp.appendChild(frag);
          return {
            text: sel.toString(),
            html: tmp.innerHTML,
          };
        },
        deleteSelection: () => {
          restoreSelection();
          document.execCommand('delete');
          saveSelection();
          emitChange();
          inspectSelectionFormat();
        },
        insertCleanHtmlOrText: (rawHtml: string, plainText?: string) => {
          restoreSelection();
          const cleaned = rawHtml ? sanitizePastedHtml(rawHtml) : '';
          if (cleaned) {
            document.execCommand('insertHTML', false, cleaned);
          } else if (plainText) {
            document.execCommand('insertText', false, plainText);
          }
          saveSelection();
          emitChange();
          inspectSelectionFormat();
        },
        splitAtCaretForPageBreak,
      }),
      [
        applyCapturedFormat,
        applyInlineCssToSelection,
        captureCurrentFormat,
        emitChange,
        ensureRootHasParagraph,
        focusAtClientPoint,
        focusAtEdge,
        inspectSelectionFormat,
        restoreSelection,
        runExec,
        saveSelection,
        splitAtCaretForPageBreak,
      ]
    );

    const scale = (SCENE_PX_PER_MM * zoom) / CSS_PX_PER_MM;
    const resolvedRadii = normalizeCornerRadiiMm(
      { cornerRadiiMm, cornerRadiusMm },
      widthMm,
      heightMm
    );
    const borderRadiusCss = `${resolvedRadii.tl}mm ${resolvedRadii.tr}mm ${resolvedRadii.br}mm ${resolvedRadii.bl}mm`;

    const borderStyleCss =
      border?.enabled && border.widthMm > 0
        ? `${border.widthMm}mm ${border.style} ${border.color}`
        : 'none';

    return (
      <div
        style={{
          position: 'absolute',
          left: leftMm * SCENE_PX_PER_MM * zoom,
          top: topMm * SCENE_PX_PER_MM * zoom,
          width: `${widthMm}mm`,
          height: `${heightMm}mm`,
          transform: `scale(${scale}) rotate(${angle}deg)`,
          transformOrigin: 'top left',
          background: backgroundColor,
          border: borderStyleCss,
          borderRadius: borderRadiusCss,
          padding: `${paddingMm}mm`,
          boxSizing: 'border-box',
          pointerEvents: interactive ? 'auto' : 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent:
            verticalAlign === 'middle'
              ? 'center'
              : verticalAlign === 'bottom'
                ? 'flex-end'
                : 'flex-start',
          overflow: 'hidden',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontSize: `${defaultFontSizePt}pt`,
          lineHeight: 1.35,
          color: '#000000',
        }}
        className={className}
      >
        <div
          ref={editorRef}
          contentEditable={interactive}
          suppressContentEditableWarning
          spellCheck={spellCheck}
          lang="es"
          onFocus={() => {
            ensureRootHasParagraph();
            onFocusSurface?.();
            inspectSelectionFormat();
          }}
          onBlur={() => {
            saveSelection();
            flushChange();
            onBlurSurface?.();
          }}
          onInput={() => {
            scheduleInputWork();
            emitChange();
            if (selectionFrameRef.current === null) {
              selectionFrameRef.current = requestAnimationFrame(() => {
                selectionFrameRef.current = null;
                inspectSelectionFormat();
              });
            }
          }}
          onPaste={(e) => {
            if (!e.clipboardData) return;
            const items = Array.from(e.clipboardData.items || []);
            const imgItem = items.find((it) => it.type.startsWith('image/'));
            if (imgItem && onPasteImageBlob) {
              const file = imgItem.getAsFile();
              if (file) {
                e.preventDefault();
                onPasteImageBlob(file);
                return;
              }
            }
            const rawHtml = e.clipboardData.getData('text/html');
            const rawText = e.clipboardData.getData('text/plain');
            if (rawHtml) {
              e.preventDefault();
              const clean = sanitizePastedHtml(rawHtml);
              if (clean) {
                document.execCommand('insertHTML', false, clean);
              } else if (rawText) {
                document.execCommand('insertText', false, rawText);
              }
              emitChange();
              inspectSelectionFormat();
            } else if (rawText) {
              e.preventDefault();
              document.execCommand('insertText', false, rawText);
              emitChange();
              inspectSelectionFormat();
            }
          }}
          onContextMenu={(e) => {
            if (onContextMenuRequested) {
              e.preventDefault();
              e.stopPropagation();
              saveSelection();
              const sel = window.getSelection();
              const hasSel = Boolean(
                sel &&
                  !sel.isCollapsed &&
                  sel.toString().trim().length > 0
              );
              onContextMenuRequested(e, hasSel);
            }
          }}
          onMouseUp={(e) => {
            if (formatPainterArmed) {
              const sel = window.getSelection();
              if (sel && !sel.isCollapsed) {
                applyCapturedFormat(formatPainterArmed);
                onConsumeFormatPainter();
                return;
              }
            }
            const sel = window.getSelection();
            if (
              interactive &&
              e.button === 0 &&
              e.target === editorRef.current &&
              (!sel || sel.isCollapsed)
            ) {
              focusAtClientPoint(e.clientX, e.clientY);
              return;
            }
            inspectSelectionFormat();
          }}
          onKeyUp={() => inspectSelectionFormat()}
          onKeyDown={(e) => {
            const mod = e.ctrlKey || e.metaKey;
            if (mod && e.key === 'Enter' && onRequestPageBreak) {
              e.preventDefault();
              const trailing = splitAtCaretForPageBreak();
              onRequestPageBreak(trailing);
              return;
            }

            if (e.key === 'Backspace' && onRequestMergePreviousPage) {
              const sel = window.getSelection();
              const root = editorRef.current;
              if (sel && sel.isCollapsed && root && sel.rangeCount > 0) {
                const r = sel.getRangeAt(0);
                const pre = document.createRange();
                pre.setStart(root, 0);
                pre.setEnd(r.startContainer, r.startOffset);
                if (pre.toString().length === 0) {
                  e.preventDefault();
                  onRequestMergePreviousPage();
                  return;
                }
              }
            }

            if (e.key === 'Tab') {
              e.preventDefault();
              const sel = window.getSelection();
              const insideList =
                sel?.anchorNode &&
                (sel.anchorNode.nodeType === Node.ELEMENT_NODE
                  ? (sel.anchorNode as HTMLElement)
                  : sel.anchorNode.parentElement
                )?.closest('li');
              if (insideList) {
                document.execCommand(e.shiftKey ? 'outdent' : 'indent');
              } else {
                document.execCommand(
                  'insertHTML',
                  false,
                  '<span data-tab="true" style="display:inline-block;width:12.7mm;">\t</span>'
                );
              }
              emitChange();
              return;
            }

            if (mod && e.key.toLowerCase() === 'b') {
              e.preventDefault();
              runExec('bold');
            } else if (mod && e.key.toLowerCase() === 'i') {
              e.preventDefault();
              runExec('italic');
            } else if (mod && e.key.toLowerCase() === 'u') {
              e.preventDefault();
              runExec('underline');
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            minHeight: 0,
            overflowY: interactive ? 'auto' : 'hidden',
            overscrollBehavior: 'contain',
            outline: 'none',
            wordBreak: 'break-word',
            whiteSpace: 'pre-wrap',
            cursor: interactive
              ? formatPainterArmed
                ? CURSOR_URI.brush
                : CURSOR_URI.text
              : CURSOR_URI.default,
            userSelect: interactive ? 'text' : 'none',
          }}
          className="layco-richtext-content text-black"
        />
      </div>
    );
  }
);

RichTextSurface.displayName = 'RichTextSurface';
