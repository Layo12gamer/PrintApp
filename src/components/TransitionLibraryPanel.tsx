import React, { useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import {
  EASING_CATALOG,
  TRANSITION_CATALOG,
  type TransitionCatalogItem,
} from '../lib/motionEngine';
import type { EasingDef, SlideTransition, TransitionDirection } from '../types/print';

interface TransitionLibraryPanelProps {
  currentTransition?: SlideTransition;
  onChange: (transition: SlideTransition) => void;
  onApplyAll: (transition: SlideTransition) => void;
  onClose: () => void;
}

const CATEGORIES: Array<TransitionCatalogItem['category']> = [
  'Básicas',
  'Desplazamiento',
  'Geométricas',
  'Motion',
  '3D',
  'Cinematográficas',
];

export const CurveEditor: React.FC<{
  value: EasingDef;
  onChange: (next: EasingDef) => void;
}> = ({ value, onChange }) => {
  const bezier =
    value.name === 'custom' && value.bezier
      ? value.bezier
      : EASING_CATALOG.find((e) => e.id === value.name)?.bezier ?? [0.16, 1, 0.3, 1];
  const [p1x, p1y, p2x, p2y] = bezier;
  const W = 160;
  const H = 96;
  const pad = 12;
  const sx = (v: number) => pad + v * (W - pad * 2);
  const sy = (v: number) => H - pad - v * (H - pad * 2);

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 dark:border-[#272638] p-2.5 bg-slate-50/70 dark:bg-[#12121A]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-200">Curva de easing</span>
        <select
          value={value.name}
          onChange={(e) => {
            const name = e.target.value as EasingDef['name'];
            const preset = EASING_CATALOG.find((x) => x.id === name);
            onChange({ name, bezier: name === 'custom' ? bezier : preset?.bezier });
          }}
          className="h-6 px-1.5 rounded border border-slate-200 dark:border-[#2A293B] bg-white dark:bg-[#191924] text-[10px]"
        >
          {EASING_CATALOG.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24 rounded-lg bg-white dark:bg-[#0B0B11] border border-slate-200/70 dark:border-[#222130]">
        <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke="#94A3B8" strokeOpacity="0.3" strokeDasharray="3 3" />
        <line x1={sx(0)} y1={sy(0)} x2={sx(p1x)} y2={sy(p1y)} stroke="#3B82F6" strokeOpacity="0.6" />
        <line x1={sx(1)} y1={sy(1)} x2={sx(p2x)} y2={sy(p2y)} stroke="#3B82F6" strokeOpacity="0.6" />
        <path
          d={`M ${sx(0)} ${sy(0)} C ${sx(p1x)} ${sy(p1y)}, ${sx(p2x)} ${sy(p2y)}, ${sx(1)} ${sy(1)}`}
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={sx(p1x)} cy={sy(p1y)} r="4" fill="#2563EB" />
        <circle cx={sx(p2x)} cy={sy(p2y)} r="4" fill="#0F766E" />
      </svg>
      <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono text-slate-500">
        <label className="flex flex-col gap-0.5">
          <span>P1 ({p1x.toFixed(2)}, {p1y.toFixed(2)})</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={p1y}
            onChange={(e) => onChange({ name: 'custom', bezier: [p1x, Number(e.target.value), p2x, p2y] })}
          />
        </label>
        <label className="flex flex-col gap-0.5">
          <span>P2 ({p2x.toFixed(2)}, {p2y.toFixed(2)})</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={p2y}
            onChange={(e) => onChange({ name: 'custom', bezier: [p1x, p1y, p2x, Number(e.target.value)] })}
          />
        </label>
      </div>
    </div>
  );
};

export const TransitionLibraryPanel: React.FC<TransitionLibraryPanelProps> = ({
  currentTransition,
  onChange,
  onApplyAll,
  onClose,
}) => {
  const [cat, setCat] = useState<'Todas' | TransitionCatalogItem['category']>('Todas');
  const active: SlideTransition = currentTransition ?? {
    type: 'fade',
    durationMs: 550,
    easing: { name: 'expoOut' },
    advanceOnClick: true,
    direction: 'left',
  };

  const items = TRANSITION_CATALOG.filter((t) => cat === 'Todas' || t.category === cat);
  const selectedMeta = TRANSITION_CATALOG.find((t) => t.type === active.type);

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[86vh] rounded-2xl bg-white dark:bg-[#0D0D14] border border-slate-200 dark:border-[#29283B] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#242334] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Biblioteca de Transiciones ({TRANSITION_CATALOG.length})
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1B1B27] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {(['Todas', ...CATEGORIES] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCat(c)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    cat === c
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#191924]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {items.map((item) => {
                const isSelected = active.type === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...active,
                        type: item.type,
                        durationMs: item.defaultDurationMs,
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500/40'
                        : 'border-slate-200 dark:border-[#262537] hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {item.label}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                    </div>
                    <p className="text-[10.5px] text-slate-500 dark:text-zinc-400 mt-1 line-clamp-2">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="w-72 border-l border-slate-200 dark:border-[#242334] p-4 space-y-4 overflow-y-auto shrink-0 bg-slate-50/60 dark:bg-[#09090E]">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                {selectedMeta?.label ?? 'Transición'}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                {selectedMeta?.description}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span>Duración</span>
                <span className="font-mono tabular-nums">{(active.durationMs / 1000).toFixed(2)}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={2000}
                step={50}
                value={active.durationMs}
                onChange={(e) => onChange({ ...active, durationMs: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            {selectedMeta?.supportsDirection && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium">Dirección</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['left', 'right', 'up', 'down'] as TransitionDirection[]).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => onChange({ ...active, direction: dir })}
                      className={`py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                        active.direction === dir
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 dark:border-[#2A293B] text-slate-600 dark:text-zinc-300'
                      }`}
                    >
                      {dir === 'left' ? 'Izquierda' : dir === 'right' ? 'Derecha' : dir === 'up' ? 'Arriba' : 'Abajo'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <CurveEditor
              value={active.easing ?? { name: 'expoOut' }}
              onChange={(easing) => onChange({ ...active, easing })}
            />

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onApplyAll(active);
                  onClose();
                }}
                className="w-full h-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Aplicar a todas las diapositivas
              </button>
              <button
                type="button"
                onClick={() => onChange({ type: 'none', durationMs: 0, advanceOnClick: true })}
                className="w-full h-8 rounded-lg border border-slate-200 dark:border-[#2A293B] text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#1A1A25] cursor-pointer"
              >
                Quitar transición
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
