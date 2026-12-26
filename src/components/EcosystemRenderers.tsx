import React, { useEffect, useRef } from 'react';
import { getImageAsset } from '../lib/db';
import type { DataFlowEvaluationResult } from '../lib/dataFlowEngine';
import { evaluateWarpMeshPoints } from '../lib/motionEcosystemEngine';
import type {
  PageDocument,
  PageImageElement,
  SmartCalloutConfig,
  WarpPoint,
} from '../types/print';

/**
 * Non-destructive Canvas 2D triangular mesh warp renderer for WarpStudio images.
 * Original asset in IndexedDB is never altered.
 */
export const WarpImageView: React.FC<{
  element: PageImageElement;
  timeMs?: number | null;
  previewPoints?: WarpPoint[];
  previewCols?: number;
  previewRows?: number;
  className?: string;
}> = ({ element, timeMs = null, previewPoints, previewCols, previewRows, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const drawMesh = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const warp = element.warp;
    const cols = previewCols ?? warp?.gridCols ?? 2;
    const rows = previewRows ?? warp?.gridRows ?? 2;
    const pts = previewPoints ?? (warp?.enabled ? evaluateWarpMeshPoints(warp, timeMs) : null);

    if (!pts || pts.length < cols * rows) {
      ctx.drawImage(img, 0, 0, w, h);
      return;
    }

    const drawTriangle = (
      sx0: number, sy0: number, sx1: number, sy1: number, sx2: number, sy2: number,
      dx0: number, dy0: number, dx1: number, dy1: number, dx2: number, dy2: number
    ) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(dx0, dy0);
      ctx.lineTo(dx1, dy1);
      ctx.lineTo(dx2, dy2);
      ctx.closePath();
      ctx.clip();

      const denom = sx0 * (sy2 - sy1) - sx1 * sy2 + sx2 * sy1 + (sx1 - sx2) * sy0;
      if (Math.abs(denom) < 0.0001) {
        ctx.restore();
        return;
      }
      const m11 = -(sy0 * (dx2 - dx1) - sy1 * dx2 + sy2 * dx1 + (sy1 - sy2) * dx0) / denom;
      const m12 = (sy1 * dy2 + sy0 * (dy1 - dy2) - sy2 * dy1 + (sy2 - sy1) * dy0) / denom;
      const m21 = (sx0 * (dx2 - dx1) - sx1 * dx2 + sx2 * dx1 + (sx1 - sx2) * dx0) / denom;
      const m22 = -(sx1 * dy2 + sx0 * (dy1 - dy2) - sx2 * dy1 + (sx2 - sx1) * dy0) / denom;
      const dx = (sx0 * (sy2 * dx1 - sy1 * dx2) + sy0 * (sx1 * dx2 - sx2 * dx1) + (sx2 * sy1 - sx1 * sy2) * dx0) / denom;
      const dy = (sx0 * (sy2 * dy1 - sy1 * dy2) + sy0 * (sx1 * dy2 - sx2 * dy1) + (sx2 * sy1 - sx1 * sy2) * dy0) / denom;

      ctx.transform(m11, m12, m21, m22, dx, dy);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    };

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const i00 = r * cols + c;
        const i10 = r * cols + c + 1;
        const i01 = (r + 1) * cols + c;
        const i11 = (r + 1) * cols + c + 1;

        const u0 = (c / (cols - 1)) * iw;
        const u1 = ((c + 1) / (cols - 1)) * iw;
        const v0 = (r / (rows - 1)) * ih;
        const v1 = ((r + 1) / (rows - 1)) * ih;

        const p00 = pts[i00];
        const p10 = pts[i10];
        const p01 = pts[i01];
        const p11 = pts[i11];

        drawTriangle(u0, v0, u1, v0, u1, v1, p00.x * w, p00.y * h, p10.x * w, p10.y * h, p11.x * w, p11.y * h);
        drawTriangle(u0, v0, u1, v1, u0, v1, p00.x * w, p00.y * h, p11.x * w, p11.y * h, p01.x * w, p01.y * h);
      }
    }
  };

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;
    const load = async () => {
      if (!element.assetId) return;
      const asset = await getImageAsset(element.assetId);
      if (!asset || !active) return;
      objUrl = URL.createObjectURL(asset.blob);
      const img = new Image();
      img.onload = () => {
        if (!active) return;
        imgRef.current = img;
        drawMesh();
      };
      img.src = objUrl;
    };
    load();
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [element.assetId]);

  useEffect(() => {
    drawMesh();
  }, [element.warp, timeMs, previewPoints, previewCols, previewRows]);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={480}
      className={`w-full h-full pointer-events-none ${className}`}
    />
  );
};

/**
 * Dynamic SmartCallout connector overlay anchored to elements or DataFlow variables.
 * Automatically tracks moved targets and displays live formatted DataFlow values.
 */
export const SmartCalloutLayer: React.FC<{
  slide: PageDocument;
  pxPerMm: number;
  resolvedDataFlow: DataFlowEvaluationResult;
}> = ({ slide, pxPerMm, resolvedDataFlow }) => {
  const callouts = slide.elements
    .filter((el) => el.visible !== false && el.smartCallout?.enabled)
    .map((el) => ({ host: el, cfg: el.smartCallout as SmartCalloutConfig }));

  if (callouts.length === 0) return null;

  const wPx = slide.widthMm * pxPerMm;
  const hPx = slide.heightMm * pxPerMm;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible z-30">
      <svg width={wPx} height={hPx} className="absolute inset-0 overflow-visible">
        <defs>
          {callouts.map(({ host, cfg }) => (
            <marker
              key={host.id}
              id={`callout-arrow-${host.id}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill={cfg.accentColor || '#2563EB'} />
            </marker>
          ))}
        </defs>
        {callouts.map(({ host, cfg }) => {
          const target = slide.elements.find((e) => e.id === cfg.targetElementId) ?? host;
          const tx = target.centerXMm * pxPerMm;
          const ty = target.centerYMm * pxPerMm;
          let bx = (target.centerXMm + cfg.offsetXMm) * pxPerMm;
          let by = (target.centerYMm + cfg.offsetYMm) * pxPerMm;

          if (cfg.autoAvoid) {
            bx = Math.max(70, Math.min(wPx - 70, bx));
            by = Math.max(32, Math.min(hPx - 32, by));
          }

          let pathD = `M ${bx} ${by} L ${tx} ${ty}`;
          if (cfg.connectorStyle === 'curved') {
            const cx = (bx + tx) / 2;
            const cy = by;
            pathD = `M ${bx} ${by} Q ${cx} ${cy} ${tx} ${ty}`;
          } else if (cfg.connectorStyle === 'elbow') {
            pathD = `M ${bx} ${by} L ${bx} ${ty} L ${tx} ${ty}`;
          }

          return (
            <path
              key={host.id}
              d={pathD}
              fill="none"
              stroke={cfg.accentColor || '#2563EB'}
              strokeWidth="2"
              strokeDasharray="4 3"
              markerEnd={cfg.showArrow ? `url(#callout-arrow-${host.id})` : undefined}
            />
          );
        })}
      </svg>

      {callouts.map(({ host, cfg }) => {
        const target = slide.elements.find((e) => e.id === cfg.targetElementId) ?? host;
        let bx = (target.centerXMm + cfg.offsetXMm) * pxPerMm;
        let by = (target.centerYMm + cfg.offsetYMm) * pxPerMm;
        if (cfg.autoAvoid) {
          bx = Math.max(70, Math.min(wPx - 70, bx));
          by = Math.max(32, Math.min(hPx - 32, by));
        }
        const liveVar = cfg.variableId ? resolvedDataFlow.variablesById[cfg.variableId] : undefined;
        return (
          <div
            key={host.id}
            style={{
              left: bx,
              top: by,
              transform: 'translate(-50%, -50%)',
              borderColor: cfg.accentColor || '#2563EB',
            }}
            className="absolute max-w-[190px] px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-[#12131C]/95 border shadow-lg text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-900 dark:text-white truncate">
                {cfg.label}
              </span>
              {liveVar && (
                <span
                  className="text-[10px] font-mono font-bold tabular-nums shrink-0"
                  style={{ color: cfg.accentColor || '#2563EB' }}
                >
                  {liveVar.formatted}
                </span>
              )}
            </div>
            {cfg.body && (
              <div className="text-[9.5px] text-slate-600 dark:text-zinc-300 leading-snug mt-0.5">
                {cfg.body}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
