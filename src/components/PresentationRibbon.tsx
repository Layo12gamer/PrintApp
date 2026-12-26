import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowRight,
  BarChart3,
  Bold,
  Bookmark,
  BookmarkPlus,
  Copy,
  Database,
  Download,
  FileCode2,
  Film,
  FlaskConical,
  Ghost,
  GitBranch,
  Grid3X3,
  Hand,
  Image as ImageIcon,
  Italic,
  Lasso,
  Link2,
  Minus,
  MousePointer2,
  Music,
  PaintBucket,
  Palette,
  PanelLeft,
  PanelRight,
  PenTool,
  Play,
  Plus,
  Presentation,
  Settings,
  Shapes,
  Sparkles,
  Square,
  Table2,
  Trash2,
  Type,
  Underline,
  Video,
  Wand2,
  Workflow,
  ZoomIn,
} from 'lucide-react';
import { MOTION_PRESETS, SLIDE_THEME_PALETTES, TRANSITION_CATALOG } from '../lib/motionEngine';
import {
  applyTextStylePatch,
  extractTextStyle,
  PRESENTATION_FONT_OPTIONS,
} from '../lib/presentationTextHelpers';
import { VECTOR_ICONS } from '../lib/vectorLibrary';
import {
  isTextElement,
  type ChartKind,
  type InfographicKind,
  type MotionPreset,
  type PageDocument,
  type PageElement,
  type PresentationEditorPrefs,
  type SlideThemePalette,
  type SlideTransition,
  type TransitionType,
} from '../types/print';

export type PresentationTool =
  | 'select'
  | 'lasso'
  | 'pen'
  | 'bucket'
  | 'text'
  | 'hand'
  | 'zoom';

interface PresentationRibbonProps {
  activeSlide: PageDocument;
  prefs: PresentationEditorPrefs;
  selectedElement: PageElement | null;
  activeTool: PresentationTool;
  ghostFrameEnabled: boolean;
  bucketColor: string;
  onChangeBucketColor: (color: string) => void;
  onChangeTool: (tool: PresentationTool) => void;
  onUpdatePrefs: (patch: Partial<PresentationEditorPrefs>) => void;
  onUpdateSlide: (patch: Partial<PageDocument>) => void;
  onUpdateElement: (id: string, patch: Partial<PageElement>) => void;
  onToggleGhostFrame: () => void;
  onOpenGhostFrameSettings: () => void;
  onAddSlide: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onInsertText: () => void;
  onInsertShape: (shapeType?: 'rounded-rect' | 'rectangle' | 'ellipse' | 'triangle' | 'arrow-right' | 'line') => void;
  onInsertIcon: (iconKey: string) => void;
  onInsertTable: () => void;
  onInsertImage: () => void;
  onInsertSvg: () => void;
  onInsertChart: (kind: ChartKind) => void;
  onInsertInfographic: (kind: InfographicKind) => void;
  onInsertMedia: (kind: 'video' | 'audio') => void;
  onApplyTheme: (palette: SlideThemePalette) => void;
  onApplyTransitionPreset: (transition: SlideTransition) => void;
  onApplyMotionPreset: (preset: MotionPreset) => void;
  onPreviewMotionPreset: (preset: MotionPreset) => void;
  onOpenTransitionsGallery: () => void;
  onOpenAnimationsGallery: () => void;
  onStartPresentation: (fromCurrent: boolean, presenterMode: boolean) => void;
  onOpenExportModal: () => void;
  onSaveAsTemplate: () => void;
  onOpenAiDeckPrompt: () => void;
  onOpenDataFlow: (tab?: 'variables' | 'tables' | 'lab') => void;
  onOpenSnapMotion: () => void;
  onOpenLayerSync: () => void;
  onOpenSceneFlow: () => void;
  onOpenSettingsModal: (tab?: 'interfaz' | 'navegacion' | 'edicion' | 'animacion' | 'presentacion') => void;
}

type PresTab =
  | 'archivo'
  | 'inicio'
  | 'insertar'
  | 'diseno'
  | 'transiciones'
  | 'animaciones'
  | 'motion'
  | 'presentacion'
  | 'revisar'
  | 'vista'
  | 'configuracion';

const TABS: Array<{ id: PresTab; label: string }> = [
  { id: 'archivo', label: 'Archivo' },
  { id: 'inicio', label: 'Inicio' },
  { id: 'insertar', label: 'Insertar' },
  { id: 'diseno', label: 'Diseño' },
  { id: 'transiciones', label: 'Transiciones' },
  { id: 'animaciones', label: 'Animaciones' },
  { id: 'motion', label: 'Motion' },
  { id: 'presentacion', label: 'Presentación' },
  { id: 'revisar', label: 'Revisar' },
  { id: 'vista', label: 'Vista' },
  { id: 'configuracion', label: 'Configuración' },
];

const QUICK_TRANSITIONS: TransitionType[] = [
  'none',
  'fade',
  'push',
  'slide',
  'reveal',
  'split',
  'cover',
  'zoom',
  'morph',
];

const TOOL_ITEMS: Array<{
  id: PresentationTool;
  label: string;
  tip: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'select', label: 'Seleccionar', tip: 'Seleccionar, mover, redimensionar o hacer marco (V)', icon: MousePointer2 },
  { id: 'lasso', label: 'Lazo', tip: 'Selección libre por trazado (L)', icon: Lasso },
  { id: 'pen', label: 'Pluma', tip: 'Crear y editar trazados vectoriales Bézier (P)', icon: PenTool },
  { id: 'bucket', label: 'Cubeta', tip: 'Rellenar formas, trazados cerrados o fondo (G)', icon: PaintBucket },
  { id: 'text', label: 'Texto', tip: 'Hacer clic en la diapositiva para escribir texto (T)', icon: Type },
  { id: 'hand', label: 'Mano', tip: 'Desplazar el lienzo sin mover objetos (H o Espacio)', icon: Hand },
  { id: 'zoom', label: 'Zoom', tip: 'Acercar con clic / alejar con Alt+clic (Z)', icon: ZoomIn },
];

export const PresentationRibbon: React.FC<PresentationRibbonProps> = ({
  activeSlide,
  prefs,
  selectedElement,
  activeTool,
  ghostFrameEnabled,
  bucketColor,
  onChangeBucketColor,
  onChangeTool,
  onUpdatePrefs,
  onUpdateSlide,
  onUpdateElement,
  onToggleGhostFrame,
  onOpenGhostFrameSettings,
  onAddSlide,
  onDuplicateSelected,
  onDeleteSelected,
  onInsertText,
  onInsertShape,
  onInsertIcon,
  onInsertTable,
  onInsertImage,
  onInsertSvg,
  onInsertChart,
  onInsertInfographic,
  onInsertMedia,
  onApplyTheme,
  onApplyTransitionPreset,
  onApplyMotionPreset,
  onPreviewMotionPreset,
  onOpenTransitionsGallery,
  onOpenAnimationsGallery,
  onStartPresentation,
  onOpenExportModal,
  onSaveAsTemplate,
  onOpenAiDeckPrompt,
  onOpenDataFlow,
  onOpenSnapMotion,
  onOpenLayerSync,
  onOpenSceneFlow,
  onOpenSettingsModal,
}) => {
  const [tab, setTab] = useState<PresTab>('inicio');
  const [openMenu, setOpenMenu] = useState<'shapes' | 'charts' | 'infographics' | 'icons' | null>(null);

  const hasSelected = Boolean(selectedElement);
  const textStyle =
    selectedElement && isTextElement(selectedElement)
      ? extractTextStyle(selectedElement.html)
      : null;

  const updateText = (patch: Parameters<typeof applyTextStylePatch>[1]) => {
    if (!selectedElement || !isTextElement(selectedElement)) return;
    onUpdateElement(selectedElement.id, {
      html: applyTextStylePatch(selectedElement.html, patch),
    });
  };

  const btn =
    'h-8 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 border border-slate-200/80 dark:border-[#2A293C] bg-white dark:bg-[#14141D] hover:bg-slate-50 dark:hover:bg-[#1D1D29] text-slate-700 dark:text-zinc-200 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40';
  const activeBtn =
    'h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 border border-blue-600 bg-blue-600 text-white whitespace-nowrap cursor-pointer transition-colors';
  const divider = <div className="h-6 w-px bg-slate-200 dark:bg-[#262538] mx-1 shrink-0" />;

  return (
    <div className="shrink-0 border-b border-slate-200 dark:border-[#232232] bg-slate-50/95 dark:bg-[#0C0C12] flex flex-col select-none relative z-30">
      {/* Category Navigation Bar */}
      <div className="px-3 h-8 border-b border-slate-200/70 dark:border-[#1E1E2B] flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setOpenMenu(null);
              }}
              className={`px-2.5 h-6 rounded-md text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-white dark:bg-[#1E1E2B] text-blue-600 dark:text-blue-400 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {hasSelected && (
          <span className="hidden md:inline-flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-zinc-400 shrink-0">
            Seleccionado: <strong className="text-slate-700 dark:text-zinc-200 truncate max-w-[140px]">{selectedElement?.name}</strong>
          </span>
        )}
      </div>

      {/* Visual Toolbar Body */}
      <div className="px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto min-h-[48px]">
        {/* ══ ARCHIVO ══ */}
        {tab === 'archivo' && (
          <>
            <button type="button" onClick={onSaveAsTemplate} className={btn} title="Guardar esta presentación como plantilla reutilizable">
              <BookmarkPlus className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span>Guardar como plantilla</span>
            </button>
            <button type="button" onClick={onOpenExportModal} className={btn} title="Exportar a PowerPoint, ODP, Beamer, PNG o WebM">
              <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Exportar (PPTX / ODP / PNG)</span>
            </button>
            <button type="button" onClick={onOpenAiDeckPrompt} className={btn} title="Generar diapositivas completas con IA">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span>Generar con IA</span>
            </button>
          </>
        )}

        {/* ══ INICIO (Tools + Slide + Contextual Text Formatting) ══ */}
        {tab === 'inicio' && (
          <>
            <button type="button" onClick={onAddSlide} className={activeBtn} title="Añadir nueva diapositiva">
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Diapositiva</span>
            </button>
            {divider}

            {/* Primary Graphic & Interaction Tools */}
            <div className="flex items-center gap-0.5 bg-slate-200/60 dark:bg-[#171722] p-0.5 rounded-lg shrink-0">
              {TOOL_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeTool(item.id)}
                    title={item.tip}
                    className={`h-7 px-2 rounded-md text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#252538] text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span className="hidden xl:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Bucket Color Picker right beside Bucket when active */}
            {activeTool === 'bucket' && (
              <label className="inline-flex items-center gap-1 px-2 h-8 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/35 text-[10.5px] font-medium text-blue-700 dark:text-blue-300 shrink-0 cursor-pointer">
                <input
                  type="color"
                  value={bucketColor}
                  onChange={(e) => onChangeBucketColor(e.target.value)}
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                />
                <span>Relleno</span>
              </label>
            )}

            {divider}

            {/* Live Contextual Typography Bar when editing text! */}
            {selectedElement && isTextElement(selectedElement) && textStyle ? (
              <>
                <select
                  value={textStyle.fontFamily}
                  onChange={(e) => updateText({ fontFamily: e.target.value })}
                  title="Familia tipográfica"
                  className="h-8 px-2 max-w-[138px] rounded-lg border border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D] text-[11px]"
                >
                  {!PRESENTATION_FONT_OPTIONS.some((f) => f.value === textStyle.fontFamily) && (
                    <option value={textStyle.fontFamily}>{textStyle.fontFamily}</option>
                  )}
                  {PRESENTATION_FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={6}
                  max={180}
                  value={textStyle.fontSizePt}
                  onChange={(e) => updateText({ fontSizePt: Number(e.target.value) })}
                  title="Tamaño (pt)"
                  className="h-8 w-14 px-2 rounded-lg border border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D] text-[11px] font-mono"
                />
                <button type="button" onClick={() => updateText({ bold: !textStyle.bold })} title="Negrita" className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${textStyle.bold ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D]'}`}>
                  <Bold className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
                <button type="button" onClick={() => updateText({ italic: !textStyle.italic })} title="Cursiva" className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${textStyle.italic ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D]'}`}>
                  <Italic className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
                <button type="button" onClick={() => updateText({ underline: !textStyle.underline })} title="Subrayado" className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${textStyle.underline ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D]'}`}>
                  <Underline className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
                <input
                  type="color"
                  title="Color del texto"
                  value={/^#[0-9a-f]{6}$/i.test(textStyle.color) ? textStyle.color : '#111827'}
                  onChange={(e) => updateText({ color: e.target.value })}
                  className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                />
                <button type="button" onClick={() => updateText({ textAlign: 'left' })} title="Alinear izquierda" className={`h-8 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${textStyle.textAlign === 'left' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D]'}`}>
                  <AlignLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <button type="button" onClick={() => updateText({ textAlign: 'center' })} title="Centrar" className={`h-8 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${textStyle.textAlign === 'center' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D]'}`}>
                  <AlignCenter className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <button type="button" onClick={() => updateText({ textAlign: 'right' })} title="Alinear derecha" className={`h-8 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${textStyle.textAlign === 'right' ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D]'}`}>
                  <AlignRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={onInsertText} className={btn} title="Insertar cuadro de texto">
                  <Type className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Texto</span>
                </button>
                <button type="button" onClick={onInsertImage} className={btn} title="Insertar imagen">
                  <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Imagen</span>
                </button>
                <button type="button" onClick={() => onInsertShape('rounded-rect')} className={btn} title="Insertar forma">
                  <Square className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Forma</span>
                </button>
                <button type="button" onClick={() => onInsertChart('column')} className={btn} title="Insertar gráfico">
                  <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Gráfico</span>
                </button>
              </>
            )}

            {hasSelected && (
              <>
                {divider}
                <button type="button" onClick={onDuplicateSelected} className={btn} title="Duplicar selección">
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
                <button type="button" onClick={onDeleteSelected} className={`${btn} text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30`} title="Eliminar selección">
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </>
            )}
          </>
        )}

        {/* ══ INSERTAR ══ */}
        {tab === 'insertar' && (
          <>
            <button type="button" onClick={onInsertText} className={btn} title="Insertar cuadro de texto editable">
              <Type className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Texto</span>
            </button>
            <button type="button" onClick={onInsertImage} className={btn} title="Insertar imagen desde archivo">
              <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Imagen</span>
            </button>
            <button type="button" onClick={() => onInsertMedia('video')} className={btn} title="Insertar vídeo">
              <Video className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Vídeo</span>
            </button>
            <button type="button" onClick={() => onInsertMedia('audio')} className={btn} title="Insertar pista de audio">
              <Music className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Audio</span>
            </button>
            {divider}

            {/* Shapes Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'shapes' ? null : 'shapes')}
                className={openMenu === 'shapes' ? activeBtn : btn}
                title="Insertar formas geométricas"
              >
                <Shapes className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Formas ▾</span>
              </button>
            </div>
            <button type="button" onClick={() => onInsertShape('line')} className={btn} title="Insertar línea">
              <Minus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Línea</span>
            </button>
            <button type="button" onClick={() => onInsertShape('arrow-right')} className={btn} title="Insertar flecha">
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Flecha</span>
            </button>
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'icons' ? null : 'icons')}
              className={openMenu === 'icons' ? activeBtn : btn}
              title="Insertar icono vectorial SVG"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Iconos ▾</span>
            </button>
            {divider}
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'charts' ? null : 'charts')}
              className={openMenu === 'charts' ? activeBtn : btn}
              title="Insertar gráficos editables"
            >
              <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Gráficos ▾</span>
            </button>
            <button type="button" onClick={onInsertTable} className={btn} title="Insertar tabla editable">
              <Table2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Tabla</span>
            </button>
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'infographics' ? null : 'infographics')}
              className={openMenu === 'infographics' ? activeBtn : btn}
              title="Insertar diagramas e infografías"
            >
              <GitBranch className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Infografías ▾</span>
            </button>
            <button type="button" onClick={onInsertSvg} className={btn} title="Importar gráfico SVG">
              <FileCode2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>SVG</span>
            </button>
          </>
        )}

        {/* ══ DISEÑO ══ */}
        {tab === 'diseno' && (
          <>
            <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1 mr-1 whitespace-nowrap">
              <Palette className="w-3.5 h-3.5" strokeWidth={1.75} /> Temas:
            </span>
            {SLIDE_THEME_PALETTES.map((pal) => (
              <button key={pal.id} type="button" onClick={() => onApplyTheme(pal)} className={btn} title={`Aplicar tema ${pal.name}`}>
                <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: pal.background }} />
                <span className="w-3.5 h-3.5 rounded-full -ml-2 border border-white" style={{ backgroundColor: pal.accent }} />
                <span>{pal.name}</span>
              </button>
            ))}
            {divider}
            <label className={`${btn} cursor-pointer`} title="Color de fondo de esta diapositiva">
              <input
                type="color"
                value={activeSlide.backgroundFill?.color || '#FFFFFF'}
                onChange={(e) => onUpdateSlide({ backgroundFill: { type: 'solid', color: e.target.value } })}
                className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent"
              />
              <span>Fondo</span>
            </label>
            <button type="button" onClick={() => onUpdatePrefs({ showGrid: !prefs.showGrid })} className={prefs.showGrid ? activeBtn : btn} title="Mostrar u ocultar cuadrícula">
              <Grid3X3 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Cuadrícula</span>
            </button>
            <button type="button" onClick={onOpenSceneFlow} className={btn} title="Organizar escenas narrativas">
              <Workflow className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span>SceneFlow</span>
            </button>
          </>
        )}

        {/* ══ TRANSICIONES (Visual Quick Presets + "+ Más") ══ */}
        {tab === 'transiciones' && (
          <>
            {QUICK_TRANSITIONS.map((type) => {
              const meta = TRANSITION_CATALOG.find((t) => t.type === type);
              const isCurrent = (activeSlide.transition?.type ?? 'fade') === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    onApplyTransitionPreset({
                      ...(activeSlide.transition ?? { durationMs: meta?.defaultDurationMs ?? 550, easing: { name: 'expoOut' }, advanceOnClick: true }),
                      type,
                      durationMs: meta?.defaultDurationMs ?? 550,
                    })
                  }
                  title={meta?.description ?? type}
                  className={`h-9 px-2.5 rounded-lg border flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-all ${
                    isCurrent
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-[#2A293C] bg-white dark:bg-[#14141D] text-slate-700 dark:text-zinc-200 hover:border-blue-400'
                  }`}
                >
                  <span className="w-4 h-3 rounded-[2px] border border-current/40 bg-current/15 shrink-0" />
                  <span>{meta?.label ?? type}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenTransitionsGallery}
              className={activeBtn}
              title="Abrir la galería completa de 23 transiciones con búsqueda y vista previa"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Más</span>
            </button>
          </>
        )}

        {/* ══ ANIMACIONES (Grouped Visual Presets + "+ Más") ══ */}
        {tab === 'animaciones' && (
          <>
            {!hasSelected && (
              <span className="text-[11px] text-slate-500 whitespace-nowrap mr-1">
                Selecciona un objeto para animar:
              </span>
            )}
            {MOTION_PRESETS.filter((p) => p.category === 'entrance').slice(0, 4).map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={!hasSelected}
                onMouseEnter={() => { if (hasSelected) onPreviewMotionPreset(preset); }}
                onClick={() => onApplyMotionPreset(preset)}
                title={`Entrada: ${preset.description}`}
                className={btn}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>{preset.name}</span>
              </button>
            ))}
            {MOTION_PRESETS.filter((p) => p.category === 'emphasis').slice(0, 2).map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={!hasSelected}
                onMouseEnter={() => { if (hasSelected) onPreviewMotionPreset(preset); }}
                onClick={() => onApplyMotionPreset(preset)}
                title={`Énfasis: ${preset.description}`}
                className={btn}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span>{preset.name}</span>
              </button>
            ))}
            {MOTION_PRESETS.filter((p) => p.category === 'exit').slice(0, 1).map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={!hasSelected}
                onMouseEnter={() => { if (hasSelected) onPreviewMotionPreset(preset); }}
                onClick={() => onApplyMotionPreset(preset)}
                title={`Salida: ${preset.description}`}
                className={btn}
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span>{preset.name}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenAnimationsGallery}
              className={activeBtn}
              title="Abrir galería completa por categorías con previsualización temporal"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Más</span>
            </button>
          </>
        )}

        {/* ══ MOTION ══ */}
        {tab === 'motion' && (
          <>
            <button
              type="button"
              onClick={() => onUpdatePrefs({ timelineVisible: !prefs.timelineVisible })}
              className={prefs.timelineVisible ? activeBtn : btn}
              title="Abrir o cerrar la línea de tiempo (inicia oculta por defecto)"
            >
              <Film className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{prefs.timelineVisible ? 'Ocultar timeline' : 'Abrir timeline'}</span>
            </button>
            <button type="button" onClick={onToggleGhostFrame} className={ghostFrameEnabled ? activeBtn : btn} title="Mostrar siluetas de posiciones anteriores/siguientes (Shift+O)">
              <Ghost className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>GhostFrame</span>
            </button>
            <button type="button" onClick={onOpenGhostFrameSettings} className={btn} title="Configurar opacidad, color y atajo de GhostFrame">
              <Settings className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Ajustes GhostFrame</span>
            </button>
            <button type="button" onClick={onOpenSnapMotion} className={btn} title="Biblioteca de presets reutilizables de animación">
              <Bookmark className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span>SnapMotion</span>
            </button>
            <button type="button" onClick={onOpenLayerSync} className={btn} title="Sincronizar elementos entre múltiples diapositivas">
              <Link2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>LayerSync</span>
            </button>
            <button type="button" onClick={() => onOpenDataFlow('variables')} className={btn} title="Variables, fórmulas y datos en vivo">
              <Database className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span>DataFlow</span>
            </button>
          </>
        )}

        {/* ══ PRESENTACIÓN ══ */}
        {tab === 'presentacion' && (
          <>
            <button type="button" onClick={() => onStartPresentation(false, false)} className={activeBtn} title="Iniciar desde la primera diapositiva">
              <Play className="w-3.5 h-3.5 fill-current" strokeWidth={1.75} />
              <span>Desde el inicio</span>
            </button>
            <button type="button" onClick={() => onStartPresentation(true, false)} className={btn} title="Iniciar desde la diapositiva actual">
              <Play className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Desde la actual</span>
            </button>
            <button type="button" onClick={() => onStartPresentation(true, true)} className={btn} title="Abrir vista de presentador con notas">
              <Presentation className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
              <span>Vista de presentador</span>
            </button>
          </>
        )}

        {/* ══ REVISAR ══ */}
        {tab === 'revisar' && (
          <>
            <button type="button" onClick={() => onOpenDataFlow('variables')} className={btn}>
              <Database className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span>Variables y fórmulas</span>
            </button>
            <button type="button" onClick={() => onOpenDataFlow('lab')} className={btn}>
              <FlaskConical className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
              <span>Visual Data Lab</span>
            </button>
            <button type="button" onClick={onOpenLayerSync} className={btn}>
              <Link2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Vínculos LayerSync</span>
            </button>
          </>
        )}

        {/* ══ VISTA ══ */}
        {tab === 'vista' && (
          <>
            <button type="button" onClick={() => onUpdatePrefs({ showSlidePanel: !prefs.showSlidePanel })} className={prefs.showSlidePanel ? activeBtn : btn}>
              <PanelLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Diapositivas</span>
            </button>
            <button type="button" onClick={() => onUpdatePrefs({ showInspector: !prefs.showInspector })} className={prefs.showInspector ? activeBtn : btn}>
              <PanelRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Inspector</span>
            </button>
            <button type="button" onClick={() => onUpdatePrefs({ timelineVisible: !prefs.timelineVisible })} className={prefs.timelineVisible ? activeBtn : btn}>
              <Film className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Timeline</span>
            </button>
            <button type="button" onClick={() => onUpdatePrefs({ showGrid: !prefs.showGrid })} className={prefs.showGrid ? activeBtn : btn}>
              <Grid3X3 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Cuadrícula</span>
            </button>
            <button type="button" onClick={() => onChangeTool(activeTool === 'hand' ? 'select' : 'hand')} className={activeTool === 'hand' ? activeBtn : btn}>
              <Hand className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Mano</span>
            </button>
            <button type="button" onClick={onToggleGhostFrame} className={ghostFrameEnabled ? activeBtn : btn}>
              <Ghost className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>GhostFrame</span>
            </button>
          </>
        )}

        {/* ══ CONFIGURACIÓN ══ */}
        {tab === 'configuracion' && (
          <>
            <button type="button" onClick={() => onOpenSettingsModal('navegacion')} className={activeBtn}>
              <Settings className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Navegación y rueda del ratón</span>
            </button>
            <button type="button" onClick={() => onOpenSettingsModal('interfaz')} className={btn}>
              <span>Interfaz y paneles</span>
            </button>
            <button type="button" onClick={() => onOpenSettingsModal('edicion')} className={btn}>
              <span>Edición y guías</span>
            </button>
            <button type="button" onClick={() => onOpenSettingsModal('animacion')} className={btn}>
              <span>Animación y timeline</span>
            </button>
            <button type="button" onClick={() => onOpenSettingsModal('presentacion')} className={btn}>
              <span>Modo presentación</span>
            </button>
          </>
        )}
      </div>

      {/* Contextual Insert Popover Strip (Shapes / Icons / Charts / Infographics) */}
      {tab === 'insertar' && openMenu && (
        <div className="px-3 py-2 border-t border-slate-200 dark:border-[#232232] bg-white dark:bg-[#111119] flex items-center gap-1.5 overflow-x-auto shadow-sm">
          {openMenu === 'shapes' &&
            ([
              ['rounded-rect', 'Tarjeta redondeada'],
              ['rectangle', 'Rectángulo'],
              ['ellipse', 'Círculo / Elipse'],
              ['triangle', 'Triángulo'],
              ['arrow-right', 'Flecha'],
              ['line', 'Línea'],
            ] as const).map(([st, lbl]) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  onInsertShape(st);
                  setOpenMenu(null);
                }}
                className={btn}
              >
                <Shapes className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
                <span>{lbl}</span>
              </button>
            ))}

          {openMenu === 'charts' &&
            ([
              ['column', 'Columnas'],
              ['bar', 'Barras'],
              ['line', 'Líneas'],
              ['area', 'Área'],
              ['pie', 'Circular'],
              ['donut', 'Anillo'],
              ['radar', 'Radar'],
              ['scatter', 'Dispersión'],
            ] as Array<[ChartKind, string]>).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  onInsertChart(k);
                  setOpenMenu(null);
                }}
                className={btn}
              >
                <BarChart3 className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
                <span>{lbl}</span>
              </button>
            ))}

          {openMenu === 'infographics' &&
            ([
              ['process', 'Proceso'],
              ['timeline', 'Línea temporal'],
              ['pyramid', 'Pirámide'],
              ['funnel', 'Embudo'],
              ['comparison', 'Comparativa'],
              ['orgchart', 'Organigrama'],
              ['kpi-strip', 'Franja KPI'],
              ['cycle', 'Ciclo'],
            ] as Array<[InfographicKind, string]>).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  onInsertInfographic(k);
                  setOpenMenu(null);
                }}
                className={btn}
              >
                <GitBranch className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
                <span>{lbl}</span>
              </button>
            ))}

          {openMenu === 'icons' &&
            VECTOR_ICONS.slice(0, 20).map((ic) => (
              <button
                key={ic.key}
                type="button"
                onClick={() => {
                  onInsertIcon(ic.key);
                  setOpenMenu(null);
                }}
                title={ic.label}
                className="h-9 w-9 rounded-lg border border-slate-200 dark:border-[#2A293C] bg-slate-50 dark:bg-[#171723] hover:border-blue-500 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <svg viewBox={ic.viewBox} className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {ic.paths.map((d, idx) => (
                    <path key={idx} d={d} />
                  ))}
                </svg>
              </button>
            ))}
          <button
            type="button"
            onClick={() => setOpenMenu(null)}
            className="ml-auto text-[11px] text-slate-400 hover:text-slate-700 px-2 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
};
