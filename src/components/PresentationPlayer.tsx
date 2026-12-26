import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Maximize2,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  computeSlideDurationMs,
  easingToCssBezier,
  evaluateEasing,
  findMorphPairs,
} from '../lib/motionEngine';
import {
  getPreviousSlideIds,
  resolveDataFlowForSlide,
} from '../lib/dataFlowEngine';
import type { PageDocument, PrintProject } from '../types/print';
import { PageSheetRenderer } from './PageSheetRenderer';

interface PresentationPlayerProps {
  project: PrintProject;
  startIndex?: number;
  initialPresenterMode?: boolean;
  onClose: () => void;
}

function getTransitionStyle(
  type: string,
  direction: string | undefined,
  phase: 'idle' | 'entering'
): React.CSSProperties {
  if (phase === 'idle') return { opacity: 1, transform: 'none', clipPath: 'none', filter: 'none' };
  const dir = direction || 'left';
  switch (type) {
    case 'none':
    case 'cut':
      return { opacity: 1 };
    case 'fade':
    case 'dissolve':
      return { opacity: 0 };
    case 'push':
    case 'slide':
    case 'cover':
      return {
        opacity: 0.9,
        transform:
          dir === 'right'
            ? 'translateX(-100%)'
            : dir === 'up'
              ? 'translateY(100%)'
              : dir === 'down'
                ? 'translateY(-100%)'
                : 'translateX(100%)',
      };
    case 'zoom':
      return { opacity: 0, transform: 'scale(0.84)' };
    case 'rotate':
      return { opacity: 0, transform: 'rotate(-6deg) scale(0.92)' };
    case 'cube':
    case 'perspective':
      return { opacity: 0, transform: 'perspective(1200px) rotateY(28deg) translateX(18%)' };
    case 'flip':
      return { opacity: 0, transform: 'perspective(1200px) rotateY(90deg)' };
    case 'blur':
      return { opacity: 0, filter: 'blur(18px)', transform: 'scale(1.04)' };
    case 'circle':
      return { clipPath: 'circle(0% at 50% 50%)' };
    case 'diamond':
      return { clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)' };
    case 'wipe':
    case 'mask':
      return { clipPath: dir === 'right' ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' };
    case 'split':
      return { clipPath: 'inset(0 50% 0 50%)' };
    case 'blinds':
      return { clipPath: 'inset(50% 0 50% 0)' };
    default:
      return { opacity: 0, transform: 'translateY(10px)' };
  }
}

export const PresentationPlayer: React.FC<PresentationPlayerProps> = ({
  project,
  startIndex = 0,
  initialPresenterMode = false,
  onClose,
}) => {
  const visibleSlides = useMemo(
    () => project.pages.filter((p) => !p.hidden),
    [project.pages]
  );
  const safeSlides = visibleSlides.length > 0 ? visibleSlides : project.pages;

  const [index, setIndex] = useState(Math.max(0, Math.min(startIndex, safeSlides.length - 1)));
  const [prevSlide, setPrevSlide] = useState<PageDocument | null>(null);
  const [presenterMode, setPresenterMode] = useState(initialPresenterMode);
  const [blackout, setBlackout] = useState<'none' | 'black' | 'white'>('none');
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [slideTimeMs, setSlideTimeMs] = useState(0);
  const [transitionActive, setTransitionActive] = useState(false);
  const [morphProgress, setMorphProgress] = useState<number>(1);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const currentSlide = safeSlides[index] ?? safeSlides[0];
  const nextSlide = safeSlides[index + 1] ?? null;
  const slideDurationMs = useMemo(() => computeSlideDurationMs(currentSlide), [currentSlide]);
  const activeDataFlow = useMemo(
    () =>
      resolveDataFlowForSlide(
        project.presentationSettings?.dataFlow,
        currentSlide.id,
        getPreviousSlideIds(project, currentSlide.id)
      ),
    [project, currentSlide.id]
  );
  const focusRevealStage = useMemo(() => {
    const step = Math.floor(slideTimeMs / 950) + 1;
    return Math.min(3, Math.max(1, step));
  }, [slideTimeMs]);

  // Sync via BroadcastChannel (safe alternative to window.open in iframes)
  useEffect(() => {
    try {
      const ch = new BroadcastChannel(`printapp-present-${project.id}`);
      channelRef.current = ch;
      ch.onmessage = (ev) => {
        if (typeof ev.data?.slideIndex === 'number') {
          setIndex(Math.max(0, Math.min(ev.data.slideIndex, safeSlides.length - 1)));
        }
      };
      return () => ch.close();
    } catch {
      return undefined;
    }
  }, [project.id, safeSlides.length]);

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Stopwatch timer
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [paused]);

  // Per-slide deterministic animation timeline playback
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setSlideTimeMs((prev) => Math.min(slideDurationMs + 400, prev + dt));
      if (slideTimeMs < slideDurationMs + 400) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, paused, slideDurationMs, slideTimeMs]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(safeSlides.length - 1, nextIdx));
      if (clamped === index) return;
      const from = safeSlides[index];
      const to = safeSlides[clamped];
      setPrevSlide(from);
      setIndex(clamped);
      setSlideTimeMs(0);
      setBlackout('none');
      channelRef.current?.postMessage({ slideIndex: clamped });

      const tr = to.transition;
      if (tr?.type === 'morph' && from) {
        setMorphProgress(0);
        const start = performance.now();
        const dur = Math.max(250, tr.durationMs || 700);
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / dur);
          setMorphProgress(evaluateEasing(t, tr.easing));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      } else {
        setMorphProgress(1);
        setTransitionActive(true);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setTransitionActive(false));
        });
      }
    },
    [index, safeSlides]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => undefined);
        }
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown') {
        e.preventDefault();
        goToSlide(index + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToSlide(index - 1);
      } else if (e.key.toLowerCase() === 'b') {
        setBlackout((b) => (b === 'black' ? 'none' : 'black'));
      } else if (e.key.toLowerCase() === 'w') {
        setBlackout((b) => (b === 'white' ? 'none' : 'white'));
      } else if (e.key.toLowerCase() === 'p') {
        setPresenterMode((m) => !m);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goToSlide, index, onClose]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      containerRef.current.requestFullscreen?.().catch(() => undefined);
    }
  };

  // Morph interpolated slide preview during active Morph transition
  const displaySlide = useMemo<PageDocument>(() => {
    if (!prevSlide || morphProgress >= 0.999 || currentSlide.transition?.type !== 'morph') {
      return currentSlide;
    }
    const pairs = findMorphPairs(prevSlide, currentSlide);
    if (pairs.length === 0) return currentSlide;
    const fromByKey = new Map(pairs.map((p) => [p.to.id, p.from]));
    return {
      ...currentSlide,
      elements: currentSlide.elements.map((el) => {
        const from = fromByKey.get(el.id);
        if (!from) return el;
        return {
          ...el,
          centerXMm: from.centerXMm + (el.centerXMm - from.centerXMm) * morphProgress,
          centerYMm: from.centerYMm + (el.centerYMm - from.centerYMm) * morphProgress,
          widthMm: from.widthMm + (el.widthMm - from.widthMm) * morphProgress,
          heightMm: from.heightMm + (el.heightMm - from.heightMm) * morphProgress,
          angle: (from.angle ?? 0) + ((el.angle ?? 0) - (from.angle ?? 0)) * morphProgress,
          opacity: (from.opacity ?? 1) + ((el.opacity ?? 1) - (from.opacity ?? 1)) * morphProgress,
        };
      }),
    };
  }, [currentSlide, morphProgress, prevSlide]);

  const aspect = currentSlide.widthMm / Math.max(1, currentSlide.heightMm);
  const availW = presenterMode ? Math.max(360, viewport.w - 390) : viewport.w - 24;
  const availH = presenterMode ? Math.max(220, viewport.h - 140) : viewport.h - 68;
  const stageW = Math.min(availW, availH * aspect);
  const stageH = stageW / aspect;

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const tr = currentSlide.transition ?? { type: 'fade', durationMs: 500 };
  const transitionStyle: React.CSSProperties =
    tr.type === 'morph'
      ? { opacity: 1 }
      : {
          ...getTransitionStyle(tr.type, tr.direction, transitionActive ? 'entering' : 'idle'),
          transition: transitionActive
            ? 'none'
            : `all ${Math.max(100, tr.durationMs || 500)}ms ${easingToCssBezier(tr.easing)}`,
        };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[100] bg-[#07080C] text-white flex flex-col select-none overflow-hidden"
    >
      {/* Top minimal control bar */}
      <div className="h-11 px-4 flex items-center justify-between border-b border-white/10 bg-black/50 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-semibold truncate max-w-[260px]">{project.name}</span>
          <span className="text-[11px] font-mono tabular-nums text-white/60">
            {index + 1} / {safeSlides.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-white/70 mr-2 tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            {formatTimer(elapsedSec)}
          </span>
          <button
            type="button"
            onClick={() => setElapsedSec(0)}
            title="Reiniciar temporizador"
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Reanudar' : 'Pausar'}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setPresenterMode((m) => !m)}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              presenterMode ? 'bg-blue-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Vista presentador</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Pantalla completa"
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Salir (Esc)"
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Stage + Optional Presenter Sidebar */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div
          className="flex-1 flex flex-col items-center justify-center relative p-3"
          onClick={() => {
            if (tr.advanceOnClick !== false) goToSlide(index + 1);
          }}
        >
          <div style={transitionStyle} className="shadow-2xl rounded-sm overflow-hidden bg-white">
            <PageSheetRenderer
              project={project}
              page={displaySlide}
              widthPx={Math.round(stageW)}
              heightPx={Math.round(stageH)}
              showMarginGuides={false}
              playbackTimeMs={slideTimeMs}
              resolvedDataFlow={activeDataFlow}
              morphFromSlide={prevSlide}
              morphProgress={morphProgress}
              focusRevealStage={focusRevealStage}
              isPresenting
            />
          </div>

          {blackout !== 'none' && (
            <div
              className={`absolute inset-0 z-30 ${blackout === 'black' ? 'bg-black' : 'bg-white'}`}
              onClick={(e) => {
                e.stopPropagation();
                setBlackout('none');
              }}
            />
          )}

          {/* Subtle progress bar */}
          {project.presentationSettings?.showProgressBar !== false && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/10">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${((index + 1) / safeSlides.length) * 100}%` }}
              />
            </div>
          )}

          {/* Floating prev / next */}
          <div
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/65 backdrop-blur-md border border-white/15 rounded-full px-3 py-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={index <= 0}
              onClick={() => goToSlide(index - 1)}
              className="p-1 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-mono tabular-nums px-1">
              {index + 1} / {safeSlides.length}
            </span>
            <button
              type="button"
              disabled={index >= safeSlides.length - 1}
              onClick={() => goToSlide(index + 1)}
              className="p-1 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Presenter View Right Panel */}
        {presenterMode && (
          <aside className="w-[340px] border-l border-white/10 bg-[#0E1017] p-4 flex flex-col gap-4 shrink-0 overflow-y-auto">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                Siguiente diapositiva
              </div>
              {nextSlide ? (
                <div className="rounded-lg overflow-hidden border border-white/15 bg-white">
                  <PageSheetRenderer page={nextSlide} widthPx={306} heightPx={Math.round(306 / aspect)} isFinalStatic />
                </div>
              ) : (
                <div className="h-28 rounded-lg border border-dashed border-white/15 flex items-center justify-center text-xs text-white/40">
                  Fin de la presentación
                </div>
              )}
            </div>

            <div className="flex-1 flex flex-col gap-1.5 min-h-[140px]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                Notas del orador
              </div>
              <div className="flex-1 rounded-xl bg-white/5 border border-white/10 p-3 text-sm leading-relaxed text-white/90 whitespace-pre-wrap overflow-y-auto">
                {currentSlide.speakerNotes?.trim() || 'Sin notas para esta diapositiva.'}
              </div>
            </div>

            <div className="flex gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setBlackout((b) => (b === 'black' ? 'none' : 'black'))}
                className="flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                Pantalla negra (B)
              </button>
              <button
                type="button"
                onClick={() => setBlackout((b) => (b === 'white' ? 'none' : 'white'))}
                className="flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                Blanca (W)
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
