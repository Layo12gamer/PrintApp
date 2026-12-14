import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, X } from 'lucide-react';
import { CURSOR_URI } from '../lib/cursors';
import { getAssetObjectUrl } from '../lib/imageUtils';
import type { ImageCropRect, PageImageElement } from '../types/print';

interface CropModalProps {
  element: PageImageElement;
  onConfirm: (crop: ImageCropRect | undefined) => void;
  onClose: () => void;
}

type AspectPreset = 'free' | 'original' | '1:1' | '4:3' | '16:9';

export const CropModal: React.FC<CropModalProps> = ({
  element,
  onConfirm,
  onClose,
}) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [aspect, setAspect] = useState<AspectPreset>('free');

  const initialCrop: ImageCropRect = element.crop ?? {
    xPx: 0,
    yPx: 0,
    widthPx: element.naturalWidthPx,
    heightPx: element.naturalHeightPx,
  };

  const [cropRect, setCropRect] = useState<ImageCropRect>(initialCrop);
  const [showPreview, setShowPreview] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';
    startX: number;
    startY: number;
    startRect: ImageCropRect;
  } | null>(null);

  useEffect(() => {
    let active = true;
    getAssetObjectUrl(element.assetId).then((url) => {
      if (active) setImageUrl(url);
    });
    return () => {
      active = false;
    };
  }, [element.assetId]);

  const targetRatio = useMemo(() => {
    switch (aspect) {
      case '1:1':
        return 1;
      case '4:3':
        return 4 / 3;
      case '16:9':
        return 16 / 9;
      case 'original':
        return element.naturalWidthPx / Math.max(1, element.naturalHeightPx);
      case 'free':
      default:
        return null;
    }
  }, [aspect, element.naturalWidthPx, element.naturalHeightPx]);

  const applyAspectPreset = (preset: AspectPreset) => {
    setAspect(preset);
    if (preset === 'free') return;

    const ratio =
      preset === '1:1'
        ? 1
        : preset === '4:3'
          ? 4 / 3
          : preset === '16:9'
            ? 16 / 9
            : element.naturalWidthPx / Math.max(1, element.naturalHeightPx);

    const cx = cropRect.xPx + cropRect.widthPx / 2;
    const cy = cropRect.yPx + cropRect.heightPx / 2;
    let w = cropRect.widthPx;
    let h = w / ratio;
    if (h > element.naturalHeightPx) {
      h = element.naturalHeightPx;
      w = h * ratio;
    }
    if (w > element.naturalWidthPx) {
      w = element.naturalWidthPx;
      h = w / ratio;
    }
    const x = Math.max(0, Math.min(element.naturalWidthPx - w, cx - w / 2));
    const y = Math.max(0, Math.min(element.naturalHeightPx - h, cy - h / 2));
    setCropRect({
      xPx: Math.round(x),
      yPx: Math.round(y),
      widthPx: Math.max(10, Math.round(w)),
      heightPx: Math.max(10, Math.round(h)),
    });
  };

  const handleResetCrop = () => {
    setAspect('free');
    setCropRect({
      xPx: 0,
      yPx: 0,
      widthPx: element.naturalWidthPx,
      heightPx: element.naturalHeightPx,
    });
  };

  // Display box sizing inside modal
  const maxBoxW = 540;
  const maxBoxH = 380;
  const imgScale = Math.min(
    maxBoxW / element.naturalWidthPx,
    maxBoxH / element.naturalHeightPx
  );
  const dispW = Math.round(element.naturalWidthPx * imgScale);
  const dispH = Math.round(element.naturalHeightPx * imgScale);

  const onPointerDown = (
    e: React.PointerEvent,
    mode: NonNullable<typeof dragStateRef.current>['mode']
  ) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startRect: { ...cropRect },
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    if (!drag) return;

    const dxPx = (e.clientX - drag.startX) / imgScale;
    const dyPx = (e.clientY - drag.startY) / imgScale;
    const s = drag.startRect;
    const natW = element.naturalWidthPx;
    const natH = element.naturalHeightPx;
    const minSize = 20;

    if (drag.mode === 'move') {
      const nx = Math.max(0, Math.min(natW - s.widthPx, s.xPx + dxPx));
      const ny = Math.max(0, Math.min(natH - s.heightPx, s.yPx + dyPx));
      setCropRect({
        ...s,
        xPx: Math.round(nx),
        yPx: Math.round(ny),
      });
      return;
    }

    let left = s.xPx;
    let top = s.yPx;
    let right = s.xPx + s.widthPx;
    let bottom = s.yPx + s.heightPx;

    if (drag.mode.includes('w')) left = Math.max(0, Math.min(right - minSize, s.xPx + dxPx));
    if (drag.mode.includes('e')) right = Math.min(natW, Math.max(left + minSize, s.xPx + s.widthPx + dxPx));
    if (drag.mode.includes('n')) top = Math.max(0, Math.min(bottom - minSize, s.yPx + dyPx));
    if (drag.mode.includes('s')) bottom = Math.min(natH, Math.max(top + minSize, s.yPx + s.heightPx + dyPx));

    let w = right - left;
    let h = bottom - top;

    if (targetRatio) {
      if (drag.mode === 'n' || drag.mode === 's') {
        w = h * targetRatio;
        if (left + w > natW) {
          w = natW - left;
          h = w / targetRatio;
        }
      } else {
        h = w / targetRatio;
        if (top + h > natH) {
          h = natH - top;
          w = h * targetRatio;
        }
      }
    }

    setCropRect({
      xPx: Math.round(left),
      yPx: Math.round(top),
      widthPx: Math.max(minSize, Math.round(w)),
      heightPx: Math.max(minSize, Math.round(h)),
    });
  };

  const onPointerUp = () => {
    dragStateRef.current = null;
  };

  const isFullUnmodified =
    cropRect.xPx === 0 &&
    cropRect.yPx === 0 &&
    cropRect.widthPx === element.naturalWidthPx &&
    cropRect.heightPx === element.naturalHeightPx;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-[#1E40AF] dark:text-blue-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recorte no destructivo — {element.name}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                El archivo original permanece intacto; puedes restablecer el recorte en cualquier momento.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Interactive Crop Area */}
          <div className="md:col-span-2 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center p-4 min-h-[410px]">
            {imageUrl ? (
              <div
                ref={stageRef}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className="relative select-none overflow-hidden shadow-md bg-white"
                style={{
                  width: dispW,
                  height: dispH,
                  cursor: showPreview ? CURSOR_URI.default : CURSOR_URI.crop,
                }}
              >
                <img
                  src={imageUrl}
                  alt={element.name}
                  draggable={false}
                  className="w-full h-full object-fill pointer-events-none"
                />

                {!showPreview && (
                  <>
                    {/* Darkened outer mask */}
                    <div
                      className="absolute inset-0 bg-slate-950/55 pointer-events-none"
                      style={{
                        clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% ${(cropRect.yPx / element.naturalHeightPx) * 100}%, ${(cropRect.xPx / element.naturalWidthPx) * 100}% ${(cropRect.yPx / element.naturalHeightPx) * 100}%, ${(cropRect.xPx / element.naturalWidthPx) * 100}% ${((cropRect.yPx + cropRect.heightPx) / element.naturalHeightPx) * 100}%, ${((cropRect.xPx + cropRect.widthPx) / element.naturalWidthPx) * 100}% ${((cropRect.yPx + cropRect.heightPx) / element.naturalHeightPx) * 100}%, ${((cropRect.xPx + cropRect.widthPx) / element.naturalWidthPx) * 100}% ${(cropRect.yPx / element.naturalHeightPx) * 100}%, 0% ${(cropRect.yPx / element.naturalHeightPx) * 100}%)`,
                      }}
                    />

                    {/* Draggable Crop Box */}
                    <div
                      onPointerDown={(e) => onPointerDown(e, 'move')}
                      className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(30,64,175,0.9)] cursor-move"
                      style={{
                        left: cropRect.xPx * imgScale,
                        top: cropRect.yPx * imgScale,
                        width: cropRect.widthPx * imgScale,
                        height: cropRect.heightPx * imgScale,
                      }}
                    >
                      {/* Rule of thirds guide */}
                      <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                        <div className="border-r border-b border-white/30" />
                        <div className="border-r border-b border-white/30" />
                        <div className="border-b border-white/30" />
                        <div className="border-r border-b border-white/30" />
                        <div className="border-r border-b border-white/30" />
                        <div className="border-b border-white/30" />
                        <div className="border-r border-white/30" />
                        <div className="border-r border-white/30" />
                        <div />
                      </div>

                      {/* Corner & Edge Handles */}
                      {(
                        [
                          { id: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                          { id: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                          { id: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                          { id: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                          { id: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { id: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { id: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' },
                          { id: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
                        ] as const
                      ).map((h) => (
                        <div
                          key={h.id}
                          onPointerDown={(e) => onPointerDown(e, h.id)}
                          className={`absolute w-3 h-3 bg-[#2563EB] border border-white rounded-sm ${h.cls}`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {showPreview && (
                  <div className="absolute inset-0 bg-slate-900 flex items-center justify-center">
                    <div
                      className="overflow-hidden border border-white shadow-lg"
                      style={{
                        width: cropRect.widthPx * imgScale,
                        height: cropRect.heightPx * imgScale,
                      }}
                    >
                      <img
                        src={imageUrl}
                        alt="Vista previa de recorte"
                        style={{
                          width: dispW,
                          height: dispH,
                          maxWidth: 'none',
                          transform: `translate(${-cropRect.xPx * imgScale}px, ${-cropRect.yPx * imgScale}px)`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <span className="text-xs text-slate-500">Cargando imagen original...</span>
            )}
          </div>

          {/* Controls Sidebar */}
          <div className="space-y-4 text-xs">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-2">
                Proporción de recorte
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'free', label: 'Libre' },
                    { id: 'original', label: 'Original' },
                    { id: '1:1', label: '1 : 1' },
                    { id: '4:3', label: '4 : 3' },
                    { id: '16:9', label: '16 : 9' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyAspectPreset(p.id)}
                    className={`h-8 px-2.5 rounded-md border font-medium cursor-pointer ${
                      aspect === p.id
                        ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40 text-[#1E40AF] dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                Medidas exactas (píxeles)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="text-[11px] text-slate-500">Ancho (px)</span>
                  <input
                    type="number"
                    min="20"
                    max={element.naturalWidthPx - cropRect.xPx}
                    value={cropRect.widthPx}
                    onChange={(e) => {
                      const val = Math.max(
                        20,
                        Math.min(
                          element.naturalWidthPx - cropRect.xPx,
                          parseInt(e.target.value, 10) || 20
                        )
                      );
                      setCropRect((r) => ({ ...r, widthPx: val }));
                    }}
                    className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                  />
                </label>
                <label>
                  <span className="text-[11px] text-slate-500">Alto (px)</span>
                  <input
                    type="number"
                    min="20"
                    max={element.naturalHeightPx - cropRect.yPx}
                    value={cropRect.heightPx}
                    onChange={(e) => {
                      const val = Math.max(
                        20,
                        Math.min(
                          element.naturalHeightPx - cropRect.yPx,
                          parseInt(e.target.value, 10) || 20
                        )
                      );
                      setCropRect((r) => ({ ...r, heightPx: val }));
                    }}
                    className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                  />
                </label>
              </div>
              <p className="text-[11px] font-mono tabular-nums text-slate-500">
                Original: {element.naturalWidthPx} × {element.naturalHeightPx} px
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={showPreview}
                  onChange={(e) => setShowPreview(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Previsualizar recorte antes de confirmar</span>
              </label>

              <button
                type="button"
                onClick={handleResetCrop}
                className="w-full h-8 px-3 rounded-md border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer recorte</span>
              </button>
            </div>

            <div className="pt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() =>
                  onConfirm(isFullUnmodified ? undefined : cropRect)
                }
                className="h-9 px-4 rounded-lg layco-accent-btn font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Aplicar recorte</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
