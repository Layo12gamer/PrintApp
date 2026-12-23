import { getPaperDimensionsForPreset } from './paperFormats';
import type {
  MarginsMm,
  PageDocument,
  PageDrawingElement,
  PageElement,
  PrintCenterConfig,
  PrintMarginPreset,
  PrintProject,
} from '../types/print';

export function parsePageRangeInput(input: string, totalPages: number): number[] {
  const trimmed = input.trim();
  if (!trimmed || totalPages <= 0) return [];

  const result: number[] = [];
  const seen = new Set<number>();
  const tokens = trimmed.split(/[,;\s]+/).filter(Boolean);

  for (const token of tokens) {
    if (token.includes('-')) {
      const [startStr, endStr] = token.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (Number.isFinite(start) && Number.isFinite(end)) {
        const step = start <= end ? 1 : -1;
        for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
          if (p >= 1 && p <= totalPages && !seen.has(p - 1)) {
            seen.add(p - 1);
            result.push(p - 1);
          }
        }
      }
    } else {
      const num = parseInt(token, 10);
      if (Number.isFinite(num) && num >= 1 && num <= totalPages && !seen.has(num - 1)) {
        seen.add(num - 1);
        result.push(num - 1);
      }
    }
  }

  return result;
}

export function getMarginsForPrintPreset(
  preset: PrintMarginPreset,
  original: MarginsMm
): MarginsMm {
  switch (preset) {
    case 'normal':
      return { top: 20, right: 20, bottom: 20, left: 20 };
    case 'narrow':
      return { top: 10, right: 10, bottom: 10, left: 10 };
    case 'wide':
      return { top: 30, right: 30, bottom: 30, left: 30 };
    case 'original':
    default:
      return original;
  }
}

export function resolvePrintPages(
  project: PrintProject,
  activePageId: string,
  config: PrintCenterConfig,
  customSelectedIds?: string[]
): PageDocument[] {
  if (project.pages.length === 0) return [];

  if (config.scope === 'current') {
    const active = project.pages.find((p) => p.id === activePageId) ?? project.pages[0];
    return active ? [active] : [];
  }

  if (config.scope === 'range') {
    const indices = parsePageRangeInput(config.pageRange, project.pages.length);
    if (indices.length > 0) {
      return indices.map((idx) => project.pages[idx]).filter(Boolean);
    }
    return project.pages;
  }

  if (config.scope === 'selection') {
    if (customSelectedIds && customSelectedIds.length > 0) {
      const idSet = new Set(customSelectedIds);
      const matched = project.pages.filter((p) => idSet.has(p.id));
      if (matched.length > 0) return matched;
    }
    const flagged = project.pages.filter((p) => p.selectedForPrint);
    return flagged.length > 0 ? flagged : project.pages;
  }

  return project.pages;
}

function scaleElementForSheet(
  el: PageElement,
  scale: number,
  offsetXMm: number,
  offsetYMm: number
): PageElement {
  const baseScaled = {
    ...el,
    centerXMm: el.centerXMm * scale + offsetXMm,
    centerYMm: el.centerYMm * scale + offsetYMm,
    widthMm: el.widthMm * scale,
    heightMm: el.heightMm * scale,
  };

  if (el.kind === 'drawing') {
    const drawEl = el as PageDrawingElement;
    return {
      ...baseScaled,
      kind: 'drawing',
      points: drawEl.points.map((pt) => ({
        xMm: pt.xMm * scale,
        yMm: pt.yMm * scale,
      })),
      vectorNodes: drawEl.vectorNodes?.map((n) => ({
        xMm: n.xMm * scale,
        yMm: n.yMm * scale,
        inXMm: n.inXMm !== undefined ? n.inXMm * scale : undefined,
        inYMm: n.inYMm !== undefined ? n.inYMm * scale : undefined,
        outXMm: n.outXMm !== undefined ? n.outXMm * scale : undefined,
        outYMm: n.outYMm !== undefined ? n.outYMm * scale : undefined,
      })),
      strokeWidthMm: Math.max(0.2, drawEl.strokeWidthMm * scale),
    } as PageDrawingElement;
  }

  return baseScaled as PageElement;
}

/**
 * Produces a temporary PageDocument formatted for the selected Print Center sheet
 * size, orientation, and margin preset WITHOUT mutating the editor document.
 */
export function buildPrintAdaptedPage(
  source: PageDocument,
  config: PrintCenterConfig
): PageDocument {
  const marginsMm = getMarginsForPrintPreset(config.marginPreset, source.marginsMm);

  if (config.paperFormat === 'Original') {
    if (source.orientation === config.orientation) {
      return {
        ...source,
        marginsMm,
      };
    }
    const swappedW = source.heightMm;
    const swappedH = source.widthMm;
    const scale = Math.min(
      swappedW / Math.max(1, source.widthMm),
      swappedH / Math.max(1, source.heightMm)
    );
    const offsetXMm = (swappedW - source.widthMm * scale) / 2;
    const offsetYMm = (swappedH - source.heightMm * scale) / 2;
    return {
      ...source,
      orientation: config.orientation,
      widthMm: swappedW,
      heightMm: swappedH,
      marginsMm,
      elements: source.elements.map((el) =>
        scaleElementForSheet(el, scale, offsetXMm, offsetYMm)
      ),
    };
  }

  const targetDims = getPaperDimensionsForPreset(
    config.paperFormat,
    config.orientation
  );

  const sameDimensions =
    Math.abs(source.widthMm - targetDims.widthMm) < 0.2 &&
    Math.abs(source.heightMm - targetDims.heightMm) < 0.2;

  if (sameDimensions) {
    return {
      ...source,
      paperPreset: config.paperFormat,
      orientation: config.orientation,
      marginsMm,
    };
  }

  const scale = Math.min(
    targetDims.widthMm / Math.max(1, source.widthMm),
    targetDims.heightMm / Math.max(1, source.heightMm)
  );
  const offsetXMm = (targetDims.widthMm - source.widthMm * scale) / 2;
  const offsetYMm = (targetDims.heightMm - source.heightMm * scale) / 2;

  return {
    ...source,
    paperPreset: config.paperFormat,
    orientation: config.orientation,
    widthMm: targetDims.widthMm,
    heightMm: targetDims.heightMm,
    marginsMm,
    elements: source.elements.map((el) =>
      scaleElementForSheet(el, scale, offsetXMm, offsetYMm)
    ),
  };
}
