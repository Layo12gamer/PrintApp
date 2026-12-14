import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Brush,
  ChevronLeft,
  ClipboardPaste,
  CopyPlus,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileImage,
  FilePlus2,
  FolderArchive,
  FolderOpen,
  History,
  ImagePlus,
  Layers,
  LayoutGrid,
  Link2,
  ListTree,
  Lock,
  MousePointer2,
  PaintBucket,
  PenTool,
  Pencil,
  Pipette,
  Plus,
  Printer,
  Puzzle,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { getAssetObjectUrl } from '../lib/imageUtils';
import { BUILT_IN_TEMPLATES } from '../lib/templates';
import {
  DECORATIVE_SYMBOLS_AND_EMOJIS,
  SHAPE_CATALOG,
  SHAPE_CATEGORIES,
  VECTOR_ICONS,
  VECTOR_ICON_CATEGORIES,
  type VectorIconCategory,
} from '../lib/vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type AppSettings,
  type CustomColorPalette,
  type DocumentHeadingItem,
  type DrawingTool,
  type FillStyle,
  type ImageAsset,
  type LeftPanelTab,
  type PageDocument,
  type PageElement,
  type PrintJob,
  type ProjectVersionSnapshot,
  type SavedTemplate,
  type ShapeCategory,
  type ShapeKind,
  type SmartTemplateConfig,
} from '../types/print';
import { ColorWheelPicker } from './ColorWheelPicker';

interface LeftStudioPanelProps {
  drawerOpen: boolean;
  activeTab: LeftPanelTab;
  onSelectCategory: (tab: LeftPanelTab) => void;
  onCloseDrawer: () => void;
  activePage: PageDocument;
  pagesCount: number;
  selectedElementIds: string[];
  assets: ImageAsset[];
  savedTemplates: SavedTemplate[];
  recentJobs: PrintJob[];
  drawingTool: DrawingTool;
  onSetDrawingTool: (tool: DrawingTool) => void;
  pendingShapeToDraw?: ShapeKind | null;
  onArmDrawShape?: (shapeType: ShapeKind) => void;
  drawingWidthMm?: number;
  onChangeDrawingWidthMm?: (mm: number) => void;
  drawingOpacity?: number;
  onChangeDrawingOpacity?: (opacity: number) => void;
  drawingStrokeStyle?: 'solid' | 'dashed' | 'dotted';
  onChangeDrawingStrokeStyle?: (style: 'solid' | 'dashed' | 'dotted') => void;
  eraserSizeMm?: number;
  onChangeEraserSizeMm?: (mm: number) => void;
  onToggleDocumentBodyMode: () => void;
  onInsertTextBoxAt: () => void;
  activeFill: FillStyle;
  onChangeActiveFill: (fill: FillStyle) => void;
  bucketTolerance: number;
  onChangeBucketTolerance: (tol: number) => void;
  settings: AppSettings;
  onRecordRecentColor: (hex: string) => void;
  onAddFavoriteColor: (hex: string) => void;
  onSaveCustomPalettes: (palettes: CustomColorPalette[]) => void;
  onImportImages: () => void;
  onImportDocument: () => void;
  onImportFromUrl: (url: string) => Promise<void>;
  onPasteSystemClipboard: () => void;
  onInsertExistingAsset: (asset: ImageAsset) => void;
  onApplyTemplate: (config: SmartTemplateConfig, distributeAllOnPage: boolean) => void;
  onSaveCustomTemplate: (name: string, config: SmartTemplateConfig) => Promise<void>;
  onDeleteCustomTemplate: (id: string) => Promise<void>;
  onToggleGroupSync: (enabled: boolean) => void;
  onSyncTemplateGroupSizes: () => void;
  onDuplicateSelectedInGrid: (cols: number, rows: number) => void;
  onInsertShape: (shapeType: ShapeKind) => void;
  onInsertIcon: (
    iconKind: 'svg' | 'emoji' | 'symbol',
    iconKey: string,
    label: string
  ) => void;
  onSelectElements: (ids: string[]) => void;
  onToggleElementVisible: (id: string) => void;
  onToggleElementLocked: (id: string) => void;
  onRenameElement: (id: string, name: string) => void;
  onMoveElementLayer: (id: string, dir: 'up' | 'down') => void;
  onOpenPrintCenter: () => void;
  onExportPdf: () => void;
  onOpenQueue: () => void;
  onAddPage: () => void;
  onDuplicatePage: () => void;
  headings: DocumentHeadingItem[];
  versions: ProjectVersionSnapshot[];
  onJumpToHeading: (item: DocumentHeadingItem) => void;
  onSaveVersionSnapshot: (label?: string) => Promise<void>;
  onRestoreVersionSnapshot: (snapshot: ProjectVersionSnapshot) => void;
  onDeleteVersionSnapshot: (id: string) => Promise<void>;
  onElementContextMenu?: (x: number, y: number, element: PageElement) => void;
}

const RAIL_CATEGORIES: Array<{
  id: LeftPanelTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  hasDrawer: boolean;
}> = [
  { id: 'select', label: 'Seleccionar', icon: MousePointer2, hasDrawer: false },
  { id: 'text', label: 'Texto', icon: Type, hasDrawer: false },
  { id: 'images', label: 'Imágenes', icon: FileImage, hasDrawer: true },
  { id: 'elements', label: 'Elementos', icon: Sparkles, hasDrawer: true },
  { id: 'draw', label: 'Dibujar', icon: PenTool, hasDrawer: true },
  { id: 'layers', label: 'Capas', icon: Layers, hasDrawer: true },
  { id: 'addons', label: 'Complementos', icon: Puzzle, hasDrawer: true },
  { id: 'resources', label: 'Recursos', icon: FolderOpen, hasDrawer: true },
];

export const LeftStudioPanel: React.FC<LeftStudioPanelProps> = ({
  drawerOpen,
  activeTab,
  onSelectCategory,
  onCloseDrawer,
  activePage,
  pagesCount,
  selectedElementIds,
  assets,
  savedTemplates,
  recentJobs,
  drawingTool,
  onSetDrawingTool,
  pendingShapeToDraw = null,
  onArmDrawShape,
  drawingWidthMm = 1.2,
  onChangeDrawingWidthMm,
  drawingOpacity = 1,
  onChangeDrawingOpacity,
  drawingStrokeStyle = 'solid',
  onChangeDrawingStrokeStyle,
  eraserSizeMm = 6,
  onChangeEraserSizeMm,
  onToggleDocumentBodyMode,
  onInsertTextBoxAt,
  activeFill,
  onChangeActiveFill,
  bucketTolerance,
  onChangeBucketTolerance,
  settings,
  onRecordRecentColor,
  onAddFavoriteColor,
  onSaveCustomPalettes,
  onImportImages,
  onImportDocument,
  onImportFromUrl,
  onPasteSystemClipboard,
  onInsertExistingAsset,
  onApplyTemplate,
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
  onToggleGroupSync,
  onSyncTemplateGroupSizes,
  onDuplicateSelectedInGrid,
  onInsertShape,
  onInsertIcon,
  onSelectElements,
  onToggleElementVisible,
  onToggleElementLocked,
  onMoveElementLayer,
  onOpenPrintCenter,
  onExportPdf,
  onOpenQueue,
  onAddPage,
  onDuplicatePage,
  headings,
  versions,
  onJumpToHeading,
  onSaveVersionSnapshot,
  onRestoreVersionSnapshot,
  onDeleteVersionSnapshot,
  onElementContextMenu,
}) => {
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [urlInput, setUrlInput] = useState('');
  const [urlBusy, setUrlBusy] = useState(false);

  // Elements drawer sub-filter
  const [elementSubTab, setElementSubTab] = useState<
    'shapes' | 'icons' | 'templates'
  >('shapes');
  const [shapeCategory, setShapeCategory] = useState<ShapeCategory | 'all'>('all');
  const [iconCategory, setIconCategory] =
    useState<VectorIconCategory | 'all'>('all');
  const [iconQuery, setIconQuery] = useState('');

  // Custom template inputs
  const [customCols, setCustomCols] = useState(2);
  const [customRows, setCustomRows] = useState(2);
  const [customGap, setCustomGap] = useState(5);
  const [templateNameInput, setTemplateNameInput] = useState('');
  const [snapshotLabel, setSnapshotLabel] = useState('');

  useEffect(() => {
    let active = true;
    const loadThumbs = async () => {
      const next: Record<string, string> = {};
      for (const a of assets.slice(0, 40)) {
        const url = await getAssetObjectUrl(a.id);
        if (url) next[a.id] = url;
      }
      if (active) setAssetUrls(next);
    };
    void loadThumbs();
    return () => {
      active = false;
    };
  }, [assets]);

  const filteredIcons = VECTOR_ICONS.filter((ic) => {
    const matchesCat = iconCategory === 'all' || ic.category === iconCategory;
    const matchesQuery =
      !iconQuery.trim() ||
      ic.label.toLowerCase().includes(iconQuery.toLowerCase()) ||
      ic.key.toLowerCase().includes(iconQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const allTemplates = [...BUILT_IN_TEMPLATES, ...savedTemplates];

  return (
    <div className="flex shrink-0 h-full select-none z-10">
      {/* Slim Vertical Tool Rail (Print App identity) */}
      <nav className="w-[74px] bg-white dark:bg-slate-900 border-r border-[#EDE9FE] dark:border-slate-800 py-2 px-1.5 flex flex-col items-center gap-1 overflow-y-auto shrink-0">
        {RAIL_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isRailActive =
            (cat.id === 'select' && drawingTool === 'select' && !drawerOpen) ||
            (cat.id === 'text' && drawingTool === 'text' && !drawerOpen) ||
            (cat.hasDrawer && activeTab === cat.id && drawerOpen);

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`w-full py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                isRailActive
                  ? 'bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-300 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10px] leading-tight text-center truncate max-w-full">
                {cat.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Expandable Secondary Tool Drawer */}
      {drawerOpen && (
        <aside className="w-[268px] bg-white dark:bg-slate-900 border-r border-[#EDE9FE] dark:border-slate-800 flex flex-col h-full shrink-0 shadow-xs">
          <div className="h-10 px-3 border-b border-[#EDE9FE] dark:border-slate-800 flex items-center justify-between shrink-0">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {RAIL_CATEGORIES.find((c) => c.id === activeTab)?.label ?? 'Herramientas'}
            </span>
            <button
              type="button"
              onClick={onCloseDrawer}
              title="Ocultar cajón"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
            {/* 1. IMAGES */}
            {activeTab === 'images' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onImportImages}
                    className="h-9 px-2.5 rounded-xl layco-accent-btn font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Subir fotos</span>
                  </button>
                  <button
                    type="button"
                    onClick={onPasteSystemClipboard}
                    className="h-9 px-2.5 rounded-xl border border-[#DDD6FE] dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Pegar</span>
                  </button>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!urlInput.trim()) return;
                    setUrlBusy(true);
                    try {
                      await onImportFromUrl(urlInput);
                      setUrlInput('');
                    } finally {
                      setUrlBusy(false);
                    }
                  }}
                  className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800"
                >
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <Link2 className="w-3 h-3 text-[#6D28D9]" />
                    <span>Importar desde URL</span>
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      placeholder="https://..."
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                    />
                    <button
                      type="submit"
                      disabled={urlBusy}
                      className="h-8 px-2.5 rounded-lg border border-[#DDD6FE] dark:border-slate-700 hover:bg-[#F5F3FF] text-[#6D28D9] dark:text-violet-300 font-medium cursor-pointer"
                    >
                      {urlBusy ? '...' : 'Ok'}
                    </button>
                  </div>
                </form>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Biblioteca local ({assets.length})
                    </span>
                  </div>
                  {assets.length === 0 ? (
                    <div className="p-4 text-center rounded-xl border border-dashed border-[#DDD6FE] dark:border-slate-700 text-slate-400">
                      Tus imágenes importadas aparecerán aquí para reutilizarlas.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                      {assets.slice(0, 30).map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => onInsertExistingAsset(asset)}
                          title={`Insertar ${asset.name}`}
                          className="aspect-square rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 hover:border-[#6D28D9] transition-colors cursor-pointer"
                        >
                          {assetUrls[asset.id] ? (
                            <img
                              src={assetUrls[asset.id]}
                              alt={asset.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[9px] text-slate-400">IMG</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 2. ELEMENTS (SHAPES, ICONS, TEMPLATES) */}
            {activeTab === 'elements' && (
              <>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F5F3FF] dark:bg-slate-800">
                  {(
                    [
                      ['shapes', 'Formas'],
                      ['icons', 'Iconos'],
                      ['templates', 'Cuadrícula'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setElementSubTab(id)}
                      className={`h-7 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                        elementSubTab === id
                          ? 'bg-white dark:bg-slate-900 text-[#6D28D9] dark:text-violet-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {elementSubTab === 'shapes' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => setShapeCategory('all')}
                        className={`px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer transition-colors ${
                          shapeCategory === 'all'
                            ? 'bg-[#6D28D9] text-white'
                            : 'bg-[#F5F3FF] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Todas
                      </button>
                      {SHAPE_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setShapeCategory(cat.id)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer transition-colors ${
                            shapeCategory === cat.id
                              ? 'bg-[#6D28D9] text-white'
                              : 'bg-[#F5F3FF] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {pendingShapeToDraw && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#EDE9FE] dark:bg-violet-950/60 border border-[#C4B5FD] dark:border-violet-800 text-[10px] text-[#5B21B6] dark:text-violet-200 flex items-center justify-between gap-2">
                        <span>Arrastra en la hoja para dibujar</span>
                        <button
                          type="button"
                          onClick={() => onInsertShape(pendingShapeToDraw)}
                          className="font-semibold underline cursor-pointer shrink-0"
                        >
                          Insertar aquí
                        </button>
                      </div>
                    )}

                    {SHAPE_CATEGORIES.filter(
                      (cat) => shapeCategory === 'all' || shapeCategory === cat.id
                    ).map((cat) => {
                      const items = SHAPE_CATALOG.filter(
                        (s) => s.category === cat.id
                      );
                      return (
                        <div key={cat.id} className="space-y-1.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 block">
                            {cat.label}
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {items.map((shape) => {
                              const isArmed =
                                pendingShapeToDraw === shape.shapeType;
                              return (
                                <button
                                  key={shape.shapeType}
                                  type="button"
                                  title={`${shape.label} — Clic para dibujar o doble clic para insertar`}
                                  onClick={() =>
                                    onArmDrawShape
                                      ? onArmDrawShape(shape.shapeType)
                                      : onInsertShape(shape.shapeType)
                                  }
                                  onDoubleClick={() =>
                                    onInsertShape(shape.shapeType)
                                  }
                                  className={`p-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                                    isArmed
                                      ? 'border-[#6D28D9] bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-200 ring-1 ring-[#6D28D9]/30'
                                      : 'border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] hover:bg-[#F5F3FF]/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  <svg
                                    viewBox="0 0 32 32"
                                    className="w-7 h-7"
                                    fill={
                                      shape.isLineLike
                                        ? 'none'
                                        : 'rgba(109,40,217,0.14)'
                                    }
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeDasharray={
                                      shape.previewDashed ? '3 2.5' : undefined
                                    }
                                  >
                                    {shape.previewSvgPaths.map((d, idx) => (
                                      <path key={idx} d={d} />
                                    ))}
                                  </svg>
                                  <span className="text-[9.5px] leading-tight text-center truncate w-full">
                                    {shape.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {elementSubTab === 'icons' && (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="search"
                        value={iconQuery}
                        onChange={(e) => setIconQuery(e.target.value)}
                        placeholder="Buscar icono..."
                        className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                      />
                    </div>
                    <select
                      value={iconCategory}
                      onChange={(e) =>
                        setIconCategory(e.target.value as VectorIconCategory | 'all')
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                    >
                      <option value="all">Todas las categorías</option>
                      {VECTOR_ICON_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-4 gap-1.5">
                      {filteredIcons.slice(0, 48).map((ic) => (
                        <button
                          key={ic.key}
                          type="button"
                          title={ic.label}
                          onClick={() => onInsertIcon('svg', ic.key, ic.label)}
                          className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] hover:bg-[#F5F3FF]/60 flex items-center justify-center cursor-pointer"
                        >
                          <svg
                            viewBox={ic.viewBox ?? '0 0 24 24'}
                            className="w-5 h-5 text-slate-700 dark:text-slate-200"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            {ic.paths.map((d, idx) => (
                              <path key={idx} d={d} />
                            ))}
                          </svg>
                        </button>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                        Símbolos decorativos
                      </span>
                      <div className="grid grid-cols-6 gap-1">
                        {DECORATIVE_SYMBOLS_AND_EMOJIS.slice(0, 18).map((sym) => (
                          <button
                            key={sym.key}
                            type="button"
                            title={sym.label}
                            onClick={() =>
                              onInsertIcon('emoji', sym.key, sym.label)
                            }
                            className="h-8 rounded-lg hover:bg-[#F5F3FF] dark:hover:bg-slate-800 text-base flex items-center justify-center cursor-pointer"
                          >
                            {sym.key}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {elementSubTab === 'templates' && (
                  <div className="space-y-3">
                    {activePage.templateConfig && (
                      <div className="p-2.5 rounded-xl border border-[#DDD6FE] bg-[#FAF9FE] dark:bg-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#6D28D9] dark:text-violet-300">
                            {activePage.templateConfig.name}
                          </span>
                          <label className="inline-flex items-center gap-1 text-[10px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={activePage.templateConfig.groupSyncEnabled}
                              onChange={(e) => onToggleGroupSync(e.target.checked)}
                            />
                            <span>Grupo</span>
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={onSyncTemplateGroupSizes}
                          className="w-full h-7 rounded-lg border border-[#DDD6FE] bg-white dark:bg-slate-900 text-[11px] font-medium hover:bg-[#F5F3FF] cursor-pointer"
                        >
                          Igualar tamaños en plantilla
                        </button>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {allTemplates.map((tpl) => (
                        <div
                          key={tpl.id}
                          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => onApplyTemplate(tpl.config, true)}
                            className="flex-1 text-left cursor-pointer min-w-0"
                          >
                            <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {tpl.name}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {tpl.description}
                            </p>
                          </button>
                          {!tpl.isBuiltIn && (
                            <button
                              type="button"
                              onClick={() => void onDeleteCustomTemplate(tpl.id)}
                              className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                        Cuadrícula personalizada
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        <label>
                          <span className="text-[10px] text-slate-500">Col.</span>
                          <input
                            type="number"
                            min="1"
                            max="8"
                            value={customCols}
                            onChange={(e) => setCustomCols(Math.max(1, Number(e.target.value) || 1))}
                            className="mt-0.5 w-full h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 font-mono"
                          />
                        </label>
                        <label>
                          <span className="text-[10px] text-slate-500">Filas</span>
                          <input
                            type="number"
                            min="1"
                            max="8"
                            value={customRows}
                            onChange={(e) => setCustomRows(Math.max(1, Number(e.target.value) || 1))}
                            className="mt-0.5 w-full h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 font-mono"
                          />
                        </label>
                        <label>
                          <span className="text-[10px] text-slate-500">Gap mm</span>
                          <input
                            type="number"
                            min="0"
                            max="30"
                            value={customGap}
                            onChange={(e) => setCustomGap(Math.max(0, Number(e.target.value) || 0))}
                            className="mt-0.5 w-full h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 font-mono"
                          />
                        </label>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onDuplicateSelectedInGrid(customCols, customRows)
                          }
                          disabled={selectedElementIds.length === 0}
                          className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-[#F5F3FF] disabled:opacity-40 cursor-pointer"
                        >
                          Duplicar selec.
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const name =
                              templateNameInput.trim() ||
                              `${customCols}×${customRows} personal.`;
                            await onSaveCustomTemplate(name, {
                              presetId: 'custom',
                              name,
                              columns: customCols,
                              rows: customRows,
                              spacingMm: customGap,
                              fillCrop: true,
                              autoRotateToMatchCell: true,
                              distribution: 'horizontal',
                              alignment: 'center',
                              groupSyncEnabled: true,
                            });
                            setTemplateNameInput('');
                          }}
                          className="h-7 px-2.5 rounded-lg layco-accent-btn text-[11px] cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* 3. DRAW & COLORS */}
            {activeTab === 'draw' && (
              <div className="space-y-4">
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block mb-2">
                    Herramientas de dibujo y trazo
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['pen', 'Pluma', PenTool],
                        ['pencil', 'Lápiz', Pencil],
                        ['brush', 'Pincel', Brush],
                        ['bucket', 'Relleno', PaintBucket],
                        ['eyedropper', 'Gotero', Pipette],
                        ['eraser', 'Borrador', Eraser],
                      ] as const
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSetDrawingTool(id)}
                        className={`h-12 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                          drawingTool === id
                            ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]/50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[10px]">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {(drawingTool === 'pen' ||
                  drawingTool === 'pencil' ||
                  drawingTool === 'brush') && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <label className="block">
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>Grosor de trazo</span>
                        <span className="font-mono tabular-nums">
                          {drawingWidthMm.toFixed(1)} mm
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.3"
                        max="12"
                        step="0.3"
                        value={drawingWidthMm}
                        onChange={(e) =>
                          onChangeDrawingWidthMm?.(Number(e.target.value))
                        }
                        className="w-full accent-[#6D28D9] cursor-pointer"
                      />
                    </label>

                    <label className="block">
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>Opacidad de trazo</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(drawingOpacity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        step="5"
                        value={Math.round(drawingOpacity * 100)}
                        onChange={(e) =>
                          onChangeDrawingOpacity?.(Number(e.target.value) / 100)
                        }
                        className="w-full accent-[#6D28D9] cursor-pointer"
                      />
                    </label>

                    <div className="space-y-1">
                      <span className="text-[11px] text-slate-500 block">
                        Estilo de línea
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['solid', 'Sólida'],
                            ['dashed', 'Guiones'],
                            ['dotted', 'Puntos'],
                          ] as const
                        ).map(([styleVal, styleLabel]) => (
                          <button
                            key={styleVal}
                            type="button"
                            onClick={() => onChangeDrawingStrokeStyle?.(styleVal)}
                            className={`h-7 rounded-lg border text-[10px] font-medium cursor-pointer ${
                              drawingStrokeStyle === styleVal
                                ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9]'
                                : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                            }`}
                          >
                            {styleLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {drawingTool === 'eraser' && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex justify-between items-center text-[11px] text-slate-500">
                      <span>Tamaño del borrador</span>
                      <span className="font-mono tabular-nums text-[#6D28D9] font-semibold">
                        {eraserSizeMm} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="24"
                      step="1"
                      value={eraserSizeMm}
                      onChange={(e) =>
                        onChangeEraserSizeMm?.(Number(e.target.value))
                      }
                      className="w-full accent-[#6D28D9] cursor-pointer"
                    />
                    <div className="h-10 rounded-lg bg-[#FAF9FE] dark:bg-slate-800 border border-[#EDE9FE] dark:border-slate-700 flex items-center justify-center">
                      <span
                        className="rounded-full border border-dashed border-[#6D28D9] bg-white/80 dark:bg-slate-700/80"
                        style={{
                          width: `${Math.max(8, Math.min(34, eraserSizeMm * 1.4))}px`,
                          height: `${Math.max(8, Math.min(34, eraserSizeMm * 1.4))}px`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {drawingTool === 'bucket' && (
                  <label className="block pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>Tolerancia de relleno</span>
                      <span className="font-mono">{bucketTolerance}</span>
                    </div>
                    <input
                      type="range"
                      min="4"
                      max="100"
                      value={bucketTolerance}
                      onChange={(e) => onChangeBucketTolerance(Number(e.target.value))}
                      className="w-full accent-[#6D28D9] cursor-pointer"
                    />
                  </label>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                    Color activo y paletas
                  </span>
                  <ColorWheelPicker
                    value={activeFill}
                    allowNone={false}
                    allowGradient={true}
                    recentColors={settings.recentColors}
                    favoriteColors={settings.favoriteColors}
                    customPalettes={settings.customPalettes}
                    onRecordRecentColor={onRecordRecentColor}
                    onAddFavoriteColor={onAddFavoriteColor}
                    onSaveCustomPalettes={onSaveCustomPalettes}
                    onActivateEyedropper={() => onSetDrawingTool('eyedropper')}
                    onChange={onChangeActiveFill}
                  />
                </div>
              </div>
            )}

            {/* 4. LAYERS & OUTLINE */}
            {activeTab === 'layers' && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Capas en página ({activePage.elements.length})
                    </span>
                  </div>
                  {activePage.elements.length === 0 ? (
                    <div className="p-4 text-center rounded-xl border border-dashed border-[#DDD6FE] dark:border-slate-700 text-slate-400">
                      Sin objetos en esta página todavía.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {[...activePage.elements].reverse().map((el) => {
                        const isSel = selectedElementIds.includes(el.id);
                        const isVisible = el.visible !== false;
                        const isLocked = Boolean(el.anchoring?.lockPosition);
                        return (
                          <div
                            key={el.id}
                            onClick={() => onSelectElements([el.id])}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              onElementContextMenu?.(e.clientX, e.clientY, el);
                            }}
                            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors cursor-pointer ${
                              isSel
                                ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-violet-950/40'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-[#FAF9FE] dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                                {el.name}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {isImageElement(el)
                                  ? 'Imagen'
                                  : isTextElement(el)
                                    ? 'Cuadro de texto'
                                    : isShapeElement(el)
                                      ? 'Forma'
                                      : isIconElement(el)
                                        ? 'Icono'
                                        : 'Dibujo'}
                              </p>
                            </div>
                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => onToggleElementVisible(el.id)}
                                className="p-1 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                              >
                                {isVisible ? (
                                  <Eye className="w-3.5 h-3.5" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleElementLocked(el.id)}
                                className={`p-1 rounded hover:bg-white dark:hover:bg-slate-700 cursor-pointer ${
                                  isLocked ? 'text-[#6D28D9]' : 'text-slate-500'
                                }`}
                              >
                                {isLocked ? (
                                  <Lock className="w-3.5 h-3.5" />
                                ) : (
                                  <Unlock className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveElementLayer(el.id, 'up')}
                                className="p-1 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveElementLayer(el.id, 'down')}
                                className="p-1 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {headings.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <ListTree className="w-3.5 h-3.5 text-[#6D28D9]" />
                      <span>Esquema de títulos</span>
                    </span>
                    {headings.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onJumpToHeading(h)}
                        style={{ paddingLeft: `${(h.level - 1) * 10 + 8}px` }}
                        className="w-full text-left py-1.5 pr-2 rounded-lg hover:bg-[#F5F3FF] dark:hover:bg-slate-800 text-[11px] truncate cursor-pointer"
                      >
                        {h.text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5. ADDONS / COMPLEMENTS */}
            {activeTab === 'addons' && (
              <div className="space-y-3">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Accesos y flujo Print App
                </span>
                <button
                  type="button"
                  onClick={onOpenPrintCenter}
                  className="w-full h-10 px-3 rounded-xl layco-accent-btn font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Abrir Centro de Impresión</span>
                </button>
                <button
                  type="button"
                  onClick={onExportPdf}
                  className="w-full h-9 px-3 rounded-xl border border-[#DDD6FE] dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 font-medium flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#6D28D9]" />
                  <span>Exportar PDF rápido</span>
                </button>
                <button
                  type="button"
                  onClick={onImportDocument}
                  className="w-full h-9 px-3 rounded-xl border border-[#DDD6FE] dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 font-medium flex items-center gap-2 cursor-pointer"
                >
                  <FolderArchive className="w-4 h-4 text-[#6D28D9]" />
                  <span>Importar Word (.docx) o PDF</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleDocumentBodyMode}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium flex items-center gap-2 cursor-pointer"
                >
                  <Type className="w-4 h-4 text-[#6D28D9]" />
                  <span>Modo procesador de texto en hoja</span>
                </button>
                <button
                  type="button"
                  onClick={onInsertTextBoxAt}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#6D28D9]" />
                  <span>Insertar cuadro de texto</span>
                </button>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Trabajos recientes ({recentJobs.length})
                    </span>
                    <button
                      type="button"
                      onClick={onOpenQueue}
                      className="text-[11px] text-[#6D28D9] hover:underline cursor-pointer"
                    >
                      Ver cola
                    </button>
                  </div>
                  {recentJobs.slice(0, 3).map((job) => (
                    <div
                      key={job.id}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px]"
                    >
                      <p className="font-medium truncate">{job.projectName}</p>
                      <p className="text-[10px] text-slate-400">
                        {job.status} · {job.copies} copia(s)
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. RESOURCES */}
            {activeTab === 'resources' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                    Gestión rápida de páginas ({pagesCount})
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={onAddPage}
                      className="h-8 px-2 rounded-lg border border-[#DDD6FE] bg-[#FAF9FE] hover:bg-[#F5F3FF] text-[#6D28D9] font-medium flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      <span>Nueva hoja</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDuplicatePage}
                      className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                      <span>Duplicar</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Historial de versiones</span>
                  </span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={snapshotLabel}
                      onChange={(e) => setSnapshotLabel(e.target.value)}
                      placeholder="Nombre de versión..."
                      className="flex-1 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await onSaveVersionSnapshot(snapshotLabel || undefined);
                        setSnapshotLabel('');
                      }}
                      className="h-8 px-2.5 rounded-lg layco-accent-btn flex items-center gap-1 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {versions.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Guarda puntos de restauración locales del proyecto.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {versions.map((ver) => (
                        <div
                          key={ver.id}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium truncate">
                              {ver.label}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {new Date(ver.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onRestoreVersionSnapshot(ver)}
                              title="Restaurar versión"
                              className="p-1 rounded hover:bg-[#F5F3FF] text-[#6D28D9] cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteVersionSnapshot(ver.id)}
                              title="Eliminar"
                              className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                    Plantillas rápidas de cuadrícula
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BUILT_IN_TEMPLATES.slice(0, 4).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onApplyTemplate(t.config, true)}
                        className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] text-[11px] truncate cursor-pointer flex items-center gap-1"
                      >
                        <LayoutGrid className="w-3 h-3 text-[#6D28D9] shrink-0" />
                        <span className="truncate">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
