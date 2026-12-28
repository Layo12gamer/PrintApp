import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  AudioLines,
  Award,
  Bot,
  Brush,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  CopyPlus,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileImage,
  FilePlus2,
  FileText,
  FolderArchive,
  GitBranch,
  Globe,
  History,
  ImagePlus,
  Lasso,
  Layers,
  LayoutGrid,
  Link2,
  ListChecks,
  ListTree,
  Lock,
  MapPin,
  MousePointer2,
  PaintBucket,
  PanelLeftClose,
  PenTool,
  Pencil,
  Phone,
  Pipette,
  Plus,
  Printer,
  Puzzle,
  Quote,
  Receipt,
  RotateCcw,
  Save,
  ScanLine,
  Search,
  Sparkles,
  Stamp,
  Tag,
  Trash2,
  Type,
  Unlock,
  User,
  Users,
  Wand2,
} from 'lucide-react';
import { type HelperChatMode } from '../lib/helperTypes';
import { getAssetObjectUrl } from '../lib/imageUtils';
import { BUILT_IN_TEMPLATES } from '../lib/templates';
import {
  buildDrawingPointsSvgPath,
  buildVectorNodesSvgPath,
  DECORATIVE_SYMBOLS_AND_EMOJIS,
  isCuadroShape,
  isMarcoShape,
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
  type ConnectorMode,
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
  type SavedCustomAsset,
  type SavedTemplate,
  type ShapeCategory,
  type ShapeKind,
  type SmartTemplateConfig,
} from '../types/print';
import { ColorWheelPicker } from './ColorWheelPicker';
import { type HelperPanelSection } from './HelperPanel';
import type { StudioDragPayload, StudioDragVisual } from '../lib/studioDrag';

interface LeftStudioPanelProps {
  drawerOpen: boolean;
  railCollapsed?: boolean;
  activeTab: LeftPanelTab;
  onSelectCategory: (tab: LeftPanelTab) => void;
  onOpenDrawer?: () => void;
  onCloseDrawer: () => void;
  onToggleRailCollapse?: () => void;
  onStartStudioDrag?: (
    payload: StudioDragPayload,
    visual: StudioDragVisual,
    e: React.PointerEvent<HTMLElement>
  ) => void;
  activePage: PageDocument;
  pagesCount: number;
  selectedElementIds: string[];
  assets: ImageAsset[];
  customAssets?: SavedCustomAsset[];
  savedTemplates: SavedTemplate[];
  recentJobs: PrintJob[];
  drawingTool: DrawingTool;
  onSetDrawingTool: (tool: DrawingTool) => void;
  connectorMode?: ConnectorMode;
  onChangeConnectorMode?: (mode: ConnectorMode) => void;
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
  onInsertTextPreset?: (presetId: string) => void;
  activeFill: FillStyle;
  onChangeActiveFill: (fill: FillStyle) => void;
  bucketTolerance: number;
  onChangeBucketTolerance: (tol: number) => void;
  settings: AppSettings;
  onRecordRecentColor: (hex: string) => void;
  onAddFavoriteColor: (hex: string) => void;
  onSaveCustomPalettes: (palettes: CustomColorPalette[]) => void;
  activeProjectId?: string;
  onImportImages: () => void;
  onImportGlobalImages?: () => void;
  onOpenScanner?: () => void;
  onImportDocument: () => void;
  onImportFromUrl: (url: string) => Promise<void>;
  onPasteSystemClipboard: () => void;
  onInsertExistingAsset: (asset: ImageAsset) => void;
  onDeleteGlobalImageAsset?: (id: string) => void;
  onToggleImageAssetScope?: (id: string, nextScope: 'document' | 'global') => void;
  onDuplicateImageAsset?: (asset: ImageAsset) => void;
  onInsertCustomAsset?: (asset: SavedCustomAsset) => void;
  onDeleteCustomAsset?: (id: string) => void;
  onToggleCustomAssetScope?: (id: string, nextScope: 'document' | 'global') => void;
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
  onOpenHelperWithMode?: (section: HelperPanelSection, chatMode: HelperChatMode) => void;
}

const RAIL_CATEGORIES: Array<{
  id: LeftPanelTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  hasDrawer: boolean;
}> = [
  { id: 'select', label: 'Seleccionar', icon: MousePointer2, hasDrawer: false },
  { id: 'text', label: 'Texto', icon: Type, hasDrawer: true },
  { id: 'images', label: 'Assets', icon: FileImage, hasDrawer: true },
  { id: 'elements', label: 'Elementos', icon: Sparkles, hasDrawer: true },
  { id: 'draw', label: 'Dibujar', icon: PenTool, hasDrawer: true },
  { id: 'layers', label: 'Capas', icon: Layers, hasDrawer: true },
  { id: 'addons', label: 'Complementos', icon: Puzzle, hasDrawer: true },
  { id: 'ai', label: 'Helper IA', icon: Bot, hasDrawer: true },
];

const LayerVisualPreview: React.FC<{
  element: PageElement;
  assetUrl?: string;
}> = ({ element, assetUrl }) => {
  if (isImageElement(element)) {
    return (
      <div className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
        {assetUrl ? (
          <img
            src={assetUrl}
            alt={element.name}
            className="w-full h-full object-contain"
          />
        ) : (
          <FileImage className="w-4 h-4 text-slate-400" />
        )}
      </div>
    );
  }

  if (isTextElement(element)) {
    const plain = element.html
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const snippet = (plain || 'Texto').slice(0, 26);
    const fillBg =
      element.backgroundColor && element.backgroundColor !== 'transparent'
        ? element.backgroundColor
        : '#ffffff';
    return (
      <div
        className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 px-1 py-0.5 flex items-center justify-center overflow-hidden shrink-0"
        style={{ backgroundColor: fillBg }}
      >
        <span className="text-[7px] leading-[8px] font-semibold line-clamp-3 break-words text-center text-slate-800 dark:text-slate-100">
          {snippet || 'Aa'}
        </span>
      </div>
    );
  }

  if (isShapeElement(element)) {
    const fillColor =
      element.fill.type === 'none'
        ? 'none'
        : element.fill.color || 'rgba(109,40,217,0.22)';
    const strokeColor = element.stroke?.color || '#6D28D9';

    if (element.shapeType === 'custom-path' && element.customNodes?.length) {
      const pathD = buildVectorNodesSvgPath(
        element.customNodes,
        element.closed ?? true,
        32,
        3
      );
      return (
        <div className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 p-1 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 32 32" className="w-full h-full">
            <path
              d={pathD}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );
    }

    const catalogItem = SHAPE_CATALOG.find(
      (s) => s.shapeType === element.shapeType
    );
    return (
      <div className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 p-1 flex items-center justify-center shrink-0">
        <svg
          viewBox="0 0 32 32"
          className="w-full h-full"
          fill={catalogItem?.isLineLike ? 'none' : fillColor}
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {(catalogItem?.previewSvgPaths ?? ['M4 6 H28 V26 H4 Z']).map(
            (d, idx) => (
              <path key={idx} d={d} />
            )
          )}
        </svg>
      </div>
    );
  }

  if (isIconElement(element)) {
    if (element.iconKind === 'svg') {
      const iconDef = VECTOR_ICONS.find((ic) => ic.key === element.iconKey);
      return (
        <div className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 p-1.5 flex items-center justify-center shrink-0">
          <svg
            viewBox={iconDef?.viewBox ?? '0 0 24 24'}
            className="w-full h-full"
            fill="none"
            stroke={element.color || '#6D28D9'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {(iconDef?.paths ?? ['M12 2L15 8.5L22 9.3L17 14L18.2 21L12 17.7L5.8 21L7 14L2 9.3L9 8.5Z']).map(
              (d, idx) => (
                <path key={idx} d={d} />
              )
            )}
          </svg>
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 flex items-center justify-center text-base shrink-0">
        {element.iconKey}
      </div>
    );
  }

  if (isDrawingElement(element)) {
    const pathD = element.vectorNodes?.length
      ? buildVectorNodesSvgPath(element.vectorNodes, element.closed ?? false, 32, 3)
      : buildDrawingPointsSvgPath(element.points, element.closed ?? false, 32, 3);
    const fillCol =
      element.closed && element.fill && element.fill.type !== 'none'
        ? element.fill.color
        : 'none';
    return (
      <div className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 p-1 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <path
            d={pathD}
            fill={fillCol}
            stroke={element.strokeColor || '#6D28D9'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 flex items-center justify-center shrink-0">
      <Sparkles className="w-4 h-4 text-slate-400" />
    </div>
  );
};

export const LeftStudioPanel: React.FC<LeftStudioPanelProps> = ({
  drawerOpen,
  railCollapsed = false,
  activeTab,
  onSelectCategory,
  onOpenDrawer,
  onCloseDrawer,
  onToggleRailCollapse,
  onStartStudioDrag,
  activePage,
  pagesCount,
  selectedElementIds,
  assets,
  customAssets = [],
  savedTemplates,
  recentJobs,
  drawingTool,
  onSetDrawingTool,
  connectorMode = 'selection',
  onChangeConnectorMode,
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
  onInsertTextPreset,
  activeFill,
  onChangeActiveFill,
  bucketTolerance,
  onChangeBucketTolerance,
  settings,
  onRecordRecentColor,
  onAddFavoriteColor,
  onSaveCustomPalettes,
  activeProjectId,
  onImportImages,
  onImportGlobalImages,
  onOpenScanner,
  onImportDocument,
  onImportFromUrl,
  onPasteSystemClipboard,
  onInsertExistingAsset,
  onDeleteGlobalImageAsset,
  onToggleImageAssetScope,
  onDuplicateImageAsset,
  onInsertCustomAsset,
  onDeleteCustomAsset,
  onToggleCustomAssetScope,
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
  onOpenHelperWithMode,
}) => {
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [urlInput, setUrlInput] = useState('');
  const [urlBusy, setUrlBusy] = useState(false);
  const [assetSubTab, setAssetSubTab] = useState<'photos' | 'shapes'>('photos');
  const [assetScopeFilter, setAssetScopeFilter] = useState<'document' | 'global'>('document');
  const [assetMenu, setAssetMenu] = useState<{
    x: number;
    y: number;
    kind: 'image' | 'custom';
    imageAsset?: ImageAsset;
    customAsset?: SavedCustomAsset;
  } | null>(null);
  const [copiedAssetId, setCopiedAssetId] = useState<string | null>(null);

  useEffect(() => {
    if (!assetMenu) return;
    const close = () => setAssetMenu(null);
    window.addEventListener('mousedown', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [assetMenu]);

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

  const uniqueAssets = useMemo(() => {
    const seen = new Set<string>();
    return assets.filter((a) => {
      const key = a.contentHash
        ? `h:${a.contentHash}:${a.scope ?? 'global'}:${a.projectId ?? ''}`
        : `i:${a.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [assets]);

  const docAssets = useMemo(
    () =>
      uniqueAssets.filter((a) =>
        a.scope === 'document' && (!activeProjectId || !a.projectId || a.projectId === activeProjectId)
      ),
    [uniqueAssets, activeProjectId]
  );

  const globalAssets = useMemo(
    () => uniqueAssets.filter((a) => !a.scope || a.scope === 'global'),
    [uniqueAssets]
  );

  const displayedAssets = assetScopeFilter === 'global' ? globalAssets : docAssets;

  const displayedCustomAssets = useMemo(
    () =>
      customAssets.filter((c) =>
        assetScopeFilter === 'global'
          ? !c.scope || c.scope === 'global'
          : c.scope === 'document' && (!activeProjectId || !c.projectId || c.projectId === activeProjectId)
      ),
    [customAssets, assetScopeFilter, activeProjectId]
  );

  useEffect(() => {
    let active = true;
    const loadThumbs = async () => {
      const next: Record<string, string> = {};
      for (const a of uniqueAssets.slice(0, 60)) {
        const url = await getAssetObjectUrl(a.id);
        if (url) next[a.id] = url;
      }
      if (active) setAssetUrls(next);
    };
    void loadThumbs();
    return () => {
      active = false;
    };
  }, [uniqueAssets]);

  const filteredIcons = VECTOR_ICONS.filter((ic) => {
    const matchesCat = iconCategory === 'all' || ic.category === iconCategory;
    const matchesQuery =
      !iconQuery.trim() ||
      ic.label.toLowerCase().includes(iconQuery.toLowerCase()) ||
      ic.key.toLowerCase().includes(iconQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const wobbleHoverClass =
    settings.dragDropWobbleEnabled !== false ? 'layco-wobble-hover' : '';

  const makeDragProps = (
    payload: StudioDragPayload,
    visual: StudioDragVisual
  ) => ({
    draggable: false as const,
    'data-studio-draggable': 'true',
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      onStartStudioDrag?.(payload, visual, e);
    },
  });

  const allTemplates = [...BUILT_IN_TEMPLATES, ...savedTemplates];
  const isDrawerVisible = drawerOpen && !railCollapsed;

  return (
    <div className="flex shrink-0 h-full select-none z-10">
      {/* Slim Vertical Tool Rail (slow smooth hide/show) */}
      <div
        style={{ width: railCollapsed ? 0 : 74 }}
        className="h-full overflow-hidden shrink-0 transition-[width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <nav
          className={`w-[74px] h-full layco-panel border-r border-[var(--layco-border)] py-2 px-1.5 flex flex-col items-center gap-1 overflow-y-auto transition-[opacity,transform] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            railCollapsed
              ? 'opacity-0 -translate-x-4 pointer-events-none'
              : 'opacity-100 translate-x-0'
          }`}
        >
          {!drawerOpen && onOpenDrawer && (
            <button
              type="button"
              onClick={onOpenDrawer}
              title="Abrir panel de herramientas"
              className="w-full py-1.5 px-1 mb-0.5 rounded-xl layco-neutral-btn flex items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5 layco-accent-text" />
              <span>Abrir</span>
            </button>
          )}

          {RAIL_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isRailActive =
              (cat.id === 'select' && drawingTool === 'select' && !drawerOpen) ||
              (cat.hasDrawer && activeTab === cat.id && drawerOpen);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`w-full py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  isRailActive
                    ? 'layco-pill-active font-semibold shadow-xs border'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-[var(--layco-accent-soft)] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] leading-tight text-center truncate max-w-full">
                  {cat.label}
                </span>
              </button>
            );
          })}

          {onToggleRailCollapse && (
            <button
              type="button"
              onClick={onToggleRailCollapse}
              title="Ocultar barra lateral de herramientas"
              className="mt-auto w-full py-1.5 px-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[var(--layco-accent-soft)] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
              <span className="text-[9px] font-medium">Ocultar</span>
            </button>
          )}
        </nav>
      </div>

      {/* Expandable Secondary Tool Drawer (smooth width + slide transition) */}
      <div
        style={{ width: isDrawerVisible ? 268 : 0 }}
        className="h-full overflow-hidden shrink-0 transition-[width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <aside
          className={`w-[268px] layco-panel border-r border-[var(--layco-border)] flex flex-col h-full shrink-0 shadow-xs transition-[opacity,transform] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDrawerVisible
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 -translate-x-5 pointer-events-none'
          }`}
        >
          <div className="h-10 px-3 border-b border-[var(--layco-border)] layco-header-grad flex items-center justify-between shrink-0">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {RAIL_CATEGORIES.find((c) => c.id === activeTab)?.label ?? 'Herramientas'}
            </span>
            <button
              type="button"
              onClick={onCloseDrawer}
              title="Ocultar cajón"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[var(--layco-accent-soft)] cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
            {/* 0. TEXT FORMS & PRESETS */}
            {activeTab === 'text' && (
              <div className="space-y-4">
                <div>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block mb-2">
                    Creación rápida de texto
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      {...makeDragProps(
                        { kind: 'text-box' },
                        { label: 'Cuadro de texto', subtitle: 'Bloque libre editable' }
                      )}
                      onClick={onInsertTextBoxAt}
                      className={`p-2 rounded-xl border border-[#DDD6FE] bg-[#FAF9FE] hover:bg-[#F5F3FF] dark:bg-[#121218] dark:border-[#252531] dark:hover:border-[var(--layco-accent)] flex flex-col items-center gap-1.5 cursor-pointer ${wobbleHoverClass}`}
                    >
                      <div className="w-full h-9 rounded-lg border border-dashed border-[var(--layco-accent)] bg-white dark:bg-[#0B0B0F] flex items-center justify-center text-[11px] font-bold layco-accent-text">
                        Aa
                      </div>
                      <span className="text-[10px] font-medium text-center leading-tight">
                        Cuadro libre
                      </span>
                    </button>
                    <button
                      type="button"
                      {...makeDragProps(
                        { kind: 'tool', tool: 'text' },
                        { label: 'Texto en hoja', subtitle: 'Suelta donde quieras escribir' }
                      )}
                      onClick={() => onSetDrawingTool('text')}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer ${wobbleHoverClass} ${
                        drawingTool === 'text'
                          ? 'layco-pill-active font-semibold'
                          : 'border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF]/60 dark:hover:bg-[#191922]'
                      }`}
                    >
                      <div className="w-full h-9 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] flex items-center justify-center">
                        <Type className="w-4 h-4 layco-accent-text" />
                      </div>
                      <span className="text-[10px] font-medium text-center leading-tight">
                        Clic en hoja
                      </span>
                    </button>
                    <button
                      type="button"
                      {...makeDragProps(
                        { kind: 'doc-mode' },
                        { label: 'Modo documento', subtitle: 'Escritura continua en hoja' }
                      )}
                      onClick={onToggleDocumentBodyMode}
                      className={`p-2 rounded-xl border border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF]/60 dark:hover:bg-[#191922] flex flex-col items-center gap-1.5 cursor-pointer ${wobbleHoverClass}`}
                    >
                      <div className="w-full h-9 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] px-1.5 py-1 flex flex-col justify-center gap-1">
                        <span className="h-0.5 w-full bg-slate-400 rounded" />
                        <span className="h-0.5 w-4/5 bg-slate-300 rounded" />
                        <span className="h-0.5 w-3/5 bg-slate-300 rounded" />
                      </div>
                      <span className="text-[10px] font-medium text-center leading-tight">
                        Modo hoja
                      </span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-[#252531] space-y-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                    Formas con texto (clic o arrastra)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      {...makeDragProps(
                        { kind: 'text-preset', presetId: 'banner-title' },
                        { label: 'Banner título', subtitle: 'Título principal destacado', presetId: 'banner-title' }
                      )}
                      onClick={() => onInsertTextPreset?.('banner-title')}
                      className={`p-2 rounded-xl border border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] text-left space-y-1.5 cursor-pointer transition-colors dark:bg-[#121218] ${wobbleHoverClass}`}
                    >
                      <div
                        className="h-11 rounded-lg text-white px-2 flex flex-col justify-center"
                        style={{ background: 'var(--layco-accent-bg)' }}
                      >
                        <span className="text-[9px] font-bold tracking-wide uppercase">
                          TÍTULO PRINCIPAL
                        </span>
                        <span className="text-[7px] text-white/80 truncate">
                          Subtítulo destacado
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 block">
                        Banner título
                      </span>
                    </button>

                    <button
                      type="button"
                      {...makeDragProps(
                        { kind: 'text-preset', presetId: 'info-card' },
                        { label: 'Tarjeta info', subtitle: 'Bloque informativo estructurado', presetId: 'info-card' }
                      )}
                      onClick={() => onInsertTextPreset?.('info-card')}
                      className={`p-2 rounded-xl border border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] text-left space-y-1.5 cursor-pointer transition-colors dark:bg-[#121218] ${wobbleHoverClass}`}
                    >
                      <div className="h-11 rounded-lg bg-[#FAF9FE] dark:bg-[#0B0B0F] border border-[#DDD6FE] dark:border-[#252531] p-1.5 flex flex-col justify-between">
                        <div className="h-1.5 w-10 rounded-full" style={{ background: 'var(--layco-accent)' }} />
                        <div className="space-y-0.5">
                          <div className="h-1 w-full rounded bg-slate-300 dark:bg-slate-600" />
                          <div className="h-1 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 block">
                        Tarjeta info
                      </span>
                    </button>

                    <button
                      type="button"
                      {...makeDragProps(
                        { kind: 'text-preset', presetId: 'pill-badge' },
                        { label: 'Insignia / Etiqueta', subtitle: 'Bloque compacto destacado', presetId: 'pill-badge' }
                      )}
                      onClick={() => onInsertTextPreset?.('pill-badge')}
                      className={`p-2 rounded-xl border border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] text-left space-y-1.5 cursor-pointer transition-colors dark:bg-[#121218] ${wobbleHoverClass}`}
                    >
                      <div className="h-11 rounded-lg bg-slate-50 dark:bg-[#0B0B0F] flex items-center justify-center">
                        <span className="px-2.5 py-1 rounded-full layco-pill-active border text-[9px] font-bold flex items-center gap-1">
                          <Tag className="w-2.5 h-2.5" />
                          ETIQUETA
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 block">
                        Insignia / Píldora
                      </span>
                    </button>

                    <button
                      type="button"
                      {...makeDragProps(
                        { kind: 'text-preset', presetId: 'callout-quote' },
                        { label: 'Cita destacada', subtitle: 'Nota o cita resaltada', presetId: 'callout-quote' }
                      )}
                      onClick={() => onInsertTextPreset?.('callout-quote')}
                      className={`p-2 rounded-xl border border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] text-left space-y-1.5 cursor-pointer transition-colors dark:bg-[#121218] ${wobbleHoverClass}`}
                    >
                      <div className="h-11 rounded-lg bg-[#FAF9FE] dark:bg-[#0B0B0F] border-l-4 border-[var(--layco-accent)] px-2 flex items-center gap-1.5">
                        <Quote className="w-3.5 h-3.5 layco-accent-text shrink-0" />
                        <span className="text-[8px] italic text-slate-600 dark:text-slate-300 line-clamp-2">
                          “Nota o cita destacada en bloque”
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 block">
                        Cita destacada
                      </span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-[#252531] space-y-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                    Plantillas de secciones de texto
                  </span>
                  <div className="space-y-1.5">
                    {(
                      [
                        {
                          id: 'address',
                          title: 'Dirección y contacto',
                          preview: 'Av. Reforma 250 · Tel. (55) 1234-5678 · correo@empresa.com',
                          Icon: MapPin,
                        },
                        {
                          id: 'name-role',
                          title: 'Nombre y cargo',
                          preview: 'María Fernanda López · Directora Creativa',
                          Icon: User,
                        },
                        {
                          id: 'signature',
                          title: 'Sección de firma',
                          preview: 'Trazo caligráfico + línea separada + cargo',
                          Icon: PenTool,
                        },
                        {
                          id: 'signature-dual',
                          title: 'Doble firma autorizada',
                          preview: 'Elaboró / Autorizó con líneas independientes',
                          Icon: Users,
                        },
                        {
                          id: 'certificate-seal',
                          title: 'Título de certificado',
                          preview: 'Certificado de Excelencia + líneas doradas',
                          Icon: Award,
                        },
                        {
                          id: 'invoice-summary',
                          title: 'Resumen de factura',
                          preview: 'Folio · Concepto · Subtotal, IVA y Total',
                          Icon: Receipt,
                        },
                        {
                          id: 'notice-callout',
                          title: 'Aviso importante',
                          preview: 'Etiqueta destacada · Alerta para revisión',
                          Icon: AlertTriangle,
                        },
                        {
                          id: 'schedule-block',
                          title: 'Agenda / Horario',
                          preview: 'Fecha · Hora · Actividad y ubicación',
                          Icon: Calendar,
                        },
                        {
                          id: 'contact-strip',
                          title: 'Pie de contacto',
                          preview: 'Empresa · Teléfono · Correo / Web',
                          Icon: Phone,
                        },
                        {
                          id: 'official-stamp',
                          title: 'Sello aprobado',
                          preview: 'APROBADO · REG-2026-OK · Rotado -8°',
                          Icon: Stamp,
                        },
                        {
                          id: 'letter-header',
                          title: 'Encabezado de carta',
                          preview: 'Ciudad, 22 de diciembre · Asunto / Destinatario',
                          Icon: FileText,
                        },
                        {
                          id: 'checklist',
                          title: 'Lista de verificación',
                          preview: '☐ Revisar diseño · ☐ Confirmar márgenes · ☐ Imprimir',
                          Icon: ListChecks,
                        },
                        {
                          id: 'footer-folio',
                          title: 'Pie y folio',
                          preview: 'Documento oficial · Folio #001 · Confidencial',
                          Icon: Tag,
                        },
                      ] as const
                    ).map(({ id, title, preview, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        {...makeDragProps(
                          { kind: 'text-preset', presetId: id },
                          { label: title, subtitle: preview, presetId: id }
                        )}
                        onClick={() => onInsertTextPreset?.(id)}
                        className={`w-full p-2 rounded-xl border border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] hover:bg-[#FAF9FE] dark:bg-[#121218] dark:hover:bg-[#191922] text-left flex items-start gap-2 cursor-pointer transition-colors ${wobbleHoverClass}`}
                      >
                        <div className="w-7 h-7 rounded-lg layco-pill-active flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                            {title}
                          </p>
                          <p className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                            {preview}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 1. ASSETS (PERSISTENT PHOTOS + EDITED SHAPES) */}
            {activeTab === 'images' && (
              <>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F5F3FF] dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setAssetSubTab('photos')}
                    className={`h-7 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                      assetSubTab === 'photos'
                        ? 'bg-white dark:bg-slate-900 layco-accent-text dark:text-violet-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Fotos ({uniqueAssets.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssetSubTab('shapes')}
                    className={`h-7 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                      assetSubTab === 'shapes'
                        ? 'bg-white dark:bg-slate-900 text-[#6D28D9] dark:text-violet-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Formas ({customAssets.length})
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#121218]">
                  <button
                    type="button"
                    onClick={() => setAssetScopeFilter('document')}
                    className={`h-7 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-colors ${
                      assetScopeFilter === 'document'
                        ? 'bg-white dark:bg-[#1E1E2B] layco-accent-text shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Del doc. ({docAssets.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssetScopeFilter('global')}
                    className={`h-7 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                      assetScopeFilter === 'global'
                        ? 'bg-white dark:bg-[#1E1E2B] text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Globe className="w-3 h-3" />
                    Globales ({globalAssets.length})
                  </button>
                </div>

                {assetSubTab === 'photos' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={
                          assetScopeFilter === 'global' && onImportGlobalImages
                            ? onImportGlobalImages
                            : onImportImages
                        }
                        className="h-9 px-2 rounded-xl layco-accent-btn font-medium flex items-center justify-center gap-1.5 cursor-pointer text-[11px]"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{assetScopeFilter === 'global' ? 'Subir global' : 'Subir al doc.'}</span>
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
                    {onImportGlobalImages && assetScopeFilter === 'document' && (
                      <button
                        type="button"
                        onClick={onImportGlobalImages}
                        className="w-full h-8 px-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-medium text-[11px] flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-95"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Agregar asset global directo</span>
                      </button>
                    )}
                    {onOpenScanner && (
                      <button
                        type="button"
                        onClick={onOpenScanner}
                        className="w-full h-8.5 px-2.5 rounded-xl layco-neutral-btn font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ScanLine className="w-3.5 h-3.5 layco-accent-text" />
                        <span>Escanear desde impresora</span>
                      </button>
                    )}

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
                      className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#252531]"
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
                          className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] dark:bg-[#121218] text-[11px]"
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
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                          {assetScopeFilter === 'global'
                            ? `Assets globales (${displayedAssets.length})`
                            : `Assets de este documento (${displayedAssets.length})`}
                        </span>
                        <p className="text-[10px] text-slate-400">
                          {assetScopeFilter === 'global'
                            ? 'Disponibles en cualquier proyecto de Print App.'
                            : 'Clic derecho para insertar, copiar, duplicar o hacerlo global.'}
                        </p>
                      </div>
                      {displayedAssets.length === 0 ? (
                        <div className="p-4 text-center rounded-xl border border-dashed border-[#DDD6FE] dark:border-slate-700 text-slate-400 text-[11px]">
                          {assetScopeFilter === 'global'
                            ? 'Aún no hay assets globales. Haz clic derecho en un asset del documento o sube uno aquí.'
                            : 'Sube o pega imágenes; quedarán guardadas solo en este documento hasta que las hagas globales.'}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5">
                          {displayedAssets.slice(0, 60).map((asset) => {
                            const isGlobal = !asset.scope || asset.scope === 'global';
                            return (
                              <div
                                key={asset.id}
                                {...makeDragProps(
                                  { kind: 'asset-image', assetId: asset.id },
                                  {
                                    label: asset.name,
                                    thumbUrl: assetUrls[asset.id],
                                  }
                                )}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setAssetMenu({
                                    x: e.clientX,
                                    y: e.clientY,
                                    kind: 'image',
                                    imageAsset: asset,
                                  });
                                }}
                                title={`${asset.name} · ${isGlobal ? 'Asset global' : 'Solo este documento'} · Clic derecho para opciones`}
                                className={`group relative aspect-square rounded-lg border overflow-hidden bg-slate-50 dark:bg-[#121218] hover:border-[var(--layco-accent)] transition-colors cursor-grab active:cursor-grabbing ${
                                  copiedAssetId === asset.id
                                    ? 'border-emerald-500 ring-1 ring-emerald-400'
                                    : 'border-slate-200 dark:border-[#252531]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => onInsertExistingAsset(asset)}
                                  className="w-full h-full cursor-pointer block"
                                >
                                  {assetUrls[asset.id] ? (
                                    <img
                                      src={assetUrls[asset.id]}
                                      alt={asset.name}
                                      draggable={false}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-[9px] text-slate-400">IMG</span>
                                  )}
                                </button>
                                {isGlobal && (
                                  <span
                                    title="Asset global"
                                    className="absolute bottom-1 left-1 w-4 h-4 rounded-full bg-emerald-600/90 text-white flex items-center justify-center shadow"
                                  >
                                    <Globe className="w-2.5 h-2.5" />
                                  </span>
                                )}
                                {onDeleteGlobalImageAsset && (
                                  <button
                                    type="button"
                                    title="Eliminar asset"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteGlobalImageAsset(asset.id);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 p-1 rounded bg-white/90 dark:bg-slate-900/90 text-slate-500 hover:text-red-500 shadow-xs transition-opacity cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                        Formas y trazos ({displayedCustomAssets.length})
                      </span>
                      <p className="text-[10px] text-slate-400">
                        Clic derecho sobre una forma para insertarla, duplicarla o hacerla global.
                      </p>
                    </div>
                    {displayedCustomAssets.length === 0 ? (
                      <div className="p-4 text-center rounded-xl border border-dashed border-[#DDD6FE] dark:border-slate-700 text-slate-400">
                        Edita una forma, usa Pluma o crea un Conector para verlo aquí.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {displayedCustomAssets.map((cAsset) => {
                          const el = cAsset.element;
                          const isShape = isShapeElement(el);
                          const isGlobal = !cAsset.scope || cAsset.scope === 'global';
                          const fillColor =
                            el.fill && el.fill.type !== 'none'
                              ? el.fill.color || 'rgba(109,40,217,0.22)'
                              : 'none';
                          const strokeColor = isShape
                            ? el.stroke?.color || '#6D28D9'
                            : el.strokeColor || '#6D28D9';
                          const catalogMatch = isShape
                            ? SHAPE_CATALOG.find((s) => s.shapeType === el.shapeType)
                            : undefined;
                          const vectorNodes = isShape ? el.customNodes : el.vectorNodes;
                          const customPath = cAsset.previewSvgPath
                            ? cAsset.previewSvgPath
                            : vectorNodes?.length
                              ? buildVectorNodesSvgPath(
                                  vectorNodes,
                                  el.closed ?? isShape,
                                  32,
                                  3
                                )
                              : !isShape && el.points?.length
                                ? buildDrawingPointsSvgPath(
                                    el.points,
                                    el.closed ?? false,
                                    32,
                                    3
                                  )
                                : '';
                          return (
                            <div
                              key={cAsset.id}
                              {...makeDragProps(
                                { kind: 'custom-asset', customAssetId: cAsset.id },
                                {
                                  label: cAsset.name,
                                  widthMm: el.widthMm,
                                  heightMm: el.heightMm,
                                  previewSvgPath:
                                    customPath ||
                                    catalogMatch?.previewSvgPaths?.[0] ||
                                    'M4 6 H28 V26 H4 Z',
                                  previewViewBox: cAsset.previewViewBox || '0 0 32 32',
                                  fillColor,
                                  strokeColor,
                                }
                              )}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setAssetMenu({
                                  x: e.clientX,
                                  y: e.clientY,
                                  kind: 'custom',
                                  customAsset: cAsset,
                                });
                              }}
                              className="group relative rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] bg-[#FAF9FE] dark:bg-slate-800 p-2 flex flex-col items-center gap-1.5 cursor-grab active:cursor-grabbing"
                            >
                              <button
                                type="button"
                                onClick={() => onInsertCustomAsset?.(cAsset)}
                                className="w-full flex flex-col items-center gap-1 cursor-pointer"
                              >
                                <div className="w-full h-14 flex items-center justify-center">
                                  {customPath ? (
                                    <svg
                                      viewBox={cAsset.previewViewBox || '0 0 32 32'}
                                      className="w-11 h-11"
                                    >
                                      <path
                                        d={customPath}
                                        fill={fillColor}
                                        stroke={strokeColor}
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  ) : (
                                    <svg
                                      viewBox="0 0 32 32"
                                      className="w-10 h-10"
                                      fill={catalogMatch?.isLineLike ? 'none' : fillColor}
                                      stroke={strokeColor}
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    >
                                      {(catalogMatch?.previewSvgPaths ?? ['M4 6 H28 V26 H4 Z']).map(
                                        (d, idx) => (
                                          <path key={idx} d={d} />
                                        )
                                      )}
                                    </svg>
                                  )}
                                </div>
                                <span className="text-[10px] font-medium text-slate-700 dark:text-slate-200 truncate w-full text-center">
                                  {cAsset.name}
                                </span>
                              </button>
                              {isGlobal && (
                                <span
                                  title="Asset global"
                                  className="absolute top-1.5 left-1.5 w-4 h-4 rounded-full bg-emerald-600/90 text-white flex items-center justify-center shadow"
                                >
                                  <Globe className="w-2.5 h-2.5" />
                                </span>
                              )}
                              {onDeleteCustomAsset && (
                                <button
                                  type="button"
                                  title="Eliminar forma guardada"
                                  onClick={() => onDeleteCustomAsset(cAsset.id)}
                                  className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 p-1 rounded bg-white/90 dark:bg-slate-900/90 text-slate-400 hover:text-red-500 shadow-xs transition-opacity cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {assetMenu && (
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    style={{
                      position: 'fixed',
                      left: Math.min(window.innerWidth - 220, Math.max(8, assetMenu.x)),
                      top: Math.min(window.innerHeight - 280, Math.max(8, assetMenu.y)),
                    }}
                    className="z-[180] w-52 rounded-xl border border-slate-200 dark:border-[#2B2B3D] bg-white dark:bg-[#111119] shadow-2xl p-1.5 text-xs space-y-0.5"
                  >
                    {assetMenu.kind === 'image' && assetMenu.imageAsset && (() => {
                      const asset = assetMenu.imageAsset;
                      const isGlobal = !asset.scope || asset.scope === 'global';
                      return (
                        <>
                          <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 truncate border-b border-slate-100 dark:border-[#242434] mb-1">
                            {asset.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onInsertExistingAsset(asset);
                              setAssetMenu(null);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-[#F5F3FF] dark:hover:bg-[#1D1D2C] flex items-center gap-2 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 layco-accent-text" /> Insertar en hoja
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCopiedAssetId(asset.id);
                              onInsertExistingAsset(asset);
                              setAssetMenu(null);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-[#F5F3FF] dark:hover:bg-[#1D1D2C] flex items-center gap-2 cursor-pointer"
                          >
                            <CopyPlus className="w-3.5 h-3.5 text-slate-500" /> Copiar / Pegar
                          </button>
                          {onDuplicateImageAsset && (
                            <button
                              type="button"
                              onClick={() => {
                                onDuplicateImageAsset(asset);
                                setAssetMenu(null);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-[#F5F3FF] dark:hover:bg-[#1D1D2C] flex items-center gap-2 cursor-pointer"
                            >
                              <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" /> Duplicar asset
                            </button>
                          )}
                          {assetUrls[asset.id] && (
                            <a
                              href={assetUrls[asset.id]}
                              download={asset.name}
                              onClick={() => setAssetMenu(null)}
                              className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-[#F5F3FF] dark:hover:bg-[#1D1D2C] flex items-center gap-2 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5 text-slate-500" /> Descargar
                            </a>
                          )}
                          {onToggleImageAssetScope && (
                            <button
                              type="button"
                              onClick={() => {
                                onToggleImageAssetScope(asset.id, isGlobal ? 'document' : 'global');
                                setAssetMenu(null);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2 cursor-pointer"
                            >
                              <Globe className="w-3.5 h-3.5" />
                              {isGlobal ? 'Mover solo a este doc.' : 'Hacer asset global'}
                            </button>
                          )}
                          {onDeleteGlobalImageAsset && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setCopiedAssetId(asset.id);
                                  onDeleteGlobalImageAsset(asset.id);
                                  setAssetMenu(null);
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-amber-50 dark:hover:bg-amber-950/30 text-amber-700 dark:text-amber-300 flex items-center gap-2 cursor-pointer"
                              >
                                <CopyPlus className="w-3.5 h-3.5" /> Cortar
                              </button>
                              <div className="my-1 border-t border-slate-100 dark:border-[#242434]" />
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteGlobalImageAsset(asset.id);
                                  setAssetMenu(null);
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Eliminar
                              </button>
                            </>
                          )}
                        </>
                      );
                    })()}
                    {assetMenu.kind === 'custom' && assetMenu.customAsset && (() => {
                      const cAsset = assetMenu.customAsset;
                      const isGlobal = !cAsset.scope || cAsset.scope === 'global';
                      return (
                        <>
                          <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 truncate border-b border-slate-100 dark:border-[#242434] mb-1">
                            {cAsset.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onInsertCustomAsset?.(cAsset);
                              setAssetMenu(null);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-[#F5F3FF] dark:hover:bg-[#1D1D2C] flex items-center gap-2 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 layco-accent-text" /> Insertar en hoja
                          </button>
                          {onToggleCustomAssetScope && (
                            <button
                              type="button"
                              onClick={() => {
                                onToggleCustomAssetScope(cAsset.id, isGlobal ? 'document' : 'global');
                                setAssetMenu(null);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2 cursor-pointer"
                            >
                              <Globe className="w-3.5 h-3.5" />
                              {isGlobal ? 'Mover solo a este doc.' : 'Hacer asset global'}
                            </button>
                          )}
                          {onDeleteCustomAsset && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteCustomAsset(cAsset.id);
                                setAssetMenu(null);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Eliminar
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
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
                                  {...makeDragProps(
                                    { kind: 'shape', shapeType: shape.shapeType },
                                    { label: shape.label, shapeType: shape.shapeType }
                                  )}
                                  title={`${shape.label} — Clic, doble clic o arrastra a la hoja`}
                                  onClick={() =>
                                    onArmDrawShape
                                      ? onArmDrawShape(shape.shapeType)
                                      : onInsertShape(shape.shapeType)
                                  }
                                  onDoubleClick={() =>
                                    onInsertShape(shape.shapeType)
                                  }
                                  className={`p-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${wobbleHoverClass} ${
                                    isArmed
                                      ? 'layco-pill-active ring-1 ring-[var(--layco-accent-ring)]'
                                      : 'border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] hover:bg-[#F5F3FF]/60 dark:bg-[#121218] dark:hover:bg-[#191922] text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  <svg
                                    viewBox="0 0 32 32"
                                    className="w-7 h-7"
                                    fill={
                                      shape.isLineLike || isMarcoShape(shape.shapeType)
                                        ? 'none'
                                        : isCuadroShape(shape.shapeType)
                                          ? 'url(#cuadroSkyPreviewGrad)'
                                          : 'var(--layco-accent-soft)'
                                    }
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeDasharray={
                                      shape.previewDashed ? '3 2.5' : undefined
                                    }
                                  >
                                    {isCuadroShape(shape.shapeType) && (
                                      <defs>
                                        <linearGradient id="cuadroSkyPreviewGrad" x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="0%" stopColor="#BAE6FD" />
                                          <stop offset="65%" stopColor="#E0F2FE" />
                                          <stop offset="100%" stopColor="#6EE7B7" />
                                        </linearGradient>
                                      </defs>
                                    )}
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
                        className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                      />
                    </div>
                    <select
                      value={iconCategory}
                      onChange={(e) =>
                        setIconCategory(e.target.value as VectorIconCategory | 'all')
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                    >
                      <option value="all">Todas las categorías</option>
                      {VECTOR_ICON_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-4 gap-1.5">
                      {filteredIcons.map((ic) => (
                        <button
                          key={ic.key}
                          type="button"
                          {...makeDragProps(
                            { kind: 'icon', iconKind: 'svg', iconKey: ic.key, label: ic.label },
                            { label: ic.label, iconKind: 'svg', iconKey: ic.key }
                          )}
                          title={ic.label}
                          onClick={() => onInsertIcon('svg', ic.key, ic.label)}
                          className={`h-10 rounded-lg border border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] hover:bg-[#F5F3FF]/60 dark:bg-[#121218] dark:hover:bg-[#191922] flex items-center justify-center cursor-pointer ${wobbleHoverClass}`}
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
                    <div className="pt-2 border-t border-slate-100 dark:border-[#252531]">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                        Símbolos y emojis ({DECORATIVE_SYMBOLS_AND_EMOJIS.length})
                      </span>
                      <div className="grid grid-cols-6 gap-1">
                        {DECORATIVE_SYMBOLS_AND_EMOJIS.map((sym) => (
                          <button
                            key={sym.key}
                            type="button"
                            {...makeDragProps(
                              { kind: 'icon', iconKind: 'emoji', iconKey: sym.key, label: sym.label },
                              { label: sym.label, iconKind: 'emoji', iconKey: sym.key }
                            )}
                            title={sym.label}
                            onClick={() =>
                              onInsertIcon('emoji', sym.key, sym.label)
                            }
                            className={`h-8 rounded-lg hover:bg-[#F5F3FF] dark:hover:bg-[#191922] text-base flex items-center justify-center cursor-pointer ${wobbleHoverClass}`}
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
                <div className="sticky -top-3 z-30 -mx-3 px-3 pt-2 pb-2.5 bg-white/95 dark:bg-[#0B0B0F]/95 backdrop-blur-md border-b border-slate-100 dark:border-[#252531] shadow-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Herramientas de dibujo y trazo
                    </span>
                    {drawingTool !== 'select' && (
                      <button
                        type="button"
                        onClick={() => onSetDrawingTool('select')}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium border border-slate-200 dark:border-[#252531] text-slate-600 dark:text-zinc-300 hover:border-[var(--layco-accent)] cursor-pointer"
                      >
                        Modo seleccionar
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['bucket', 'Cubeta', PaintBucket],
                        ['pen', 'Pluma', PenTool],
                        ['connector', 'Conectores', GitBranch],
                        ['selection-brush', 'Lazo', Lasso],
                        ['pencil', 'Lápiz', Pencil],
                        ['brush', 'Pincel', Brush],
                        ['eyedropper', 'Gotero', Pipette],
                        ['eraser', 'Borrador', Eraser],
                        ['select', 'Seleccionar', MousePointer2],
                      ] as const
                    ).map(([id, label, Icon]) => {
                      const isActiveTool = drawingTool === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          {...makeDragProps(
                            { kind: 'tool', tool: id },
                            { label, subtitle: 'Herramienta de dibujo' }
                          )}
                          onClick={() => onSetDrawingTool(id)}
                          title={
                            isActiveTool && id !== 'select'
                              ? `${label} activa · Haz clic otra vez para volver a Seleccionar`
                              : label
                          }
                          className={`h-12 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${wobbleHoverClass} ${
                            isActiveTool
                              ? 'layco-pill-active font-semibold ring-1 ring-[var(--layco-accent)]'
                              : 'border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF]/50 dark:bg-[#121218] dark:hover:bg-[#191922]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-[10px]">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                  {drawingTool === 'bucket' && (
                    <p className="text-[10px] text-slate-600 dark:text-zinc-300 leading-snug bg-[#F5F3FF] dark:bg-[#14141C] border border-[#DDD6FE] dark:border-[#252531] rounded-lg px-2 py-1.5">
                      Cubeta activa: haz clic directo sobre una forma, línea, cuadro o sobre la hoja para pintar. Vuelve a pulsar <strong>Cubeta</strong> para regresar a Seleccionar.
                    </p>
                  )}
                </div>

                {drawingTool === 'connector' && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 block">
                      Modo de conector (líneas rectas)
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['selection', 'Selección'],
                          ['fill', 'Relleno'],
                          ['empty', 'Vacío'],
                        ] as const
                      ).map(([modeId, modeLabel]) => (
                        <button
                          key={modeId}
                          type="button"
                          onClick={() => onChangeConnectorMode?.(modeId)}
                          className={`h-8 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                            connectorMode === modeId
                              ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9]'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                          }`}
                        >
                          {modeLabel}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      {connectorMode === 'selection'
                        ? 'Traza un polígono recto para seleccionar objetos (excepto texto), moverlos juntos o recortar una imagen.'
                        : connectorMode === 'fill'
                          ? 'Crea una forma poligonal cerrada rellena con el color activo.'
                          : 'Traza una figura de contorno limpio sin relleno editable por vértices.'}
                    </p>
                  </div>
                )}

                {drawingTool === 'selection-brush' && (
                  <div className="p-2.5 rounded-xl bg-[#FAF9FE] dark:bg-slate-800 border border-[#DDD6FE] dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Dibuja libremente un lazo sobre la hoja para seleccionar formas, iconos o imágenes (no aplica para texto), moverlas o recortar PNGs.
                  </div>
                )}

                {(drawingTool === 'pen' ||
                  drawingTool === 'pencil' ||
                  drawingTool === 'brush' ||
                  (drawingTool === 'connector' && connectorMode !== 'selection')) && (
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
                        className="w-full accent-[var(--layco-accent)] cursor-pointer"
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

            {/* 4. LAYERS, OUTLINE, PAGES & VERSION HISTORY */}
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
                            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                              isSel
                                ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-violet-950/40'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-[#FAF9FE] dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <LayerVisualPreview
                              element={el}
                              assetUrl={
                                isImageElement(el) ? assetUrls[el.assetId] : undefined
                              }
                            />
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
                                      ? el.shapeType === 'custom-path'
                                        ? 'Trazo vectorial'
                                        : 'Forma'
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

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                    Páginas ({pagesCount})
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

            {/* 6. HELPER IA TOOLS (LEFT STUDIO) */}
            {activeTab === 'ai' && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] dark:from-violet-950/60 dark:to-slate-800 border border-[#DDD6FE] dark:border-violet-800">
                  <span className="text-[11px] font-bold text-[#5B21B6] dark:text-violet-200 flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5" />
                    <span>Suite Helper IA</span>
                  </span>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    Al abrir cualquiera de estas herramientas, Helper reemplaza el panel de Propiedades a la derecha y adapta el modo del chat.
                  </p>
                </div>

                {(
                  [
                    {
                      section: 'chat',
                      mode: 'general',
                      title: 'Chat Documento y App',
                      desc: 'Pregunta sobre tu documento, funciones de Print App y novedades del Changelog.',
                      Icon: Bot,
                    },
                    {
                      section: 'chat',
                      mode: 'edit',
                      title: 'Edición IA paso a paso',
                      desc: 'Reescribe o mejora textos y estilos con pulso visual configurable.',
                      Icon: Wand2,
                    },
                    {
                      section: 'fonts',
                      mode: 'fonts',
                      title: 'Analizar fuentes',
                      desc: 'Audita todas las tipografías del proyecto (sin analizar imágenes).',
                      Icon: Type,
                    },
                    {
                      section: 'audio',
                      mode: 'audio',
                      title: 'Transcribir audio',
                      desc: 'Convierte MP3, WAV, OGG, M4A o WEBM directamente en texto en la hoja.',
                      Icon: AudioLines,
                    },
                    {
                      section: 'vision',
                      mode: 'vision',
                      title: 'Imagen a capas editables',
                      desc: 'Reconstruye una imagen en bloques de texto, formas y colores editables.',
                      Icon: Layers,
                    },
                  ] as const
                ).map(({ section, mode, title, desc, Icon }) => (
                  <button
                    key={`${section}-${mode}`}
                    type="button"
                    onClick={() => onOpenHelperWithMode?.(section, mode)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] hover:bg-[#FAF9FE] dark:hover:bg-slate-800 text-left flex items-start gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                        {title}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                        {desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
