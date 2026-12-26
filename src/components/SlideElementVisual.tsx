import React, { useEffect, useState } from 'react';
import { buildCssFilterString } from '../lib/imageUtils';
import { applyDataFlowToChart, resolveDataFlowTemplateText, type DataFlowEvaluationResult } from '../lib/dataFlowEngine';
import { sanitizePresentationHtml } from '../lib/presentationTextHelpers';
import {
  drawVectorNodesPathOnCtx,
  normalizeCornerRadiiMm,
  renderCompleteShapeOnCtx,
  resolveCanvasFill,
  VECTOR_ICONS,
} from '../lib/vectorLibrary';
import {
  isAudioElement,
  isChartElement,
  isDrawingElement,
  isIconElement,
  isImageElement,
  isInfographicElement,
  isShapeElement,
  isTextElement,
  isVideoElement,
  type FillStyle,
  type PageChartElement,
  type PageDrawingElement,
  type PageElement,
  type PageImageElement,
  type PageShapeElement,
  type PrintProject,
} from '../types/print';
import {
  AudioElementView,
  ChartElementView,
  InfographicElementView,
  VideoElementView,
} from './ChartInfographicElement';
import { WarpImageView } from './EcosystemRenderers';

export const CANONICAL_PX_PER_MM = 96 / 25.4;
export const CANONICAL_PT_TO_PX = 96 / 72;

export function buildPageBackgroundCss(fill?: FillStyle): string {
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

export const ShapeCanvasVisual: React.FC<{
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

export const DrawingCanvasVisual: React.FC<{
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

export const CroppedImageVisual: React.FC<{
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

export interface SlideElementVisualProps {
  element: PageElement;
  project?: PrintProject;
  pageId: string;
  pxPerMm: number;
  ptToPx?: number;
  assetUrls: Record<string, string>;
  resolvedDataFlow: DataFlowEvaluationResult;
  playbackTimeMs?: number | null;
  animProgress?: number;
  progressOverride?: number;
  isPresenting?: boolean;
  morphFromElement?: PageChartElement;
  morphProgress?: number;
  focusRevealStage?: number;
  onChartSegmentContextMenu?: (categoryIndex: number, label: string, e: React.MouseEvent) => void;
}

/**
 * Single source of truth for rendering every slide/page element identically across
 * the main editor canvas, slide thumbnails, template gallery previews, and presentation mode.
 */
export const SlideElementVisual: React.FC<SlideElementVisualProps> = ({
  element: el,
  project,
  pageId,
  pxPerMm,
  ptToPx = CANONICAL_PT_TO_PX,
  assetUrls,
  resolvedDataFlow,
  playbackTimeMs = null,
  animProgress = 1,
  progressOverride,
  isPresenting = false,
  morphFromElement,
  morphProgress = 1,
  focusRevealStage,
  onChartSegmentContextMenu,
}) => {
  if (isImageElement(el)) {
    const src = assetUrls[el.assetId];
    const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
    return (
      <div
        className="w-full h-full overflow-hidden"
        style={{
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
        {el.warp?.enabled ? (
          <WarpImageView element={el} timeMs={playbackTimeMs} />
        ) : src ? (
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
    const sanitizedHtml = sanitizePresentationHtml(el.html);
    const resolvedHtml = resolveDataFlowTemplateText(sanitizedHtml, resolvedDataFlow);
    const marginTopAuto =
      el.verticalAlign === 'middle' || el.verticalAlign === 'bottom' ? 'auto' : undefined;
    const marginBottomAuto = el.verticalAlign === 'middle' ? 'auto' : undefined;

    return (
      <div
        className="w-full h-full overflow-hidden flex flex-col"
        style={{
          padding: `${(el.paddingMm ?? 2) * pxPerMm}px`,
          backgroundColor: el.backgroundColor || 'transparent',
          borderRadius: `${radii.tl * pxPerMm}px ${radii.tr * pxPerMm}px ${radii.br * pxPerMm}px ${radii.bl * pxPerMm}px`,
          border:
            el.border?.enabled && el.border.widthMm > 0
              ? `${Math.max(1, el.border.widthMm * pxPerMm)}px ${el.border.style} ${el.border.color}`
              : undefined,
          color: '#0F172A',
          fontFamily: "'DM Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
          fontSize: `${12 * ptToPx}px`,
          lineHeight: 1.35,
        }}
      >
        <div
          className="layco-richtext-content w-full min-h-0"
          style={{
            marginTop: marginTopAuto,
            marginBottom: marginBottomAuto,
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
          }}
          dangerouslySetInnerHTML={{ __html: resolvedHtml }}
        />
      </div>
    );
  }

  if (isShapeElement(el)) {
    return (
      <ShapeCanvasVisual
        element={el}
        pxPerMm={pxPerMm}
        assetUrl={el.imageFill?.assetId ? assetUrls[el.imageFill.assetId] : undefined}
      />
    );
  }

  if (isIconElement(el)) {
    const def = el.iconKind === 'svg' ? VECTOR_ICONS.find((ic) => ic.key === el.iconKey) : undefined;
    const iconColor = el.fill?.color || el.color || '#6D28D9';
    const wPx = el.widthMm * pxPerMm;
    const hPx = el.heightMm * pxPerMm;
    if (el.iconKind === 'svg' && def) {
      return (
        <svg
          viewBox={def.viewBox ?? '0 0 24 24'}
          className="w-full h-full pointer-events-none"
          fill="none"
          stroke={iconColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {def.paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
      );
    }
    return (
      <div
        className="w-full h-full flex items-center justify-center pointer-events-none"
        style={{ fontSize: `${Math.max(8, Math.min(wPx, hPx) * 0.78)}px`, color: iconColor }}
      >
        {el.iconKey}
      </div>
    );
  }

  if (isDrawingElement(el)) {
    return <DrawingCanvasVisual element={el} pxPerMm={pxPerMm} />;
  }

  if (isChartElement(el)) {
    const syncedChart = applyDataFlowToChart(el, project?.presentationSettings?.dataFlow, pageId);
    return (
      <ChartElementView
        element={syncedChart}
        progress={progressOverride ?? animProgress}
        morphFromElement={el.morphData?.enabled ? morphFromElement : undefined}
        morphProgress={morphProgress}
        revealStage={focusRevealStage}
        onSegmentContextMenu={onChartSegmentContextMenu}
      />
    );
  }

  if (isInfographicElement(el)) {
    return <InfographicElementView element={el} progress={animProgress} />;
  }

  if (isVideoElement(el)) {
    return <VideoElementView element={el} isPresenting={isPresenting} />;
  }

  if (isAudioElement(el)) {
    return <AudioElementView element={el} />;
  }

  return null;
};
