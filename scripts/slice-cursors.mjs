import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC_IMAGE = path.resolve('public/assets/aistudio/image_a4f7d0e9.png');
const OUT_BASE = path.resolve('public/cursors');
const MANIFEST_OUT = path.resolve('src/lib/cursorManifest.ts');

const SIZES = [24, 28, 32];

// Verified transparent gutter boundaries for the 6x8 sprite sheet (1536x1024)
const ROW_BOUNDS = [
  [35, 208],
  [209, 380],
  [381, 516],
  [517, 686],
  [687, 846],
  [847, 1005],
];

const COL_BOUNDS = [
  [30, 216],
  [217, 404],
  [405, 592],
  [593, 781],
  [782, 966],
  [967, 1145],
  [1146, 1341],
  [1342, 1515],
];

// Each entry maps a CursorKey -> source cell (row, col), optional rotation, normalized hotspot inside trimmed bbox, and CSS fallback
const CURSOR_SPECS = [
  // Row 0
  { key: 'default', file: 'default', row: 0, col: 0, hotX: 0.07, hotY: 0.02, fallback: 'default' },
  { key: 'text', file: 'text', row: 0, col: 1, hotX: 0.5, hotY: 0.5, fallback: 'text' },
  { key: 'crosshair', file: 'crosshair', row: 0, col: 2, hotX: 0.5, hotY: 0.5, fallback: 'crosshair' },
  { key: 'measure', file: 'crosshair', row: 0, col: 2, hotX: 0.5, hotY: 0.5, fallback: 'crosshair' },
  { key: 'move', file: 'move', row: 0, col: 3, hotX: 0.5, hotY: 0.5, fallback: 'move' },
  { key: 'working', file: 'working', row: 0, col: 4, hotX: 0.06, hotY: 0.02, fallback: 'progress' },
  { key: 'help', file: 'help', row: 0, col: 5, hotX: 0.06, hotY: 0.02, fallback: 'help' },
  { key: 'not-allowed', file: 'not-allowed', row: 0, col: 6, hotX: 0.06, hotY: 0.02, fallback: 'not-allowed' },
  { key: 'wait', file: 'wait', row: 0, col: 7, hotX: 0.06, hotY: 0.02, fallback: 'wait' },

  // Row 1
  { key: 'marquee-rect', file: 'marquee-rect', row: 1, col: 0, hotX: 0.5, hotY: 0.5, fallback: 'crosshair' },
  { key: 'marquee-ellipse', file: 'marquee-ellipse', row: 1, col: 1, hotX: 0.5, hotY: 0.5, fallback: 'crosshair' },
  { key: 'lasso', file: 'lasso', row: 1, col: 2, hotX: 0.25, hotY: 0.5, fallback: 'crosshair' },
  { key: 'transform', file: 'transform', row: 1, col: 3, hotX: 0.5, hotY: 0.5, fallback: 'move' },
  { key: 'nesw-resize', file: 'nesw-resize', row: 1, col: 5, hotX: 0.5, hotY: 0.5, fallback: 'nesw-resize' },
  { key: 'ew-resize', file: 'ew-resize', row: 1, col: 6, hotX: 0.5, hotY: 0.5, fallback: 'ew-resize' },
  { key: 'ns-resize', file: 'ns-resize', row: 1, col: 7, hotX: 0.5, hotY: 0.5, fallback: 'ns-resize' },
  { key: 'nwse-resize', file: 'nwse-resize', row: 1, col: 5, rotateDeg: 90, hotX: 0.5, hotY: 0.5, fallback: 'nwse-resize' },

  // Row 3 (Tools)
  { key: 'pen', file: 'pen', row: 3, col: 0, hotX: 0.03, hotY: 0.96, fallback: 'crosshair' },
  { key: 'brush', file: 'brush', row: 3, col: 1, hotX: 0.03, hotY: 0.93, fallback: 'crosshair' },
  { key: 'pencil', file: 'pencil', row: 3, col: 2, hotX: 0.03, hotY: 0.96, fallback: 'crosshair' },
  { key: 'marker', file: 'marker', row: 3, col: 3, hotX: 0.03, hotY: 0.92, fallback: 'crosshair' },
  { key: 'eyedropper', file: 'eyedropper', row: 3, col: 4, hotX: 0.03, hotY: 0.95, fallback: 'crosshair' },
  { key: 'bucket', file: 'bucket', row: 3, col: 5, hotX: 0.23, hotY: 0.93, fallback: 'crosshair' },
  { key: 'eraser', file: 'eraser', row: 3, col: 6, hotX: 0.14, hotY: 0.80, fallback: 'crosshair' },
  { key: 'colorpicker', file: 'colorpicker', row: 3, col: 7, hotX: 0.30, hotY: 0.65, fallback: 'crosshair' },

  // Row 4 (Hands & Interactive Pointers)
  { key: 'pointer', file: 'pointer', row: 4, col: 0, hotX: 0.29, hotY: 0.04, fallback: 'pointer' },
  { key: 'grab', file: 'grab', row: 4, col: 2, hotX: 0.5, hotY: 0.5, fallback: 'grab' },
  { key: 'grabbing', file: 'grabbing', row: 4, col: 3, hotX: 0.5, hotY: 0.5, fallback: 'grabbing' },
  { key: 'pointer-add', file: 'pointer-add', row: 4, col: 4, hotX: 0.29, hotY: 0.05, fallback: 'copy' },
  { key: 'pointer-link', file: 'pointer-link', row: 4, col: 7, hotX: 0.20, hotY: 0.05, fallback: 'pointer' },

  // Row 5 (Actions & Modifiers)
  { key: 'textBox', file: 'textbox', row: 5, col: 0, hotX: 0.72, hotY: 0.5, fallback: 'text' },
  { key: 'crop', file: 'crop', row: 5, col: 1, hotX: 0.5, hotY: 0.5, fallback: 'crosshair' },
  { key: 'zoom-in', file: 'zoom-in', row: 5, col: 2, hotX: 0.38, hotY: 0.38, fallback: 'zoom-in' },
  { key: 'zoom-out', file: 'zoom-out', row: 5, col: 3, hotX: 0.38, hotY: 0.38, fallback: 'zoom-out' },
  { key: 'rotate', file: 'rotate', row: 5, col: 4, hotX: 0.5, hotY: 0.5, fallback: 'grab' },
  { key: 'rotate-left', file: 'rotate-left', row: 5, col: 5, hotX: 0.5, hotY: 0.5, fallback: 'grab' },
  { key: 'pointer-box', file: 'pointer-box', row: 5, col: 6, hotX: 0.09, hotY: 0.03, fallback: 'copy' },
  { key: 'hand-plus', file: 'hand-plus', row: 5, col: 7, hotX: 0.5, hotY: 0.45, fallback: 'grab' },
];

// Read raw RGBA pixels once to compute tight bounding boxes accurately
const W = 1536;
const raw = execSync(`convert "${SRC_IMAGE}" -depth 8 rgba:-`, {
  maxBuffer: 25 * 1024 * 1024,
});

function getCellTightBox(row, col) {
  const [y0, y1] = ROW_BOUNDS[row];
  const [x0, x1] = COL_BOUNDS[col];
  let minX = x1;
  let maxX = x0;
  let minY = y1;
  let maxY = y0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const a = raw[(y * W + x) * 4 + 3];
      if (a > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return {
    x: minX,
    y: minY,
    w: maxX - minX + 1,
    h: maxY - minY + 1,
  };
}

for (const sz of SIZES) {
  fs.mkdirSync(path.join(OUT_BASE, String(sz)), { recursive: true });
}

const manifest = {};
const generatedFiles = new Set();

for (const spec of CURSOR_SPECS) {
  const box = getCellTightBox(spec.row, spec.col);
  // After optional 90deg rotation, effective tight dimensions swap
  const effW = spec.rotateDeg === 90 || spec.rotateDeg === 270 ? box.h : box.w;
  const effH = spec.rotateDeg === 90 || spec.rotateDeg === 270 ? box.w : box.h;

  manifest[spec.key] = {
    file: spec.file,
    fallback: spec.fallback,
    sizes: {},
  };

  for (const sz of SIZES) {
    const innerMax = sz - 2; // 1px transparent safety pad so outline never clips
    const scale = Math.min(innerMax / effW, innerMax / effH);
    const scaledW = effW * scale;
    const scaledH = effH * scale;
    const offsetX = (sz - scaledW) / 2;
    const offsetY = (sz - scaledH) / 2;

    const hx = Math.max(0, Math.min(sz - 1, Math.round(offsetX + spec.hotX * scaledW)));
    const hy = Math.max(0, Math.min(sz - 1, Math.round(offsetY + spec.hotY * scaledH)));

    manifest[spec.key].sizes[sz] = { hx, hy };

    const outPath = path.join(OUT_BASE, String(sz), `${spec.file}.png`);
    const fileKey = `${sz}/${spec.file}`;
    if (!generatedFiles.has(fileKey)) {
      generatedFiles.add(fileKey);
      const rotateFlag = spec.rotateDeg ? `-rotate ${spec.rotateDeg}` : '';
      const cmd = [
        `convert "${SRC_IMAGE}"`,
        `-crop ${box.w}x${box.h}+${box.x}+${box.y} +repage`,
        rotateFlag,
        `-filter Lanczos -resize ${innerMax}x${innerMax}`,
        `-background none -gravity center -extent ${sz}x${sz}`,
        `PNG32:"${outPath}"`,
      ]
        .filter(Boolean)
        .join(' ');
      execSync(cmd);
    }
  }
}

const tsContent = `// Auto-generated from public/assets/aistudio/image_a4f7d0e9.png via scripts/slice-cursors.mjs
export interface SlicedCursorEntry {
  file: string;
  fallback: string;
  sizes: Record<24 | 28 | 32, { hx: number; hy: number }>;
}

export const SLICED_CURSOR_MANIFEST: Record<string, SlicedCursorEntry> = ${JSON.stringify(
  manifest,
  null,
  2
)};
`;

fs.writeFileSync(MANIFEST_OUT, tsContent, 'utf8');
console.log(
  `Generated ${generatedFiles.size} PNG cursor sprites across sizes [${SIZES.join(', ')}] and wrote ${MANIFEST_OUT}`
);
