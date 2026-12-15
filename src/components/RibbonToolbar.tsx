import React, { useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  AudioLines,
  BookOpenCheck,
  Bot,
  Check,
  ChevronDown,
  Circle,
  ClipboardPaste,
  Columns2,
  CopyPlus,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  Grid2x2,
  Group,
  History,
  ImagePlus,
  Layers,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Magnet,
  Maximize,
  Maximize2,
  Minus,
  Paintbrush,
  Palette,
  PanelLeft,
  PanelRight,
  Printer,
  Puzzle,
  RectangleHorizontal,
  Ruler,
  Save,
  Search,
  Shapes,
  Sparkles,
  SpellCheck,
  SplitSquareVertical,
  Square,
  Star,
  Table2,
  Type,
  Ungroup,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BUILT_IN_TEXT_STYLES,
  type TextCountSummary,
} from '../lib/textStyles';
import type {
  DrawingTool,
  LeftPanelTab,
  MarginsMm,
  PageDocument,
  PaperOrientation,
  PaperPresetId,
  RibbonCategory,
  ShapeKind,
  SmartTemplatePresetId,
  TextStyleDefinition,
} from '../types/print';
import type { AlignAction } from './EditorToolbar';
import type {
  ActiveTextFormatState,
  RichTextCommandApi,
} from './RichTextSurface';

interface RibbonToolbarProps {
  activeTab: RibbonCategory;
  onSelectTab: (tab: RibbonCategory) => void;
  page: PageDocument;
  hasSelection: boolean;
  selectedCount: number;
  hasGroupedSelection: boolean;
  textEditingTarget: 'none' | 'document' | string;
  activeTextFormat: ActiveTextFormatState;
  formatPainterArmed: boolean;
  spellCheckEnabled: boolean;
  customTextStyles: TextStyleDefinition[];
  textCounts: TextCountSummary;
  zoom: number;
  drawingTool: DrawingTool;
  showRulers: boolean;
  showGrid: boolean;
  snapToGrid: boolean;
  showMarginGuides: boolean;
  snapToGuides: boolean;
  leftDrawerOpen: boolean;
  rightCollapsed: boolean;
  viewLayout: 'single' | 'double' | 'continuous';
  onChangeViewLayout: (layout: 'single' | 'double' | 'continuous') => void;
  onToggleDocumentBodyMode: () => void;
  onInsertTextBoxMode: () => void;
  onRichTextCommand: (fn: (api: RichTextCommandApi) => void) => void;
  onToggleFormatPainter: () => void;
  onSaveCustomTextStyle: (name: string) => void;
  onOpenFindReplace: () => void;
  onToggleSpellCheck: () => void;
  onOpenLeftTab: (tab: LeftPanelTab) => void;
  onToggleLeftDrawer: () => void;
  onToggleRightPanel: () => void;
  onSaveVersionSnapshot: () => void;
  onImportImages: () => void;
  onImportDocument: () => void;
  onImportFromUrl: () => void;
  onPasteSystemClipboard: () => void;
  onInsertShape: (shapeType: ShapeKind) => void;
  pendingShapeToDraw?: ShapeKind | null;
  onArmDrawShape?: (shapeType: ShapeKind) => void;
  onInsertTable?: (rows: number, cols: number) => void;
  onInsertPageBreak?: () => void;
  onInsertHyperlink?: () => void;
  onAddPage: () => void;
  onDuplicatePage: () => void;
  onAlign: (action: AlignAction) => void;
  onLayerAction: (action: 'front' | 'back' | 'forward' | 'backward') => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onApplyQuickTemplate: (preset: SmartTemplatePresetId) => void;
  onChangePaperPreset: (preset: PaperPresetId) => void;
  onToggleOrientation: () => void;
  onApplyMarginsPreset: (margins: MarginsMm) => void;
  onZoomChange: (zoom: number) => void;
  onZoomPreset: (mode: 'fit' | 'full' | 'width' | 'center') => void;
  onToggleViewFlag: (
    flag:
      | 'showRulers'
      | 'showGrid'
      | 'snapToGrid'
      | 'showMarginGuides'
      | 'snapToGuides'
  ) => void;
  onOpenPrintCenter: () => void;
  onExportPdf: () => void;
  onOpenQueue: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  helperOpen?: boolean;
  onToggleHelper?: () => void;
  onOpenHelperSection?: (section: 'chat' | 'fonts' | 'audio' | 'vision') => void;
  onTriggerHelperPrompt?: (prompt: string) => void;
}

const CATEGORIES: Array<{ id: RibbonCategory; label: string }> = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'insertar', label: 'Insertar' },
  { id: 'diseno', label: 'Diseño' },
  { id: 'revisar', label: 'Revisar' },
  { id: 'vista', label: 'Vista' },
  { id: 'complementos', label: 'Complementos' },
  { id: 'helper', label: 'Helper' },
];

const RibbonGroup: React.FC<{
  label: string;
  children: React.ReactNode;
  last?: boolean;
}> = ({ label, children, last }) => (
  <div
    className={`flex flex-col justify-between px-3 py-1 shrink-0 ${
      last ? '' : 'border-r border-[#EDE9FE] dark:border-slate-800'
    }`}
  >
    <div className="flex items-center gap-1.5 min-h-[42px]">{children}</div>
    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 text-center leading-none pt-0.5 whitespace-nowrap">
      {label}
    </span>
  </div>
);

const RibbonTileButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
}> = ({ icon, label, active, disabled, title, onClick }) => (
  <button
    type="button"
    disabled={disabled}
    title={title ?? label}
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-lg min-w-[54px] h-[42px] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
      active
        ? 'bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-300'
        : 'text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
    }`}
  >
    <span className="shrink-0">{icon}</span>
    <span className="text-[10px] leading-tight">{label}</span>
  </button>
);

const RibbonIconButton: React.FC<{
  icon: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
}> = ({ icon, active, disabled, title, onClick }) => (
  <button
    type="button"
    disabled={disabled}
    title={title}
    onClick={onClick}
    className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
      active
        ? 'bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-300'
        : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
    }`}
  >
    {icon}
  </button>
);

export const RibbonToolbar: React.FC<RibbonToolbarProps> = ({
  activeTab,
  onSelectTab,
  page,
  hasSelection,
  selectedCount,
  hasGroupedSelection,
  textEditingTarget,
  activeTextFormat,
  formatPainterArmed,
  spellCheckEnabled,
  customTextStyles,
  textCounts,
  zoom,
  showRulers,
  showGrid,
  snapToGrid,
  showMarginGuides,
  snapToGuides,
  leftDrawerOpen,
  rightCollapsed,
  viewLayout,
  onChangeViewLayout,
  onToggleDocumentBodyMode,
  onInsertTextBoxMode,
  onRichTextCommand,
  onToggleFormatPainter,
  onSaveCustomTextStyle,
  onOpenFindReplace,
  onToggleSpellCheck,
  onOpenLeftTab,
  onToggleLeftDrawer,
  onToggleRightPanel,
  onSaveVersionSnapshot,
  onImportImages,
  onImportDocument,
  onImportFromUrl,
  onPasteSystemClipboard,
  onInsertShape,
  pendingShapeToDraw = null,
  onArmDrawShape,
  onInsertTable,
  onInsertPageBreak,
  onInsertHyperlink,
  onAddPage,
  onDuplicatePage,
  onAlign,
  onLayerAction,
  onGroupSelected,
  onUngroupSelected,
  onApplyQuickTemplate,
  onChangePaperPreset,
  onToggleOrientation,
  onApplyMarginsPreset,
  onZoomChange,
  onZoomPreset,
  onToggleViewFlag,
  onOpenPrintCenter,
  onExportPdf,
  onOpenQueue,
  onOpenSettings,
  onOpenHelp,
  helperOpen = false,
  onToggleHelper,
  onOpenHelperSection,
  onTriggerHelperPrompt,
}) => {
  const [paragraphOpen, setParagraphOpen] = useState(false);
  const [stylesMenuOpen, setStylesMenuOpen] = useState(false);
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [hoverTableCell, setHoverTableCell] = useState<{ r: number; c: number }>({
    r: 3,
    c: 3,
  });

  const isEditingRichText = textEditingTarget !== 'none';
  const allStyles = [...BUILT_IN_TEXT_STYLES, ...customTextStyles];

  const applyStyleSafe = (style: TextStyleDefinition) => {
    if (!isEditingRichText) {
      onToggleDocumentBodyMode();
      setTimeout(() => {
        onRichTextCommand((api) => api.applyTextStyle(style));
      }, 60);
    } else {
      onRichTextCommand((api) => api.applyTextStyle(style));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-[#EDE9FE] dark:border-slate-800 shrink-0 select-none z-20">
      {/* Category Tab Strip */}
      <div className="flex items-center justify-between px-4 border-b border-[#F3F0FA] dark:border-slate-800/80 bg-[#FAF9FE]/70 dark:bg-slate-900">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const isActive = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectTab(cat.id)}
                className={`relative px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#6D28D9] dark:text-[#A78BFA] font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.label}
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#6D28D9] dark:bg-[#A78BFA]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Subtle active page summary */}
        <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            {page.paperPreset} · {page.orientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="tabular-nums">
            {textCounts.pageWords} palabras
          </span>
        </div>
      </div>

      {/* Ribbon Content Strip */}
      <div className="flex items-stretch overflow-x-auto no-scrollbar px-2 py-1 bg-white dark:bg-slate-900 min-h-[64px]">
        {/* 1. INICIO */}
        {activeTab === 'inicio' && (
          <>
            <RibbonGroup label="Texto">
              <RibbonTileButton
                icon={<Type className="w-4 h-4" />}
                label={textEditingTarget === 'document' ? 'Escribiendo' : 'Insertar texto'}
                active={textEditingTarget === 'document'}
                title="Activar o desactivar escritura directa en la hoja"
                onClick={onToggleDocumentBodyMode}
              />
              <RibbonTileButton
                icon={<Square className="w-4 h-4" />}
                label="Cuadro"
                title="Insertar cuadro de texto flotante"
                onClick={onInsertTextBoxMode}
              />
              <div className="relative">
                <RibbonTileButton
                  icon={<AlignLeft className="w-4 h-4" />}
                  label="Párrafo"
                  active={paragraphOpen}
                  title="Listas, sangrías e interlineado"
                  onClick={() => setParagraphOpen((v) => !v)}
                />
                {paragraphOpen && (
                  <div
                    onMouseLeave={() => setParagraphOpen(false)}
                    className="absolute left-0 top-full mt-1 z-50 w-56 rounded-xl bg-white dark:bg-slate-900 border border-[#EDE9FE] dark:border-slate-700 shadow-xl p-2.5 space-y-2 text-xs"
                  >
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      Párrafo y listas
                    </p>
                    <div className="flex items-center gap-1">
                      <RibbonIconButton
                        icon={<List className="w-4 h-4" />}
                        title="Lista con viñetas"
                        disabled={!isEditingRichText}
                        onClick={() => onRichTextCommand((api) => api.toggleBulletList())}
                      />
                      <RibbonIconButton
                        icon={<ListOrdered className="w-4 h-4" />}
                        title="Lista numerada"
                        disabled={!isEditingRichText}
                        onClick={() => onRichTextCommand((api) => api.toggleNumberedList())}
                      />
                      <RibbonIconButton
                        icon={<Paintbrush className="w-4 h-4" />}
                        active={formatPainterArmed}
                        title="Copiar formato"
                        disabled={!isEditingRichText}
                        onClick={onToggleFormatPainter}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                      {[1.0, 1.15, 1.35, 1.5, 2.0].map((lh) => (
                        <button
                          key={lh}
                          type="button"
                          disabled={!isEditingRichText}
                          onClick={() => {
                            onRichTextCommand((api) => api.setLineHeight(lh));
                            setParagraphOpen(false);
                          }}
                          className={`h-7 px-2 rounded-md text-[11px] text-left cursor-pointer disabled:opacity-40 ${
                            Math.abs(activeTextFormat.lineHeight - lh) < 0.08
                              ? 'bg-[#EDE9FE] text-[#6D28D9] font-semibold'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          Interlineado {lh}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </RibbonGroup>

            <RibbonGroup label="Gramática">
              <RibbonTileButton
                icon={<SpellCheck className="w-4 h-4" />}
                label="Revisar texto"
                active={spellCheckEnabled}
                title="Activar/desactivar revisión ortográfica en el documento"
                onClick={onToggleSpellCheck}
              />
            </RibbonGroup>

            <RibbonGroup label="Estilos">
              <div className="flex items-center gap-1.5 relative">
                {[
                  { tag: 'title', preview: 'Aa', name: 'Título', styleIdx: 1 },
                  { tag: 'h1', preview: 'Aa', name: 'Encabezado 1', styleIdx: 3 },
                  { tag: 'subtitle', preview: 'Aa', name: 'Subtítulo', styleIdx: 2 },
                  { tag: 'normal', preview: 'Aa', name: 'Normal', styleIdx: 0 },
                ].map((item) => {
                  const def = BUILT_IN_TEXT_STYLES[item.styleIdx];
                  const active = activeTextFormat.styleTag === item.tag;
                  return (
                    <button
                      key={item.tag}
                      type="button"
                      title={`Aplicar estilo ${item.name}`}
                      onClick={() => applyStyleSafe(def)}
                      className={`w-10 h-9 rounded-lg border text-sm font-bold flex items-center justify-center transition-all cursor-pointer ${
                        active
                          ? 'bg-[#6D28D9] text-white border-[#6D28D9] shadow-xs'
                          : item.tag === 'h1' || item.tag === 'subtitle'
                            ? 'bg-[#F3E8FF] dark:bg-violet-950/40 text-[#6D28D9] dark:text-violet-300 border-[#E9D5FF] dark:border-violet-800 hover:bg-[#EDE9FE]'
                            : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                      }`}
                    >
                      {item.preview}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setStylesMenuOpen((v) => !v)}
                  title="Más estilos de texto"
                  className="w-7 h-9 rounded-lg hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>

                {stylesMenuOpen && (
                  <div
                    onMouseLeave={() => setStylesMenuOpen(false)}
                    className="absolute left-0 top-full mt-1 z-50 w-56 rounded-xl bg-white dark:bg-slate-900 border border-[#EDE9FE] dark:border-slate-700 shadow-xl p-2 space-y-1 text-xs"
                  >
                    {allStyles.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          applyStyleSafe(st);
                          setStylesMenuOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                      >
                        <span
                          style={{
                            fontWeight: st.bold ? 700 : 400,
                            fontStyle: st.italic ? 'italic' : 'normal',
                          }}
                        >
                          {st.name}
                        </span>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {st.fontSizePt}pt
                        </span>
                      </button>
                    ))}
                    <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          onSaveCustomTextStyle(`Estilo ${customTextStyles.length + 1}`);
                          setStylesMenuOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-[#6D28D9] dark:text-violet-300 font-medium hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
                      >
                        + Guardar estilo actual
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </RibbonGroup>

            <RibbonGroup label="Organizar">
              {hasSelection && !isEditingRichText ? (
                <div className="grid grid-cols-4 gap-0.5">
                  <RibbonIconButton
                    icon={<AlignStartVertical className="w-3.5 h-3.5" />}
                    title="Alinear a la izquierda"
                    onClick={() => onAlign('left')}
                  />
                  <RibbonIconButton
                    icon={<AlignCenterVertical className="w-3.5 h-3.5" />}
                    title="Centrar horizontalmente"
                    onClick={() => onAlign('centerH')}
                  />
                  <RibbonIconButton
                    icon={<AlignEndVertical className="w-3.5 h-3.5" />}
                    title="Alinear a la derecha"
                    onClick={() => onAlign('right')}
                  />
                  <RibbonIconButton
                    icon={<ArrowUpToLine className="w-3.5 h-3.5" />}
                    title="Traer al frente"
                    onClick={() => onLayerAction('front')}
                  />
                  <RibbonIconButton
                    icon={<AlignStartHorizontal className="w-3.5 h-3.5" />}
                    title="Alinear arriba"
                    onClick={() => onAlign('top')}
                  />
                  <RibbonIconButton
                    icon={<AlignCenterHorizontal className="w-3.5 h-3.5" />}
                    title="Centrar verticalmente"
                    onClick={() => onAlign('centerV')}
                  />
                  <RibbonIconButton
                    icon={<AlignEndHorizontal className="w-3.5 h-3.5" />}
                    title="Alinear abajo"
                    onClick={() => onAlign('bottom')}
                  />
                  <RibbonIconButton
                    icon={<ArrowDownToLine className="w-3.5 h-3.5" />}
                    title="Enviar atrás"
                    onClick={() => onLayerAction('back')}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-0.5">
                  <RibbonIconButton
                    icon={<AlignLeft className="w-3.5 h-3.5" />}
                    active={isEditingRichText && activeTextFormat.align === 'left'}
                    disabled={!isEditingRichText}
                    title="Alinear texto a la izquierda"
                    onClick={() => onRichTextCommand((api) => api.setAlign('left'))}
                  />
                  <RibbonIconButton
                    icon={<AlignCenter className="w-3.5 h-3.5" />}
                    active={isEditingRichText && activeTextFormat.align === 'center'}
                    disabled={!isEditingRichText}
                    title="Centrar texto"
                    onClick={() => onRichTextCommand((api) => api.setAlign('center'))}
                  />
                  <RibbonIconButton
                    icon={<AlignRight className="w-3.5 h-3.5" />}
                    active={isEditingRichText && activeTextFormat.align === 'right'}
                    disabled={!isEditingRichText}
                    title="Alinear texto a la derecha"
                    onClick={() => onRichTextCommand((api) => api.setAlign('right'))}
                  />
                  <RibbonIconButton
                    icon={<AlignJustify className="w-3.5 h-3.5" />}
                    active={isEditingRichText && activeTextFormat.align === 'justify'}
                    disabled={!isEditingRichText}
                    title="Justificar texto"
                    onClick={() => onRichTextCommand((api) => api.setAlign('justify'))}
                  />
                  <RibbonIconButton
                    icon={<Group className="w-3.5 h-3.5" />}
                    disabled={selectedCount < 2}
                    title="Agrupar objetos seleccionados"
                    onClick={onGroupSelected}
                  />
                  <RibbonIconButton
                    icon={<Ungroup className="w-3.5 h-3.5" />}
                    disabled={!hasGroupedSelection}
                    title="Desagrupar objetos"
                    onClick={onUngroupSelected}
                  />
                  <RibbonIconButton
                    icon={<ArrowUpToLine className="w-3.5 h-3.5" />}
                    disabled={!hasSelection}
                    title="Traer al frente"
                    onClick={() => onLayerAction('front')}
                  />
                  <RibbonIconButton
                    icon={<ArrowDownToLine className="w-3.5 h-3.5" />}
                    disabled={!hasSelection}
                    title="Enviar al fondo"
                    onClick={() => onLayerAction('back')}
                  />
                </div>
              )}
            </RibbonGroup>

            <RibbonGroup label="Complementos" last>
              <RibbonTileButton
                icon={<Puzzle className="w-4 h-4 text-[#6D28D9]" />}
                label="Complementos"
                title="Abrir panel de complementos y utilidades"
                onClick={() => onOpenLeftTab('addons')}
              />
            </RibbonGroup>
          </>
        )}

        {/* 2. INSERTAR */}
        {activeTab === 'insertar' && (
          <>
            <RibbonGroup label="Imágenes">
              <RibbonTileButton
                icon={<ImagePlus className="w-4 h-4 text-[#6D28D9]" />}
                label="Desde equipo"
                onClick={onImportImages}
              />
              <RibbonTileButton
                icon={<Link2 className="w-4 h-4" />}
                label="Desde URL"
                onClick={onImportFromUrl}
              />
              <RibbonTileButton
                icon={<ClipboardPaste className="w-4 h-4" />}
                label="Portapapeles"
                onClick={onPasteSystemClipboard}
              />
            </RibbonGroup>

            <RibbonGroup label="Documentos y Páginas">
              <RibbonTileButton
                icon={<FolderOpen className="w-4 h-4 text-[#6D28D9]" />}
                label="Word / PDF"
                title="Importar documento Word (.docx), PDF o texto"
                onClick={onImportDocument}
              />
              <RibbonTileButton
                icon={<FilePlus2 className="w-4 h-4" />}
                label="Nueva hoja"
                onClick={onAddPage}
              />
              <RibbonTileButton
                icon={<CopyPlus className="w-4 h-4" />}
                label="Duplicar hoja"
                onClick={onDuplicatePage}
              />
              {onInsertPageBreak && (
                <RibbonTileButton
                  icon={<SplitSquareVertical className="w-4 h-4" />}
                  label="Salto página"
                  title="Insertar salto de página desde el cursor (Ctrl+Enter)"
                  onClick={onInsertPageBreak}
                />
              )}
            </RibbonGroup>

            <RibbonGroup label="Tabla y Enlaces">
              <div className="relative">
                <RibbonTileButton
                  icon={<Table2 className="w-4 h-4 text-[#6D28D9]" />}
                  label="Tabla"
                  active={tablePickerOpen}
                  title="Insertar tabla editable en el documento"
                  onClick={() => setTablePickerOpen((v) => !v)}
                />
                {tablePickerOpen && (
                  <div
                    onMouseLeave={() => setTablePickerOpen(false)}
                    className="absolute left-0 top-full mt-1 z-50 w-44 rounded-xl bg-white dark:bg-slate-900 border border-[#EDE9FE] dark:border-slate-700 shadow-xl p-2.5 space-y-2 text-xs"
                  >
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      Tabla {hoverTableCell.r} × {hoverTableCell.c}
                    </p>
                    <div className="grid grid-cols-6 gap-1">
                      {Array.from({ length: 36 }).map((_, idx) => {
                        const r = Math.floor(idx / 6) + 1;
                        const c = (idx % 6) + 1;
                        const active =
                          r <= hoverTableCell.r && c <= hoverTableCell.c;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onMouseEnter={() => setHoverTableCell({ r, c })}
                            onClick={() => {
                              onInsertTable?.(r, c);
                              setTablePickerOpen(false);
                            }}
                            className={`w-5 h-5 rounded-xs border cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#EDE9FE] border-[#6D28D9]'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              {onInsertHyperlink && (
                <RibbonTileButton
                  icon={<Link2 className="w-4 h-4" />}
                  label="Enlace"
                  title="Insertar hipervínculo en el texto"
                  onClick={onInsertHyperlink}
                />
              )}
            </RibbonGroup>

            <RibbonGroup label="Formas y Elementos">
              <RibbonTileButton
                icon={<RectangleHorizontal className="w-4 h-4" />}
                label="Rectángulo"
                active={pendingShapeToDraw === 'rect'}
                onClick={() =>
                  onArmDrawShape ? onArmDrawShape('rect') : onInsertShape('rect')
                }
              />
              <RibbonTileButton
                icon={<Circle className="w-4 h-4" />}
                label="Círculo"
                active={pendingShapeToDraw === 'circle'}
                onClick={() =>
                  onArmDrawShape
                    ? onArmDrawShape('circle')
                    : onInsertShape('circle')
                }
              />
              <RibbonTileButton
                icon={<Minus className="w-4 h-4" />}
                label="Línea"
                active={pendingShapeToDraw === 'line'}
                onClick={() =>
                  onArmDrawShape ? onArmDrawShape('line') : onInsertShape('line')
                }
              />
              <RibbonTileButton
                icon={<Star className="w-4 h-4" />}
                label="Estrella"
                active={pendingShapeToDraw === 'star'}
                onClick={() =>
                  onArmDrawShape ? onArmDrawShape('star') : onInsertShape('star')
                }
              />
              <RibbonTileButton
                icon={<Shapes className="w-4 h-4 text-[#6D28D9]" />}
                label="Galería"
                onClick={() => onOpenLeftTab('elements')}
              />
            </RibbonGroup>

            <RibbonGroup label="Plantillas de cuadrícula" last>
              <RibbonTileButton
                icon={<Columns2 className="w-4 h-4" />}
                label="2 por hoja"
                onClick={() => onApplyQuickTemplate('2')}
              />
              <RibbonTileButton
                icon={<LayoutGrid className="w-4 h-4" />}
                label="4 por hoja"
                onClick={() => onApplyQuickTemplate('4')}
              />
              <RibbonTileButton
                icon={<Sparkles className="w-4 h-4" />}
                label="9 carnet"
                onClick={() => onApplyQuickTemplate('9')}
              />
            </RibbonGroup>
          </>
        )}

        {/* 3. DISEÑO */}
        {activeTab === 'diseno' && (
          <>
            <RibbonGroup label="Tamaño de hoja">
              {(['A4', 'Carta', 'Oficio', 'Legal'] as PaperPresetId[]).map((preset) => (
                <RibbonTileButton
                  key={preset}
                  icon={<FileText className="w-4 h-4" />}
                  label={preset}
                  active={page.paperPreset === preset}
                  onClick={() => onChangePaperPreset(preset)}
                />
              ))}
            </RibbonGroup>

            <RibbonGroup label="Orientación">
              <RibbonTileButton
                icon={
                  <div
                    className={`border-2 border-current rounded-xs ${
                      page.orientation === 'vertical' ? 'w-3 h-4' : 'w-4 h-3'
                    }`}
                  />
                }
                label={page.orientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
                active={page.orientation === 'horizontal'}
                onClick={onToggleOrientation}
              />
            </RibbonGroup>

            <RibbonGroup label="Márgenes de página">
              {[
                { label: 'Estrecho', mm: 5 },
                { label: 'Estándar', mm: 10 },
                { label: 'Normal', mm: 20 },
                { label: 'Amplio', mm: 25 },
              ].map((m) => {
                const isCurr =
                  Math.abs(page.marginsMm.top - m.mm) < 0.5 &&
                  Math.abs(page.marginsMm.left - m.mm) < 0.5;
                return (
                  <RibbonTileButton
                    key={m.label}
                    icon={<Square className="w-4 h-4 border-dashed" />}
                    label={`${m.label} (${m.mm}mm)`}
                    active={isCurr}
                    onClick={() =>
                      onApplyMarginsPreset({
                        top: m.mm,
                        right: m.mm,
                        bottom: m.mm,
                        left: m.mm,
                      })
                    }
                  />
                );
              })}
            </RibbonGroup>

            <RibbonGroup label="Tema y Color" last>
              <RibbonTileButton
                icon={<Palette className="w-4 h-4 text-[#6D28D9]" />}
                label="Paletas"
                onClick={() => onOpenLeftTab('draw')}
              />
              <RibbonTileButton
                icon={<Check className="w-4 h-4" />}
                label="Ver márgenes"
                active={showMarginGuides}
                onClick={() => onToggleViewFlag('showMarginGuides')}
              />
            </RibbonGroup>
          </>
        )}

        {/* 4. REVISAR */}
        {activeTab === 'revisar' && (
          <>
            <RibbonGroup label="Idioma y Búsqueda">
              <RibbonTileButton
                icon={<Search className="w-4 h-4 text-[#6D28D9]" />}
                label="Buscar y reemp."
                onClick={onOpenFindReplace}
              />
              <RibbonTileButton
                icon={<BookOpenCheck className="w-4 h-4" />}
                label={spellCheckEnabled ? 'Ortografía: Sí' : 'Ortografía: No'}
                active={spellCheckEnabled}
                onClick={onToggleSpellCheck}
              />
            </RibbonGroup>

            <RibbonGroup label="Conteo del documento">
              <div className="px-3 py-1 rounded-lg bg-[#FAF9FE] dark:bg-slate-800 border border-[#EDE9FE] dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 flex items-center gap-4">
                <div>
                  <span className="text-slate-400 block text-[10px]">Página actual</span>
                  <span className="font-semibold tabular-nums">
                    {textCounts.pageWords} pal. · {textCounts.pageCharsWithSpaces} car.
                  </span>
                </div>
                <div className="h-6 w-px bg-[#EDE9FE] dark:bg-slate-700" />
                <div>
                  <span className="text-slate-400 block text-[10px]">Documento total</span>
                  <span className="font-semibold tabular-nums">
                    {textCounts.projectWords} pal. · {textCounts.projectCharsWithSpaces} car.
                  </span>
                </div>
              </div>
            </RibbonGroup>

            <RibbonGroup label="Versiones y Esquema" last>
              <RibbonTileButton
                icon={<ListTree className="w-4 h-4" />}
                label="Esquema"
                onClick={() => onOpenLeftTab('layers')}
              />
              <RibbonTileButton
                icon={<Save className="w-4 h-4 text-[#6D28D9]" />}
                label="Guardar versión"
                onClick={onSaveVersionSnapshot}
              />
              <RibbonTileButton
                icon={<History className="w-4 h-4" />}
                label="Historial"
                onClick={() => onOpenLeftTab('layers')}
              />
            </RibbonGroup>
          </>
        )}

        {/* 5. VISTA */}
        {activeTab === 'vista' && (
          <>
            <RibbonGroup label="Disposición de hojas">
              <RibbonTileButton
                icon={<FileText className="w-4 h-4" />}
                label="1 Página"
                active={viewLayout === 'single'}
                onClick={() => onChangeViewLayout('single')}
              />
              <RibbonTileButton
                icon={<Columns2 className="w-4 h-4" />}
                label="Paralelo"
                active={viewLayout === 'double'}
                onClick={() => onChangeViewLayout('double')}
              />
              <RibbonTileButton
                icon={<LayoutGrid className="w-4 h-4" />}
                label="Multi-hoja"
                active={viewLayout === 'continuous'}
                onClick={() => onChangeViewLayout('continuous')}
              />
            </RibbonGroup>

            <RibbonGroup label="Zoom">
              <RibbonTileButton
                icon={<Maximize className="w-4 h-4" />}
                label="Ajustar hoja"
                onClick={() => onZoomPreset('full')}
              />
              <RibbonTileButton
                icon={<Maximize2 className="w-4 h-4" />}
                label="Ancho"
                onClick={() => onZoomPreset('width')}
              />
              <div className="flex items-center gap-1 px-1">
                <RibbonIconButton
                  icon={<ZoomOut className="w-3.5 h-3.5" />}
                  title="Alejar"
                  onClick={() =>
                    onZoomChange(Math.max(0.2, Number((zoom - 0.1).toFixed(2))))
                  }
                />
                <span className="text-[11px] font-mono tabular-nums w-10 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <RibbonIconButton
                  icon={<ZoomIn className="w-3.5 h-3.5" />}
                  title="Acercar"
                  onClick={() =>
                    onZoomChange(Math.min(3, Number((zoom + 0.1).toFixed(2))))
                  }
                />
              </div>
            </RibbonGroup>

            <RibbonGroup label="Guías y Paneles" last>
              <RibbonTileButton
                icon={<Ruler className="w-4 h-4" />}
                label="Reglas"
                active={showRulers}
                onClick={() => onToggleViewFlag('showRulers')}
              />
              <RibbonTileButton
                icon={<Grid2x2 className="w-4 h-4" />}
                label="Cuadrícula"
                active={showGrid}
                onClick={() => onToggleViewFlag('showGrid')}
              />
              <RibbonTileButton
                icon={<Magnet className="w-4 h-4" />}
                label="Ajuste mag."
                active={snapToGrid || snapToGuides}
                onClick={() => onToggleViewFlag('snapToGuides')}
              />
              <RibbonTileButton
                icon={<PanelLeft className="w-4 h-4" />}
                label="Cajón izq."
                active={leftDrawerOpen}
                onClick={onToggleLeftDrawer}
              />
              <RibbonTileButton
                icon={<PanelRight className="w-4 h-4" />}
                label="Propiedades"
                active={!rightCollapsed}
                onClick={onToggleRightPanel}
              />
            </RibbonGroup>
          </>
        )}

        {/* 6. COMPLEMENTOS */}
        {activeTab === 'complementos' && (
          <>
            <RibbonGroup label="Centro de Salida">
              <RibbonTileButton
                icon={<Printer className="w-4 h-4 text-[#6D28D9]" />}
                label="Centro Imprimir"
                onClick={onOpenPrintCenter}
              />
              <RibbonTileButton
                icon={<Download className="w-4 h-4" />}
                label="Exportar PDF"
                onClick={onExportPdf}
              />
              <RibbonTileButton
                icon={<ListTree className="w-4 h-4" />}
                label="Cola trabajos"
                onClick={onOpenQueue}
              />
            </RibbonGroup>

            <RibbonGroup label="Utilidades Print App" last>
              <RibbonTileButton
                icon={<Puzzle className="w-4 h-4 text-[#6D28D9]" />}
                label="Ajustes app"
                onClick={onOpenSettings}
              />
              <RibbonTileButton
                icon={<BookOpenCheck className="w-4 h-4" />}
                label="Atajos y ayuda"
                onClick={onOpenHelp}
              />
            </RibbonGroup>
          </>
        )}

        {/* 7. HELPER */}
        {activeTab === 'helper' && (
          <>
            <RibbonGroup label="Asistente IA">
              <RibbonTileButton
                icon={<Bot className="w-4 h-4 text-[#6D28D9]" />}
                label={helperOpen ? 'Panel abierto' : 'Abrir Helper'}
                active={helperOpen}
                onClick={() => onToggleHelper?.()}
              />
              <RibbonTileButton
                icon={<Wand2 className="w-4 h-4 text-[#6D28D9]" />}
                label="Mejorar texto"
                onClick={() =>
                  onTriggerHelperPrompt?.(
                    'Mejora el contenido seleccionado para que sea más claro, atractivo y bien presentado.'
                  )
                }
              />
            </RibbonGroup>

            <RibbonGroup label="Estilos rápidos">
              <RibbonTileButton
                icon={<Sparkles className="w-4 h-4" />}
                label="Divertido"
                onClick={() =>
                  onTriggerHelperPrompt?.(
                    'Reescribe el texto con un tono más divertido y creativo, añadiendo énfasis visual.'
                  )
                }
              />
              <RibbonTileButton
                icon={<FileText className="w-4 h-4" />}
                label="Profesional"
                onClick={() =>
                  onTriggerHelperPrompt?.(
                    'Mejora el texto con tono profesional, estructura clara y estilo editorial.'
                  )
                }
              />
              <RibbonTileButton
                icon={<BookOpenCheck className="w-4 h-4" />}
                label="Corporativo"
                onClick={() =>
                  onTriggerHelperPrompt?.(
                    'Adapta este texto a un tono corporativo formal con colores sobrios y jerarquía.'
                  )
                }
              />
              <RibbonTileButton
                icon={<Type className="w-4 h-4" />}
                label="Simple"
                onClick={() =>
                  onTriggerHelperPrompt?.(
                    'Haz el texto más simple, conciso y directo al punto.'
                  )
                }
              />
            </RibbonGroup>

            <RibbonGroup label="Herramientas inteligentes" last>
              <RibbonTileButton
                icon={<Type className="w-4 h-4 text-[#6D28D9]" />}
                label="Analizar fuentes"
                title="Analiza exclusivamente fuentes y estilos del documento (excluye imágenes)"
                onClick={() => onOpenHelperSection?.('fonts')}
              />
              <RibbonTileButton
                icon={<AudioLines className="w-4 h-4 text-[#6D28D9]" />}
                label="Transcribir audio"
                title="Convierte audios MP3, WAV, OGG, M4A o WEBM en texto"
                onClick={() => onOpenHelperSection?.('audio')}
              />
              <RibbonTileButton
                icon={<Layers className="w-4 h-4 text-[#6D28D9]" />}
                label="Imagen a editable"
                title="Convierte una imagen en capas separadas editables"
                onClick={() => onOpenHelperSection?.('vision')}
              />
            </RibbonGroup>
          </>
        )}
      </div>
    </div>
  );
};
