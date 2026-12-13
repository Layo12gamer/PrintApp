import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { SCENE_PX_PER_MM } from '../lib/paperFormats';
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
  fontFamily: '"Segoe UI", system-ui, sans-serif',
  fontSizePt: 11,
  color: '#1E293B',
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
  formatPainterArmed: CapturedInlineFormat | null;
  onConsumeFormatPainter: () => void;
  onChangeHtml: (nextHtml: string) => void;
  onSelectionFormatChange: (state: ActiveTextFormatState) => void;
  onFocusSurface?: () => void;
  onBlurSurface?: () => void;
  className?: string;
}

const CSS_PX_PER_MM = 96 / 25.4;

function rgbToHex(rgb: string): string {
  if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') {
    return 'transparent';
  }
  if (rgb.startsWith('#')) return rgb.toUpperCase();
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return '#1E293B';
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
        // Avoid pushing outer wrappers when inner li/p exists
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
      formatPainterArmed,
      onConsumeFormatPainter,
      onChangeHtml,
      onSelectionFormatChange,
      onFocusSurface,
      onBlurSurface,
      className = '',
    },
    ref
  ) => {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const lastEmittedHtmlRef = useRef<string>(html);
    const savedRangeRef = useRef<Range | null>(null);

    // Keep editor DOM synchronized with external prop changes without clobbering active typing cursor
    useEffect(() => {
      const el = editorRef.current;
      if (!el) return;
      if (html !== lastEmittedHtmlRef.current || el.innerHTML !== html) {
        const isFocused = document.activeElement === el;
        if (!isFocused || html !== lastEmittedHtmlRef.current) {
          el.innerHTML = html || '<p><br></p>';
          lastEmittedHtmlRef.current = el.innerHTML;
        }
      }
    }, [html]);

    const emitChange = useCallback(() => {
      const el = editorRef.current;
      if (!el) return;
      const next = el.innerHTML;
      lastEmittedHtmlRef.current = next;
      onChangeHtml(next);
    }, [onChangeHtml]);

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
      if (sel && savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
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
        (Boolean(webkitStroke) && parseFloat(webkitStroke) > 0);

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
        color: rgbToHex(cs.color),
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
      (styles: Partial<CSSStyleDeclaration>) => {
        restoreSelection();
        const el = editorRef.current;
        const sel = window.getSelection();
        if (!el || !sel || sel.rangeCount === 0) return;

        const range = sel.getRangeAt(0);
        if (!el.contains(range.commonAncestorContainer)) return;

        if (range.collapsed) {
          const span = document.createElement('span');
          Object.assign(span.style, styles);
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
          const fragment = range.extractContents();
          // Strip conflicting inline styles inside fragment for overridden properties
          fragment.querySelectorAll('span, font').forEach((child) => {
            const c = child as HTMLElement;
            if (styles.fontSize) c.style.fontSize = '';
            if (styles.fontFamily) c.style.fontFamily = '';
            if (styles.color) {
              c.style.color = '';
              c.removeAttribute('color');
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
        el.innerHTML = '<p style="font-size:11pt;line-height:1.35;margin:0 0 6pt 0;"><br></p>';
      }
    }, []);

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
      return {
        bold: cs.fontWeight === 'bold' || parseInt(cs.fontWeight, 10) >= 600,
        italic: cs.fontStyle === 'italic',
        underline: deco.includes('underline'),
        strikethrough: deco.includes('line-through'),
        fontFamily: cs.fontFamily || '"Segoe UI", system-ui, sans-serif',
        fontSizePt: pxToPt(cs.fontSize),
        color: rgbToHex(cs.color),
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
        applyInlineCssToSelection({
          fontWeight: fmt.bold ? 'bold' : 'normal',
          fontStyle: fmt.italic ? 'italic' : 'normal',
          textDecoration: textDeco || 'none',
          fontFamily: fmt.fontFamily,
          fontSize: `${fmt.fontSizePt}pt`,
          color: fmt.color,
          backgroundColor: fmt.backgroundColor || 'transparent',
        });
      },
      [applyInlineCssToSelection]
    );

    useImperativeHandle(
      ref,
      () => ({
        focus: () => {
          editorRef.current?.focus();
          ensureRootHasParagraph();
        },
        toggleBold: () => runExec('bold'),
        toggleItalic: () => runExec('italic'),
        toggleUnderline: () => runExec('underline'),
        toggleStrikethrough: () => runExec('strikeThrough'),
        toggleSuperscript: () => runExec('superscript'),
        toggleSubscript: () => runExec('subscript'),
        setTextColor: (hex: string) => applyInlineCssToSelection({ color: hex }),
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
          const cur = captureCurrentFormat();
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
          void cur;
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
              b.style.color = '#1E293B';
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
          const el = editorRef.current;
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
      }),
      [
        applyCapturedFormat,
        applyInlineCssToSelection,
        captureCurrentFormat,
        emitChange,
        ensureRootHasParagraph,
        inspectSelectionFormat,
        restoreSelection,
        runExec,
        saveSelection,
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
          backgroundColor,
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
            emitChange();
            onBlurSurface?.();
          }}
          onInput={() => {
            emitChange();
            inspectSelectionFormat();
          }}
          onMouseUp={() => {
            if (formatPainterArmed) {
              const sel = window.getSelection();
              if (sel && !sel.isCollapsed) {
                applyCapturedFormat(formatPainterArmed);
                onConsumeFormatPainter();
                return;
              }
            }
            inspectSelectionFormat();
          }}
          onKeyUp={() => inspectSelectionFormat()}
          onKeyDown={(e) => {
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
            const mod = e.ctrlKey || e.metaKey;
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
            minHeight: '100%',
            outline: 'none',
            wordBreak: 'break-word',
            whiteSpace: 'pre-wrap',
            cursor: interactive
              ? formatPainterArmed
                ? 'crosshair'
                : 'text'
              : 'default',
            userSelect: interactive ? 'text' : 'none',
          }}
          className="layco-richtext-content text-slate-900"
        />
      </div>
    );
  }
);

RichTextSurface.displayName = 'RichTextSurface';
