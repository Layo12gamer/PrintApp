import React, { useEffect, useMemo, useRef } from 'react';
import { Type } from 'lucide-react';
import { createInitialElementForPage } from '../lib/imageUtils';
import { usePendulumPhysics } from '../lib/pendulumDrag';
import type { ActiveStudioDrag } from '../lib/studioDrag';
import {
  isCuadroShape,
  isMarcoShape,
  SHAPE_CATALOG,
  VECTOR_ICONS,
} from '../lib/vectorLibrary';
import type {
  ImageAsset,
  PageDocument,
  SavedCustomAsset,
  ShapeKind,
} from '../types/print';

interface StudioDragOverlayProps {
  drag: ActiveStudioDrag | null;
  activePage: PageDocument;
  assets: ImageAsset[];
  customAssets: SavedCustomAsset[];
  accentColor: string;
  drawingColor: string;
  wobbleEnabled: boolean;
  wobbleStrength: number;
}

function getShapeDimensionsMm(shapeType: ShapeKind): { w: number; h: number } {
  const def = SHAPE_CATALOG.find((s) => s.shapeType === shapeType);
  const isLine = Boolean(def?.isLineLike);
  const isMarco = isMarcoShape(shapeType);
  const isCuadro = isCuadroShape(shapeType);
  const isSq =
    shapeType === 'square' || shapeType === 'circle' || shapeType === 'star';

  const w = isLine
    ? 90
    : isMarco
      ? shapeType === 'marco-polaroid'
        ? 54
        : 68
      : isCuadro
        ? shapeType === 'cuadro-polaroid'
          ? 54
          : 52
        : isSq
          ? 44
          : 56;
  const h = isLine
    ? 8
    : isMarco
      ? shapeType === 'marco-polaroid'
        ? 66
        : 52
      : isCuadro
        ? shapeType === 'cuadro-polaroid'
          ? 66
          : 52
        : isSq
          ? 44
          : 38;
  return { w, h };
}

export const StudioDragOverlay: React.FC<StudioDragOverlayProps> = ({
  drag,
  activePage,
  assets,
  customAssets,
  accentColor,
  drawingColor,
  wobbleEnabled,
  wobbleStrength,
}) => {
  const pendulumInnerRef = useRef<HTMLDivElement | null>(null);
  const { beginDrag, feedPointerMove, endDrag } = usePendulumPhysics({
    enabled: wobbleEnabled,
    strength: wobbleStrength,
    maxAngle: 28,
    sensitivity: 0.72,
  });

  useEffect(() => {
    if (!drag) {
      endDrag();
      return;
    }
    beginDrag(pendulumInnerRef.current, drag.startX);
    return () => {
      endDrag();
    };
  }, [drag?.id, beginDrag, endDrag]);

  useEffect(() => {
    if (!drag) return;
    feedPointerMove(drag.clientX);
  }, [drag?.clientX, drag, feedPointerMove]);

  const sheetSpec = useMemo(() => {
    if (!drag || !drag.sheetHit) return null;
    const { payload, visual } = drag;
    const scale = drag.sheetHit.zoomScale;

    if (payload.kind === 'asset-image') {
      if (drag.sheetHit.matchedCuadro) {
        const c = drag.sheetHit.matchedCuadro;
        return {
          widthMm: c.widthMm,
          heightMm: c.heightMm,
          widthPx: Math.max(44, Math.round(c.widthMm * scale)),
          heightPx: Math.max(44, Math.round(c.heightMm * scale)),
          snappedToCuadro: true,
        };
      }
      const asset = assets.find((a) => a.id === payload.assetId);
      let wMm = visual.widthMm ?? 70;
      let hMm = visual.heightMm ?? 55;
      if (asset) {
        const est = createInitialElementForPage(asset, activePage, 0);
        wMm = est.widthMm;
        hMm = est.heightMm;
      }
      return {
        widthMm: wMm,
        heightMm: hMm,
        widthPx: Math.max(54, Math.round(wMm * scale)),
        heightPx: Math.max(44, Math.round(hMm * scale)),
        snappedToCuadro: false,
      };
    }

    if (payload.kind === 'shape' && payload.shapeType) {
      const dims = getShapeDimensionsMm(payload.shapeType);
      return {
        widthMm: dims.w,
        heightMm: dims.h,
        widthPx: Math.max(36, Math.round(dims.w * scale)),
        heightPx: Math.max(18, Math.round(dims.h * scale)),
        snappedToCuadro: false,
      };
    }

    if (payload.kind === 'custom-asset' && payload.customAssetId) {
      const cAsset = customAssets.find((c) => c.id === payload.customAssetId);
      const wMm = cAsset?.element.widthMm ?? visual.widthMm ?? 52;
      const hMm = cAsset?.element.heightMm ?? visual.heightMm ?? 40;
      return {
        widthMm: wMm,
        heightMm: hMm,
        widthPx: Math.max(40, Math.round(wMm * scale)),
        heightPx: Math.max(32, Math.round(hMm * scale)),
        snappedToCuadro: false,
      };
    }

    if (payload.kind === 'icon') {
      return {
        widthMm: 26,
        heightMm: 26,
        widthPx: Math.max(34, Math.round(26 * scale)),
        heightPx: Math.max(34, Math.round(26 * scale)),
        snappedToCuadro: false,
      };
    }

    if (payload.kind === 'text-box' || (payload.kind === 'tool' && payload.tool === 'text')) {
      const wMm = Math.min(110, Math.max(40, activePage.widthMm * 0.45));
      const hMm = 26;
      return {
        widthMm: wMm,
        heightMm: hMm,
        widthPx: Math.max(96, Math.round(wMm * scale)),
        heightPx: Math.max(44, Math.round(hMm * scale)),
        snappedToCuadro: false,
      };
    }

    if (payload.kind === 'text-preset') {
      const wMm =
        payload.presetId === 'pill-badge'
          ? 58
          : payload.presetId === 'info-card'
            ? 94
            : 112;
      const hMm =
        payload.presetId === 'pill-badge'
          ? 14
          : payload.presetId === 'info-card'
            ? 38
            : 28;
      return {
        widthMm: wMm,
        heightMm: hMm,
        widthPx: Math.max(90, Math.round(wMm * scale)),
        heightPx: Math.max(34, Math.round(hMm * scale)),
        snappedToCuadro: false,
      };
    }

    return null;
  }, [drag, assets, customAssets, activePage]);

  if (!drag) return null;

  const isOverSheet = Boolean(drag.sheetHit);
  const { payload, visual } = drag;

  // Keep super-large images within comfortable screen bounds only when needed, preserving aspect ratio
  let previewW = sheetSpec?.widthPx ?? 132;
  let previewH = sheetSpec?.heightPx ?? 56;
  if (isOverSheet && sheetSpec) {
    const maxPreviewW = Math.min(window.innerWidth * 0.42, 420);
    const maxPreviewH = Math.min(window.innerHeight * 0.46, 460);
    const clampRatio = Math.min(1, maxPreviewW / previewW, maxPreviewH / previewH);
    previewW = Math.max(28, Math.round(previewW * clampRatio));
    previewH = Math.max(18, Math.round(previewH * clampRatio));
  }

  const shapeDef =
    payload.kind === 'shape' && payload.shapeType
      ? SHAPE_CATALOG.find((s) => s.shapeType === payload.shapeType)
      : undefined;
  const svgIconDef =
    payload.kind === 'icon' && payload.iconKind === 'svg' && payload.iconKey
      ? VECTOR_ICONS.find((ic) => ic.key === payload.iconKey)
      : undefined;

  const anchorLeft =
    isOverSheet && drag.sheetHit?.matchedCuadro
      ? drag.sheetHit.sheetLeftPx +
        drag.sheetHit.matchedCuadro.centerXMm * drag.sheetHit.zoomScale
      : drag.clientX;
  const anchorTop =
    isOverSheet && drag.sheetHit?.matchedCuadro
      ? drag.sheetHit.sheetTopPx +
        drag.sheetHit.matchedCuadro.centerYMm * drag.sheetHit.zoomScale
      : drag.clientY;

  return (
    <div
      className="fixed inset-0 z-[240] pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      <div
        style={{
          left: anchorLeft,
          top: anchorTop,
          transform: isOverSheet
            ? 'translate(-50%, -50%)'
            : 'translate(-50%, -14%)',
          transition:
            drag.sheetHit?.matchedCuadro
              ? 'left 110ms ease-out, top 110ms ease-out, transform 180ms cubic-bezier(0.22,1,0.36,1)'
              : 'transform 180ms cubic-bezier(0.22,1,0.36,1)',
        }}
        className="fixed will-change-transform"
      >
        <div
          ref={pendulumInnerRef}
          style={{
            transformOrigin: '50% 8%',
            width: isOverSheet && sheetSpec ? previewW : undefined,
            height: isOverSheet && sheetSpec ? previewH : undefined,
          }}
          className={
            isOverSheet && sheetSpec
              ? 'relative transition-[width,height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
              : 'relative transition-all duration-150'
          }
        >
          {/* MODE 1: OUTSIDE SHEET (Panels / workspace) -> Normal compact panel card */}
          {(!isOverSheet || !sheetSpec) && (
            <div className="min-w-[116px] max-w-[176px] rounded-xl border border-[var(--layco-accent-border)] bg-white/95 dark:bg-[#13101D]/95 shadow-[0_14px_30px_-8px_rgba(0,0,0,0.45)] backdrop-blur-md p-2 flex items-center gap-2">
              {visual.thumbUrl ? (
                <img
                  src={visual.thumbUrl}
                  alt={visual.label}
                  className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0"
                />
              ) : shapeDef ? (
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 32 32"
                    className="w-6 h-6"
                    fill={
                      shapeDef.isLineLike || isMarcoShape(shapeDef.shapeType)
                        ? 'none'
                        : 'var(--layco-accent-soft)'
                    }
                    stroke={accentColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {shapeDef.previewSvgPaths.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </svg>
                </div>
              ) : svgIconDef ? (
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center shrink-0">
                  <svg
                    viewBox={svgIconDef.viewBox ?? '0 0 24 24'}
                    className="w-5 h-5"
                    fill="none"
                    stroke={accentColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {svgIconDef.paths.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </svg>
                </div>
              ) : payload.kind === 'icon' && payload.iconKey ? (
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center text-lg shrink-0">
                  {payload.iconKey}
                </div>
              ) : (
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ background: 'var(--layco-accent-bg)' }}
                >
                  <Type className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                  {visual.label}
                </p>
                <p className="text-[9.5px] text-slate-500 dark:text-zinc-400 truncate">
                  Lleva a la hoja
                </p>
              </div>
            </div>
          )}

          {/* MODE 2: INSIDE SHEET -> Live scaled object visualization */}
          {isOverSheet && sheetSpec && (
            <div className="w-full h-full relative">
              {/* Coordinate & size micro-label floating above grab anchor */}
              {drag.sheetHit && (
                <div
                  style={{
                    backgroundColor: 'rgba(11, 11, 15, 0.9)',
                    borderColor: accentColor,
                  }}
                  className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md border text-[10px] font-mono tabular-nums text-white shadow-lg whitespace-nowrap"
                >
                  {sheetSpec.snappedToCuadro
                    ? 'Soltar en cuadro'
                    : `${Math.round(sheetSpec.widthMm)}×${Math.round(sheetSpec.heightMm)} mm · X ${drag.sheetHit.xMm.toFixed(0)} Y ${drag.sheetHit.yMm.toFixed(0)}`}
                </div>
              )}

              {/* Asset photo visualization */}
              {payload.kind === 'asset-image' && visual.thumbUrl && (
                <div
                  className="w-full h-full rounded-sm overflow-hidden shadow-2xl ring-2 bg-white/75"
                  style={{
                    borderColor: accentColor,
                    boxShadow: `0 18px 36px -12px rgba(0,0,0,0.45), 0 0 0 2px ${accentColor}`,
                  }}
                >
                  <img
                    src={visual.thumbUrl}
                    alt={visual.label}
                    className={`w-full h-full ${
                      sheetSpec.snappedToCuadro ? 'object-cover' : 'object-contain'
                    } opacity-90`}
                  />
                </div>
              )}

              {/* Vector shape visualization */}
              {payload.kind === 'shape' && shapeDef && (
                <div className="w-full h-full flex items-center justify-center drop-shadow-[0_12px_20px_rgba(0,0,0,0.28)]">
                  <svg
                    viewBox="0 0 32 32"
                    preserveAspectRatio="none"
                    className="w-full h-full overflow-visible opacity-90"
                    fill={
                      shapeDef.isLineLike || isMarcoShape(shapeDef.shapeType)
                        ? 'none'
                        : isCuadroShape(shapeDef.shapeType)
                          ? 'rgba(186, 230, 253, 0.65)'
                          : `${accentColor}D8`
                    }
                    stroke={
                      shapeDef.isLineLike
                        ? drawingColor || accentColor
                        : isMarcoShape(shapeDef.shapeType)
                          ? accentColor
                          : '#1E293B'
                    }
                    strokeWidth={shapeDef.isLineLike ? '2.4' : '1.4'}
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={shapeDef.previewDashed ? '4 3' : undefined}
                  >
                    {shapeDef.previewSvgPaths.map((d, idx) => (
                      <path key={idx} d={d} />
                    ))}
                  </svg>
                </div>
              )}

              {/* Custom saved shape / drawing visualization */}
              {payload.kind === 'custom-asset' && (
                <div
                  className="w-full h-full flex items-center justify-center rounded-md border border-dashed bg-white/40 backdrop-blur-[1px] shadow-xl"
                  style={{ borderColor: accentColor }}
                >
                  <svg
                    viewBox={visual.previewViewBox || '0 0 32 32'}
                    className="w-full h-full p-1 opacity-90"
                  >
                    <path
                      d={visual.previewSvgPath || 'M4 6 H28 V26 H4 Z'}
                      fill={visual.fillColor || 'none'}
                      stroke={visual.strokeColor || accentColor}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}

              {/* Icon or Emoji visualization */}
              {payload.kind === 'icon' && (
                <div className="w-full h-full flex items-center justify-center drop-shadow-[0_10px_18px_rgba(0,0,0,0.28)]">
                  {svgIconDef ? (
                    <svg
                      viewBox={svgIconDef.viewBox ?? '0 0 24 24'}
                      className="w-full h-full opacity-90"
                      fill="none"
                      stroke={accentColor}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {svgIconDef.paths.map((d, idx) => (
                        <path key={idx} d={d} />
                      ))}
                    </svg>
                  ) : (
                    <span
                      style={{
                        fontSize: Math.max(20, Math.round(previewH * 0.78)),
                        lineHeight: 1,
                      }}
                    >
                      {payload.iconKey}
                    </span>
                  )}
                </div>
              )}

              {/* Text box or Text preset visualization */}
              {(payload.kind === 'text-box' ||
                payload.kind === 'text-preset' ||
                (payload.kind === 'tool' && payload.tool === 'text')) && (
                <div
                  style={{
                    borderColor: accentColor,
                    background:
                      payload.presetId === 'banner-title'
                        ? 'var(--layco-accent-bg)'
                        : 'rgba(255, 255, 255, 0.92)',
                  }}
                  className={`w-full h-full rounded-md border-2 border-dashed shadow-xl px-3 py-2 flex flex-col justify-center overflow-hidden ${
                    payload.presetId === 'banner-title'
                      ? 'text-white'
                      : 'text-slate-800'
                  }`}
                >
                  <p className="text-xs font-bold truncate">
                    {visual.label}
                  </p>
                  <p className="text-[10px] opacity-75 truncate">
                    {visual.subtitle || 'Haz clic para escribir aquí...'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
