import { getImageAsset, saveImageAsset } from './db';
import { readPlatformClipboardImages } from './platformAdapter';
import type {
  GridConfig,
  ImageAsset,
  ImageCropRect,
  ImageVisualAdjustments,
  PageDocument,
  PageImageElement,
} from '../types/print';

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SUPPORTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

const objectUrlCache = new Map<string, string>();

export const DEFAULT_IMAGE_ADJUSTMENTS: ImageVisualAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  grayscale: false,
  blackAndWhite: false,
};

export function hasNonDefaultAdjustments(adj?: ImageVisualAdjustments): boolean {
  if (!adj) return false;
  return (
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.saturation !== 0 ||
    adj.temperature !== 0 ||
    adj.grayscale ||
    adj.blackAndWhite
  );
}

export function isSupportedImageFile(file: File): boolean {
  if (file.type && SUPPORTED_MIME_TYPES.has(file.type.toLowerCase())) {
    return true;
  }
  return SUPPORTED_EXTENSIONS.test(file.name);
}

export function getImageDimensionsFromBlob(
  blob: Blob
): Promise<{ widthPx: number; heightPx: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const widthPx = img.naturalWidth || img.width;
      const heightPx = img.naturalHeight || img.height;
      URL.revokeObjectURL(url);
      if (widthPx <= 0 || heightPx <= 0) {
        reject(new Error('La imagen tiene dimensiones inválidas.'));
        return;
      }
      resolve({ widthPx, heightPx });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          'No se pudo leer la imagen. Verifica que el archivo no esté dañado.'
        )
      );
    };
    img.src = url;
  });
}

export async function importImageBlob(
  blob: Blob,
  name: string,
  mimeTypeHint?: string
): Promise<ImageAsset> {
  const { widthPx, heightPx } = await getImageDimensionsFromBlob(blob);
  const mimeType =
    mimeTypeHint ||
    blob.type ||
    (name.toLowerCase().endsWith('.png')
      ? 'image/png'
      : name.toLowerCase().endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg');

  const asset: ImageAsset = {
    id: crypto.randomUUID(),
    name,
    mimeType,
    sizeBytes: blob.size,
    widthPx,
    heightPx,
    blob,
    createdAt: Date.now(),
  };

  await saveImageAsset(asset);
  const url = URL.createObjectURL(asset.blob);
  objectUrlCache.set(asset.id, url);
  return asset;
}

export async function importImageFiles(files: File[]): Promise<{
  imported: ImageAsset[];
  errors: string[];
}> {
  const imported: ImageAsset[] = [];
  const errors: string[] = [];

  for (const file of files) {
    if (!isSupportedImageFile(file)) {
      errors.push(
        `"${file.name}": formato no admitido. Usa JPG, JPEG, PNG o WEBP.`
      );
      continue;
    }

    try {
      const asset = await importImageBlob(file, file.name, file.type);
      imported.push(asset);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Error inesperado al importar.';
      errors.push(`"${file.name}": ${msg}`);
    }
  }

  return { imported, errors };
}

export async function importImageFromUrl(url: string): Promise<ImageAsset> {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Ingresa una dirección web válida (http:// o https://).');
  }

  const response = await fetch(trimmed);
  if (!response.ok) {
    throw new Error(
      `No se pudo descargar la imagen (código HTTP ${response.status}).`
    );
  }

  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error('El enlace proporcionado no devuelve una imagen válida.');
  }

  const urlName = trimmed.split('/').pop()?.split('?')[0] || 'imagen-web.png';
  return importImageBlob(blob, urlName, blob.type);
}

export async function readImagesFromSystemClipboard(): Promise<ImageAsset[]> {
  const rawItems = await readPlatformClipboardImages();
  const assets: ImageAsset[] = [];

  for (const item of rawItems) {
    const asset = await importImageBlob(item.blob, item.name, item.mimeType);
    assets.push(asset);
  }

  if (assets.length === 0) {
    throw new Error('No se encontró ninguna imagen en el portapapeles del sistema.');
  }

  return assets;
}

export async function getAssetObjectUrl(assetId: string): Promise<string | null> {
  const cached = objectUrlCache.get(assetId);
  if (cached) return cached;

  const asset = await getImageAsset(assetId);
  if (!asset) return null;

  const url = URL.createObjectURL(asset.blob);
  objectUrlCache.set(asset.id, url);
  return url;
}

export function detectOrientationLabel(
  widthPx: number,
  heightPx: number
): 'Vertical' | 'Horizontal' | 'Cuadrada' {
  const ratio = widthPx / Math.max(1, heightPx);
  if (Math.abs(ratio - 1) < 0.04) return 'Cuadrada';
  return widthPx > heightPx ? 'Horizontal' : 'Vertical';
}

export function createInitialElementForPage(
  asset: ImageAsset,
  page: PageDocument,
  offsetIndex = 0
): PageImageElement {
  const printableW = Math.max(
    20,
    page.widthMm - page.marginsMm.left - page.marginsMm.right
  );
  const printableH = Math.max(
    20,
    page.heightMm - page.marginsMm.top - page.marginsMm.bottom
  );

  const maxW = printableW * 0.78;
  const maxH = printableH * 0.78;
  const imgRatio = asset.widthPx / asset.heightPx;

  let widthMm = maxW;
  let heightMm = widthMm / imgRatio;
  if (heightMm > maxH) {
    heightMm = maxH;
    widthMm = heightMm * imgRatio;
  }

  const cascade = (offsetIndex % 5) * 6;
  const centerXMm = page.marginsMm.left + printableW / 2 + cascade;
  const centerYMm = page.marginsMm.top + printableH / 2 + cascade;

  return {
    kind: 'image',
    id: crypto.randomUUID(),
    assetId: asset.id,
    name: asset.name,
    centerXMm,
    centerYMm,
    widthMm: Number(widthMm.toFixed(2)),
    heightMm: Number(heightMm.toFixed(2)),
    angle: 0,
    naturalWidthPx: asset.widthPx,
    naturalHeightPx: asset.heightPx,
    lockAspectRatio: true,
    opacity: 1,
    visible: true,
    anchoring: { mode: 'free', lockPosition: false, lockSize: false },
  };
}

export function fitElementToBoxContain(
  el: PageImageElement,
  boxXMm: number,
  boxYMm: number,
  boxWMm: number,
  boxHMm: number,
  allowAutoRotate = false
): PageImageElement {
  const srcW = el.crop ? el.crop.widthPx : el.naturalWidthPx;
  const srcH = el.crop ? el.crop.heightPx : el.naturalHeightPx;
  const srcRatio = srcW / Math.max(1, srcH);

  let angle = el.angle;
  if (allowAutoRotate) {
    const boxIsLandscape = boxWMm > boxHMm;
    const imgIsLandscape = srcW > srcH;
    angle = boxIsLandscape !== imgIsLandscape ? 90 : 0;
  }

  const rotated90 = Math.abs(Math.round(angle) % 180) === 90;
  const effectiveBoxW = rotated90 ? boxHMm : boxWMm;
  const effectiveBoxH = rotated90 ? boxWMm : boxHMm;

  let targetW = effectiveBoxW;
  let targetH = targetW / srcRatio;
  if (targetH > effectiveBoxH) {
    targetH = effectiveBoxH;
    targetW = targetH * srcRatio;
  }

  return {
    ...el,
    centerXMm: Number((boxXMm + boxWMm / 2).toFixed(2)),
    centerYMm: Number((boxYMm + boxHMm / 2).toFixed(2)),
    widthMm: Number(targetW.toFixed(2)),
    heightMm: Number(targetH.toFixed(2)),
    angle,
  };
}

export function fitElementToBoxCoverCrop(
  el: PageImageElement,
  boxXMm: number,
  boxYMm: number,
  boxWMm: number,
  boxHMm: number
): PageImageElement {
  const natW = el.naturalWidthPx;
  const natH = el.naturalHeightPx;
  const natRatio = natW / Math.max(1, natH);
  const boxRatio = boxWMm / Math.max(0.1, boxHMm);

  let crop: ImageCropRect;
  if (natRatio > boxRatio) {
    const cropW = natH * boxRatio;
    const xPx = (natW - cropW) / 2;
    crop = {
      xPx: Math.round(xPx),
      yPx: 0,
      widthPx: Math.round(cropW),
      heightPx: natH,
    };
  } else {
    const cropH = natW / boxRatio;
    const yPx = (natH - cropH) / 2;
    crop = {
      xPx: 0,
      yPx: Math.round(yPx),
      widthPx: natW,
      heightPx: Math.round(cropH),
    };
  }

  return {
    ...el,
    centerXMm: Number((boxXMm + boxWMm / 2).toFixed(2)),
    centerYMm: Number((boxYMm + boxHMm / 2).toFixed(2)),
    widthMm: Number(boxWMm.toFixed(2)),
    heightMm: Number(boxHMm.toFixed(2)),
    angle: 0,
    crop,
  };
}

export function restoreOriginalAspectAndRemoveCrop(
  el: PageImageElement
): PageImageElement {
  const natRatio = el.naturalWidthPx / Math.max(1, el.naturalHeightPx);
  const currentArea = el.widthMm * el.heightMm;
  const widthMm = Math.sqrt(currentArea * natRatio);
  const heightMm = widthMm / natRatio;

  return {
    ...el,
    widthMm: Number(widthMm.toFixed(2)),
    heightMm: Number(heightMm.toFixed(2)),
    crop: undefined,
    lockAspectRatio: true,
  };
}

export function getGridDimensionsForPreset(
  preset: GridConfig['preset'],
  customCols = 2,
  customRows = 2
): { columns: number; rows: number } {
  switch (preset) {
    case '2':
      return { columns: 1, rows: 2 };
    case '4':
      return { columns: 2, rows: 2 };
    case '6':
      return { columns: 2, rows: 3 };
    case '9':
      return { columns: 3, rows: 3 };
    case '12':
      return { columns: 3, rows: 4 };
    case 'custom':
    default:
      return {
        columns: Math.max(1, Math.min(10, Math.round(customCols))),
        rows: Math.max(1, Math.min(10, Math.round(customRows))),
      };
  }
}

export function applyGridToElements(
  elements: PageImageElement[],
  page: PageDocument,
  config: GridConfig
): PageImageElement[] {
  if (elements.length === 0) return [];

  const cols = Math.max(1, config.columns);
  const rows = Math.max(1, config.rows);
  const spacing = Math.max(0, config.spacingMm);

  const printableX = page.marginsMm.left;
  const printableY = page.marginsMm.top;
  const printableW = Math.max(
    10,
    page.widthMm - page.marginsMm.left - page.marginsMm.right
  );
  const printableH = Math.max(
    10,
    page.heightMm - page.marginsMm.top - page.marginsMm.bottom
  );

  const cellW = Math.max(5, (printableW - spacing * (cols - 1)) / cols);
  const cellH = Math.max(5, (printableH - spacing * (rows - 1)) / rows);

  const maxSlots = cols * rows;

  return elements.map((el, index) => {
    const slot = index % maxSlots;
    const col = slot % cols;
    const row = Math.floor(slot / cols);

    const cellX = printableX + col * (cellW + spacing);
    const cellY = printableY + row * (cellH + spacing);

    if (config.fillCrop) {
      return fitElementToBoxCoverCrop(el, cellX, cellY, cellW, cellH);
    }

    return fitElementToBoxContain(
      { ...el, crop: undefined },
      cellX,
      cellY,
      cellW,
      cellH,
      config.autoRotateToMatchCell
    );
  });
}

export function buildCssFilterString(adj?: ImageVisualAdjustments): string {
  if (!adj) return 'none';
  const parts: string[] = [];
  if (adj.brightness !== 0) {
    parts.push(`brightness(${Math.max(10, 100 + adj.brightness)}%)`);
  }
  if (adj.contrast !== 0) {
    parts.push(`contrast(${Math.max(10, 100 + adj.contrast)}%)`);
  }
  if (adj.blackAndWhite) {
    parts.push('grayscale(100%) contrast(155%)');
  } else if (adj.grayscale) {
    parts.push('grayscale(100%)');
  } else if (adj.saturation !== 0) {
    parts.push(`saturate(${Math.max(0, 100 + adj.saturation)}%)`);
  }
  if (adj.temperature > 0) {
    parts.push(`sepia(${Math.min(60, adj.temperature * 0.5)}%)`);
  } else if (adj.temperature < 0) {
    parts.push(`hue-rotate(${Math.round(adj.temperature * 0.25)}deg)`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [109, 40, 217];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export async function floodFillImageAsset(
  assetId: string,
  normX: number,
  normY: number,
  fillColorHex: string,
  tolerancePct: number,
  crop?: ImageCropRect
): Promise<ImageAsset> {
  const asset = await getImageAsset(assetId);
  if (!asset) {
    throw new Error('No se encontró la imagen original para rellenar.');
  }

  const bitmap = await createImageBitmap(asset.blob);
  const w = Math.max(1, bitmap.width);
  const h = Math.max(1, bitmap.height);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('No se pudo inicializar el lienzo para la cubeta.');
  }

  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const u = Math.max(0, Math.min(0.9999, normX));
  const v = Math.max(0, Math.min(0.9999, normY));
  const seedX = crop
    ? Math.max(0, Math.min(w - 1, Math.round(crop.xPx + u * crop.widthPx)))
    : Math.max(0, Math.min(w - 1, Math.round(u * w)));
  const seedY = crop
    ? Math.max(0, Math.min(h - 1, Math.round(crop.yPx + v * crop.heightPx)))
    : Math.max(0, Math.min(h - 1, Math.round(v * h)));

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const seedIdx = (seedY * w + seedX) * 4;
  const sr = data[seedIdx];
  const sg = data[seedIdx + 1];
  const sb = data[seedIdx + 2];
  const sa = data[seedIdx + 3];

  const [fr, fg, fb] = parseHexToRgb(fillColorHex);
  const maxDist = Math.max(4, (Math.max(0, Math.min(100, tolerancePct)) / 100) * 441.67);
  const maxDistSq = maxDist * maxDist;
  const seedTransparent = sa < 25;

  const totalPixels = w * h;
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const startPos = seedY * w + seedX;
  visited[startPos] = 1;
  queue[tail++] = startPos;

  const matches = (pixelPos: number): boolean => {
    const i = pixelPos * 4;
    const a = data[i + 3];
    if (seedTransparent) {
      return a < 35;
    }
    if (a < 25) return false;
    const dr = data[i] - sr;
    const dg = data[i + 1] - sg;
    const db = data[i + 2] - sb;
    return dr * dr + dg * dg + db * db <= maxDistSq;
  };

  while (head < tail) {
    const pos = queue[head++];
    const idx = pos * 4;
    data[idx] = fr;
    data[idx + 1] = fg;
    data[idx + 2] = fb;
    data[idx + 3] = 255;

    const x = pos % w;
    const y = (pos - x) / w;

    if (x > 0) {
      const n = pos - 1;
      if (!visited[n] && matches(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x < w - 1) {
      const n = pos + 1;
      if (!visited[n] && matches(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = pos - w;
      if (!visited[n] && matches(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y < h - 1) {
      const n = pos + w;
      if (!visited[n] && matches(n)) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('No se pudo guardar la imagen rellenada.'));
    }, 'image/png');
  });

  const baseName = asset.name.replace(/\.[^.]+$/, '');
  return importImageBlob(blob, `${baseName}_relleno.png`, 'image/png');
}
