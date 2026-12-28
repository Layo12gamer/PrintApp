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
  Ban,
  BookmarkPlus,
  BookOpenCheck,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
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
  Hash,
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
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
  Printer,
  Puzzle,
  RectangleHorizontal,
  Ruler,
  Save,
  ScanLine,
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
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEFAULT_HEADER_FOOTER_SETTINGS,
  HEADER_STYLE_PRESETS,
  normalizeHeaderFooterSettings,
  PAGE_NUMBER_FORMAT_OPTIONS,
} from '../lib/headerFooterUtils';
import {
  BUILT_IN_TEXT_STYLES,
  type TextCountSummary,
} from '../lib/textStyles';
import type {
  DrawingTool,
  HeaderFooterSettings,
  LeftPanelTab,
  MarginsMm,
  PageDocument,
  PageNumberFormat,
  PageNumberPosition,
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
  onOpenScanner?: () => void;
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
  onConvertToTemplate?: () => void;
  onQuickDirectPrint?: () => void;
  projectHeaderFooter?: HeaderFooterSettings;
  onUpdateProjectHeaderFooter?: (hf: HeaderFooterSettings) => void;
  onUpdatePageDocument?: (patch: Partial<PageDocument>) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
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
      last ? '' : 'border-r border-[#EDE9FE] dark:border-[#252531]'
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
    className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-lg min-w-[54px] h-[42px] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:pointer-events-none border ${
      active
        ? 'layco-pill-active'
        : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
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
    className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-35 disabled:pointer-events-none border ${
      active
        ? 'layco-pill-active'
        : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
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
  onOpenScanner,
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
  onConvertToTemplate,
  onQuickDirectPrint,
  projectHeaderFooter,
  onUpdateProjectHeaderFooter,
  onUpdatePageDocument,
  collapsed = false,
  onToggleCollapse,
}) => {
  const [paragraphOpen, setParagraphOpen] = useState(false);
  const [stylesMenuOpen, setStylesMenuOpen] = useState(false);
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [hfPopover, setHfPopover] = useState<'none' | 'header' | 'numbering'>('none');
  const [numSearch, setNumSearch] = useState('');
  const [numCategory, setNumCategory] = useState<'all' | 'Clásico' | 'Editorial' | 'Romano y Letras' | 'Simbólico'>('all');
  const [hoverTableCell, setHoverTableCell] = useState<{ r: number; c: number }>({
    r: 3,
    c: 3,
  });

  const hfState = normalizeHeaderFooterSettings(projectHeaderFooter);
  const updateHf = (next: HeaderFooterSettings) => {
    onUpdateProjectHeaderFooter?.(next);
  };
  const filteredNumberFormats = PAGE_NUMBER_FORMAT_OPTIONS.filter((opt) => {
    if (numCategory !== 'all' && opt.category !== numCategory) return false;
    const q = numSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      opt.label.toLowerCase().includes(q) ||
      opt.preview.toLowerCase().includes(q) ||
      opt.category.toLowerCase().includes(q)
    );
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
    <div className="relative bg-gradient-to-b from-white via-[#FCFBFD] to-[#F8F6FE] dark:from-[#0B0B0F] dark:via-[#0B0B0F] dark:to-[#08080C] border-b border-[#EDE9FE]/80 dark:border-[#252531] shrink-0 select-none z-20">
      {/* Category Tab Strip */}
      <div className="flex items-center justify-between px-4 border-b border-[#EDE9FE]/60 dark:border-[#252531] bg-gradient-to-r from-[#FAF9FE] via-[#F7F4FD] to-[#FFFBF2]/70 dark:from-[#0B0B0F] dark:via-[#0E0E14] dark:to-[#121218]">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const isActive = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setHfPopover('none');
                  if (collapsed && onToggleCollapse) {
                    onToggleCollapse();
                  }
                  onSelectTab(cat.id);
                }}
                className={`relative px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'layco-accent-text font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.label}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full"
                    style={{ background: 'var(--layco-accent-bg)' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Page summary + ribbon collapse toggle */}
        <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <div className="hidden lg:flex items-center gap-3">
            <span>
              {page.paperPreset} · {page.orientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
            </span>
            <span className="text-slate-300 dark:text-[#252531]">|</span>
            <span className="tabular-nums">
              {textCounts.pageWords} palabras
            </span>
          </div>
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Mostrar herramientas superiores' : 'Ocultar herramientas superiores'}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer transition-all ${
                collapsed
                  ? 'layco-neutral-btn shadow-xs'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-[var(--layco-accent-soft)]'
              }`}
            >
              {collapsed ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5 layco-accent-text" />
                  <span>Mostrar cinta</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ocultar</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Ribbon Content Strip (slow smooth grid-rows + opacity collapse) */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          collapsed
            ? 'grid-rows-[0fr] opacity-0 pointer-events-none'
            : 'grid-rows-[1fr] opacity-100'
        }`}
      >
        <div className="overflow-hidden min-h-0">
          <div className="flex items-stretch overflow-x-auto no-scrollbar px-2 py-1 bg-white dark:bg-[#0B0B0F] min-h-[64px]">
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
                    className="absolute left-0 top-full mt-1 z-50 w-56 rounded-xl bg-white dark:bg-[#0B0B0F] border border-[#EDE9FE] dark:border-[#252531] shadow-xl p-2.5 space-y-2 text-xs"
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
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100 dark:border-[#252531]">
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
                              ? 'bg-[#EDE9FE] layco-accent-text font-semibold'
                              : 'hover:bg-slate-100 dark:hover:bg-[#191922]'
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

            <RibbonGroup label="Formato avanzado">
              <RibbonTileButton
                icon={<span className="text-sm font-bold leading-none">x²</span>}
                label="Superíndice"
                active={activeTextFormat.superscript}
                disabled={!isEditingRichText}
                title="Aplicar superíndice al texto seleccionado"
                onClick={() => onRichTextCommand((api) => api.toggleSuperscript())}
              />
              <RibbonTileButton
                icon={<span className="text-sm font-bold leading-none">x₂</span>}
                label="Subíndice"
                active={activeTextFormat.subscript}
                disabled={!isEditingRichText}
                title="Aplicar subíndice al texto seleccionado"
                onClick={() => onRichTextCommand((api) => api.toggleSubscript())}
              />
              <RibbonTileButton
                icon={<Ban className="w-4 h-4" />}
                label="Quitar formato"
                disabled={!isEditingRichText}
                title="Quitar formato directo y volver al estilo base"
                onClick={() => onRichTextCommand((api) => api.clearFormatting())}
              />
              <div className="flex flex-col gap-0.5 px-1">
                <button
                  type="button"
                  disabled={!isEditingRichText}
                  title="Reducir tamaño de fuente"
                  onClick={() => onRichTextCommand((api) => api.setFontSizePt(Math.max(6, activeTextFormat.fontSizePt - 1)))}
                  className="h-5 w-7 rounded text-[10px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                >A−</button>
                <button
                  type="button"
                  disabled={!isEditingRichText}
                  title="Aumentar tamaño de fuente"
                  onClick={() => onRichTextCommand((api) => api.setFontSizePt(Math.min(144, activeTextFormat.fontSizePt + 1)))}
                  className="h-5 w-7 rounded text-[10px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                >A+</button>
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
              {onOpenScanner && (
                <RibbonTileButton
                  icon={<ScanLine className="w-4 h-4 layco-accent-text" />}
                  label="Escáner"
                  title="Escanear desde impresora o cámara"
                  onClick={onOpenScanner}
                />
              )}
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
                                : 'bg-slate-50 dark:bg-[#121218] dark:border-[#252531]'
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

            <RibbonGroup label="Encabezado y Pie">
              <RibbonTileButton
                icon={<PanelTop className="w-4 h-4 layco-accent-text" />}
                label={hfState.enabled ? 'Encabezado ✓' : 'Encabezado'}
                active={hfPopover === 'header' || hfState.enabled}
                title="Activar y elegir entre 8 estilos automáticos de encabezado y pie de página"
                onClick={() =>
                  setHfPopover((prev) => (prev === 'header' ? 'none' : 'header'))
                }
              />
              <RibbonTileButton
                icon={<PanelBottom className="w-4 h-4" />}
                label="Pie de pág."
                active={hfState.enabled && hfState.footer.enabled}
                title="Activar o desactivar pie de página"
                onClick={() => {
                  const base = projectHeaderFooter ? hfState : { ...DEFAULT_HEADER_FOOTER_SETTINGS, enabled: true };
                  updateHf({
                    ...base,
                    enabled: true,
                    footer: { ...base.footer, enabled: !base.footer.enabled },
                  });
                }}
              />
            </RibbonGroup>

            <RibbonGroup label="Numeración">
              <RibbonTileButton
                icon={<Hash className="w-4 h-4 layco-accent-text" />}
                label="Numerador (36)"
                active={hfPopover === 'numbering'}
                title="Explorar 36 estilos de numeración, posición única o doble y número personalizado"
                onClick={() =>
                  setHfPopover((prev) => (prev === 'numbering' ? 'none' : 'numbering'))
                }
              />
              <RibbonTileButton
                icon={<Ban className="w-4 h-4" />}
                label={page.skipPageNumbering ? 'Omitida' : 'Omitir pág.'}
                active={Boolean(page.skipPageNumbering)}
                title="No contar esta hoja en la numeración secuencial del documento"
                onClick={() =>
                  onUpdatePageDocument?.({
                    skipPageNumbering: !page.skipPageNumbering,
                  })
                }
              />
            </RibbonGroup>

            <RibbonGroup label="Tema y Plantilla" last>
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
              {onConvertToTemplate && (
                <RibbonTileButton
                  icon={<BookmarkPlus className="w-4 h-4 text-[#6D28D9]" />}
                  label="A plantilla"
                  title="Guardar este proyecto como plantilla reutilizable en Mis plantillas"
                  onClick={onConvertToTemplate}
                />
              )}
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
              {onQuickDirectPrint && (
                <RibbonTileButton
                  icon={<Zap className="w-4 h-4 text-amber-500" />}
                  label="Impr. rápida"
                  title="Enviar documento directamente a imprimir sin pasos intermedios"
                  onClick={onQuickDirectPrint}
                />
              )}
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
      </div>

      {/* Unclipped Header/Footer & 36-Style Numbering Popovers anchored outside overflow strip */}
      {activeTab === 'diseno' && hfPopover === 'header' && (
        <div className="absolute left-3 right-3 sm:left-auto sm:right-6 top-full mt-1.5 z-50 sm:w-[540px] max-h-[72vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] shadow-2xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-[#252531]">
            <div>
              <h4 className="text-[13px] font-bold text-slate-900 dark:text-white">
                Encabezado y pie de página
              </h4>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Configura textos, reglas por página y 8 estilos automáticos de encabezado.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={hfState.enabled}
                  onChange={(e) => updateHf({ ...hfState, enabled: e.target.checked })}
                />
                <span>Activar</span>
              </label>
              <button
                type="button"
                onClick={() => setHfPopover('none')}
                className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-slate-100 dark:bg-[#191922] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Texto del encabezado
              </span>
              <input
                type="text"
                placeholder="Ej: Informe Anual 2026"
                value={hfState.header.text}
                onChange={(e) =>
                  updateHf({
                    ...hfState,
                    enabled: true,
                    header: { ...hfState.header, enabled: true, text: e.target.value },
                  })
                }
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] text-[11.5px] text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Texto del pie de página
              </span>
              <input
                type="text"
                placeholder="Ej: Documento oficial · layCO"
                value={hfState.footer.text}
                onChange={(e) =>
                  updateHf({
                    ...hfState,
                    enabled: true,
                    footer: { ...hfState.footer, enabled: true, text: e.target.value },
                  })
                }
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] text-[11.5px] text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide block">
              8 estilos automáticos de encabezado
            </span>
            <div className="grid grid-cols-2 gap-2">
              {HEADER_STYLE_PRESETS.map((preset) => {
                const isCurr = hfState.headerPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateHf({
                        ...hfState,
                        enabled: true,
                        headerPresetId: preset.id,
                        header: { ...hfState.header, ...preset.header },
                        footer: { ...hfState.footer, ...preset.footer },
                        pageNumberPosition: preset.pageNumberPosition ?? hfState.pageNumberPosition,
                        pageNumberFormat: preset.pageNumberFormat ?? hfState.pageNumberFormat,
                      })
                    }
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                      isCurr
                        ? 'layco-pill-active shadow-xs'
                        : 'border-slate-200 dark:border-[#252531] bg-slate-50/70 dark:bg-[#121218] hover:border-[var(--layco-accent)]'
                    }`}
                  >
                    <div
                      className="h-6 px-2 rounded-md flex items-center text-[9.5px] truncate"
                      style={{
                        backgroundColor: preset.previewBg,
                        color: preset.previewTextColor,
                        borderBottom: preset.header.bottomBorderOnly
                          ? preset.previewBorderCss
                          : undefined,
                        border: !preset.header.bottomBorderOnly
                          ? preset.previewBorderCss
                          : undefined,
                        fontFamily: preset.header.fontFamily,
                        fontWeight: preset.header.bold ? 700 : 500,
                        fontStyle: preset.header.italic ? 'italic' : 'normal',
                        justifyContent:
                          preset.header.align === 'center'
                            ? 'center'
                            : preset.header.align === 'right'
                              ? 'flex-end'
                              : 'flex-start',
                      }}
                    >
                      {hfState.header.text || 'Encabezado demo'}
                    </div>
                    <div>
                      <span className="block text-[10.5px] font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                        {preset.name}
                      </span>
                      <span className="block text-[9.5px] text-slate-400 leading-tight truncate">
                        {preset.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-[#252531] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(hfState.differentFirstPage)}
                onChange={(e) =>
                  updateHf({ ...hfState, differentFirstPage: e.target.checked })
                }
              />
              <span>Primera página diferente</span>
            </label>
            <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(hfState.differentOddEven)}
                onChange={(e) =>
                  updateHf({ ...hfState, differentOddEven: e.target.checked })
                }
              />
              <span>Pares e impares distintas</span>
            </label>
            <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(page.uniqueHeader)}
                onChange={(e) =>
                  onUpdatePageDocument?.({
                    uniqueHeader: e.target.checked,
                    customHeader: e.target.checked
                      ? page.customHeader || page.title || 'Encabezado único'
                      : undefined,
                  })
                }
              />
              <span>Encabezado único en esta hoja</span>
            </label>
            <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(page.uniqueFooter)}
                onChange={(e) =>
                  onUpdatePageDocument?.({
                    uniqueFooter: e.target.checked,
                    customFooter: e.target.checked
                      ? page.customFooter || 'Pie exclusivo'
                      : undefined,
                  })
                }
              />
              <span>Pie único en esta hoja</span>
            </label>
          </div>

          {(page.uniqueHeader || page.uniqueFooter) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {page.uniqueHeader && (
                <input
                  type="text"
                  placeholder="Encabezado exclusivo de esta hoja..."
                  value={page.customHeader || ''}
                  onChange={(e) =>
                    onUpdatePageDocument?.({ customHeader: e.target.value })
                  }
                  className="h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] text-[11px]"
                />
              )}
              {page.uniqueFooter && (
                <input
                  type="text"
                  placeholder="Pie exclusivo de esta hoja..."
                  value={page.customFooter || ''}
                  onChange={(e) =>
                    onUpdatePageDocument?.({ customFooter: e.target.value })
                  }
                  className="h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] text-[11px]"
                />
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'diseno' && hfPopover === 'numbering' && (
        <div className="absolute left-3 right-3 sm:left-auto sm:right-6 top-full mt-1.5 z-50 sm:w-[560px] max-h-[74vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] shadow-2xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-[#252531]">
            <div>
              <h4 className="text-[13px] font-bold text-slate-900 dark:text-white">
                Numeración de páginas ({PAGE_NUMBER_FORMAT_OPTIONS.length} estilos)
              </h4>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Un solo numerador activo por defecto (encabezado o pie), con opción doble.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={hfState.enabled && hfState.showPageNumbers}
                  onChange={(e) =>
                    updateHf({
                      ...hfState,
                      enabled: true,
                      showPageNumbers: e.target.checked,
                    })
                  }
                />
                <span>Mostrar</span>
              </label>
              <button
                type="button"
                onClick={() => setHfPopover('none')}
                className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-slate-100 dark:bg-[#191922] text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>

          {/* Position picker (1 active slot by default + optional dual toggle) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#121218] border border-slate-200 dark:border-[#252531]">
            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide block">
                Posición principal
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['header-left', 'Enc. Izq'],
                    ['header-center', 'Enc. Cen'],
                    ['header-right', 'Enc. Der'],
                    ['footer-left', 'Pie Izq'],
                    ['footer-center', 'Pie Cen'],
                    ['footer-right', 'Pie Der'],
                  ] as Array<[PageNumberPosition, string]>
                ).map(([pos, label]) => {
                  const active = hfState.pageNumberPosition === pos;
                  return (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        updateHf({
                          ...hfState,
                          enabled: true,
                          showPageNumbers: true,
                          pageNumberPosition: pos,
                        })
                      }
                      className={`h-7 px-1 rounded-md border text-[9.5px] font-semibold cursor-pointer ${
                        active
                          ? 'layco-pill-active'
                          : 'border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(hfState.allowDualPageNumber)}
                  onChange={(e) =>
                    updateHf({
                      ...hfState,
                      enabled: true,
                      showPageNumbers: true,
                      allowDualPageNumber: e.target.checked,
                      secondaryPageNumberPosition:
                        hfState.secondaryPageNumberPosition ??
                        (hfState.pageNumberPosition.startsWith('header-')
                          ? 'footer-right'
                          : 'header-right'),
                    })
                  }
                />
                <span>Permitir en encabezado y pie a la vez</span>
              </label>

              {hfState.allowDualPageNumber && (
                <select
                  value={hfState.secondaryPageNumberPosition || 'header-right'}
                  onChange={(e) =>
                    updateHf({
                      ...hfState,
                      secondaryPageNumberPosition: e.target.value as PageNumberPosition,
                    })
                  }
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-[10.5px]"
                >
                  <option value="header-left">2.º: Encabezado · Izquierda</option>
                  <option value="header-center">2.º: Encabezado · Centro</option>
                  <option value="header-right">2.º: Encabezado · Derecha</option>
                  <option value="footer-left">2.º: Pie · Izquierda</option>
                  <option value="footer-center">2.º: Pie · Centro</option>
                  <option value="footer-right">2.º: Pie · Derecha</option>
                </select>
              )}

              <div className="space-y-1">
                <span className="text-[10px] font-medium text-slate-500 block">
                  Número único en esta hoja (opcional)
                </span>
                <input
                  type="text"
                  placeholder="Ej: Anexo A, Portada..."
                  value={page.customPageNumberOverride || ''}
                  onChange={(e) =>
                    onUpdatePageDocument?.({
                      customPageNumberOverride: e.target.value,
                    })
                  }
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-[10.5px]"
                />
              </div>
            </div>
          </div>

          {/* Search & categories over 36 formats */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              type="text"
              value={numSearch}
              onChange={(e) => setNumSearch(e.target.value)}
              placeholder="Buscar estilo de numeración..."
              className="flex-1 h-7.5 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] text-[11px]"
            />
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {(['all', 'Clásico', 'Editorial', 'Romano y Letras', 'Simbólico'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNumCategory(cat)}
                    className={`px-2 py-1 rounded-md text-[9.5px] font-semibold whitespace-nowrap cursor-pointer border ${
                      numCategory === cat
                        ? 'layco-pill-active'
                        : 'border-slate-200 dark:border-[#252531] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {cat === 'all' ? 'Todos' : cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
            {filteredNumberFormats.map((opt) => {
              const active = hfState.pageNumberFormat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    updateHf({
                      ...hfState,
                      enabled: true,
                      showPageNumbers: true,
                      pageNumberFormat: opt.id as PageNumberFormat,
                    })
                  }
                  className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'layco-pill-active shadow-xs'
                      : 'border-slate-200 dark:border-[#252531] bg-slate-50/60 dark:bg-[#121218] hover:border-[var(--layco-accent)]'
                  }`}
                >
                  <span className="block text-[12px] font-bold font-mono text-slate-900 dark:text-white truncate">
                    {opt.preview}
                  </span>
                  <span className="block text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
