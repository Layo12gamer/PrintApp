/**
 * Progressively reveals HTML text character-by-character while keeping
 * every HTML tag, inline style, and entity intact.
 */
export function countVisibleHtmlChars(html: string): number {
  if (!html) return 0;
  let count = 0;
  let i = 0;
  while (i < html.length) {
    const ch = html[i];
    if (ch === '<') {
      const closeIdx = html.indexOf('>', i);
      if (closeIdx === -1) break;
      i = closeIdx + 1;
      continue;
    }
    if (ch === '&') {
      const semi = html.indexOf(';', i);
      if (semi !== -1 && semi - i <= 10) {
        count += 1;
        i = semi + 1;
        continue;
      }
    }
    count += 1;
    i += 1;
  }
  return count;
}

export function sliceHtmlByVisibleChars(html: string, maxVisibleChars: number): string {
  if (!html || maxVisibleChars <= 0) return '';
  let visible = 0;
  let i = 0;
  let out = '';
  const openTags: string[] = [];
  const voidTags = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);

  while (i < html.length && visible < maxVisibleChars) {
    const ch = html[i];
    if (ch === '<') {
      const closeIdx = html.indexOf('>', i);
      if (closeIdx === -1) break;
      const tagToken = html.slice(i, closeIdx + 1);
      out += tagToken;

      const inner = tagToken.slice(1, -1).trim();
      if (inner.startsWith('/')) {
        const tagName = inner.slice(1).trim().toLowerCase();
        const lastIdx = openTags.lastIndexOf(tagName);
        if (lastIdx !== -1) {
          openTags.splice(lastIdx, 1);
        }
      } else if (!inner.endsWith('/') && !inner.startsWith('!')) {
        const tagName = inner.split(/\s+/)[0]?.toLowerCase() ?? '';
        if (tagName && !voidTags.has(tagName)) {
          openTags.push(tagName);
        }
      }

      i = closeIdx + 1;
      continue;
    }

    if (ch === '&') {
      const semi = html.indexOf(';', i);
      if (semi !== -1 && semi - i <= 10) {
        out += html.slice(i, semi + 1);
        visible += 1;
        i = semi + 1;
        continue;
      }
    }

    out += ch;
    visible += 1;
    i += 1;
  }

  for (let t = openTags.length - 1; t >= 0; t--) {
    out += `</${openTags[t]}>`;
  }

  return out;
}

export interface HumanTypingFrame {
  html: string;
  /** Suggested delay in ms before next frame */
  delayMs: number;
  /** Optional subtle action hint */
  isTypo?: boolean;
}

/**
 * Generates a realistic typing sequence from pre-calculated target HTML.
 * Adds 1–2 subtle harmless typos that immediately backspace and self-correct
 * so edits feel alive while remaining fast and crisp.
 */
export function buildHumanTypingCursor(
  html: string,
  prevChars: number,
  targetChars: number
): { nextChars: number; extraText?: string; isBackspace?: boolean } {
  const remaining = targetChars - prevChars;
  if (remaining <= 0) return { nextChars: targetChars };
  const step = Math.min(remaining, Math.max(2, Math.ceil(targetChars / 42)));
  return { nextChars: prevChars + step };
}

export function injectTypoAtHtmlEnd(htmlSlice: string, typoChar: string): string {
  const lastClose = htmlSlice.lastIndexOf('</');
  if (lastClose > 0 && lastClose >= htmlSlice.length - 20) {
    return `${htmlSlice.slice(0, lastClose)}${typoChar}${htmlSlice.slice(lastClose)}`;
  }
  return `${htmlSlice}${typoChar}`;
}

