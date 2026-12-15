import React, { useEffect, useState } from 'react';
import { buildCssFilterString, getAssetObjectUrl } from '../lib/imageUtils';
import { extractWrapObstaclesForPage } from '../lib/richTextRenderer';
import {
  drawShapePathOnCtx,
  drawVectorNodesPathOnCtx,
  isLineLikeShape,
  normalizeCornerRadiiMm,
  resolveCanvasFill,
  VECTOR_ICONS,
} from '../lib/vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type PageDocument,
  type PageDrawingElement,
  type PageImageElement,
  type PageShapeElement,
} from '../types/print';

interface PageSheetRendererProps {
  page: PageDocument;
  widthPx: number;
  heightPx: number;
  showMarginGuides?: boolean;
  grayscale?: boolean;
  assetUrlsOverride?: Record<string, string>;
  className?: string;
  onClick?: () => void;
}

const ShapeCanvasVisual: React.FC<{
  element: PageShapeElement;
  pxPerMm: number;
}> = ({ element, pxPerMm }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    const scale = Math.max(2, Math.min(8, pxPerMm * 2));
    const wPx = Math.max(4, Math.round(element.widthMm * scale));
    const hPx = Math.max(4, Math.round(element.heightMm * scale));
    const strokePx = element.stroke.enabled ? element.stroke.widthMm * scale : 0;
    const pad = Math.ceil(strokePx / 2) + 2;

    const canvas = document.createElement('canvas');
    canvas.width = wPx + pad * 2;
    canvas.height = hPx + pad * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = pad + wPx / 2;
    const cy = pad + hPx / 2;

    ctx.save();
    if (element.flipX || element.flipY) {
      ctx.translate(cx, cy);
      ctx.scale(element.flipX ? -1 : 1, element.flipY ? -1 : 1);
      ctx.translate(-cx, -cy);
    }
    ctx.strokeStyle = element.stroke.color;
    ctx.lineWidth = strokePx;
    ctx.lineCap = element.stroke.lineCap ?? 'round';
    ctx.lineJoin = 'round';
    if (element.stroke.style === 'dashed' || element.shapeType === 'dashed-line') {
      ctx.setLineDash([Math.max(4, strokePx * 3), Math.max(3, strokePx * 2)]);
    } else if (element.stroke.style === 'dotted') {
      ctx.setLineDash([Math.max(1.5, strokePx), Math.max(2.5, strokePx * 1.8)]);
    }

    drawShapePathOnCtx(ctx, element, cx, cy, wPx, hPx, scale);

    if (isLineLikeShape(element.shapeType)) {
      ctx.lineWidth = Math.max(2, strokePx || 1.2 * scale);
      ctx.strokeStyle = element.stroke.enabled
        ? element.stroke.color
        : element.fill.color || '#6D28D9';
      ctx.stroke();
    } else {
      const fillStyle = resolveCanvasFill(ctx, element.fill, pad, pad, wPx, hPx);
      if (fillStyle && (element.shapeType !== 'custom-path' || element.closed !== false)) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (element.stroke.enabled && strokePx > 0) {
        ctx.stroke();
      }
    }
    ctx.restore();
    setDataUrl(canvas.toDataURL());
  }, [element, pxPerMm]);

  if (!dataUrl) return null;
  return (
    <img
      src={dataUrl}
      alt={element.name}
      className="w-full h-full object-contain pointer-events-none select-none"
    />
  );
};

const DrawingCanvasVisual: React.FC<{
  element: PageDrawingElement;
  pxPerMm: number;
}> = ({ element, pxPerMm }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    const scale = Math.max(2, Math.min(8, pxPerMm * 2));
    const wPx = Math.max(4, Math.round(element.widthMm * scale));
    const hPx = Math.max(4, Math.round(element.heightMm * scale));
    const pad = Math.ceil(element.strokeWidthMm * scale) + 2;

    const canvas = document.createElement('canvas');
    canvas.width = wPx + pad * 2;
    canvas.height = hPx + pad * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = pad + wPx / 2;
    const cy = pad + hPx / 2;

    ctx.save();
    if (element.flipX || element.flipY) {
      ctx.translate(cx, cy);
      ctx.scale(element.flipX ? -1 : 1, element.flipY ? -1 : 1);
      ctx.translate(-cx, -cy);
    }

    if (element.vectorNodes && element.vectorNodes.length > 0) {
      drawVectorNodesPathOnCtx(
        ctx,
        element.vectorNodes,
        Boolean(element.closed),
        cx,
        cy,
        scale
      );
      if (element.closed && element.fill && element.fill.type !== 'none') {
        const fillStyle = resolveCanvasFill(ctx, element.fill, pad, pad, wPx, hPx);
        if (fillStyle) {
          ctx.fillStyle = fillStyle;
          ctx.fill();
        }
      }
      ctx.strokeStyle = element.strokeColor;
      ctx.lineWidth = Math.max(1, element.strokeWidthMm * scale);
      ctx.lineCap = element.lineCap ?? 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    } else if (element.points.length > 0) {
      ctx.strokeStyle = element.strokeColor;
      ctx.lineWidth = Math.max(1, element.strokeWidthMm * scale);
      ctx.lineCap = element.lineCap ?? 'round';
      ctx.lineJoin = 'round';
      if (element.brushStyle === 'brush') ctx.globalAlpha = 0.85;
      ctx.beginPath();
      element.points.forEach((pt, idx) => {
        const px = pad + (pt.xMm + element.widthMm / 2) * scale;
        const py = pad + (pt.yMm + element.heightMm / 2) * scale;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    ctx.restore();
    setDataUrl(canvas.toDataURL());
  }, [element, pxPerMm]);

  if (!dataUrl) return null;
  return (
    <img
      src={dataUrl}
      alt={element.name}
      className="w-full h-full object-contain pointer-events-none select-none"
    />
  );
};

const CroppedImageVisual: React.FC<{
  element: PageImageElement;
  src: string;
}> = ({ element, src }) => {
  const [croppedUrl, setCroppedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!element.crop) {
      setCroppedUrl(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(element.crop!.widthPx));
      c.height = Math.max(1, Math.round(element.crop!.heightPx));
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(
        img,
        element.crop!.xPx,
        element.crop!.yPx,
        element.crop!.widthPx,
        element.crop!.heightPx,
        0,
        0,
        c.width,
        c.height
      );
      setCroppedUrl(c.toDataURL('image/png'));
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, element.crop]);

  return (
    <img
      src={croppedUrl ?? src}
      alt={element.name || 'Imagen'}
      className="w-full h-full object-cover pointer-events-none select-none"
      style={{
        filter: buildCssFilterString(element.adjustments),
        transform:
          element.flipX || element.flipY
            ? `scale(${element.flipX ? -1 : 1}, ${element.flipY ? -1 : 1})`
            : undefined,
      }}
    />
  );
};

export const PageSheetRenderer: React.FC<PageSheetRendererProps> = ({
  page,
  widthPx,
  heightPx,
  showMarginGuides = false,
  grayscale = false,
  assetUrlsOverride,
  className = '',
  onClick,
}) => {
  const [localUrls, setLocalUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (assetUrlsOverride) return;
    let mounted = true;
    const load = async () => {
      const next: Record<string, string> = {};
      for (const el of page.elements) {
        if (isImageElement(el) && el.assetId && !next[el.assetId]) {
          const url = await getAssetObjectUrl(el.assetId);
          if (url) next[el.assetId] = url;
        }
      }
      if (mounted) setLocalUrls(next);
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [page.elements, assetUrlsOverride]);

  const assetUrls = assetUrlsOverride ?? localUrls;
  const pxPerMm = widthPx / Math.max(1, page.widthMm);
  const ptToPx = (pxPerMm * 25.4) / 72;

  return (
    <div
      onClick={onClick}
      className={`relative bg-white text-slate-900 overflow-hidden select-none ${className}`}
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        minWidth: `${widthPx}px`,
        minHeight: `${heightPx}px`,
        filter: grayscale ? 'grayscale(100%)' : undefined,
      }}
    >
      {showMarginGuides && (
        <div
          className="absolute pointer-events-none border border-dashed border-violet-200/80"
          style={{
            top: `${(page.marginsMm.top / page.heightMm) * 100}%`,
            left: `${(page.marginsMm.left / page.widthMm) * 100}%`,
            right: `${(page.marginsMm.right / page.widthMm) * 100}%`,
            bottom: `${(page.marginsMm.bottom / page.heightMm) * 100}%`,
          }}
        />
      )}

      {/* Elements behind document text (wrapMode === 'behind') */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {page.elements
          .filter((el) => el.visible !== false && isImageElement(el) && el.wrapMode === 'behind')
          .map((el) => {
            if (!isImageElement(el)) return null;
            const leftPx = ((el.centerXMm - el.widthMm / 2) / page.widthMm) * widthPx;
            const topPx = ((el.centerYMm - el.heightMm / 2) / page.heightMm) * heightPx;
            const wPx = (el.widthMm / page.widthMm) * widthPx;
            const hPx = (el.heightMm / page.heightMm) * heightPx;
            const src = assetUrls[el.assetId];
            const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
            return (
              <div
                key={el.id}
                className="absolute overflow-hidden"
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  transform: `rotate(${el.angle ?? 0}deg)`,
                  opacity: el.opacity ?? 1,
                  borderRadius: `${radii.tl * pxPerMm}px ${radii.tr * pxPerMm}px ${radii.br * pxPerMm}px ${radii.bl * pxPerMm}px`,
                }}
              >
                {src ? <CroppedImageVisual element={el} src={src} /> : null}
              </div>
            );
          })}
      </div>

      {/* Header */}
      <div
        className="absolute z-[4] flex items-center justify-between text-[9px] text-slate-400 font-sans pointer-events-none select-none border-b border-slate-200/50 pb-1"
        style={{
          left: `${(page.marginsMm.left / page.widthMm) * 100}%`,
          right: `${(page.marginsMm.right / page.widthMm) * 100}%`,
          top: `${Math.max(2, (page.marginsMm.top / 3 / page.heightMm) * 100)}%`,
        }}
      >
        <span className="truncate">{page.customHeader || page.title || 'Documento'}</span>
        <span className="text-[8px] font-mono">Impresión</span>
      </div>

      {/* Footer */}
      <div
        className="absolute z-[4] flex items-center justify-between text-[9px] text-slate-400 font-sans pointer-events-none select-none border-t border-slate-200/50 pt-1"
        style={{
          left: `${(page.marginsMm.left / page.widthMm) * 100}%`,
          right: `${(page.marginsMm.right / page.widthMm) * 100}%`,
          bottom: `${Math.max(2, (page.marginsMm.bottom / 3 / page.heightMm) * 100)}%`,
        }}
      >
        <span>layCO Software</span>
        <span className="font-mono">{page.customFooter || 'Página'}</span>
      </div>

      {/* Document Rich Text Body with CSS wrap spacer floats */}
      {page.documentContent?.enabled && page.documentContent.html.trim() && (
        <div
          className="layco-richtext-content absolute z-[5] overflow-hidden pointer-events-none"
          style={{
            top: `${(page.marginsMm.top / page.heightMm) * 100}%`,
            left: `${(page.marginsMm.left / page.widthMm) * 100}%`,
            right: `${(page.marginsMm.right / page.widthMm) * 100}%`,
            bottom: `${(page.marginsMm.bottom / page.heightMm) * 100}%`,
            fontSize: `${Math.max(4, 11 * ptToPx)}px`,
            lineHeight: 1.35,
          }}
        >
          {extractWrapObstaclesForPage(page).map((obs, idx) => {
            const printableW = Math.max(10, page.widthMm - page.marginsMm.left - page.marginsMm.right);
            const isLeft = obs.xMm + obs.widthMm / 2 < printableW / 2;
            const floatDir = obs.wrapMode === 'top-bottom' ? 'none' : isLeft ? 'left' : 'right';
            return (
              <div
                key={`wrap-${idx}`}
                style={{
                  float: floatDir,
                  clear: obs.wrapMode === 'top-bottom' ? 'both' : undefined,
                  width: obs.wrapMode === 'top-bottom' ? '100%' : `${Math.max(4, obs.widthMm * pxPerMm)}px`,
                  height: `${Math.max(2, obs.heightMm * pxPerMm)}px`,
                  marginTop: `${Math.max(0, obs.yMm * pxPerMm)}px`,
                  marginLeft: floatDir === 'right' ? `${3 * pxPerMm}px` : undefined,
                  marginRight: floatDir === 'left' ? `${3 * pxPerMm}px` : undefined,
                }}
              />
            );
          })}
          <div dangerouslySetInnerHTML={{ __html: page.documentContent.html }} />
        </div>
      )}

      {/* Foreground Elements */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        {page.elements.map((el) => {
          if (el.visible === false) return null;
          if (isImageElement(el) && el.wrapMode === 'behind') return null;

          const leftPx = ((el.centerXMm - el.widthMm / 2) / page.widthMm) * widthPx;
          const topPx = ((el.centerYMm - el.heightMm / 2) / page.heightMm) * heightPx;
          const wPx = (el.widthMm / page.widthMm) * widthPx;
          const hPx = (el.heightMm / page.heightMm) * heightPx;

          if (isImageElement(el)) {
            const src = assetUrls[el.assetId];
            const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
            return (
              <div
                key={el.id}
                className="absolute overflow-hidden"
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  transform: `rotate(${el.angle ?? 0}deg)`,
                  opacity: el.opacity ?? 1,
                  borderRadius: `${radii.tl * pxPerMm}px ${radii.tr * pxPerMm}px ${radii.br * pxPerMm}px ${radii.bl * pxPerMm}px`,
                  border:
                    el.border?.enabled && el.border.widthMm > 0
                      ? `${Math.max(1, el.border.widthMm * pxPerMm)}px ${el.border.style} ${el.border.color}`
                      : undefined,
                  boxShadow: el.shadow?.enabled
                    ? `${el.shadow.offsetXMm * pxPerMm}px ${el.shadow.offsetYMm * pxPerMm}px ${el.shadow.blurMm * pxPerMm}px ${el.shadow.color}`
                    : undefined,
                }}
              >
                {src ? (
                  <CroppedImageVisual element={el} src={src} />
                ) : (
                  <div className="w-full h-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-400">
                    Imagen
                  </div>
                )}
              </div>
            );
          }

          if (isTextElement(el)) {
            const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
            return (
              <div
                key={el.id}
                className="layco-richtext-content absolute overflow-hidden flex flex-col"
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  transform: `rotate(${el.angle ?? 0}deg)`,
                  opacity: el.opacity ?? 1,
                  padding: `${(el.paddingMm ?? 2) * pxPerMm}px`,
                  justifyContent:
                    el.verticalAlign === 'middle'
                      ? 'center'
                      : el.verticalAlign === 'bottom'
                        ? 'flex-end'
                        : 'flex-start',
                  backgroundColor: el.backgroundColor || 'transparent',
                  borderRadius: `${radii.tl * pxPerMm}px ${radii.tr * pxPerMm}px ${radii.br * pxPerMm}px ${radii.bl * pxPerMm}px`,
                  border:
                    el.border?.enabled && el.border.widthMm > 0
                      ? `${Math.max(1, el.border.widthMm * pxPerMm)}px ${el.border.style} ${el.border.color}`
                      : undefined,
                  fontSize: `${Math.max(4, 12 * ptToPx)}px`,
                }}
                dangerouslySetInnerHTML={{ __html: el.html }}
              />
            );
          }

          if (isShapeElement(el)) {
            return (
              <div
                key={el.id}
                className="absolute"
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  transform: `rotate(${el.angle ?? 0}deg)`,
                  opacity: el.opacity ?? 1,
                }}
              >
                <ShapeCanvasVisual element={el} pxPerMm={pxPerMm} />
              </div>
            );
          }

          if (isIconElement(el)) {
            const def =
              el.iconKind === 'svg'
                ? VECTOR_ICONS.find((i) => i.key === el.iconKey)
                : null;
            return (
              <div
                key={el.id}
                className="absolute flex items-center justify-center"
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  transform: `rotate(${el.angle ?? 0}deg)`,
                  opacity: el.opacity ?? 1,
                  color: el.fill?.color || el.color,
                }}
              >
                {el.iconKind === 'svg' && def ? (
                  <svg
                    viewBox={def.viewBox ?? '0 0 24 24'}
                    className="w-full h-full"
                    fill="none"
                    stroke={el.fill?.color || el.color || '#6D28D9'}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {def.paths.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </svg>
                ) : (
                  <span style={{ fontSize: `${Math.max(8, Math.min(wPx, hPx) * 0.78)}px` }}>
                    {el.iconKey}
                  </span>
                )}
              </div>
            );
          }

          if (isDrawingElement(el)) {
            return (
              <div
                key={el.id}
                className="absolute"
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  transform: `rotate(${el.angle ?? 0}deg)`,
                  opacity: el.opacity ?? 1,
                }}
              >
                <DrawingCanvasVisual element={el} pxPerMm={pxPerMm} />
              </div>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
};
