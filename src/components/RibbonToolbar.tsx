import React, { useMemo, useState } from 'react';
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
  Bold,
  BookOpenCheck,
  Brush,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Crop,
  Download,
  Eraser,
  FilePlus2,
  FileText,
  FlipHorizontal2,
  Grid2x2,
  Group,
  Hand,
  Highlighter,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Lock,
  Magnet,
  Maximize,
  Maximize2,
  MousePointer2,
  PaintBucket,
  Paintbrush,
  Palette,
  PanelLeft,
  PanelRight,
  PenTool,
  Pencil,
  Pipette,
  Plus,
  Printer,
  Redo2,
  RemoveFormatting,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  Scissors,
  Search,
  Shapes,
  SlidersHorizontal,
  Smile,
  Sparkles,
  SpellCheck,
  Square,
  Strikethrough,
  Subscript,
  Superscript,
  Trash2,
  Type,
  Underline,
  Undo2,
  Ungroup,
  ZoomIn,
  ZoomOut,
  FlipVertical2,
} from 'lucide-react';
import {
  AVAILABLE_FONTS,
  BUILT_IN_TEXT_STYLES,
  FONT_SIZES_PT,
  type TextCountSummary,
} from '../lib/textStyles';
import type {
  DrawingTool,
  LeftPanelTab,
  PageDocument,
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
  hasImageSelection: boolean;
  canPaste: boolean;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  drawingTool: DrawingTool;
  drawingColor: string;
  drawingWidthMm: number;
  showRulers: boolean;
  showGrid: boolean;
  snapToGrid: boolean;
  showMarginGuides: boolean;
  snapToGuides: boolean;
  leftCollapsed: boolean;
  rightCollapsed: boolean;
  // Rich Text & Word Processor Props
  textEditingTarget: 'none' | 'document' | string;
  activeTextFormat: ActiveTextFormatState;
  formatPainterArmed: boolean;
  spellCheckEnabled: boolean;
  customTextStyles: TextStyleDefinition[];
  textCounts: TextCountSummary;
  onToggleDocumentBodyMode: () => void;
  onInsertTextBoxMode: () => void;
  onRichTextCommand: (fn: (api: RichTextCommandApi) => void) => void;
  onToggleFormatPainter: () => void;
  onSaveCustomTextStyle: (name: string) => void;
  onOpenFindReplace: () => void;
  onToggleSpellCheck: () => void;
  onOpenOutlinePanel: () => void;
  onSaveVersionSnapshot: () => void;
  // Layout & Existing Graphic Props
  onToggleLeftPanel: () => void;
  onToggleRightPanel: () => void;
  onImportImages: () => void;
  onImportFromUrl: () => void;
  onPasteSystemClipboard: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCut: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRotate: (deg: number) => void;
  onAlign: (action: AlignAction) => void;
  onDistribute: (axis: 'horizontal' | 'vertical') => void;
  onLayerAction: (action: 'front' | 'back' | 'forward' | 'backward') => void;
  onToggleLockSelected: () => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onApplyQuickTemplate: (preset: SmartTemplatePresetId) => void;
  onChangePaperPreset: (preset: PaperPresetId) => void;
  onToggleOrientation: () => void;
  onOpenCropModal: () => void;
  onResetCrop: () => void;
  onSmartFit: (
    mode:
      | 'fitPage'
      | 'fitMargins'
      | 'center'
      | 'fillMarginsCrop'
      | 'restoreOriginal'
  ) => void;
  onApplyStyleToTemplate: () => void;
  onInsertShape: (shapeType: ShapeKind) => void;
  onAddPage: () => void;
  onDuplicatePage: () => void;
  onSetDrawingTool: (tool: DrawingTool) => void;
  onSetDrawingColor: (hex: string) => void;
  onSetDrawingWidth: (mm: number) => void;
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
  onOpenPrintPreview: () => void;
  onExportPdf: () => void;
  onOpenQueue: () => void;
  onOpenRightFormatTab: () => void;
  onOpenLeftTab: (tab: LeftPanelTab) => void;
  onFlipSelected: (axis: 'x' | 'y') => void;
}

const CATEGORIES: Array<{ id: RibbonCategory; label: string }> = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'insertar', label: 'Insertar' },
  { id: 'diseno', label: 'Diseño' },
  { id: 'disposicion', label: 'Disposición' },
  { id: 'imagenes', label: 'Imágenes' },
  { id: 'formato', label: 'Formato' },
  { id: 'revisar', label: 'Revisar' },
  { id: 'vista', label: 'Vista' },
  { id: 'impresion', label: 'Impresión' },
];

export const RibbonToolbar: React.FC<RibbonToolbarProps> = ({
  activeTab,
  onSelectTab,
  page,
  hasSelection,
  selectedCount,
  hasGroupedSelection,
  hasImageSelection,
  canPaste,
  canUndo,
  canRedo,
  zoom,
  drawingTool,
  drawingColor,
  drawingWidthMm,
  showRulers,
  showGrid,
  snapToGrid,
  showMarginGuides,
  snapToGuides,
  leftCollapsed,
  rightCollapsed,
  textEditingTarget,
  activeTextFormat,
  formatPainterArmed,
  spellCheckEnabled,
  customTextStyles,
  textCounts,
  onToggleDocumentBodyMode,
  onInsertTextBoxMode,
  onRichTextCommand,
  onToggleFormatPainter,
  onSaveCustomTextStyle,
  onOpenFindReplace,
  onToggleSpellCheck,
  onOpenOutlinePanel,
  onSaveVersionSnapshot,
  onToggleLeftPanel,
  onToggleRightPanel,
  onImportImages,
  onImportFromUrl,
  onPasteSystemClipboard,
  onUndo,
  onRedo,
  onCut,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onRotate,
  onAlign,
  onDistribute,
  onLayerAction,
  onToggleLockSelected,
  onGroupSelected,
  onUngroupSelected,
  onApplyQuickTemplate,
  onChangePaperPreset,
  onToggleOrientation,
  onOpenCropModal,
  onResetCrop,
  onSmartFit,
  onApplyStyleToTemplate,
  onInsertShape,
  onAddPage,
  onDuplicatePage,
  onSetDrawingTool,
  onSetDrawingColor,
  onSetDrawingWidth,
  onZoomChange,
  onZoomPreset,
  onToggleViewFlag,
  onOpenPrintPreview,
  onExportPdf,
  onOpenQueue,
  onOpenRightFormatTab,
  onOpenLeftTab,
  onFlipSelected,
}) => {
  const [toolSearch, setToolSearch] = useState('');
  const [newStylePromptOpen, setNewStylePromptOpen] = useState(false);
  const [newStyleName, setNewStyleName] = useState('');
  const [caseMenuOpen, setCaseMenuOpen] = useState(false);

  const isTextActive = textEditingTarget !== 'none';
  const allTextStyles = useMemo(
    () => [...BUILT_IN_TEXT_STYLES, ...customTextStyles],
    [customTextStyles]
  );

  // Prevent mouseDown from stealing selection inside contentEditable
  const keepSelection = (e: React.MouseEvent) => e.preventDefault();

  const searchableTools = useMemo(
    () => [
      {
        label: 'Escribir documento en hoja',
        tab: 'Inicio',
        run: onToggleDocumentBodyMode,
      },
      {
        label: 'Insertar cuadro de texto',
        tab: 'Insertar',
        run: onInsertTextBoxMode,
      },
      {
        label: 'Buscar y reemplazar texto',
        tab: 'Revisar',
        run: onOpenFindReplace,
      },
      {
        label: 'Importar imágenes (JPG, PNG, WEBP)',
        tab: 'Inicio',
        run: onImportImages,
      },
      {
        label: 'Recortar imagen',
        tab: 'Imágenes',
        run: () => onSelectTab('imagenes'),
      },
      {
        label: 'Cambiar papel y orientación',
        tab: 'Disposición',
        run: () => onSelectTab('disposicion'),
      },
      {
        label: 'Plantillas de impresión rápidas',
        tab: 'Diseño',
        run: () => onSelectTab('diseno'),
      },
      {
        label: 'Esquema y títulos del documento',
        tab: 'Revisar',
        run: onOpenOutlinePanel,
      },
      {
        label: 'Guardar versión del documento',
        tab: 'Revisar',
        run: onSaveVersionSnapshot,
      },
      {
        label: 'Exportar PDF',
        tab: 'Impresión',
        run: onExportPdf,
      },
      {
        label: 'Herramienta de medición precisa',
        tab: 'Vista',
        run: () => {
          onSelectTab('vista');
          onSetDrawingTool('measure');
        },
      },
      {
        label: 'Desplazar lienzo (Mano / Espacio)',
        tab: 'Vista',
        run: () => {
          onSelectTab('vista');
          onSetDrawingTool('pan');
        },
      },
      {
        label: 'Imprimir documento',
        tab: 'Impresión',
        run: onOpenPrintPreview,
      },
    ],
    [
      onExportPdf,
      onImportImages,
      onInsertTextBoxMode,
      onOpenFindReplace,
      onOpenOutlinePanel,
      onOpenPrintPreview,
      onSaveVersionSnapshot,
      onSelectTab,
      onToggleDocumentBodyMode,
    ]
  );

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    if (!q) return [];
    return searchableTools
      .filter(
        (t) =>
          t.label.toLowerCase().includes(q) || t.tab.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchableTools, toolSearch]);

  const toolBtn =
    'inline-flex flex-col items-center justify-center gap-0.5 h-12 min-w-[54px] px-2 rounded-xl text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  const compactBtn =
    'inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  const miniFmtBtn = (active: boolean) =>
    `inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs transition-colors shrink-0 cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
      active
        ? 'bg-[#EDE9FE] dark:bg-violet-900/60 text-[#6D28D9] dark:text-violet-300 font-semibold'
        : 'text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
    }`;

  const pillToggleBtn = (active: boolean) =>
    `h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
      active
        ? 'bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-200 border border-[#C4B5FD] dark:border-violet-800'
        : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
    }`;

  const groupDivider = (
    <div className="h-10 w-px bg-[#EDE9FE] dark:bg-slate-700 mx-1.5 shrink-0" />
  );

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-[#EDE9FE] dark:border-slate-800 shrink-0 select-none relative">
      {/* Ribbon Category Tabs Row */}
      <div className="px-3 pt-1 flex items-center justify-between gap-2 border-b border-[#EDE9FE] dark:border-slate-800 overflow-x-auto bg-[#FAF9FE] dark:bg-slate-900">
        <div className="flex items-center gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectTab(cat.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === cat.id
                  ? 'border-[#6D28D9] dark:border-violet-400 text-[#6D28D9] dark:text-violet-200 bg-white dark:bg-slate-900'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#6D28D9] dark:hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 pb-1 shrink-0">
          {/* Ribbon Tool Search */}
          <div className="relative hidden md:block">
            <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={toolSearch}
              onChange={(e) => setToolSearch(e.target.value)}
              placeholder="Buscar herramienta..."
              className="h-6.5 w-40 pl-7 pr-2 rounded-lg border border-[#EDE9FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] focus:outline-none focus:border-[#6D28D9]"
            />
            {filteredTools.length > 0 && (
              <div className="absolute right-0 top-7 w-64 bg-white dark:bg-slate-900 border border-[#EDE9FE] dark:border-slate-700 rounded-xl shadow-xl py-1 z-50">
                {filteredTools.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => {
                      t.run();
                      setToolSearch('');
                    }}
                    className="w-full px-3 py-1.5 text-left text-xs hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate text-slate-800 dark:text-slate-200">
                      {t.label}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {t.tab}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleLeftPanel}
            title={
              leftCollapsed ? 'Mostrar panel izquierdo' : 'Contraer panel izquierdo'
            }
            className={`inline-flex items-center gap-1 h-6.5 px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
              !leftCollapsed
                ? 'bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-200'
                : 'text-slate-500 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Panel izq.</span>
          </button>
          <button
            type="button"
            onClick={onToggleRightPanel}
            title={rightCollapsed ? 'Mostrar propiedades' : 'Contraer propiedades'}
            className={`inline-flex items-center gap-1 h-6.5 px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
              !rightCollapsed
                ? 'bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-200'
                : 'text-slate-500 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
            }`}
          >
            <span className="hidden sm:inline">Propiedades</span>
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Ribbon Active Tools Strip */}
      <div className="px-3 py-1.5 flex items-center gap-1 overflow-x-auto min-h-[60px]">
        {activeTab === 'inicio' && (
          <>
            {/* Document & Quick Actions */}
            <button
              type="button"
              onClick={onToggleDocumentBodyMode}
              title="Activar o escribir directamente en la hoja como documento de texto"
              className={`inline-flex flex-col items-center justify-center gap-0.5 h-12 px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                textEditingTarget === 'document'
                  ? 'layco-accent-btn'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Escribir hoja</span>
            </button>

            <button
              type="button"
              onClick={onInsertTextBoxMode}
              title="Insertar cuadro de texto flotante y editable"
              className={toolBtn}
            >
              <Type className="w-4 h-4" />
              <span>Cuadro texto</span>
            </button>

            <button
              type="button"
              onClick={onImportImages}
              title="Importar imágenes (JPG, PNG, WEBP)"
              className={toolBtn}
            >
              <ImagePlus className="w-4 h-4" />
              <span>Imagen</span>
            </button>

            {groupDivider}

            {/* Undo / Redo / Clipboard */}
            <div className="grid grid-cols-2 gap-0.5 shrink-0">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title="Deshacer (Ctrl+Z)"
                className={miniFmtBtn(false)}
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                title="Rehacer (Ctrl+Y)"
                className={miniFmtBtn(false)}
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onCopy}
                disabled={!hasSelection}
                title="Copiar objeto (Ctrl+C)"
                className={miniFmtBtn(false)}
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onPaste}
                disabled={!canPaste}
                title="Pegar objeto (Ctrl+V)"
                className={miniFmtBtn(false)}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
              </button>
            </div>

            {groupDivider}

            {/* WORD FONT GROUP */}
            <div className="flex flex-col gap-1 shrink-0">
              <div className="flex items-center gap-1">
                <select
                  value={
                    AVAILABLE_FONTS.find((f) =>
                      activeTextFormat.fontFamily
                        .toLowerCase()
                        .includes(f.label.split(' ')[0].toLowerCase())
                    )?.value ?? AVAILABLE_FONTS[0].value
                  }
                  disabled={!isTextActive}
                  onChange={(e) =>
                    onRichTextCommand((api) => api.setFontFamily(e.target.value))
                  }
                  title="Tipografía"
                  className="h-6 w-32 px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] disabled:opacity-45"
                >
                  {AVAILABLE_FONTS.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>

                <select
                  value={activeTextFormat.fontSizePt}
                  disabled={!isTextActive}
                  onChange={(e) =>
                    onRichTextCommand((api) =>
                      api.setFontSizePt(Number(e.target.value) || 11)
                    )
                  }
                  title="Tamaño (pt)"
                  className="h-6 w-14 px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px] disabled:opacity-45"
                >
                  {FONT_SIZES_PT.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt} pt
                    </option>
                  ))}
                  {!FONT_SIZES_PT.includes(activeTextFormat.fontSizePt) && (
                    <option value={activeTextFormat.fontSizePt}>
                      {activeTextFormat.fontSizePt} pt
                    </option>
                  )}
                </select>

                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={onToggleFormatPainter}
                  title="Copiar formato (selecciona texto destino para aplicarlo)"
                  className={miniFmtBtn(formatPainterArmed)}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.clearFormatting())
                  }
                  title="Limpiar formato"
                  className={miniFmtBtn(false)}
                >
                  <RemoveFormatting className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-0.5 relative">
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() => onRichTextCommand((api) => api.toggleBold())}
                  title="Negrita (Ctrl+B)"
                  className={miniFmtBtn(activeTextFormat.bold)}
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() => onRichTextCommand((api) => api.toggleItalic())}
                  title="Cursiva (Ctrl+I)"
                  className={miniFmtBtn(activeTextFormat.italic)}
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleUnderline())
                  }
                  title="Subrayado (Ctrl+U)"
                  className={miniFmtBtn(activeTextFormat.underline)}
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleStrikethrough())
                  }
                  title="Tachado"
                  className={miniFmtBtn(activeTextFormat.strikethrough)}
                >
                  <Strikethrough className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleSuperscript())
                  }
                  title="Superíndice"
                  className={miniFmtBtn(activeTextFormat.superscript)}
                >
                  <Superscript className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleSubscript())
                  }
                  title="Subíndice"
                  className={miniFmtBtn(activeTextFormat.subscript)}
                >
                  <Subscript className="w-3.5 h-3.5" />
                </button>

                {/* Upper / Lower Case Menu */}
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() => setCaseMenuOpen((o) => !o)}
                  title="Cambiar mayúsculas y minúsculas"
                  className="h-7 px-1.5 rounded text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                >
                  Aa
                </button>
                {caseMenuOpen && (
                  <div className="absolute left-24 top-8 z-50 w-40 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 text-[11px]">
                    {(
                      [
                        ['upper', 'MAYÚSCULAS'],
                        ['lower', 'minúsculas'],
                        ['capitalize', 'Tipo Título'],
                        ['sentence', 'Tipo oración'],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onMouseDown={keepSelection}
                        onClick={() => {
                          onRichTextCommand((api) => api.transformCase(mode));
                          setCaseMenuOpen(false);
                        }}
                        className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                <label
                  title="Color de texto"
                  className="inline-flex items-center gap-0.5 px-1 h-7 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="text-[11px] font-bold">A</span>
                  <input
                    type="color"
                    disabled={!isTextActive}
                    value={
                      activeTextFormat.color === 'transparent'
                        ? '#1E293B'
                        : activeTextFormat.color
                    }
                    onChange={(e) =>
                      onRichTextCommand((api) =>
                        api.setTextColor(e.target.value)
                      )
                    }
                    className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer disabled:opacity-35"
                  />
                </label>

                <label
                  title="Color de resaltado"
                  className="inline-flex items-center gap-0.5 px-1 h-7 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Highlighter className="w-3.5 h-3.5 text-amber-500" />
                  <input
                    type="color"
                    disabled={!isTextActive}
                    value={
                      activeTextFormat.highlightColor === 'transparent'
                        ? '#FEF08A'
                        : activeTextFormat.highlightColor
                    }
                    onChange={(e) =>
                      onRichTextCommand((api) =>
                        api.setHighlightColor(e.target.value)
                      )
                    }
                    className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer disabled:opacity-35"
                  />
                </label>
                {activeTextFormat.highlightColor !== 'transparent' && (
                  <button
                    type="button"
                    disabled={!isTextActive}
                    onMouseDown={keepSelection}
                    onClick={() =>
                      onRichTextCommand((api) => api.setHighlightColor(null))
                    }
                    title="Quitar resaltado"
                    className="text-[10px] px-1 h-6 rounded hover:bg-[#F5F3FF] dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                  >
                    ×
                  </button>
                )}

                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleTextShadow())
                  }
                  title="Sombra de texto"
                  className={miniFmtBtn(activeTextFormat.hasTextShadow)}
                >
                  <span className="text-[11px] font-bold drop-shadow-[1px_1px_1px_rgba(109,40,217,0.7)]">
                    S
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleTextOutline())
                  }
                  title="Contorno de texto"
                  className={miniFmtBtn(activeTextFormat.hasTextOutline)}
                >
                  <span className="text-[11px] font-bold text-transparent [-webkit-text-stroke:1px_#6D28D9]">
                    O
                  </span>
                </button>
                <select
                  disabled={!isTextActive}
                  value={activeTextFormat.letterSpacingPt}
                  onChange={(e) =>
                    onRichTextCommand((api) =>
                      api.setLetterSpacingPt(parseFloat(e.target.value) || 0)
                    )
                  }
                  title="Espaciado entre letras (pt)"
                  className="h-6 px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-mono disabled:opacity-45"
                >
                  <option value={0}>AV 0</option>
                  <option value={1}>AV +1</option>
                  <option value={2}>AV +2</option>
                  <option value={4}>AV +4</option>
                  <option value={6}>AV +6</option>
                </select>
              </div>
            </div>

            {groupDivider}

            {/* WORD PARAGRAPH GROUP */}
            <div className="flex flex-col gap-1 shrink-0">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleBulletList())
                  }
                  title="Lista con viñetas"
                  className={miniFmtBtn(false)}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.toggleNumberedList())
                  }
                  title="Lista numerada"
                  className={miniFmtBtn(false)}
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.insertMultilevelItem())
                  }
                  title="Lista multinivel (Tab / Shift+Tab)"
                  className={miniFmtBtn(false)}
                >
                  <ListTree className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.changeIndent(-1))
                  }
                  title="Disminuir sangría"
                  className={miniFmtBtn(false)}
                >
                  <IndentDecrease className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() => onRichTextCommand((api) => api.changeIndent(1))}
                  title="Aumentar sangría"
                  className={miniFmtBtn(false)}
                >
                  <IndentIncrease className="w-3.5 h-3.5" />
                </button>

                <select
                  disabled={!isTextActive}
                  value={activeTextFormat.lineHeight}
                  onChange={(e) =>
                    onRichTextCommand((api) =>
                      api.setLineHeight(parseFloat(e.target.value) || 1.35)
                    )
                  }
                  title="Interlineado"
                  className="h-6 px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-mono disabled:opacity-45 ml-0.5"
                >
                  <option value={1}>1.0</option>
                  <option value={1.15}>1.15</option>
                  <option value={1.35}>1.35</option>
                  <option value={1.5}>1.5</option>
                  <option value={2}>2.0</option>
                  <option value={2.5}>2.5</option>
                </select>
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.setAlign('left'))
                  }
                  title="Alinear a la izquierda"
                  className={miniFmtBtn(activeTextFormat.align === 'left')}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.setAlign('center'))
                  }
                  title="Centrar párrafo"
                  className={miniFmtBtn(activeTextFormat.align === 'center')}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.setAlign('right'))
                  }
                  title="Alinear a la derecha"
                  className={miniFmtBtn(activeTextFormat.align === 'right')}
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.setAlign('justify'))
                  }
                  title="Justificar texto"
                  className={miniFmtBtn(activeTextFormat.align === 'justify')}
                >
                  <AlignJustify className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) =>
                      api.setParagraphSpacing(
                        activeTextFormat.spaceBeforePt > 0 ? 0 : 6,
                        activeTextFormat.spaceAfterPt > 6 ? 6 : 10
                      )
                    )
                  }
                  title="Espaciado anterior/posterior de párrafo"
                  className={miniFmtBtn(activeTextFormat.spaceBeforePt > 0)}
                >
                  <span className="text-[10px] font-mono">Esp</span>
                </button>

                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) =>
                      api.toggleParagraphBorder(
                        !activeTextFormat.hasParagraphBorder
                      )
                    )
                  }
                  title="Borde de párrafo"
                  className={miniFmtBtn(activeTextFormat.hasParagraphBorder)}
                >
                  <Square className="w-3 h-3" />
                </button>

                <label
                  title="Fondo de párrafo"
                  className="inline-flex items-center px-1 h-7 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <input
                    type="color"
                    disabled={!isTextActive}
                    value={
                      activeTextFormat.paragraphBgColor === 'transparent'
                        ? '#F1F5F9'
                        : activeTextFormat.paragraphBgColor
                    }
                    onChange={(e) =>
                      onRichTextCommand((api) =>
                        api.setParagraphBackground(e.target.value)
                      )
                    }
                    className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer disabled:opacity-35"
                  />
                </label>

                <button
                  type="button"
                  disabled={!isTextActive}
                  onMouseDown={keepSelection}
                  onClick={() =>
                    onRichTextCommand((api) => api.insertTabStop())
                  }
                  title="Insertar tabulación"
                  className="h-7 px-1.5 rounded text-[10px] font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                >
                  Tab
                </button>
              </div>
            </div>

            {groupDivider}

            {/* REUSABLE WORD STYLES GALLERY */}
            <div className="flex items-center gap-1 shrink-0 relative">
              <div className="flex items-center gap-1 max-w-[330px] overflow-x-auto py-0.5">
                {allTextStyles.map((st) => {
                  const isActiveStyle =
                    isTextActive && activeTextFormat.styleTag === st.tag;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={!isTextActive}
                      onMouseDown={keepSelection}
                      onClick={() =>
                        onRichTextCommand((api) => api.applyTextStyle(st))
                      }
                      className={`h-10 px-2 rounded-lg border text-left transition-colors shrink-0 cursor-pointer disabled:opacity-40 ${
                        isActiveStyle
                          ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-violet-950/40'
                          : 'border-slate-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="block text-[11px] leading-tight truncate max-w-[82px]"
                        style={{
                          fontWeight: st.bold ? 700 : 400,
                          fontStyle: st.italic ? 'italic' : 'normal',
                          color: st.color,
                        }}
                      >
                        {st.name}
                      </span>
                      <span className="block text-[9px] font-mono text-slate-400">
                        {st.fontSizePt}pt
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!isTextActive}
                onMouseDown={keepSelection}
                onClick={() => setNewStylePromptOpen((o) => !o)}
                title="Guardar formato actual como estilo personalizado"
                className="h-10 px-2 rounded border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#2563EB] text-[10px] font-medium text-slate-600 dark:text-slate-300 inline-flex flex-col items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Estilo</span>
              </button>

              {newStylePromptOpen && (
                <div className="absolute right-0 top-12 z-50 w-56 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-2.5 space-y-2">
                  <p className="text-[11px] font-semibold">
                    Guardar estilo personalizado
                  </p>
                  <input
                    type="text"
                    autoFocus
                    placeholder="Nombre del estilo..."
                    value={newStyleName}
                    onChange={(e) => setNewStyleName(e.target.value)}
                    className="w-full h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNewStylePromptOpen(false)}
                      className="h-6 px-2 rounded border border-slate-200 text-[11px] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newStyleName.trim()) return;
                        onSaveCustomTextStyle(newStyleName.trim());
                        setNewStyleName('');
                        setNewStylePromptOpen(false);
                      }}
                      className="h-6 px-2.5 rounded layco-accent-btn text-[11px] font-medium cursor-pointer"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              )}
            </div>

            {groupDivider}

            {/* Quick Object Actions */}
            <button
              type="button"
              onClick={onDuplicate}
              disabled={!hasSelection}
              title="Duplicar selección (Ctrl+D)"
              className={toolBtn}
            >
              <CopyPlus className="w-4 h-4" />
              <span>Duplicar</span>
            </button>
            <button
              type="button"
              onClick={() => onRotate(90)}
              disabled={!hasSelection}
              title="Rotar 90°"
              className={toolBtn}
            >
              <RotateCw className="w-4 h-4" />
              <span>+90°</span>
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={!hasSelection}
              title="Eliminar selección (Supr)"
              className={`${toolBtn} hover:text-red-600`}
            >
              <Trash2 className="w-4 h-4" />
              <span>Eliminar</span>
            </button>
          </>
        )}

        {activeTab === 'insertar' && (
          <>
            <button
              type="button"
              onClick={onToggleDocumentBodyMode}
              className={`inline-flex flex-col items-center justify-center gap-0.5 h-12 px-3 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                textEditingTarget === 'document'
                  ? 'layco-accent-btn'
                  : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Documento</span>
            </button>
            <button
              type="button"
              onClick={onInsertTextBoxMode}
              className={toolBtn}
            >
              <Type className="w-4 h-4" />
              <span>Cuadro texto</span>
            </button>

            {groupDivider}

            <button
              type="button"
              onClick={onImportImages}
              className="inline-flex flex-col items-center justify-center gap-0.5 h-12 px-3 rounded-md layco-accent-btn text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Desde archivo</span>
            </button>
            <button
              type="button"
              onClick={onPasteSystemClipboard}
              className={toolBtn}
            >
              <ClipboardPaste className="w-4 h-4" />
              <span>Portapapeles</span>
            </button>
            <button
              type="button"
              onClick={onImportFromUrl}
              className={toolBtn}
            >
              <Link2 className="w-4 h-4" />
              <span>Desde URL</span>
            </button>

            {groupDivider}

            <button type="button" onClick={onAddPage} className={toolBtn}>
              <FilePlus2 className="w-4 h-4" />
              <span>Nueva página</span>
            </button>
            <button type="button" onClick={onDuplicatePage} className={toolBtn}>
              <CopyPlus className="w-4 h-4" />
              <span>Duplicar pág.</span>
            </button>

            {groupDivider}

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onOpenLeftTab('shapes')}
                className={toolBtn}
              >
                <Shapes className="w-4 h-4" />
                <span>Formas</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLeftTab('icons')}
                className={toolBtn}
              >
                <Smile className="w-4 h-4" />
                <span>Iconos</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLeftTab('colors')}
                className={toolBtn}
              >
                <Palette className="w-4 h-4" />
                <span>Colores</span>
              </button>
            </div>

            {groupDivider}

            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'rect', label: 'Rectángulo' },
                  { id: 'rounded-rect', label: 'Redondeado' },
                  { id: 'circle', label: 'Círculo' },
                  { id: 'diamond', label: 'Rombo' },
                  { id: 'star', label: 'Estrella' },
                  { id: 'speech-bubble', label: 'Globo' },
                  { id: 'arrow', label: 'Flecha' },
                  { id: 'line', label: 'Línea' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onInsertShape(s.id)}
                  className={compactBtn}
                >
                  <span>{s.label}</span>
                </button>
              ))}
            </div>

            {groupDivider}

            {/* Vector Pen, Bucket, Eyedropper & Freehand Drawing Tools */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSetDrawingTool('select')}
                title="Herramienta de selección"
                className={pillToggleBtn(drawingTool === 'select')}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                <span>Selección</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('pen')}
                title="Pluma vectorial (trazos y curvas Bézier)"
                className={pillToggleBtn(drawingTool === 'pen')}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Pluma</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('bucket')}
                title="Cubeta de relleno (formas e imágenes)"
                className={pillToggleBtn(drawingTool === 'bucket')}
              >
                <PaintBucket className="w-3.5 h-3.5" />
                <span>Cubeta</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('eyedropper')}
                title="Cuentagotas (muestrear color del lienzo)"
                className={pillToggleBtn(drawingTool === 'eyedropper')}
              >
                <Pipette className="w-3.5 h-3.5" />
                <span>Gotero</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('pencil')}
                title="Lápiz de dibujo libre"
                className={pillToggleBtn(drawingTool === 'pencil')}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Lápiz</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('brush')}
                title="Pincel artístico"
                className={pillToggleBtn(drawingTool === 'brush')}
              >
                <Brush className="w-3.5 h-3.5" />
                <span>Pincel</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('eraser')}
                title="Borrador (clic en trazo para eliminar)"
                className={`h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                  drawingTool === 'eraser'
                    ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Borrador</span>
              </button>

              {(drawingTool === 'pencil' || drawingTool === 'brush' || drawingTool === 'pen') && (
                <div className="flex items-center gap-1.5 ml-1">
                  <input
                    type="color"
                    value={drawingColor}
                    onChange={(e) => onSetDrawingColor(e.target.value)}
                    title="Color de trazo"
                    className="w-7 h-7 rounded-lg border border-slate-200 cursor-pointer"
                  />
                  <input
                    type="number"
                    min="0.3"
                    max="15"
                    step="0.3"
                    value={drawingWidthMm}
                    onChange={(e) =>
                      onSetDrawingWidth(
                        Math.max(0.3, parseFloat(e.target.value) || 1)
                      )
                    }
                    title="Grosor en mm"
                    className="w-14 h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs"
                  />
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'diseno' && (
          <>
            <span className="text-[11px] font-semibold text-slate-500 mr-1 whitespace-nowrap">
              Plantillas rápidas:
            </span>
            {(
              [
                { id: '1', label: '1 / pág.' },
                { id: '2', label: '2 / pág.' },
                { id: '4', label: '4 / pág.' },
                { id: '6', label: '6 / pág.' },
                { id: '9', label: '9 / pág.' },
                { id: '12', label: '12 / pág.' },
                { id: 'id-photo', label: 'Credencial' },
                { id: 'labels', label: 'Etiquetas' },
              ] as const
            ).map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyQuickTemplate(tpl.id)}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  page.templateConfig?.presetId === tpl.id
                    ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-violet-950/50 text-[#6D28D9] dark:text-violet-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
                }`}
              >
                {tpl.label}
              </button>
            ))}

            {groupDivider}

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span>Papel:</span>
              <select
                value={page.paperPreset}
                onChange={(e) =>
                  onChangePaperPreset(e.target.value as PaperPresetId)
                }
                className="h-8 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                <option value="A4">A4</option>
                <option value="Carta">Carta</option>
                <option value="Oficio">Oficio</option>
                <option value="Legal">Legal</option>
                <option value="A3">A3</option>
                <option value="Personalizado">Personalizado</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onToggleOrientation}
              className={compactBtn}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>
                Orientación:{' '}
                {page.orientation === 'vertical' ? 'Vertical' : 'Horizontal'}
              </span>
            </button>
          </>
        )}

        {activeTab === 'disposicion' && (
          <>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span>Papel:</span>
              <select
                value={page.paperPreset}
                onChange={(e) =>
                  onChangePaperPreset(e.target.value as PaperPresetId)
                }
                className="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                <option value="A4">A4</option>
                <option value="Carta">Carta</option>
                <option value="Oficio">Oficio</option>
                <option value="Legal">Legal</option>
                <option value="A3">A3</option>
                <option value="Personalizado">Personalizado</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onToggleOrientation}
              className={compactBtn}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>
                {page.orientation === 'vertical' ? 'Vertical' : 'Horizontal'}
              </span>
            </button>

            {groupDivider}

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => onAlign('left')}
                title="Alinear a la izquierda"
                className={compactBtn}
              >
                <AlignStartVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => onAlign('centerH')}
                title="Centrar horizontalmente"
                className={compactBtn}
              >
                <AlignCenterVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => onAlign('right')}
                title="Alinear a la derecha"
                className={compactBtn}
              >
                <AlignEndVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => onAlign('top')}
                title="Alinear arriba"
                className={compactBtn}
              >
                <AlignStartHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => onAlign('centerV')}
                title="Centrar verticalmente"
                className={compactBtn}
              >
                <AlignCenterHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => onAlign('bottom')}
                title="Alinear abajo"
                className={compactBtn}
              >
                <AlignEndHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {groupDivider}

            <button
              type="button"
              onClick={() => onDistribute('horizontal')}
              className={compactBtn}
            >
              <span>Distribuir H</span>
            </button>
            <button
              type="button"
              onClick={() => onDistribute('vertical')}
              className={compactBtn}
            >
              <span>Distribuir V</span>
            </button>

            {groupDivider}

            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onLayerAction('front')}
              className={compactBtn}
            >
              <ArrowUpToLine className="w-3.5 h-3.5" />
              <span>Al frente</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onLayerAction('back')}
              className={compactBtn}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Al fondo</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={onToggleLockSelected}
              className={compactBtn}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Bloquear / Fijar</span>
            </button>

            {groupDivider}

            <button
              type="button"
              disabled={selectedCount < 2}
              onClick={onGroupSelected}
              title="Agrupar selección (Ctrl+G)"
              className={compactBtn}
            >
              <Group className="w-3.5 h-3.5" />
              <span>Agrupar</span>
            </button>
            <button
              type="button"
              disabled={!hasGroupedSelection}
              onClick={onUngroupSelected}
              title="Desagrupar selección (Ctrl+Shift+G)"
              className={compactBtn}
            >
              <Ungroup className="w-3.5 h-3.5" />
              <span>Desagrupar</span>
            </button>
          </>
        )}

        {activeTab === 'imagenes' && (
          <>
            <button
              type="button"
              disabled={!hasImageSelection}
              onClick={onOpenCropModal}
              className={toolBtn}
            >
              <Crop className="w-4 h-4" />
              <span>Recortar</span>
            </button>
            <button
              type="button"
              disabled={!hasImageSelection}
              onClick={onResetCrop}
              className={toolBtn}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restablecer</span>
            </button>

            {groupDivider}

            <button
              type="button"
              disabled={!hasImageSelection}
              onClick={() => onSmartFit('fitMargins')}
              className={compactBtn}
            >
              <Maximize className="w-3.5 h-3.5" />
              <span>Ajustar a márgenes</span>
            </button>
            <button
              type="button"
              disabled={!hasImageSelection}
              onClick={() => onSmartFit('fitPage')}
              className={compactBtn}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Ajustar a hoja completa</span>
            </button>
            <button
              type="button"
              disabled={!hasImageSelection}
              onClick={() => onSmartFit('fillMarginsCrop')}
              className={compactBtn}
            >
              <Crop className="w-3.5 h-3.5 text-amber-600" />
              <span>Rellenar (recorte)</span>
            </button>
            <button
              type="button"
              disabled={!hasImageSelection}
              onClick={() => onSmartFit('restoreOriginal')}
              className={compactBtn}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Proporción original</span>
            </button>

            {groupDivider}

            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onRotate(-90)}
              className={compactBtn}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>-90°</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onRotate(90)}
              className={compactBtn}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>+90°</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onFlipSelected('x')}
              title="Voltear horizontalmente"
              className={compactBtn}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>Voltear H</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onFlipSelected('y')}
              title="Voltear verticalmente"
              className={compactBtn}
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
              <span>Voltear V</span>
            </button>
          </>
        )}

        {activeTab === 'formato' && (
          <>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={onOpenRightFormatTab}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md layco-accent-btn text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Abrir rueda de colores, bordes y ajustes</span>
            </button>

            {groupDivider}

            <button
              type="button"
              disabled={!hasImageSelection}
              onClick={onApplyStyleToTemplate}
              title="Copiar bordes, esquinas redondeadas y sombra a todas las imágenes de la plantilla"
              className={compactBtn}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Aplicar estilo a toda la plantilla</span>
            </button>
          </>
        )}

        {activeTab === 'revisar' && (
          <>
            <button
              type="button"
              onClick={onOpenFindReplace}
              className="inline-flex flex-col items-center justify-center gap-0.5 h-12 px-3 rounded-xl layco-accent-btn text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Buscar y reemplazar</span>
            </button>

            <button
              type="button"
              onClick={onToggleSpellCheck}
              className={pillToggleBtn(spellCheckEnabled)}
            >
              <SpellCheck className="w-4 h-4" />
              <span>
                Corrección ortográfica: {spellCheckEnabled ? 'Activa' : 'Pausada'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenOutlinePanel}
              className={toolBtn}
            >
              <ListTree className="w-4 h-4" />
              <span>Esquema</span>
            </button>

            <button
              type="button"
              onClick={onSaveVersionSnapshot}
              className={toolBtn}
            >
              <Save className="w-4 h-4" />
              <span>Guardar versión</span>
            </button>

            {groupDivider}

            <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[#FAF9FE] dark:bg-slate-800/60 border border-[#EDE9FE] dark:border-slate-700 text-[11px]">
              <BookOpenCheck className="w-4 h-4 text-[#6D28D9] dark:text-violet-400 shrink-0" />
              <div className="leading-tight font-mono tabular-nums">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  Página: {textCounts.pageWords} pal. ·{' '}
                  {textCounts.pageCharsWithSpaces} car. (sin esp.:{' '}
                  {textCounts.pageCharsNoSpaces})
                </p>
                <p className="text-[10px] text-slate-500">
                  Documento total: {textCounts.projectWords} palabras ·{' '}
                  {textCounts.projectCharsWithSpaces} caracteres
                </p>
              </div>
            </div>
          </>
        )}

        {activeTab === 'vista' && (
          <>
            <button
              type="button"
              onClick={() => onToggleViewFlag('showRulers')}
              className={pillToggleBtn(showRulers)}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Reglas</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleViewFlag('showGrid')}
              className={pillToggleBtn(showGrid)}
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              <span>Cuadrícula visual</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleViewFlag('snapToGrid')}
              className={pillToggleBtn(snapToGrid)}
            >
              <span>Ajustar a cuadrícula</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleViewFlag('showMarginGuides')}
              className={pillToggleBtn(showMarginGuides)}
            >
              <span>Márgenes</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleViewFlag('snapToGuides')}
              className={pillToggleBtn(snapToGuides)}
            >
              <Magnet className="w-3.5 h-3.5" />
              <span>Guías inteligentes</span>
            </button>

            {groupDivider}

            <button
              type="button"
              onClick={() =>
                onZoomChange(Math.max(0.2, Number((zoom - 0.1).toFixed(2))))
              }
              className={compactBtn}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono tabular-nums text-xs w-11 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                onZoomChange(Math.min(3.0, Number((zoom + 0.1).toFixed(2))))
              }
              className={compactBtn}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onZoomPreset('full')}
              className={compactBtn}
            >
              <span>Página completa</span>
            </button>
            <button
              type="button"
              onClick={() => onZoomPreset('width')}
              className={compactBtn}
            >
              <span>Ancho de página</span>
            </button>

            {groupDivider}

            <button
              type="button"
              onClick={() => onSetDrawingTool('select')}
              title="Cursor de selección (Esc)"
              className={pillToggleBtn(drawingTool === 'select')}
            >
              <MousePointer2 className="w-3.5 h-3.5" />
              <span>Selección</span>
            </button>
            <button
              type="button"
              onClick={() => onSetDrawingTool('pan')}
              title="Desplazar lienzo (o mantén Espacio + arrastrar)"
              className={pillToggleBtn(drawingTool === 'pan')}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Mano</span>
            </button>
            <button
              type="button"
              onClick={() => onSetDrawingTool('zoom')}
              title="Zoom interactivo (clic acerca · Alt+clic aleja)"
              className={pillToggleBtn(drawingTool === 'zoom')}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Lupa</span>
            </button>
            <button
              type="button"
              onClick={() => onSetDrawingTool('measure')}
              title="Medición precisa (arrastra sobre la hoja para medir distancia en mm/cm)"
              className={pillToggleBtn(drawingTool === 'measure')}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Medir</span>
            </button>
            <button
              type="button"
              onClick={() => onZoomPreset('center')}
              className={compactBtn}
            >
              <span>Centrar hoja</span>
            </button>
          </>
        )}

        {activeTab === 'impresion' && (
          <>
            <button
              type="button"
              onClick={onOpenPrintPreview}
              className="inline-flex flex-col items-center justify-center gap-0.5 h-12 px-3 rounded-md layco-accent-btn text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir (Ctrl+P)</span>
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className={toolBtn}
            >
              <Download className="w-4 h-4" />
              <span>Exportar PDF</span>
            </button>
            {groupDivider}
            <button
              type="button"
              onClick={onOpenQueue}
              className={compactBtn}
            >
              <span>Cola e historial de trabajos</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
