import type {
  DocumentHeadingItem,
  PageDocument,
  PrintProject,
  TextStyleDefinition,
} from '../types/print';
import { isTextElement } from '../types/print';

export type FontCategory = 'sans' | 'serif' | 'signature' | 'display' | 'mono';

export interface FontOption {
  label: string;
  value: string;
  category?: FontCategory;
  sampleText?: string;
}

export const SIGNATURE_DEFAULT_FONT =
  '"Great Vibes", "Brush Script MT", "Segoe Script", cursive';

export const AVAILABLE_FONTS: FontOption[] = [
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif', category: 'sans' },
  { label: 'Segoe UI', value: '"Segoe UI", system-ui, sans-serif', category: 'sans' },
  { label: 'DM Sans', value: '"DM Sans", system-ui, sans-serif', category: 'sans' },
  { label: 'Plus Jakarta', value: '"Plus Jakarta Sans", system-ui, sans-serif', category: 'sans' },
  { label: 'Montserrat', value: 'Montserrat, "Segoe UI", sans-serif', category: 'sans' },
  { label: 'Calibri / Sans', value: 'Calibri, "DM Sans", sans-serif', category: 'sans' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif', category: 'sans' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif', category: 'sans' },
  { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif', category: 'serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Georgia, serif', category: 'serif' },
  { label: 'Georgia', value: 'Georgia, serif', category: 'serif' },
  { label: 'Cambria', value: 'Cambria, Georgia, serif', category: 'serif' },
  { label: 'Roboto Slab', value: '"Roboto Slab", Georgia, serif', category: 'serif' },
  { label: 'Oswald (Impacto)', value: 'Oswald, Impact, sans-serif', category: 'display' },
  {
    label: 'Firma Clásica (Great Vibes)',
    value: '"Great Vibes", "Brush Script MT", "Segoe Script", cursive',
    category: 'signature',
    sampleText: 'Firma Autorizada',
  },
  {
    label: 'Manuscrita Natural (Caveat)',
    value: 'Caveat, "Segoe Print", cursive',
    category: 'signature',
    sampleText: 'Rúbrica Personal',
  },
  {
    label: 'Caligrafía Fluida (Dancing)',
    value: '"Dancing Script", "Lucida Handwriting", cursive',
    category: 'signature',
    sampleText: 'Atentamente',
  },
  { label: 'Consolas / JetBrains', value: '"JetBrains Mono", Consolas, monospace', category: 'mono' },
];

export function findFontMeta(rawFamily?: string): FontOption | undefined {
  const norm = (rawFamily || '').toLowerCase().trim();
  if (!norm) return undefined;
  const exact = AVAILABLE_FONTS.find((f) => f.value.toLowerCase() === norm);
  if (exact) return exact;
  const firstToken = norm.split(',')[0]?.replace(/["']/g, '').trim();
  if (!firstToken) return undefined;
  return AVAILABLE_FONTS.find(
    (f) =>
      f.value.toLowerCase().includes(firstToken) ||
      f.label.toLowerCase().includes(firstToken)
  );
}

export const FONT_SIZES_PT: number[] = [
  8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 60, 72,
];

export const BUILT_IN_TEXT_STYLES: TextStyleDefinition[] = [
  {
    id: 'style-normal',
    name: 'Normal',
    tag: 'normal',
    fontFamily: '"Segoe UI", system-ui, sans-serif',
    fontSizePt: 11,
    color: '#000000',
    bold: false,
    italic: false,
    underline: false,
    align: 'left',
    lineHeight: 1.35,
    spaceBeforePt: 0,
    spaceAfterPt: 6,
    isBuiltIn: true,
  },
  {
    id: 'style-title',
    name: 'Título',
    tag: 'title',
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
    fontSizePt: 24,
    color: '#000000',
    bold: true,
    italic: false,
    underline: false,
    align: 'left',
    lineHeight: 1.2,
    spaceBeforePt: 0,
    spaceAfterPt: 8,
    isBuiltIn: true,
  },
  {
    id: 'style-subtitle',
    name: 'Subtítulo',
    tag: 'subtitle',
    fontFamily: '"Segoe UI", system-ui, sans-serif',
    fontSizePt: 14,
    color: '#334155',
    bold: false,
    italic: true,
    underline: false,
    align: 'left',
    lineHeight: 1.3,
    spaceBeforePt: 0,
    spaceAfterPt: 10,
    isBuiltIn: true,
  },
  {
    id: 'style-h1',
    name: 'Encabezado 1',
    tag: 'h1',
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
    fontSizePt: 18,
    color: '#000000',
    bold: true,
    italic: false,
    underline: false,
    align: 'left',
    lineHeight: 1.25,
    spaceBeforePt: 10,
    spaceAfterPt: 5,
    isBuiltIn: true,
  },
  {
    id: 'style-h2',
    name: 'Encabezado 2',
    tag: 'h2',
    fontFamily: '"Plus Jakarta Sans", "Segoe UI", sans-serif',
    fontSizePt: 14,
    color: '#000000',
    bold: true,
    italic: false,
    underline: false,
    align: 'left',
    lineHeight: 1.25,
    spaceBeforePt: 8,
    spaceAfterPt: 4,
    isBuiltIn: true,
  },
  {
    id: 'style-h3',
    name: 'Encabezado 3',
    tag: 'h3',
    fontFamily: '"Segoe UI", system-ui, sans-serif',
    fontSizePt: 12,
    color: '#000000',
    bold: true,
    italic: false,
    underline: false,
    align: 'left',
    lineHeight: 1.3,
    spaceBeforePt: 6,
    spaceAfterPt: 3,
    isBuiltIn: true,
  },
  {
    id: 'style-quote',
    name: 'Cita',
    tag: 'quote',
    fontFamily: 'Georgia, serif',
    fontSizePt: 11,
    color: '#000000',
    borderLeftColor: '#6D28D9',
    bold: false,
    italic: true,
    underline: false,
    align: 'left',
    lineHeight: 1.4,
    spaceBeforePt: 6,
    spaceAfterPt: 6,
    isBuiltIn: true,
  },
  {
    id: 'style-highlight',
    name: 'Texto destacado',
    tag: 'highlight',
    fontFamily: '"Segoe UI", system-ui, sans-serif',
    fontSizePt: 11,
    color: '#000000',
    backgroundColor: '#FEF9C3',
    bold: true,
    italic: false,
    underline: false,
    align: 'left',
    lineHeight: 1.35,
    spaceBeforePt: 4,
    spaceAfterPt: 6,
    isBuiltIn: true,
  },
];

export function createDefaultDocumentHtml(): string {
  return '<p data-style-tag="normal" style="font-family:Arial,Helvetica,sans-serif;font-size:20pt;line-height:1.35;margin-top:0pt;margin-bottom:6pt;color:#000000;"><br></p>';
}

export function createDefaultTextBoxHtml(initialText = 'Escribe texto aquí'): string {
  return `<p data-style-tag="normal" style="font-family:Arial,Helvetica,sans-serif;font-size:20pt;line-height:1.3;margin-top:0pt;margin-bottom:2pt;color:#000000;">${initialText}</p>`;
}

export function stripHtmlToText(html: string): string {
  if (!html || !html.trim()) return '';
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]*>/g, ' ');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks = doc.body.querySelectorAll('p, div, h1, h2, h3, h4, blockquote, li');
  if (blocks.length === 0) {
    return (doc.body.textContent ?? '').replace(/\u00A0/g, ' ');
  }
  const lines: string[] = [];
  blocks.forEach((el) => {
    const txt = (el.textContent ?? '').replace(/\u00A0/g, ' ').trim();
    if (txt) lines.push(txt);
  });
  if (lines.length === 0) {
    return (doc.body.textContent ?? '').replace(/\u00A0/g, ' ');
  }
  return lines.join('\n');
}

export interface TextCountSummary {
  pageWords: number;
  pageCharsWithSpaces: number;
  pageCharsNoSpaces: number;
  projectWords: number;
  projectCharsWithSpaces: number;
  projectCharsNoSpaces: number;
}

function countWordsAndCharsFromPlain(text: string): {
  words: number;
  charsWithSpaces: number;
  charsNoSpaces: number;
} {
  const clean = text.replace(/\r/g, '').trim();
  if (!clean) {
    return { words: 0, charsWithSpaces: 0, charsNoSpaces: 0 };
  }
  const words = clean.split(/\s+/).filter(Boolean).length;
  const charsWithSpaces = clean.length;
  const charsNoSpaces = clean.replace(/\s+/g, '').length;
  return { words, charsWithSpaces, charsNoSpaces };
}

export function getPagePlainText(page: PageDocument): string {
  const parts: string[] = [];
  if (page.documentContent?.enabled && page.documentContent.html) {
    const t = stripHtmlToText(page.documentContent.html);
    if (t.trim()) parts.push(t);
  }
  for (const el of page.elements) {
    if (isTextElement(el) && el.visible !== false && el.html) {
      const t = stripHtmlToText(el.html);
      if (t.trim()) parts.push(t);
    }
  }
  return parts.join('\n');
}

export function countTextStats(
  project: PrintProject | null,
  activePage: PageDocument | null
): TextCountSummary {
  const pageStats = activePage
    ? countWordsAndCharsFromPlain(getPagePlainText(activePage))
    : { words: 0, charsWithSpaces: 0, charsNoSpaces: 0 };

  if (!project) {
    return {
      pageWords: 0,
      pageCharsWithSpaces: 0,
      pageCharsNoSpaces: 0,
      projectWords: 0,
      projectCharsWithSpaces: 0,
      projectCharsNoSpaces: 0,
    };
  }

  let projectWords = 0;
  let projectCharsWithSpaces = 0;
  let projectCharsNoSpaces = 0;
  for (const p of project.pages) {
    const s = countWordsAndCharsFromPlain(getPagePlainText(p));
    projectWords += s.words;
    projectCharsWithSpaces += s.charsWithSpaces;
    projectCharsNoSpaces += s.charsNoSpaces;
  }

  return {
    pageWords: pageStats.words,
    pageCharsWithSpaces: pageStats.charsWithSpaces,
    pageCharsNoSpaces: pageStats.charsNoSpaces,
    projectWords,
    projectCharsWithSpaces,
    projectCharsNoSpaces,
  };
}

function extractHeadingsFromHtml(
  html: string,
  pageId: string,
  pageIndex: number,
  source: 'document' | 'textbox',
  elementId?: string
): DocumentHeadingItem[] {
  if (!html || !html.trim() || typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const results: DocumentHeadingItem[] = [];
  const nodes = doc.body.querySelectorAll(
    'h1, h2, h3, [data-style-tag="title"], [data-style-tag="h1"], [data-style-tag="h2"], [data-style-tag="h3"]'
  );
  let idx = 0;
  nodes.forEach((node) => {
    const txt = (node.textContent ?? '').replace(/\u00A0/g, ' ').trim();
    if (!txt) return;
    const tag = node.tagName.toLowerCase();
    const styleTag = node.getAttribute('data-style-tag');
    let level: 1 | 2 | 3 = 1;
    if (tag === 'h2' || styleTag === 'h2') level = 2;
    else if (tag === 'h3' || styleTag === 'h3') level = 3;
    results.push({
      id: `${pageId}-${elementId ?? 'doc'}-${idx++}`,
      pageId,
      pageIndex,
      level,
      text: txt,
      source,
      elementId,
    });
  });
  return results;
}

export function extractDocumentHeadings(
  project: PrintProject | null
): DocumentHeadingItem[] {
  if (!project) return [];
  const items: DocumentHeadingItem[] = [];
  project.pages.forEach((page, pageIndex) => {
    if (page.documentContent?.enabled && page.documentContent.html) {
      items.push(
        ...extractHeadingsFromHtml(
          page.documentContent.html,
          page.id,
          pageIndex,
          'document'
        )
      );
    }
    for (const el of page.elements) {
      if (isTextElement(el) && el.visible !== false && el.html) {
        items.push(
          ...extractHeadingsFromHtml(
            el.html,
            page.id,
            pageIndex,
            'textbox',
            el.id
          )
        );
      }
    }
  });
  return items;
}

export function countMatchesInHtml(
  html: string,
  query: string,
  matchCase: boolean
): number {
  if (!query || !html) return 0;
  const plain = stripHtmlToText(html);
  const haystack = matchCase ? plain : plain.toLowerCase();
  const needle = matchCase ? query : query.toLowerCase();
  if (!needle) return 0;
  let count = 0;
  let idx = 0;
  while (true) {
    const found = haystack.indexOf(needle, idx);
    if (found === -1) break;
    count++;
    idx = found + needle.length;
  }
  return count;
}

export function replaceInRichHtml(
  html: string,
  query: string,
  replacement: string,
  matchCase: boolean,
  replaceAll: boolean
): { html: string; count: number } {
  if (!query || !html || typeof DOMParser === 'undefined') {
    return { html, count: 0 };
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let current: Node | null = walker.nextNode();
  while (current) {
    textNodes.push(current as Text);
    current = walker.nextNode();
  }

  let totalReplaced = 0;
  const needle = matchCase ? query : query.toLowerCase();

  for (const node of textNodes) {
    const value = node.nodeValue ?? '';
    if (!value) continue;

    let out = '';
    let cursor = 0;
    const sourceCompare = matchCase ? value : value.toLowerCase();

    while (cursor < value.length) {
      const idx = sourceCompare.indexOf(needle, cursor);
      if (idx === -1) {
        out += value.slice(cursor);
        break;
      }
      out += value.slice(cursor, idx) + replacement;
      cursor = idx + query.length;
      totalReplaced++;
      if (!replaceAll) {
        out += value.slice(cursor);
        break;
      }
    }

    if (out !== value) {
      node.nodeValue = out;
    }
    if (!replaceAll && totalReplaced > 0) {
      break;
    }
  }

  return {
    html: doc.body.innerHTML,
    count: totalReplaced,
  };
}
