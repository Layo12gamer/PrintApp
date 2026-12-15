import type { PageDocument, PrintProject } from '../types/print';
import { isTextElement } from '../types/print';
import type { HelperFontSummaryItem } from './helperTypes';
import { stripHtmlToText } from './textStyles';

function normalizeFontFamily(raw: string): string {
  const first = raw.split(',')[0]?.replace(/['"]/g, '').trim();
  return first || 'Arial';
}

function parseFontSizePt(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s.endsWith('pt')) {
    const val = parseFloat(s);
    return Number.isFinite(val) ? Math.round(val * 10) / 10 : null;
  }
  if (s.endsWith('px')) {
    const val = parseFloat(s);
    return Number.isFinite(val) ? Math.round(((val * 72) / 96) * 10) / 10 : null;
  }
  const num = parseFloat(s);
  return Number.isFinite(num) ? Math.round(num * 10) / 10 : null;
}

function normalizeColor(raw: string): string | null {
  const c = raw.trim();
  if (!c || c === 'transparent' || c === 'inherit') return null;
  if (c.startsWith('#')) return c.toUpperCase();
  const m = c.match(/\d+/g);
  if (m && m.length >= 3) {
    const r = Number(m[0]).toString(16).padStart(2, '0');
    const g = Number(m[1]).toString(16).padStart(2, '0');
    const b = Number(m[2]).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`.toUpperCase();
  }
  return c;
}

/**
 * Extracts typography metadata strictly from document text and text boxes.
 * Explicitly excludes image elements (`isImageElement`) and embedded <img> tags.
 */
export function extractDocumentFontsExcludingImages(
  project: PrintProject | null,
  activePage: PageDocument | null
): {
  fontsSummary: HelperFontSummaryItem[];
  textSamples: string[];
  totalTextBlocks: number;
} {
  const pages = project ? project.pages : activePage ? [activePage] : [];
  const map = new Map<
    string,
    {
      fontFamily: string;
      sizes: Set<number>;
      colors: Set<string>;
      occurrences: number;
      sources: Set<string>;
    }
  >();
  const textSamples: string[] = [];
  let totalTextBlocks = 0;

  const inspectHtml = (html: string, sourceLabel: string) => {
    if (!html || !html.trim() || typeof DOMParser === 'undefined') return;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    // Remove images explicitly before analyzing typography
    doc.querySelectorAll('img, svg, canvas').forEach((n) => n.remove());

    const plain = stripHtmlToText(doc.body.innerHTML).trim();
    if (plain && textSamples.length < 10) {
      textSamples.push(plain.slice(0, 220));
    }

    const elements = doc.body.querySelectorAll('p, h1, h2, h3, h4, span, li, td, th, blockquote, font');
    elements.forEach((node) => {
      const text = (node.textContent ?? '').trim();
      if (!text) return;
      totalTextBlocks += 1;
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();

      const rawFamily =
        el.style.fontFamily ||
        el.getAttribute('face') ||
        'Arial, Helvetica, sans-serif';
      const family = normalizeFontFamily(rawFamily);

      let sizePt = parseFontSizePt(el.style.fontSize || '');
      if (sizePt === null) {
        if (tag === 'h1') sizePt = 24;
        else if (tag === 'h2') sizePt = 18;
        else if (tag === 'h3') sizePt = 14;
        else sizePt = 20;
      }

      const color =
        normalizeColor(el.style.color || el.getAttribute('color') || '') || '#000000';

      const key = family.toLowerCase();
      let bucket = map.get(key);
      if (!bucket) {
        bucket = {
          fontFamily: family,
          sizes: new Set<number>(),
          colors: new Set<string>(),
          occurrences: 0,
          sources: new Set<string>(),
        };
        map.set(key, bucket);
      }
      bucket.occurrences += 1;
      bucket.sizes.add(sizePt);
      bucket.colors.add(color);
      bucket.sources.add(sourceLabel);
    });
  };

  pages.forEach((p, idx) => {
    if (p.documentContent?.enabled && p.documentContent.html) {
      inspectHtml(p.documentContent.html, `Documento Pág. ${idx + 1}`);
    }
    for (const el of p.elements) {
      // Strictly skip images, drawings, shapes, icons — inspect text boxes only
      if (isTextElement(el) && el.visible !== false && el.html) {
        inspectHtml(el.html, `Cuadro «${el.name}» (Pág. ${idx + 1})`);
      }
    }
  });

  const fontsSummary: HelperFontSummaryItem[] = Array.from(map.values())
    .map((entry) => ({
      fontFamily: entry.fontFamily,
      sizesPt: Array.from(entry.sizes).sort((a, b) => a - b),
      colors: Array.from(entry.colors),
      occurrences: entry.occurrences,
      sources: Array.from(entry.sources),
    }))
    .sort((a, b) => b.occurrences - a.occurrences);

  return {
    fontsSummary,
    textSamples,
    totalTextBlocks,
  };
}
