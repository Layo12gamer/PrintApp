import React, { useRef, useState } from 'react';
import { Check, Grid3X3, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  createIdentityWarpGrid,
  WARP_PRESETS,
} from '../lib/motionEcosystemEngine';
import type { PageImageElement, WarpPoint, WarpStudioConfig } from '../types/print';
import { WarpImageView } from './EcosystemRenderers';

interface WarpStudioModalProps {
  element: PageImageElement;
  onApply: (warp: WarpStudioConfig) => void;
  onDisable: () => void;
  onClose: () => void;
}

export const WarpStudioModal: React.FC<WarpStudioModalProps> = ({
  element,
  onApply,
  onDisable,
  onClose,
}) => {
  const initialCols = element.warp?.gridCols ?? 3;
  const initialRows = element.warp?.gridRows ?? 3;
  const [cols, setCols] = useState(initialCols);
  const [rows, setRows] = useState(initialRows);
  const [points, setPoints] = useState<WarpPoint[]>(
    element.warp?.points && element.warp.points.length === initialCols * initialRows
      ? element.warp.points.map((p) => ({ ...p }))
      : createIdentityWarpGrid(initialCols, initialRows)
  );
  const [presetId, setPresetId] = useState<string | undefined>(element.warp?.presetId);
  const [keyframes, setKeyframes] = useState(element.warp?.keyframes ?? []);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const changeGrid = (nextCols: number, nextRows: number) => {
    setCols(nextCols);
    setRows(nextRows);
    setPoints(createIdentityWarpGrid(nextCols, nextRows));
    setPresetId('none');
  };

  const applyPreset = (id: string) => {
    const preset = WARP_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(id);
    setPoints(preset.apply(cols, rows));
  };

  const captureKeyframe = (timeMs: number) => {
    const next = [...keyframes.filter((k) => k.timeMs !== timeMs), {
      id: `wk-${timeMs}`,
      timeMs,
      points: points.map((p) => ({ ...p })),
    }].sort((a, b) => a.timeMs - b.timeMs);
    setKeyframes(next);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragIdx === null || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nx = Math.max(-0.25, Math.min(1.25, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(-0.25, Math.min(1.25, (e.clientY - rect.top) / rect.height));
    setPoints((prev) => prev.map((pt, i) => (i === dragIdx ? { x: nx, y: ny } : pt)));
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
      onPointerMove={handlePointerMove}
      onPointerUp={() => setDragIdx(null)}
    >
      <div className="w-full max-w-4xl rounded-2xl bg-[#0D0E14] text-white border border-[#27293D] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3 border-b border-[#222436] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Grid3X3 className="w-4 h-4 text-blue-400" />
            <div>
              <h3 className="text-sm font-bold leading-tight">WarpStudio — Deformación de malla no destructiva</h3>
              <p className="text-[11px] text-zinc-400">
                Arrastra los nodos de la malla para deformar la imagen. El archivo original nunca se modifica.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex min-h-0">
          {/* Interactive Mesh Board */}
          <div className="flex-1 bg-[#08090D] flex items-center justify-center p-8 overflow-hidden">
            <div
              ref={boardRef}
              className="relative w-[460px] h-[320px] max-w-full border border-white/15 rounded-lg bg-black/40"
            >
              <WarpImageView
                element={element}
                previewPoints={points}
                previewCols={cols}
                previewRows={rows}
              />

              {/* Mesh Grid Lines */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                {Array.from({ length: rows }).map((_, r) =>
                  Array.from({ length: cols - 1 }).map((__, c) => {
                    const a = points[r * cols + c];
                    const b = points[r * cols + c + 1];
                    return (
                      <line
                        key={`h-${r}-${c}`}
                        x1={`${a.x * 100}%`}
                        y1={`${a.y * 100}%`}
                        x2={`${b.x * 100}%`}
                        y2={`${b.y * 100}%`}
                        stroke="#60A5FA"
                        strokeWidth="1.2"
                        strokeOpacity="0.8"
                      />
                    );
                  })
                )}
                {Array.from({ length: cols }).map((_, c) =>
                  Array.from({ length: rows - 1 }).map((__, r) => {
                    const a = points[r * cols + c];
                    const b = points[(r + 1) * cols + c];
                    return (
                      <line
                        key={`v-${r}-${c}`}
                        x1={`${a.x * 100}%`}
                        y1={`${a.y * 100}%`}
                        x2={`${b.x * 100}%`}
                        y2={`${b.y * 100}%`}
                        stroke="#60A5FA"
                        strokeWidth="1.2"
                        strokeOpacity="0.8"
                      />
                    );
                  })
                )}
              </svg>

              {/* Draggable Control Points */}
              {points.map((pt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                    setDragIdx(idx);
                  }}
                  style={{
                    left: `${pt.x * 100}%`,
                    top: `${pt.y * 100}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-500 shadow-md hover:scale-125 transition-transform cursor-grab active:cursor-grabbing"
                />
              ))}
            </div>
          </div>

          {/* Controls */}
          <aside className="w-[240px] border-l border-[#222436] p-4 space-y-5 overflow-y-auto shrink-0">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Malla (Control Grid)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: '2×2', c: 2, r: 2 },
                  { label: '3×3', c: 3, r: 3 },
                  { label: '4×4', c: 4, r: 4 },
                ].map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => changeGrid(g.c, g.r)}
                    className={`h-8 rounded-lg text-xs font-mono font-semibold border cursor-pointer ${
                      cols === g.c && rows === g.r
                        ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                        : 'border-[#2B2E45] bg-[#151722] text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Presets</div>
              <div className="grid grid-cols-2 gap-1.5">
                {WARP_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.id)}
                    className={`h-8 px-2 rounded-lg text-[11px] font-medium border cursor-pointer ${
                      presetId === p.id
                        ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                        : 'border-[#2B2E45] bg-[#151722] text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                Keyframes animados ({keyframes.length})
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => captureKeyframe(0)}
                  className="flex-1 h-7 rounded bg-[#151722] border border-[#2B2E45] text-[10.5px] hover:border-blue-400 cursor-pointer"
                >
                  Capturar 0s
                </button>
                <button
                  type="button"
                  onClick={() => captureKeyframe(1500)}
                  className="flex-1 h-7 rounded bg-[#151722] border border-[#2B2E45] text-[10.5px] hover:border-blue-400 cursor-pointer"
                >
                  Capturar 1.5s
                </button>
              </div>
              {keyframes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setKeyframes([])}
                  className="text-[10.5px] text-rose-400 hover:underline cursor-pointer"
                >
                  Limpiar keyframes
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-[#222436] space-y-2">
              <button
                type="button"
                onClick={() => setPoints(createIdentityWarpGrid(cols, rows))}
                className="w-full h-8 rounded-lg border border-[#2B2E45] text-xs inline-flex items-center justify-center gap-1.5 hover:bg-white/5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restablecer malla
              </button>
              {element.warp?.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    onDisable();
                    onClose();
                  }}
                  className="w-full h-8 rounded-lg border border-rose-800/70 text-rose-300 text-xs hover:bg-rose-950/40 cursor-pointer"
                >
                  Desactivar Warp
                </button>
              )}
            </div>
          </aside>
        </div>

        <div className="px-5 py-3 border-t border-[#222436] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 rounded-lg border border-[#2B2E45] text-xs hover:bg-white/5 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onApply({
                enabled: true,
                gridCols: cols,
                gridRows: rows,
                points,
                presetId,
                keyframes,
              });
              onClose();
            }}
            className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Aplicar deformación
          </button>
        </div>
      </div>
    </div>
  );
};
