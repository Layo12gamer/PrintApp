import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Brush,
  CheckSquare,
  ChevronLeft,
  ClipboardPaste,
  CopyPlus,
  Eraser,
  Eye,
  EyeOff,
  FileImage,
  History,
  ImagePlus,
  Layers,
  LayoutGrid,
  Link2,
  ListTree,
  Lock,
  MousePointer2,
  PaintBucket,
  Palette,
  PenTool,
  Pencil,
  Pipette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shapes,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { getAssetObjectUrl } from '../lib/imageUtils';
import { fromMm } from '../lib/paperFormats';
import { BUILT_IN_TEMPLATES } from '../lib/templates';
import {
  DECORATIVE_SYMBOLS_AND_EMOJIS,
  SHAPE_CATALOG,
  VECTOR_ICONS,
  VECTOR_ICON_CATEGORIES,
  type VectorIconCategory,
} from '../lib/vectorLibrary';
import type {
  AppSettings,
  CustomColorPalette,
  DocumentHeadingItem,
  DrawingTool,
  FillStyle,
  ImageAsset,
  LeftPanelTab,
  PageDocument,
  PageElement,
  PrintJob,
  ProjectVersionSnapshot,
  SavedTemplate,
  ShapeKind,
  SmartTemplateConfig,
  UnitType,
} from '../types/print';
import { ColorWheelPicker } from './ColorWheelPicker';

interface LeftStudioPanelProps {
  collapsed: boolean;
  activeTab: LeftPanelTab;
  onChangeTab: (tab: LeftPanelTab) => void;
  onToggleCollapse: () => void;
  pages: PageDocument[];
  activePage: PageDocument;
  unit: UnitType;
  selectedElementIds: string[];
  assets: ImageAsset[];
  savedTemplates: SavedTemplate[];
  recentJobs: PrintJob[];
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  drawingTool: DrawingTool;
  onSetDrawingTool: (tool: DrawingTool) => void;
  activeFill: FillStyle;
  onChangeActiveFill: (fill: FillStyle) => void;
  bucketTolerance: number;
  onChangeBucketTolerance: (tol: number) => void;
  settings: AppSettings;
  onRecordRecentColor: (hex: string) => void;
  onAddFavoriteColor: (hex: string) => void;
  onSaveCustomPalettes: (palettes: CustomColorPalette[]) => void;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onMovePage: (pageId: string, dir: 'up' | 'down') => void;
  onTogglePagePrint: (pageId: string) => void;
  onImportImages: () => void;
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
  onInsertIcon: (iconKind: 'svg' | 'emoji' | 'symbol', iconKey: string, label: string) => void;
  onSelectElements: (ids: string[]) => void;
  onToggleElementVisible: (id: string) => void;
  onToggleElementLocked: (id: string) => void;
  onRenameElement: (id: string, name: string) => void;
  onMoveElementLayer: (id: string, dir: 'up' | 'down') => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenQueue: () => void;
  headings: DocumentHeadingItem[];
  versions: ProjectVersionSnapshot[];
  onJumpToHeading: (item: DocumentHeadingItem) => void;
  onSaveVersionSnapshot: (label?: string) => Promise<void>;
  onRestoreVersionSnapshot: (snapshot: ProjectVersionSnapshot) => void;
  onDeleteVersionSnapshot: (id: string) => Promise<void>;
  onPageContextMenu?: (x: number, y: number, page: PageDocument, index: number) => void;
  onElementContextMenu?: (x: number, y: number, element: PageElement) => void;
}

const TABS: Array<{ id: LeftPanelTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'pages', label: 'Páginas', icon: Layers },
  { id: 'images', label: 'Imágenes', icon: FileImage },
  { id: 'templates', label: 'Plantillas', icon: LayoutGrid },
  { id: 'elements', label: 'Elementos', icon: Sparkles },
  { id: 'shapes', label: 'Formas', icon: Shapes },
  { id: 'icons', label: 'Iconos', icon: Smile },
  { id: 'colors', label: 'Colores', icon: Palette },
  { id: 'layers', label: 'Capas', icon: Layers },
  { id: 'outline', label: 'Esquema', icon: ListTree },
  { id: 'history', label: 'Historial', icon: History },
];

const QUICK_TOOLS: Array<{
  id: DrawingTool;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'select', label: 'Seleccionar', icon: MousePointer2 },
  { id: 'text', label: 'Texto', icon: Type },
  { id: 'pen', label: 'Pluma', icon: PenTool },
  { id: 'bucket', label: 'Cubeta', icon: PaintBucket },
  { id: 'eyedropper', label: 'Gotero', icon: Pipette },
  { id: 'pencil', label: 'Lápiz', icon: Pencil },
  { id: 'brush', label: 'Pincel', icon: Brush },
  { id: 'eraser', label: 'Borrar', icon: Eraser },
];

export const LeftStudioPanel: React.FC<LeftStudioPanelProps> = ({
  collapsed,
  activeTab,
  onChangeTab,
  onToggleCollapse,
  pages,
  activePage,
  unit,
  selectedElementIds,
  assets,
  savedTemplates,
  recentJobs,
  canUndo,
  canRedo,
  undoCount,
  redoCount,
  drawingTool,
  onSetDrawingTool,
  activeFill,
  onChangeActiveFill,
  bucketTolerance,
  onChangeBucketTolerance,
  settings,
  onRecordRecentColor,
  onAddFavoriteColor,
  onSaveCustomPalettes,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onTogglePagePrint,
  onImportImages,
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
  onRenameElement,
  onMoveElementLayer,
  onUndo,
  onRedo,
  onOpenQueue,
  headings,
  versions,
  onJumpToHeading,
  onSaveVersionSnapshot,
  onRestoreVersionSnapshot,
  onDeleteVersionSnapshot,
  onPageContextMenu,
  onElementContextMenu,
}) => {
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [urlInput, setUrlInput] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);

  // Icon search & filter state
  const [iconQuery, setIconQuery] = useState('');
  const [iconCategory, setIconCategory] = useState<'all' | VectorIconCategory>('all');

  // Custom template form state
  const [tplCols, setTplCols] = useState(activePage.templateConfig?.columns ?? 2);
  const [tplRows, setTplRows] = useState(activePage.templateConfig?.rows ?? 3);
  const [tplSpacing, setTplSpacing] = useState(
    activePage.templateConfig?.spacingMm ?? activePage.spacingMm ?? 5
  );
  const [tplFillCrop, setTplFillCrop] = useState(
    activePage.templateConfig?.fillCrop ?? false
  );
  const [tplAutoRotate, setTplAutoRotate] = useState(
    activePage.templateConfig?.autoRotateToMatchCell ?? true
  );
  const [tplDistribution, setTplDistribution] = useState<'horizontal' | 'vertical'>(
    activePage.templateConfig?.distribution ?? 'horizontal'
  );
  const [tplAlignment, setTplAlignment] = useState<'left' | 'center' | 'right'>(
    activePage.templateConfig?.alignment ?? 'center'
  );
  const [newTplName, setNewTplName] = useState('');

  // Quick stationery multi-copy grid
  const [copyCols, setCopyCols] = useState(2);
  const [copyRows, setCopyRows] = useState(4);

  // Layers inline rename
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingLayerName, setEditingLayerName] = useState('');

  useEffect(() => {
    let active = true;
    const loadThumbs = async () => {
      const next: Record<string, string> = {};
      for (const a of assets.slice(0, 40)) {
        const u = await getAssetObjectUrl(a.id);
        if (u) next[a.id] = u;
      }
      if (active) setAssetUrls(next);
    };
    loadThumbs();
    return () => {
      active = false;
    };
  }, [assets]);

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    return VECTOR_ICONS.filter((ic) => {
      if (iconCategory !== 'all' && ic.category !== iconCategory) return false;
      if (!q) return true;
      return (
        ic.label.toLowerCase().includes(q) ||
        ic.category.toLowerCase().includes(q) ||
        ic.key.toLowerCase().includes(q)
      );
    });
  }, [iconQuery, iconCategory]);

  const railStrip = (
    <div className="w-15 bg-white dark:bg-slate-900 border-r border-[#EDE9FE] dark:border-slate-800 flex flex-col items-center py-2 gap-1 shrink-0 overflow-y-auto select-none">
      {QUICK_TOOLS.map((tool) => {
        const Icon = tool.icon;
        const active = drawingTool === tool.id;
        return (
          <button
            key={tool.id}
            type="button"
            title={tool.label}
            onClick={() => onSetDrawingTool(tool.id)}
            className={`w-12 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-[#EDE9FE] dark:bg-violet-950/70 text-[#6D28D9] dark:text-violet-200 font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="truncate max-w-[46px]">{tool.label}</span>
          </button>
        );
      })}

      <div className="w-8 h-px bg-[#EDE9FE] dark:bg-slate-800 my-1" />

      {TABS.map((t) => {
        const Icon = t.icon;
        const active = !collapsed && activeTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            title={t.label}
            onClick={() => {
              if (collapsed) {
                onChangeTab(t.id);
                onToggleCollapse();
              } else if (activeTab === t.id) {
                onToggleCollapse();
              } else {
                onChangeTab(t.id);
              }
            }}
            className={`w-12 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] font-medium transition-colors cursor-pointer ${
              active
                ? 'layco-accent-btn'
                : 'text-slate-600 dark:text-slate-400 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="truncate max-w-[46px]">{t.label}</span>
          </button>
        );
      })}
    </div>
  );

  if (collapsed) {
    return railStrip;
  }

  const allTemplates = [...BUILT_IN_TEMPLATES, ...savedTemplates];

  const buildCustomTemplateConfig = (): SmartTemplateConfig => ({
    presetId: 'custom',
    name: newTplName.trim() || `Plantilla ${tplCols}×${tplRows}`,
    columns: Math.max(1, Math.min(12, tplCols)),
    rows: Math.max(1, Math.min(12, tplRows)),
    spacingMm: Math.max(0, tplSpacing),
    fillCrop: tplFillCrop,
    autoRotateToMatchCell: tplAutoRotate,
    distribution: tplDistribution,
    alignment: tplAlignment,
    groupSyncEnabled: activePage.templateConfig?.groupSyncEnabled ?? true,
  });

  const activeTabMeta = TABS.find((t) => t.id === activeTab);

  return (
    <div className="flex shrink-0 select-none">
      {railStrip}

      <aside className="w-72 bg-white dark:bg-slate-900 border-r border-[#EDE9FE] dark:border-slate-800 flex flex-col shrink-0">
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-[#EDE9FE] dark:border-slate-800 flex items-center justify-between gap-2 bg-[#FAF9FE] dark:bg-slate-900">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-[#1E1B4B] dark:text-white truncate">
              {activeTabMeta?.label ?? 'Panel'}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Contraer panel izquierdo"
            className="p-1 rounded-lg text-slate-400 hover:bg-[#EDE9FE] hover:text-[#6D28D9] dark:hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* 1. PAGES */}
          {activeTab === 'pages' && (
            <>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Páginas ({pages.length})
                </span>
                <button
                  type="button"
                  onClick={onAddPage}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg layco-accent-btn text-[11px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {pages.map((p, idx) => {
                  const isActive = p.id === activePage.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectPage(p.id)}
                      onContextMenu={(e) => {
                        if (!onPageContextMenu) return;
                        e.preventDefault();
                        e.stopPropagation();
                        onPageContextMenu(e.clientX, e.clientY, p, idx);
                      }}
                      className={`rounded-xl border p-2 cursor-pointer transition-colors ${
                        isActive
                          ? 'border-[#6D28D9] bg-[#F5F3FF]/65 dark:bg-violet-950/30'
                          : 'border-slate-200 dark:border-slate-700 hover:border-violet-300'
                      }`}
                    >
                      <div className="w-full h-24 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center p-1.5 mb-2 overflow-hidden">
                        {p.thumbnailDataUrl ? (
                          <img
                            src={p.thumbnailDataUrl}
                            alt={p.title}
                            className="max-h-full max-w-full object-contain bg-white shadow-xs"
                          />
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {p.elements.length === 0
                              ? 'Hoja vacía'
                              : `${p.elements.length} elementos`}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTogglePagePrint(p.id);
                          }}
                          className="inline-flex items-center gap-1.5 min-w-0 cursor-pointer"
                        >
                          {p.selectedForPrint ? (
                            <CheckSquare className="w-3.5 h-3.5 text-[#6D28D9] dark:text-violet-400 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {idx + 1}. {p.title}
                          </span>
                        </button>
                      </div>

                      <div
                        className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[10px] font-mono tabular-nums text-slate-500">
                          {p.paperPreset} · {fromMm(p.widthMm, unit)}×
                          {fromMm(p.heightMm, unit)}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMovePage(p.id, 'up')}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === pages.length - 1}
                            onClick={() => onMovePage(p.id, 'down')}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicatePage(p.id)}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <CopyPlus className="w-3 h-3" />
                          </button>
                          {pages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeletePage(p.id)}
                              className="p-1 rounded hover:bg-red-50 text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* 1B. DOCUMENT OUTLINE (ESQUEMA) */}
          {activeTab === 'outline' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Esquema del documento ({headings.length})
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Aplica estilos Título o Encabezado 1–3 para navegar por secciones automáticamente.
              </p>
              {headings.length === 0 ? (
                <div className="text-[11px] text-slate-500 text-center py-6 px-3 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  Aún no hay títulos o encabezados detectados en el documento.
                </div>
              ) : (
                <div className="space-y-1">
                  {headings.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onJumpToHeading(h)}
                      style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                      className={`w-full text-left pr-2 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                        h.pageId === activePage.id
                          ? 'border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate ${
                            h.level === 1
                              ? 'font-semibold text-slate-900 dark:text-white'
                              : h.level === 2
                                ? 'font-medium text-slate-700 dark:text-slate-200'
                                : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {h.text}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          Pág. {h.pageIndex + 1}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. IMAGES & RECENT IMPORTS (matching Reference 1 dropzone card) */}
          {activeTab === 'images' && (
            <>
              <div
                onClick={onImportImages}
                className="rounded-xl border-2 border-dashed border-[#C4B5FD] dark:border-violet-800 bg-[#FAF9FF] dark:bg-violet-950/20 p-4 text-center space-y-1.5 cursor-pointer hover:border-[#6D28D9] transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-[#EDE9FE] dark:bg-violet-900/60 text-[#6D28D9] dark:text-violet-300 flex items-center justify-center mx-auto">
                  <ImagePlus className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-[#1E1B4B] dark:text-white">
                  Arrastra tus imágenes aquí
                </p>
                <p className="text-[10px] text-[#6D28D9] dark:text-violet-300 font-medium">
                  o haz clic para seleccionar · JPG, PNG, WEBP
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onImportImages}
                  className="h-8 px-2.5 rounded-lg layco-accent-btn font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Dispositivo</span>
                </button>
                <button
                  type="button"
                  onClick={onPasteSystemClipboard}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Portapapeles</span>
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!urlInput.trim()) return;
                  setUrlLoading(true);
                  try {
                    await onImportFromUrl(urlInput);
                    setUrlInput('');
                  } finally {
                    setUrlLoading(false);
                  }
                }}
                className="flex gap-1.5"
              >
                <input
                  type="url"
                  placeholder="Pegar URL de imagen..."
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                />
                <button
                  type="submit"
                  disabled={urlLoading}
                  title="Importar desde dirección web"
                  className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                </button>
              </form>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Biblioteca local ({assets.length})
                </p>
                {assets.length === 0 ? (
                  <p className="text-[11px] text-slate-500 text-center py-6 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                    Las imágenes importadas se guardan aquí sin perder calidad original.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {assets.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => onInsertExistingAsset(asset)}
                        title={`Insertar "${asset.name}" (${asset.widthPx}×${asset.heightPx}px)`}
                        className="group rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800 hover:border-[#6D28D9] text-left cursor-pointer"
                      >
                        <div className="h-20 w-full flex items-center justify-center overflow-hidden bg-white dark:bg-slate-950">
                          {assetUrls[asset.id] ? (
                            <img
                              src={assetUrls[asset.id]}
                              alt={asset.name}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] text-slate-400">Cargando</span>
                          )}
                        </div>
                        <p className="px-1.5 py-1 text-[10px] truncate text-slate-700 dark:text-slate-300">
                          {asset.name}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* 3. SMART PRINT TEMPLATES */}
          {activeTab === 'templates' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Plantillas de impresión
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Organiza automáticamente múltiples imágenes en cuadrículas listas para corte.
                </p>
              </div>

              {activePage.templateConfig && (
                <div className="rounded-xl border border-[#DDD6FE] dark:border-violet-800 bg-[#F5F3FF] dark:bg-violet-950/30 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#6D28D9] dark:text-violet-300 text-[11px]">
                      Activa: {activePage.templateConfig.name}
                    </span>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activePage.templateConfig.groupSyncEnabled}
                      onChange={(e) => onToggleGroupSync(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Edición grupal sincronizada (Shift edita 1 sola)</span>
                  </label>
                  <button
                    type="button"
                    onClick={onSyncTemplateGroupSizes}
                    className="w-full h-7 rounded-lg bg-white dark:bg-slate-800 border border-[#DDD6FE] dark:border-violet-700 text-[11px] font-medium text-[#6D28D9] dark:text-violet-300 hover:bg-violet-50 cursor-pointer"
                  >
                    Volver a sincronizar tamaños
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                {allTemplates.map((tpl) => {
                  const isSelected =
                    activePage.templateConfig?.presetId === tpl.config.presetId &&
                    activePage.templateConfig?.name === tpl.config.name;
                  return (
                    <div
                      key={tpl.id}
                      className={`rounded-xl border p-2.5 transition-colors ${
                        isSelected
                          ? 'border-[#6D28D9] bg-[#F5F3FF]/60 dark:bg-violet-950/25'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-white truncate">
                            {tpl.name}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {tpl.description}
                          </p>
                        </div>
                        {!tpl.isBuiltIn && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomTemplate(tpl.id)}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="mt-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onApplyTemplate(tpl.config, false)}
                          className="flex-1 h-7 px-2 rounded-lg layco-accent-btn text-[11px] font-medium cursor-pointer"
                        >
                          Aplicar en página
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyTemplate(tpl.config, true)}
                          className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Repaginar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Custom Template Builder */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Distribución personalizada
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  <label>
                    <span className="text-[10px] text-slate-500">Cols</span>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={tplCols}
                      onChange={(e) => setTplCols(Number(e.target.value) || 1)}
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                    />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500">Filas</span>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={tplRows}
                      onChange={(e) => setTplRows(Number(e.target.value) || 1)}
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                    />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500">Esp. mm</span>
                    <input
                      type="number"
                      min="0"
                      value={tplSpacing}
                      onChange={(e) => setTplSpacing(Number(e.target.value) || 0)}
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={tplDistribution}
                    onChange={(e) =>
                      setTplDistribution(e.target.value as 'horizontal' | 'vertical')
                    }
                    className="h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                  >
                    <option value="horizontal">Orden horizontal</option>
                    <option value="vertical">Orden vertical</option>
                  </select>
                  <select
                    value={tplAlignment}
                    onChange={(e) =>
                      setTplAlignment(e.target.value as 'left' | 'center' | 'right')
                    }
                    className="h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                  >
                    <option value="left">Alinear izq.</option>
                    <option value="center">Centrado</option>
                    <option value="right">Alinear der.</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tplAutoRotate}
                    onChange={(e) => setTplAutoRotate(e.target.checked)}
                  />
                  <span>Rotar según orientación de celda</span>
                </label>

                <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tplFillCrop}
                    onChange={(e) => setTplFillCrop(e.target.checked)}
                  />
                  <span>Rellenar celda (recorte opcional)</span>
                </label>

                <button
                  type="button"
                  onClick={() => onApplyTemplate(buildCustomTemplateConfig(), true)}
                  className="w-full h-8 rounded-lg layco-accent-btn font-semibold cursor-pointer"
                >
                  Aplicar plantilla personalizada
                </button>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Nombre para guardar..."
                    value={newTplName}
                    onChange={(e) => setNewTplName(e.target.value)}
                    className="flex-1 h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const cfg = buildCustomTemplateConfig();
                      await onSaveCustomTemplate(cfg.name, cfg);
                      setNewTplName('');
                    }}
                    title="Guardar plantilla personalizada"
                    className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. ELEMENTS */}
          {activeTab === 'elements' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Herramientas de papelería
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Multiplica un mismo diseño en toda la hoja para credenciales, tarjetas, pegatinas o etiquetas.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  Hoja con copias múltiples del elemento seleccionado
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="text-[10px] text-slate-500">Columnas</span>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={copyCols}
                      onChange={(e) => setCopyCols(Number(e.target.value) || 1)}
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                    />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500">Filas</span>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={copyRows}
                      onChange={(e) => setCopyRows(Number(e.target.value) || 1)}
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  disabled={selectedElementIds.length === 0}
                  onClick={() => onDuplicateSelectedInGrid(copyCols, copyRows)}
                  className="w-full h-8 rounded-lg layco-accent-btn font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Llenar hoja con {copyCols * copyRows} copias
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="font-medium text-slate-700 dark:text-slate-300">
                  Elementos rápidos
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onInsertShape('dashed-line')}
                    className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] text-[11px] cursor-pointer"
                  >
                    Línea de corte
                  </button>
                  <button
                    type="button"
                    onClick={() => onInsertShape('rounded-rect')}
                    className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] text-[11px] cursor-pointer"
                  >
                    Etiqueta / Marco
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 5. SHAPES */}
          {activeTab === 'shapes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Formas y líneas ({SHAPE_CATALOG.length})
                </p>
                <button
                  type="button"
                  onClick={() => onSetDrawingTool('pen')}
                  className="h-7 px-2.5 rounded-lg bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <PenTool className="w-3 h-3" />
                  <span>Pluma Bézier</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SHAPE_CATALOG.map((shape) => (
                  <button
                    key={shape.shapeType}
                    type="button"
                    onClick={() => onInsertShape(shape.shapeType)}
                    className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] hover:bg-[#F5F3FF] dark:hover:bg-slate-800 text-left text-[11px] font-medium cursor-pointer transition-colors"
                  >
                    {shape.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5B. DEDICATED CATEGORIZED ICONS GALLERY (matching Reference 1) */}
          {activeTab === 'icons' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar iconos..."
                  value={iconQuery}
                  onChange={(e) => setIconQuery(e.target.value)}
                  className="w-full h-8 pl-8 pr-2.5 rounded-xl border border-[#EDE9FE] dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-xs focus:outline-none focus:border-[#6D28D9]"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {VECTOR_ICON_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setIconCategory(cat.id)}
                    className={`px-2 py-1 rounded-full text-[10px] font-medium cursor-pointer transition-colors ${
                      iconCategory === cat.id
                        ? 'layco-accent-btn'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#EDE9FE]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {filteredIcons.map((icon) => (
                  <button
                    key={icon.key}
                    type="button"
                    title={icon.label}
                    onClick={() => onInsertIcon('svg', icon.key, icon.label)}
                    className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] hover:bg-[#F5F3FF]/70 dark:hover:bg-slate-800 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
                  >
                    <svg
                      viewBox={icon.viewBox}
                      className="w-4.5 h-4.5 text-[#1E1B4B] dark:text-slate-200"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {icon.paths.map((d, i) => (
                        <path key={i} d={d} />
                      ))}
                    </svg>
                    <span className="text-[9px] text-slate-500 truncate max-w-[52px]">
                      {icon.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Símbolos y emojis
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {DECORATIVE_SYMBOLS_AND_EMOJIS.map((sym) => (
                    <button
                      key={sym.key}
                      type="button"
                      title={sym.label}
                      onClick={() => onInsertIcon(sym.iconKind, sym.key, sym.label)}
                      className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] flex items-center justify-center text-base cursor-pointer"
                    >
                      {sym.key}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5C. DEDICATED COLORS, GRADIENTS & PAINT BUCKET TAB */}
          {activeTab === 'colors' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#EDE9FE] dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-800/40 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#1E1B4B] dark:text-white">
                    Herramientas de color
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSetDrawingTool('eyedropper')}
                      className={`h-7 px-2 rounded-lg text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        drawingTool === 'eyedropper'
                          ? 'layco-accent-btn'
                          : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <Pipette className="w-3 h-3" />
                      <span>Gotero</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetDrawingTool('bucket')}
                      className={`h-7 px-2 rounded-lg text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        drawingTool === 'bucket'
                          ? 'layco-accent-btn'
                          : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <PaintBucket className="w-3 h-3" />
                      <span>Cubeta</span>
                    </button>
                  </div>
                </div>

                <label className="block">
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Tolerancia cubeta en imágenes</span>
                    <span className="font-mono">{bucketTolerance}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={bucketTolerance}
                    onChange={(e) => onChangeBucketTolerance(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </label>
              </div>

              <ColorWheelPicker
                value={activeFill}
                recentColors={settings.recentColors}
                favoriteColors={settings.favoriteColors}
                customPalettes={settings.customPalettes ?? []}
                onChange={onChangeActiveFill}
                onRecordRecentColor={onRecordRecentColor}
                onAddFavoriteColor={onAddFavoriteColor}
                onSaveCustomPalettes={onSaveCustomPalettes}
                onActivateEyedropper={() => onSetDrawingTool('eyedropper')}
              />
            </div>
          )}

          {/* 6. LAYERS / SELECTION PANE */}
          {activeTab === 'layers' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Capas de la página ({activePage.elements.length})
                </span>
              </div>

              {activePage.elements.length === 0 ? (
                <p className="text-[11px] text-slate-500 text-center py-6 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  No hay elementos en esta página.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {[...activePage.elements].reverse().map((el: PageElement) => {
                    const isSelected = selectedElementIds.includes(el.id);
                    const isHidden = el.visible === false;
                    const isLocked = Boolean(
                      el.anchoring?.lockPosition || el.anchoring?.lockSize
                    );

                    return (
                      <div
                        key={el.id}
                        onClick={() => onSelectElements([el.id])}
                        onContextMenu={(e) => {
                          if (!onElementContextMenu) return;
                          e.preventDefault();
                          e.stopPropagation();
                          onElementContextMenu(e.clientX, e.clientY, el);
                        }}
                        className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'border-[#6D28D9] bg-[#F5F3FF]/70 dark:bg-violet-950/30'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          {editingLayerId === el.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={editingLayerName}
                              onChange={(e) => setEditingLayerName(e.target.value)}
                              onBlur={() => {
                                if (editingLayerName.trim()) {
                                  onRenameElement(el.id, editingLayerName.trim());
                                }
                                setEditingLayerId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  if (editingLayerName.trim()) {
                                    onRenameElement(el.id, editingLayerName.trim());
                                  }
                                  setEditingLayerId(null);
                                }
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="w-full h-6 px-1.5 rounded border border-[#6D28D9] bg-white dark:bg-slate-800 text-[11px]"
                            />
                          ) : (
                            <p
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                setEditingLayerId(el.id);
                                setEditingLayerName(el.name);
                              }}
                              title="Doble clic para renombrar · Clic derecho para opciones"
                              className={`text-[11px] font-medium truncate ${
                                isHidden
                                  ? 'text-slate-400 line-through'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {el.name}
                              {el.groupId && (
                                <span className="ml-1.5 px-1 py-0.2 rounded bg-violet-100 dark:bg-violet-950/60 text-[9px] text-[#6D28D9] dark:text-violet-300">
                                  Grupo
                                </span>
                              )}
                            </p>
                          )}
                        </div>

                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onMoveElementLayer(el.id, 'up')}
                            title="Subir capa"
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveElementLayer(el.id, 'down')}
                            title="Bajar capa"
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleElementVisible(el.id)}
                            title={isHidden ? 'Mostrar' : 'Ocultar'}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {isHidden ? (
                              <EyeOff className="w-3 h-3 text-slate-400" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleElementLocked(el.id)}
                            title={isLocked ? 'Desbloquear' : 'Bloquear'}
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {isLocked ? (
                              <Lock className="w-3 h-3 text-amber-600" />
                            ) : (
                              <Unlock className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 7. HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Historial de edición
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canUndo}
                    onClick={onUndo}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    Deshacer ({undoCount})
                  </button>
                  <button
                    type="button"
                    disabled={!canRedo}
                    onClick={onRedo}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    Rehacer ({redoCount})
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Versiones guardadas ({versions.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => onSaveVersionSnapshot()}
                    className="inline-flex items-center gap-1 h-6 px-2 rounded-lg layco-accent-btn text-[10px] font-semibold cursor-pointer"
                  >
                    <Save className="w-3 h-3" />
                    <span>Guardar</span>
                  </button>
                </div>
                {versions.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Guarda puntos de control manuales para restaurar el documento en cualquier momento.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {versions.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-[11px] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {v.label}
                          </p>
                          <p className="text-[10px] font-mono text-slate-500">
                            {new Date(v.createdAt).toLocaleString('es-MX', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            · {v.pages.length} pág.
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRestoreVersionSnapshot(v)}
                            title="Restaurar esta versión"
                            className="h-6 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restaurar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteVersionSnapshot(v.id)}
                            title="Eliminar versión"
                            className="p-1 rounded hover:bg-red-50 text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Trabajos recientes
                  </p>
                  <button
                    type="button"
                    onClick={onOpenQueue}
                    className="text-[11px] layco-accent-text hover:underline cursor-pointer"
                  >
                    Ver cola
                  </button>
                </div>
                {recentJobs.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Aún no hay impresiones registradas.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {recentJobs.slice(0, 5).map((j) => (
                      <div
                        key={j.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-[11px]"
                      >
                        <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {j.projectName}
                        </p>
                        <p className="text-slate-500 font-mono tabular-nums">
                          {j.status} · {j.pages.filter((p) => p.confirmedPrinted).length}/
                          {j.pages.length} pág.
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
