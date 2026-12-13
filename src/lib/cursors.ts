import type { DrawingTool } from '../types/print';

function svgCursor(svgInner: string, hotX: number, hotY: number, fallback: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">${svgInner}</svg>`;
  const encoded = encodeURIComponent(svg);
  return `url("data:image/svg+xml,${encoded}") ${hotX} ${hotY}, ${fallback}`;
}

export const CURSOR_URI = {
  // Curved double-arrow rotation cursor
  rotate: svgCursor(
    `<path d="M12 4a8 8 0 0 1 6.9 4M19 4v4h-4" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20a8 8 0 0 1-6.9-4M5 20v-4h4" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 4a8 8 0 0 1 6.9 4M19 4v4h-4" fill="none" stroke="#1E293B" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20a8 8 0 0 1-6.9-4M5 20v-4h4" fill="none" stroke="#1E293B" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    12,
    12,
    'grab'
  ),

  // Precision vector pen nib with tip at (3, 3)
  pen: svgCursor(
    `<path d="M3 3l5.5 14.5 2.7-4.3 4.3-2.7L3 3z" fill="#ffffff" stroke="#6D28D9" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8.5" cy="8.5" r="1.3" fill="#6D28D9"/><path d="M11.2 13.2L16 18" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round"/>`,
    3,
    3,
    'crosshair'
  ),

  // Paint bucket cursor with pour tip at (4, 19)
  bucket: svgCursor(
    `<path d="M15.2 4.5l4.3 4.3-8.6 8.6a2 2 0 0 1-2.8 0l-3.6-3.6a2 2 0 0 1 0-2.8l8.6-8.6c.8-.8 1.5-.7 2.1.1z" fill="#ffffff" stroke="#1E293B" stroke-width="1.6" stroke-linejoin="round"/><path d="M4.5 16.5c-1.4 1.3-2 2.4-2 3.3a1.8 1.8 0 0 0 3.6 0c0-.9-.6-2-1.6-3.3z" fill="#6D28D9" stroke="#ffffff" stroke-width="1"/><path d="M8.5 7l7 7" stroke="#6D28D9" stroke-width="1.6"/>`,
    4,
    20,
    'crosshair'
  ),

  // Eyedropper cursor with tip at (3, 21)
  eyedropper: svgCursor(
    `<path d="M4 20l1.5-4.3 8.8-8.8 2.8 2.8-8.8 8.8L4 20z" fill="#ffffff" stroke="#1E293B" stroke-width="1.6" stroke-linejoin="round"/><path d="M13.5 6.1l1.8-1.8a1.9 1.9 0 0 1 2.7 0l1.7 1.7a1.9 1.9 0 0 1 0 2.7L17.9 10.5" fill="#6D28D9" stroke="#1E293B" stroke-width="1.5" stroke-linejoin="round"/>`,
    3,
    20,
    'crosshair'
  ),

  // Precision pencil with tip at (3, 21)
  pencil: svgCursor(
    `<path d="M4 20l4.2-1.1L19.4 7.7a1.8 1.8 0 0 0 0-2.6l-.5-.5a1.8 1.8 0 0 0-2.6 0L5.1 15.8 4 20z" fill="#ffffff" stroke="#1E293B" stroke-width="1.7" stroke-linejoin="round"/><path d="M14.5 6.4l3.1 3.1" stroke="#6D28D9" stroke-width="1.7"/>`,
    3,
    20,
    'crosshair'
  ),

  // Brush cursor with tip at (4, 20)
  brush: svgCursor(
    `<path d="M18.5 3.5a2.1 2.1 0 0 1 2 2c0 .6-.2 1.1-.6 1.5l-8.4 8.4-2.9-2.9L17 4.1c.4-.4.9-.6 1.5-.6z" fill="#6D28D9" stroke="#ffffff" stroke-width="1.3"/><path d="M8.6 12.5c-2.2.3-3.6 1.7-3.9 3.7-.2 1.3-.9 2-1.7 2.4 1.6.7 3.8.5 5.2-.7 1.1-.9 1.6-2.3 1.4-3.7l-1-1.7z" fill="#ffffff" stroke="#1E293B" stroke-width="1.5" stroke-linejoin="round"/>`,
    3,
    19,
    'crosshair'
  ),

  // Eraser cursor
  eraser: svgCursor(
    `<path d="M4 16.5L13.5 7a2 2 0 0 1 2.8 0l3.7 3.7a2 2 0 0 1 0 2.8L12.5 21H7.5L4 17.5a.7.7 0 0 1 0-1z" fill="#ffffff" stroke="#1E293B" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.5 11l5.5 5.5" stroke="#EF4444" stroke-width="1.5"/>`,
    7,
    19,
    'crosshair'
  ),

  // Crop cursor
  crop: svgCursor(
    `<path d="M7 2v14h14M2 7h14v14" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 2v14h14M2 7h14v14" fill="none" stroke="#6D28D9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
    7,
    7,
    'crosshair'
  ),

  // Text-box placement cursor
  textBox: svgCursor(
    `<rect x="4" y="4" width="16" height="16" rx="2" fill="#ffffff" fill-opacity="0.88" stroke="#6D28D9" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M8.5 8.5h7M12 8.5v7.5" stroke="#1E293B" stroke-width="1.7" stroke-linecap="round"/>`,
    12,
    12,
    'crosshair'
  ),

  // Precision crosshair for measurement tool
  measure: svgCursor(
    `<circle cx="12" cy="12" r="6" fill="none" stroke="#ffffff" stroke-width="2.8"/><circle cx="12" cy="12" r="6" fill="none" stroke="#6D28D9" stroke-width="1.4"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="#1E293B" stroke-width="1.4" stroke-linecap="round"/>`,
    12,
    12,
    'crosshair'
  ),
};

export function getCanvasToolCursor(
  tool: DrawingTool,
  options: {
    spacePressed?: boolean;
    isPanning?: boolean;
    altPressed?: boolean;
  }
): string {
  if (options.isPanning) return 'grabbing';
  if (options.spacePressed || tool === 'pan') return 'grab';
  if (tool === 'zoom') return options.altPressed ? 'zoom-out' : 'zoom-in';
  if (tool === 'measure') return CURSOR_URI.measure;
  if (tool === 'text') return CURSOR_URI.textBox;
  if (tool === 'pen') return CURSOR_URI.pen;
  if (tool === 'bucket') return CURSOR_URI.bucket;
  if (tool === 'eyedropper') return CURSOR_URI.eyedropper;
  if (tool === 'pencil') return CURSOR_URI.pencil;
  if (tool === 'brush') return CURSOR_URI.brush;
  if (tool === 'eraser') return CURSOR_URI.eraser;
  return 'default';
}

/**
 * Calcula el cursor direccional correcto para las asas de redimensionamiento
 * teniendo en cuenta el ángulo de rotación actual del objeto en el lienzo.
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
      return 'ns-resize';
    case 1:
      return 'nesw-resize';
    case 2:
      return 'ew-resize';
    case 3:
    default:
      return 'nwse-resize';
  }
}
