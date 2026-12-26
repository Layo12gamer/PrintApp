import type {
  ScreenplayBlock,
  ScreenplayDocument,
  ScreenplayElementType,
  ScreenplayFormatSettings,
} from '../types/print';

export interface PaperDimensionsInch {
  widthInch: number;
  heightInch: number;
  widthMm: number;
  heightMm: number;
}

export function getScreenplayPaperDimensions(
  paperSize: ScreenplayFormatSettings['paperSize']
): PaperDimensionsInch {
  if (paperSize === 'A4') {
    return {
      widthInch: 8.27,
      heightInch: 11.69,
      widthMm: 210,
      heightMm: 297,
    };
  }
  return {
    widthInch: 8.5,
    heightInch: 11.0,
    widthMm: 215.9,
    heightMm: 279.4,
  };
}

export interface PaginatedLineSlice {
  id: string;
  blockId: string;
  type: ScreenplayElementType;
  lines: string[];
  rawText: string;
  sceneNumber?: string;
  spaceBeforeLines: number;
  leftInch: number;
  rightInch: number;
  align: 'left' | 'center' | 'right';
  uppercase: boolean;
  bold: boolean;
  italic: boolean;
  isContinuationHeader?: boolean;
  isMoreMarker?: boolean;
  isContinuedSplit?: boolean;
}

export interface PaginatedScreenplayPage {
  pageNumber: number; // 1-based script page
  slices: PaginatedLineSlice[];
  usedLines: number;
  maxLines: number;
}

export interface PaginatedScreenplayResult {
  pages: PaginatedScreenplayPage[];
  blockToPage: Record<string, number>;
  sceneLengthEighths: Record<string, number>;
  totalPages: number;
  linesPerPage: number;
}

/** Courier 12pt = ~10 chars per inch */
export function getCharsPerLineForElement(
  type: ScreenplayElementType,
  format: ScreenplayFormatSettings
): number {
  const paper = getScreenplayPaperDimensions(format.paperSize);
  const rule = format.elements[type];
  const widthInch = Math.max(1.8, paper.widthInch - rule.leftInch - rule.rightInch);
  const scaleFactor = 12 / Math.max(9, format.fontSizePt || 12);
  return Math.max(16, Math.floor(widthInch * 10 * scaleFactor));
}

export function wrapTextToLines(text: string, maxChars: number): string[] {
  const normalized = text.replace(/\r\n/g, '\n');
  const paragraphs = normalized.split('\n');
  const result: string[] = [];

  for (const para of paragraphs) {
    const trimmedRight = para.replace(/\s+$/g, '');
    if (!trimmedRight) {
      result.push('');
      continue;
    }
    const words = trimmedRight.split(/(\s+)/);
    let current = '';
    for (const token of words) {
      if (!token) continue;
      if (current.length + token.length <= maxChars) {
        current += token;
      } else if (/^\s+$/.test(token)) {
        // drop whitespace on break
      } else {
        if (current.trim().length > 0) {
          result.push(current.trimEnd());
          current = '';
        }
        // Hard split oversized single words
        let rem = token;
        while (rem.length > maxChars) {
          result.push(rem.slice(0, maxChars));
          rem = rem.slice(maxChars);
        }
        current = rem;
      }
    }
    if (current.length > 0 || result.length === 0) {
      result.push(current.trimEnd());
    }
  }

  return result.length > 0 ? result : [''];
}

export function paginateScreenplay(
  doc: ScreenplayDocument,
  options?: { includeNotes?: boolean }
): PaginatedScreenplayResult {
  const format = doc.format;
  const paper = getScreenplayPaperDimensions(format.paperSize);
  const usableHeightPt =
    Math.max(4, paper.heightInch - format.marginsInch.top - format.marginsInch.bottom) * 72;
  const lineHeightPt = Math.max(10, format.lineHeightPt || 12);
  const linesPerPage = Math.max(30, Math.floor(usableHeightPt / lineHeightPt));
  const includeNotes = options?.includeNotes ?? true;

  const visibleBlocks = doc.blocks.filter((b) => includeNotes || b.type !== 'note');

  const pages: PaginatedScreenplayPage[] = [];
  const blockToPage: Record<string, number> = {};

  let currentSlices: PaginatedLineSlice[] = [];
  let usedLines = 0;

  const pushPage = () => {
    pages.push({
      pageNumber: pages.length + 1,
      slices: currentSlices,
      usedLines,
      maxLines: linesPerPage,
    });
    currentSlices = [];
    usedLines = 0;
  };

  let lastCharacterName = '';
  let sceneSeq = 1;

  const buildDisplayText = (block: ScreenplayBlock): string => {
    const rule = format.elements[block.type];
    let txt = block.text;
    if (format.autoUppercase && rule.uppercase) {
      txt = txt.toUpperCase();
    }
    return txt;
  };

  for (let idx = 0; idx < visibleBlocks.length; idx++) {
    const block = visibleBlocks[idx];
    const rule = format.elements[block.type];
    const displayText = buildDisplayText(block);
    const maxChars = getCharsPerLineForElement(block.type, format);
    const lines = wrapTextToLines(displayText, maxChars);
    const spaceBefore = currentSlices.length === 0 ? 0 : rule.spaceBeforeLines;
    const neededLines = spaceBefore + lines.length;

    let sceneNum: string | undefined;
    if (block.type === 'scene') {
      sceneNum = block.sceneNumber || String(sceneSeq);
      sceneSeq += 1;
    }

    if (block.type === 'character') {
      lastCharacterName = displayText.replace(/\s*\(CONT'D\)\s*$/i, '').trim();
    } else if (block.type === 'scene' || block.type === 'act' || block.type === 'transition') {
      lastCharacterName = '';
    }

    // Rule 1: Keep Scene Heading / Act / Character attached to next block if near bottom of page
    const nextBlock = visibleBlocks[idx + 1];
    const nextMinLines = nextBlock
      ? Math.min(2, wrapTextToLines(nextBlock.text, getCharsPerLineForElement(nextBlock.type, format)).length) +
        (format.elements[nextBlock.type]?.spaceBeforeLines ?? 0)
      : 0;

    if (
      (block.type === 'scene' || block.type === 'act' || block.type === 'character') &&
      currentSlices.length > 0 &&
      usedLines + neededLines + nextMinLines > linesPerPage
    ) {
      pushPage();
    }

    const effectiveSpaceBefore = currentSlices.length === 0 ? 0 : rule.spaceBeforeLines;

    // Rule 2: Dialogue splitting with (MÁS) & CHARACTER (CONT'D)
    if (
      block.type === 'dialogue' &&
      format.enableDialogueContinuation &&
      currentSlices.length > 0 &&
      usedLines + effectiveSpaceBefore + lines.length > linesPerPage
    ) {
      const availableForDialogue = linesPerPage - usedLines - effectiveSpaceBefore - 1; // reserve 1 line for (MÁS)
      if (availableForDialogue >= 2 && lines.length >= 4) {
        const firstPart = lines.slice(0, availableForDialogue);
        const remainingLines = lines.slice(availableForDialogue);

        if (!blockToPage[block.id]) {
          blockToPage[block.id] = pages.length + 1;
        }

        currentSlices.push({
          id: `${block.id}-part1`,
          blockId: block.id,
          type: 'dialogue',
          lines: firstPart,
          rawText: displayText,
          spaceBeforeLines: effectiveSpaceBefore,
          leftInch: rule.leftInch,
          rightInch: rule.rightInch,
          align: rule.align,
          uppercase: rule.uppercase,
          bold: rule.bold,
          italic: rule.italic,
        });

        // Add (MÁS) cue
        const charRule = format.elements.character;
        currentSlices.push({
          id: `${block.id}-more`,
          blockId: block.id,
          type: 'parenthetical',
          lines: [format.moreLabel || '(MÁS)'],
          rawText: format.moreLabel || '(MÁS)',
          spaceBeforeLines: 0,
          leftInch: charRule.leftInch,
          rightInch: charRule.rightInch,
          align: 'left',
          uppercase: true,
          bold: false,
          italic: false,
          isMoreMarker: true,
        });

        usedLines = linesPerPage;
        pushPage();

        // Repeat Character (CONT'D) on top of next page
        if (lastCharacterName) {
          const contHeader = `${lastCharacterName} ${format.continuationLabel || "(CONT'D)"}`.trim();
          currentSlices.push({
            id: `${block.id}-contd-char`,
            blockId: block.id,
            type: 'character',
            lines: [contHeader],
            rawText: contHeader,
            spaceBeforeLines: 0,
            leftInch: charRule.leftInch,
            rightInch: charRule.rightInch,
            align: 'left',
            uppercase: true,
            bold: false,
            italic: false,
            isContinuationHeader: true,
          });
          usedLines += 1;
        }

        currentSlices.push({
          id: `${block.id}-part2`,
          blockId: block.id,
          type: 'dialogue',
          lines: remainingLines,
          rawText: displayText,
          spaceBeforeLines: 0,
          leftInch: rule.leftInch,
          rightInch: rule.rightInch,
          align: rule.align,
          uppercase: rule.uppercase,
          bold: rule.bold,
          italic: rule.italic,
          isContinuedSplit: true,
        });
        usedLines += remainingLines.length;
        continue;
      } else {
        // Move entire small dialogue + its preceding character if possible
        pushPage();
      }
    }

    // Standard page overflow
    if (currentSlices.length > 0 && usedLines + effectiveSpaceBefore + lines.length > linesPerPage) {
      pushPage();
    }

    const finalSpaceBefore = currentSlices.length === 0 ? 0 : rule.spaceBeforeLines;
    if (!blockToPage[block.id]) {
      blockToPage[block.id] = pages.length + 1;
    }

    currentSlices.push({
      id: `${block.id}-slice`,
      blockId: block.id,
      type: block.type,
      lines,
      rawText: displayText,
      sceneNumber: sceneNum,
      spaceBeforeLines: finalSpaceBefore,
      leftInch: rule.leftInch,
      rightInch: rule.rightInch,
      align: rule.align,
      uppercase: rule.uppercase,
      bold: rule.bold,
      italic: rule.italic,
    });
    usedLines += finalSpaceBefore + lines.length;
  }

  if (currentSlices.length > 0 || pages.length === 0) {
    pushPage();
  }

  // Compute approximate 1/8th-page length per scene
  const sceneLengthEighths: Record<string, number> = {};
  let currentSceneId: string | null = null;
  let currentSceneLines = 0;

  for (const page of pages) {
    for (const slice of page.slices) {
      if (slice.isContinuationHeader || slice.isMoreMarker) continue;
      if (slice.type === 'scene') {
        if (currentSceneId) {
          sceneLengthEighths[currentSceneId] = Math.max(
            1,
            Math.round((currentSceneLines / linesPerPage) * 8)
          );
        }
        currentSceneId = slice.blockId;
        currentSceneLines = slice.spaceBeforeLines + slice.lines.length;
      } else if (currentSceneId) {
        currentSceneLines += slice.spaceBeforeLines + slice.lines.length;
      }
    }
  }
  if (currentSceneId) {
    sceneLengthEighths[currentSceneId] = Math.max(
      1,
      Math.round((currentSceneLines / linesPerPage) * 8)
    );
  }

  return {
    pages,
    blockToPage,
    sceneLengthEighths,
    totalPages: pages.length,
    linesPerPage,
  };
}

export function formatEighthsLabel(eighths: number): string {
  const whole = Math.floor(eighths / 8);
  const rem = eighths % 8;
  if (whole === 0) return `${Math.max(1, rem)}/8 pág`;
  if (rem === 0) return `${whole} pág`;
  return `${whole} ${rem}/8 pág`;
}
