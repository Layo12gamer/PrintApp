import React, { useEffect, useState } from 'react';
import { buildCssFilterString, getAssetObjectUrl } from '../lib/imageUtils';
import { extractWrapObstaclesForPage } from '../lib/richTextRenderer';
import {
  drawVectorNodesPathOnCtx,
  normalizeCornerRadiiMm,
  renderCompleteShapeOnCtx,
  resolveCanvasFill,
  VECTOR_ICONS,
} from '../lib/vectorLibrary';
import {
  getHeaderFooterBandRectMm,
  resolvePageHeaderFooter,
} from '../lib/headerFooterUtils';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type FillStyle,
  type PageDocument,
  type PageDrawingElement,
  type PageImageElement,
  type PageShapeElement,
  type PrintProject,
} from '../types/print';

function buildPageBackgroundCss(fill?: FillStyle): string {
  if (!fill || fill.type === 'none') return '#FFFFFF';
  if (fill.type === 'solid') return fill.color || '#FFFFFF';
  const c1 = fill.color || '#FFFFFF';
  const c2 = fill.secondaryColor || c1;
  if (fill.type === 'radial') {
    const cx = Math.round((fill.radialCenterX ?? 0.5) * 100);
    const cy = Math.round((fill.radialCenterY ?? 0.5) * 100);
    if (fill.stops && fill.stops.length >= 2) {
      const stopStr = fill.stops
        .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
        .join(', ');
      return `radial-gradient(circle at ${cx}% ${cy}%, ${stopStr})`;
    }
    return `radial-gradient(circle at ${cx}% ${cy}%, ${c1}, ${c2})`;
  }
  const angle = fill.angle ?? 135;
  if (fill.stops && fill.stops.length >= 2) {
    const stopStr = fill.stops
      .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
      .join(', ');
    return `linear-gradient(${angle}deg, ${stopStr})`;
  }
  return `linear-gradient(${angle}deg, ${c1}, ${c2})`;
}

interface PageSheetRendererProps {
  project?: PrintProject;
  pageIndex?: number;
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
  assetUrl?: string;
}> = ({ element, pxPerMm, assetUrl }) => {
  const [renderResult, setRenderResult] = useState<{
    dataUrl: string;
    padMm: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      let loadedImg: HTMLImageElement | null = null;
      if (element.imageFill?.assetId && assetUrl) {
        loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = assetUrl;
        });
      }
      if (cancelled) return;

      const scale = Math.max(2, Math.min(8, pxPerMm * 2));
      const wPx = Math.max(4, Math.round(element.widthMm * scale));
      const hPx = Math.max(4, Math.round(element.heightMm * scale));
      const padMm = (element.stroke.enabled ? element.stroke.widthMm : 0) + 0.6;
      const pad = Math.ceil(padMm * scale);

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

      renderCompleteShapeOnCtx(
        ctx,
        element,
        cx,
        cy,
        wPx,
        hPx,
        scale,
        loadedImg
      );

      ctx.restore();
      setRenderResult({
        dataUrl: canvas.toDataURL(),
        padMm: pad / scale,
      });
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [element, pxPerMm, assetUrl]);

  if (!renderResult) return null;
  const padPxOut = renderResult.padMm * pxPerMm;
  return (
    <img
      src={renderResult.dataUrl}
      alt={element.name}
      className="pointer-events-none select-none max-w-none"
      style={{
        position: 'absolute',
        left: `${-padPxOut}px`,
        top: `${-padPxOut}px`,
        width: `${(element.widthMm + renderResult.padMm * 2) * pxPerMm}px`,
        height: `${(element.heightMm + renderResult.padMm * 2) * pxPerMm}px`,
      }}
    />
  );
};

const DrawingCanvasVisual: React.FC<{
  element: PageDrawingElement;
  pxPerMm: number;
}> = ({ element, pxPerMm }) => {
  const [renderResult, setRenderResult] = useState<{
    dataUrl: string;
    padMm: number;
  } | null>(null);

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
    setRenderResult({
      dataUrl: canvas.toDataURL(),
      padMm: pad / scale,
    });
  }, [element, pxPerMm]);

  if (!renderResult) return null;
  const padPxOut = renderResult.padMm * pxPerMm;
  return (
    <img
      src={renderResult.dataUrl}
      alt={element.name}
      className="pointer-events-none select-none max-w-none"
      style={{
        position: 'absolute',
        left: `${-padPxOut}px`,
        top: `${-padPxOut}px`,
        width: `${(element.widthMm + renderResult.padMm * 2) * pxPerMm}px`,
        height: `${(element.heightMm + renderResult.padMm * 2) * pxPerMm}px`,
      }}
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

const PageSheetRendererBase: React.FC<PageSheetRendererProps> = ({
  project,
  pageIndex = 0,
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
      const neededIds = new Set<string>();
      for (const el of page.elements) {
        if (isImageElement(el) && el.assetId) neededIds.add(el.assetId);
        else if (isShapeElement(el) && el.imageFill?.assetId) {
          neededIds.add(el.imageFill.assetId);
        }
      }
      const next: Record<string, string> = {};
      await Promise.all(
        Array.from(neededIds).map(async (assetId) => {
          const url = await getAssetObjectUrl(assetId);
          if (url) next[assetId] = url;
        })
      );
      if (mounted) setLocalUrls(next);
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [page.elements, assetUrlsOverride]);

  const assetUrls = assetUrlsOverride ?? localUrls;
  const BASE_PX_PER_MM = 96 / 25.4;
  const baseWidthPx = Math.max(1, page.widthMm * BASE_PX_PER_MM);
  const baseHeightPx = Math.max(1, page.heightMm * BASE_PX_PER_MM);
  const scaleX = widthPx / baseWidthPx;
  const scaleY = heightPx / baseHeightPx;
  const pxPerMm = BASE_PX_PER_MM;
  const ptToPx = 96 / 72;

  return (
    <div
      onClick={onClick}
      className={`relative text-slate-900 overflow-hidden select-none ${className}`}
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        minWidth: `${widthPx}px`,
        minHeight: `${heightPx}px`,
        background: buildPageBackgroundCss(page.backgroundFill),
        filter: grayscale ? 'grayscale(100%)' : undefined,
      }}
    >
      <div
        className="relative"
        style={{
          width: `${baseWidthPx}px`,
          height: `${baseHeightPx}px`,
          transform: `scale(${scaleX}, ${scaleY})`,
          transformOrigin: 'top left',
        }}
      >
        {showMarginGuides && (
          <div
            className="absolute pointer-events-none border border-dashed border-violet-300/90"
            style={{
              top: `${page.marginsMm.top * pxPerMm}px`,
              left: `${page.marginsMm.left * pxPerMm}px`,
              right: `${page.marginsMm.right * pxPerMm}px`,
              bottom: `${page.marginsMm.bottom * pxPerMm}px`,
            }}
          />
        )}

        {/* Elements behind document text (wrapMode === 'behind') */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          {page.elements
            .filter((el) => el.visible !== false && isImageElement(el) && el.wrapMode === 'behind')
            .map((el) => {
              if (!isImageElement(el)) return null;
              const leftPx = (el.centerXMm - el.widthMm / 2) * pxPerMm;
              const topPx = (el.centerYMm - el.heightMm / 2) * pxPerMm;
              const wPx = el.widthMm * pxPerMm;
              const hPx = el.heightMm * pxPerMm;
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

        {/* Header & Footer (synchronized 1:1 with Editor and PDF Engine) */}
        {(() => {
          const resolvedHf = resolvePageHeaderFooter(
            project,
            page,
            pageIndex,
            project?.pages
          );
          const renderBand = (
            bandKey: 'header' | 'footer',
            bandState: typeof resolvedHf.header
          ) => {
            if (!bandState.visible) return null;
            const rect = getHeaderFooterBandRectMm(page, bandKey);
            const { style } = bandState;
            const hasFill = Boolean(style.fillColor && style.fillColor !== 'transparent');
            return (
              <div
                key={bandKey}
                className="absolute z-[4] flex items-center justify-between gap-2 pointer-events-none select-none px-1.5"
                style={{
                  left: `${rect.xMm * pxPerMm}px`,
                  top: `${rect.yMm * pxPerMm}px`,
                  width: `${rect.widthMm * pxPerMm}px`,
                  height: `${rect.heightMm * pxPerMm}px`,
                  color: style.color || '#000000',
                  fontFamily: style.fontFamily || 'Arial, Helvetica, sans-serif',
                  fontWeight: style.bold ? 700 : 500,
                  fontStyle: style.italic ? 'italic' : 'normal',
                  fontSize: `${(style.fontSizePt ?? 9) * ptToPx}px`,
                  backgroundColor: hasFill ? style.fillColor : 'transparent',
                  border:
                    style.borderEnabled && !style.bottomBorderOnly
                      ? `${Math.max(1, 0.35 * pxPerMm)}px solid ${style.borderColor || '#000000'}`
                      : undefined,
                  borderBottom:
                    style.borderEnabled && style.bottomBorderOnly && bandKey === 'header'
                      ? `${Math.max(1, 0.35 * pxPerMm)}px solid ${style.borderColor || '#000000'}`
                      : undefined,
                  borderTop:
                    style.borderEnabled && style.bottomBorderOnly && bandKey === 'footer'
                      ? `${Math.max(1, 0.35 * pxPerMm)}px solid ${style.borderColor || '#000000'}`
                      : undefined,
                  borderRadius: style.cornerRadiusMm
                    ? `${style.cornerRadiusMm * pxPerMm}px`
                    : undefined,
                  boxShadow: style.shadowEnabled
                    ? `0 ${0.7 * pxPerMm}px ${1.8 * pxPerMm}px rgba(15,23,42,0.16)`
                    : undefined,
                }}
              >
                <span className="truncate flex-1 text-left">{bandState.leftText}</span>
                {bandState.centerText && (
                  <span className="truncate flex-1 text-center">{bandState.centerText}</span>
                )}
                <span className="truncate flex-1 text-right">{bandState.rightText}</span>
              </div>
            );
          };
          return (
            <>
              {renderBand('header', resolvedHf.header)}
              {renderBand('footer', resolvedHf.footer)}
            </>
          );
        })()}

        {/* Document Rich Text Body with CSS wrap spacer floats */}
        {page.documentContent?.enabled && page.documentContent.html.trim() && (
          <div
            className="layco-richtext-content absolute z-[5] overflow-hidden pointer-events-none"
            style={{
              top: `${page.marginsMm.top * pxPerMm}px`,
              left: `${page.marginsMm.left * pxPerMm}px`,
              right: `${page.marginsMm.right * pxPerMm}px`,
              bottom: `${page.marginsMm.bottom * pxPerMm}px`,
              fontFamily: 'Arial, Helvetica, sans-serif',
              fontSize: `${11 * ptToPx}px`,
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

            const leftPx = (el.centerXMm - el.widthMm / 2) * pxPerMm;
            const topPx = (el.centerYMm - el.heightMm / 2) * pxPerMm;
            const wPx = el.widthMm * pxPerMm;
            const hPx = el.heightMm * pxPerMm;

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
                    <div className="w-full h-full bg-slate-100 flex items-center justify-center text-sm text-slate-400">
                      Foto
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
                    fontFamily: 'Arial, Helvetica, sans-serif',
                    fontSize: `${12 * ptToPx}px`,
                    lineHeight: 1.35,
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
                  <ShapeCanvasVisual
                    element={el}
                    pxPerMm={pxPerMm}
                    assetUrl={el.imageFill?.assetId ? assetUrls[el.imageFill.assetId] : undefined}
                  />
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
    </div>
  );
};

export const PageSheetRenderer = React.memo(PageSheetRendererBase);
