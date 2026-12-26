import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Film,
  Pause,
  Play,
  Plus,
  SkipBack,
  Trash2,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  computeSlideDurationMs,
  createAnimationFromPreset,
  MOTION_PRESETS,
} from '../lib/motionEngine';
import type { ElementAnimation, PageDocument, PageElement } from '../types/print';

interface MotionTimelineDockProps {
  slide: PageDocument;
  selectedElementId?: string | null;
  fps: 24 | 30 | 60;
  currentTimeMs: number | null;
  onChangeTimeMs: (ms: number | null) => void;
  onChangeFps: (fps: 24 | 30 | 60) => void;
  onSelectElement: (id: string) => void;
  onUpdateElementAnimations: (elementId: string, animations: ElementAnimation[]) => void;
}

export const MotionTimelineDock: React.FC<MotionTimelineDockProps> = ({
  slide,
  selectedElementId,
  fps,
  currentTimeMs,
  onChangeTimeMs,
  onChangeFps,
  onSelectElement,
  onUpdateElementAnimations,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [pxPerSec, setPxPerSec] = useState(110);
  const [dragState, setDragState] = useState<{
    elementId: string;
    animId: string;
    mode: 'move' | 'resize-right';
    startX: number;
    origStart: number;
    origDur: number;
  } | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  const totalMs = useMemo(() => computeSlideDurationMs(slide), [slide]);
  const trackWidthPx = Math.max(540, Math.round((totalMs / 1000) * pxPerSec));
  const playheadMs = currentTimeMs ?? 0;

  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    lastTsRef.current = performance.now();
    const tick = (now: number) => {
      const dt = now - lastTsRef.current;
      lastTsRef.current = now;
      const next = (currentTimeMs ?? 0) + dt;
      if (next >= totalMs) {
        onChangeTimeMs(null);
        setPlaying(false);
        return;
      }
      onChangeTimeMs(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, currentTimeMs, totalMs, onChangeTimeMs]);

  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - dragState.startX;
      const dMs = (dx / pxPerSec) * 1000;
      const el = slide.elements.find((x) => x.id === dragState.elementId);
      if (!el) return;
      const next = (el.animations ?? []).map((a) => {
        if (a.id !== dragState.animId) return a;
        if (dragState.mode === 'move') {
          return { ...a, startMs: Math.max(0, Math.round((dragState.origStart + dMs) / 50) * 50) };
        }
        return { ...a, durationMs: Math.max(120, Math.round((dragState.origDur + dMs) / 50) * 50) };
      });
      onUpdateElementAnimations(dragState.elementId, next);
    };
    const onUp = () => setDragState(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragState, pxPerSec, slide.elements, onUpdateElementAnimations]);

  const addQuickAnimation = (el: PageElement) => {
    const preset = MOTION_PRESETS[0];
    const anim = createAnimationFromPreset(preset, Math.round(playheadMs / 50) * 50);
    onUpdateElementAnimations(el.id, [...(el.animations ?? []), anim]);
  };

  const removeAnimation = (el: PageElement, animId: string) => {
    onUpdateElementAnimations(
      el.id,
      (el.animations ?? []).filter((a) => a.id !== animId)
    );
  };

  const secondMarks = Math.ceil(totalMs / 1000);

  return (
    <div className="shrink-0 border-t border-slate-200 dark:border-[#242334] bg-white dark:bg-[#0D0D14] select-none flex flex-col">
      {/* Compact control bar */}
      <div className="h-9 px-3 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E1E2B]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-zinc-200 hover:text-blue-600 cursor-pointer"
          >
            <Film className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Línea de tiempo Motion</span>
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-[#262538] mx-1" />

          <button
            type="button"
            title="Volver a vista estática de edición"
            onClick={() => {
              setPlaying(false);
              onChangeTimeMs(null);
            }}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1B1B27] text-slate-600 dark:text-zinc-300 cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={playing ? 'Pausar' : 'Reproducir'}
            onClick={() => {
              if (!playing && (currentTimeMs == null || currentTimeMs >= totalMs)) {
                onChangeTimeMs(0);
              }
              setPlaying((p) => !p);
            }}
            className="h-6 px-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-white" />}
            <span>{playing ? 'Pausa' : 'Reproducir'}</span>
          </button>
          {currentTimeMs != null && (
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onChangeTimeMs(null);
              }}
              className="px-2 py-0.5 rounded text-[10px] font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1B1B27] cursor-pointer"
            >
              Ver estado final
            </button>
          )}
          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-zinc-400">
            {(playheadMs / 1000).toFixed(2)}s / {(totalMs / 1000).toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={fps}
            onChange={(e) => onChangeFps(Number(e.target.value) as 24 | 30 | 60)}
            className="h-6 px-1.5 rounded border border-slate-200 dark:border-[#2A293B] bg-slate-50 dark:bg-[#151520] text-[10px] font-mono cursor-pointer"
            title="Fotogramas por segundo"
          >
            <option value={24}>24 fps</option>
            <option value={30}>30 fps</option>
            <option value={60}>60 fps</option>
          </select>
          <button
            type="button"
            onClick={() => setPxPerSec((z) => Math.max(60, z - 20))}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1B1B27] text-slate-500 cursor-pointer"
            title="Reducir zoom de tiempo"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPxPerSec((z) => Math.min(260, z + 20))}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1B1B27] text-slate-500 cursor-pointer"
            title="Ampliar zoom de tiempo"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable tracks body */}
      {expanded && (
        <div className="h-[188px] flex overflow-hidden">
          {/* Left element names column */}
          <div className="w-[196px] shrink-0 border-r border-slate-200 dark:border-[#222130] overflow-y-auto bg-slate-50/70 dark:bg-[#0A0A10]">
            <div className="h-6 px-2.5 border-b border-slate-200 dark:border-[#222130] flex items-center text-[10px] font-semibold text-slate-400">
              Capas y pistas
            </div>
            {slide.elements.map((el) => {
              const selected = el.id === selectedElementId;
              const isMedia = el.kind === 'audio' || el.kind === 'video';
              return (
                <div
                  key={el.id}
                  onClick={() => onSelectElement(el.id)}
                  className={`h-7 px-2 border-b border-slate-100 dark:border-[#1B1B26] flex items-center justify-between gap-1 text-[11px] cursor-pointer ${
                    selected
                      ? 'bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100/70 dark:hover:bg-[#161621]'
                  }`}
                >
                  <span className="truncate flex items-center gap-1">
                    {isMedia && <Volume2 className="w-3 h-3 text-emerald-500 shrink-0" />}
                    <span className="truncate">{el.name || el.kind || 'Elemento'}</span>
                  </span>
                  <button
                    type="button"
                    title="Añadir animación"
                    onClick={(e) => {
                      e.stopPropagation();
                      addQuickAnimation(el);
                    }}
                    className="p-0.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right scrollable ruler + animation bars */}
          <div className="flex-1 overflow-auto relative">
            <div style={{ width: trackWidthPx + 40 }} className="relative min-h-full">
              {/* Time Ruler (click to scrub!) */}
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(0, e.clientX - rect.left);
                  const ms = Math.min(totalMs, Math.round((x / pxPerSec) * 1000));
                  setPlaying(false);
                  onChangeTimeMs(ms);
                }}
                className="h-6 border-b border-slate-200 dark:border-[#222130] bg-slate-50 dark:bg-[#101018] relative cursor-ew-resize"
              >
                {Array.from({ length: secondMarks + 1 }).map((_, sec) => (
                  <div
                    key={sec}
                    style={{ left: sec * pxPerSec }}
                    className="absolute top-0 bottom-0 border-l border-slate-300/70 dark:border-[#2E2D40] pl-1 text-[9px] font-mono text-slate-400 flex items-center"
                  >
                    {sec}s
                  </div>
                ))}
              </div>

              {/* Element tracks */}
              {slide.elements.map((el) => {
                const anims = el.animations ?? [];
                return (
                  <div
                    key={el.id}
                    onClick={() => onSelectElement(el.id)}
                    className={`h-7 border-b border-slate-100 dark:border-[#1B1B26] relative ${
                      el.id === selectedElementId ? 'bg-blue-50/30 dark:bg-blue-950/15' : ''
                    }`}
                  >
                    {anims.map((anim) => {
                      const left = ((anim.startMs + (anim.delayMs ?? 0)) / 1000) * pxPerSec;
                      const width = Math.max(26, (anim.durationMs / 1000) * pxPerSec);
                      const barColor =
                        anim.category === 'exit'
                          ? 'bg-rose-500/85'
                          : anim.category === 'emphasis'
                            ? 'bg-amber-500/85'
                            : anim.category === 'motion'
                              ? 'bg-violet-500/85'
                              : 'bg-blue-600/85';
                      return (
                        <div
                          key={anim.id}
                          style={{ left, width }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            onSelectElement(el.id);
                            setDragState({
                              elementId: el.id,
                              animId: anim.id,
                              mode: 'move',
                              startX: e.clientX,
                              origStart: anim.startMs,
                              origDur: anim.durationMs,
                            });
                          }}
                          className={`group absolute top-1 bottom-1 rounded ${barColor} text-white text-[9.5px] font-medium px-1.5 flex items-center justify-between cursor-grab active:cursor-grabbing shadow-xs`}
                        >
                          <span className="truncate">{anim.name || anim.effect}</span>
                          {/* Keyframe diamonds */}
                          {anim.keyframes?.map((kf) => (
                            <span
                              key={kf.id}
                              style={{ left: Math.max(2, (kf.timeOffsetMs / Math.max(1, anim.durationMs)) * width - 3) }}
                              className="absolute w-1.5 h-1.5 rotate-45 bg-amber-200 border border-slate-900 pointer-events-none"
                            />
                          ))}
                          <button
                            type="button"
                            title="Eliminar animación"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeAnimation(el, anim.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 ml-1 hover:text-red-200 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                          {/* Right resize handle */}
                          <div
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setDragState({
                                elementId: el.id,
                                animId: anim.id,
                                mode: 'resize-right',
                                startX: e.clientX,
                                origStart: anim.startMs,
                                origDur: anim.durationMs,
                              });
                            }}
                            className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-white/40 rounded-r"
                          />
                        </div>
                      );
                    })}
                    {el.motionPath && (
                      <div
                        style={{
                          left: (el.motionPath.startMs / 1000) * pxPerSec,
                          width: Math.max(24, (el.motionPath.durationMs / 1000) * pxPerSec),
                        }}
                        className="absolute top-1.5 bottom-1.5 rounded bg-emerald-600/80 text-white text-[9px] px-1.5 flex items-center truncate pointer-events-none"
                      >
                        Trayectoria: {el.motionPath.kind}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Vertical Scrubbing Playhead */}
              {currentTimeMs != null && (
                <div
                  style={{ left: (currentTimeMs / 1000) * pxPerSec }}
                  className="absolute top-0 bottom-0 w-[2px] bg-rose-500 pointer-events-none z-20"
                >
                  <div className="w-2.5 h-2.5 -ml-[4px] bg-rose-500 rotate-45 -mt-1" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
