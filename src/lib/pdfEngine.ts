import { degrees, PDFDocument, rgb } from 'pdf-lib';
import { getImageAsset } from './db';
import { buildCssFilterString, hasNonDefaultAdjustments } from './imageUtils';
import { mmToPt } from './paperFormats';
import { saveBlobToUserDevice } from './platformAdapter';
import {
  getHeaderFooterBandRectMm,
  renderHeaderFooterBandToCanvas,
  resolvePageHeaderFooter,
} from './headerFooterUtils';
import {
  renderPageDocumentBodyToCanvas,
  renderRichHtmlToCanvas,
} from './richTextRenderer';
import {
  drawRoundedRectIndividual,
  drawVectorNodesPathOnCtx,
  normalizeCornerRadiiMm,
  renderCompleteShapeOnCtx,
  resolveCanvasFill,
  VECTOR_ICONS,
} from './vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type CornerRadiiMm,
  type FillStyle,
  type ImageAsset,
  type PageDocument,
  type PageDrawingElement,
  type PageElement,
  type PageIconElement,
  type PageImageElement,
  type PageShapeElement,
  type PageTextElement,
  type PrintProject,
} from '../types/print';

export interface PdfGenerationOptions {
  pageIds?: string[];
  pagesOverride?: PageDocument[];
  copies?: number;
  collate?: boolean;
  colorMode?: 'color' | 'grayscale';
  quality?: 'draft' | 'normal' | 'high';
  pagesPerSheet?: 1 | 2 | 4;
}

const PDF_RASTER_PX_PER_MM = 11.811; // ~300 DPI for crisp rasterized shapes/borders/filters

function resolveDpiScale(quality?: 'draft' | 'normal' | 'high'): number {
  if (quality === 'draft') return 5.5;
  if (quality === 'normal') return 8.5;
  return PDF_RASTER_PX_PER_MM;
}

function applyGrayscaleToCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

async function canvasToPngBytes(
  canvas: HTMLCanvasElement,
  grayscale = false
): Promise<Uint8Array> {
  if (grayscale) {
    applyGrayscaleToCanvas(canvas);
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('No se pudo generar la imagen PNG para PDF.'));
    }, 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

async function prepareImageBytesForPdf(
  asset: ImageAsset,
  element: PageImageElement,
  dpiPxPerMm = PDF_RASTER_PX_PER_MM,
  grayscale = false
): Promise<{
  bytes: Uint8Array;
  format: 'jpg' | 'png';
  padXMm: number;
  padYMm: number;
}> {
  const hasFilters = hasNonDefaultAdjustments(element.adjustments);
  const hasBorder = Boolean(element.border?.enabled && element.border.widthMm > 0);
  const radiiMm = normalizeCornerRadiiMm(
    element,
    element.widthMm,
    element.heightMm
  );
  const hasRadius =
    radiiMm.tl > 0 || radiiMm.tr > 0 || radiiMm.br > 0 || radiiMm.bl > 0;
  const hasShadow = Boolean(element.shadow?.enabled);
  const hasFlip = Boolean(element.flipX || element.flipY);

  const isPng = asset.mimeType.toLowerCase().includes('png');
  const isJpeg =
    asset.mimeType.toLowerCase().includes('jpeg') ||
    asset.mimeType.toLowerCase().includes('jpg');
  const maxNatural = Math.max(
    element.naturalWidthPx || 0,
    element.naturalHeightPx || 0
  );

  // Only bypass canvas processing for clean, moderately-sized PNGs (JPEGs may carry EXIF rotation
  // and oversized 4K-8K images can distort or stall Chromium/Electron PDFium printers).
  const needsCanvasProcessing =
    grayscale ||
    Boolean(element.crop) ||
    hasFilters ||
    hasBorder ||
    hasRadius ||
    hasShadow ||
    hasFlip ||
    isJpeg ||
    maxNatural > 2200 ||
    asset.sizeBytes > 1_500_000 ||
    !isPng;

  if (!needsCanvasProcessing) {
    const buffer = await asset.blob.arrayBuffer();
    return {
      bytes: new Uint8Array(buffer),
      format: 'png',
      padXMm: 0,
      padYMm: 0,
    };
  }

  const bitmap = await createImageBitmap(asset.blob);
  const sx = element.crop ? element.crop.xPx : 0;
  const sy = element.crop ? element.crop.yPx : 0;
  const sw = element.crop ? element.crop.widthPx : bitmap.width;
  const sh = element.crop ? element.crop.heightPx : bitmap.height;

  // For unstyled photos (including EXIF-rotated camera JPEGs and oversized images),
  // bake EXIF orientation cleanly and cap longest edge at 2400px for crisp, reliable 1:1 printing.
  if (!grayscale && !hasFilters && !hasBorder && !hasRadius && !hasShadow && !hasFlip) {
    const maxEdge = 2400;
    const downscale = Math.min(1, maxEdge / Math.max(1, sw, sh));
    const outW = Math.max(1, Math.round(sw * downscale));
    const outH = Math.max(1, Math.round(sh * downscale));
    const offscreen = document.createElement('canvas');
    offscreen.width = outW;
    offscreen.height = outH;
    const ctx = offscreen.getContext('2d');
    if (!ctx) {
      bitmap.close();
      throw new Error('No se pudo inicializar el contexto gráfico para PDF.');
    }
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, outW, outH);
    bitmap.close();

    if (isJpeg) {
      const jpgBlob = await new Promise<Blob>((resolve, reject) => {
        offscreen.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error('No se pudo codificar la imagen JPEG para PDF.'));
          },
          'image/jpeg',
          0.92
        );
      });
      return {
        bytes: new Uint8Array(await jpgBlob.arrayBuffer()),
        format: 'jpg',
        padXMm: 0,
        padYMm: 0,
      };
    }

    return {
      bytes: await canvasToPngBytes(offscreen, false),
      format: 'png',
      padXMm: 0,
      padYMm: 0,
    };
  }

  // Render styled image at configured DPI relative to physical mm size (capped at 2400px)
  const scaleFactor = Math.min(
    dpiPxPerMm,
    2400 / Math.max(1, element.widthMm, element.heightMm)
  );
  const imgW = Math.max(1, Math.round(element.widthMm * scaleFactor));
  const imgH = Math.max(1, Math.round(element.heightMm * scaleFactor));

  const borderPx = hasBorder ? element.border!.widthMm * scaleFactor : 0;
  const shadowPadMm = hasShadow
    ? Math.max(
        element.shadow!.blurMm * 2 + Math.abs(element.shadow!.offsetXMm),
        element.shadow!.blurMm * 2 + Math.abs(element.shadow!.offsetYMm)
      )
    : 0;
  const padMm = (hasBorder ? element.border!.widthMm / 2 : 0) + shadowPadMm;
  const padPx = Math.round(padMm * scaleFactor);

  const offscreen = document.createElement('canvas');
  offscreen.width = imgW + padPx * 2;
  offscreen.height = imgH + padPx * 2;
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('No se pudo inicializar el contexto gráfico para PDF.');
  }

  const radiiPx: CornerRadiiMm = {
    tl: radiiMm.tl * scaleFactor,
    tr: radiiMm.tr * scaleFactor,
    br: radiiMm.br * scaleFactor,
    bl: radiiMm.bl * scaleFactor,
  };

  if (hasShadow && element.shadow) {
    ctx.save();
    ctx.shadowColor = element.shadow.color || 'rgba(15,23,42,0.35)';
    ctx.shadowBlur = element.shadow.blurMm * scaleFactor;
    ctx.shadowOffsetX = element.shadow.offsetXMm * scaleFactor;
    ctx.shadowOffsetY = element.shadow.offsetYMm * scaleFactor;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectIndividual(ctx, padPx, padPx, imgW, imgH, radiiPx);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  drawRoundedRectIndividual(ctx, padPx, padPx, imgW, imgH, radiiPx);
  ctx.clip();
  ctx.filter = buildCssFilterString(element.adjustments);
  if (hasFlip) {
    ctx.translate(padPx + imgW / 2, padPx + imgH / 2);
    ctx.scale(element.flipX ? -1 : 1, element.flipY ? -1 : 1);
    ctx.drawImage(bitmap, sx, sy, sw, sh, -imgW / 2, -imgH / 2, imgW, imgH);
  } else {
    ctx.drawImage(bitmap, sx, sy, sw, sh, padPx, padPx, imgW, imgH);
  }
  ctx.restore();
  bitmap.close();

  if (hasBorder && element.border) {
    ctx.save();
    ctx.strokeStyle = element.border.color;
    ctx.lineWidth = borderPx;
    if (element.border.style === 'dashed') {
      ctx.setLineDash([borderPx * 3, borderPx * 2]);
    } else if (element.border.style === 'dotted') {
      ctx.setLineDash([Math.max(1.5, borderPx), Math.max(2.5, borderPx * 1.8)]);
    }
    drawRoundedRectIndividual(ctx, padPx, padPx, imgW, imgH, radiiPx);
    ctx.stroke();
    ctx.restore();
  }

  return {
    bytes: await canvasToPngBytes(offscreen, grayscale),
    format: 'png',
    padXMm: padPx > 0 ? (padPx / imgW) * element.widthMm : 0,
    padYMm: padPx > 0 ? (padPx / imgH) * element.heightMm : 0,
  };
}

async function renderShapeToPngBytes(
  el: PageShapeElement,
  dpiPxPerMm = PDF_RASTER_PX_PER_MM,
  grayscale = false
): Promise<{ bytes: Uint8Array; padXMm: number; padYMm: number }> {
  const scaleFactor = Math.min(
    dpiPxPerMm,
    2000 / Math.max(1, el.widthMm, el.heightMm)
  );
  const wPx = Math.max(4, Math.round(el.widthMm * scaleFactor));
  const hPx = Math.max(4, Math.round(el.heightMm * scaleFactor));
  const strokePx = el.stroke.enabled ? el.stroke.widthMm * scaleFactor : 0;
  const shadowPadMm = el.shadow?.enabled
    ? el.shadow.blurMm * 2 +
      Math.max(Math.abs(el.shadow.offsetXMm), Math.abs(el.shadow.offsetYMm))
    : 0;
  const padMm = (el.stroke.enabled ? el.stroke.widthMm : 0) + shadowPadMm + 1;
  const padPx = Math.round(padMm * scaleFactor);

  const canvas = document.createElement('canvas');
  canvas.width = wPx + padPx * 2;
  canvas.height = hPx + padPx * 2;
  const ctx = canvas.getContext('2d')!;

  const cx = padPx + wPx / 2;
  const cy = padPx + hPx / 2;

  ctx.save();
  if (el.flipX || el.flipY) {
    ctx.translate(cx, cy);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.translate(-cx, -cy);
  }

  if (el.shadow?.enabled) {
    ctx.shadowColor = el.shadow.color || 'rgba(15,23,42,0.35)';
    ctx.shadowBlur = el.shadow.blurMm * scaleFactor;
    ctx.shadowOffsetX = el.shadow.offsetXMm * scaleFactor;
    ctx.shadowOffsetY = el.shadow.offsetYMm * scaleFactor;
  }

  let imageBitmap: ImageBitmap | null = null;
  if (el.imageFill?.assetId) {
    const asset = await getImageAsset(el.imageFill.assetId);
    if (asset?.blob) {
      imageBitmap = await createImageBitmap(asset.blob);
    }
  }

  try {
    renderCompleteShapeOnCtx(
      ctx,
      el,
      cx,
      cy,
      wPx,
      hPx,
      scaleFactor,
      imageBitmap
    );
  } finally {
    imageBitmap?.close();
  }
  ctx.restore();

  return {
    bytes: await canvasToPngBytes(canvas, grayscale),
    padXMm: (padPx / wPx) * el.widthMm,
    padYMm: (padPx / hPx) * el.heightMm,
  };
}

async function renderIconToPngBytes(
  el: PageIconElement,
  dpiPxPerMm = PDF_RASTER_PX_PER_MM,
  grayscale = false
): Promise<Uint8Array> {
  const scaleFactor = Math.min(
    dpiPxPerMm,
    1500 / Math.max(1, el.widthMm, el.heightMm)
  );
  const wPx = Math.max(16, Math.round(el.widthMm * scaleFactor));
  const hPx = Math.max(16, Math.round(el.heightMm * scaleFactor));

  const canvas = document.createElement('canvas');
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  if (el.flipX || el.flipY) {
    ctx.translate(wPx / 2, hPx / 2);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.translate(-wPx / 2, -hPx / 2);
  }

  if (el.iconKind === 'svg') {
    const def = VECTOR_ICONS.find((i) => i.key === el.iconKey);
    const strokeHex = el.fill?.color || el.color || '#6D28D9';
    const pathsSvg = (def?.paths ?? [])
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${strokeHex}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`
      )
      .join('');
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def?.viewBox ?? '0 0 24 24'}" width="${wPx}" height="${hPx}">${pathsSvg}</svg>`;
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, wPx, hPx);
        if (el.fill && (el.fill.type === 'linear' || el.fill.type === 'radial')) {
          const grad = resolveCanvasFill(ctx, el.fill, 0, 0, wPx, hPx);
          if (grad) {
            ctx.globalCompositeOperation = 'source-in';
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, wPx, hPx);
            ctx.globalCompositeOperation = 'source-over';
          }
        }
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo renderizar el icono SVG para PDF.'));
      };
      img.src = url;
    });
  } else {
    ctx.fillStyle = el.fill?.color || el.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.round(Math.min(wPx, hPx) * 0.82);
    ctx.font = `${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.fillText(el.iconKey, wPx / 2, hPx / 2);
  }

  ctx.restore();
  return canvasToPngBytes(canvas, grayscale);
}

async function renderDrawingToPngBytes(
  el: PageDrawingElement,
  dpiPxPerMm = PDF_RASTER_PX_PER_MM,
  grayscale = false
): Promise<{ bytes: Uint8Array; padXMm: number; padYMm: number }> {
  const scaleFactor = Math.min(
    dpiPxPerMm,
    2000 / Math.max(1, el.widthMm, el.heightMm)
  );
  const wPx = Math.max(4, Math.round(el.widthMm * scaleFactor));
  const hPx = Math.max(4, Math.round(el.heightMm * scaleFactor));
  const padMm = Math.max(1, el.strokeWidthMm);
  const padPx = Math.round(padMm * scaleFactor);

  const canvas = document.createElement('canvas');
  canvas.width = wPx + padPx * 2;
  canvas.height = hPx + padPx * 2;
  const ctx = canvas.getContext('2d')!;

  const cx = padPx + wPx / 2;
  const cy = padPx + hPx / 2;

  ctx.save();
  if (el.flipX || el.flipY) {
    ctx.translate(cx, cy);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.translate(-cx, -cy);
  }

  const applyDrawDash = (strokePx: number) => {
    if (el.strokeStyle === 'dashed') {
      ctx.setLineDash([Math.max(4, strokePx * 3), Math.max(3, strokePx * 2)]);
    } else if (el.strokeStyle === 'dotted') {
      ctx.setLineDash([Math.max(1, strokePx * 0.4), Math.max(3, strokePx * 2.2)]);
    } else {
      ctx.setLineDash([]);
    }
  };

  if (el.vectorNodes && el.vectorNodes.length > 0) {
    drawVectorNodesPathOnCtx(
      ctx,
      el.vectorNodes,
      Boolean(el.closed),
      cx,
      cy,
      scaleFactor
    );
    if (el.closed && el.fill && el.fill.type !== 'none') {
      const fillStyle = resolveCanvasFill(ctx, el.fill, padPx, padPx, wPx, hPx);
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
    }
    const swPx = Math.max(1, el.strokeWidthMm * scaleFactor);
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = swPx;
    ctx.lineCap = el.lineCap ?? 'round';
    ctx.lineJoin = 'round';
    applyDrawDash(swPx);
    ctx.stroke();
  } else if (el.points.length > 0) {
    const swPx = Math.max(1, el.strokeWidthMm * scaleFactor);
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = swPx;
    ctx.lineCap = el.lineCap ?? 'round';
    ctx.lineJoin = 'round';
    applyDrawDash(swPx);
    if (el.brushStyle === 'brush') {
      ctx.globalAlpha = 0.85;
    }
    ctx.beginPath();
    el.points.forEach((pt, idx) => {
      const px = padPx + (pt.xMm + el.widthMm / 2) * scaleFactor;
      const py = padPx + (pt.yMm + el.heightMm / 2) * scaleFactor;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  ctx.restore();
  return {
    bytes: await canvasToPngBytes(canvas, grayscale),
    padXMm: (padPx / wPx) * el.widthMm,
    padYMm: (padPx / hPx) * el.heightMm,
  };
}

async function renderTextBoxToPngBytes(
  el: PageTextElement,
  dpiPxPerMm = PDF_RASTER_PX_PER_MM,
  grayscale = false
): Promise<{ bytes: Uint8Array; padMm: number }> {
  const scaleFactor = Math.min(
    dpiPxPerMm,
    2200 / Math.max(1, el.widthMm, el.heightMm)
  );
  const canvas = renderRichHtmlToCanvas({
    html: el.html,
    widthMm: el.widthMm,
    heightMm: el.heightMm,
    pxPerMm: scaleFactor,
    backgroundColor: el.backgroundColor,
    border: el.border,
    cornerRadiusMm: el.cornerRadiusMm ?? 0,
    cornerRadiiMm: el.cornerRadiiMm,
    flipX: el.flipX,
    flipY: el.flipY,
    paddingMm: el.paddingMm ?? 2,
    verticalAlign: el.verticalAlign ?? 'top',
  });
  return { bytes: await canvasToPngBytes(canvas, grayscale), padMm: 0 };
}

export async function exportPageElementToPngBlob(
  el: PageElement
): Promise<Blob> {
  let bytes: Uint8Array;
  if (isImageElement(el)) {
    const asset = await getImageAsset(el.assetId);
    if (!asset) {
      throw new Error('No se encontró el archivo original de la imagen.');
    }
    const res = await prepareImageBytesForPdf(asset, el);
    bytes = res.bytes;
    if (res.format === 'jpg') {
      const bitmap = await createImageBitmap(
        new Blob([bytes.slice()], { type: 'image/jpeg' })
      );
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
      bitmap.close();
      bytes = await canvasToPngBytes(canvas);
    }
  } else if (isShapeElement(el)) {
    bytes = (await renderShapeToPngBytes(el)).bytes;
  } else if (isIconElement(el)) {
    bytes = await renderIconToPngBytes(el);
  } else if (isDrawingElement(el)) {
    bytes = (await renderDrawingToPngBytes(el)).bytes;
  } else if (isTextElement(el)) {
    bytes = (await renderTextBoxToPngBytes(el)).bytes;
  } else {
    throw new Error('Tipo de elemento no compatible para exportar como PNG.');
  }
  return new Blob([bytes.slice()], { type: 'image/png' });
}

export async function generateProjectPdf(
  project: PrintProject,
  options?: PdfGenerationOptions
): Promise<{
  pdfBytes: Uint8Array;
  renderedPageIds: string[];
}> {
  const sourcePdfDoc = await PDFDocument.create();
  sourcePdfDoc.setTitle(project.name);
  sourcePdfDoc.setCreator('layCO Print App');
  sourcePdfDoc.setProducer('layCO Print App (pdf-lib)');

  let pagesToExport: PageDocument[];
  if (options?.pagesOverride && options.pagesOverride.length > 0) {
    pagesToExport = options.pagesOverride;
  } else {
    const targetPageIds = options?.pageIds?.length
      ? new Set(options.pageIds)
      : new Set(
          project.pages.filter((p) => p.selectedForPrint).map((p) => p.id)
        );
    pagesToExport = project.pages.filter((p) => targetPageIds.has(p.id));
  }

  if (pagesToExport.length === 0) {
    throw new Error(
      'No hay páginas seleccionadas para generar el documento PDF.'
    );
  }

  const copies = Math.max(1, Math.min(99, options?.copies ?? 1));
  const collate = options?.collate ?? true;
  const grayscale = options?.colorMode === 'grayscale';
  const dpiPxPerMm = resolveDpiScale(options?.quality);
  const pagesPerSheet = options?.pagesPerSheet ?? 1;

  const assetCache = new Map<string, ImageAsset>();

  // Concurrent asset preloading for instant multi-page rasterization
  const neededAssetIds = new Set<string>();
  for (const pageDoc of pagesToExport) {
    for (const el of pageDoc.elements) {
      if (el.visible === false) continue;
      if (isImageElement(el) && el.assetId) neededAssetIds.add(el.assetId);
      else if (isShapeElement(el) && el.imageFill?.assetId) neededAssetIds.add(el.imageFill.assetId);
    }
  }
  await Promise.all(
    Array.from(neededAssetIds).map(async (id) => {
      const a = await getImageAsset(id);
      if (a) assetCache.set(id, a);
    })
  );

  const parseHexRgb = (hex: string, toGray: boolean) => {
    const clean = hex.replace('#', '').trim();
    const norm =
      clean.length === 3
        ? clean
            .split('')
            .map((c) => c + c)
            .join('')
        : clean.slice(0, 6);
    const num = parseInt(norm || 'FFFFFF', 16);
    const r = ((num >> 16) & 255) / 255;
    const g = ((num >> 8) & 255) / 255;
    const b = (num & 255) / 255;
    if (toGray) {
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      return rgb(l, l, l);
    }
    return rgb(r, g, b);
  };

  interface RasterizedElementPayload {
    el: PageElement;
    bytes: Uint8Array;
    format: 'png' | 'jpg';
    padXMm: number;
    padYMm: number;
  }

  const rasterizeElementPayload = async (
    el: PageElement
  ): Promise<RasterizedElementPayload | null> => {
    if (isImageElement(el)) {
      let asset = assetCache.get(el.assetId);
      if (!asset) {
        asset = await getImageAsset(el.assetId);
        if (!asset) {
          throw new Error(
            `No se encontró el archivo original de la imagen "${el.name}" en el almacenamiento local.`
          );
        }
        assetCache.set(el.assetId, asset);
      }
      const res = await prepareImageBytesForPdf(asset, el, dpiPxPerMm, grayscale);
      return { el, ...res };
    }
    if (isShapeElement(el)) {
      const res = await renderShapeToPngBytes(el, dpiPxPerMm, grayscale);
      return { el, bytes: res.bytes, format: 'png', padXMm: res.padXMm, padYMm: res.padYMm };
    }
    if (isIconElement(el)) {
      const bytes = await renderIconToPngBytes(el, dpiPxPerMm, grayscale);
      return { el, bytes, format: 'png', padXMm: 0, padYMm: 0 };
    }
    if (isDrawingElement(el)) {
      const res = await renderDrawingToPngBytes(el, dpiPxPerMm, grayscale);
      return { el, bytes: res.bytes, format: 'png', padXMm: res.padXMm, padYMm: res.padYMm };
    }
    if (isTextElement(el)) {
      const res = await renderTextBoxToPngBytes(el, dpiPxPerMm, grayscale);
      return { el, bytes: res.bytes, format: 'png', padXMm: res.padMm, padYMm: res.padMm };
    }
    return null;
  };

  const drawRotatedElement = (
    pdfPage: ReturnType<PDFDocument['addPage']>,
    embedded: Awaited<ReturnType<typeof sourcePdfDoc.embedPng>>,
    el: PageElement,
    pageHeightPt: number,
    padXMm = 0,
    padYMm = 0
  ) => {
    const wPt = mmToPt(el.widthMm + padXMm * 2);
    const hPt = mmToPt(el.heightMm + padYMm * 2);
    const cxPt = mmToPt(el.centerXMm);
    const cyPt = pageHeightPt - mmToPt(el.centerYMm);

    const thetaDeg = -(el.angle || 0);
    const thetaRad = (thetaDeg * Math.PI) / 180;
    const cos = Math.cos(thetaRad);
    const sin = Math.sin(thetaRad);

    const dx = (-wPt / 2) * cos - (-hPt / 2) * sin;
    const dy = (-wPt / 2) * sin + (-hPt / 2) * cos;

    pdfPage.drawImage(embedded, {
      x: cxPt + dx,
      y: cyPt + dy,
      width: wPt,
      height: hPt,
      rotate: degrees(thetaDeg),
      opacity: el.opacity ?? 1,
    });
  };

  const renderPageBackground = async (
    targetDoc: PDFDocument,
    pdfPage: ReturnType<PDFDocument['addPage']>,
    bgFill: FillStyle | undefined,
    pageWidthPt: number,
    pageHeightPt: number,
    pageDoc: PageDocument
  ) => {
    if (!bgFill || bgFill.type === 'none') return;
    if (bgFill.type === 'solid') {
      pdfPage.drawRectangle({
        x: 0,
        y: 0,
        width: pageWidthPt,
        height: pageHeightPt,
        color: parseHexRgb(bgFill.color || '#FFFFFF', grayscale),
        opacity: bgFill.opacity ?? 1,
      });
      return;
    }
    const bgScale = Math.min(6, 1200 / Math.max(1, pageDoc.widthMm, pageDoc.heightMm));
    const wPx = Math.max(16, Math.round(pageDoc.widthMm * bgScale));
    const hPx = Math.max(16, Math.round(pageDoc.heightMm * bgScale));
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = wPx;
    bgCanvas.height = hPx;
    const bgCtx = bgCanvas.getContext('2d');
    if (!bgCtx) return;
    const style = resolveCanvasFill(bgCtx, bgFill, 0, 0, wPx, hPx);
    if (!style) return;
    bgCtx.globalAlpha = bgFill.opacity ?? 1;
    bgCtx.fillStyle = style;
    bgCtx.fillRect(0, 0, wPx, hPx);
    const bgBytes = await canvasToPngBytes(bgCanvas, grayscale);
    const embeddedBg = await targetDoc.embedPng(bgBytes);
    pdfPage.drawImage(embeddedBg, {
      x: 0,
      y: 0,
      width: pageWidthPt,
      height: pageHeightPt,
    });
  };

  const renderSinglePage = async (
    targetDoc: PDFDocument,
    pageDoc: PageDocument,
    pageIdxInProject: number
  ) => {
    const pageWidthPt = mmToPt(pageDoc.widthMm);
    const pageHeightPt = mmToPt(pageDoc.heightMm);
    const pdfPage = targetDoc.addPage([pageWidthPt, pageHeightPt]);

    // 0. Page background fill (solid or gradient)
    await renderPageBackground(
      targetDoc,
      pdfPage,
      pageDoc.backgroundFill,
      pageWidthPt,
      pageHeightPt,
      pageDoc
    );

    const visibleElements = pageDoc.elements.filter((el) => el.visible !== false);
    const behindElements = visibleElements.filter(
      (el) => isImageElement(el) && el.wrapMode === 'behind'
    );
    const foregroundElements = visibleElements.filter(
      (el) => !(isImageElement(el) && el.wrapMode === 'behind')
    );

    // Parallelize rasterization across elements, body, and header/footer bands
    const hf = resolvePageHeaderFooter(
      project,
      pageDoc,
      pageIdxInProject,
      project.pages
    );
    const hfScale = Math.min(dpiPxPerMm, 10);

    const [behindPayloads, foregroundPayloads, docBytes, headerBandBytes, footerBandBytes] =
      await Promise.all([
        Promise.all(behindElements.map(rasterizeElementPayload)),
        Promise.all(foregroundElements.map(rasterizeElementPayload)),
        (async () => {
          if (!pageDoc.documentContent?.enabled || !pageDoc.documentContent.html.trim()) {
            return null;
          }
          const printableW = Math.max(
            10,
            pageDoc.widthMm - pageDoc.marginsMm.left - pageDoc.marginsMm.right
          );
          const printableH = Math.max(
            10,
            pageDoc.heightMm - pageDoc.marginsMm.top - pageDoc.marginsMm.bottom
          );
          const docScale = Math.min(
            dpiPxPerMm,
            2400 / Math.max(1, printableW, printableH)
          );
          const docCanvas = renderPageDocumentBodyToCanvas(pageDoc, docScale);
          if (!docCanvas) return null;

          // Avoid embedding a full-page transparent PNG. Some Windows print
          // drivers mishandle its soft mask and may render a dark rectangle.
          // If inspection is blocked (for example by a cross-origin image),
          // preserve the canvas rather than dropping potentially valid content.
          const docCtx = docCanvas.getContext('2d');
          if (!docCtx) return null;
          try {
            const alpha = docCtx.getImageData(
              0,
              0,
              docCanvas.width,
              docCanvas.height
            ).data;
            let hasVisiblePixel = false;
            for (let i = 3; i < alpha.length; i += 4) {
              if (alpha[i] !== 0) {
                hasVisiblePixel = true;
                break;
              }
            }
            if (!hasVisiblePixel) return null;
          } catch (error) {
            console.warn(
              '[PDF] Could not inspect document canvas transparency; preserving content.',
              error
            );
          }

          return {
            bytes: await canvasToPngBytes(docCanvas, grayscale),
            printableW,
            printableH,
          };
        })(),
        (async () => {
          if (!hf.header.visible) return null;
          const rectMm = getHeaderFooterBandRectMm(pageDoc, 'header');
          const bandCanvas = renderHeaderFooterBandToCanvas(
            hf.header,
            rectMm.widthMm,
            rectMm.heightMm,
            hfScale,
            'header'
          );
          if (!bandCanvas) return null;
          const padMm = hf.header.style.shadowEnabled ? 2.5 : 0.6;
          return {
            bytes: await canvasToPngBytes(bandCanvas, grayscale),
            rectMm,
            padMm,
          };
        })(),
        (async () => {
          if (!hf.footer.visible) return null;
          const rectMm = getHeaderFooterBandRectMm(pageDoc, 'footer');
          const bandCanvas = renderHeaderFooterBandToCanvas(
            hf.footer,
            rectMm.widthMm,
            rectMm.heightMm,
            hfScale,
            'footer'
          );
          if (!bandCanvas) return null;
          const padMm = hf.footer.style.shadowEnabled ? 2.5 : 0.6;
          return {
            bytes: await canvasToPngBytes(bandCanvas, grayscale),
            rectMm,
            padMm,
          };
        })(),
      ]);

    const embedAndDrawPayload = async (payload: RasterizedElementPayload | null) => {
      if (!payload) return;
      const embedded =
        payload.format === 'png'
          ? await targetDoc.embedPng(payload.bytes)
          : await targetDoc.embedJpg(payload.bytes);
      drawRotatedElement(
        pdfPage,
        embedded,
        payload.el,
        pageHeightPt,
        payload.padXMm,
        payload.padYMm
      );
    };

    // 1. Behind-text images
    for (const p of behindPayloads) {
      await embedAndDrawPayload(p);
    }

    // 2. Document body rich text
    if (docBytes) {
      const embeddedDoc = await targetDoc.embedPng(docBytes.bytes);
      pdfPage.drawImage(embeddedDoc, {
        x: mmToPt(pageDoc.marginsMm.left),
        y: pageHeightPt - mmToPt(pageDoc.marginsMm.top + docBytes.printableH),
        width: mmToPt(docBytes.printableW),
        height: mmToPt(docBytes.printableH),
      });
    }

    // 3. Header & Footer bands
    for (const band of [headerBandBytes, footerBandBytes]) {
      if (!band) continue;
      const embeddedBand = await targetDoc.embedPng(band.bytes);
      pdfPage.drawImage(embeddedBand, {
        x: mmToPt(band.rectMm.xMm - band.padMm),
        y: pageHeightPt - mmToPt(band.rectMm.yMm + band.rectMm.heightMm + band.padMm),
        width: mmToPt(band.rectMm.widthMm + band.padMm * 2),
        height: mmToPt(band.rectMm.heightMm + band.padMm * 2),
      });
    }

    // 4. Foreground elements
    for (const p of foregroundPayloads) {
      await embedAndDrawPayload(p);
    }
  };

  const resolveProjectIndex = (pageDoc: PageDocument, fallbackIdx: number) => {
    const found = project.pages.findIndex((p) => p.id === pageDoc.id);
    return found >= 0 ? found : fallbackIdx;
  };

  if (pagesPerSheet === 1) {
    // Render unique pages ONCE, then duplicate via instant PDFDocument.copyPages if copies > 1
    if (copies === 1) {
      for (let i = 0; i < pagesToExport.length; i++) {
        const pageDoc = pagesToExport[i];
        await renderSinglePage(sourcePdfDoc, pageDoc, resolveProjectIndex(pageDoc, i));
      }
      const pdfBytes = await sourcePdfDoc.save();
      return {
        pdfBytes,
        renderedPageIds: pagesToExport.map((p) => p.id),
      };
    }

    const uniqueDoc = await PDFDocument.create();
    for (let i = 0; i < pagesToExport.length; i++) {
      const pageDoc = pagesToExport[i];
      await renderSinglePage(uniqueDoc, pageDoc, resolveProjectIndex(pageDoc, i));
    }

    const copyIndices: number[] = [];
    if (collate) {
      for (let copyIdx = 0; copyIdx < copies; copyIdx++) {
        for (let i = 0; i < pagesToExport.length; i++) {
          copyIndices.push(i);
        }
      }
    } else {
      for (let i = 0; i < pagesToExport.length; i++) {
        for (let copyIdx = 0; copyIdx < copies; copyIdx++) {
          copyIndices.push(i);
        }
      }
    }
    const copiedPages = await sourcePdfDoc.copyPages(uniqueDoc, copyIndices);
    copiedPages.forEach((p) => sourcePdfDoc.addPage(p));

    const pdfBytes = await sourcePdfDoc.save();
    return {
      pdfBytes,
      renderedPageIds: pagesToExport.map((p) => p.id),
    };
  }

  // N-Up imposition (2 or 4 pages per physical sheet)
  for (let i = 0; i < pagesToExport.length; i++) {
    const pageDoc = pagesToExport[i];
    await renderSinglePage(sourcePdfDoc, pageDoc, resolveProjectIndex(pageDoc, i));
  }
  const sheetDoc = await PDFDocument.create();
  sheetDoc.setTitle(project.name);
  sheetDoc.setCreator('layCO Print App');
  sheetDoc.setProducer('layCO Print App (pdf-lib N-Up)');

  const embeddedPages = await sheetDoc.embedPages(sourcePdfDoc.getPages());
  const firstSheet = pagesToExport[0];
  const baseW = mmToPt(firstSheet.widthMm);
  const baseH = mmToPt(firstSheet.heightMm);

  const buildSheetSequence = async () => {
    const sheetWidthPt = pagesPerSheet === 2 ? Math.max(baseW, baseH) : baseW;
    const sheetHeightPt = pagesPerSheet === 2 ? Math.min(baseW, baseH) : baseH;
    const cols = 2;
    const rows = pagesPerSheet === 2 ? 1 : 2;
    const cellW = sheetWidthPt / cols;
    const cellH = sheetHeightPt / rows;
    const gapPt = mmToPt(4);

    for (let i = 0; i < embeddedPages.length; i += pagesPerSheet) {
      const sheetPage = sheetDoc.addPage([sheetWidthPt, sheetHeightPt]);
      for (let slot = 0; slot < pagesPerSheet; slot++) {
        const emb = embeddedPages[i + slot];
        if (!emb) break;
        const col = slot % cols;
        const row = Math.floor(slot / cols);
        const availW = cellW - gapPt * 2;
        const availH = cellH - gapPt * 2;
        const scale = Math.min(availW / emb.width, availH / emb.height);
        const drawW = emb.width * scale;
        const drawH = emb.height * scale;
        const x = col * cellW + (cellW - drawW) / 2;
        const y = sheetHeightPt - (row + 1) * cellH + (cellH - drawH) / 2;
        sheetPage.drawPage(emb, { x, y, width: drawW, height: drawH });
      }
    }
  };

  if (collate) {
    for (let copyIdx = 0; copyIdx < copies; copyIdx++) {
      await buildSheetSequence();
    }
  } else {
    // Non-collated N-up repeats each sheet
    await buildSheetSequence();
    if (copies > 1) {
      const baseCount = sheetDoc.getPageCount();
      const pagesCopy = await sheetDoc.copyPages(
        sheetDoc,
        Array.from({ length: baseCount }, (_, idx) => idx)
      );
      for (let copyIdx = 1; copyIdx < copies; copyIdx++) {
        pagesCopy.forEach((p) => sheetDoc.addPage(p));
      }
    }
  }

  const pdfBytes = await sheetDoc.save();
  return {
    pdfBytes,
    renderedPageIds: pagesToExport.map((p) => p.id),
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  void saveBlobToUserDevice(blob, filename);
}
