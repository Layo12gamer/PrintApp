import type { CursorConfig, DrawingTool } from '../types/print';
import { SLICED_CURSOR_MANIFEST } from './cursorManifest';
import { SCENE_PX_PER_MM } from './paperFormats';

export type CursorKey =
  | 'default'
  | 'pointer'
  | 'pointer-add'
  | 'pointer-link'
  | 'pointer-box'
  | 'text'
  | 'crosshair'
  | 'move'
  | 'grab'
  | 'grabbing'
  | 'hand-plus'
  | 'rotate'
  | 'rotate-left'
  | 'pen'
  | 'brush'
  | 'pencil'
  | 'marker'
  | 'eyedropper'
  | 'bucket'
  | 'eraser'
  | 'colorpicker'
  | 'crop'
  | 'zoom-in'
  | 'zoom-out'
  | 'not-allowed'
  | 'wait'
  | 'working'
  | 'help'
  | 'ew-resize'
  | 'ns-resize'
  | 'nwse-resize'
  | 'nesw-resize'
  | 'measure'
  | 'textBox'
  | 'marquee-rect'
  | 'marquee-ellipse'
  | 'lasso'
  | 'transform';

export const DEFAULT_CURSOR_CONFIG: CursorConfig = {
  size: 'normal',
  style: 'print-app',
  contrast: 'standard',
  showInteractionIndicators: true,
};

function resolveCursorPx(config: CursorConfig): number {
  if (config.sizePx && config.sizePx >= 20 && config.sizePx <= 48) {
    return config.sizePx;
  }
  if (config.size === 'compact') return 24;
  if (config.size === 'large') return 36;
  return 32;
}

function resolvePalette(config: CursorConfig) {
  const high = config.contrast === 'high';
  if (config.style === 'classic') {
    return {
      fg: '#0F172A',
      bg: '#FFFFFF',
      accent: high ? '#000000' : '#334155',
      accentSoft: '#E2E8F0',
      halo: high ? '#FACC15' : '#FFFFFF',
      strokeWidth: high ? 2.1 : 1.7,
    };
  }
  if (config.style === 'minimal') {
    return {
      fg: high ? '#09090B' : '#1E293B',
      bg: '#FFFFFF',
      accent: '#6D28D9',
      accentSoft: '#EDE9FE',
      halo: '#FFFFFF',
      strokeWidth: high ? 1.85 : 1.4,
    };
  }
  // 'print-app' default identity
  return {
    fg: '#1E1B4B',
    bg: '#FFFFFF',
    accent: high ? '#5B21B6' : '#6D28D9',
    accentSoft: '#EDE9FE',
    halo: high ? '#FEF08A' : '#FFFFFF',
    strokeWidth: high ? 2.05 : 1.65,
  };
}

function encodeSvgCursor(
  svgInner: string,
  sizePx: number,
  hotXFrac: number,
  hotYFrac: number,
  fallback: string,
  viewSize = 24
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${viewSize} ${viewSize}">${svgInner}</svg>`;
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  const hx = Math.max(0, Math.min(sizePx - 1, Math.round(hotXFrac * sizePx)));
  const hy = Math.max(0, Math.min(sizePx - 1, Math.round(hotYFrac * sizePx)));
  return `url("data:image/svg+xml;utf8,${encoded}") ${hx} ${hy}, ${fallback}`;
}

export function buildCursorCssValue(
  key: CursorKey,
  config: CursorConfig = DEFAULT_CURSOR_CONFIG
): string {
  const pxNum = resolveCursorPx(config);
  const px = pxNum;
  const sliced = SLICED_CURSOR_MANIFEST[key];
  if (sliced && config.style !== 'minimal') {
    const matchedPx = [32, 28, 24].reduce((prev, curr) =>
      Math.abs(curr - pxNum) < Math.abs(prev - pxNum) ? curr : prev
    ) as 24 | 28 | 32;
    const hs = sliced.sizes[matchedPx] ?? sliced.sizes[32] ?? sliced.sizes[28];
    const base =
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env
        ?.BASE_URL ?? '/';
    const prefix = base.endsWith('/') ? base : `${base}/`;
    return `url("${prefix}cursors/${matchedPx}/${sliced.file}.png") ${hs.hx} ${hs.hy}, ${sliced.fallback}`;
  }

  const p = resolvePalette(config);
  const sw = p.strokeWidth;
  const ind = config.showInteractionIndicators;

  switch (key) {
    case 'default':
      return encodeSvgCursor(
        `<path d="M4.5 3L4.5 19.2L9.1 15.1L12.1 21.2L14.5 20L11.5 13.9L17.4 13.7Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`,
        px,
        4.5 / 24,
        3 / 24,
        'default'
      );

    case 'pointer':
      return encodeSvgCursor(
        `<path d="M9.5 3.5V12.2L7.2 10.6C6.4 10.1 5.3 10.4 4.9 11.2C4.6 11.9 4.8 12.7 5.4 13.2L10.6 19.6C11.2 20.3 12.1 20.7 13 20.7H17.2C18.9 20.7 20.2 19.3 20.2 17.6V11.3C20.2 10.3 19.4 9.5 18.4 9.5C17.9 9.5 17.5 9.7 17.1 10C16.9 9.2 16.2 8.7 15.3 8.7C14.8 8.7 14.3 8.9 14 9.2C13.8 8.5 13.1 8 12.3 8H12V3.5C12 2.7 11.4 2 10.75 2C10.1 2 9.5 2.7 9.5 3.5Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`,
        px,
        10.5 / 24,
        2.5 / 24,
        'pointer'
      );

    case 'pointer-add':
      return encodeSvgCursor(
        `<path d="M4.5 3V17.5L8.3 14.1L11.2 14L4.5 3Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          (ind
            ? `<circle cx="17.5" cy="17.5" r="4.8" fill="${p.accent}" stroke="${p.bg}" stroke-width="1.3"/><path d="M17.5 15.1V19.9M15.1 17.5H19.9" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>`
            : ''),
        px,
        4.5 / 24,
        3 / 24,
        'copy'
      );

    case 'pointer-link':
      return encodeSvgCursor(
        `<path d="M9 3.5V12L6.8 10.7C6 10.3 5 10.7 4.8 11.6C4.7 12.1 4.9 12.7 5.3 13.1L10.3 19.2C10.8 19.8 11.5 20.2 12.3 20.2H15.8C17.2 20.2 18.4 19 18.4 17.6V11.5C18.4 10.6 17.7 9.9 16.8 9.9H11.5V3.5C11.5 2.8 10.9 2.2 10.25 2.2C9.6 2.2 9 2.8 9 3.5Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          (ind
            ? `<circle cx="18.2" cy="6.2" r="3.4" fill="${p.accent}" stroke="${p.bg}" stroke-width="1.1"/>`
            : ''),
        px,
        10.2 / 24,
        2.5 / 24,
        'pointer'
      );

    case 'pointer-box':
      return encodeSvgCursor(
        `<path d="M4.5 3L4.5 17.5L8.2 14.3L12.6 14.1Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<rect x="13" y="13" width="7.5" height="7.5" rx="1.4" fill="${p.accentSoft}" stroke="${p.accent}" stroke-width="1.5"/>`,
        px,
        4.5 / 24,
        3 / 24,
        'copy'
      );

    case 'text':
    case 'textBox':
      return encodeSvgCursor(
        `<path d="M8.5 4.5H15.5M8.5 19.5H15.5M12 4.5V19.5" stroke="${p.halo}" stroke-width="${sw + 2}" stroke-linecap="round"/>` +
          `<path d="M8.5 4.5H15.5M8.5 19.5H15.5M12 4.5V19.5" stroke="${p.fg}" stroke-width="${sw}" stroke-linecap="round"/>`,
        px,
        0.5,
        0.5,
        'text'
      );

    case 'crosshair':
    case 'measure':
    case 'marquee-rect':
    case 'marquee-ellipse':
    case 'lasso':
      return encodeSvgCursor(
        `<path d="M12 3.5V9M12 15V20.5M3.5 12H9M15 12H20.5" stroke="${p.halo}" stroke-width="${sw + 1.8}" stroke-linecap="round"/>` +
          `<path d="M12 3.5V9M12 15V20.5M3.5 12H9M15 12H20.5" stroke="${p.fg}" stroke-width="${sw}" stroke-linecap="round"/>` +
          `<circle cx="12" cy="12" r="1.4" fill="${p.accent}"/>`,
        px,
        0.5,
        0.5,
        'crosshair'
      );

    case 'move':
    case 'transform':
      return encodeSvgCursor(
        `<path d="M12 3L9.3 5.8H11V11H5.8V9.3L3 12L5.8 14.7V13H11V18.2H9.3L12 21L14.7 18.2H13V13H18.2V14.7L21 12L18.2 9.3V11H13V5.8H14.7Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${Math.max(1.25, sw - 0.25)}" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'move'
      );

    case 'grab':
    case 'hand-plus':
      return encodeSvgCursor(
        `<path d="M7.5 11V5.8C7.5 5 8.1 4.4 8.9 4.4C9.7 4.4 10.3 5 10.3 5.8V10.5M10.3 9.5V4.4C10.3 3.6 10.9 3 11.7 3C12.5 3 13.1 3.6 13.1 4.4V10.5M13.1 10.5V5.4C13.1 4.6 13.7 4 14.5 4C15.3 4 15.9 4.6 15.9 5.4V11.2M15.9 11.2V7.6C15.9 6.9 16.5 6.3 17.2 6.3C17.9 6.3 18.5 6.9 18.5 7.6V14.2C18.5 17.8 15.8 20.5 12.2 20.5C9.3 20.5 7.4 18.6 5.9 16.2L4.6 14C4.2 13.3 4.4 12.4 5.1 12C5.7 11.7 6.5 11.9 6.9 12.5L7.5 13.4Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`,
        px,
        0.5,
        0.5,
        'grab'
      );

    case 'grabbing':
      return encodeSvgCursor(
        `<path d="M6.8 11.2C6.8 10.1 7.6 9.3 8.6 9.3C9.2 9.3 9.7 9.6 10 10.1C10.2 9.1 11 8.5 12 8.5C12.7 8.5 13.4 8.9 13.7 9.5C14 8.9 14.6 8.6 15.3 8.6C16.2 8.6 17 9.3 17 10.3V11.1C17.8 11.1 18.4 11.8 18.4 12.7V14.8C18.4 18 15.9 20.4 12.6 20.4C9.8 20.4 7.7 18.8 6.4 16.4L5.6 14.9C5.1 14 5.4 13 6.2 12.5L6.8 12.2Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'grabbing'
      );

    case 'rotate':
    case 'rotate-left':
      return encodeSvgCursor(
        `<path d="M18.5 10.2A6.8 6.8 0 1 0 17.2 16.5" fill="none" stroke="${p.halo}" stroke-width="${sw + 2}" stroke-linecap="round"/>` +
          `<path d="M18.5 10.2A6.8 6.8 0 1 0 17.2 16.5" fill="none" stroke="${p.fg}" stroke-width="${sw}" stroke-linecap="round"/>` +
          `<path d="M19.2 6.2V10.6H14.8" fill="none" stroke="${p.accent}" stroke-width="${sw + 0.2}" stroke-linecap="round" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'grab'
      );

    case 'pen':
      return encodeSvgCursor(
        `<path d="M3.5 20.5L5.2 14.3L16.4 3.1C17.3 2.2 18.7 2.2 19.6 3.1L20.9 4.4C21.8 5.3 21.8 6.7 20.9 7.6L9.7 18.8Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<path d="M14.2 5.3L18.7 9.8" stroke="${p.accent}" stroke-width="${sw}" stroke-linecap="round"/>` +
          `<circle cx="3.5" cy="20.5" r="1.4" fill="${p.accent}"/>`,
        px,
        3.5 / 24,
        20.5 / 24,
        'crosshair'
      );

    case 'pencil':
      return encodeSvgCursor(
        `<path d="M3.5 20.5L5.2 14.8L16.6 3.4C17.4 2.6 18.6 2.6 19.4 3.4L20.6 4.6C21.4 5.4 21.4 6.6 20.6 7.4L9.2 18.8Z" fill="#FDE68A" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<path d="M15.2 4.8L19.2 8.8" stroke="#F43F5E" stroke-width="${sw}" stroke-linecap="round"/>` +
          `<path d="M3.5 20.5L5.2 14.8L9.2 18.8Z" fill="${p.fg}"/>`,
        px,
        3.5 / 24,
        20.5 / 24,
        'crosshair'
      );

    case 'brush':
    case 'marker':
      return encodeSvgCursor(
        `<path d="M18.6 3.4C19.6 4.4 19.6 6 18.6 7L10.3 15.3L7.7 12.7L16 4.4C17 3.4 17.6 2.4 18.6 3.4Z" fill="${p.accent}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<path d="M7.7 12.7C5.4 13.3 4.3 15.1 4.1 17.3C3.9 18.6 3 19.4 2.5 20.2C4.9 20.6 7.8 19.9 9.3 17.8C9.9 16.9 10.2 16 10.3 15.3Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>`,
        px,
        3 / 24,
        20 / 24,
        'crosshair'
      );

    case 'eyedropper':
    case 'colorpicker':
      return encodeSvgCursor(
        `<path d="M3.2 20.8L4.9 16.2L12.7 8.4L15.6 11.3L7.8 19.1Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<path d="M12 7.5L16.5 12" stroke="${p.fg}" stroke-width="${sw + 0.3}" stroke-linecap="round"/>` +
          `<path d="M14.1 6.9L16.9 4.1C17.8 3.2 19.2 3.2 20.1 4.1C21 5 21 6.4 20.1 7.3L17.3 10.1Z" fill="${p.accent}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<circle cx="3.2" cy="20.8" r="1.4" fill="${p.accent}"/>`,
        px,
        3.2 / 24,
        20.8 / 24,
        'crosshair'
      );

    case 'bucket':
      return encodeSvgCursor(
        `<path d="M4.5 12.5L11.5 5.5L18.5 12.5L11.5 19.5Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<path d="M11.5 5.5V2.8M18.5 12.5C20.2 14.2 20.5 16.6 19 18C17.6 19.2 16 18.4 16 16.7C16 15.3 17.3 13.7 18.5 12.5Z" fill="${p.accent}" stroke="${p.fg}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`,
        px,
        18.5 / 24,
        18 / 24,
        'crosshair'
      );

    case 'eraser':
      return encodeSvgCursor(
        `<circle cx="12" cy="12" r="8.2" fill="rgba(255,255,255,0.45)" stroke="${p.halo}" stroke-width="${sw + 1.4}"/>` +
          `<circle cx="12" cy="12" r="8.2" fill="none" stroke="${p.fg}" stroke-width="${sw - 0.15}"/>` +
          `<circle cx="12" cy="12" r="1.3" fill="${p.accent}"/>`,
        px,
        0.5,
        0.5,
        'crosshair'
      );

    case 'crop':
      return encodeSvgCursor(
        `<path d="M6.5 3V17.5H21M3 6.5H17.5V21" fill="none" stroke="${p.halo}" stroke-width="${sw + 1.8}" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M6.5 3V17.5H21M3 6.5H17.5V21" fill="none" stroke="${p.fg}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'crosshair'
      );

    case 'zoom-in':
      return encodeSvgCursor(
        `<circle cx="10.5" cy="10.5" r="6.5" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}"/>` +
          `<path d="M15.4 15.4L20.5 20.5M10.5 7.6V13.4M7.6 10.5H13.4" stroke="${p.accent}" stroke-width="${sw}" stroke-linecap="round"/>`,
        px,
        10.5 / 24,
        10.5 / 24,
        'zoom-in'
      );

    case 'zoom-out':
      return encodeSvgCursor(
        `<circle cx="10.5" cy="10.5" r="6.5" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}"/>` +
          `<path d="M15.4 15.4L20.5 20.5M7.6 10.5H13.4" stroke="${p.accent}" stroke-width="${sw}" stroke-linecap="round"/>`,
        px,
        10.5 / 24,
        10.5 / 24,
        'zoom-out'
      );

    case 'not-allowed':
      return encodeSvgCursor(
        `<circle cx="12" cy="12" r="8.2" fill="${p.bg}" stroke="#DC2626" stroke-width="${sw + 0.3}"/>` +
          `<path d="M6.6 17.4L17.4 6.6" stroke="#DC2626" stroke-width="${sw + 0.2}" stroke-linecap="round"/>`,
        px,
        0.5,
        0.5,
        'not-allowed'
      );

    case 'wait':
    case 'working':
      return encodeSvgCursor(
        `<circle cx="12" cy="12" r="8" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}"/>` +
          `<path d="M12 7.5V12L15 14" fill="none" stroke="${p.accent}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        key === 'wait' ? 'wait' : 'progress'
      );

    case 'help':
      return encodeSvgCursor(
        `<circle cx="12" cy="12" r="8.4" fill="${p.bg}" stroke="${p.fg}" stroke-width="${sw}"/>` +
          `<path d="M9.6 9.3C9.8 8 10.9 7.2 12.1 7.2C13.4 7.2 14.4 8 14.4 9.2C14.4 10.4 13.4 10.9 12.4 11.6C12 11.9 11.9 12.3 11.9 13" fill="none" stroke="${p.accent}" stroke-width="${sw}" stroke-linecap="round"/>` +
          `<circle cx="12" cy="16.2" r="1.1" fill="${p.accent}"/>`,
        px,
        0.5,
        0.5,
        'help'
      );

    case 'ew-resize':
      return encodeSvgCursor(
        `<path d="M3 12L7.2 8.2V10.8H16.8V8.2L21 12L16.8 15.8V13.2H7.2V15.8Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${Math.max(1.25, sw - 0.25)}" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'ew-resize'
      );

    case 'ns-resize':
      return encodeSvgCursor(
        `<path d="M12 3L8.2 7.2H10.8V16.8H8.2L12 21L15.8 16.8H13.2V7.2H15.8Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${Math.max(1.25, sw - 0.25)}" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'ns-resize'
      );

    case 'nwse-resize':
      return encodeSvgCursor(
        `<path d="M4.5 4.5L10.4 5L8.6 6.8L17.2 15.4L19 13.6L19.5 19.5L13.6 19L15.4 17.2L6.8 8.6L5 10.4Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${Math.max(1.25, sw - 0.3)}" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'nwse-resize'
      );

    case 'nesw-resize':
      return encodeSvgCursor(
        `<path d="M19.5 4.5L19 10.4L17.2 8.6L8.6 17.2L10.4 19L4.5 19.5L5 13.6L6.8 15.4L15.4 6.8L13.6 5Z" fill="${p.bg}" stroke="${p.fg}" stroke-width="${Math.max(1.25, sw - 0.3)}" stroke-linejoin="round"/>`,
        px,
        0.5,
        0.5,
        'nesw-resize'
      );
  }
}

function createInitialCursorMap(config: CursorConfig): Record<CursorKey, string> {
  const keys: CursorKey[] = [
    'default',
    'pointer',
    'pointer-add',
    'pointer-link',
    'pointer-box',
    'text',
    'crosshair',
    'move',
    'grab',
    'grabbing',
    'hand-plus',
    'rotate',
    'rotate-left',
    'pen',
    'brush',
    'pencil',
    'marker',
    'eyedropper',
    'bucket',
    'eraser',
    'colorpicker',
    'crop',
    'zoom-in',
    'zoom-out',
    'not-allowed',
    'wait',
    'working',
    'help',
    'ew-resize',
    'ns-resize',
    'nwse-resize',
    'nesw-resize',
    'measure',
    'textBox',
    'marquee-rect',
    'marquee-ellipse',
    'lasso',
    'transform',
  ];
  const map = {} as Record<CursorKey, string>;
  for (const k of keys) {
    map[k] = buildCursorCssValue(k, config);
  }
  return map;
}

export const CURSOR_URI: Record<CursorKey, string> =
  createInitialCursorMap(DEFAULT_CURSOR_CONFIG);

let currentCursorConfig: CursorConfig = { ...DEFAULT_CURSOR_CONFIG };

export function getActiveCursorConfig(): CursorConfig {
  return currentCursorConfig;
}

export function applyCursorConfigToDocument(config?: CursorConfig): void {
  const next = { ...DEFAULT_CURSOR_CONFIG, ...(config || {}) };
  currentCursorConfig = next;
  const updated = createInitialCursorMap(next);
  (Object.keys(updated) as CursorKey[]).forEach((k) => {
    CURSOR_URI[k] = updated[k];
  });

  if (typeof document === 'undefined') return;
  const styleId = 'layco-dynamic-cursors';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = `
    html, body, #root { cursor: ${CURSOR_URI.default}; }
    button, [role="button"], input[type="button"], input[type="submit"], select, label[for] { cursor: ${CURSOR_URI.pointer}; }
    a, a[href], .layco-richtext-content a { cursor: ${CURSOR_URI['pointer-link']}; }
    input[type="text"], input[type="number"], input[type="search"], input[type="url"], input[type="email"], textarea, [contenteditable="true"] { cursor: ${CURSOR_URI.text}; }
    button:disabled, input:disabled, select:disabled { cursor: ${CURSOR_URI['not-allowed']}; }
    .cursor-default { cursor: ${CURSOR_URI.default} !important; }
    .cursor-pointer { cursor: ${CURSOR_URI.pointer} !important; }
    .cursor-text { cursor: ${CURSOR_URI.text} !important; }
    .cursor-move { cursor: ${CURSOR_URI.move} !important; }
    .cursor-grab { cursor: ${CURSOR_URI.grab} !important; }
    .cursor-grabbing { cursor: ${CURSOR_URI.grabbing} !important; }
    .cursor-crosshair { cursor: ${CURSOR_URI.crosshair} !important; }
    .cursor-copy { cursor: ${CURSOR_URI['pointer-add']} !important; }
    .cursor-help { cursor: ${CURSOR_URI.help} !important; }
    .cursor-wait { cursor: ${CURSOR_URI.wait} !important; }
    .cursor-progress { cursor: ${CURSOR_URI.working} !important; }
    .cursor-not-allowed { cursor: ${CURSOR_URI['not-allowed']} !important; }
    .cursor-zoom-in { cursor: ${CURSOR_URI['zoom-in']} !important; }
    .cursor-zoom-out { cursor: ${CURSOR_URI['zoom-out']} !important; }
    .cursor-ns-resize { cursor: ${CURSOR_URI['ns-resize']} !important; }
    .cursor-ew-resize { cursor: ${CURSOR_URI['ew-resize']} !important; }
    .cursor-nwse-resize { cursor: ${CURSOR_URI['nwse-resize']} !important; }
    .cursor-nesw-resize { cursor: ${CURSOR_URI['nesw-resize']} !important; }
  `;
}

/**
 * Generates an accurate circular SVG eraser cursor whose diameter matches
 * the active eraser width (mm) scaled by scene pixels per mm & viewport zoom.
 */
export function getZoomedEraserCursor(
  eraserSizeMm: number,
  zoom: number,
  config: CursorConfig = currentCursorConfig
): string {
  const screenDiameterPx = Math.max(
    12,
    Math.min(96, Math.round(eraserSizeMm * SCENE_PX_PER_MM * Math.max(0.25, zoom)))
  );
  const p = resolvePalette(config);
  const canvasPx = Math.min(104, screenDiameterPx + 6);
  const r = Math.max(4, screenDiameterPx / 2);
  const center = canvasPx / 2;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasPx}" height="${canvasPx}" viewBox="0 0 ${canvasPx} ${canvasPx}"><circle cx="${center}" cy="${center}" r="${r.toFixed(1)}" fill="rgba(255,255,255,0.28)" stroke="${p.halo}" stroke-width="2.4"/><circle cx="${center}" cy="${center}" r="${r.toFixed(1)}" fill="none" stroke="${p.fg}" stroke-width="1.35" stroke-dasharray="3 2"/><circle cx="${center}" cy="${center}" r="1.4" fill="${p.accent}"/></svg>`;
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  const hot = Math.round(center);
  return `url("data:image/svg+xml;utf8,${encoded}") ${hot} ${hot}, crosshair`;
}

export function getShapeDrawCursor(
  config: CursorConfig = currentCursorConfig
): string {
  return buildCursorCssValue('crosshair', config);
}

export function getCanvasToolCursor(
  tool: DrawingTool,
  options: {
    spacePressed?: boolean;
    isPanning?: boolean;
    altPressed?: boolean;
    eraserSizeMm?: number;
    zoom?: number;
    hasPendingShape?: boolean;
  }
): string {
  if (options.isPanning) return CURSOR_URI.grabbing;
  if (options.spacePressed || tool === 'pan') return CURSOR_URI.grab;
  if (options.hasPendingShape) return getShapeDrawCursor();
  if (tool === 'zoom') {
    return options.altPressed ? CURSOR_URI['zoom-out'] : CURSOR_URI['zoom-in'];
  }
  if (tool === 'measure') return CURSOR_URI.measure;
  if (tool === 'text') return CURSOR_URI.textBox;
  if (tool === 'pen') return CURSOR_URI.pen;
  if (tool === 'connector') return CURSOR_URI.crosshair;
  if (tool === 'selection-brush') return CURSOR_URI.lasso;
  if (tool === 'bucket') return CURSOR_URI.bucket;
  if (tool === 'eyedropper') return CURSOR_URI.eyedropper;
  if (tool === 'pencil') return CURSOR_URI.pencil;
  if (tool === 'brush') return CURSOR_URI.brush;
  if (tool === 'eraser') {
    if (options.eraserSizeMm && options.zoom) {
      return getZoomedEraserCursor(options.eraserSizeMm, options.zoom);
    }
    return CURSOR_URI.eraser;
  }
  return CURSOR_URI.default;
}

/**
 * Calculates the directional resize cursor taking into account
 * the current rotation angle of the object on the canvas.
 */
export function getFabricResizeCursor(
  corner: 'mt' | 'mb' | 'ml' | 'mr' | 'tl' | 'tr' | 'bl' | 'br',
  angleDeg: number
): string {
  const baseAngles: Record<typeof corner, number> = {
    mt: 0,
    tr: 45,
    mr: 90,
    br: 135,
    mb: 180,
    bl: 225,
    ml: 270,
    tl: 315,
  };
  const total = (((baseAngles[corner] + angleDeg) % 360) + 360) % 360;
  const sector = Math.round(total / 45) % 4;
  switch (sector) {
    case 0:
      return CURSOR_URI['ns-resize'];
    case 1:
      return CURSOR_URI['nesw-resize'];
    case 2:
      return CURSOR_URI['ew-resize'];
    case 3:
    default:
      return CURSOR_URI['nwse-resize'];
  }
}
