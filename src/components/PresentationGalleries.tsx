import React, { useMemo, useState } from 'react';
import {
  Check,
  Play,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  MOTION_PRESETS,
  TRANSITION_CATALOG,
  type TransitionCatalogItem,
} from '../lib/motionEngine';
import type {
  MotionPreset,
  SlideTransition,
  TransitionDirection,
} from '../types/print';
import { CurveEditor } from './TransitionLibraryPanel';

// ── Transitions Gallery Modal ("+ Más") ──────────────────────────────────────

interface TransitionsGalleryModalProps {
  currentTransition?: SlideTransition;
  slideCount: number;
  selectedSlideCount?: number;
  onApplyToCurrent: (transition: SlideTransition) => void;
  onApplyToSelected?: (transition: SlideTransition) => void;
  onApplyToAll: (transition: SlideTransition) => void;
  onClose: () => void;
}

const TRANSITION_CATS: Array<'Todas' | TransitionCatalogItem['category']> = [
  'Todas',
  'Básicas',
  'Desplazamiento',
  'Geométricas',
  'Motion',
  '3D',
  'Cinematográficas',
];

function getMiniTransitionKeyframeCss(type: string): string {
  switch (type) {
    case 'none':
    case 'cut':
      return 'translateX(0)';
    case 'push':
    case 'slide':
    case 'cover':
      return 'translateX(26px)';
    case 'zoom':
      return 'scale(0.62)';
    case 'rotate':
    case 'cube':
    case 'flip':
    case 'perspective':
      return 'perspective(120px) rotateY(32deg)';
    case 'fade':
    case 'dissolve':
    case 'blur':
    case 'reveal':
      return 'translateY(6px)';
    default:
      return 'scale(0.86)';
  }
}

export const TransitionsGalleryModal: React.FC<TransitionsGalleryModalProps> = ({
  currentTransition,
  slideCount,
  selectedSlideCount = 1,
  onApplyToCurrent,
  onApplyToSelected,
  onApplyToAll,
  onClose,
}) => {
  const [cat, setCat] = useState<'Todas' | TransitionCatalogItem['category']>('Todas');
  const [query, setQuery] = useState('');
  const [previewKey, setPreviewKey] = useState(0);
  const [draft, setDraft] = useState<SlideTransition>(
    currentTransition ?? {
      type: 'fade',
      durationMs: 550,
      easing: { name: 'expoOut' },
      direction: 'left',
      advanceOnClick: true,
    }
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRANSITION_CATALOG.filter((t) => {
      if (cat !== 'Todas' && t.category !== cat) return false;
      if (!q) return true;
      return (
        t.label.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [cat, query]);

  const selectedMeta = TRANSITION_CATALOG.find((t) => t.type === draft.type);

  const selectDraft = (item: TransitionCatalogItem) => {
    setDraft({
      ...draft,
      type: item.type,
      durationMs: item.defaultDurationMs,
    });
    setPreviewKey((k) => k + 1);
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl h-[84vh] max-h-[680px] rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#222334] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Galería de Transiciones ({TRANSITION_CATALOG.length})
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Previsualiza y configura antes de aplicar a una, varias o todas las diapositivas
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar transición..."
                className="h-8 pl-8 pr-3 w-48 rounded-lg border border-slate-200 dark:border-[#2A2C3E] bg-slate-50 dark:bg-[#141520] text-xs"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer"
              title="Cerrar"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-[#1E1F2E] flex items-center gap-1 overflow-x-auto shrink-0">
              {TRANSITION_CATS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCat(c)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    cat === c
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1A1B27]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex-1 p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 content-start">
              {filtered.map((item) => {
                const active = draft.type === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => selectDraft(item)}
                    className={`group rounded-xl border p-2.5 text-left transition-all cursor-pointer flex flex-col gap-2 ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500/35'
                        : 'border-slate-200 dark:border-[#262738] hover:border-blue-400 bg-white dark:bg-[#12131C]'
                    }`}
                  >
                    <div className="relative h-12 rounded-lg overflow-hidden bg-slate-100 dark:bg-[#1A1C28] border border-slate-200/70 dark:border-[#2A2C3E] flex items-center justify-center">
                      <div className="w-8 h-5 rounded bg-slate-300 dark:bg-zinc-600 opacity-55 -translate-x-2" />
                      <div
                        className="absolute w-8 h-5 rounded bg-blue-600 shadow-xs transition-transform duration-300 group-hover:scale-105"
                        style={{ transform: getMiniTransitionKeyframeCss(item.type) }}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {item.label}
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" strokeWidth={2} />}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-zinc-400 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Preview & Config Panel */}
          <aside className="w-72 border-l border-slate-200 dark:border-[#222334] bg-slate-50/70 dark:bg-[#090A0F] p-4 flex flex-col gap-3.5 overflow-y-auto shrink-0">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {selectedMeta?.label ?? 'Transición'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewKey((k) => k + 1)}
                  className="h-6 px-2 rounded-md border border-slate-200 dark:border-[#2B2D40] bg-white dark:bg-[#151621] text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-slate-100"
                >
                  <Play className="w-2.5 h-2.5 fill-current text-blue-600" /> Repetir
                </button>
              </div>
              <div
                key={previewKey}
                className="relative h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-[#2A2C3E] bg-slate-900 flex items-center justify-center"
              >
                <div className="w-28 h-16 rounded-lg bg-slate-700 flex items-center justify-center text-[10px] text-slate-200 font-semibold">
                  Anterior
                </div>
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    animation:
                      draft.type === 'none' || draft.type === 'cut'
                        ? 'none'
                        : `laycoTransDemo ${Math.max(250, draft.durationMs)}ms cubic-bezier(0.16, 1, 0.3, 1) forwards`,
                  }}
                >
                  <div className="w-28 h-16 rounded-lg bg-blue-600 shadow-lg flex items-center justify-center text-[10px] text-white font-bold">
                    Siguiente
                  </div>
                </div>
                <style>{`
                  @keyframes laycoTransDemo {
                    0% {
                      opacity: ${draft.type === 'push' || draft.type === 'slide' ? 0.9 : 0};
                      transform: ${getMiniTransitionKeyframeCss(draft.type)};
                      filter: ${draft.type === 'blur' ? 'blur(6px)' : 'none'};
                    }
                    100% {
                      opacity: 1;
                      transform: none;
                      filter: none;
                    }
                  }
                `}</style>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-600 dark:text-zinc-300">Duración</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {(draft.durationMs / 1000).toFixed(2)}s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2400}
                step={50}
                value={draft.durationMs}
                onChange={(e) => setDraft({ ...draft, durationMs: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            {selectedMeta?.supportsDirection && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">Dirección</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['left', 'right', 'up', 'down'] as TransitionDirection[]).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => {
                        setDraft({ ...draft, direction: dir });
                        setPreviewKey((k) => k + 1);
                      }}
                      className={`h-7 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        draft.direction === dir
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 dark:border-[#2B2D40] text-slate-600 dark:text-zinc-300'
                      }`}
                    >
                      {dir === 'left' ? 'Izquierda' : dir === 'right' ? 'Derecha' : dir === 'up' ? 'Arriba' : 'Abajo'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <CurveEditor
              value={draft.easing ?? { name: 'expoOut' }}
              onChange={(easing) => setDraft({ ...draft, easing })}
            />

            <div className="mt-auto pt-2 space-y-2 border-t border-slate-200 dark:border-[#222334]">
              <button
                type="button"
                onClick={() => {
                  onApplyToCurrent(draft);
                  onClose();
                }}
                className="w-full h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Aplicar a esta diapositiva
              </button>
              {onApplyToSelected && selectedSlideCount > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyToSelected(draft);
                    onClose();
                  }}
                  className="w-full h-8 rounded-lg border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-[11px] font-semibold cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-950/30"
                >
                  Aplicar a seleccionadas ({selectedSlideCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onApplyToAll(draft);
                  onClose();
                }}
                className="w-full h-8 rounded-lg border border-slate-200 dark:border-[#2B2D40] text-slate-700 dark:text-zinc-200 text-[11px] font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-[#191A27]"
              >
                Aplicar a todas ({slideCount})
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

// ── Animations Gallery Modal ("+ Más") ───────────────────────────────────────

export type AnimationGalleryCategory =
  | 'todas'
  | 'entrance'
  | 'exit'
  | 'emphasis'
  | 'motion'
  | 'transform'
  | 'text'
  | 'fx'
  | 'motion-graphics';

const ANIMATION_CAT_TABS: Array<{ id: AnimationGalleryCategory; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'entrance', label: 'Entrada' },
  { id: 'exit', label: 'Salida' },
  { id: 'emphasis', label: 'Énfasis' },
  { id: 'motion', label: 'Movimiento' },
  { id: 'transform', label: 'Transformación' },
  { id: 'text', label: 'Texto' },
  { id: 'fx', label: 'Efectos visuales' },
  { id: 'motion-graphics', label: 'Motion Graphics' },
];

function matchesGalleryCategory(preset: MotionPreset, cat: AnimationGalleryCategory): boolean {
  if (cat === 'todas') return true;
  if (cat === 'entrance' || cat === 'exit' || cat === 'emphasis' || cat === 'motion') {
    return preset.category === cat;
  }
  if (cat === 'transform') {
    return ['zoomIn', 'pop', 'rotateIn', 'elasticMove', 'spring'].includes(preset.effect);
  }
  if (cat === 'text') {
    return ['fadeIn', 'slideInUp', 'slideInLeft', 'revealWipe', 'blurIn', 'focus'].includes(preset.effect);
  }
  if (cat === 'fx') {
    return ['blurIn', 'focus', 'pulse', 'cinematicIn', 'cinematicOut'].includes(preset.effect);
  }
  if (cat === 'motion-graphics') {
    return ['cinematicIn', 'overshoot', 'spring', 'elasticMove', 'revealWipe', 'drift', 'float'].includes(preset.effect);
  }
  return true;
}

const CAT_BADGE_COLORS: Record<MotionPreset['category'], string> = {
  entrance: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  exit: 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  emphasis: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  motion: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  keyframe: 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
};

const CAT_LABEL: Record<MotionPreset['category'], string> = {
  entrance: 'Entrada',
  exit: 'Salida',
  emphasis: 'Énfasis',
  motion: 'Movimiento',
  keyframe: 'Keyframe',
};

interface AnimationsGalleryModalProps {
  hasSelectedElement: boolean;
  onPreviewPreset: (preset: MotionPreset) => void;
  onStopPreview: () => void;
  onApplyPreset: (preset: MotionPreset) => void;
  onClose: () => void;
}

export const AnimationsGalleryModal: React.FC<AnimationsGalleryModalProps> = ({
  hasSelectedElement,
  onPreviewPreset,
  onStopPreview,
  onApplyPreset,
  onClose,
}) => {
  const [cat, setCat] = useState<AnimationGalleryCategory>('todas');
  const [query, setQuery] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<MotionPreset>(MOTION_PRESETS[0]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOTION_PRESETS.filter((p) => {
      if (!matchesGalleryCategory(p, cat)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        CAT_LABEL[p.category].toLowerCase().includes(q)
      );
    });
  }, [cat, query]);

  const handleClose = () => {
    onStopPreview();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-4xl h-[82vh] max-h-[640px] rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#222334] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Wand2 className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Galería de Animaciones y Efectos ({MOTION_PRESETS.length})
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Haz clic para previsualizar temporalmente sin modificar el objeto hasta pulsar «Aplicar»
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar efecto..."
                className="h-8 pl-8 pr-3 w-44 rounded-lg border border-slate-200 dark:border-[#2A2C3E] bg-slate-50 dark:bg-[#141520] text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer"
              title="Cancelar y cerrar"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="px-4 py-2 border-b border-slate-100 dark:border-[#1E1F2E] flex items-center gap-1 overflow-x-auto shrink-0">
          {ANIMATION_CAT_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCat(t.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                cat === t.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1A1B27]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 content-start">
          {filtered.map((preset) => {
            const active = selectedPreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedPreset(preset);
                  if (hasSelectedElement) onPreviewPreset(preset);
                }}
                className={`rounded-xl border p-3 text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500/35'
                    : 'border-slate-200 dark:border-[#262738] hover:border-blue-400 bg-white dark:bg-[#12131C]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold ${CAT_BADGE_COLORS[preset.category]}`}>
                    {CAT_LABEL[preset.category]}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {(preset.durationMs / 1000).toFixed(2)}s
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  {preset.name}
                </div>
                <p className="text-[10.5px] text-slate-500 dark:text-zinc-400 line-clamp-2">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-[#222334] bg-slate-50/70 dark:bg-[#090A0F] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-100 truncate">
              {selectedPreset.name}
            </span>
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              · {CAT_LABEL[selectedPreset.category]} · {(selectedPreset.durationMs / 1000).toFixed(2)}s
            </span>
            {hasSelectedElement && (
              <button
                type="button"
                onClick={() => onPreviewPreset(selectedPreset)}
                className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-white dark:bg-[#151621] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-slate-100"
              >
                <Play className="w-3 h-3 fill-current text-blue-600" />
                Previsualizar
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2B2D40] text-xs font-medium text-slate-600 dark:text-zinc-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-[#191A27]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!hasSelectedElement}
              onClick={() => {
                onStopPreview();
                onApplyPreset(selectedPreset);
                onClose();
              }}
              className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
            >
              Aplicar animación
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
