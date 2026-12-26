export interface ExtractedTextStyle {
  plainText: string;
  fontFamily: string;
  fontSizePt: number;
  fontWeight: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  color: string;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  lineHeight: number;
  letterSpacingPx: number;
  paragraphSpacingPx: number;
  direction: 'ltr' | 'rtl';
}

export interface TextStylePatch {
  fontFamily?: string;
  fontSizePt?: number;
  fontWeight?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  lineHeight?: number;
  letterSpacingPx?: number;
  paragraphSpacingPx?: number;
  direction?: 'ltr' | 'rtl';
}

export const PRESENTATION_FONT_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'DM Sans', value: "'DM Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'Inter', value: "'Inter', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'Outfit', value: "'Outfit', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'Archivo', value: "'Archivo', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'Manrope', value: "'Manrope', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'Poppins', value: "'Poppins', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'Montserrat', value: "'Montserrat', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" },
  { label: 'Playfair Display', value: "'Playfair Display', Georgia, 'Times New Roman', serif" },
  { label: 'Fraunces', value: "'Fraunces', Georgia, 'Times New Roman', serif" },
  { label: 'Roboto Slab', value: "'Roboto Slab', Georgia, serif" },
  { label: 'Georgia', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'JetBrains Mono', value: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace" },
];

export function normalizeCssFontFamily(family: string): string {
  const cleaned = (family || '').replace(/"/g, "'").replace(/&quot;/gi, "'").trim();
  if (!cleaned) return PRESENTATION_FONT_OPTIONS[1].value;
  // Match canonical preset if the primary font face matches
  const primary = cleaned.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
  const presetMatch = PRESENTATION_FONT_OPTIONS.find(
    (opt) => opt.label.toLowerCase() === primary
  );
  if (presetMatch && cleaned.split(',').length <= 3) {
    return presetMatch.value;
  }
  return cleaned;
}

/**
 * Repairs legacy broken HTML generated when unescaped double-quoted font-family strings
 * (e.g. `style="margin:0;font-family:"Plus Jakarta Sans", Arial, sans-serif;color:#12151C;"`)
 * terminated the `style="..."` attribute prematurely and caused font-size/color to be dropped.
 */
export function repairMalformedStyleAttributes(rawHtml: string): string {
  if (!rawHtml || !rawHtml.includes('style=')) return rawHtml;
  return rawHtml.replace(/<([a-zA-Z][a-zA-Z0-9]*)\s+([^>]+)>/g, (full, tagName: string, attrs: string) => {
    const styleMatch = /\bstyle\s*=\s*"/i.exec(attrs);
    if (!styleMatch) return full;

    const valStart = styleMatch.index + styleMatch[0].length;
    // Locate the true closing double quote of style="..."
    let trueEnd = -1;
    for (let i = valStart; i < attrs.length; i++) {
      if (attrs[i] === '"') {
        const after = attrs.slice(i + 1);
        if (/^\s*(?:\/?$|[a-zA-Z_:][a-zA-Z0-9_.:-]*\s*=)/.test(after)) {
          trueEnd = i;
          break;
        }
      }
    }
    if (trueEnd === -1) return full;

    const rawStyleVal = attrs.slice(valStart, trueEnd);
    if (!rawStyleVal.includes('"')) return full;

    const repairedStyleVal = rawStyleVal.replace(/"/g, "'");
    const nextAttrs = attrs.slice(0, valStart) + repairedStyleVal + attrs.slice(trueEnd);
    return `<${tagName} ${nextAttrs}>`;
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Canonical sanitizer for slide & textbox rich HTML prior to rendering:
 * repairs broken style quotes and ensures non-empty block structure.
 */
export function sanitizePresentationHtml(rawHtml: string | undefined | null): string {
  const repaired = repairMalformedStyleAttributes((rawHtml ?? '').trim());
  if (!repaired) return '<p style="margin:0;">&nbsp;</p>';
  if (!/<(p|div|h[1-6]|ul|ol|li|blockquote|table|pre)\b/i.test(repaired)) {
    const hasInlineMarkup = /<[a-zA-Z][^>]*>/.test(repaired);
    const body = hasInlineMarkup ? repaired : escapeHtml(repaired).replace(/\n/g, '<br/>');
    return `<p style="margin:0;">${body}</p>`;
  }
  return repaired;
}

function parseInlineCss(styleStr: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of styleStr.split(';')) {
    const idx = part.indexOf(':');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const val = part.slice(idx + 1).trim();
    if (key && val) out[key] = val;
  }
  return out;
}

function serializeInlineCss(map: Record<string, string>): string {
  return Object.entries(map)
    .filter(([, v]) => v !== '' && v !== undefined)
    .map(([k, v]) => `${k}:${v.replace(/"/g, "'")}`)
    .join(';');
}

function stripTags(html: string): string {
  return html
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>\s*<(p|div|h[1-6]|li|blockquote)[^>]*>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"');
}

function extractCombinedInlineCss(html: string): Record<string, string> {
  const repaired = repairMalformedStyleAttributes(html || '');
  const styleMatches = Array.from(repaired.matchAll(/style="([^"]*)"/gi));
  const combined: Record<string, string> = {};
  // Merge outer tag styles first, then fill missing visual attributes from first child style
  for (let i = 0; i < styleMatches.length; i++) {
    const parsed = parseInlineCss(styleMatches[i][1]);
    for (const [k, v] of Object.entries(parsed)) {
      if (i === 0 || !(k in combined)) {
        combined[k] = v;
      }
    }
  }
  return combined;
}

export function extractTextStyle(html: string): ExtractedTextStyle {
  const repaired = repairMalformedStyleAttributes(html || '');
  const css = extractCombinedInlineCss(repaired);

  const fontSizeRaw = css['font-size'] || '';
  let fontSizePt = 15;
  if (fontSizeRaw.endsWith('pt')) {
    const n = parseFloat(fontSizeRaw);
    if (Number.isFinite(n)) fontSizePt = n;
  } else if (fontSizeRaw.endsWith('px')) {
    const n = parseFloat(fontSizeRaw);
    if (Number.isFinite(n)) fontSizePt = Math.round(n * 0.75 * 10) / 10;
  }

  const fwRaw = css['font-weight'] || (/<(b|strong)\b/i.test(repaired) ? '700' : '400');
  const fontWeight =
    fwRaw === 'bold'
      ? 700
      : fwRaw === 'normal'
        ? 400
        : Number.isFinite(parseInt(fwRaw, 10))
          ? parseInt(fwRaw, 10)
          : 400;

  const td = (css['text-decoration'] || css['text-decoration-line'] || '').toLowerCase();
  const alignRaw = (css['text-align'] || 'left').toLowerCase();
  const textAlign: ExtractedTextStyle['textAlign'] =
    alignRaw === 'center' || alignRaw === 'right' || alignRaw === 'justify' ? alignRaw : 'left';

  const lhRaw = parseFloat(css['line-height'] || '1.35');
  const lsRaw = parseFloat(css['letter-spacing'] || '0');
  const mbRaw = parseFloat(css['margin-bottom'] || css['margin']?.split(/\s+/)[2] || '0');

  return {
    plainText: stripTags(repaired),
    fontFamily: normalizeCssFontFamily(css['font-family'] || PRESENTATION_FONT_OPTIONS[1].value),
    fontSizePt,
    fontWeight,
    bold: fontWeight >= 600,
    italic: (css['font-style'] || '').toLowerCase() === 'italic' || /<(i|em)\b/i.test(repaired),
    underline: td.includes('underline') || /<u\b/i.test(repaired),
    strikethrough: td.includes('line-through') || /<(s|del|strike)\b/i.test(repaired),
    color: css['color'] || '#0F172A',
    textAlign,
    lineHeight: Number.isFinite(lhRaw) && lhRaw > 0.5 ? lhRaw : 1.35,
    letterSpacingPx: Number.isFinite(lsRaw) ? lsRaw : 0,
    paragraphSpacingPx: Number.isFinite(mbRaw) ? mbRaw : 0,
    direction: (css['direction'] || '').toLowerCase() === 'rtl' ? 'rtl' : 'ltr',
  };
}

export function applyTextStylePatch(html: string, patch: TextStylePatch): string {
  const repaired = repairMalformedStyleAttributes(html || '');
  const current = extractTextStyle(repaired);
  const css = extractCombinedInlineCss(repaired);

  if (patch.fontFamily !== undefined) css['font-family'] = normalizeCssFontFamily(patch.fontFamily);
  else if (css['font-family']) css['font-family'] = normalizeCssFontFamily(css['font-family']);

  if (patch.fontSizePt !== undefined) css['font-size'] = `${Math.max(6, Math.min(200, patch.fontSizePt))}pt`;
  if (patch.fontWeight !== undefined) css['font-weight'] = String(patch.fontWeight);
  if (patch.bold !== undefined) css['font-weight'] = patch.bold ? '700' : '400';
  if (patch.italic !== undefined) css['font-style'] = patch.italic ? 'italic' : 'normal';
  if (patch.color !== undefined) css['color'] = patch.color;
  if (patch.textAlign !== undefined) css['text-align'] = patch.textAlign;
  if (patch.lineHeight !== undefined) css['line-height'] = String(Math.max(0.8, Math.min(3.5, patch.lineHeight)));
  if (patch.letterSpacingPx !== undefined) css['letter-spacing'] = `${patch.letterSpacingPx}px`;
  if (patch.paragraphSpacingPx !== undefined) css['margin-bottom'] = `${Math.max(0, patch.paragraphSpacingPx)}px`;
  if (patch.direction !== undefined) css['direction'] = patch.direction;

  if (patch.underline !== undefined || patch.strikethrough !== undefined) {
    const u = patch.underline ?? current.underline;
    const s = patch.strikethrough ?? current.strikethrough;
    const parts: string[] = [];
    if (u) parts.push('underline');
    if (s) parts.push('line-through');
    css['text-decoration'] = parts.length > 0 ? parts.join(' ') : 'none';
  }

  if (!css['margin']) css['margin'] = '0';
  if (!css['color']) css['color'] = current.color || '#0F172A';
  if (!css['font-family']) css['font-family'] = current.fontFamily;
  const serialized = serializeInlineCss(css);

  const paragraphs = current.plainText.split('\n');
  const marginBottomRule =
    patch.paragraphSpacingPx !== undefined ? patch.paragraphSpacingPx : current.paragraphSpacingPx;
  return paragraphs
    .map((line, i) => {
      const pCss = { ...css };
      if (i === paragraphs.length - 1) {
        pCss['margin-bottom'] = '0';
      } else if (marginBottomRule > 0) {
        pCss['margin-bottom'] = `${marginBottomRule}px`;
      }
      const lineStyle = serializeInlineCss(pCss) || serialized;
      const safe = escapeHtml(line) || '&nbsp;';
      return `<p style="${lineStyle}">${safe}</p>`;
    })
    .join('');
}

export function replacePlainTextPreservingStyle(html: string, newPlainText: string): string {
  const repaired = repairMalformedStyleAttributes(html || '');
  const extracted = extractTextStyle(repaired);
  const css = extractCombinedInlineCss(repaired);
  if (!css['margin']) css['margin'] = '0';
  if (!css['font-family']) css['font-family'] = extracted.fontFamily;
  if (!css['font-size']) css['font-size'] = `${extracted.fontSizePt}pt`;
  if (!css['color']) css['color'] = extracted.color;
  css['font-family'] = normalizeCssFontFamily(css['font-family']);

  const mb = css['margin-bottom'];
  const lines = newPlainText.split('\n');
  return lines
    .map((line, i) => {
      const pCss = { ...css };
      if (i === lines.length - 1 && mb) pCss['margin-bottom'] = '0';
      return `<p style="${serializeInlineCss(pCss)}">${escapeHtml(line) || '&nbsp;'}</p>`;
    })
    .join('');
}

export function findAndReplaceInTextHtml(
  html: string,
  findStr: string,
  replaceStr: string,
  caseSensitive = false
): { html: string; count: number } {
  if (!findStr) return { html, count: 0 };
  const plain = extractTextStyle(html).plainText;
  const escaped = findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
  const matches = plain.match(regex);
  if (!matches || matches.length === 0) return { html, count: 0 };
  const nextPlain = plain.replace(regex, replaceStr);
  return {
    html: replacePlainTextPreservingStyle(html, nextPlain),
    count: matches.length,
  };
}
