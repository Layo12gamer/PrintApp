import { degrees, PDFDocument } from 'pdf-lib';
import { getImageAsset } from './db';
import { buildCssFilterString, hasNonDefaultAdjustments } from './imageUtils';
import { mmToPt } from './paperFormats';
import { saveBlobToUserDevice } from './platformAdapter';
import {
  renderPageDocumentBodyToCanvas,
  renderRichHtmlToCanvas,
} from './richTextRenderer';
import {
  drawRoundedRectIndividual,
  drawShapePathOnCtx,
  drawVectorNodesPathOnCtx,
  normalizeCornerRadiiMm,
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
  type ImageAsset,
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
  copies?: number;
  collate?: boolean;
}

const PDF_RASTER_PX_PER_MM = 11.811; // ~300 DPI for crisp rasterized shapes/borders/filters

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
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
  element: PageImageElement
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

  const needsCanvasProcessing =
    Boolean(element.crop) ||
    hasFilters ||
    hasBorder ||
    hasRadius ||
    hasShadow ||
    hasFlip ||
    asset.mimeType === 'image/webp' ||
    (asset.mimeType !== 'image/jpeg' &&
      asset.mimeType !== 'image/jpg' &&
      asset.mimeType !== 'image/png');

  if (!needsCanvasProcessing) {
    const buffer = await asset.blob.arrayBuffer();
    const isPng = asset.mimeType.toLowerCase().includes('png');
    return {
      bytes: new Uint8Array(buffer),
      format: isPng ? 'png' : 'jpg',
      padXMm: 0,
      padYMm: 0,
    };
  }

  const bitmap = await createImageBitmap(asset.blob);
  const sx = element.crop ? element.crop.xPx : 0;
  const sy = element.crop ? element.crop.yPx : 0;
  const sw = element.crop ? element.crop.widthPx : bitmap.width;
  const sh = element.crop ? element.crop.heightPx : bitmap.height;

  // If no styling/shadow/border/radius/flip, render at native crop resolution for zero quality loss
  if (!hasFilters && !hasBorder && !hasRadius && !hasShadow && !hasFlip) {
    const offscreen = document.createElement('canvas');
    offscreen.width = Math.max(1, Math.round(sw));
    offscreen.height = Math.max(1, Math.round(sh));
    const ctx = offscreen.getContext('2d');
    if (!ctx) {
      bitmap.close();
      throw new Error('No se pudo inicializar el contexto gráfico para PDF.');
    }
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, offscreen.width, offscreen.height);
    bitmap.close();
    return {
      bytes: await canvasToPngBytes(offscreen),
      format: 'png',
      padXMm: 0,
      padYMm: 0,
    };
  }

  // Render styled image at ~300 DPI relative to physical mm size (capped at 2400px)
  const scaleFactor = Math.min(
    PDF_RASTER_PX_PER_MM,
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
    }
    drawRoundedRectIndividual(ctx, padPx, padPx, imgW, imgH, radiiPx);
    ctx.stroke();
    ctx.restore();
  }

  return {
    bytes: await canvasToPngBytes(offscreen),
    format: 'png',
    padXMm: padMm,
    padYMm: padMm,
  };
}

async function renderShapeToPngBytes(
  el: PageShapeElement
): Promise<{ bytes: Uint8Array; padMm: number }> {
  const scaleFactor = Math.min(
    PDF_RASTER_PX_PER_MM,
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

  ctx.strokeStyle = el.stroke.color;
  ctx.lineWidth = strokePx;
  ctx.lineCap = el.stroke.lineCap ?? 'round';
  ctx.lineJoin = 'round';
  if (el.stroke.style === 'dashed' || el.shapeType === 'dashed-line') {
    ctx.setLineDash([Math.max(4, strokePx * 3), Math.max(3, strokePx * 2)]);
  }

  drawShapePathOnCtx(ctx, el, cx, cy, wPx, hPx, scaleFactor);

  if (el.shapeType === 'line' || el.shapeType === 'dashed-line') {
    ctx.lineWidth = Math.max(2, strokePx || 1.2 * scaleFactor);
    ctx.strokeStyle = el.stroke.enabled
      ? el.stroke.color
      : el.fill.color || '#6D28D9';
    ctx.stroke();
    ctx.restore();
    return { bytes: await canvasToPngBytes(canvas), padMm };
  }

  const fillStyle = resolveCanvasFill(ctx, el.fill, padPx, padPx, wPx, hPx);
  if (fillStyle && (el.shapeType !== 'custom-path' || el.closed !== false)) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (el.stroke.enabled && strokePx > 0) {
    ctx.shadowColor = 'transparent';
    ctx.stroke();
  }
  ctx.restore();

  return { bytes: await canvasToPngBytes(canvas), padMm };
}

async function renderIconToPngBytes(el: PageIconElement): Promise<Uint8Array> {
  const scaleFactor = Math.min(
    PDF_RASTER_PX_PER_MM,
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
  return canvasToPngBytes(canvas);
}

async function renderDrawingToPngBytes(
  el: PageDrawingElement
): Promise<{ bytes: Uint8Array; padMm: number }> {
  const scaleFactor = Math.min(
    PDF_RASTER_PX_PER_MM,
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
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = Math.max(1, el.strokeWidthMm * scaleFactor);
    ctx.lineCap = el.lineCap ?? 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else if (el.points.length > 0) {
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = Math.max(1, el.strokeWidthMm * scaleFactor);
    ctx.lineCap = el.lineCap ?? 'round';
    ctx.lineJoin = 'round';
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
  return { bytes: await canvasToPngBytes(canvas), padMm };
}

async function renderTextBoxToPngBytes(
  el: PageTextElement
): Promise<{ bytes: Uint8Array; padMm: number }> {
  const scaleFactor = Math.min(
    PDF_RASTER_PX_PER_MM,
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
  return { bytes: await canvasToPngBytes(canvas), padMm: 0 };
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
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(project.name);
  pdfDoc.setCreator('layCO Print App');
  pdfDoc.setProducer('layCO Print App (pdf-lib)');

  const targetPageIds = options?.pageIds?.length
    ? new Set(options.pageIds)
    : new Set(
        project.pages.filter((p) => p.selectedForPrint).map((p) => p.id)
      );

  const pagesToExport = project.pages.filter((p) => targetPageIds.has(p.id));
  if (pagesToExport.length === 0) {
    throw new Error(
      'No hay páginas seleccionadas para generar el documento PDF.'
    );
  }

  const copies = Math.max(1, Math.min(99, options?.copies ?? 1));
  const collate = options?.collate ?? true;

  const assetCache = new Map<string, ImageAsset>();

  const drawRotatedElement = (
    pdfPage: ReturnType<PDFDocument['addPage']>,
    embedded: Awaited<ReturnType<typeof pdfDoc.embedPng>>,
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

  const renderSinglePage = async (pageDoc: (typeof pagesToExport)[number]) => {
    const pageWidthPt = mmToPt(pageDoc.widthMm);
    const pageHeightPt = mmToPt(pageDoc.heightMm);
    const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

    // 1. Render Document Body Rich Text (if enabled) inside printable margins
    if (
      pageDoc.documentContent?.enabled &&
      pageDoc.documentContent.html.trim()
    ) {
      const printableW = Math.max(
        10,
        pageDoc.widthMm - pageDoc.marginsMm.left - pageDoc.marginsMm.right
      );
      const printableH = Math.max(
        10,
        pageDoc.heightMm - pageDoc.marginsMm.top - pageDoc.marginsMm.bottom
      );
      const docScale = Math.min(
        PDF_RASTER_PX_PER_MM,
        2400 / Math.max(1, printableW, printableH)
      );
      const docCanvas = renderPageDocumentBodyToCanvas(pageDoc, docScale);
      if (docCanvas) {
        const docBytes = await canvasToPngBytes(docCanvas);
        const embeddedDoc = await pdfDoc.embedPng(docBytes);
        pdfPage.drawImage(embeddedDoc, {
          x: mmToPt(pageDoc.marginsMm.left),
          y: pageHeightPt - mmToPt(pageDoc.marginsMm.top + printableH),
          width: mmToPt(printableW),
          height: mmToPt(printableH),
        });
      }
    }

    for (const el of pageDoc.elements) {
      if (el.visible === false) continue;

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
        const { bytes, format, padXMm, padYMm } = await prepareImageBytesForPdf(
          asset,
          el
        );
        const embedded =
          format === 'png'
            ? await pdfDoc.embedPng(bytes)
            : await pdfDoc.embedJpg(bytes);
        drawRotatedElement(pdfPage, embedded, el, pageHeightPt, padXMm, padYMm);
      } else if (isShapeElement(el)) {
        const { bytes, padMm } = await renderShapeToPngBytes(el);
        const embedded = await pdfDoc.embedPng(bytes);
        drawRotatedElement(pdfPage, embedded, el, pageHeightPt, padMm, padMm);
      } else if (isIconElement(el)) {
        const bytes = await renderIconToPngBytes(el);
        const embedded = await pdfDoc.embedPng(bytes);
        drawRotatedElement(pdfPage, embedded, el, pageHeightPt, 0, 0);
      } else if (isDrawingElement(el)) {
        const { bytes, padMm } = await renderDrawingToPngBytes(el);
        const embedded = await pdfDoc.embedPng(bytes);
        drawRotatedElement(pdfPage, embedded, el, pageHeightPt, padMm, padMm);
      } else if (isTextElement(el)) {
        const { bytes, padMm } = await renderTextBoxToPngBytes(el);
        const embedded = await pdfDoc.embedPng(bytes);
        drawRotatedElement(pdfPage, embedded, el, pageHeightPt, padMm, padMm);
      }
    }
  };

  if (collate) {
    for (let copyIdx = 0; copyIdx < copies; copyIdx++) {
      for (const pageDoc of pagesToExport) {
        await renderSinglePage(pageDoc);
      }
    }
  } else {
    for (const pageDoc of pagesToExport) {
      for (let copyIdx = 0; copyIdx < copies; copyIdx++) {
        await renderSinglePage(pageDoc);
      }
    }
  }

  const pdfBytes = await pdfDoc.save();
  return {
    pdfBytes,
    renderedPageIds: pagesToExport.map((p) => p.id),
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  void saveBlobToUserDevice(blob, filename);
}
