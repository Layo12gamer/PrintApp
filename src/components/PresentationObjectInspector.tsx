import React, { useMemo, useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  Database,
  Eye,
  EyeOff,
  Film,
  Grid3X3,
  Group,
  Italic,
  Layers,
  Link2,
  Lock,
  MessageSquarePlus,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Sliders,
  Square,
  Strikethrough,
  Trash2,
  Underline,
  Ungroup,
  Unlock,
  Wand2,
} from 'lucide-react';
import type { DataFlowEvaluationResult } from '../lib/dataFlowEngine';
import {
  createAnimationFromPreset,
  MOTION_PRESETS,
  SLIDE_THEME_PALETTES,
} from '../lib/motionEngine';
import {
  applyTextStylePatch,
  extractTextStyle,
  findAndReplaceInTextHtml,
  PRESENTATION_FONT_OPTIONS,
  replacePlainTextPreservingStyle,
} from '../lib/presentationTextHelpers';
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
  type AnimationCategory,
  type DataMotionProperty,
  type ElementAnimation,
  type MorphDataMode,
  type PageChartElement,
  type PageDocument,
  type PageElement,
  type PageImageElement,
  type PresentationEditorPrefs,
  type PrintProject,
  type SlideTransition,
} from '../types/print';
import { CurveEditor } from './TransitionLibraryPanel';

export interface PreviewControllerState {
  active: boolean;
  playing: boolean;
  scope: 'element' | 'slide' | 'preset';
  targetElementId: string | null;
  timeMs: number;
  durationMs: number;
  loop: boolean;
  speed: number;
}

interface PresentationObjectInspectorProps {
  project: PrintProject;
  slide: PageDocument;
  prefs: PresentationEditorPrefs;
  selectedEl: PageElement | null;
  multiSelectedIds: string[];
  resolvedDataFlow: DataFlowEvaluationResult;
  inspectorTab: 'props' | 'anim' | 'layers';
  onChangeInspectorTab: (tab: 'props' | 'anim' | 'layers') => void;
  previewState: PreviewControllerState;
  onStartPreview: (scope: 'element' | 'slide', targetId?: string) => void;
  onTogglePausePreview: () => void;
  onStopPreview: () => void;
  onRestartPreview: () => void;
  onToggleLoopPreview: () => void;
  onChangePreviewSpeed: (speed: number) => void;
  onSeekPreview: (ms: number) => void;
  onSelectElement: (id: string | null) => void;
  onUpdateSlide: (patch: Partial<PageDocument>) => void;
  onUpdateElement: (id: string, patch: Partial<PageElement>) => void;
  onUpdatePrefs: (patch: Partial<PresentationEditorPrefs>) => void;
  onDuplicateElements?: (ids: string[]) => void;
  onDeleteElements: (ids: string[]) => void;
  onAlignSelected: (mode: 'left' | 'centerX' | 'right' | 'centerY') => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
  onToggleFocusPointCategory: (chartId: string, categoryIndex: number, label: string) => void;
  onOpenDataFlow: (tab?: 'variables' | 'tables' | 'lab') => void;
  onOpenWarpStudio: (img: PageImageElement) => void;
  onOpenLayerSync: () => void;
  onOpenSnapMotion: () => void;
  onOpenTransitionsGallery: () => void;
  onOpenAnimationsGallery: () => void;
  onOpenTimeline?: () => void;
  onCloseInspector: () => void;
  onToast?: (msg: string) => void;
}

const ANIM_CATEGORY_OPTIONS: Array<{ id: AnimationCategory; label: string }> = [
  { id: 'entrance', label: 'Entrada' },
  { id: 'emphasis', label: 'Énfasis' },
  { id: 'motion', label: 'Movimiento' },
  { id: 'exit', label: 'Salida' },
];

const KIND_LABELS: Record<NonNullable<PageElement['kind']>, string> = {
  text: 'Texto',
  image: 'Imagen',
  shape: 'Forma',
  icon: 'Icono',
  drawing: 'Trazado vectorial',
  chart: 'Gráfico',
  infographic: 'Infografía',
  video: 'Vídeo',
  audio: 'Audio',
};

const INPUT_CLS =
  'w-full h-7 px-2 rounded-md border border-slate-200 dark:border-[#29283B] bg-slate-50 dark:bg-[#14141D] text-[11px] text-slate-800 dark:text-zinc-100';
const LABEL_CLS = 'text-[10.5px] font-medium text-slate-500 dark:text-zinc-400';
const SECTION_TITLE_CLS = 'text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500';

export const PresentationObjectInspector: React.FC<PresentationObjectInspectorProps> = ({
  project,
  slide,
  prefs,
  selectedEl,
  multiSelectedIds,
  resolvedDataFlow,
  inspectorTab,
  onChangeInspectorTab,
  previewState,
  onStartPreview,
  onTogglePausePreview,
  onStopPreview,
  onRestartPreview,
  onToggleLoopPreview,
  onChangePreviewSpeed,
  onSeekPreview,
  onSelectElement,
  onUpdateSlide,
  onUpdateElement,
  onUpdatePrefs,
  onDuplicateElements,
  onDeleteElements,
  onAlignSelected,
  onGroupSelected,
  onUngroupSelected,
  onMoveLayer,
  onToggleFocusPointCategory,
  onOpenDataFlow,
  onOpenWarpStudio,
  onOpenLayerSync,
  onOpenSnapMotion,
  onOpenTransitionsGallery,
  onOpenAnimationsGallery,
  onOpenTimeline,
  onCloseInspector,
  onToast,
}) => {
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [expandedAnimId, setExpandedAnimId] = useState<string | null>(null);
  const [newAnimCat, setNewAnimCat] = useState<AnimationCategory>('entrance');

  const textStyle = useMemo(
    () => (selectedEl && isTextElement(selectedEl) ? extractTextStyle(selectedEl.html) : null),
    [selectedEl]
  );

  const selectedCount = multiSelectedIds.length;
  const isMulti = selectedCount > 1;
  const animCount = selectedEl?.animations?.length ?? 0;

  const updateTextStyle = (patch: Parameters<typeof applyTextStylePatch>[1]) => {
    if (!selectedEl || !isTextElement(selectedEl)) return;
    onUpdateElement(selectedEl.id, {
      html: applyTextStylePatch(selectedEl.html, patch),
    });
  };

  const updateAnim = (animId: string, patch: Partial<ElementAnimation>) => {
    if (!selectedEl) return;
    onUpdateElement(selectedEl.id, {
      animations: (selectedEl.animations ?? []).map((a) =>
        a.id === animId ? { ...a, ...patch } : a
      ),
    });
  };

  const removeAnim = (animId: string) => {
    if (!selectedEl) return;
    onUpdateElement(selectedEl.id, {
      animations: (selectedEl.animations ?? []).filter((a) => a.id !== animId),
    });
  };

  const moveAnimOrder = (idx: number, delta: -1 | 1) => {
    if (!selectedEl) return;
    const list = [...(selectedEl.animations ?? [])];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    onUpdateElement(selectedEl.id, { animations: list });
  };

  const renderTransformSection = (el: PageElement) => (
    <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
      <div className={SECTION_TITLE_CLS}>Transformación</div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-0.5">
          <span className={LABEL_CLS}>Posición X (mm)</span>
          <input
            type="number"
            step={0.5}
            value={Math.round((el.centerXMm - el.widthMm / 2) * 10) / 10}
            onChange={(e) => {
              const x = Number(e.target.value);
              if (Number.isFinite(x)) onUpdateElement(el.id, { centerXMm: x + el.widthMm / 2 });
            }}
            className={`${INPUT_CLS} font-mono tabular-nums`}
          />
        </label>
        <label className="space-y-0.5">
          <span className={LABEL_CLS}>Posición Y (mm)</span>
          <input
            type="number"
            step={0.5}
            value={Math.round((el.centerYMm - el.heightMm / 2) * 10) / 10}
            onChange={(e) => {
              const y = Number(e.target.value);
              if (Number.isFinite(y)) onUpdateElement(el.id, { centerYMm: y + el.heightMm / 2 });
            }}
            className={`${INPUT_CLS} font-mono tabular-nums`}
          />
        </label>
        <label className="space-y-0.5">
          <span className={LABEL_CLS}>Anchura (mm)</span>
          <input
            type="number"
            min={4}
            step={0.5}
            value={Math.round(el.widthMm * 10) / 10}
            onChange={(e) => {
              const w = Math.max(4, Number(e.target.value));
              if (Number.isFinite(w)) onUpdateElement(el.id, { widthMm: w });
            }}
            className={`${INPUT_CLS} font-mono tabular-nums`}
          />
        </label>
        <label className="space-y-0.5">
          <span className={LABEL_CLS}>Altura (mm)</span>
          <input
            type="number"
            min={4}
            step={0.5}
            value={Math.round(el.heightMm * 10) / 10}
            onChange={(e) => {
              const h = Math.max(4, Number(e.target.value));
              if (Number.isFinite(h)) onUpdateElement(el.id, { heightMm: h });
            }}
            className={`${INPUT_CLS} font-mono tabular-nums`}
          />
        </label>
        <label className="space-y-0.5">
          <span className={LABEL_CLS}>Rotación (°)</span>
          <input
            type="number"
            value={Math.round(el.angle ?? 0)}
            onChange={(e) => onUpdateElement(el.id, { angle: Number(e.target.value) })}
            className={`${INPUT_CLS} font-mono tabular-nums`}
          />
        </label>
        <label className="space-y-0.5">
          <span className={LABEL_CLS}>Voltear</span>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => onUpdateElement(el.id, { flipX: !el.flipX })}
              className={`h-7 rounded-md border text-[10px] font-semibold cursor-pointer ${
                el.flipX
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                  : 'border-slate-200 dark:border-[#29283B]'
              }`}
              title="Voltear horizontalmente"
            >
              ↔ H
            </button>
            <button
              type="button"
              onClick={() => onUpdateElement(el.id, { flipY: !el.flipY })}
              className={`h-7 rounded-md border text-[10px] font-semibold cursor-pointer ${
                el.flipY
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-600'
                  : 'border-slate-200 dark:border-[#29283B]'
              }`}
              title="Voltear verticalmente"
            >
              ↕ V
            </button>
          </div>
        </label>
      </div>

      {/* Alignment & Group bar */}
      <div className="pt-1 space-y-1">
        <span className={LABEL_CLS}>Alinear y organizar</span>
        <div className="grid grid-cols-6 gap-1">
          <button type="button" title="Alinear izquierda" onClick={() => onAlignSelected('left')} className="h-7 rounded border border-slate-200 dark:border-[#29283B] flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#191A27] cursor-pointer">
            <AlignStartHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" title="Centrar horizontal" onClick={() => onAlignSelected('centerX')} className="h-7 rounded border border-slate-200 dark:border-[#29283B] flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#191A27] cursor-pointer">
            <AlignCenterHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" title="Alinear derecha" onClick={() => onAlignSelected('right')} className="h-7 rounded border border-slate-200 dark:border-[#29283B] flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#191A27] cursor-pointer">
            <AlignEndHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" title="Centrar vertical" onClick={() => onAlignSelected('centerY')} className="h-7 rounded border border-slate-200 dark:border-[#29283B] flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#191A27] cursor-pointer">
            <AlignCenterVertical className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" title="Agrupar selección" disabled={multiSelectedIds.length < 2} onClick={onGroupSelected} className="h-7 rounded border border-slate-200 dark:border-[#29283B] flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#191A27] disabled:opacity-35 cursor-pointer">
            <Group className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" title="Desagrupar" disabled={!el.groupId} onClick={onUngroupSelected} className="h-7 rounded border border-slate-200 dark:border-[#29283B] flex items-center justify-center hover:bg-slate-50 dark:hover:bg-[#191A27] disabled:opacity-35 cursor-pointer">
            <Ungroup className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );

  const renderBaseAppearanceSection = (el: PageElement) => (
    <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
      <div className={SECTION_TITLE_CLS}>Apariencia base</div>
      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>Opacidad base</span>
          <span className="font-mono tabular-nums">{Math.round((el.opacity ?? 1) * 100)}%</span>
        </div>
        <input
          type="range"
          min={0.05}
          max={1}
          step={0.05}
          value={el.opacity ?? 1}
          onChange={(e) => onUpdateElement(el.id, { opacity: Number(e.target.value) })}
          className="w-full"
        />
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>Desenfoque estático</span>
          <span className="font-mono tabular-nums">{el.visualEffects?.blurPx ?? 0}px</span>
        </div>
        <input
          type="range"
          min={0}
          max={20}
          value={el.visualEffects?.blurPx ?? 0}
          onChange={(e) =>
            onUpdateElement(el.id, {
              visualEffects: { ...(el.visualEffects ?? {}), blurPx: Number(e.target.value) },
            })
          }
          className="w-full"
        />
      </div>
    </div>
  );

  const progressRatio =
    previewState.durationMs > 0
      ? Math.max(0, Math.min(1, previewState.timeMs / previewState.durationMs))
      : 0;

  return (
    <aside className="w-[286px] shrink-0 border-l border-slate-200 dark:border-[#232232] bg-white dark:bg-[#0D0D14] flex flex-col overflow-hidden">
      {/* 3 Clearly Separated Inspector Tabs: Propiedades | Animación | Capas */}
      <div className="h-9 border-b border-slate-200 dark:border-[#222132] flex items-center px-1 gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onChangeInspectorTab('props')}
          title="Propiedades normales del objeto (contenido, estilo y transformación)"
          className={`flex-1 h-7 rounded-md text-[10.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            inspectorTab === 'props'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sliders className="w-3 h-3" strokeWidth={1.75} />
          <span>Propiedades</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeInspectorTab('anim')}
          title="Propiedades de animación independientes y previsualización Play"
          className={`flex-1 h-7 rounded-md text-[10.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            inspectorTab === 'anim'
              ? 'bg-blue-600 text-white'
              : 'text-slate-500 hover:text-blue-600 dark:hover:text-blue-400'
          }`}
        >
          <Wand2 className="w-3 h-3" strokeWidth={1.75} />
          <span>Animación{animCount > 0 ? ` (${animCount})` : ''}</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeInspectorTab('layers')}
          title="Orden de capas, visibilidad y bloqueo"
          className={`px-2 h-7 rounded-md text-[10.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
            inspectorTab === 'layers'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
          aria-label="Capas"
        >
          <Layers className="w-3 h-3" strokeWidth={1.75} />
          <span>{slide.elements.length}</span>
        </button>
        <button
          type="button"
          onClick={onCloseInspector}
          title="Ocultar inspector"
          className="px-1.5 h-7 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
        >
          ×
        </button>
      </div>

      {/* Mode Clarity Banner */}
      <div
        className={`px-3 py-1 text-[10px] font-medium flex items-center justify-between border-b shrink-0 ${
          previewState.active
            ? 'bg-blue-600 text-white border-blue-700'
            : inspectorTab === 'anim'
              ? 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-100 dark:border-blue-900/50'
              : 'bg-slate-50/80 dark:bg-[#101018] text-slate-500 dark:text-zinc-400 border-slate-100 dark:border-[#1D1D2A]'
        }`}
      >
        <span className="truncate">
          {previewState.active
            ? `Previsualizando (${previewState.scope === 'slide' ? 'secuencia' : 'objeto'}) · Edición segura`
            : inspectorTab === 'anim'
              ? 'Modo Animación · No altera propiedades base'
              : inspectorTab === 'layers'
                ? `Capas de «${slide.title}»`
                : selectedEl
                  ? isMulti
                    ? `Selección múltiple (${selectedCount} objetos)`
                    : `Propiedades · ${KIND_LABELS[selectedEl.kind ?? 'image']}`
                  : 'Propiedades de la diapositiva'}
        </span>
        {previewState.active && (
          <button
            type="button"
            onClick={onStopPreview}
            className="text-[10px] font-bold underline cursor-pointer ml-2 shrink-0"
          >
            Salir
          </button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* ═══ TAB: CAPAS ═══ */}
        {inspectorTab === 'layers' && (
          <div className="space-y-1.5">
            {slide.elements.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-6">Sin elementos en esta diapositiva.</p>
            ) : (
              [...slide.elements].reverse().map((el) => {
                const active = multiSelectedIds.includes(el.id) || el.id === selectedEl?.id;
                return (
                  <div
                    key={el.id}
                    onClick={() => onSelectElement(el.id)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                      active
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/35 text-blue-700 dark:text-blue-200'
                        : 'border-slate-200/70 dark:border-[#242334] hover:border-blue-400/60 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    <span className="flex-1 truncate font-medium">{el.name}</span>
                    <span className="text-[9.5px] text-slate-400">{KIND_LABELS[el.kind ?? 'image']}</span>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onMoveLayer(el.id, 'up'); }} className="p-0.5 cursor-pointer hover:text-blue-600" title="Subir capa">
                      <ArrowUp className="w-3 h-3" strokeWidth={1.75} />
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onMoveLayer(el.id, 'down'); }} className="p-0.5 cursor-pointer hover:text-blue-600" title="Bajar capa">
                      <ArrowDown className="w-3 h-3" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onUpdateElement(el.id, { visible: el.visible === false }); }}
                      className="p-0.5 cursor-pointer"
                      title={el.visible === false ? 'Mostrar' : 'Ocultar'}
                    >
                      {el.visible === false ? <EyeOff className="w-3 h-3 text-slate-400" strokeWidth={1.75} /> : <Eye className="w-3 h-3" strokeWidth={1.75} />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onUpdateElement(el.id, { locked: !el.locked }); }}
                      className="p-0.5 cursor-pointer"
                      title={el.locked ? 'Desbloquear' : 'Bloquear'}
                    >
                      {el.locked ? <Lock className="w-3 h-3 text-amber-500" strokeWidth={1.75} /> : <Unlock className="w-3 h-3 text-slate-400" strokeWidth={1.75} />}
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onDeleteElements([el.id]); }} className="p-0.5 text-red-500 cursor-pointer" title="Eliminar">
                      <Trash2 className="w-3 h-3" strokeWidth={1.75} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ═══ TAB: PROPIEDADES NORMALES (STRICTLY NON-ANIMATION) ═══ */}
        {inspectorTab === 'props' && !selectedEl && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className={SECTION_TITLE_CLS}>Diapositiva</div>
              <label className="block space-y-1">
                <span className={LABEL_CLS}>Título</span>
                <input
                  type="text"
                  value={slide.title}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className={INPUT_CLS}
                />
              </label>
              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#14141D] border border-slate-200/70 dark:border-[#242334]">
                  <span className="text-slate-400 block">Tamaño</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-zinc-200">
                    {Math.round(slide.widthMm)}×{Math.round(slide.heightMm)}mm
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#14141D] border border-slate-200/70 dark:border-[#242334]">
                  <span className="text-slate-400 block">Orientación</span>
                  <span className="font-semibold text-slate-700 dark:text-zinc-200">
                    {slide.widthMm >= slide.heightMm ? 'Horizontal' : 'Vertical'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
              <div className={SECTION_TITLE_CLS}>Fondo</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={slide.backgroundFill?.color || '#FFFFFF'}
                  onChange={(e) =>
                    onUpdateSlide({ backgroundFill: { type: 'solid', color: e.target.value } })
                  }
                  className="w-8 h-8 rounded cursor-pointer border border-slate-200"
                />
                <input
                  type="text"
                  value={slide.backgroundFill?.color || '#FFFFFF'}
                  onChange={(e) =>
                    onUpdateSlide({ backgroundFill: { type: 'solid', color: e.target.value } })
                  }
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>
              <div className="grid grid-cols-6 gap-1 pt-1">
                {SLIDE_THEME_PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    title={pal.name}
                    onClick={() => onUpdateSlide({ backgroundFill: { type: 'solid', color: pal.background } })}
                    className="h-6 rounded border border-slate-300 dark:border-zinc-700 cursor-pointer"
                    style={{ backgroundColor: pal.background }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
              <div className={SECTION_TITLE_CLS}>Guías y cuadrícula</div>
              <label className="flex items-center justify-between text-[11px] cursor-pointer">
                <span>Mostrar cuadrícula</span>
                <input
                  type="checkbox"
                  checked={prefs.showGrid}
                  onChange={(e) => onUpdatePrefs({ showGrid: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between text-[11px] cursor-pointer">
                <span>Guías inteligentes</span>
                <input
                  type="checkbox"
                  checked={prefs.smartGuides}
                  onChange={(e) => onUpdatePrefs({ smartGuides: e.target.checked })}
                />
              </label>
            </div>

            <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
              <div className="flex items-center justify-between">
                <span className={SECTION_TITLE_CLS}>Transición</span>
                <button
                  type="button"
                  onClick={onOpenTransitionsGallery}
                  className="text-[10.5px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Abrir galería
                </button>
              </div>
              <select
                value={slide.transition?.type ?? 'fade'}
                onChange={(e) =>
                  onUpdateSlide({
                    transition: {
                      ...(slide.transition ?? { durationMs: 550, easing: { name: 'expoOut' }, advanceOnClick: true }),
                      type: e.target.value as SlideTransition['type'],
                    },
                  })
                }
                className={INPUT_CLS}
              >
                <option value="none">Ninguna</option>
                <option value="fade">Desvanecer</option>
                <option value="push">Empujar</option>
                <option value="slide">Deslizar</option>
                <option value="reveal">Revelar</option>
                <option value="split">Dividir</option>
                <option value="cover">Cubrir</option>
                <option value="zoom">Zoom</option>
                <option value="morph">Transformación (Morph)</option>
                <option value="blur">Desenfoque</option>
              </select>
            </div>

            <div className="space-y-1.5 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
              <div className={SECTION_TITLE_CLS}>Notas del orador</div>
              <textarea
                rows={3}
                value={slide.speakerNotes ?? ''}
                onChange={(e) => onUpdateSlide({ speakerNotes: e.target.value })}
                placeholder="Notas privadas para la vista de presentador..."
                className="w-full rounded-lg border border-slate-200 dark:border-[#29283B] bg-slate-50 dark:bg-[#14141D] p-2 text-[11px] resize-none"
              />
            </div>
          </div>
        )}

        {inspectorTab === 'props' && selectedEl && (
          <div className="space-y-4">
            {/* Object Header */}
            <div className="flex items-center justify-between gap-1">
              <input
                type="text"
                value={selectedEl.name}
                onChange={(e) => onUpdateElement(selectedEl.id, { name: e.target.value })}
                className="flex-1 min-w-0 h-7 px-1.5 -ml-1.5 rounded text-xs font-bold bg-transparent hover:bg-slate-100 dark:hover:bg-[#1A1B27] focus:bg-white dark:focus:bg-[#151621] text-slate-900 dark:text-white border border-transparent focus:border-blue-500 outline-none"
              />
              <div className="flex items-center gap-0.5 shrink-0">
                {onDuplicateElements && (
                  <button type="button" onClick={() => onDuplicateElements(multiSelectedIds.length > 0 ? multiSelectedIds : [selectedEl.id])} title="Duplicar" className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer">
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                )}
                <button type="button" onClick={() => onUpdateElement(selectedEl.id, { locked: !selectedEl.locked })} title={selectedEl.locked ? 'Desbloquear' : 'Bloquear'} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer">
                  {selectedEl.locked ? <Lock className="w-3.5 h-3.5 text-amber-500" strokeWidth={1.75} /> : <Unlock className="w-3.5 h-3.5" strokeWidth={1.75} />}
                </button>
                <button type="button" onClick={() => onDeleteElements(multiSelectedIds.length > 0 ? multiSelectedIds : [selectedEl.id])} className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500 cursor-pointer" title="Eliminar">
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Quick badge notifying user animations exist separately */}
            {animCount > 0 && (
              <button
                type="button"
                onClick={() => onChangeInspectorTab('anim')}
                className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/25 text-[10.5px] text-blue-700 dark:text-blue-300 flex items-center justify-between cursor-pointer hover:bg-blue-100/60"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Wand2 className="w-3 h-3" strokeWidth={1.75} />
                  {animCount} animación{animCount > 1 ? 'es' : ''} (detenidas)
                </span>
                <span className="font-semibold underline">Ver</span>
              </button>
            )}

            {/* ── TYPE: TEXT ── */}
            {isTextElement(selectedEl) && textStyle && (
              <>
                <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                  <div className="flex items-center justify-between">
                    <span className={SECTION_TITLE_CLS}>Contenido</span>
                    <button
                      type="button"
                      onClick={() => setShowFindReplace((v) => !v)}
                      className="text-[10px] font-medium text-blue-600 inline-flex items-center gap-1 cursor-pointer hover:underline"
                    >
                      <Search className="w-2.5 h-2.5" /> Buscar y reemplazar
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={textStyle.plainText}
                    onChange={(e) =>
                      onUpdateElement(selectedEl.id, {
                        html: replacePlainTextPreservingStyle(selectedEl.html, e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-[#29283B] bg-slate-50 dark:bg-[#14141D] p-2 text-xs text-slate-900 dark:text-white resize-y"
                  />
                  {showFindReplace && (
                    <div className="p-2 rounded-lg border border-slate-200 dark:border-[#272638] bg-slate-50/70 dark:bg-[#12121B] space-y-1.5">
                      <input type="text" value={findText} onChange={(e) => setFindText(e.target.value)} placeholder="Buscar..." className={INPUT_CLS} />
                      <input type="text" value={replaceText} onChange={(e) => setReplaceText(e.target.value)} placeholder="Reemplazar por..." className={INPUT_CLS} />
                      <button
                        type="button"
                        onClick={() => {
                          const res = findAndReplaceInTextHtml(selectedEl.html, findText, replaceText);
                          if (res.count > 0) {
                            onUpdateElement(selectedEl.id, { html: res.html });
                            onToast?.(`${res.count} coincidencia(s) reemplazada(s).`);
                          } else {
                            onToast?.('No se encontraron coincidencias.');
                          }
                        }}
                        className="w-full h-7 rounded-md bg-blue-600 text-white text-[10.5px] font-semibold cursor-pointer"
                      >
                        Reemplazar en este texto
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                  <div className={SECTION_TITLE_CLS}>Tipografía</div>
                  <select
                    value={textStyle.fontFamily}
                    onChange={(e) => updateTextStyle({ fontFamily: e.target.value })}
                    className={INPUT_CLS}
                  >
                    {!PRESENTATION_FONT_OPTIONS.some((f) => f.value === textStyle.fontFamily) && (
                      <option value={textStyle.fontFamily}>{textStyle.fontFamily}</option>
                    )}
                    {PRESENTATION_FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className={LABEL_CLS}>Tamaño (pt)</span>
                      <input
                        type="number"
                        min={6}
                        max={180}
                        value={textStyle.fontSizePt}
                        onChange={(e) => updateTextStyle({ fontSizePt: Number(e.target.value) })}
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className={LABEL_CLS}>Grosor</span>
                      <select
                        value={textStyle.fontWeight}
                        onChange={(e) => updateTextStyle({ fontWeight: Number(e.target.value) })}
                        className={INPUT_CLS}
                      >
                        <option value={300}>Ligero (300)</option>
                        <option value={400}>Normal (400)</option>
                        <option value={500}>Medio (500)</option>
                        <option value={600}>SemiBold (600)</option>
                        <option value={700}>Negrita (700)</option>
                        <option value={800}>Extra (800)</option>
                      </select>
                    </label>
                  </div>

                  {/* Style & Alignment Toolbar */}
                  <div className="flex items-center gap-1">
                    <button type="button" title="Negrita" onClick={() => updateTextStyle({ bold: !textStyle.bold })} className={`h-7 flex-1 rounded border flex items-center justify-center cursor-pointer ${textStyle.bold ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#29283B]'}`}>
                      <Bold className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                    <button type="button" title="Cursiva" onClick={() => updateTextStyle({ italic: !textStyle.italic })} className={`h-7 flex-1 rounded border flex items-center justify-center cursor-pointer ${textStyle.italic ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#29283B]'}`}>
                      <Italic className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                    <button type="button" title="Subrayado" onClick={() => updateTextStyle({ underline: !textStyle.underline })} className={`h-7 flex-1 rounded border flex items-center justify-center cursor-pointer ${textStyle.underline ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#29283B]'}`}>
                      <Underline className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                    <button type="button" title="Tachado" onClick={() => updateTextStyle({ strikethrough: !textStyle.strikethrough })} className={`h-7 flex-1 rounded border flex items-center justify-center cursor-pointer ${textStyle.strikethrough ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#29283B]'}`}>
                      <Strikethrough className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                    <input
                      type="color"
                      title="Color de texto"
                      value={/^#[0-9a-f]{6}$/i.test(textStyle.color) ? textStyle.color : '#111827'}
                      onChange={(e) => updateTextStyle({ color: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer border border-slate-200 shrink-0"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {([
                      ['left', AlignLeft, 'Izquierda'],
                      ['center', AlignCenter, 'Centrado'],
                      ['right', AlignRight, 'Derecha'],
                      ['justify', AlignJustify, 'Justificado'],
                    ] as const).map(([al, Icon, lbl]) => (
                      <button
                        key={al}
                        type="button"
                        title={lbl}
                        onClick={() => updateTextStyle({ textAlign: al })}
                        className={`h-7 rounded border flex items-center justify-center cursor-pointer ${textStyle.textAlign === al ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#29283B]'}`}
                      >
                        <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="space-y-0.5">
                      <span className={LABEL_CLS}>Interlin.</span>
                      <input type="number" step={0.05} min={0.8} max={3} value={textStyle.lineHeight} onChange={(e) => updateTextStyle({ lineHeight: Number(e.target.value) })} className={`${INPUT_CLS} font-mono`} />
                    </label>
                    <label className="space-y-0.5">
                      <span className={LABEL_CLS}>Letras</span>
                      <input type="number" step={0.5} min={-4} max={24} value={textStyle.letterSpacingPx} onChange={(e) => updateTextStyle({ letterSpacingPx: Number(e.target.value) })} className={`${INPUT_CLS} font-mono`} />
                    </label>
                    <label className="space-y-0.5">
                      <span className={LABEL_CLS}>Párrafo</span>
                      <input type="number" step={1} min={0} max={48} value={textStyle.paragraphSpacingPx} onChange={(e) => updateTextStyle({ paragraphSpacingPx: Number(e.target.value) })} className={`${INPUT_CLS} font-mono`} />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className={LABEL_CLS}>Alineación vert.</span>
                      <select
                        value={selectedEl.verticalAlign ?? 'top'}
                        onChange={(e) => onUpdateElement(selectedEl.id, { verticalAlign: e.target.value as 'top' | 'middle' | 'bottom' })}
                        className={INPUT_CLS}
                      >
                        <option value="top">Arriba</option>
                        <option value="middle">Centro</option>
                        <option value="bottom">Abajo</option>
                      </select>
                    </label>
                    <label className="space-y-0.5">
                      <span className={LABEL_CLS}>Dirección</span>
                      <select
                        value={textStyle.direction}
                        onChange={(e) => updateTextStyle({ direction: e.target.value as 'ltr' | 'rtl' })}
                        className={INPUT_CLS}
                      >
                        <option value="ltr">Izq → Der</option>
                        <option value="rtl">Der → Izq</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* Text Box Appearance */}
                <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                  <div className={SECTION_TITLE_CLS}>Fondo y borde de caja</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedEl.backgroundColor && selectedEl.backgroundColor !== 'transparent' ? selectedEl.backgroundColor : '#FFFFFF'}
                      onChange={(e) => onUpdateElement(selectedEl.id, { backgroundColor: e.target.value })}
                      className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateElement(selectedEl.id, { backgroundColor: 'transparent' })}
                      className="flex-1 h-7 rounded-md border border-slate-200 dark:border-[#29283B] text-[10.5px] cursor-pointer hover:bg-slate-50 dark:hover:bg-[#191A27]"
                    >
                      Sin fondo
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={selectedEl.cornerRadiusMm ?? 0}
                      onChange={(e) => onUpdateElement(selectedEl.id, { cornerRadiusMm: Number(e.target.value) })}
                      title="Radio de esquina (mm)"
                      className="w-16 h-7 px-2 rounded-md border border-slate-200 dark:border-[#29283B] bg-slate-50 dark:bg-[#14141D] text-[11px] font-mono"
                    />
                  </div>
                </div>
              </>
            )}

            {/* ── TYPE: IMAGE ── */}
            {isImageElement(selectedEl) && (
              <div className="space-y-2.5 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                <div className={SECTION_TITLE_CLS}>Imagen</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className={LABEL_CLS}>Radio esquina</span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={selectedEl.cornerRadiusMm ?? 0}
                      onChange={(e) => onUpdateElement(selectedEl.id, { cornerRadiusMm: Number(e.target.value) })}
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className={LABEL_CLS}>Borde (mm)</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.5}
                      value={selectedEl.border?.enabled ? selectedEl.border.widthMm : 0}
                      onChange={(e) => {
                        const w = Number(e.target.value);
                        onUpdateElement(selectedEl.id, {
                          border: {
                            enabled: w > 0,
                            widthMm: w,
                            color: selectedEl.border?.color ?? '#0F172A',
                            style: selectedEl.border?.style ?? 'solid',
                          },
                        });
                      }}
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenWarpStudio(selectedEl)}
                  className="w-full h-8 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-blue-100/70"
                >
                  <Grid3X3 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {selectedEl.warp?.enabled ? 'Editar malla WarpStudio' : 'Deformar con WarpStudio'}
                </button>
              </div>
            )}

            {/* ── TYPE: SHAPE ── */}
            {isShapeElement(selectedEl) && (
              <div className="space-y-2.5 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                <div className={SECTION_TITLE_CLS}>Forma y relleno</div>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedEl.fill.type}
                    onChange={(e) =>
                      onUpdateElement(selectedEl.id, {
                        fill: { ...selectedEl.fill, type: e.target.value as 'none' | 'solid' | 'linear' | 'radial' },
                      })
                    }
                    className={INPUT_CLS}
                  >
                    <option value="solid">Sólido</option>
                    <option value="linear">Degradado lineal</option>
                    <option value="radial">Degradado radial</option>
                    <option value="none">Sin relleno</option>
                  </select>
                  {selectedEl.fill.type !== 'none' && (
                    <input
                      type="color"
                      value={selectedEl.fill.color || '#1D4ED8'}
                      onChange={(e) => onUpdateElement(selectedEl.id, { fill: { ...selectedEl.fill, color: e.target.value } })}
                      className="w-8 h-7 rounded cursor-pointer border border-slate-200 shrink-0"
                    />
                  )}
                  {(selectedEl.fill.type === 'linear' || selectedEl.fill.type === 'radial') && (
                    <input
                      type="color"
                      value={selectedEl.fill.secondaryColor || '#06B6D4'}
                      onChange={(e) => onUpdateElement(selectedEl.id, { fill: { ...selectedEl.fill, secondaryColor: e.target.value } })}
                      className="w-8 h-7 rounded cursor-pointer border border-slate-200 shrink-0"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className={LABEL_CLS}>Contorno (mm)</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.3}
                      value={selectedEl.stroke?.enabled ? selectedEl.stroke.widthMm : 0}
                      onChange={(e) => {
                        const w = Number(e.target.value);
                        onUpdateElement(selectedEl.id, {
                          stroke: {
                            enabled: w > 0,
                            widthMm: w,
                            color: selectedEl.stroke?.color ?? '#0F172A',
                            style: selectedEl.stroke?.style ?? 'solid',
                          },
                        });
                      }}
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className={LABEL_CLS}>Radio esquina</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={selectedEl.cornerRadiusMm ?? 0}
                      onChange={(e) => onUpdateElement(selectedEl.id, { cornerRadiusMm: Number(e.target.value) })}
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </label>
                </div>
                {selectedEl.stroke?.enabled && (
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedEl.stroke.color}
                      onChange={(e) => onUpdateElement(selectedEl.id, { stroke: { ...selectedEl.stroke, color: e.target.value } })}
                      className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                    />
                    <select
                      value={selectedEl.stroke.style}
                      onChange={(e) => onUpdateElement(selectedEl.id, { stroke: { ...selectedEl.stroke, style: e.target.value as 'solid' | 'dashed' | 'dotted' } })}
                      className={INPUT_CLS}
                    >
                      <option value="solid">Sólido</option>
                      <option value="dashed">Discontinuo</option>
                      <option value="dotted">Punteado</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* ── TYPE: ICON ── */}
            {isIconElement(selectedEl) && (
              <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                <div className={SECTION_TITLE_CLS}>Color de icono</div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedEl.fill?.color || selectedEl.color || '#2563EB'}
                    onChange={(e) =>
                      onUpdateElement(selectedEl.id, {
                        color: e.target.value,
                        fill: { type: 'solid', color: e.target.value },
                      })
                    }
                    className="w-8 h-8 rounded cursor-pointer border border-slate-200"
                  />
                  <span className="text-xs font-mono text-slate-500">{selectedEl.fill?.color || selectedEl.color}</span>
                </div>
              </div>
            )}

            {/* ── TYPE: DRAWING / VECTOR PATH ── */}
            {isDrawingElement(selectedEl) && (
              <div className="space-y-2.5 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                <div className={SECTION_TITLE_CLS}>Trazado vectorial</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className={LABEL_CLS}>Trazo</span>
                    <input
                      type="color"
                      value={selectedEl.strokeColor}
                      onChange={(e) => onUpdateElement(selectedEl.id, { strokeColor: e.target.value })}
                      className="w-full h-7 rounded border border-slate-200 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className={LABEL_CLS}>Grosor (mm)</span>
                    <input
                      type="number"
                      min={0.2}
                      max={10}
                      step={0.2}
                      value={selectedEl.strokeWidthMm}
                      onChange={(e) => onUpdateElement(selectedEl.id, { strokeWidthMm: Number(e.target.value) })}
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </label>
                </div>
                <label className="flex items-center justify-between text-[11px] cursor-pointer">
                  <span>Cerrar trazado (permite relleno)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedEl.closed)}
                    onChange={(e) => onUpdateElement(selectedEl.id, { closed: e.target.checked })}
                  />
                </label>
                {selectedEl.closed && (
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedEl.fill?.color || '#3B82F6'}
                      onChange={(e) => onUpdateElement(selectedEl.id, { fill: { type: 'solid', color: e.target.value } })}
                      className="w-7 h-7 rounded border border-slate-200 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateElement(selectedEl.id, { fill: { type: 'none', color: 'transparent' } })}
                      className="flex-1 h-7 rounded border border-slate-200 dark:border-[#29283B] text-[10.5px] cursor-pointer"
                    >
                      Sin relleno
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── TYPE: CHART ── */}
            {isChartElement(selectedEl) && (
              <div className="space-y-3 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                <div className={SECTION_TITLE_CLS}>Datos del gráfico</div>
                <select
                  value={selectedEl.chartKind}
                  onChange={(e) => onUpdateElement(selectedEl.id, { chartKind: e.target.value as PageChartElement['chartKind'] })}
                  className={INPUT_CLS}
                >
                  <option value="column">Columnas</option>
                  <option value="bar">Barras</option>
                  <option value="line">Líneas</option>
                  <option value="area">Área</option>
                  <option value="pie">Circular</option>
                  <option value="donut">Anillo (Donut)</option>
                  <option value="radar">Radar</option>
                  <option value="scatter">Dispersión</option>
                </select>
                <input
                  type="text"
                  value={selectedEl.title ?? ''}
                  onChange={(e) => onUpdateElement(selectedEl.id, { title: e.target.value })}
                  placeholder="Título del gráfico"
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={selectedEl.labels.join(', ')}
                  onChange={(e) =>
                    onUpdateElement(selectedEl.id, {
                      labels: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Etiquetas: Q1, Q2, Q3"
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={(selectedEl.series[0]?.values ?? []).join(', ')}
                  onChange={(e) => {
                    const nums = e.target.value.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
                    if (nums.length > 0 && selectedEl.series[0]) {
                      const nextSeries = [...selectedEl.series];
                      nextSeries[0] = { ...nextSeries[0], values: nums };
                      onUpdateElement(selectedEl.id, { series: nextSeries });
                    }
                  }}
                  placeholder="Valores: 25, 48, 72"
                  className={`${INPUT_CLS} font-mono`}
                />
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-semibold text-slate-600 dark:text-zinc-300 inline-flex items-center gap-1">
                      <Database className="w-3 h-3 text-blue-600" strokeWidth={1.75} /> DataFlow
                    </span>
                    <button type="button" onClick={() => onOpenDataFlow('tables')} className="text-blue-600 hover:underline cursor-pointer">
                      Tablas
                    </button>
                  </div>
                  <select
                    value={selectedEl.dataFlowBinding?.datasetId ?? ''}
                    onChange={(e) => {
                      const dsId = e.target.value;
                      onUpdateElement(selectedEl.id, {
                        dataFlowBinding: dsId ? { enabled: true, datasetId: dsId, autoUpdate: true } : undefined,
                      });
                    }}
                    className={INPUT_CLS}
                  >
                    <option value="">Sin vincular</option>
                    {(project.presentationSettings?.dataFlow?.datasets ?? []).map((ds) => (
                      <option key={ds.id} value={ds.id}>Tabla: {ds.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-semibold text-slate-600 dark:text-zinc-300 inline-flex items-center gap-1">
                      <Crosshair className="w-3 h-3 text-blue-600" strokeWidth={1.75} /> FocusPoint ({selectedEl.focusPoint?.items.length ?? 0}/3)
                    </span>
                    {(selectedEl.focusPoint?.items.length ?? 0) > 0 && (
                      <button type="button" onClick={() => onUpdateElement(selectedEl.id, { focusPoint: undefined })} className="text-rose-500 hover:underline cursor-pointer">
                        Limpiar
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedEl.labels.map((lbl, i) => {
                      const active = selectedEl.focusPoint?.items.some((it) => it.categoryIndex === i);
                      return (
                        <button
                          key={lbl + i}
                          type="button"
                          onClick={() => onToggleFocusPointCategory(selectedEl.id, i, lbl)}
                          className={`px-2 py-0.5 rounded text-[10.5px] border cursor-pointer ${
                            active ? 'border-blue-600 bg-blue-600 text-white font-semibold' : 'border-slate-200 dark:border-[#29283B]'
                          }`}
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── TYPE: INFOGRAPHIC ── */}
            {isInfographicElement(selectedEl) && (
              <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                <div className={SECTION_TITLE_CLS}>Infografía</div>
                <input
                  type="text"
                  value={selectedEl.title ?? ''}
                  onChange={(e) => onUpdateElement(selectedEl.id, { title: e.target.value })}
                  placeholder="Título"
                  className={INPUT_CLS}
                />
                <div className="flex items-center gap-2">
                  <span className={LABEL_CLS}>Acento</span>
                  <input
                    type="color"
                    value={selectedEl.accentColor || '#2563EB'}
                    onChange={(e) => onUpdateElement(selectedEl.id, { accentColor: e.target.value })}
                    className="w-7 h-7 rounded cursor-pointer border border-slate-200"
                  />
                </div>
              </div>
            )}

            {/* ── TYPE: VIDEO / AUDIO ── */}
            {(isVideoElement(selectedEl) || isAudioElement(selectedEl)) && (
              <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                <div className={SECTION_TITLE_CLS}>{isVideoElement(selectedEl) ? 'Opciones de vídeo' : 'Opciones de audio'}</div>
                <label className="flex items-center justify-between text-[11px] cursor-pointer">
                  <span>Reproducir en bucle</span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedEl.loop)}
                    onChange={(e) => onUpdateElement(selectedEl.id, { loop: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between text-[11px] cursor-pointer">
                  <span>Reproducción automática</span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedEl.autoplay)}
                    onChange={(e) => onUpdateElement(selectedEl.id, { autoplay: e.target.checked })}
                  />
                </label>
                {isVideoElement(selectedEl) && (
                  <label className="flex items-center justify-between text-[11px] cursor-pointer">
                    <span>Silenciar</span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedEl.muted)}
                      onChange={(e) => onUpdateElement(selectedEl.id, { muted: e.target.checked })}
                    />
                  </label>
                )}
              </div>
            )}

            {/* Base Appearance + Transform (always visible in Normal Properties) */}
            {renderBaseAppearanceSection(selectedEl)}
            {renderTransformSection(selectedEl)}
          </div>
        )}

        {/* ═══ TAB: ANIMACIÓN (STRICTLY ANIMATION + INDEPENDENT PREVIEW PLAYER) ═══ */}
        {inspectorTab === 'anim' && (
          <div className="space-y-4">
            {/* Independent Preview Controls */}
            <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-blue-800 dark:text-blue-200 inline-flex items-center gap-1.5">
                  <Play className="w-3 h-3 fill-current" /> Previsualización
                </span>
                <span className="text-[10px] font-mono tabular-nums text-blue-600 dark:text-blue-300">
                  {(previewState.timeMs / 1000).toFixed(2)}s / {(previewState.durationMs / 1000).toFixed(2)}s
                </span>
              </div>

              <div className="flex items-center gap-1">
                {previewState.playing ? (
                  <button
                    type="button"
                    onClick={onTogglePausePreview}
                    className="h-8 flex-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer hover:bg-blue-700"
                    title="Pausar previsualización"
                  >
                    <Pause className="w-3.5 h-3.5" /> Pausar
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!selectedEl && slide.elements.every((e) => !e.animations?.length)}
                    onClick={() => onStartPreview(selectedEl && animCount > 0 ? 'element' : 'slide', selectedEl?.id)}
                    className="h-8 flex-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer hover:bg-blue-700 disabled:opacity-40"
                    title="Reproducir animación sin alterar el objeto"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Play
                  </button>
                )}
                <button
                  type="button"
                  onClick={onStopPreview}
                  disabled={!previewState.active}
                  className="h-8 w-8 rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-[#141521] flex items-center justify-center cursor-pointer disabled:opacity-35"
                  title="Detener y volver al estado de edición"
                >
                  <Square className="w-3 h-3 fill-current text-slate-700 dark:text-zinc-200" />
                </button>
                <button
                  type="button"
                  onClick={onRestartPreview}
                  className="h-8 w-8 rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-[#141521] flex items-center justify-center cursor-pointer"
                  title="Reiniciar"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-700 dark:text-zinc-200" />
                </button>
                <button
                  type="button"
                  onClick={onToggleLoopPreview}
                  className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                    previewState.loop
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-blue-200 dark:border-blue-800 bg-white dark:bg-[#141521] text-slate-600 dark:text-zinc-300'
                  }`}
                  title="Repetir en bucle"
                >
                  <Repeat className="w-3.5 h-3.5" />
                </button>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(100, previewState.durationMs)}
                step={20}
                value={Math.min(previewState.timeMs, Math.max(100, previewState.durationMs))}
                onChange={(e) => onSeekPreview(Number(e.target.value))}
                className="w-full"
              />
              <div className="h-1 rounded-full bg-blue-200/70 dark:bg-blue-950 overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-75" style={{ width: `${progressRatio * 100}%` }} />
              </div>

              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <button
                  type="button"
                  onClick={() => onStartPreview('slide')}
                  className="text-blue-700 dark:text-blue-300 font-semibold hover:underline cursor-pointer"
                >
                  Reproducir secuencia completa
                </button>
                <select
                  value={previewState.speed}
                  onChange={(e) => onChangePreviewSpeed(Number(e.target.value))}
                  className="h-6 px-1 rounded border border-blue-200 dark:border-blue-800 bg-white dark:bg-[#141521] font-mono text-[10px]"
                  title="Velocidad de previsualización"
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={1.5}>1.5×</option>
                  <option value={2}>2×</option>
                </select>
              </div>
            </div>

            {!selectedEl ? (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs text-slate-500">Selecciona un objeto en la diapositiva para añadir o editar sus animaciones.</p>
                <button
                  type="button"
                  onClick={onOpenTransitionsGallery}
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#29283B] text-[11px] font-semibold cursor-pointer hover:bg-slate-50"
                >
                  Configurar transición de diapositiva
                </button>
              </div>
            ) : (
              <>
                {/* Add Animation by Category */}
                <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                  <div className="flex items-center justify-between">
                    <span className={SECTION_TITLE_CLS}>Añadir animación</span>
                    <button
                      type="button"
                      onClick={onOpenAnimationsGallery}
                      className="text-[10.5px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      + Más efectos
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {ANIM_CATEGORY_OPTIONS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setNewAnimCat(c.id)}
                        className={`h-6 rounded text-[10px] font-medium cursor-pointer ${
                          newAnimCat === c.id
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                            : 'border border-slate-200 dark:border-[#29283B] text-slate-600 dark:text-zinc-300'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {MOTION_PRESETS.filter((p) => p.category === newAnimCat).slice(0, 6).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          const nextAnim = createAnimationFromPreset(preset, 0);
                          onUpdateElement(selectedEl.id, {
                            animations: [...(selectedEl.animations ?? []), nextAnim],
                          });
                          setExpandedAnimId(nextAnim.id);
                        }}
                        className="h-6 px-2 rounded-md border border-slate-200 dark:border-[#29283B] bg-white dark:bg-[#14141D] hover:border-blue-500 text-[10.5px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5 text-blue-600" />
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Animation Stack */}
                <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                  <div className="flex items-center justify-between">
                    <span className={SECTION_TITLE_CLS}>Secuencia ({animCount})</span>
                    <button type="button" onClick={onOpenSnapMotion} className="text-[10.5px] text-blue-600 hover:underline cursor-pointer">
                      SnapMotion
                    </button>
                  </div>
                  {animCount === 0 && (
                    <p className="text-[11px] text-slate-400">Este objeto no tiene animaciones. Permanece estático.</p>
                  )}
                  {(selectedEl.animations ?? []).map((anim, idx) => {
                    const expanded = expandedAnimId === anim.id || animCount === 1;
                    return (
                      <div key={anim.id} className="rounded-xl border border-slate-200 dark:border-[#272638] bg-slate-50/70 dark:bg-[#12121B] overflow-hidden">
                        <div className="px-2.5 py-2 flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9.5px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedAnimId(expanded ? null : anim.id)}
                            className="flex-1 text-left text-[11px] font-semibold text-slate-800 dark:text-zinc-100 truncate cursor-pointer"
                          >
                            {anim.name}
                          </button>
                          <button type="button" onClick={() => moveAnimOrder(idx, -1)} disabled={idx === 0} className="p-0.5 disabled:opacity-25 cursor-pointer" title="Subir orden">
                            <ChevronUp className="w-3 h-3" />
                          </button>
                          <button type="button" onClick={() => moveAnimOrder(idx, 1)} disabled={idx === animCount - 1} className="p-0.5 disabled:opacity-25 cursor-pointer" title="Bajar orden">
                            <ChevronDown className="w-3 h-3" />
                          </button>
                          <button type="button" onClick={() => removeAnim(anim.id)} className="p-0.5 text-red-500 cursor-pointer" title="Quitar animación">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        {expanded && (
                          <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-200/70 dark:border-[#232232] space-y-2">
                            <div className="grid grid-cols-2 gap-1.5">
                              <label className="space-y-0.5">
                                <span className={LABEL_CLS}>Inicio (ms)</span>
                                <input type="number" min={0} step={50} value={anim.startMs} onChange={(e) => updateAnim(anim.id, { startMs: Math.max(0, Number(e.target.value)) })} className={`${INPUT_CLS} font-mono`} />
                              </label>
                              <label className="space-y-0.5">
                                <span className={LABEL_CLS}>Duración (ms)</span>
                                <input type="number" min={80} step={50} value={anim.durationMs} onChange={(e) => updateAnim(anim.id, { durationMs: Math.max(80, Number(e.target.value)) })} className={`${INPUT_CLS} font-mono`} />
                              </label>
                              <label className="space-y-0.5">
                                <span className={LABEL_CLS}>Retardo (ms)</span>
                                <input type="number" min={0} step={50} value={anim.delayMs ?? 0} onChange={(e) => updateAnim(anim.id, { delayMs: Math.max(0, Number(e.target.value)) })} className={`${INPUT_CLS} font-mono`} />
                              </label>
                              <label className="space-y-0.5">
                                <span className={LABEL_CLS}>Repeticiones</span>
                                <input type="number" min={-1} max={10} value={anim.repeat ?? 1} onChange={(e) => updateAnim(anim.id, { repeat: Number(e.target.value) })} title="-1 = infinito" className={`${INPUT_CLS} font-mono`} />
                              </label>
                            </div>
                            <CurveEditor value={anim.easing} onChange={(easing) => updateAnim(anim.id, { easing })} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Advanced Motion Links (Morph / DataMotion / LayerSync / SmartCallout) */}
                <div className="space-y-2 border-t border-slate-100 dark:border-[#1E1E2B] pt-3">
                  <div className="flex items-center justify-between">
                    <span className={SECTION_TITLE_CLS}>Motion avanzado</span>
                    <button type="button" onClick={onOpenLayerSync} className="text-[10px] text-blue-600 inline-flex items-center gap-1 cursor-pointer">
                      <Link2 className="w-3 h-3" /> LayerSync
                    </button>
                  </div>
                  <label className="space-y-0.5 block">
                    <span className={LABEL_CLS}>Clave Morph entre diapositivas</span>
                    <input
                      type="text"
                      value={selectedEl.motionKey ?? ''}
                      placeholder="hero-title"
                      onChange={(e) => onUpdateElement(selectedEl.id, { motionKey: e.target.value || undefined })}
                      className={`${INPUT_CLS} font-mono`}
                    />
                  </label>
                  {isChartElement(selectedEl) && (
                    <label className="flex items-center justify-between text-[11px] cursor-pointer">
                      <span>MorphData (transición de datos)</span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedEl.morphData?.enabled)}
                        onChange={(e) =>
                          onUpdateElement(selectedEl.id, {
                            morphData: {
                              enabled: e.target.checked,
                              mode: (selectedEl.morphData?.mode ?? 'smooth') as MorphDataMode,
                              trigger: selectedEl.morphData?.trigger ?? 'onSlideEnter',
                              durationMs: selectedEl.morphData?.durationMs ?? 700,
                            },
                          })
                        }
                      />
                    </label>
                  )}
                  <select
                    value={selectedEl.dataMotion?.variableId ?? ''}
                    onChange={(e) => {
                      const varId = e.target.value;
                      onUpdateElement(selectedEl.id, {
                        dataMotion: varId
                          ? {
                              enabled: true,
                              variableId: varId,
                              property: selectedEl.dataMotion?.property ?? 'scale',
                              inputMin: 0,
                              inputMax: 100,
                              outputMin: 0.85,
                              outputMax: 1.25,
                              mode: 'continuous',
                              durationMs: 450,
                            }
                          : undefined,
                      });
                    }}
                    className={INPUT_CLS}
                  >
                    <option value="">Sin variable DataMotion</option>
                    {(project.presentationSettings?.dataFlow?.variables ?? []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({resolvedDataFlow.variablesById[v.id]?.formatted ?? v.value})
                      </option>
                    ))}
                  </select>
                  {selectedEl.dataMotion?.enabled && (
                    <select
                      value={selectedEl.dataMotion.property}
                      onChange={(e) =>
                        onUpdateElement(selectedEl.id, {
                          dataMotion: {
                            ...selectedEl.dataMotion!,
                            property: e.target.value as DataMotionProperty,
                          },
                        })
                      }
                      className={INPUT_CLS}
                    >
                      <option value="scale">Escala</option>
                      <option value="translateX">Mover X</option>
                      <option value="translateY">Mover Y</option>
                      <option value="opacity">Opacidad</option>
                      <option value="rotation">Rotación</option>
                      <option value="progress">Progreso gráfico</option>
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(selectedEl.id, {
                        smartCallout: selectedEl.smartCallout?.enabled
                          ? undefined
                          : {
                              enabled: true,
                              targetElementId: selectedEl.id,
                              label: 'Anotación',
                              body: 'Punto clave vinculado.',
                              connectorStyle: 'curved',
                              accentColor: '#2563EB',
                              showArrow: true,
                              autoAvoid: true,
                              offsetXMm: 52,
                              offsetYMm: -34,
                            },
                      })
                    }
                    className="w-full h-7 rounded-lg border border-slate-200 dark:border-[#29283B] text-[10.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#191A27]"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
                    {selectedEl.smartCallout?.enabled ? 'Quitar SmartCallout' : 'Añadir SmartCallout'}
                  </button>
                </div>

                {/* Manual Timeline Launcher (never opens automatically!) */}
                {onOpenTimeline && (
                  <button
                    type="button"
                    onClick={onOpenTimeline}
                    className="w-full h-8 rounded-lg border border-slate-200 dark:border-[#29283B] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-[#191A27] cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
                    {prefs.timelineVisible ? 'Timeline visible abajo' : 'Abrir Timeline (Keyframes)'}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
