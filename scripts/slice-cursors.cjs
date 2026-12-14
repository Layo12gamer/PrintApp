const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const inputPath = 'public/assets/aistudio/image_a4f7d0e9.png';
const outputDir = 'public/assets/cursors';

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const data = fs.readFileSync(inputPath);
const srcPng = PNG.sync.read(data);

// 1. Detect row bands via horizontal projection
function detectRowBands(png, alphaThresh = 20, minRowGap = 10) {
  const rowCounts = new Array(png.height).fill(0);
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      if (png.data[(png.width * y + x) * 4 + 3] > alphaThresh) rowCounts[y]++;
    }
  }
  const raw = [];
  let inBand = false;
  let start = 0;
  for (let y = 0; y < png.height; y++) {
    if (rowCounts[y] > 3 && !inBand) {
      inBand = true;
      start = y;
    } else if (rowCounts[y] <= 3 && inBand) {
      inBand = false;
      raw.push([start, y - 1]);
    }
  }
  if (inBand) raw.push([start, png.height - 1]);

  const merged = [];
  for (const band of raw) {
    if (merged.length > 0 && band[0] - merged[merged.length - 1][1] < minRowGap) {
      merged[merged.length - 1][1] = band[1];
    } else {
      merged.push([...band]);
    }
  }
  return merged;
}

// 2. Detect 8 column bands inside a given row band, merging intra-icon gaps < 38px
function detectColBands(png, y0, y1, alphaThresh = 20, mergeGap = 38) {
  const colCounts = new Array(png.width).fill(0);
  for (let x = 0; x < png.width; x++) {
    for (let y = y0; y <= y1; y++) {
      if (png.data[(png.width * y + x) * 4 + 3] > alphaThresh) colCounts[x]++;
    }
  }
  const raw = [];
  let inBand = false;
  let start = 0;
  for (let x = 0; x < png.width; x++) {
    if (colCounts[x] > 1 && !inBand) {
      inBand = true;
      start = x;
    } else if (colCounts[x] <= 1 && inBand) {
      inBand = false;
      raw.push([start, x - 1]);
    }
  }
  if (inBand) raw.push([start, png.width - 1]);

  const merged = [];
  for (const band of raw) {
    if (merged.length > 0 && band[0] - merged[merged.length - 1][1] < mergeGap) {
      merged[merged.length - 1][1] = band[1];
    } else {
      merged.push([...band]);
    }
  }
  return merged;
}

const rowBands = detectRowBands(srcPng);
if (rowBands.length !== 6) {
  throw new Error(`Expected 6 row bands, found ${rowBands.length}: ${JSON.stringify(rowBands)}`);
}

const gridBoxes = rowBands.map(([y0, y1], rIdx) => {
  const cols = detectColBands(srcPng, y0, y1);
  if (cols.length !== 8) {
    throw new Error(`Row ${rIdx} expected 8 col bands, found ${cols.length}: ${JSON.stringify(cols)}`);
  }
  return cols.map(([x0, x1]) => {
    // Tight vertical crop inside [x0..x1, y0..y1]
    let bMinX = x1, bMaxX = x0, bMinY = y1, bMaxY = y0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (srcPng.data[(srcPng.width * y + x) * 4 + 3] > 20) {
          if (x < bMinX) bMinX = x;
          if (x > bMaxX) bMaxX = x;
          if (y < bMinY) bMinY = y;
          if (y > bMaxY) bMaxY = y;
        }
      }
    }
    return {
      minX: Math.max(0, bMinX - 1),
      minY: Math.max(0, bMinY - 1),
      maxX: Math.min(srcPng.width - 1, bMaxX + 1),
      maxY: Math.min(srcPng.height - 1, bMaxY + 1),
    };
  });
});

function cropAndScale(bbox, targetSize = 32, padding = 1) {
  const { minX, minY, maxX, maxY } = bbox;
  const srcW = maxX - minX + 1;
  const srcH = maxY - minY + 1;

  const maxDim = targetSize - padding * 2;
  const scale = Math.min(maxDim / srcW, maxDim / srcH);
  const dstW = Math.max(1, Math.round(srcW * scale));
  const dstH = Math.max(1, Math.round(srcH * scale));

  const outPng = new PNG({ width: targetSize, height: targetSize });
  outPng.data.fill(0);

  const offX = Math.round((targetSize - dstW) / 2);
  const offY = Math.round((targetSize - dstH) / 2);

  // Premultiplied bilinear resampling
  for (let dy = 0; dy < dstH; dy++) {
    const sy = (dy + 0.5) / scale - 0.5;
    const y0 = Math.max(0, Math.floor(sy));
    const y1 = Math.min(y0 + 1, srcH - 1);
    const dyFrac = Math.max(0, sy - y0);

    for (let dx = 0; dx < dstW; dx++) {
      const sx = (dx + 0.5) / scale - 0.5;
      const x0 = Math.max(0, Math.floor(sx));
      const x1 = Math.min(x0 + 1, srcW - 1);
      const dxFrac = Math.max(0, sx - x0);

      const realX0 = minX + x0;
      const realX1 = minX + x1;
      const realY0 = minY + y0;
      const realY1 = minY + y1;

      const idx00 = (srcPng.width * realY0 + realX0) << 2;
      const idx10 = (srcPng.width * realY0 + realX1) << 2;
      const idx01 = (srcPng.width * realY1 + realX0) << 2;
      const idx11 = (srcPng.width * realY1 + realX1) << 2;

      const a00 = srcPng.data[idx00 + 3] / 255;
      const a10 = srcPng.data[idx10 + 3] / 255;
      const a01 = srcPng.data[idx01 + 3] / 255;
      const a11 = srcPng.data[idx11 + 3] / 255;

      const topA = a00 * (1 - dxFrac) + a10 * dxFrac;
      const botA = a01 * (1 - dxFrac) + a11 * dxFrac;
      const outA = topA * (1 - dyFrac) + botA * dyFrac;

      const outIdx = (targetSize * (offY + dy) + (offX + dx)) << 2;
      if (outA < 0.04) continue;

      for (let c = 0; c < 3; c++) {
        const p00 = srcPng.data[idx00 + c] * a00;
        const p10 = srcPng.data[idx10 + c] * a10;
        const p01 = srcPng.data[idx01 + c] * a01;
        const p11 = srcPng.data[idx11 + c] * a11;
        const top = p00 * (1 - dxFrac) + p10 * dxFrac;
        const bot = p01 * (1 - dxFrac) + p11 * dxFrac;
        const premul = top * (1 - dyFrac) + bot * dyFrac;
        outPng.data[outIdx + c] = Math.min(255, Math.max(0, Math.round(premul / outA)));
      }
      outPng.data[outIdx + 3] = Math.min(255, Math.max(0, Math.round(outA * 255)));
    }
  }

  return { png: outPng };
}

function detectHotspot(png, mode) {
  const w = png.width;
  const h = png.height;

  if (mode === 'center') return { hotX: 16, hotY: 16 };
  if (mode === 'zoom') return { hotX: 12, hotY: 12 };

  if (mode === 'top-left') {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (png.data[(w * y + x) * 4 + 3] > 100) {
          return { hotX: x, hotY: y };
        }
      }
    }
  }

  if (mode === 'top-finger') {
    for (let y = 0; y < h; y++) {
      const xs = [];
      for (let x = 0; x < w; x++) {
        if (png.data[(w * y + x) * 4 + 3] > 100) xs.push(x);
      }
      if (xs.length > 0) {
        return { hotX: Math.round((xs[0] + xs[xs.length - 1]) / 2), hotY: Math.min(h - 1, y + 1) };
      }
    }
  }

  if (mode === 'bottom-left') {
    for (let y = h - 1; y >= 0; y--) {
      for (let x = 0; x < w; x++) {
        if (png.data[(w * y + x) * 4 + 3] > 100) {
          return { hotX: x, hotY: y };
        }
      }
    }
  }

  if (mode === 'bucket-drop') {
    for (let y = h - 1; y >= 0; y--) {
      const xs = [];
      for (let x = 0; x < w; x++) {
        if (png.data[(w * y + x) * 4 + 3] > 100) xs.push(x);
      }
      if (xs.length > 0) {
        return { hotX: Math.round((xs[0] + xs[xs.length - 1]) / 2), hotY: y };
      }
    }
  }

  return { hotX: 16, hotY: 16 };
}

const CURSOR_DEFS = [
  { name: 'default', r: 0, c: 0, mode: 'top-left' },
  { name: 'text', r: 0, c: 1, mode: 'center' },
  { name: 'crosshair', r: 0, c: 2, mode: 'center' },
  { name: 'move', r: 0, c: 3, mode: 'center' },
  { name: 'working', r: 0, c: 4, mode: 'top-left' },
  { name: 'help', r: 0, c: 5, mode: 'top-left' },
  { name: 'not-allowed', r: 0, c: 6, mode: 'top-left' },
  { name: 'wait', r: 0, c: 7, mode: 'top-left' },

  { name: 'marquee-rect', r: 1, c: 0, mode: 'center' },
  { name: 'marquee-ellipse', r: 1, c: 1, mode: 'center' },
  { name: 'lasso', r: 1, c: 2, mode: 'center' },
  { name: 'transform', r: 1, c: 3, mode: 'center' },
  { name: 'nesw-resize', r: 1, c: 5, mode: 'center' },
  { name: 'ew-resize', r: 1, c: 6, mode: 'center' },
  { name: 'ns-resize', r: 1, c: 7, mode: 'center' },

  { name: 'pen', r: 3, c: 0, mode: 'bottom-left' },
  { name: 'brush', r: 3, c: 1, mode: 'bottom-left' },
  { name: 'pencil', r: 3, c: 2, mode: 'bottom-left' },
  { name: 'marker', r: 3, c: 3, mode: 'bottom-left' },
  { name: 'eyedropper', r: 3, c: 4, mode: 'bottom-left' },
  { name: 'bucket', r: 3, c: 5, mode: 'bucket-drop' },
  { name: 'eraser', r: 3, c: 6, mode: 'bottom-left' },
  { name: 'colorpicker', r: 3, c: 7, mode: 'bottom-left' },

  { name: 'pointer', r: 4, c: 0, mode: 'top-finger' },
  { name: 'grabbing', r: 4, c: 1, mode: 'center' },
  { name: 'grab', r: 4, c: 2, mode: 'center' },
  { name: 'pointer-add', r: 4, c: 4, mode: 'top-finger' },
  { name: 'pointer-link', r: 4, c: 7, mode: 'top-finger' },

  { name: 'crop', r: 5, c: 1, mode: 'center' },
  { name: 'zoom-in', r: 5, c: 2, mode: 'zoom' },
  { name: 'zoom-out', r: 5, c: 3, mode: 'zoom' },
  { name: 'rotate-left', r: 5, c: 4, mode: 'center' },
  { name: 'rotate', r: 5, c: 5, mode: 'center' },
  { name: 'pointer-box', r: 5, c: 6, mode: 'top-left' },
  { name: 'hand-plus', r: 5, c: 7, mode: 'center' },
];

const manifest = {};

for (const def of CURSOR_DEFS) {
  const bbox = gridBoxes[def.r][def.c];
  const { png } = cropAndScale(bbox, 32, 1);
  const { hotX, hotY } = detectHotspot(png, def.mode);
  const outFile = path.join(outputDir, `${def.name}.png`);
  fs.writeFileSync(outFile, PNG.sync.write(png));
  manifest[def.name] = {
    file: `/assets/cursors/${def.name}.png`,
    hotX,
    hotY,
  };
  console.log(`${def.name}: bbox=[${bbox.minX},${bbox.minY}..${bbox.maxX},${bbox.maxY}] hot=(${hotX},${hotY})`);
}

// Mirror nesw-resize horizontally to create nwse-resize
const neswPng = PNG.sync.read(fs.readFileSync(path.join(outputDir, 'nesw-resize.png')));
const nwsePng = new PNG({ width: 32, height: 32 });
for (let y = 0; y < 32; y++) {
  for (let x = 0; x < 32; x++) {
    const srcIdx = (32 * y + x) << 2;
    const dstIdx = (32 * y + (31 - x)) << 2;
    for (let c = 0; c < 4; c++) {
      nwsePng.data[dstIdx + c] = neswPng.data[srcIdx + c];
    }
  }
}
fs.writeFileSync(path.join(outputDir, 'nwse-resize.png'), PNG.sync.write(nwsePng));
manifest['nwse-resize'] = { file: '/assets/cursors/nwse-resize.png', hotX: 16, hotY: 16 };

fs.writeFileSync(path.join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('Done! Total cursors:', Object.keys(manifest).length);
