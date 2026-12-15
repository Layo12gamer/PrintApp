import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileEdit,
  FolderOpen,
  FolderKanban,
  HelpCircle,
  LayoutGrid,
  Link2,
  ListChecks,
  Loader2,
  Printer,
  Redo2,
  Settings,
  Undo2,
  X,
} from 'lucide-react';
import { applyCursorConfigToDocument } from './lib/cursors';
import {
  materializeSelectedImportPages,
  parseDocumentForImport,
  type ParsedImportDocument,
} from './lib/documentImporter';
import {
  ImportPageSelectorModal,
  type ImportInsertionMode,
} from './components/ImportPageSelectorModal';
import {
  ContextMenu,
  type ContextMenuAction,
  type ContextMenuState,
} from './components/ContextMenu';
import { CropModal } from './components/CropModal';
import { EditorCanvas } from './components/EditorCanvas';
import type { AlignAction } from './components/EditorToolbar';
import { FindReplaceModal } from './components/FindReplaceModal';
import { ChangelogModal } from './components/ChangelogModal';
import { HelpModal } from './components/HelpModal';
import {
  HelperPanel,
  type HelperPanelSection,
} from './components/HelperPanel';
import { PrintAppBrandLogo } from './components/icons/PrintAppIcons';
import { LeftStudioPanel } from './components/LeftStudioPanel';
import { PrintCenterView } from './components/PrintCenterView';
import { PrintQueueView } from './components/PrintQueueView';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { PropertiesPanel } from './components/PropertiesPanel';
import { RibbonToolbar } from './components/RibbonToolbar';
import {
  countVisibleHtmlChars,
  sliceHtmlByVisibleChars,
} from './lib/htmlTypewriter';
import { CHANGELOG_KNOWLEDGE_SUMMARY } from './lib/changelogWikiData';
import type {
  HelperChatMessage,
  HelperChatMode,
  HelperPendingEdit,
  HelperSelectionContext,
  HelperStylePatch,
  HelperVisionLayerDto,
} from './lib/helperTypes';
import {
  DEFAULT_ACTIVE_FORMAT,
  type ActiveTextFormatState,
  type CapturedInlineFormat,
  type RichTextCommandApi,
} from './components/RichTextSurface';
import { SettingsView } from './components/SettingsView';
import {
  DEFAULT_SETTINGS,
  deleteCustomAsset,
  deleteCustomTemplate,
  deleteImageAsset,
  deletePrintJob,
  deleteProject,
  deleteProjectVersion,
  exportProjectBackup,
  importProjectBackup,
  listCustomAssets,
  listImageAssets,
  listPrintJobs,
  listProjectVersions,
  listProjects,
  listSavedTemplates,
  loadSettings,
  saveCustomAsset,
  saveCustomTemplate,
  savePrintJob,
  saveProject,
  saveProjectVersion,
  saveSettings,
} from './lib/db';
import {
  createInitialElementForPage,
  extractPolygonRegionFromImageAsset,
  fitElementToBoxContain,
  fitElementToBoxCoverCrop,
  floodFillImageAsset,
  getAssetObjectUrl,
  importImageBlob,
  importImageFiles,
  importImageFromUrl,
  readImagesFromSystemClipboard,
  restoreOriginalAspectAndRemoveCrop,
} from './lib/imageUtils';
import { createDefaultPage, getPaperDimensionsForPreset } from './lib/paperFormats';
import {
  downloadBlob,
  exportPageElementToPngBlob,
  generateProjectPdf,
} from './lib/pdfEngine';
import { buildProjectPagesFromStarterTemplate } from './lib/projectTemplates';
import {
  applySmartTemplateToPage,
  BUILT_IN_TEMPLATES,
  distributeAssetsWithTemplate,
  duplicateElementInGridCopies,
} from './lib/templates';
import {
  countTextStats,
  createDefaultDocumentHtml,
  createDefaultTextBoxHtml,
  extractDocumentHeadings,
} from './lib/textStyles';
import {
  buildDrawingPointsSvgPath,
  buildVectorNodesSvgPath,
  isLineLikeShape,
  SHAPE_CATALOG,
} from './lib/vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type AppSettings,
  type AppView,
  type ConnectorMode,
  type CustomColorPalette,
  type DocumentHeadingItem,
  type DrawingTool,
  type FillStyle,
  type ImageAsset,
  type ImageCropRect,
  type ImageWrapMode,
  type LeftPanelTab,
  type PageDocument,
  type PageDrawingElement,
  type PageElement,
  type PageIconElement,
  type PageImageElement,
  type PageShapeElement,
  type PageTextElement,
  type PaperOrientation,
  type PaperPresetId,
  type PrintJob,
  type PrintProject,
  type ProjectVersionSnapshot,
  type RibbonCategory,
  type SavedCustomAsset,
  type SavedTemplate,
  type ShapeKind,
  type SmartTemplateConfig,
  type SmartTemplatePresetId,
  type TextStyleDefinition,
  type UnitType,
  type VectorPathNode,
} from './types/print';

export default function App() {
  const [view, setView] = useState<AppView>('projects');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [projects, setProjects] = useState<PrintProject[]>([]);
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [assets, setAssets] = useState<ImageAsset[]>([]);
  const [customAssets, setCustomAssets] = useState<SavedCustomAsset[]>([]);
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([]);
  const [currentProject, setCurrentProject] = useState<PrintProject | null>(
    null
  );
  const [isLoaded, setIsLoaded] = useState(false);

  // Studio UI layout state
  const [ribbonTab, setRibbonTab] = useState<RibbonCategory>('inicio');
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('images');
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [viewLayout, setViewLayout] = useState<
    'single' | 'double' | 'continuous'
  >('continuous');

  // Editor transient state
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [clipboardElements, setClipboardElements] = useState<PageElement[]>([]);
  const [clipboardText, setClipboardText] = useState<{
    text: string;
    html: string;
  } | null>(null);
  const [zoom, setZoom] = useState<number>(0.65);
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('select');
  const [connectorMode, setConnectorMode] = useState<ConnectorMode>('selection');
  const [activeSelectionPolygonMm, setActiveSelectionPolygonMm] = useState<
    Array<{ xMm: number; yMm: number }> | null
  >(null);
  const [drawingColor, setDrawingColor] = useState<string>('#6D28D9');
  const [drawingWidthMm, setDrawingWidthMm] = useState<number>(1.2);
  const [drawingOpacity, setDrawingOpacity] = useState<number>(1);
  const [drawingStrokeStyle, setDrawingStrokeStyle] = useState<
    'solid' | 'dashed' | 'dotted'
  >('solid');
  const [eraserSizeMm, setEraserSizeMm] = useState<number>(6);
  const [pendingShapeToDraw, setPendingShapeToDraw] = useState<ShapeKind | null>(
    null
  );
  const [activeFill, setActiveFill] = useState<FillStyle>({
    type: 'solid',
    color: '#6D28D9',
    secondaryColor: '#C4B5FD',
    angle: 90,
    opacity: 1,
  });
  const [editingVectorElementId, setEditingVectorElementId] = useState<
    string | null
  >(null);
  const [historyPast, setHistoryPast] = useState<PrintProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<PrintProject[]>([]);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Print Center, Unified Importer & Floating Modals
  const [printCenterPageIds, setPrintCenterPageIds] = useState<
    string[] | undefined
  >(undefined);
  const [resumeJobContext, setResumeJobContext] = useState<PrintJob | null>(
    null
  );
  const [cropTargetId, setCropTargetId] = useState<string | null>(null);
  const [replaceImageTargetId, setReplaceImageTargetId] = useState<
    string | null
  >(null);
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [urlModalInput, setUrlModalInput] = useState('');
  const [urlModalLoading, setUrlModalLoading] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('https://');
  const [linkLabelInput, setLinkLabelInput] = useState('');
  const [importSelectorOpen, setImportSelectorOpen] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [importLoadingFileName, setImportLoadingFileName] = useState<
    string | undefined
  >(undefined);
  const [parsedImportDoc, setParsedImportDoc] =
    useState<ParsedImportDocument | null>(null);
  const [dashboardImportingName, setDashboardImportingName] = useState<
    string | null
  >(null);
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  // Word Processor & Document Editing State
  const [textEditingTarget, setTextEditingTarget] = useState<
    'none' | 'document' | string
  >('none');
  const [activeTextFormat, setActiveTextFormat] =
    useState<ActiveTextFormatState>(DEFAULT_ACTIVE_FORMAT);
  const [formatPainterArmed, setFormatPainterArmed] =
    useState<CapturedInlineFormat | null>(null);
  const [projectVersions, setProjectVersions] = useState<
    ProjectVersionSnapshot[]
  >([]);

  // Helper AI Studio State
  const [helperOpen, setHelperOpen] = useState(false);
  const [helperSection, setHelperSection] = useState<HelperPanelSection>('chat');
  const [helperChatMode, setHelperChatMode] = useState<HelperChatMode>('edit');
  const [helperMessages, setHelperMessages] = useState<HelperChatMessage[]>([]);
  const [helperBusy, setHelperBusy] = useState(false);
  const [helperPendingEdit, setHelperPendingEdit] =
    useState<HelperPendingEdit | null>(null);
  const [liveSelectionSnapshot, setLiveSelectionSnapshot] = useState<{
    text: string;
    html: string;
  }>({ text: '', html: '' });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const documentInputRef = useRef<HTMLInputElement | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);
  const richTextApiRef = useRef<RichTextCommandApi | null>(null);
  const zoomCommandRef = useRef<
    ((mode: 'fit' | 'full' | 'width' | 'center') => void) | null
  >(null);
  const previousToolRef = useRef<{
    drawingTool: DrawingTool;
    pendingShapeToDraw: ShapeKind | null;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const loadAllLocalData = useCallback(async () => {
    const [
      loadedSettings,
      loadedProjects,
      loadedJobs,
      loadedAssets,
      loadedCustomAssets,
      loadedTemplates,
    ] = await Promise.all([
      loadSettings(),
      listProjects(),
      listPrintJobs(),
      listImageAssets(),
      listCustomAssets(),
      listSavedTemplates(),
    ]);
    setSettings(loadedSettings);
    setProjects(loadedProjects);
    setJobs(loadedJobs);
    setAssets(loadedAssets);
    setCustomAssets(loadedCustomAssets);
    setSavedTemplates(loadedTemplates);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    loadAllLocalData();
  }, [loadAllLocalData]);

  // Apply Dark Mode & Custom Accent Theme CSS Variables
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.themeMode === 'dark');
    root.style.setProperty('--layco-accent', settings.accentColor || '#6D28D9');
    root.style.setProperty(
      '--layco-accent-2',
      settings.accentGradientTo || '#7C3AED'
    );
    const bg =
      settings.accentType === 'gradient'
        ? `linear-gradient(135deg, ${settings.accentColor || '#6D28D9'}, ${settings.accentGradientTo || '#7C3AED'})`
        : settings.accentColor || '#6D28D9';
    root.style.setProperty('--layco-accent-bg', bg);
  }, [
    settings.themeMode,
    settings.accentType,
    settings.accentColor,
    settings.accentGradientTo,
  ]);

  // Synchronize customized SVG cursors across document & tools
  useEffect(() => {
    applyCursorConfigToDocument(settings.cursorConfig);
  }, [settings.cursorConfig]);

  const updateAndPersistSettings = useCallback(
    async (next: AppSettings) => {
      setSettings(next);
      await saveSettings(next);
    },
    []
  );

  // Auto-save active project to IndexedDB whenever currentProject changes
  useEffect(() => {
    if (!currentProject) return;

    setSaveState('saving');
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(async () => {
      try {
        const stamped: PrintProject = {
          ...currentProject,
          lastAutoSavedAt: Date.now(),
        };
        await saveProject(stamped);
        setProjects((prev) => {
          const exists = prev.some((p) => p.id === stamped.id);
          const next = exists
            ? prev.map((p) => (p.id === stamped.id ? stamped : p))
            : [stamped, ...prev];
          return [...next].sort((a, b) => b.updatedAt - a.updatedAt);
        });
        setSaveState('saved');
      } catch {
        setErrorBanner(
          'No se pudo guardar automáticamente en IndexedDB. Verifica el espacio disponible en el navegador.'
        );
      }
    }, 350);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [currentProject]);

  const activePage = useMemo(() => {
    if (!currentProject) return null;
    return (
      currentProject.pages.find((p) => p.id === currentProject.activePageId) ??
      currentProject.pages[0] ??
      null
    );
  }, [currentProject]);

  const activePageIndex = useMemo(() => {
    if (!currentProject || !activePage) return 0;
    const idx = currentProject.pages.findIndex((p) => p.id === activePage.id);
    return idx >= 0 ? idx : 0;
  }, [currentProject, activePage]);

  const selectedElements = useMemo(() => {
    if (!activePage) return [];
    const idSet = new Set(selectedElementIds);
    return activePage.elements.filter((el) => idSet.has(el.id));
  }, [activePage, selectedElementIds]);

  const selectedImageElements = useMemo(
    () => selectedElements.filter(isImageElement),
    [selectedElements]
  );

  const pendingJobs = useMemo(
    () => jobs.filter((j) => j.status !== 'Completado'),
    [jobs]
  );

  const cropTargetElement = useMemo(() => {
    if (!activePage || !cropTargetId) return null;
    const found = activePage.elements.find((e) => e.id === cropTargetId);
    return found && isImageElement(found) ? found : null;
  }, [activePage, cropTargetId]);

  const textCounts = useMemo(
    () => countTextStats(currentProject, activePage),
    [currentProject, activePage]
  );

  const documentHeadings = useMemo(
    () => extractDocumentHeadings(currentProject),
    [currentProject]
  );

  // Load saved version snapshots for the active project
  useEffect(() => {
    if (!currentProject?.id) {
      setProjectVersions([]);
      return;
    }
    let active = true;
    listProjectVersions(currentProject.id).then((v) => {
      if (active) setProjectVersions(v);
    });
    return () => {
      active = false;
    };
  }, [currentProject?.id]);

  // Project mutation helper with Undo stack
  const commitProjectChange = useCallback(
    (updater: (prev: PrintProject) => PrintProject, recordUndo = true) => {
      setCurrentProject((prev) => {
        if (!prev) return prev;
        if (recordUndo) {
          setHistoryPast((past) => [...past.slice(-34), prev]);
          setHistoryFuture([]);
        }
        const next = updater(prev);
        return {
          ...next,
          updatedAt: Date.now(),
        };
      });
    },
    []
  );

  const handleSaveNow = useCallback(async () => {
    if (!currentProject) return;
    try {
      setSaveState('saving');
      const stamped: PrintProject = {
        ...currentProject,
        lastAutoSavedAt: Date.now(),
      };
      await saveProject(stamped);
      setCurrentProject(stamped);
      setProjects((prev) =>
        prev.map((p) => (p.id === stamped.id ? stamped : p))
      );
      setSaveState('saved');
      showToast('Proyecto guardado localmente.');
    } catch {
      setErrorBanner('No se pudo guardar el proyecto en IndexedDB.');
    }
  }, [currentProject, showToast]);

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0 || !currentProject) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [currentProject, ...f.slice(0, 34)]);
    setCurrentProject(previous);
    setSelectedElementIds([]);
    if (textEditingTarget !== 'none' && textEditingTarget !== 'document') {
      const stillExists = previous.pages.some((pg) =>
        pg.elements.some((el) => el.id === textEditingTarget)
      );
      if (!stillExists) setTextEditingTarget('none');
    }
  }, [historyPast, currentProject, textEditingTarget]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0 || !currentProject) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-34), currentProject]);
    setCurrentProject(next);
    setSelectedElementIds([]);
    if (textEditingTarget !== 'none' && textEditingTarget !== 'document') {
      const stillExists = next.pages.some((pg) =>
        pg.elements.some((el) => el.id === textEditingTarget)
      );
      if (!stillExists) setTextEditingTarget('none');
    }
  }, [historyFuture, currentProject, textEditingTarget]);

  // Project Management Handlers
  const handleCreateProject = async (options: {
    name: string;
    clientName?: string;
    preset: PaperPresetId;
    orientation: PaperOrientation;
    templateId?: string;
    customWidthMm?: number;
    customHeightMm?: number;
  }) => {
    const pages = options.templateId
      ? buildProjectPagesFromStarterTemplate(options.templateId, {
          preset: options.preset,
          orientation: options.orientation,
          marginMm: settings.defaultMarginMm,
          spacingMm: settings.defaultSpacingMm,
          customWidthMm: options.customWidthMm,
          customHeightMm: options.customHeightMm,
        })
      : [
          createDefaultPage(1, {
            preset: options.preset,
            orientation: options.orientation,
            marginMm: settings.defaultMarginMm,
            spacingMm: settings.defaultSpacingMm,
            customWidthMm: options.customWidthMm,
            customHeightMm: options.customHeightMm,
          }),
        ];
    const now = Date.now();
    const project: PrintProject = {
      id: crypto.randomUUID(),
      name: options.name,
      clientName: options.clientName,
      unit: settings.defaultUnit,
      pages,
      activePageId: pages[0].id,
      createdAt: now,
      updatedAt: now,
      lastAutoSavedAt: now,
    };

    await saveProject(project);
    setProjects((prev) => [project, ...prev]);
    setCurrentProject(project);
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementIds([]);
    setEditingVectorElementId(null);
    setView('editor');
  };

  const handleOpenProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) {
      setErrorBanner('No se encontró el proyecto seleccionado.');
      return;
    }
    setCurrentProject(found);
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementIds([]);
    setDrawingTool('select');
    setView('editor');
  };

  const handleDuplicateProject = async (projectId: string) => {
    const orig = projects.find((p) => p.id === projectId);
    if (!orig) return;
    const now = Date.now();
    const clonedPages = orig.pages.map((p) => ({
      ...p,
      id: crypto.randomUUID(),
      elements: p.elements.map((el) => ({ ...el, id: crypto.randomUUID() })),
    }));
    const copy: PrintProject = {
      ...orig,
      id: crypto.randomUUID(),
      name: `${orig.name} (Copia)`,
      pages: clonedPages,
      activePageId: clonedPages[0]?.id ?? '',
      createdAt: now,
      updatedAt: now,
    };
    await saveProject(copy);
    setProjects((prev) => [copy, ...prev]);
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteProject(projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (currentProject?.id === projectId) {
      setCurrentProject(null);
      setView('projects');
    }
  };

  const handleExportProjectBackup = async (projectId: string) => {
    try {
      const json = await exportProjectBackup(projectId);
      const proj = projects.find((p) => p.id === projectId);
      const safeName = (proj?.name ?? 'Proyecto')
        .replace(/[^\w\d\-áéíóúÁÉÍÓÚñÑ\s]/g, '')
        .replace(/\s+/g, '_');
      downloadBlob(
        new Blob([json], { type: 'application/json' }),
        `${safeName}.laycoprint.json`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'No se pudo exportar el respaldo del proyecto.'
      );
    }
  };

  const handleImportBackupFile = async (file: File) => {
    try {
      const text = await file.text();
      const restored = await importProjectBackup(text);
      const latestAssets = await listImageAssets();
      setAssets(latestAssets);
      setProjects((prev) => [restored, ...prev]);
      setCurrentProject(restored);
      setView('editor');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'No se pudo importar el archivo de respaldo.'
      );
    }
  };

  // Place imported ImageAssets onto current page OR auto-paginate across Smart Template!
  const insertAssetsIntoProject = useCallback(
    (imported: ImageAsset[]) => {
      if (!activePage || imported.length === 0) return;

      if (activePage.templateConfig) {
        const tplConfig = activePage.templateConfig;
        commitProjectChange((prev) => {
          const { pages } = distributeAssetsWithTemplate(
            prev.pages,
            activePage.id,
            imported,
            tplConfig
          );
          return {
            ...prev,
            pages,
          };
        });
        showToast(
          imported.length > 1
            ? `${imported.length} imágenes colocadas con plantilla "${tplConfig.name}".`
            : `Imagen colocada en plantilla "${tplConfig.name}".`
        );
        return;
      }

      const newElements = imported.map((asset, idx) =>
        createInitialElementForPage(
          asset,
          activePage,
          activePage.elements.length + idx
        )
      );

      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, elements: [...p.elements, ...newElements] }
            : p
        ),
      }));

      setSelectedElementIds(newElements.map((e) => e.id));
      setDrawingTool('select');
    },
    [activePage, commitProjectChange, showToast]
  );

  // Unified Import: Word (.docx), PDF (with OCR fallback), TXT or Image files
  const handleImportDocumentFiles = async (
    files: File[],
    options?: { forceNewProject?: boolean }
  ) => {
    if (files.length === 0) return;

    const imageFiles: File[] = [];
    const docFiles: File[] = [];
    for (const f of files) {
      const lower = f.name.toLowerCase();
      if (
        lower.endsWith('.pdf') ||
        lower.endsWith('.docx') ||
        lower.endsWith('.doc') ||
        lower.endsWith('.txt') ||
        f.type === 'application/pdf' ||
        f.type ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        docFiles.push(f);
      } else {
        imageFiles.push(f);
      }
    }

    if (imageFiles.length > 0 && currentProject && activePage && view === 'editor') {
      await handleImportImageFiles(imageFiles);
    }

    if (docFiles.length === 0) return;

    const createAsNewProject =
      options?.forceNewProject || view === 'projects' || !currentProject;

    if (createAsNewProject) {
      for (const docFile of docFiles) {
        try {
          setErrorBanner(null);
          setDashboardImportingName(docFile.name);
          const parsed = await parseDocumentForImport(docFile);
          const createdPages = await materializeSelectedImportPages(
            parsed,
            parsed.pages.map((p) => p.pageNumber)
          );
          if (createdPages.length === 0) {
            throw new Error('No se detectaron páginas utilizables en el documento.');
          }
          const now = Date.now();
          const newProj: PrintProject = {
            id: crypto.randomUUID(),
            name: docFile.name.replace(/\.[^/.]+$/, '') || 'Documento importado',
            unit: settings.defaultUnit,
            pages: createdPages,
            activePageId: createdPages[0].id,
            createdAt: now,
            updatedAt: now,
            lastAutoSavedAt: now,
          };
          await saveProject(newProj);
          const latestAssets = await listImageAssets();
          setAssets(latestAssets);
          setProjects((prev) => [newProj, ...prev]);
          setCurrentProject(newProj);
          setHistoryPast([]);
          setHistoryFuture([]);
          setSelectedElementIds([]);
          setTextEditingTarget('none');
          setEditingVectorElementId(null);
          setView('editor');
          showToast(
            `${docFile.name} importado (${createdPages.length} ${
              createdPages.length === 1 ? 'página' : 'páginas'
            }).`
          );
        } catch (err) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : `No se pudo importar "${docFile.name}".`
          );
        } finally {
          setDashboardImportingName(null);
        }
      }
      return;
    }

    // Inside an open project -> open selective multi-page importer modal
    const firstDoc = docFiles[0];
    try {
      setErrorBanner(null);
      setParsedImportDoc(null);
      setImportLoadingFileName(firstDoc.name);
      setImportLoading(true);
      setImportSelectorOpen(true);

      const parsed = await parseDocumentForImport(firstDoc);
      setParsedImportDoc(parsed);
      setImportLoading(false);
    } catch (err) {
      setImportLoading(false);
      setImportSelectorOpen(false);
      setParsedImportDoc(null);
      setErrorBanner(
        err instanceof Error
          ? err.message
          : `No se pudo analizar "${firstDoc.name}".`
      );
    }
  };

  const handleConfirmImportPages = async (
    selectedPageNumbers: number[],
    insertionMode: ImportInsertionMode
  ) => {
    if (!parsedImportDoc || !currentProject || selectedPageNumbers.length === 0) {
      setImportSelectorOpen(false);
      return;
    }
    try {
      setImportLoading(true);
      const createdPages = await materializeSelectedImportPages(
        parsedImportDoc,
        selectedPageNumbers
      );
      if (createdPages.length === 0) {
        setImportLoading(false);
        setImportSelectorOpen(false);
        return;
      }

      const refreshedAssets = await listImageAssets();
      setAssets(refreshedAssets);

      commitProjectChange((prev) => {
        const curIdx = Math.max(
          0,
          prev.pages.findIndex((p) => p.id === prev.activePageId)
        );
        let nextPages: PageDocument[];
        if (insertionMode === 'prepend') {
          nextPages = [...createdPages, ...prev.pages];
        } else if (insertionMode === 'after-current') {
          nextPages = [...prev.pages];
          nextPages.splice(curIdx + 1, 0, ...createdPages);
        } else {
          nextPages = [...prev.pages, ...createdPages];
        }
        return {
          ...prev,
          pages: nextPages,
          activePageId: createdPages[0].id,
        };
      });

      setSelectedElementIds([]);
      setTextEditingTarget('none');
      setImportLoading(false);
      setImportSelectorOpen(false);
      setParsedImportDoc(null);
      showToast(
        `${createdPages.length} ${
          createdPages.length === 1 ? 'página importada' : 'páginas importadas'
        } de "${parsedImportDoc.fileName}".`
      );
    } catch (err) {
      setImportLoading(false);
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al insertar las páginas seleccionadas.'
      );
    }
  };

  // Import Images from Device
  const handleImportImageFiles = async (files: File[]) => {
    if (!activePage || files.length === 0) return;
    const { imported, errors } = await importImageFiles(files);
    if (errors.length > 0) {
      setErrorBanner(errors.join(' '));
    }
    if (imported.length === 0) return;

    const refreshed = await listImageAssets();
    setAssets(refreshed);
    insertAssetsIntoProject(imported);
  };

  // Replace existing image element source (non-destructive swap)
  const handleReplaceImageFile = async (file: File) => {
    if (!activePage || !replaceImageTargetId) return;
    const { imported, errors } = await importImageFiles([file]);
    if (errors.length > 0) setErrorBanner(errors.join(' '));
    if (imported.length === 0) {
      setReplaceImageTargetId(null);
      return;
    }

    const asset = imported[0];
    const refreshed = await listImageAssets();
    setAssets(refreshed);

    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              elements: p.elements.map((el) => {
                if (el.id !== replaceImageTargetId || !isImageElement(el)) {
                  return el;
                }
                const swapped: PageImageElement = {
                  ...el,
                  assetId: asset.id,
                  name: asset.name,
                  naturalWidthPx: asset.widthPx,
                  naturalHeightPx: asset.heightPx,
                  crop: undefined,
                };
                const left = el.centerXMm - el.widthMm / 2;
                const top = el.centerYMm - el.heightMm / 2;
                return fitElementToBoxContain(
                  swapped,
                  left,
                  top,
                  el.widthMm,
                  el.heightMm,
                  false
                );
              }),
            }
          : p
      ),
    }));
    setReplaceImageTargetId(null);
    showToast('Imagen reemplazada conservando ubicación.');
  };

  // Import Image from URL
  const handleImportFromUrl = async (url: string) => {
    try {
      setErrorBanner(null);
      const asset = await importImageFromUrl(url);
      const refreshed = await listImageAssets();
      setAssets(refreshed);
      insertAssetsIntoProject([asset]);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'No se pudo importar la imagen desde la dirección web.'
      );
      throw err;
    }
  };

  // Clean Clipboard Reader (no nagging errors when empty)
  const handlePasteSystemClipboard = useCallback(async () => {
    try {
      const imported = await readImagesFromSystemClipboard();
      if (imported.length > 0) {
        const refreshed = await listImageAssets();
        setAssets(refreshed);
        if (textEditingTarget === 'document' && richTextApiRef.current) {
          const first = imported[0];
          const url = await getAssetObjectUrl(first.id);
          if (url) {
            const wMm = Math.min(115, Math.max(25, (first.widthPx * 25.4) / 96));
            const hMm = wMm * (first.heightPx / Math.max(1, first.widthPx));
            richTextApiRef.current.insertInlineImage(
              url,
              Number(wMm.toFixed(1)),
              Number(hMm.toFixed(1)),
              first.id,
              first.name
            );
            if (imported.length > 1) {
              insertAssetsIntoProject(imported.slice(1));
            }
          } else {
            insertAssetsIntoProject(imported);
          }
        } else {
          insertAssetsIntoProject(imported);
        }
        return;
      }
    } catch {
      // Fall through cleanly to text/element clipboard
    }

    if (textEditingTarget !== 'none' && richTextApiRef.current) {
      try {
        const clipTxt = await navigator.clipboard?.readText();
        if (clipTxt) {
          richTextApiRef.current.insertCleanHtmlOrText('', clipTxt);
          return;
        }
      } catch {
        // Fallback to internal text clipboard
      }
      if (clipboardText?.text) {
        richTextApiRef.current.insertCleanHtmlOrText(
          clipboardText.html,
          clipboardText.text
        );
      }
      return;
    }

    if (clipboardElements.length > 0 && activePage) {
      const pasted = clipboardElements.map((el) => ({
        ...el,
        id: crypto.randomUUID(),
        centerXMm: Number((el.centerXMm + 8).toFixed(2)),
        centerYMm: Number((el.centerYMm + 8).toFixed(2)),
      }));
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, elements: [...p.elements, ...pasted] }
            : p
        ),
      }));
      setSelectedElementIds(pasted.map((p) => p.id));
    }
  }, [
    activePage,
    clipboardElements,
    clipboardText,
    commitProjectChange,
    insertAssetsIntoProject,
    textEditingTarget,
  ]);

  const handlePasteImageBlob = useCallback(
    async (blob: Blob) => {
      try {
        const ext =
          blob.type === 'image/png'
            ? 'png'
            : blob.type === 'image/webp'
              ? 'webp'
              : 'jpg';
        const asset = await importImageBlob(
          blob,
          `Pegado_${new Date().toLocaleTimeString('es-MX').replace(/:/g, '-')}.${ext}`,
          blob.type || 'image/png'
        );
        const refreshed = await listImageAssets();
        setAssets(refreshed);
        if (textEditingTarget === 'document' && richTextApiRef.current) {
          const url = await getAssetObjectUrl(asset.id);
          if (url) {
            const wMm = Math.min(115, Math.max(25, (asset.widthPx * 25.4) / 96));
            const hMm = wMm * (asset.heightPx / Math.max(1, asset.widthPx));
            richTextApiRef.current.insertInlineImage(
              url,
              Number(wMm.toFixed(1)),
              Number(hMm.toFixed(1)),
              asset.id,
              asset.name
            );
          } else {
            insertAssetsIntoProject([asset]);
          }
        } else {
          insertAssetsIntoProject([asset]);
        }
      } catch {
        // Ignore unreadable paste blob
      }
    },
    [insertAssetsIntoProject, textEditingTarget]
  );

  const persistCustomShapeOrDrawing = useCallback(
    async (
      element: PageShapeElement | PageDrawingElement,
      customName?: string
    ) => {
      try {
        const now = Date.now();
        const isShape = isShapeElement(element);
        const vectorNodes = isShape ? element.customNodes : element.vectorNodes;
        const previewSvgPath = vectorNodes?.length
          ? buildVectorNodesSvgPath(vectorNodes, element.closed ?? isShape, 32, 3)
          : !isShape && element.points?.length
            ? buildDrawingPointsSvgPath(
                element.points,
                element.closed ?? false,
                32,
                3
              )
            : undefined;
        const record: SavedCustomAsset = {
          id: `ca-${element.id}`,
          name:
            customName ||
            element.name ||
            (isShape ? 'Forma editada' : 'Trazo guardado'),
          category: isShape ? 'shape' : 'drawing',
          element: JSON.parse(JSON.stringify(element)),
          previewSvgPath,
          previewViewBox: '0 0 32 32',
          createdAt: now,
          updatedAt: now,
        };
        await saveCustomAsset(record);
        const refreshed = await listCustomAssets();
        setCustomAssets(refreshed);
      } catch {
        // Non-blocking asset catalog sync
      }
    },
    []
  );

  // Element Editing Actions
  const updateActivePageElements = useCallback(
    (nextElements: PageElement[]) => {
      if (!activePage) return;
      const prevMap = new Map(activePage.elements.map((e) => [e.id, e]));
      for (const el of nextElements) {
        const prevEl = prevMap.get(el.id);
        if (!prevEl && isDrawingElement(el)) {
          void persistCustomShapeOrDrawing(el);
        } else if (
          prevEl &&
          isShapeElement(el) &&
          isShapeElement(prevEl) &&
          el.cornerRadiusMm !== prevEl.cornerRadiusMm
        ) {
          void persistCustomShapeOrDrawing(el);
        }
      }
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id ? { ...p, elements: nextElements } : p
        ),
      }));
    },
    [activePage, commitProjectChange, persistCustomShapeOrDrawing]
  );

  const handleCopySelected = useCallback(() => {
    if (textEditingTarget !== 'none' && richTextApiRef.current) {
      const sel = richTextApiRef.current.getSelectedTextAndHtml();
      if (sel.text) {
        setClipboardText(sel);
        void navigator.clipboard?.writeText(sel.text).catch(() => {});
        showToast('Texto copiado.');
        return;
      }
    }
    if (selectedElements.length === 0) return;
    setClipboardElements(selectedElements.map((el) => ({ ...el })));
    showToast(
      selectedElements.length === 1
        ? 'Elemento copiado.'
        : `${selectedElements.length} elementos copiados.`
    );
  }, [selectedElements, showToast, textEditingTarget]);

  const handleCutSelected = useCallback(() => {
    if (textEditingTarget !== 'none' && richTextApiRef.current) {
      const sel = richTextApiRef.current.getSelectedTextAndHtml();
      if (sel.text) {
        setClipboardText(sel);
        void navigator.clipboard?.writeText(sel.text).catch(() => {});
        richTextApiRef.current.deleteSelection();
        showToast('Texto cortado.');
        return;
      }
    }
    if (!activePage || selectedElements.length === 0) return;
    setClipboardElements(selectedElements.map((el) => ({ ...el })));
    const delSet = new Set(selectedElementIds);
    updateActivePageElements(
      activePage.elements.filter((el) => !delSet.has(el.id))
    );
    setSelectedElementIds([]);
  }, [
    activePage,
    selectedElements,
    selectedElementIds,
    showToast,
    textEditingTarget,
    updateActivePageElements,
  ]);

  const handlePaste = useCallback(() => {
    if (textEditingTarget !== 'none' && richTextApiRef.current) {
      if (clipboardText?.text) {
        richTextApiRef.current.insertCleanHtmlOrText(
          clipboardText.html,
          clipboardText.text
        );
        return;
      }
      void handlePasteSystemClipboard();
      return;
    }
    if (!activePage || clipboardElements.length === 0) {
      void handlePasteSystemClipboard();
      return;
    }
    const pasted = clipboardElements.map((el) => ({
      ...el,
      id: crypto.randomUUID(),
      centerXMm: Number((el.centerXMm + 8).toFixed(2)),
      centerYMm: Number((el.centerYMm + 8).toFixed(2)),
    }));
    updateActivePageElements([...activePage.elements, ...pasted]);
    setSelectedElementIds(pasted.map((p) => p.id));
  }, [
    activePage,
    clipboardElements,
    clipboardText,
    handlePasteSystemClipboard,
    textEditingTarget,
    updateActivePageElements,
  ]);

  const handleDuplicateSelected = useCallback(() => {
    if (!activePage || selectedElements.length === 0) return;
    const dupes = selectedElements.map((el) => ({
      ...el,
      id: crypto.randomUUID(),
      centerXMm: Number((el.centerXMm + 8).toFixed(2)),
      centerYMm: Number((el.centerYMm + 8).toFixed(2)),
    }));
    updateActivePageElements([...activePage.elements, ...dupes]);
    setSelectedElementIds(dupes.map((d) => d.id));
  }, [activePage, selectedElements, updateActivePageElements]);

  const handleDeleteSelected = useCallback(() => {
    if (!activePage || selectedElementIds.length === 0) return;
    const delSet = new Set(selectedElementIds);
    updateActivePageElements(
      activePage.elements.filter((el) => !delSet.has(el.id))
    );
    setSelectedElementIds([]);
  }, [activePage, selectedElementIds, updateActivePageElements]);

  const handleDeleteElementById = useCallback(
    (id: string) => {
      if (!activePage) return;
      updateActivePageElements(
        activePage.elements.filter((el) => el.id !== id)
      );
      setSelectedElementIds((prev) => prev.filter((x) => x !== id));
    },
    [activePage, updateActivePageElements]
  );

  const handleRotateSelected = useCallback(
    (deltaDeg: number) => {
      if (!activePage || selectedElementIds.length === 0) return;
      const selSet = new Set(selectedElementIds);
      updateActivePageElements(
        activePage.elements.map((el) =>
          selSet.has(el.id)
            ? { ...el, angle: (((el.angle + deltaDeg) % 360) + 360) % 360 }
            : el
        )
      );
    },
    [activePage, selectedElementIds, updateActivePageElements]
  );

  const handleAlignSelected = useCallback(
    (action: AlignAction) => {
      if (!activePage || selectedElementIds.length === 0) return;
      const selSet = new Set(selectedElementIds);
      const { marginsMm, widthMm, heightMm } = activePage;
      const minX = marginsMm.left;
      const maxX = widthMm - marginsMm.right;
      const minY = marginsMm.top;
      const maxY = heightMm - marginsMm.bottom;
      const centerX = widthMm / 2;
      const centerY = heightMm / 2;

      updateActivePageElements(
        activePage.elements.map((el) => {
          if (!selSet.has(el.id)) return el;
          switch (action) {
            case 'left':
              return {
                ...el,
                centerXMm: Number((minX + el.widthMm / 2).toFixed(2)),
              };
            case 'right':
              return {
                ...el,
                centerXMm: Number((maxX - el.widthMm / 2).toFixed(2)),
              };
            case 'centerH':
              return { ...el, centerXMm: Number(centerX.toFixed(2)) };
            case 'top':
              return {
                ...el,
                centerYMm: Number((minY + el.heightMm / 2).toFixed(2)),
              };
            case 'bottom':
              return {
                ...el,
                centerYMm: Number((maxY - el.heightMm / 2).toFixed(2)),
              };
            case 'centerV':
              return { ...el, centerYMm: Number(centerY.toFixed(2)) };
            case 'centerPage':
            default:
              return {
                ...el,
                centerXMm: Number(centerX.toFixed(2)),
                centerYMm: Number(centerY.toFixed(2)),
              };
          }
        })
      );
    },
    [activePage, selectedElementIds, updateActivePageElements]
  );

  const handleDistributeSelected = useCallback(
    (axis: 'horizontal' | 'vertical') => {
      if (!activePage) return;
      const pool =
        selectedElements.length >= 3
          ? selectedElements
          : activePage.elements;
      if (pool.length < 2) return;

      const sorted = [...pool].sort((a, b) =>
        axis === 'horizontal'
          ? a.centerXMm - b.centerXMm
          : a.centerYMm - b.centerYMm
      );

      const minCenter =
        axis === 'horizontal'
          ? activePage.marginsMm.left + sorted[0].widthMm / 2
          : activePage.marginsMm.top + sorted[0].heightMm / 2;
      const maxCenter =
        axis === 'horizontal'
          ? activePage.widthMm -
            activePage.marginsMm.right -
            sorted[sorted.length - 1].widthMm / 2
          : activePage.heightMm -
            activePage.marginsMm.bottom -
            sorted[sorted.length - 1].heightMm / 2;

      const posMap = new Map<string, number>();
      sorted.forEach((el, i) => {
        const t = sorted.length === 1 ? 0.5 : i / (sorted.length - 1);
        posMap.set(el.id, Number((minCenter + (maxCenter - minCenter) * t).toFixed(2)));
      });

      updateActivePageElements(
        activePage.elements.map((el) => {
          const val = posMap.get(el.id);
          if (val === undefined) return el;
          return axis === 'horizontal'
            ? { ...el, centerXMm: val }
            : { ...el, centerYMm: val };
        })
      );
    },
    [activePage, selectedElements, updateActivePageElements]
  );

  const handleLayerAction = useCallback(
    (action: 'front' | 'back' | 'forward' | 'backward', targetId?: string) => {
      if (!activePage) return;
      const ids = targetId ? [targetId] : selectedElementIds;
      if (ids.length === 0) return;

      const list = [...activePage.elements];
      const idSet = new Set(ids);

      if (action === 'front') {
        const rest = list.filter((e) => !idSet.has(e.id));
        const moved = list.filter((e) => idSet.has(e.id));
        updateActivePageElements([...rest, ...moved]);
      } else if (action === 'back') {
        const rest = list.filter((e) => !idSet.has(e.id));
        const moved = list.filter((e) => idSet.has(e.id));
        updateActivePageElements([...moved, ...rest]);
      } else if (action === 'forward') {
        for (let i = list.length - 2; i >= 0; i--) {
          if (idSet.has(list[i].id) && !idSet.has(list[i + 1].id)) {
            [list[i], list[i + 1]] = [list[i + 1], list[i]];
          }
        }
        updateActivePageElements(list);
      } else if (action === 'backward') {
        for (let i = 1; i < list.length; i++) {
          if (idSet.has(list[i].id) && !idSet.has(list[i - 1].id)) {
            [list[i], list[i - 1]] = [list[i - 1], list[i]];
          }
        }
        updateActivePageElements(list);
      }
    },
    [activePage, selectedElementIds, updateActivePageElements]
  );

  const handleToggleLockSelected = useCallback(
    (targetId?: string) => {
      if (!activePage) return;
      const ids = new Set(targetId ? [targetId] : selectedElementIds);
      if (ids.size === 0) return;
      const targets = activePage.elements.filter((el) => ids.has(el.id));
      const allLocked =
        targets.length > 0 &&
        targets.every(
          (el) => el.anchoring?.lockPosition || el.anchoring?.lockSize
        );
      const nextLocked = !allLocked;
      updateActivePageElements(
        activePage.elements.map((el) => {
          if (!ids.has(el.id)) return el;
          return {
            ...el,
            anchoring: {
              mode: nextLocked ? 'page' : 'free',
              lockPosition: nextLocked,
              lockSize: nextLocked,
            },
          };
        })
      );
    },
    [activePage, selectedElementIds, updateActivePageElements]
  );

  const handleGroupSelected = useCallback(() => {
    if (!activePage || selectedElementIds.length < 2) return;
    const selSet = new Set(selectedElementIds);
    const nextGroupId = crypto.randomUUID();
    updateActivePageElements(
      activePage.elements.map((el) =>
        selSet.has(el.id) ? { ...el, groupId: nextGroupId } : el
      )
    );
    showToast(`${selectedElementIds.length} elementos agrupados.`);
  }, [activePage, selectedElementIds, updateActivePageElements, showToast]);

  const handleUngroupSelected = useCallback(() => {
    if (!activePage || selectedElementIds.length === 0) return;
    const selSet = new Set(selectedElementIds);
    const affectedGroups = new Set(
      activePage.elements
        .filter((el) => selSet.has(el.id) && el.groupId)
        .map((el) => el.groupId!)
    );
    if (affectedGroups.size === 0) return;
    updateActivePageElements(
      activePage.elements.map((el) =>
        el.groupId && affectedGroups.has(el.groupId)
          ? { ...el, groupId: undefined }
          : el
      )
    );
    showToast('Elementos desagrupados.');
  }, [activePage, selectedElementIds, updateActivePageElements, showToast]);

  const handleNudgeSelected = useCallback(
    (dxMm: number, dyMm: number) => {
      if (!activePage || selectedElementIds.length === 0) return;
      const selSet = new Set(selectedElementIds);
      let moved = false;
      const next = activePage.elements.map((el) => {
        if (!selSet.has(el.id) || el.anchoring?.lockPosition) return el;
        moved = true;
        return {
          ...el,
          centerXMm: Number((el.centerXMm + dxMm).toFixed(2)),
          centerYMm: Number((el.centerYMm + dyMm).toFixed(2)),
        };
      });
      if (moved) updateActivePageElements(next);
    },
    [activePage, selectedElementIds, updateActivePageElements]
  );



  const handleUpdateSingleElement = (
    elementId: string,
    updater: (el: PageElement) => PageElement
  ) => {
    if (!activePage) return;
    let modifiedShapeOrDrawing: PageShapeElement | PageDrawingElement | null =
      null;
    const nextElements = activePage.elements.map((el) => {
      if (el.id !== elementId) return el;
      const updated = updater(el);
      if (isShapeElement(updated) || isDrawingElement(updated)) {
        modifiedShapeOrDrawing = updated;
      }
      return updated;
    });
    updateActivePageElements(nextElements);
    if (modifiedShapeOrDrawing) {
      void persistCustomShapeOrDrawing(modifiedShapeOrDrawing);
    }
  };

  const handleSmartFitSelected = (
    mode:
      | 'fitPage'
      | 'fitMargins'
      | 'center'
      | 'fillMarginsCrop'
      | 'restoreOriginal'
  ) => {
    if (!activePage || selectedElementIds.length === 0) return;
    const selSet = new Set(selectedElementIds);
    const printableW = Math.max(
      10,
      activePage.widthMm - activePage.marginsMm.left - activePage.marginsMm.right
    );
    const printableH = Math.max(
      10,
      activePage.heightMm - activePage.marginsMm.top - activePage.marginsMm.bottom
    );

    updateActivePageElements(
      activePage.elements.map((el) => {
        if (!selSet.has(el.id)) return el;
        if (!isImageElement(el)) {
          if (mode === 'center') {
            return {
              ...el,
              centerXMm: Number((activePage.widthMm / 2).toFixed(2)),
              centerYMm: Number((activePage.heightMm / 2).toFixed(2)),
            };
          }
          return el;
        }
        switch (mode) {
          case 'fitPage':
            return fitElementToBoxContain(
              el,
              0,
              0,
              activePage.widthMm,
              activePage.heightMm,
              false
            );
          case 'fitMargins':
            return fitElementToBoxContain(
              el,
              activePage.marginsMm.left,
              activePage.marginsMm.top,
              printableW,
              printableH,
              false
            );
          case 'center':
            return {
              ...el,
              centerXMm: Number((activePage.widthMm / 2).toFixed(2)),
              centerYMm: Number((activePage.heightMm / 2).toFixed(2)),
            };
          case 'fillMarginsCrop':
            return fitElementToBoxCoverCrop(
              el,
              activePage.marginsMm.left,
              activePage.marginsMm.top,
              printableW,
              printableH
            );
          case 'restoreOriginal':
            return restoreOriginalAspectAndRemoveCrop(el);
        }
      })
    );
  };

  // Apply border, rounded corners, shadow & opacity from selected image to all template images
  const handleApplyImageStyleToTemplate = () => {
    if (!activePage) return;
    const source = selectedImageElements[0] ?? activePage.elements.find(isImageElement);
    if (!source) return;

    updateActivePageElements(
      activePage.elements.map((el) => {
        if (!isImageElement(el) || el.id === source.id) return el;
        if (
          source.templateGroupId &&
          el.templateGroupId &&
          el.templateGroupId !== source.templateGroupId
        ) {
          return el;
        }
        return {
          ...el,
          border: source.border ? { ...source.border } : undefined,
          cornerRadiusMm: source.cornerRadiusMm,
          shadow: source.shadow ? { ...source.shadow } : undefined,
          opacity: source.opacity,
        };
      })
    );
    showToast('Estilo aplicado a las imágenes de la plantilla.');
  };

  // Apply Smart Template (single page or repaginate overflow)
  const handleApplySmartTemplate = (
    config: SmartTemplateConfig,
    repaginate: boolean
  ) => {
    if (!activePage) return;
    const images = activePage.elements.filter(isImageElement);
    const others = activePage.elements.filter((el) => !isImageElement(el));
    const capacity = Math.max(1, config.columns * config.rows);

    if (!repaginate || images.length <= capacity) {
      const updated = applySmartTemplateToPage(activePage, config);
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) => (p.id === activePage.id ? updated : p)),
      }));
      showToast(`Plantilla "${config.name}" activada.`);
      return;
    }

    const chunks: PageImageElement[][] = [];
    for (let i = 0; i < images.length; i += capacity) {
      chunks.push(images.slice(i, i + capacity));
    }

    const groupId = crypto.randomUUID();
    const firstPage = applySmartTemplateToPage(
      { ...activePage, elements: [...others, ...chunks[0]] },
      config,
      groupId
    );
    const extraPages: PageDocument[] = chunks.slice(1).map((chunk, idx) =>
      applySmartTemplateToPage(
        {
          ...activePage,
          id: crypto.randomUUID(),
          title: `${activePage.title} (${idx + 2})`,
          elements: chunk,
          thumbnailDataUrl: undefined,
        },
        config,
        groupId
      )
    );

    commitProjectChange((prev) => {
      const idx = prev.pages.findIndex((p) => p.id === activePage.id);
      const nextPages = [...prev.pages];
      nextPages.splice(idx, 1, firstPage, ...extraPages);
      return { ...prev, pages: nextPages };
    });
    showToast(
      `Plantilla "${config.name}" aplicada en ${chunks.length} páginas.`
    );
  };

  const handleApplyQuickTemplate = (preset: SmartTemplatePresetId) => {
    const found = BUILT_IN_TEMPLATES.find((t) => t.config.presetId === preset);
    if (!found) return;
    handleApplySmartTemplate(found.config, true);
  };

  const handleSyncTemplateGroupSizes = () => {
    if (!activePage) return;
    const refImg =
      selectedImageElements[0] ?? activePage.elements.find(isImageElement);
    if (!refImg || !refImg.templateGroupId) {
      if (activePage.templateConfig) {
        handleApplySmartTemplate(activePage.templateConfig, false);
      }
      return;
    }
    const targetGroupId = refImg.templateGroupId;
    updateActivePageElements(
      activePage.elements.map((el) => {
        if (el.templateGroupId !== targetGroupId || el.id === refImg.id) {
          return el;
        }
        return {
          ...el,
          widthMm: refImg.widthMm,
          heightMm: refImg.heightMm,
        };
      })
    );
    showToast('Tamaños del grupo sincronizados.');
  };

  const handleDuplicateSelectedInGrid = (cols: number, rows: number) => {
    if (!activePage || selectedElements.length === 0) return;
    const primary = selectedElements[0];
    const config: SmartTemplateConfig = {
      presetId: 'multi-copy',
      name: `Copias ${cols}×${rows}`,
      columns: Math.max(1, cols),
      rows: Math.max(1, rows),
      spacingMm: activePage.spacingMm ?? 4,
      fillCrop: false,
      autoRotateToMatchCell: true,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    };
    const copies = duplicateElementInGridCopies(primary, activePage, config);
    const others = activePage.elements.filter((e) => e.id !== primary.id);
    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              templateConfig: config,
              elements: [...others, ...copies],
            }
          : p
      ),
    }));
    setSelectedElementIds(copies.map((c) => c.id));
    showToast(`Hoja rellenada con ${copies.length} copias.`);
  };

  // Arm interactive click-and-drag shape creation OR instant insert
  const handleArmDrawShape = useCallback((shapeType: ShapeKind) => {
    setPendingShapeToDraw(shapeType);
    setDrawingTool('select');
    setSelectedElementIds([]);
    setTextEditingTarget('none');
    setEditingVectorElementId(null);
  }, []);

  const handleFinishDrawShape = useCallback(
    (
      shapeType: ShapeKind,
      bounds: {
        centerXMm: number;
        centerYMm: number;
        widthMm: number;
        heightMm: number;
      }
    ) => {
      if (!activePage) return;
      const def = SHAPE_CATALOG.find((s) => s.shapeType === shapeType);
      const isLine = isLineLikeShape(shapeType);
      const isSquareOrCircle =
        shapeType === 'square' || shapeType === 'circle' || shapeType === 'star';

      const el: PageShapeElement = {
        kind: 'shape',
        id: crypto.randomUUID(),
        name: def?.label ?? 'Forma',
        shapeType,
        centerXMm: bounds.centerXMm,
        centerYMm: bounds.centerYMm,
        widthMm: Math.max(4, bounds.widthMm),
        heightMm: isLine
          ? Math.max(2, bounds.heightMm)
          : Math.max(4, bounds.heightMm),
        angle: 0,
        opacity: drawingOpacity,
        visible: true,
        fill: {
          ...activeFill,
          type: isLine ? 'none' : activeFill.type,
          color: isLine
            ? drawingColor
            : activeFill.color || settings.accentColor || '#2563EB',
          secondaryColor:
            activeFill.secondaryColor || settings.accentGradientTo || '#0EA5E9',
          opacity: drawingOpacity,
        },
        stroke: {
          enabled: true,
          color: drawingColor,
          widthMm: Math.max(0.4, drawingWidthMm),
          style: shapeType === 'dashed-line' ? 'dashed' : drawingStrokeStyle,
        },
        cornerRadiusMm: shapeType === 'rect' ? 3 : 0,
        lockAspectRatio: isSquareOrCircle,
      };

      updateActivePageElements([...activePage.elements, el]);
      setSelectedElementIds([el.id]);
      setPendingShapeToDraw(null);
      setDrawingTool('select');
    },
    [
      activeFill,
      activePage,
      drawingColor,
      drawingOpacity,
      drawingStrokeStyle,
      drawingWidthMm,
      settings.accentColor,
      settings.accentGradientTo,
      updateActivePageElements,
    ]
  );

  // Insert Vector Shape or Decorative Line directly centered
  const handleInsertShape = (shapeType: ShapeKind) => {
    if (!activePage) return;
    const def = SHAPE_CATALOG.find((s) => s.shapeType === shapeType);
    const isLine = isLineLikeShape(shapeType);
    const isSquareOrCircle =
      shapeType === 'square' || shapeType === 'circle' || shapeType === 'star';

    const el: PageShapeElement = {
      kind: 'shape',
      id: crypto.randomUUID(),
      name: def?.label ?? 'Forma',
      shapeType,
      centerXMm: Number((activePage.widthMm / 2).toFixed(2)),
      centerYMm: Number((activePage.heightMm / 2).toFixed(2)),
      widthMm: isLine ? 90 : isSquareOrCircle ? 44 : 56,
      heightMm: isLine ? 8 : isSquareOrCircle ? 44 : 38,
      angle: 0,
      opacity: drawingOpacity,
      visible: true,
      fill: {
        type: isLine ? 'none' : 'solid',
        color: isLine ? drawingColor : settings.accentColor || '#2563EB',
        secondaryColor: settings.accentGradientTo || '#0EA5E9',
        angle: 45,
        opacity: drawingOpacity,
      },
      stroke: {
        enabled: true,
        color: '#1E293B',
        widthMm: isLine ? 1 : 0.8,
        style: shapeType === 'dashed-line' ? 'dashed' : drawingStrokeStyle,
      },
      cornerRadiusMm: shapeType === 'rect' ? 3 : 0,
      lockAspectRatio: isSquareOrCircle,
    };

    updateActivePageElements([...activePage.elements, el]);
    setSelectedElementIds([el.id]);
    setPendingShapeToDraw(null);
    setDrawingTool('select');
  };

  // Insert SVG Icon, Symbol or Emoji
  const handleInsertIcon = (
    iconKind: 'svg' | 'emoji' | 'symbol',
    iconKey: string,
    label: string
  ) => {
    if (!activePage) return;
    const el: PageIconElement = {
      kind: 'icon',
      id: crypto.randomUUID(),
      name: label,
      iconKind,
      iconKey,
      color: settings.accentColor || '#1E40AF',
      centerXMm: Number((activePage.widthMm / 2).toFixed(2)),
      centerYMm: Number((activePage.heightMm / 2).toFixed(2)),
      widthMm: 26,
      heightMm: 26,
      angle: 0,
      opacity: 1,
      visible: true,
      lockAspectRatio: true,
    };
    updateActivePageElements([...activePage.elements, el]);
    setSelectedElementIds([el.id]);
    setDrawingTool('select');
  };

  // Document Body & Rich Text Box Handlers (FASE A)
  const handleToggleDocumentBodyMode = useCallback(() => {
    if (!activePage) return;
    if (!activePage.documentContent?.enabled) {
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? {
                ...p,
                documentContent: {
                  enabled: true,
                  html: createDefaultDocumentHtml(),
                },
              }
            : p
        ),
      }));
      setTextEditingTarget('document');
      setSelectedElementIds([]);
      setDrawingTool('select');
      setTimeout(() => richTextApiRef.current?.focus(), 30);
      showToast('Modo documento activo en la hoja.');
      return;
    }

    if (textEditingTarget === 'document') {
      setTextEditingTarget('none');
    } else {
      setTextEditingTarget('document');
      setSelectedElementIds([]);
      setDrawingTool('select');
      setTimeout(() => richTextApiRef.current?.focus(), 30);
    }
  }, [activePage, commitProjectChange, showToast, textEditingTarget]);

  const handleInsertTextBoxAt = useCallback(
    (xMm?: number, yMm?: number) => {
      if (!activePage) return;
      const boxW = Math.min(110, Math.max(40, activePage.widthMm * 0.45));
      const boxH = 26;
      const cx =
        xMm !== undefined
          ? Math.max(boxW / 2, Math.min(activePage.widthMm - boxW / 2, xMm))
          : activePage.widthMm / 2;
      const cy =
        yMm !== undefined
          ? Math.max(boxH / 2, Math.min(activePage.heightMm - boxH / 2, yMm))
          : activePage.heightMm / 2;

      const textCount =
        activePage.elements.filter(isTextElement).length + 1;
      const el: PageTextElement = {
        kind: 'text',
        id: crypto.randomUUID(),
        name: `Cuadro de texto ${textCount}`,
        centerXMm: Number(cx.toFixed(2)),
        centerYMm: Number(cy.toFixed(2)),
        widthMm: Number(boxW.toFixed(2)),
        heightMm: boxH,
        angle: 0,
        opacity: 1,
        visible: true,
        html: createDefaultTextBoxHtml(),
        backgroundColor: 'transparent',
        border: {
          enabled: false,
          color: '#94A3B8',
          widthMm: 0.4,
          style: 'solid',
        },
        cornerRadiusMm: 0,
        paddingMm: 2,
        verticalAlign: 'top',
      };

      updateActivePageElements([...activePage.elements, el]);
      setSelectedElementIds([el.id]);
      setDrawingTool('select');
      setTextEditingTarget(el.id);
      setTimeout(() => richTextApiRef.current?.focus(), 40);
    },
    [activePage, updateActivePageElements]
  );

  const handleInsertTextPreset = useCallback(
    (presetId: string) => {
      if (!activePage) return;
      const cx = Number((activePage.widthMm / 2).toFixed(2));
      const cy = Number((activePage.heightMm / 2).toFixed(2));
      const baseBorder = {
        enabled: false,
        color: '#DDD6FE',
        widthMm: 0.4,
        style: 'solid' as const,
      };
      let boxW = 110;
      let boxH = 30;
      let name = 'Texto prearmado';
      let html = createDefaultTextBoxHtml();
      let backgroundColor = 'transparent';
      let border = baseBorder;
      let cornerRadiusMm = 0;
      let paddingMm = 3;
      let verticalAlign: 'top' | 'middle' | 'bottom' = 'top';

      switch (presetId) {
        case 'banner-title':
          boxW = Math.min(165, Math.max(90, activePage.widthMm - 30));
          boxH = 34;
          name = 'Banner título';
          backgroundColor = settings.accentColor || '#6D28D9';
          cornerRadiusMm = 4;
          paddingMm = 5;
          verticalAlign = 'middle';
          html =
            '<p style="text-align: center;"><span style="font-family: Arial, sans-serif; font-size: 24pt; color: #FFFFFF;"><strong>TÍTULO PRINCIPAL</strong></span></p><p style="text-align: center;"><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #EDE9FE;">Subtítulo o eslogan descriptivo de presentación</span></p>';
          break;
        case 'info-card':
          boxW = 120;
          boxH = 44;
          name = 'Tarjeta informativa';
          backgroundColor = '#FAF9FE';
          border = { enabled: true, color: '#C4B5FD', widthMm: 0.6, style: 'solid' };
          cornerRadiusMm = 4;
          paddingMm = 5;
          html =
            '<p><span style="font-family: Arial, sans-serif; font-size: 16pt; color: #5B21B6;"><strong>Título de tarjeta</strong></span></p><p><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #1E293B;">Escribe aquí los detalles clave, horarios o instrucciones destacadas para imprimir.</span></p>';
          break;
        case 'pill-badge':
          boxW = 72;
          boxH = 18;
          name = 'Insignia / Píldora';
          backgroundColor = '#EDE9FE';
          border = { enabled: true, color: '#6D28D9', widthMm: 0.6, style: 'solid' };
          cornerRadiusMm = 9;
          paddingMm = 2.5;
          verticalAlign = 'middle';
          html =
            '<p style="text-align: center;"><span style="font-family: Arial, sans-serif; font-size: 13pt; color: #5B21B6;"><strong>ETIQUETA DESTACADA</strong></span></p>';
          break;
        case 'callout-quote':
          boxW = 130;
          boxH = 36;
          name = 'Cita destacada';
          backgroundColor = '#F5F3FF';
          border = { enabled: true, color: '#6D28D9', widthMm: 0.8, style: 'solid' };
          cornerRadiusMm = 3;
          paddingMm = 5;
          verticalAlign = 'middle';
          html =
            '<p><span style="font-family: Arial, sans-serif; font-size: 14pt; color: #1E1B4B;"><em>“Una idea bien impresa comunica con claridad desde el primer vistazo.”</em></span></p><p style="text-align: right;"><span style="font-family: Arial, sans-serif; font-size: 11pt; color: #6D28D9;"><strong>— Autor / Referencia</strong></span></p>';
          break;
        case 'address':
          boxW = 120;
          boxH = 32;
          name = 'Dirección y contacto';
          html =
            '<p><span style="font-family: Arial, sans-serif; font-size: 13pt; color: #000000;"><strong>Dirección y Contacto</strong></span></p><p><span style="font-family: Arial, sans-serif; font-size: 11pt; color: #334155;">Av. Reforma 250, Col. Centro · C.P. 06600</span></p><p><span style="font-family: Arial, sans-serif; font-size: 11pt; color: #334155;">Tel. (55) 1234-5678 · contacto@empresa.com</span></p>';
          break;
        case 'name-role':
          boxW = 110;
          boxH = 26;
          name = 'Nombre y cargo';
          html =
            '<p><span style="font-family: Arial, sans-serif; font-size: 20pt; color: #000000;"><strong>María Fernanda López</strong></span></p><p><span style="font-family: Arial, sans-serif; font-size: 13pt; color: #475569;">Directora Creativa · Departamento de Diseño</span></p>';
          break;
        case 'signature':
          boxW = 95;
          boxH = 28;
          name = 'Bloque de firma';
          verticalAlign = 'bottom';
          html =
            '<p style="text-align: center;"><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #000000;">_______________________________</span></p><p style="text-align: center;"><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #000000;"><strong>Nombre y Firma de Autorización</strong></span></p><p style="text-align: center;"><span style="font-family: Arial, sans-serif; font-size: 10pt; color: #64748B;">Cargo / Fecha</span></p>';
          break;
        case 'letter-header':
          boxW = Math.min(165, Math.max(100, activePage.widthMm - 30));
          boxH = 36;
          name = 'Encabezado de carta';
          html =
            '<p style="text-align: right;"><span style="font-family: Arial, sans-serif; font-size: 11pt; color: #475569;">Ciudad de México, a 15 de diciembre de 2026</span></p><p><span style="font-family: Arial, sans-serif; font-size: 13pt; color: #000000;"><strong>Asunto:</strong> Carta / Comunicado Oficial</span></p><p><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #1E293B;"><strong>A quien corresponda:</strong></span></p>';
          break;
        case 'checklist':
          boxW = 115;
          boxH = 40;
          name = 'Lista de verificación';
          backgroundColor = '#FFFFFF';
          border = { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' };
          cornerRadiusMm = 3;
          paddingMm = 4;
          html =
            '<p><span style="font-family: Arial, sans-serif; font-size: 14pt; color: #000000;"><strong>Lista de verificación</strong></span></p><p><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #1E293B;">☐ Revisar ortografía y jerarquía visual</span></p><p><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #1E293B;">☐ Confirmar márgenes de impresión</span></p><p><span style="font-family: Arial, sans-serif; font-size: 12pt; color: #1E293B;">☐ Exportar o imprimir documento</span></p>';
          break;
        case 'footer-folio':
          boxW = Math.min(165, Math.max(100, activePage.widthMm - 30));
          boxH = 16;
          name = 'Pie y folio';
          verticalAlign = 'middle';
          html =
            '<p style="text-align: center;"><span style="font-family: Arial, sans-serif; font-size: 10pt; color: #64748B;">Documento oficial · Folio #001 · Uso interno</span></p>';
          break;
      }

      const el: PageTextElement = {
        kind: 'text',
        id: crypto.randomUUID(),
        name,
        centerXMm: cx,
        centerYMm: cy,
        widthMm: Number(boxW.toFixed(2)),
        heightMm: boxH,
        angle: 0,
        opacity: 1,
        visible: true,
        html,
        backgroundColor,
        border,
        cornerRadiusMm,
        paddingMm,
        verticalAlign,
      };
      updateActivePageElements([...activePage.elements, el]);
      setSelectedElementIds([el.id]);
      setDrawingTool('select');
      setTextEditingTarget(el.id);
      setTimeout(() => richTextApiRef.current?.focus(), 40);
      showToast(`${name} insertado en la hoja.`);
    },
    [activePage, settings.accentColor, showToast, updateActivePageElements]
  );

  const handleChangeDocumentHtml = useCallback(
    (html: string) => {
      if (!activePage) return;
      commitProjectChange(
        (prev) => ({
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === activePage.id
              ? { ...p, documentContent: { enabled: true, html } }
              : p
          ),
        }),
        false
      );
    },
    [activePage, commitProjectChange]
  );

  const handleChangeTextBoxHtml = useCallback(
    (elementId: string, html: string) => {
      if (!activePage) return;
      commitProjectChange(
        (prev) => ({
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === activePage.id
              ? {
                  ...p,
                  elements: p.elements.map((el) =>
                    el.id === elementId && isTextElement(el)
                      ? { ...el, html }
                      : el
                  ),
                }
              : p
          ),
        }),
        false
      );
    },
    [activePage, commitProjectChange]
  );

  // Direct Writing: Auto-Pagination, Page Breaks, Page Merge, Tables, Image Wrap
  const handleDocumentOverflow = useCallback(
    (overflowHtml: string) => {
      if (!currentProject || !activePage || !overflowHtml.trim()) return;
      const nextExisting = currentProject.pages[activePageIndex + 1];
      if (nextExisting) {
        commitProjectChange((prev) => ({
          ...prev,
          pages: prev.pages.map((p, idx) => {
            if (idx !== activePageIndex + 1) return p;
            const prevHtml = p.documentContent?.html ?? '';
            return {
              ...p,
              documentContent: {
                enabled: true,
                html: `${overflowHtml}${prevHtml === '<p><br></p>' ? '' : prevHtml}`,
              },
            };
          }),
          activePageId: nextExisting.id,
        }));
      } else {
        const contPage = createDefaultPage(currentProject.pages.length + 1, {
          preset: activePage.paperPreset,
          orientation: activePage.orientation,
          marginMm: activePage.marginsMm.top,
          spacingMm: activePage.spacingMm,
          customWidthMm: activePage.widthMm,
          customHeightMm: activePage.heightMm,
        });
        contPage.marginsMm = { ...activePage.marginsMm };
        contPage.documentContent = { enabled: true, html: overflowHtml };
        commitProjectChange((prev) => {
          const nextPages = [...prev.pages];
          nextPages.splice(activePageIndex + 1, 0, contPage);
          return {
            ...prev,
            pages: nextPages,
            activePageId: contPage.id,
          };
        });
      }
      setTextEditingTarget('document');
      setTimeout(() => richTextApiRef.current?.focusAtEdge('start'), 50);
    },
    [activePage, activePageIndex, commitProjectChange, currentProject]
  );

  const handleDocumentPageBreak = useCallback(
    (trailingHtml: string) => {
      if (!currentProject || !activePage) return;
      const nextPage = createDefaultPage(currentProject.pages.length + 1, {
        preset: activePage.paperPreset,
        orientation: activePage.orientation,
        marginMm: activePage.marginsMm.top,
        spacingMm: activePage.spacingMm,
        customWidthMm: activePage.widthMm,
        customHeightMm: activePage.heightMm,
      });
      nextPage.marginsMm = { ...activePage.marginsMm };
      nextPage.documentContent = {
        enabled: true,
        html: trailingHtml && trailingHtml.trim() ? trailingHtml : '<p><br></p>',
      };
      commitProjectChange((prev) => {
        const nextPages = [...prev.pages];
        nextPages.splice(activePageIndex + 1, 0, nextPage);
        return {
          ...prev,
          pages: nextPages,
          activePageId: nextPage.id,
        };
      });
      setSelectedElementIds([]);
      setTextEditingTarget('document');
      setTimeout(() => richTextApiRef.current?.focusAtEdge('start'), 50);
    },
    [activePage, activePageIndex, commitProjectChange, currentProject]
  );

  const handleDocumentMergePrevious = useCallback(() => {
    if (!currentProject || !activePage || activePageIndex <= 0) return;
    const prevPage = currentProject.pages[activePageIndex - 1];
    const currentHtml = activePage.documentContent?.html ?? '';
    const temp = document.createElement('div');
    temp.innerHTML = currentHtml;
    const hasMeaningfulContent =
      (temp.textContent ?? '').trim().length > 0 ||
      Boolean(temp.querySelector('img, table, hr'));

    commitProjectChange((prev) => {
      const updatedPrevHtml = hasMeaningfulContent
        ? `${
            prevPage.documentContent?.html === '<p><br></p>'
              ? ''
              : prevPage.documentContent?.html ?? ''
          }${currentHtml}`
        : prevPage.documentContent?.html ?? '<p><br></p>';

      const canRemovePage = activePage.elements.length === 0;
      const nextPages = prev.pages
        .map((p, idx) =>
          idx === activePageIndex - 1
            ? {
                ...p,
                documentContent: { enabled: true, html: updatedPrevHtml },
              }
            : idx === activePageIndex && !canRemovePage
              ? {
                  ...p,
                  documentContent: { enabled: true, html: '<p><br></p>' },
                }
              : p
        )
        .filter((_, idx) => !(idx === activePageIndex && canRemovePage));

      return {
        ...prev,
        pages: nextPages,
        activePageId: prevPage.id,
      };
    });
    setSelectedElementIds([]);
    setTextEditingTarget('document');
    setTimeout(() => richTextApiRef.current?.focusAtEdge('end'), 50);
  }, [activePage, activePageIndex, commitProjectChange, currentProject]);

  const handleInsertTable = useCallback(
    (rows: number, cols: number) => {
      if (!activePage) return;
      if (!activePage.documentContent?.enabled) {
        commitProjectChange((prev) => ({
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === activePage.id
              ? {
                  ...p,
                  documentContent: {
                    enabled: true,
                    html: p.documentContent?.html ?? '<p><br></p>',
                  },
                }
              : p
          ),
        }));
      }
      if (textEditingTarget === 'none') {
        setSelectedElementIds([]);
        setTextEditingTarget('document');
        setTimeout(() => {
          richTextApiRef.current?.focusAtEdge('end');
          richTextApiRef.current?.insertTable(rows, cols);
        }, 45);
      } else {
        richTextApiRef.current?.insertTable(rows, cols);
      }
    },
    [activePage, commitProjectChange, textEditingTarget]
  );

  const handleOpenHyperlinkModal = useCallback(() => {
    if (textEditingTarget !== 'none' && richTextApiRef.current) {
      const sel = richTextApiRef.current.getSelectedTextAndHtml();
      setLinkLabelInput(sel.text || '');
    } else {
      setLinkLabelInput('');
    }
    setLinkUrlInput('https://');
    setLinkModalOpen(true);
  }, [textEditingTarget]);

  const handleChangeImageWrapMode = useCallback(
    async (elementId: string, mode: ImageWrapMode) => {
      if (!activePage) return;
      const target = activePage.elements.find((e) => e.id === elementId);
      if (!target || !isImageElement(target)) return;

      if (mode === 'inline') {
        const asset = assets.find((a) => a.id === target.assetId);
        let imgUrl = '';
        if (asset) {
          imgUrl = (await getAssetObjectUrl(asset.id)) ?? '';
        }
        const remaining = activePage.elements.filter((e) => e.id !== elementId);
        setSelectedElementIds((prev) => prev.filter((id) => id !== elementId));

        if (imgUrl && textEditingTarget === 'document' && richTextApiRef.current) {
          commitProjectChange((prev) => ({
            ...prev,
            pages: prev.pages.map((p) =>
              p.id === activePage.id ? { ...p, elements: remaining } : p
            ),
          }));
          richTextApiRef.current.insertInlineImage(
            imgUrl,
            target.widthMm,
            target.heightMm,
            target.assetId,
            target.name
          );
        } else if (imgUrl) {
          const inlineImgHtml = `<p><img src="${imgUrl}" data-asset-id="${target.assetId}" alt="${target.name.replace(/"/g, '&quot;')}" style="width:${target.widthMm}mm;height:${target.heightMm}mm;object-fit:contain;display:inline-block;vertical-align:middle;" /></p>`;
          commitProjectChange((prev) => ({
            ...prev,
            pages: prev.pages.map((p) => {
              if (p.id !== activePage.id) return p;
              const prevHtml = p.documentContent?.html ?? '';
              return {
                ...p,
                elements: remaining,
                documentContent: {
                  enabled: true,
                  html:
                    prevHtml && prevHtml !== '<p><br></p>'
                      ? `${prevHtml}${inlineImgHtml}`
                      : inlineImgHtml,
                },
              };
            }),
          }));
        }
        showToast('Imagen colocada en línea con el texto.');
        return;
      }

      handleUpdateSingleElement(elementId, (el) => {
        if (!isImageElement(el)) return el;
        return {
          ...el,
          wrapMode: mode,
          anchorMode:
            mode === 'behind' || mode === 'in-front'
              ? el.anchorMode === 'inline' || !el.anchorMode
                ? 'fixed-page'
                : el.anchorMode
              : el.anchorMode === 'inline' || !el.anchorMode
                ? 'move-with-text'
                : el.anchorMode,
        };
      });
    },
    [
      activePage,
      assets,
      commitProjectChange,
      handleUpdateSingleElement,
      showToast,
      textEditingTarget,
    ]
  );

  const handleSaveCustomTextStyle = useCallback(
    async (name: string) => {
      const styleDef: TextStyleDefinition = {
        id: crypto.randomUUID(),
        name,
        tag: 'custom',
        fontFamily: activeTextFormat.fontFamily,
        fontSizePt: activeTextFormat.fontSizePt,
        color:
          activeTextFormat.color === 'transparent'
            ? '#1E293B'
            : activeTextFormat.color,
        backgroundColor:
          activeTextFormat.highlightColor !== 'transparent'
            ? activeTextFormat.highlightColor
            : undefined,
        bold: activeTextFormat.bold,
        italic: activeTextFormat.italic,
        underline: activeTextFormat.underline,
        align: activeTextFormat.align,
        lineHeight: activeTextFormat.lineHeight,
        spaceBeforePt: activeTextFormat.spaceBeforePt,
        spaceAfterPt: activeTextFormat.spaceAfterPt,
      };
      const existing = settings.customTextStyles ?? [];
      await updateAndPersistSettings({
        ...settings,
        customTextStyles: [...existing, styleDef],
      });
      showToast(`Estilo "${name}" guardado.`);
    },
    [activeTextFormat, settings, showToast, updateAndPersistSettings]
  );

  const handleSaveVersionSnapshot = useCallback(
    async (label?: string) => {
      if (!currentProject) return;
      const snap: ProjectVersionSnapshot = {
        id: crypto.randomUUID(),
        label:
          label?.trim() ||
          `Versión ${new Date().toLocaleTimeString('es-MX', {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
        createdAt: Date.now(),
        pages: JSON.parse(JSON.stringify(currentProject.pages)),
      };
      await saveProjectVersion(currentProject.id, snap);
      const updated = await listProjectVersions(currentProject.id);
      setProjectVersions(updated);
      showToast(`Versión "${snap.label}" guardada.`);
    },
    [currentProject, showToast]
  );

  const handleRestoreVersionSnapshot = useCallback(
    (snapshot: ProjectVersionSnapshot) => {
      if (!currentProject) return;
      const clonedPages: PageDocument[] = JSON.parse(
        JSON.stringify(snapshot.pages)
      );
      commitProjectChange((prev) => ({
        ...prev,
        pages: clonedPages,
        activePageId: clonedPages[0]?.id ?? prev.activePageId,
      }));
      setTextEditingTarget('none');
      setSelectedElementIds([]);
      showToast(`Versión "${snapshot.label}" restaurada.`);
    },
    [commitProjectChange, currentProject, showToast]
  );

  const handleDeleteVersionSnapshot = useCallback(
    async (id: string) => {
      if (!currentProject) return;
      await deleteProjectVersion(id);
      const updated = await listProjectVersions(currentProject.id);
      setProjectVersions(updated);
    },
    [currentProject]
  );

  const handleJumpToHeading = useCallback(
    (item: DocumentHeadingItem) => {
      commitProjectChange(
        (prev) => ({ ...prev, activePageId: item.pageId }),
        false
      );
      if (item.source === 'textbox' && item.elementId) {
        setSelectedElementIds([item.elementId]);
        setTextEditingTarget(item.elementId);
      } else {
        setSelectedElementIds([]);
        setTextEditingTarget('document');
      }
      setTimeout(() => richTextApiRef.current?.focus(), 50);
    },
    [commitProjectChange]
  );

  // Page Management
  const handleUpdatePageSettings = (
    patch: Partial<
      Pick<
        PageDocument,
        | 'title'
        | 'paperPreset'
        | 'orientation'
        | 'widthMm'
        | 'heightMm'
        | 'marginsMm'
        | 'spacingMm'
      >
    >,
    applyToAll = false
  ) => {
    if (!activePage) return;
    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (!applyToAll && p.id !== activePage.id) return p;
        const safePatch =
          applyToAll && p.id !== activePage.id
            ? { ...patch, title: p.title }
            : patch;
        return { ...p, ...safePatch };
      }),
    }));
  };

  const handleChangePaperPresetQuick = (preset: PaperPresetId) => {
    if (!activePage) return;
    if (preset === 'Personalizado') {
      handleUpdatePageSettings({ paperPreset: preset });
      setRightCollapsed(false);
      return;
    }
    const dims = getPaperDimensionsForPreset(preset, activePage.orientation);
    handleUpdatePageSettings({
      paperPreset: preset,
      widthMm: dims.widthMm,
      heightMm: dims.heightMm,
    });
  };

  const handleToggleOrientationQuick = () => {
    if (!activePage) return;
    const nextOri: PaperOrientation =
      activePage.orientation === 'vertical' ? 'horizontal' : 'vertical';
    handleUpdatePageSettings({
      orientation: nextOri,
      widthMm: activePage.heightMm,
      heightMm: activePage.widthMm,
    });
  };

  const handleAddPage = () => {
    if (!currentProject) return;
    const base = activePage ?? currentProject.pages[0];
    const newPage = createDefaultPage(currentProject.pages.length + 1, {
      preset: base?.paperPreset ?? settings.defaultPaperPreset,
      orientation: base?.orientation ?? settings.defaultOrientation,
      marginMm: base?.marginsMm.top ?? settings.defaultMarginMm,
      spacingMm: base?.spacingMm ?? settings.defaultSpacingMm,
    });
    if (base?.templateConfig) {
      newPage.templateConfig = { ...base.templateConfig };
    }
    commitProjectChange((prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
      activePageId: newPage.id,
    }));
    setSelectedElementIds([]);
  };

  const handleDuplicatePage = (pageId: string) => {
    if (!currentProject) return;
    const idx = currentProject.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return;
    const orig = currentProject.pages[idx];
    const dup: PageDocument = {
      ...orig,
      id: crypto.randomUUID(),
      title: `${orig.title} (Copia)`,
      elements: orig.elements.map((el) => ({ ...el, id: crypto.randomUUID() })),
    };
    commitProjectChange((prev) => {
      const nextPages = [...prev.pages];
      nextPages.splice(idx + 1, 0, dup);
      return {
        ...prev,
        pages: nextPages,
        activePageId: dup.id,
      };
    });
    setSelectedElementIds([]);
  };

  const handleDeletePage = (pageId: string) => {
    if (!currentProject || currentProject.pages.length <= 1) return;
    commitProjectChange((prev) => {
      const remaining = prev.pages.filter((p) => p.id !== pageId);
      return {
        ...prev,
        pages: remaining,
        activePageId:
          prev.activePageId === pageId
            ? remaining[0]?.id ?? ''
            : prev.activePageId,
      };
    });
    setSelectedElementIds([]);
  };

  const handleMovePage = (pageId: string, direction: 'up' | 'down') => {
    if (!currentProject) return;
    const idx = currentProject.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= currentProject.pages.length) return;
    commitProjectChange((prev) => {
      const next = [...prev.pages];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, pages: next };
    });
  };

  const handleTogglePagePrint = (pageId: string) => {
    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === pageId ? { ...p, selectedForPrint: !p.selectedForPrint } : p
      ),
    }));
  };

  const handleThumbnailGenerated = useCallback(
    (pageId: string, dataUrl: string) => {
      setCurrentProject((prev) => {
        if (!prev) return prev;
        const target = prev.pages.find((p) => p.id === pageId);
        if (!target || target.thumbnailDataUrl === dataUrl) return prev;
        return {
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === pageId ? { ...p, thumbnailDataUrl: dataUrl } : p
          ),
        };
      });
    },
    []
  );

  // Quick Direct PDF Export
  const handleQuickExportPdf = async () => {
    if (!currentProject) return;
    try {
      const { pdfBytes } = await generateProjectPdf(currentProject);
      const safeName = currentProject.name
        .trim()
        .replace(/[^\w\d\-áéíóúÁÉÍÓÚñÑ\s]/g, '')
        .replace(/\s+/g, '_');
      downloadBlob(
        new Blob([pdfBytes.slice()], { type: 'application/pdf' }),
        `${safeName || 'layCO_Print'}.pdf`
      );
      showToast('Documento PDF exportado.');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al exportar el archivo PDF.'
      );
    }
  };

  // Print Queue & Job Recovery
  const handleSavePrintJob = async (job: PrintJob) => {
    await savePrintJob(job);
    setJobs((prev) => {
      const exists = prev.some((j) => j.id === job.id);
      const next = exists
        ? prev.map((j) => (j.id === job.id ? job : j))
        : [job, ...prev];
      return [...next].sort((a, b) => b.updatedAt - a.updatedAt);
    });
  };

  const handleDeletePrintJob = async (jobId: string) => {
    await deletePrintJob(jobId);
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
  };

  const handleResumeJob = (job: PrintJob) => {
    const project = projects.find((p) => p.id === job.projectId);
    if (!project) {
      setErrorBanner(
        `El proyecto "${job.projectName}" ya no existe en la base de datos local.`
      );
      return;
    }
    const pendingPageIds = job.pages
      .filter((p) => !p.confirmedPrinted)
      .map((p) => p.pageId);

    setCurrentProject(project);
    setResumeJobContext(job);
    setPrintCenterPageIds(
      pendingPageIds.length > 0 ? pendingPageIds : undefined
    );
    setView('print');
  };

  // Color Palettes, Eyedropper, Bucket, Vector Pen, Flip & PNG Export Handlers
  const handleRecordRecentColor = useCallback(
    async (hex: string) => {
      const normalized = hex.toUpperCase();
      if (settings.recentColors[0] === normalized) return;
      const next = [
        normalized,
        ...settings.recentColors.filter((c) => c !== normalized),
      ].slice(0, 8);
      await updateAndPersistSettings({
        ...settings,
        recentColors: next,
      });
    },
    [settings, updateAndPersistSettings]
  );

  const handleAddFavoriteColor = useCallback(
    async (hex: string) => {
      const normalized = hex.toUpperCase();
      if (settings.favoriteColors.includes(normalized)) return;
      const next = [normalized, ...settings.favoriteColors].slice(0, 10);
      await updateAndPersistSettings({
        ...settings,
        favoriteColors: next,
      });
    },
    [settings, updateAndPersistSettings]
  );

  const handleSaveCustomPalettes = useCallback(
    async (palettes: CustomColorPalette[]) => {
      await updateAndPersistSettings({
        ...settings,
        customPalettes: palettes,
      });
    },
    [settings, updateAndPersistSettings]
  );

  const handleSelectDrawingTool = useCallback(
    (nextTool: DrawingTool) => {
      if (nextTool === 'eyedropper') {
        if (drawingTool !== 'eyedropper') {
          previousToolRef.current = {
            drawingTool,
            pendingShapeToDraw,
          };
        }
        setPendingShapeToDraw(null);
      } else {
        previousToolRef.current = null;
        if (nextTool !== 'select') {
          setPendingShapeToDraw(null);
        }
      }
      setDrawingTool(nextTool);
    },
    [drawingTool, pendingShapeToDraw]
  );

  const handlePickEyedropperColor = useCallback(
    (hex: string) => {
      const normalized = hex.toUpperCase();
      setActiveFill((prev) => ({
        ...prev,
        type: 'solid',
        color: normalized,
      }));
      setDrawingColor(normalized);
      void handleRecordRecentColor(normalized);

      const prev = previousToolRef.current;
      previousToolRef.current = null;
      if (prev) {
        setDrawingTool(prev.drawingTool);
        setPendingShapeToDraw(prev.pendingShapeToDraw);
      } else {
        setDrawingTool('select');
      }
      showToast(`Color ${normalized} capturado.`);
    },
    [handleRecordRecentColor, showToast]
  );

  const handleBucketFillElement = useCallback(
    (elementId: string) => {
      if (!activePage) return;
      const fillCopy: FillStyle = {
        ...activeFill,
        stops: activeFill.stops?.map((s) => ({ ...s })),
      };
      let applied = false;
      let modifiedTarget: PageShapeElement | PageDrawingElement | null = null;
      const nextElements = activePage.elements.map((el) => {
        if (el.id !== elementId) return el;
        if (isShapeElement(el)) {
          applied = true;
          const updated = { ...el, fill: fillCopy };
          modifiedTarget = updated;
          return updated;
        }
        if (isIconElement(el)) {
          applied = true;
          return {
            ...el,
            color: fillCopy.color,
            fill: fillCopy,
          };
        }
        if (isDrawingElement(el)) {
          applied = true;
          const updated = el.closed
            ? { ...el, fill: fillCopy }
            : { ...el, strokeColor: fillCopy.color };
          modifiedTarget = updated;
          return updated;
        }
        if (isTextElement(el)) {
          applied = true;
          return {
            ...el,
            backgroundColor:
              fillCopy.type === 'none' ? 'transparent' : fillCopy.color,
          };
        }
        return el;
      });
      if (!applied) return;
      updateActivePageElements(nextElements);
      if (modifiedTarget) {
        void persistCustomShapeOrDrawing(modifiedTarget);
      }
      if (fillCopy.type !== 'none') {
        void handleRecordRecentColor(fillCopy.color);
      }
      showToast('Relleno aplicado.');
    },
    [
      activeFill,
      activePage,
      handleRecordRecentColor,
      persistCustomShapeOrDrawing,
      showToast,
      updateActivePageElements,
    ]
  );

  const handleBucketFloodFillImage = useCallback(
    async (elementId: string, normX: number, normY: number) => {
      if (!activePage) return;
      const target = activePage.elements.find(
        (el) => el.id === elementId && isImageElement(el)
      );
      if (!target || !isImageElement(target)) return;
      try {
        const fillHex = activeFill.color || '#6D28D9';
        const newAsset = await floodFillImageAsset(
          target.assetId,
          normX,
          normY,
          fillHex,
          settings.bucketTolerance ?? 32,
          target.crop
        );
        const refreshed = await listImageAssets();
        setAssets(refreshed);
        updateActivePageElements(
          activePage.elements.map((el) =>
            el.id === elementId && isImageElement(el)
              ? { ...el, assetId: newAsset.id }
              : el
          )
        );
        void handleRecordRecentColor(fillHex);
        showToast('Área rellenada con cubeta.');
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : 'No se pudo rellenar la región de la imagen.'
        );
      }
    },
    [
      activeFill.color,
      activePage,
      handleRecordRecentColor,
      settings.bucketTolerance,
      showToast,
      updateActivePageElements,
    ]
  );

  const handleCreateVectorPath = useCallback(
    (
      nodes: VectorPathNode[],
      closed: boolean,
      bounds: {
        centerXMm: number;
        centerYMm: number;
        widthMm: number;
        heightMm: number;
      }
    ) => {
      if (!activePage || nodes.length < 2) return;
      const el: PageDrawingElement = {
        kind: 'drawing',
        id: crypto.randomUUID(),
        name: closed ? 'Trazo vectorial cerrado' : 'Trazo vectorial',
        centerXMm: bounds.centerXMm,
        centerYMm: bounds.centerYMm,
        widthMm: Math.max(4, bounds.widthMm),
        heightMm: Math.max(4, bounds.heightMm),
        angle: 0,
        opacity: 1,
        visible: true,
        points: nodes.map((n) => ({ xMm: n.xMm, yMm: n.yMm })),
        vectorNodes: nodes,
        closed,
        fill: closed
          ? {
              ...activeFill,
              stops: activeFill.stops?.map((s) => ({ ...s })),
            }
          : { type: 'none', color: activeFill.color, opacity: 1 },
        strokeColor: drawingColor,
        strokeWidthMm: drawingWidthMm,
        lineCap: 'round',
        brushStyle: 'pen',
      };
      updateActivePageElements([...activePage.elements, el]);
      void persistCustomShapeOrDrawing(el);
      setSelectedElementIds([el.id]);
      setEditingVectorElementId(el.id);
      setDrawingTool('select');
    },
    [
      activeFill,
      activePage,
      drawingColor,
      drawingWidthMm,
      persistCustomShapeOrDrawing,
      updateActivePageElements,
    ]
  );

  const handleUpdateVectorElement = useCallback(
    (
      elementId: string,
      nextNodes: VectorPathNode[],
      nextClosed: boolean,
      bounds: {
        centerXMm: number;
        centerYMm: number;
        widthMm: number;
        heightMm: number;
      }
    ) => {
      if (!activePage) return;
      let updatedTarget: PageShapeElement | PageDrawingElement | null = null;
      updateActivePageElements(
        activePage.elements.map((el) => {
          if (el.id !== elementId) return el;
          if (isDrawingElement(el)) {
            const nextEl: PageDrawingElement = {
              ...el,
              vectorNodes: nextNodes,
              closed: nextClosed,
              fill:
                nextClosed && (!el.fill || el.fill.type === 'none')
                  ? { ...activeFill, type: 'solid' as const }
                  : el.fill,
              centerXMm: bounds.centerXMm,
              centerYMm: bounds.centerYMm,
              widthMm: Math.max(4, bounds.widthMm),
              heightMm: Math.max(4, bounds.heightMm),
            };
            updatedTarget = nextEl;
            return nextEl;
          }
          if (isShapeElement(el)) {
            const nextEl: PageShapeElement = {
              ...el,
              shapeType: 'custom-path' as const,
              customNodes: nextNodes,
              closed: nextClosed,
              centerXMm: bounds.centerXMm,
              centerYMm: bounds.centerYMm,
              widthMm: Math.max(4, bounds.widthMm),
              heightMm: Math.max(4, bounds.heightMm),
            };
            updatedTarget = nextEl;
            return nextEl;
          }
          return el;
        })
      );
      if (updatedTarget) {
        void persistCustomShapeOrDrawing(updatedTarget);
      }
    },
    [
      activeFill,
      activePage,
      persistCustomShapeOrDrawing,
      updateActivePageElements,
    ]
  );

  const handleConvertDrawingToShape = useCallback(
    (elementId: string) => {
      if (!activePage) return;
      const target = activePage.elements.find((e) => e.id === elementId);
      if (!target || !isDrawingElement(target) || !target.vectorNodes?.length) {
        return;
      }
      const converted: PageShapeElement = {
        kind: 'shape',
        id: target.id,
        name: target.name.replace('Trazo', 'Forma') || 'Forma vectorial',
        shapeType: 'custom-path',
        customNodes: target.vectorNodes,
        closed: target.closed ?? true,
        centerXMm: target.centerXMm,
        centerYMm: target.centerYMm,
        widthMm: target.widthMm,
        heightMm: target.heightMm,
        angle: target.angle,
        opacity: target.opacity,
        visible: target.visible,
        flipX: target.flipX,
        flipY: target.flipY,
        fill:
          target.fill && target.fill.type !== 'none'
            ? target.fill
            : { ...activeFill },
        stroke: {
          enabled: true,
          color: target.strokeColor,
          widthMm: target.strokeWidthMm,
          style: 'solid',
          lineCap: target.lineCap ?? 'round',
        },
        anchoring: target.anchoring,
        groupId: target.groupId,
      };
      updateActivePageElements(
        activePage.elements.map((el) => (el.id === elementId ? converted : el))
      );
      void persistCustomShapeOrDrawing(converted);
      setSelectedElementIds([converted.id]);
      setEditingVectorElementId(converted.id);
      showToast('Trazo convertido en forma vectorial editable.');
    },
    [
      activeFill,
      activePage,
      persistCustomShapeOrDrawing,
      showToast,
      updateActivePageElements,
    ]
  );

  const isElementIntersectingPolygonMm = useCallback(
    (el: PageElement, poly: Array<{ xMm: number; yMm: number }>): boolean => {
      if (poly.length < 3) return false;
      const pointInPoly = (pt: { xMm: number; yMm: number }) => {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const xi = poly[i].xMm;
          const yi = poly[i].yMm;
          const xj = poly[j].xMm;
          const yj = poly[j].yMm;
          const intersect =
            yi > pt.yMm !== yj > pt.yMm &&
            pt.xMm < ((xj - xi) * (pt.yMm - yi)) / (yj - yi || 1e-9) + xi;
          if (intersect) inside = !inside;
        }
        return inside;
      };
      const hw = el.widthMm / 2;
      const hh = el.heightMm / 2;
      const testPts = [
        { xMm: el.centerXMm, yMm: el.centerYMm },
        { xMm: el.centerXMm - hw, yMm: el.centerYMm - hh },
        { xMm: el.centerXMm + hw, yMm: el.centerYMm - hh },
        { xMm: el.centerXMm + hw, yMm: el.centerYMm + hh },
        { xMm: el.centerXMm - hw, yMm: el.centerYMm + hh },
      ];
      if (testPts.some(pointInPoly)) return true;
      return poly.some(
        (p) =>
          p.xMm >= el.centerXMm - hw &&
          p.xMm <= el.centerXMm + hw &&
          p.yMm >= el.centerYMm - hh &&
          p.yMm <= el.centerYMm + hh
      );
    },
    []
  );

  const createCustomPathShapeFromPolygon = useCallback(
    (
      pointsMm: Array<{ xMm: number; yMm: number }>,
      closed: boolean,
      filled: boolean,
      label: string
    ) => {
      if (!activePage || pointsMm.length < 2) return;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of pointsMm) {
        if (p.xMm < minX) minX = p.xMm;
        if (p.xMm > maxX) maxX = p.xMm;
        if (p.yMm < minY) minY = p.yMm;
        if (p.yMm > maxY) maxY = p.yMm;
      }
      const widthMm = Math.max(4, Number((maxX - minX).toFixed(2)));
      const heightMm = Math.max(4, Number((maxY - minY).toFixed(2)));
      const centerXMm = Number(((minX + maxX) / 2).toFixed(2));
      const centerYMm = Number(((minY + maxY) / 2).toFixed(2));
      const customNodes: VectorPathNode[] = pointsMm.map((p) => ({
        xMm: Number((p.xMm - centerXMm).toFixed(2)),
        yMm: Number((p.yMm - centerYMm).toFixed(2)),
      }));
      const el: PageShapeElement = {
        kind: 'shape',
        id: crypto.randomUUID(),
        name: label,
        shapeType: 'custom-path',
        customNodes,
        closed,
        centerXMm,
        centerYMm,
        widthMm,
        heightMm,
        angle: 0,
        opacity: drawingOpacity,
        visible: true,
        fill: filled
          ? {
              ...activeFill,
              stops: activeFill.stops?.map((s) => ({ ...s })),
              opacity: drawingOpacity,
            }
          : { type: 'none', color: drawingColor, opacity: 1 },
        stroke: {
          enabled: true,
          color: drawingColor,
          widthMm: Math.max(0.5, drawingWidthMm),
          style: drawingStrokeStyle,
          lineCap: 'round',
        },
      };
      updateActivePageElements([...activePage.elements, el]);
      void persistCustomShapeOrDrawing(el);
      setSelectedElementIds([el.id]);
      setDrawingTool('select');
    },
    [
      activeFill,
      activePage,
      drawingColor,
      drawingOpacity,
      drawingStrokeStyle,
      drawingWidthMm,
      persistCustomShapeOrDrawing,
      updateActivePageElements,
    ]
  );

  const handleCompleteConnector = useCallback(
    (
      pointsMm: Array<{ xMm: number; yMm: number }>,
      closed: boolean,
      mode: ConnectorMode
    ) => {
      if (!activePage || pointsMm.length < 2) return;
      if (mode === 'selection') {
        if (pointsMm.length < 3) return;
        setActiveSelectionPolygonMm(pointsMm);
        const matchedIds = activePage.elements
          .filter(
            (el) =>
              el.visible !== false &&
              !isTextElement(el) &&
              isElementIntersectingPolygonMm(el, pointsMm)
          )
          .map((el) => el.id);
        setSelectedElementIds(matchedIds);
        showToast(
          matchedIds.length > 0
            ? `${matchedIds.length} objeto(s) seleccionados (texto excluido).`
            : 'Área marcada. Elige Mover, Cortar imagen o Rellenar.'
        );
        return;
      }
      createCustomPathShapeFromPolygon(
        pointsMm,
        mode === 'fill' ? true : closed,
        mode === 'fill',
        mode === 'fill' ? 'Conector relleno' : 'Conector contorno'
      );
      showToast(
        mode === 'fill'
          ? 'Forma de conector rellena creada.'
          : 'Conector de contorno vacío creado.'
      );
    },
    [
      activePage,
      createCustomPathShapeFromPolygon,
      isElementIntersectingPolygonMm,
      showToast,
    ]
  );

  const handleCompleteSelectionBrush = useCallback(
    (pointsMm: Array<{ xMm: number; yMm: number }>) => {
      if (!activePage || pointsMm.length < 3) return;
      setActiveSelectionPolygonMm(pointsMm);
      const matchedIds = activePage.elements
        .filter(
          (el) =>
            el.visible !== false &&
            !isTextElement(el) &&
            isElementIntersectingPolygonMm(el, pointsMm)
        )
        .map((el) => el.id);
      setSelectedElementIds(matchedIds);
      showToast(
        matchedIds.length > 0
          ? `${matchedIds.length} objeto(s) seleccionados con lazo.`
          : 'Selección libre lista para recortar o rellenar.'
      );
    },
    [activePage, isElementIntersectingPolygonMm, showToast]
  );

  const handleSelectionPolygonAction = useCallback(
    async (action: 'move-select' | 'cut-image' | 'fill') => {
      if (!activePage || !activeSelectionPolygonMm) return;
      if (action === 'move-select') {
        const matchedIds = activePage.elements
          .filter(
            (el) =>
              el.visible !== false &&
              !isTextElement(el) &&
              isElementIntersectingPolygonMm(el, activeSelectionPolygonMm)
          )
          .map((el) => el.id);
        setSelectedElementIds(matchedIds);
        setActiveSelectionPolygonMm(null);
        setDrawingTool('select');
        showToast(
          matchedIds.length > 0
            ? `${matchedIds.length} objeto(s) listos para mover.`
            : 'No se encontraron objetos editables (sin texto) dentro de la zona.'
        );
        return;
      }

      if (action === 'fill') {
        createCustomPathShapeFromPolygon(
          activeSelectionPolygonMm,
          true,
          true,
          'Área rellena'
        );
        setActiveSelectionPolygonMm(null);
        showToast('Área rellenada y guardada en Assets.');
        return;
      }

      // action === 'cut-image'
      const targetImg = [...activePage.elements]
        .reverse()
        .find(
          (el): el is PageImageElement =>
            isImageElement(el) &&
            el.visible !== false &&
            isElementIntersectingPolygonMm(el, activeSelectionPolygonMm)
        );
      if (!targetImg) {
        showToast('No hay ninguna imagen debajo de la selección para recortar.');
        return;
      }
      try {
        const result = await extractPolygonRegionFromImageAsset(
          targetImg,
          activeSelectionPolygonMm
        );
        if (!result) {
          showToast('La selección está fuera de los límites de la imagen.');
          return;
        }
        const refreshed = await listImageAssets();
        setAssets(refreshed);
        const cutEl: PageImageElement = {
          kind: 'image',
          id: crypto.randomUUID(),
          assetId: result.asset.id,
          name: `${targetImg.name} (Recorte)`,
          naturalWidthPx: result.asset.widthPx,
          naturalHeightPx: result.asset.heightPx,
          centerXMm: result.boundsMm.centerXMm,
          centerYMm: result.boundsMm.centerYMm,
          widthMm: result.boundsMm.widthMm,
          heightMm: result.boundsMm.heightMm,
          angle: targetImg.angle,
          opacity: targetImg.opacity,
          visible: true,
          lockAspectRatio: true,
          wrapMode: 'in-front',
          anchorMode: 'fixed-page',
        };
        updateActivePageElements([...activePage.elements, cutEl]);
        setSelectedElementIds([cutEl.id]);
        setActiveSelectionPolygonMm(null);
        setDrawingTool('select');
        showToast('Región recortada como imagen PNG transparente.');
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : 'No se pudo recortar la región seleccionada.'
        );
      }
    },
    [
      activePage,
      activeSelectionPolygonMm,
      createCustomPathShapeFromPolygon,
      isElementIntersectingPolygonMm,
      showToast,
      updateActivePageElements,
    ]
  );

  const handleDeleteGlobalImageAsset = useCallback(
    async (id: string) => {
      await deleteImageAsset(id);
      setAssets((prev) => prev.filter((a) => a.id !== id));
      showToast('Foto eliminada de Assets.');
    },
    [showToast]
  );

  const handleInsertCustomAsset = useCallback(
    (cAsset: SavedCustomAsset) => {
      if (!activePage) return;
      const cloned: PageShapeElement | PageDrawingElement = {
        ...JSON.parse(JSON.stringify(cAsset.element)),
        id: crypto.randomUUID(),
        centerXMm: Number((activePage.widthMm / 2).toFixed(2)),
        centerYMm: Number((activePage.heightMm / 2).toFixed(2)),
      };
      updateActivePageElements([...activePage.elements, cloned]);
      setSelectedElementIds([cloned.id]);
      setDrawingTool('select');
      showToast(`"${cAsset.name}" insertado en la hoja.`);
    },
    [activePage, showToast, updateActivePageElements]
  );

  const handleDeleteCustomAsset = useCallback(
    async (id: string) => {
      await deleteCustomAsset(id);
      setCustomAssets((prev) => prev.filter((a) => a.id !== id));
      showToast('Forma eliminada de Assets.');
    },
    [showToast]
  );

  const handleFlipSelected = useCallback(
    (axis: 'x' | 'y', targetId?: string) => {
      if (!activePage) return;
      const ids = new Set(targetId ? [targetId] : selectedElementIds);
      if (ids.size === 0) return;
      updateActivePageElements(
        activePage.elements.map((el) => {
          if (!ids.has(el.id)) return el;
          return axis === 'x'
            ? { ...el, flipX: !el.flipX }
            : { ...el, flipY: !el.flipY };
        })
      );
    },
    [activePage, selectedElementIds, updateActivePageElements]
  );

  const handleSaveElementAsImage = useCallback(
    async (el: PageElement) => {
      try {
        const blob = await exportPageElementToPngBlob(el);
        const safeName = (el.name || 'elemento')
          .trim()
          .replace(/[^\w\d\-áéíóúÁÉÍÓÚñÑ\s]/g, '')
          .replace(/\s+/g, '_');
        downloadBlob(blob, `${safeName || 'elemento'}.png`);
        showToast('Elemento exportado como imagen PNG.');
      } catch (err) {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : 'No se pudo exportar el elemento como imagen.'
        );
      }
    },
    [showToast]
  );

  // Context Menu Action Dispatcher
  const handleContextMenuAction = (action: ContextMenuAction) => {
    const target = contextMenu?.targetElement ?? null;
    const targetPage = contextMenu?.targetPage ?? activePage ?? null;
    const isMultiMenu = contextMenu?.kind === 'multi';
    const targetImageEl =
      target && isImageElement(target) ? target : selectedImageElements[0] ?? null;
    setContextMenu(null);

    switch (action) {
      case 'undo':
        handleUndo();
        break;
      case 'redo':
        handleRedo();
        break;
      case 'cut':
        handleCutSelected();
        break;
      case 'copy':
        handleCopySelected();
        break;
      case 'duplicate':
        handleDuplicateSelected();
        break;
      case 'paste':
        handlePaste();
        break;
      case 'selectAll':
      case 'selectAllPage':
        if (textEditingTarget !== 'none' && richTextApiRef.current) {
          richTextApiRef.current.selectAll();
        } else if (activePage) {
          setSelectedElementIds(
            activePage.elements
              .filter((el) => el.visible !== false)
              .map((el) => el.id)
          );
          showToast('Elementos de la página actual seleccionados.');
        }
        break;
      case 'selectAllProject':
        if (currentProject) {
          const allIds = currentProject.pages.flatMap((p) =>
            p.elements.filter((el) => el.visible !== false).map((el) => el.id)
          );
          setSelectedElementIds(allIds);
          showToast(`Proyecto completo seleccionado (${allIds.length} elementos en ${currentProject.pages.length} páginas).`);
        }
        break;
      case 'group':
        handleGroupSelected();
        break;
      case 'ungroup':
        handleUngroupSelected();
        break;
      case 'bold':
        richTextApiRef.current?.toggleBold();
        break;
      case 'italic':
        richTextApiRef.current?.toggleItalic();
        break;
      case 'underline':
        richTextApiRef.current?.toggleUnderline();
        break;
      case 'textColor':
      case 'highlightColor':
      case 'paragraphOptions':
        setRightCollapsed(false);
        break;
      case 'insertLink':
        handleOpenHyperlinkModal();
        break;
      case 'insertText':
        if (activePage) {
          if (!activePage.documentContent?.enabled) {
            handleToggleDocumentBodyMode();
          } else {
            setSelectedElementIds([]);
            setTextEditingTarget('document');
            setDrawingTool('select');
            setTimeout(() => richTextApiRef.current?.focus(), 30);
          }
        }
        break;
      case 'insertTable':
        handleInsertTable(3, 3);
        break;
      case 'crop':
        if (targetImageEl) {
          setCropTargetId(targetImageEl.id);
        }
        break;
      case 'replaceImage':
        if (targetImageEl) {
          setReplaceImageTargetId(targetImageEl.id);
          replaceImageInputRef.current?.click();
        }
        break;
      case 'wrapInline':
        if (targetImageEl) void handleChangeImageWrapMode(targetImageEl.id, 'inline');
        break;
      case 'wrapSquare':
        if (targetImageEl) void handleChangeImageWrapMode(targetImageEl.id, 'square');
        break;
      case 'wrapTight':
        if (targetImageEl) void handleChangeImageWrapMode(targetImageEl.id, 'tight');
        break;
      case 'wrapTopBottom':
        if (targetImageEl) void handleChangeImageWrapMode(targetImageEl.id, 'top-bottom');
        break;
      case 'wrapBehind':
        if (targetImageEl) void handleChangeImageWrapMode(targetImageEl.id, 'behind');
        break;
      case 'wrapInFront':
        if (targetImageEl) void handleChangeImageWrapMode(targetImageEl.id, 'in-front');
        break;
      case 'positionFixed':
        if (targetImageEl) {
          handleUpdateSingleElement(targetImageEl.id, (el) =>
            isImageElement(el) ? { ...el, anchorMode: 'fixed-page' } : el
          );
        }
        break;
      case 'positionMoveWithText':
        if (targetImageEl) {
          handleUpdateSingleElement(targetImageEl.id, (el) =>
            isImageElement(el) ? { ...el, anchorMode: 'move-with-text' } : el
          );
        }
        break;
      case 'fitMargins':
        handleSmartFitSelected('fitMargins');
        break;
      case 'fitPage':
        handleSmartFitSelected('fitPage');
        break;
      case 'openProperties':
      case 'openFormat':
      case 'openBorders':
        setRightCollapsed(false);
        break;
      case 'flipH':
        handleFlipSelected('x', isMultiMenu ? undefined : target?.id);
        break;
      case 'flipV':
        handleFlipSelected('y', isMultiMenu ? undefined : target?.id);
        break;
      case 'rotate90':
        handleRotateSelected(90);
        break;
      case 'editVectorNodes':
        if (target) {
          setSelectedElementIds([target.id]);
          setEditingVectorElementId(target.id);
        }
        break;
      case 'saveAsImage':
        if (target) {
          void handleSaveElementAsImage(target);
        } else if (selectedElements[0]) {
          void handleSaveElementAsImage(selectedElements[0]);
        }
        break;
      case 'toggleLock':
        handleToggleLockSelected(isMultiMenu ? undefined : target?.id);
        break;
      case 'alignLeft':
        handleAlignSelected('left');
        break;
      case 'alignCenterH':
        handleAlignSelected('centerH');
        break;
      case 'alignRight':
        handleAlignSelected('right');
        break;
      case 'alignTop':
        handleAlignSelected('top');
        break;
      case 'alignCenterV':
        handleAlignSelected('centerV');
        break;
      case 'alignBottom':
        handleAlignSelected('bottom');
        break;
      case 'distributeH':
        handleDistributeSelected('horizontal');
        break;
      case 'distributeV':
        handleDistributeSelected('vertical');
        break;
      case 'bringToFront':
        handleLayerAction('front', isMultiMenu ? undefined : target?.id);
        break;
      case 'bringForward':
        handleLayerAction('forward', isMultiMenu ? undefined : target?.id);
        break;
      case 'sendBackward':
        handleLayerAction('backward', isMultiMenu ? undefined : target?.id);
        break;
      case 'sendToBack':
        handleLayerAction('back', isMultiMenu ? undefined : target?.id);
        break;
      case 'syncGridSizes':
        handleSyncTemplateGroupSizes();
        break;
      case 'applyStyleToGrid':
        handleApplyImageStyleToTemplate();
        break;
      case 'fillGridCopies':
        handleDuplicateSelectedInGrid(
          activePage?.templateConfig?.columns ?? 2,
          activePage?.templateConfig?.rows ?? 3
        );
        break;
      case 'unlinkFromGrid':
        if (target?.id) {
          handleUpdateSingleElement(target.id, (el) => ({
            ...el,
            templateGroupId: undefined,
          }));
          showToast('Elemento desvinculado de la cuadrícula.');
        }
        break;
      case 'openTemplatesPanel':
        setLeftDrawerOpen(true);
        setLeftTab('elements');
        break;
      case 'delete':
        handleDeleteSelected();
        break;
      case 'addPage':
        handleAddPage();
        break;
      case 'duplicatePage':
        if (targetPage) handleDuplicatePage(targetPage.id);
        break;
      case 'movePageUp':
        if (targetPage) handleMovePage(targetPage.id, 'up');
        break;
      case 'movePageDown':
        if (targetPage) handleMovePage(targetPage.id, 'down');
        break;
      case 'togglePagePrint':
        if (targetPage) handleTogglePagePrint(targetPage.id);
        break;
      case 'deletePage':
        if (targetPage) handleDeletePage(targetPage.id);
        break;
      case 'paperSettings':
        if (targetPage && targetPage.id !== activePage?.id) {
          commitProjectChange(
            (prev) => ({ ...prev, activePageId: targetPage.id }),
            false
          );
        }
        setSelectedElementIds([]);
        setTextEditingTarget('none');
        setRightCollapsed(false);
        break;
      case 'toggleOrientation':
        if (targetPage && targetPage.id !== activePage?.id) {
          commitProjectChange(
            (prev) => ({ ...prev, activePageId: targetPage.id }),
            false
          );
        }
        handleToggleOrientationQuick();
        break;
      case 'toggleDocumentBody':
        if (targetPage && targetPage.id !== activePage?.id) {
          commitProjectChange(
            (prev) => ({ ...prev, activePageId: targetPage.id }),
            false
          );
        }
        handleToggleDocumentBodyMode();
        break;
      case 'customizeUniqueHeader': {
        const targetPg = contextMenu?.targetPage || activePage;
        if (!targetPg) break;
        const currentHeader = targetPg.customHeader || `Encabezado de ${targetPg.title}`;
        const val = prompt('Personalizar encabezado único para esta página:', currentHeader);
        if (val !== null) {
          commitProjectChange((prev) => ({
            ...prev,
            pages: prev.pages.map((p) =>
              p.id === targetPg.id ? { ...p, uniqueHeader: true, customHeader: val } : p
            ),
          }));
          showToast('Encabezado único actualizado.');
        }
        break;
      }
      case 'customizeUniqueFooter': {
        const targetPg = contextMenu?.targetPage || activePage;
        if (!targetPg) break;
        const currentFooter = targetPg.customFooter || `Página`;
        const val = prompt('Personalizar pie único para esta página:', currentFooter);
        if (val !== null) {
          commitProjectChange((prev) => ({
            ...prev,
            pages: prev.pages.map((p) =>
              p.id === targetPg.id ? { ...p, uniqueFooter: true, customFooter: val } : p
            ),
          }));
          showToast('Pie único actualizado.');
        }
        break;
      }
      case 'toggleGrid':
        void updateAndPersistSettings({
          ...settings,
          showGrid: !settings.showGrid,
        });
        break;
      case 'toggleRulers':
        void updateAndPersistSettings({
          ...settings,
          showRulers: !settings.showRulers,
        });
        break;
      case 'toggleMarginGuides':
        void updateAndPersistSettings({
          ...settings,
          showMarginGuides: !settings.showMarginGuides,
        });
        break;
      case 'zoomFull':
        zoomCommandRef.current?.('full');
        break;
      case 'zoom100':
        setZoom(1);
        break;
      case 'editText':
        if (target && isTextElement(target)) {
          setTextEditingTarget(target.id);
          setTimeout(() => richTextApiRef.current?.focus(), 40);
        }
        break;
      case 'insertTextBox':
        handleInsertTextBoxAt();
        break;
      case 'insertImage':
        fileInputRef.current?.click();
        break;
      case 'insertShape':
        setLeftDrawerOpen(true);
        setLeftTab('elements');
        break;
    }
  };

  // Helper AI Selection Tracking, Typewriter Engine & Multi-Modal Handlers
  useEffect(() => {
    if (view !== 'editor' || textEditingTarget === 'none') {
      setLiveSelectionSnapshot({ text: '', html: '' });
      return;
    }
    const syncSelection = () => {
      const snap = richTextApiRef.current?.getSelectedTextAndHtml();
      if (snap) {
        setLiveSelectionSnapshot((prev) =>
          prev.text === snap.text && prev.html === snap.html ? prev : snap
        );
      }
    };
    document.addEventListener('selectionchange', syncSelection);
    return () => document.removeEventListener('selectionchange', syncSelection);
  }, [view, textEditingTarget]);

  const htmlToPlainText = useCallback((rawHtml: string): string => {
    const tmp = document.createElement('div');
    tmp.innerHTML = rawHtml || '';
    return (tmp.textContent ?? '').replace(/\s+/g, ' ').trim();
  }, []);

  const helperSelectionContext = useMemo<HelperSelectionContext>(() => {
    if (!activePage) return { mode: 'none' };

    if (textEditingTarget !== 'none') {
      const box =
        textEditingTarget === 'document'
          ? null
          : activePage.elements.find(
              (el) => el.id === textEditingTarget && isTextElement(el)
            );
      const fullHtml =
        textEditingTarget === 'document'
          ? activePage.documentContent?.html ?? ''
          : box && isTextElement(box)
            ? box.html
            : '';

      if (liveSelectionSnapshot.text.trim().length > 0) {
        return {
          mode: 'text-selection',
          elementId:
            textEditingTarget === 'document' ? undefined : textEditingTarget,
          elementName:
            textEditingTarget === 'document'
              ? 'Cuerpo del documento'
              : box?.name ?? 'Cuadro de texto',
          selectedText: liveSelectionSnapshot.text,
          selectedHtml: liveSelectionSnapshot.html,
          fullTargetHtml: fullHtml,
        };
      }

      if (textEditingTarget === 'document') {
        return {
          mode: 'document',
          elementName: 'Cuerpo del documento',
          fullTargetHtml: fullHtml,
        };
      }

      if (box && isTextElement(box)) {
        return {
          mode: 'textbox',
          elementId: box.id,
          elementName: box.name,
          fullTargetHtml: box.html,
        };
      }
    }

    if (selectedElements.length > 0) {
      const first = selectedElements[0];
      if (isTextElement(first)) {
        return {
          mode: 'textbox',
          elementId: first.id,
          elementName: first.name,
          fullTargetHtml: first.html,
        };
      }
      return {
        mode: 'shape',
        elementId: first.id,
        elementName: first.name,
      };
    }

    if (
      activePage.documentContent?.enabled &&
      htmlToPlainText(activePage.documentContent.html).length > 0
    ) {
      return {
        mode: 'document',
        elementName: 'Cuerpo del documento',
        fullTargetHtml: activePage.documentContent.html,
      };
    }

    return { mode: 'none' };
  }, [activePage, htmlToPlainText, liveSelectionSnapshot, selectedElements, textEditingTarget]);

  const applyHelperHtmlToPage = useCallback(
    (
      pageId: string,
      targetKind: 'selection' | 'textbox' | 'document' | 'layers',
      targetElementId: string | undefined,
      htmlToApply: string,
      stylePatch?: HelperStylePatch
    ) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          pages: prev.pages.map((p) => {
            if (p.id !== pageId) return p;
            if (targetElementId && targetKind === 'textbox') {
              return {
                ...p,
                elements: p.elements.map((el) => {
                  if (el.id !== targetElementId || !isTextElement(el)) return el;
                  const nextEl: PageTextElement = { ...el, html: htmlToApply };
                  if (stylePatch) {
                    if (stylePatch.backgroundColor) {
                      nextEl.backgroundColor = stylePatch.backgroundColor;
                    }
                    if (
                      stylePatch.borderColor ||
                      typeof stylePatch.borderWidthMm === 'number'
                    ) {
                      nextEl.border = {
                        enabled: true,
                        color:
                          stylePatch.borderColor ||
                          el.border?.color ||
                          '#6D28D9',
                        widthMm:
                          typeof stylePatch.borderWidthMm === 'number'
                            ? stylePatch.borderWidthMm
                            : el.border?.widthMm || 0.5,
                        style: el.border?.style || 'solid',
                      };
                    }
                    if (typeof stylePatch.cornerRadiusMm === 'number') {
                      nextEl.cornerRadiusMm = stylePatch.cornerRadiusMm;
                    }
                  }
                  return nextEl;
                }),
              };
            }
            return {
              ...p,
              documentContent: {
                enabled: true,
                html: htmlToApply || '<p><br></p>',
              },
            };
          }),
        }),
        false
      );
    },
    [commitProjectChange]
  );

  const composeHelperFinalHtml = useCallback(
    (pending: HelperPendingEdit, partialFragmentHtml: string): string => {
      if (pending.targetKind !== 'selection') {
        return partialFragmentHtml;
      }
      const baseFull =
        pending.selectionContainer &&
        pending.selectionContainer !== 'document'
          ? pending.originalTextBoxHtml ?? ''
          : pending.originalDocumentHtml ?? '';
      const selHtml = pending.originalSelectedHtml || '';
      if (selHtml && baseFull.includes(selHtml)) {
        return baseFull.replace(selHtml, partialFragmentHtml);
      }
      const selPlain = htmlToPlainText(selHtml);
      if (selPlain && baseFull.includes(selPlain)) {
        return baseFull.replace(selPlain, partialFragmentHtml);
      }
      return partialFragmentHtml;
    },
    [htmlToPlainText]
  );

  // Progressive typewriter & layer-by-layer animation loop for Helper edits
  useEffect(() => {
    if (!helperPendingEdit || !helperPendingEdit.isAnimating) return;

    if (helperPendingEdit.targetKind === 'layers') {
      const totalLayers = helperPendingEdit.addedLayers?.length ?? 0;
      const timer = window.setInterval(() => {
        setHelperPendingEdit((prev) => {
          if (!prev || !prev.isAnimating || prev.targetKind !== 'layers') {
            return prev;
          }
          const nextCount = Math.min(
            totalLayers,
            (prev.revealedLayersCount ?? 0) + 1
          );
          const nextLayers = (prev.addedLayers ?? []).slice(0, nextCount);
          const baseSnapshot = prev.originalElementsSnapshot ?? [];
          commitProjectChange(
            (proj) => ({
              ...proj,
              pages: proj.pages.map((pg) =>
                pg.id === prev.pageId
                  ? { ...pg, elements: [...baseSnapshot, ...nextLayers] }
                  : pg
              ),
            }),
            false
          );
          const done = nextCount >= totalLayers;
          return {
            ...prev,
            revealedLayersCount: nextCount,
            isAnimating: !done,
          };
        });
      }, 220);
      return () => window.clearInterval(timer);
    }

    const timer = window.setInterval(() => {
      setHelperPendingEdit((prev) => {
        if (!prev || !prev.isAnimating || prev.targetKind === 'layers') {
          return prev;
        }
        const fullTarget = prev.targetHtml || '';
        const step = Math.max(2, Math.ceil(prev.totalChars / 72));
        const nextChars = Math.min(prev.totalChars, prev.revealedChars + step);
        const partial = sliceHtmlByVisibleChars(fullTarget, nextChars);
        const composed = composeHelperFinalHtml(prev, partial);
        const isDone = nextChars >= prev.totalChars;
        const applyKind =
          prev.targetKind === 'selection'
            ? prev.selectionContainer && prev.selectionContainer !== 'document'
              ? 'textbox'
              : 'document'
            : prev.targetKind;
        const applyElId =
          prev.targetKind === 'selection' &&
          prev.selectionContainer &&
          prev.selectionContainer !== 'document'
            ? prev.selectionContainer
            : prev.targetElementId;

        applyHelperHtmlToPage(
          prev.pageId,
          applyKind,
          applyElId,
          composed,
          isDone ? prev.targetStylePatch : undefined
        );

        return {
          ...prev,
          revealedChars: nextChars,
          isAnimating: !isDone,
        };
      });
    }, 28);

    return () => window.clearInterval(timer);
  }, [
    helperPendingEdit?.id,
    helperPendingEdit?.isAnimating,
    applyHelperHtmlToPage,
    commitProjectChange,
    composeHelperFinalHtml,
  ]);

  const handleHelperAccelerate = useCallback(() => {
    setHelperPendingEdit((prev) => {
      if (!prev) return prev;
      if (prev.targetKind === 'layers') {
        const allLayers = prev.addedLayers ?? [];
        const baseSnapshot = prev.originalElementsSnapshot ?? [];
        commitProjectChange(
          (proj) => ({
            ...proj,
            pages: proj.pages.map((pg) =>
              pg.id === prev.pageId
                ? { ...pg, elements: [...baseSnapshot, ...allLayers] }
                : pg
            ),
          }),
          false
        );
        return {
          ...prev,
          revealedLayersCount: allLayers.length,
          isAnimating: false,
        };
      }

      const composed = composeHelperFinalHtml(prev, prev.targetHtml || '');
      const applyKind =
        prev.targetKind === 'selection'
          ? prev.selectionContainer && prev.selectionContainer !== 'document'
            ? 'textbox'
            : 'document'
          : prev.targetKind;
      const applyElId =
        prev.targetKind === 'selection' &&
        prev.selectionContainer &&
        prev.selectionContainer !== 'document'
          ? prev.selectionContainer
          : prev.targetElementId;

      applyHelperHtmlToPage(
        prev.pageId,
        applyKind,
        applyElId,
        composed,
        prev.targetStylePatch
      );
      return {
        ...prev,
        revealedChars: prev.totalChars,
        isAnimating: false,
      };
    });
  }, [applyHelperHtmlToPage, commitProjectChange, composeHelperFinalHtml]);

  const handleHelperFinalize = useCallback(() => {
    if (!helperPendingEdit || !currentProject) {
      setHelperPendingEdit(null);
      return;
    }
    const pending = helperPendingEdit;

    // Build pre-AI project snapshot for single-step Undo
    const preAiSnapshot: PrintProject = {
      ...currentProject,
      pages: currentProject.pages.map((pg) => {
        if (pg.id !== pending.pageId) return pg;
        if (pending.targetKind === 'layers') {
          return {
            ...pg,
            elements: pending.originalElementsSnapshot ?? pg.elements,
          };
        }
        if (
          pending.targetElementId &&
          (pending.targetKind === 'textbox' ||
            (pending.targetKind === 'selection' &&
              pending.selectionContainer &&
              pending.selectionContainer !== 'document'))
        ) {
          const elId =
            pending.targetKind === 'textbox'
              ? pending.targetElementId
              : pending.selectionContainer;
          return {
            ...pg,
            elements: pg.elements.map((el) =>
              el.id === elId && isTextElement(el)
                ? pending.originalElementSnapshot ?? {
                    ...el,
                    html: pending.originalTextBoxHtml ?? el.html,
                  }
                : el
            ),
          };
        }
        return {
          ...pg,
          documentContent: {
            enabled: pg.documentContent?.enabled ?? true,
            html: pending.originalDocumentHtml ?? '<p><br></p>',
          },
        };
      }),
    };
    setHistoryPast((past) => [...past.slice(-34), preAiSnapshot]);
    setHistoryFuture([]);

    // Ensure final completed state is applied
    if (pending.isAnimating) {
      if (pending.targetKind === 'layers') {
        const allLayers = pending.addedLayers ?? [];
        const baseSnapshot = pending.originalElementsSnapshot ?? [];
        commitProjectChange(
          (proj) => ({
            ...proj,
            pages: proj.pages.map((pg) =>
              pg.id === pending.pageId
                ? { ...pg, elements: [...baseSnapshot, ...allLayers] }
                : pg
            ),
          }),
          false
        );
      } else {
        const composed = composeHelperFinalHtml(
          pending,
          pending.targetHtml || ''
        );
        const applyKind =
          pending.targetKind === 'selection'
            ? pending.selectionContainer &&
              pending.selectionContainer !== 'document'
              ? 'textbox'
              : 'document'
            : pending.targetKind;
        const applyElId =
          pending.targetKind === 'selection' &&
          pending.selectionContainer &&
          pending.selectionContainer !== 'document'
            ? pending.selectionContainer
            : pending.targetElementId;
        applyHelperHtmlToPage(
          pending.pageId,
          applyKind,
          applyElId,
          composed,
          pending.targetStylePatch
        );
      }
    }

    setHelperPendingEdit(null);
    showToast('Cambio de Helper finalizado.');
  }, [
    applyHelperHtmlToPage,
    commitProjectChange,
    composeHelperFinalHtml,
    currentProject,
    helperPendingEdit,
    showToast,
  ]);

  const handleHelperDiscard = useCallback(() => {
    if (!helperPendingEdit) return;
    const pending = helperPendingEdit;
    commitProjectChange(
      (proj) => ({
        ...proj,
        pages: proj.pages.map((pg) => {
          if (pg.id !== pending.pageId) return pg;
          if (pending.targetKind === 'layers') {
            return {
              ...pg,
              elements: pending.originalElementsSnapshot ?? pg.elements,
            };
          }
          if (
            pending.targetKind === 'textbox' ||
            (pending.targetKind === 'selection' &&
              pending.selectionContainer &&
              pending.selectionContainer !== 'document')
          ) {
            const elId =
              pending.targetKind === 'textbox'
                ? pending.targetElementId
                : pending.selectionContainer;
            return {
              ...pg,
              elements: pg.elements.map((el) =>
                el.id === elId && isTextElement(el)
                  ? pending.originalElementSnapshot ?? {
                      ...el,
                      html: pending.originalTextBoxHtml ?? el.html,
                    }
                  : el
              ),
            };
          }
          return {
            ...pg,
            documentContent: {
              enabled: true,
              html: pending.originalDocumentHtml ?? '<p><br></p>',
            },
          };
        }),
      }),
      false
    );
    setHelperPendingEdit(null);
    showToast('Edición de Helper descartada.');
  }, [commitProjectChange, helperPendingEdit, showToast]);

  const computeHighlightBoundsMm = useCallback(
    (
      page: PageDocument,
      targetKind: 'selection' | 'textbox' | 'document' | 'layers',
      targetElId?: string,
      addedLayers?: PageElement[]
    ) => {
      if (targetKind === 'layers' && addedLayers && addedLayers.length > 0) {
        let minX = page.widthMm;
        let minY = page.heightMm;
        let maxX = 0;
        let maxY = 0;
        for (const el of addedLayers) {
          minX = Math.min(minX, el.centerXMm - el.widthMm / 2);
          minY = Math.min(minY, el.centerYMm - el.heightMm / 2);
          maxX = Math.max(maxX, el.centerXMm + el.widthMm / 2);
          maxY = Math.max(maxY, el.centerYMm + el.heightMm / 2);
        }
        return {
          leftMm: Math.max(2, minX),
          topMm: Math.max(2, minY),
          widthMm: Math.max(30, Math.min(page.widthMm - 4, maxX - minX)),
          heightMm: Math.max(20, Math.min(page.heightMm - 4, maxY - minY)),
        };
      }
      if (targetElId) {
        const el = page.elements.find((x) => x.id === targetElId);
        if (el) {
          return {
            leftMm: Math.max(2, el.centerXMm - el.widthMm / 2),
            topMm: Math.max(2, el.centerYMm - el.heightMm / 2),
            widthMm: Math.max(20, el.widthMm),
            heightMm: Math.max(14, el.heightMm),
          };
        }
      }
      return {
        leftMm: page.marginsMm.left,
        topMm: page.marginsMm.top,
        widthMm: Math.max(
          30,
          page.widthMm - page.marginsMm.left - page.marginsMm.right
        ),
        heightMm: Math.max(
          30,
          page.heightMm - page.marginsMm.top - page.marginsMm.bottom
        ),
      };
    },
    []
  );

  const handleSendHelperPrompt = useCallback(
    async (
      prompt: string,
      refinement?: { pending: HelperPendingEdit; note: string },
      modeOverride?: HelperChatMode
    ) => {
      if (!activePage || helperBusy) return;
      const trimmed = (refinement ? refinement.note : prompt).trim();
      if (!trimmed) return;
      const effectiveChatMode = modeOverride ?? helperChatMode;

      // Auto-commit any prior unfinalized edit if user starts an unrelated prompt
      if (!refinement && helperPendingEdit) {
        handleHelperFinalize();
      }

      const userMsg: HelperChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        text: refinement ? `Ajuste pedido: ${trimmed}` : trimmed,
        createdAt: Date.now(),
        chatMode: effectiveChatMode,
      };
      setHelperMessages((prev) => [...prev, userMsg]);
      setHelperBusy(true);

      try {
        const activeCtx: HelperSelectionContext = refinement
          ? {
              mode:
                refinement.pending.targetKind === 'selection'
                  ? 'text-selection'
                  : refinement.pending.targetKind === 'textbox'
                    ? 'textbox'
                    : 'document',
              elementId: refinement.pending.targetElementId,
              selectedHtml: refinement.pending.originalSelectedHtml,
              selectedText: refinement.pending.originalSelectedHtml
                ? htmlToPlainText(refinement.pending.originalSelectedHtml)
                : undefined,
              fullTargetHtml:
                refinement.pending.targetElementId &&
                refinement.pending.targetKind !== 'document'
                  ? refinement.pending.originalTextBoxHtml
                  : refinement.pending.originalDocumentHtml,
            }
          : helperSelectionContext;

        const resp = await fetch('/api/helper/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            chatMode: effectiveChatMode,
            changelogSummary: CHANGELOG_KNOWLEDGE_SUMMARY,
            selectionContext: activeCtx,
            documentContext: {
              pageTitle: activePage.title,
              paperSummary: `${activePage.paperPreset} ${activePage.orientation} (${activePage.widthMm}x${activePage.heightMm}mm)`,
              documentPlainText: htmlToPlainText(
                activePage.documentContent?.html ?? ''
              ).slice(0, 2500),
              elementCount: activePage.elements.length,
            },
            history: helperMessages.slice(-6).map((m) => ({
              role: m.role,
              text: m.text,
            })),
            previousPlan: refinement?.pending.previousPlan,
            refinementNote: refinement?.note,
          }),
        });

        const data = (await resp.json()) as {
          error?: string;
          reply?: string;
          planSummary?: string;
          hasEdit?: boolean;
          editTarget?: string;
          updatedHtml?: string;
          elementStylePatch?: HelperStylePatch;
        };

        if (!resp.ok) {
          throw new Error(data.error || 'Helper no pudo procesar tu solicitud.');
        }

        const assistantMsg: HelperChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          text:
            data.reply ||
            (data.hasEdit
              ? 'Listo, estoy aplicando la mejora en tu hoja.'
              : 'He revisado tu documento.'),
          createdAt: Date.now(),
          planSummary: data.planSummary,
          chatMode: effectiveChatMode,
        };
        setHelperMessages((prev) => [...prev, assistantMsg]);

        if (data.hasEdit && data.updatedHtml && data.updatedHtml.trim()) {
          const updatedHtml = data.updatedHtml.trim();

          if (refinement) {
            const totalChars = Math.max(1, countVisibleHtmlChars(updatedHtml));
            setHelperPendingEdit({
              ...refinement.pending,
              id: crypto.randomUUID(),
              targetHtml: updatedHtml,
              targetStylePatch:
                data.elementStylePatch ?? refinement.pending.targetStylePatch,
              totalChars,
              revealedChars: 0,
              isAnimating: true,
              previousPlan:
                data.planSummary || refinement.pending.previousPlan,
              userPrompt: trimmed,
            });
            return;
          }

          let targetKind: 'selection' | 'textbox' | 'document' = 'document';
          let targetElementId: string | undefined;
          let selectionContainer: 'document' | string | undefined;
          let originalSelectedHtml: string | undefined;

          if (
            activeCtx.mode === 'text-selection' &&
            activeCtx.selectedHtml &&
            data.editTarget === 'selection'
          ) {
            targetKind = 'selection';
            selectionContainer = activeCtx.elementId || 'document';
            targetElementId = activeCtx.elementId;
            originalSelectedHtml = activeCtx.selectedHtml;
          } else if (
            (activeCtx.mode === 'textbox' ||
              (activeCtx.mode === 'text-selection' && activeCtx.elementId)) &&
            activeCtx.elementId
          ) {
            targetKind = 'textbox';
            targetElementId = activeCtx.elementId;
          } else {
            targetKind = 'document';
          }

          const targetBox = targetElementId
            ? activePage.elements.find(
                (el) => el.id === targetElementId && isTextElement(el)
              )
            : undefined;
          const totalChars = Math.max(1, countVisibleHtmlChars(updatedHtml));

          setHelperPendingEdit({
            id: crypto.randomUUID(),
            pageId: activePage.id,
            targetKind,
            selectionContainer,
            targetElementId,
            originalDocumentHtml: activePage.documentContent?.html ?? '<p><br></p>',
            originalSelectedHtml,
            originalTextBoxHtml:
              targetBox && isTextElement(targetBox) ? targetBox.html : undefined,
            originalElementSnapshot: targetBox ? { ...targetBox } : undefined,
            targetHtml: updatedHtml,
            targetStylePatch: data.elementStylePatch,
            totalChars,
            revealedChars: 0,
            isAnimating: true,
            previousPlan: data.planSummary || assistantMsg.text,
            userPrompt: trimmed,
            highlightBoundsMm: computeHighlightBoundsMm(
              activePage,
              targetKind,
              targetElementId
            ),
          });
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo conectar con Helper.';
        setHelperMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            text: `Aviso: ${msg}`,
            createdAt: Date.now(),
            chatMode: effectiveChatMode,
          },
        ]);
      } finally {
        setHelperBusy(false);
      }
    },
    [
      activePage,
      computeHighlightBoundsMm,
      handleHelperFinalize,
      helperBusy,
      helperChatMode,
      helperMessages,
      helperPendingEdit,
      helperSelectionContext,
      htmlToPlainText,
    ]
  );

  const handleHelperRequestChanges = useCallback(
    async (refinementNote: string) => {
      if (!helperPendingEdit) return;
      setHelperOpen(true);
      setHelperSection('chat');
      await handleSendHelperPrompt(refinementNote, {
        pending: helperPendingEdit,
        note: refinementNote,
      });
    },
    [handleSendHelperPrompt, helperPendingEdit]
  );

  const handleHelperInsertTranscription = useCallback(
    (transcriptText: string) => {
      if (!activePage || !transcriptText.trim()) return;
      if (helperPendingEdit) {
        handleHelperFinalize();
      }
      const paragraphs = transcriptText
        .split(/\n{2,}|\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map(
          (line) =>
            `<p><span style="font-family: Arial, sans-serif; font-size: 20pt; color: #000000;">${line
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')}</span></p>`
        )
        .join('');

      const existingHtml = activePage.documentContent?.html ?? '';
      const hasExisting = htmlToPlainText(existingHtml).length > 0;
      const targetHtml = hasExisting
        ? `${existingHtml}${paragraphs}`
        : paragraphs;

      setHelperPendingEdit({
        id: crypto.randomUUID(),
        pageId: activePage.id,
        targetKind: 'document',
        originalDocumentHtml: existingHtml || '<p><br></p>',
        targetHtml,
        totalChars: Math.max(1, countVisibleHtmlChars(targetHtml)),
        revealedChars: 0,
        isAnimating: true,
        previousPlan: 'Insertar transcripción de audio formateada en Arial 20pt.',
        userPrompt: 'Transcripción de audio',
        highlightBoundsMm: computeHighlightBoundsMm(activePage, 'document'),
      });
      setHelperSection('chat');
      showToast('Insertando transcripción en la hoja...');
    },
    [
      activePage,
      computeHighlightBoundsMm,
      handleHelperFinalize,
      helperPendingEdit,
      htmlToPlainText,
      showToast,
    ]
  );

  const handleHelperApplyVisionLayers = useCallback(
    (layers: HelperVisionLayerDto[], summary: string) => {
      if (!activePage || layers.length === 0) return;
      if (helperPendingEdit) {
        handleHelperFinalize();
      }

      const validShapeSet = new Set<ShapeKind>([
        'rect',
        'rounded-rect',
        'circle',
        'ellipse',
        'line',
        'banner',
      ]);

      const builtLayers: PageElement[] = layers.map((layer, idx) => {
        const wMm = Math.max(
          4,
          Math.min(activePage.widthMm, (layer.wPct / 100) * activePage.widthMm)
        );
        const hMm = Math.max(
          3,
          Math.min(activePage.heightMm, (layer.hPct / 100) * activePage.heightMm)
        );
        const leftMm = Math.max(
          0,
          Math.min(
            activePage.widthMm - wMm,
            (layer.xPct / 100) * activePage.widthMm
          )
        );
        const topMm = Math.max(
          0,
          Math.min(
            activePage.heightMm - hMm,
            (layer.yPct / 100) * activePage.heightMm
          )
        );
        const centerXMm = Number((leftMm + wMm / 2).toFixed(2));
        const centerYMm = Number((topMm + hMm / 2).toFixed(2));

        if (layer.kind === 'shape') {
          const shapeType: ShapeKind =
            layer.shapeType && validShapeSet.has(layer.shapeType as ShapeKind)
              ? (layer.shapeType as ShapeKind)
              : 'rect';
          const shapeEl: PageShapeElement = {
            kind: 'shape',
            id: crypto.randomUUID(),
            name: layer.name || `Forma IA ${idx + 1}`,
            shapeType,
            centerXMm,
            centerYMm,
            widthMm: Number(wMm.toFixed(2)),
            heightMm: Number(hMm.toFixed(2)),
            angle: 0,
            opacity: typeof layer.opacity === 'number' ? layer.opacity : 1,
            visible: true,
            fill: {
              type: layer.fillColor === 'transparent' ? 'none' : 'solid',
              color: layer.fillColor && layer.fillColor !== 'transparent'
                ? layer.fillColor
                : '#EDE9FE',
              opacity: 1,
            },
            stroke: {
              enabled: Boolean(layer.strokeColor),
              color: layer.strokeColor || '#6D28D9',
              widthMm:
                typeof layer.strokeWidthMm === 'number'
                  ? layer.strokeWidthMm
                  : 0.4,
              style: 'solid',
            },
            cornerRadiusMm:
              typeof layer.cornerRadiusMm === 'number'
                ? layer.cornerRadiusMm
                : shapeType === 'rounded-rect'
                  ? 3
                  : 0,
          };
          return shapeEl;
        }

        const fontFamily = layer.fontFamily || 'Arial, sans-serif';
        const fontSizePt = Math.max(7, Math.min(96, layer.fontSizePt || 14));
        const color = layer.color || '#000000';
        const align = layer.align || 'left';
        const safeText = (layer.text || layer.name || 'Texto')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\r?\n/g, '<br>');
        const innerText = `${layer.bold ? '<strong>' : ''}${layer.italic ? '<em>' : ''}${safeText}${layer.italic ? '</em>' : ''}${layer.bold ? '</strong>' : ''}`;
        const html = `<p style="text-align: ${align};"><span style="font-family: ${fontFamily}; font-size: ${fontSizePt}pt; color: ${color};">${innerText}</span></p>`;

        const textEl: PageTextElement = {
          kind: 'text',
          id: crypto.randomUUID(),
          name: layer.name || `Texto IA ${idx + 1}`,
          centerXMm,
          centerYMm,
          widthMm: Number(wMm.toFixed(2)),
          heightMm: Number(hMm.toFixed(2)),
          angle: 0,
          opacity: typeof layer.opacity === 'number' ? layer.opacity : 1,
          visible: true,
          html,
          backgroundColor: layer.backgroundColor || 'transparent',
          border: {
            enabled: false,
            color: '#94A3B8',
            widthMm: 0.3,
            style: 'solid',
          },
          cornerRadiusMm: 0,
          paddingMm: 1.5,
          verticalAlign: 'top',
        };
        return textEl;
      });

      setHelperPendingEdit({
        id: crypto.randomUUID(),
        pageId: activePage.id,
        targetKind: 'layers',
        originalElementsSnapshot: [...activePage.elements],
        addedLayers: builtLayers,
        revealedLayersCount: 0,
        totalChars: builtLayers.length,
        revealedChars: 0,
        isAnimating: true,
        previousPlan: summary,
        userPrompt: 'Imagen a documento editable por capas',
        highlightBoundsMm: computeHighlightBoundsMm(
          activePage,
          'layers',
          undefined,
          builtLayers
        ),
      });
      setHelperMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: `Reconstrucción iniciada (${builtLayers.length} capas editables): ${summary}`,
          createdAt: Date.now(),
          planSummary: summary,
        },
      ]);
      showToast(`Construyendo ${builtLayers.length} capas editables...`);
    },
    [
      activePage,
      computeHighlightBoundsMm,
      handleHelperFinalize,
      helperPendingEdit,
      showToast,
    ]
  );

  const handleHelperApplyFontRecommendation = useCallback(
    (opts: { fontFamily?: string; fontSizePt?: number; color?: string }) => {
      if (!activePage) return;
      const applyToCurrentEditor = () => {
        const api = richTextApiRef.current;
        if (!api) return;
        const snap = api.getSelectedTextAndHtml();
        if (!snap.text.trim()) {
          api.selectAll();
        }
        if (opts.fontFamily) api.setFontFamily(opts.fontFamily);
        if (opts.fontSizePt) api.setFontSizePt(opts.fontSizePt);
        if (opts.color) api.setTextColor(opts.color);
        showToast('Recomendación tipográfica aplicada.');
      };

      if (textEditingTarget !== 'none' && richTextApiRef.current) {
        applyToCurrentEditor();
        return;
      }

      const firstSelectedText = selectedElements.find(isTextElement);
      if (firstSelectedText) {
        setTextEditingTarget(firstSelectedText.id);
        setTimeout(applyToCurrentEditor, 60);
        return;
      }

      if (activePage.documentContent?.enabled) {
        setTextEditingTarget('document');
        setTimeout(applyToCurrentEditor, 60);
      } else {
        showToast('Abre o selecciona un cuadro de texto o el documento para aplicar el estilo.');
      }
    },
    [activePage, selectedElements, showToast, textEditingTarget]
  );

  // Native Paste Listener for system clipboard image blobs when pasting with Ctrl+V
  useEffect(() => {
    if (
      view !== 'editor' ||
      cropTargetId ||
      urlModalOpen ||
      findReplaceOpen
    ) {
      return;
    }

    const onWindowPaste = async (e: ClipboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        targetEl?.isContentEditable
      ) {
        return;
      }

      const items = Array.from(e.clipboardData?.items ?? []);
      const imgItems = items.filter((it) => it.type.startsWith('image/'));
      if (imgItems.length === 0) return;

      e.preventDefault();
      const imported: ImageAsset[] = [];
      for (const item of imgItems) {
        const blob = item.getAsFile();
        if (blob) {
          try {
            const ext =
              blob.type === 'image/png'
                ? 'png'
                : blob.type === 'image/webp'
                  ? 'webp'
                  : 'jpg';
            const asset = await importImageBlob(
              blob,
              `Pegado_${new Date().toLocaleTimeString('es-MX').replace(/:/g, '-')}.${ext}`,
              blob.type
            );
            imported.push(asset);
          } catch {
            // Skip invalid blob
          }
        }
      }
      if (imported.length > 0) {
        const refreshed = await listImageAssets();
        setAssets(refreshed);
        insertAssetsIntoProject(imported);
      }
    };

    window.addEventListener('paste', onWindowPaste);
    return () => window.removeEventListener('paste', onWindowPaste);
  }, [
    view,
    cropTargetId,
    urlModalOpen,
    findReplaceOpen,
    insertAssetsIntoProject,
  ]);

  // Keyboard shortcuts inside Editor
  useEffect(() => {
    if (
      view !== 'editor' ||
      cropTargetId ||
      urlModalOpen ||
      findReplaceOpen
    ) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'f') {
        e.preventDefault();
        setFindReplaceOpen(true);
        return;
      }
      if (mod && key === 's') {
        e.preventDefault();
        handleSaveNow();
        return;
      }
      if (mod && key === 'p') {
        e.preventDefault();
        if (currentProject) {
          setResumeJobContext(null);
          setPrintCenterPageIds(undefined);
          setView('print');
        }
        return;
      }

      // While actively typing inside RichTextSurface, let native text editing keys work
      if (targetEl?.isContentEditable || textEditingTarget !== 'none') {
        if (e.key === 'Escape') {
          setTextEditingTarget('none');
        }
        return;
      }

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (mod && key === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (mod && key === 'c') {
        e.preventDefault();
        handleCopySelected();
      } else if (mod && key === 'x') {
        e.preventDefault();
        handleCutSelected();
      } else if (mod && key === 'v') {
        if (clipboardElements.length > 0) {
          e.preventDefault();
          handlePaste();
        }
      } else if (mod && key === 'a') {
        if (activePage) {
          e.preventDefault();
          setSelectedElementIds(
            activePage.elements
              .filter((el) => el.visible !== false)
              .map((el) => el.id)
          );
        }
      } else if (mod && key === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (mod && key === 'g') {
        e.preventDefault();
        if (e.shiftKey) handleUngroupSelected();
        else handleGroupSelected();
      } else if (
        (e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight') &&
        selectedElementIds.length > 0
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        if (e.key === 'ArrowUp') handleNudgeSelected(0, -step);
        if (e.key === 'ArrowDown') handleNudgeSelected(0, step);
        if (e.key === 'ArrowLeft') handleNudgeSelected(-step, 0);
        if (e.key === 'ArrowRight') handleNudgeSelected(step, 0);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (e.key === 'Escape') {
        if (contextMenu) {
          setContextMenu(null);
        } else if (pendingShapeToDraw) {
          setPendingShapeToDraw(null);
        } else if (editingVectorElementId) {
          setEditingVectorElementId(null);
        } else if (drawingTool !== 'select') {
          handleSelectDrawingTool('select');
        } else {
          setSelectedElementIds([]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    cropTargetId,
    urlModalOpen,
    linkModalOpen,
    importSelectorOpen,
    findReplaceOpen,
    textEditingTarget,
    activePage,
    currentProject,
    clipboardElements.length,
    selectedElementIds,
    contextMenu,
    drawingTool,
    pendingShapeToDraw,
    editingVectorElementId,
    handleSelectDrawingTool,
    handleUndo,
    handleRedo,
    handleCopySelected,
    handleCutSelected,
    handlePaste,
    handleSaveNow,
    handleDuplicateSelected,
    handleGroupSelected,
    handleUngroupSelected,
    handleNudgeSelected,
    handleDeleteSelected,
  ]);

  if (!isLoaded) {
    return (
      <div className="h-screen w-screen bg-[#F3F4F6] dark:bg-slate-950 flex items-center justify-center text-sm text-slate-600 dark:text-slate-300">
        Cargando espacio de trabajo local de layCO Print App...
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F7F7FC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Hidden Multi-Image File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) handleImportImageFiles(files);
          e.target.value = '';
        }}
      />

      {/* Hidden Document / Word / PDF / TXT / Image Input */}
      <input
        ref={documentInputRef}
        type="file"
        multiple
        accept=".docx,.pdf,.txt,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) handleImportDocumentFiles(files);
          e.target.value = '';
        }}
      />

      {/* Hidden Replace Single Image Input */}
      <input
        ref={replaceImageInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleReplaceImageFile(file);
          else setReplaceImageTargetId(null);
          e.target.value = '';
        }}
      />

      {/* STUDIO TOP BAR (Hidden in independent Print Center view) */}
      {view !== 'print' && (
        <header className="h-12 bg-white dark:bg-slate-900 border-b border-[#EDE9FE] dark:border-slate-800 px-3.5 flex items-center justify-between gap-3 shrink-0 select-none">
          {/* Left: Official Print App Logo + View Navigation + Document Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setView('projects')}
              className="flex items-center gap-2 pr-2.5 border-r border-[#EDE9FE] dark:border-slate-800 shrink-0 cursor-pointer"
              title="Ir a Inicio / Proyectos"
            >
              <PrintAppBrandLogo size={30} />
              <div className="leading-tight text-left">
                <p className="text-xs font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  Print App
                </p>
              </div>
            </button>

            <nav className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setView('projects')}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'projects'
                    ? 'layco-accent-btn'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
                }`}
              >
                <FolderKanban className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Proyectos</span>
              </button>

              <button
                type="button"
                disabled={!currentProject}
                onClick={() => setView('editor')}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'editor'
                    ? 'layco-accent-btn'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
                }`}
              >
                <FileEdit className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Editor</span>
              </button>

              <button
                type="button"
                disabled={!currentProject}
                onClick={() => {
                  setResumeJobContext(null);
                  setPrintCenterPageIds(undefined);
                  setView('print');
                }}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800"
              >
                <Printer className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span className="hidden sm:inline">Imprimir</span>
              </button>

              <button
                type="button"
                onClick={() => setView('queue')}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'queue'
                    ? 'layco-accent-btn'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Cola</span>
                {pendingJobs.length > 0 && (
                  <span className="px-1.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono text-[10px]">
                    {pendingJobs.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setView('settings')}
                title="Configuración y apariencia"
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'settings'
                    ? 'layco-accent-btn'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Ajustes</span>
              </button>
            </nav>

            {view === 'editor' && currentProject && (
              <div className="hidden md:flex items-center gap-1.5 pl-2.5 border-l border-[#EDE9FE] dark:border-slate-800 min-w-0">
                {projects.length > 1 && (
                  <select
                    aria-label="Cambiar de proyecto"
                    value={currentProject.id}
                    onChange={(e) => handleOpenProject(e.target.value)}
                    className="h-7 max-w-[120px] rounded-lg border border-[#EDE9FE] dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                  >
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.name}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={currentProject.name}
                  onChange={(e) =>
                    commitProjectChange(
                      (prev) => ({ ...prev, name: e.target.value }),
                      false
                    )
                  }
                  aria-label="Nombre del proyecto"
                  className="text-xs font-semibold text-slate-900 dark:text-white bg-transparent border border-transparent hover:border-[#DDD6FE] dark:hover:border-slate-700 focus:border-[#7C3AED] focus:bg-white dark:focus:bg-slate-800 rounded-lg px-2 py-1 min-w-[120px] max-w-[200px] focus:outline-none truncate"
                />
              </div>
            )}
          </div>

          {/* Right: Clean Auto-Save + Undo/Redo + Export CTA + Help */}
          <div className="flex items-center gap-1.5 shrink-0">
            {view === 'editor' && currentProject && (
              <>
                <span className="hidden xl:inline-flex items-center gap-1.5 px-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {saveState === 'saving'
                      ? 'Guardando...'
                      : 'Guardado automáticamente'}
                  </span>
                </span>

                <div className="hidden sm:flex items-center gap-0.5 mr-1">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={historyPast.length === 0}
                    title="Deshacer (Ctrl+Z)"
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={historyFuture.length === 0}
                    title="Rehacer (Ctrl+Y)"
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setResumeJobContext(null);
                    setPrintCenterPageIds(undefined);
                    setView('print');
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-[#F5F3FF] dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A78BFA]" />
                  <span>Imprimir</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickExportPdf}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-white text-xs font-semibold shadow-xs whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              title="Ayuda y atajos de teclado"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-slate-800 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Error / Status Notification Banners */}
      {errorBanner && (
        <div className="bg-red-50 dark:bg-red-950/60 border-b border-red-200 dark:border-red-900 px-4 py-2 flex items-center justify-between gap-3 text-xs text-red-800 dark:text-red-200 shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Cerrar alerta"
            className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {statusToast && (
        <div className="fixed bottom-12 right-5 z-40 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs shadow-lg border border-slate-700 pointer-events-none">
          {statusToast}
        </div>
      )}

      {dashboardImportingName && (
        <div className="fixed bottom-12 left-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-medium shadow-xl border border-[#DDD6FE] dark:border-slate-700">
          <Loader2 className="w-4 h-4 animate-spin text-[#6D28D9]" />
          <span>Procesando «{dashboardImportingName}»...</span>
        </div>
      )}

      {/* MAIN CONTENT VIEWS */}
      {view === 'projects' && (
        <ProjectsDashboard
          projects={projects}
          pendingJobs={pendingJobs}
          themeMode={settings.themeMode}
          onToggleTheme={() =>
            void updateAndPersistSettings({
              ...settings,
              themeMode: settings.themeMode === 'dark' ? 'light' : 'dark',
            })
          }
          onCreateProject={handleCreateProject}
          onOpenProject={handleOpenProject}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
          onExportBackup={handleExportProjectBackup}
          onImportBackupFile={handleImportBackupFile}
          onImportDocumentFiles={(files) =>
            void handleImportDocumentFiles(files, { forceNewProject: true })
          }
          onResumeJob={handleResumeJob}
          onOpenQueue={() => setView('queue')}
          onOpenSettings={() => setView('settings')}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenChangelog={() => setChangelogOpen(true)}
        />
      )}

      {view === 'editor' && currentProject && activePage && (
        <div className="flex-1 flex flex-col min-h-0">
          <RibbonToolbar
            activeTab={ribbonTab}
            onSelectTab={(tab) => {
              setRibbonTab(tab);
              if (tab === 'helper') {
                setHelperOpen(true);
              }
            }}
            page={activePage}
            hasSelection={selectedElementIds.length > 0}
            selectedCount={selectedElementIds.length}
            hasGroupedSelection={selectedElements.some((el) => Boolean(el.groupId))}
            textEditingTarget={textEditingTarget}
            activeTextFormat={activeTextFormat}
            formatPainterArmed={Boolean(formatPainterArmed)}
            spellCheckEnabled={settings.spellCheckEnabled !== false}
            customTextStyles={settings.customTextStyles ?? []}
            textCounts={textCounts}
            zoom={zoom}
            drawingTool={drawingTool}
            showRulers={settings.showRulers}
            showGrid={settings.showGrid}
            snapToGrid={settings.snapToGrid}
            showMarginGuides={settings.showMarginGuides}
            snapToGuides={settings.snapToGuides}
            leftDrawerOpen={leftDrawerOpen}
            rightCollapsed={rightCollapsed}
            viewLayout={viewLayout}
            onChangeViewLayout={setViewLayout}
            onToggleDocumentBodyMode={handleToggleDocumentBodyMode}
            onInsertTextBoxMode={() => handleInsertTextBoxAt()}
            onRichTextCommand={(fn) => {
              if (richTextApiRef.current) {
                fn(richTextApiRef.current);
              }
            }}
            onToggleFormatPainter={() => {
              if (formatPainterArmed) {
                setFormatPainterArmed(null);
              } else {
                const captured =
                  richTextApiRef.current?.captureFormatPainter() ?? null;
                if (captured) {
                  setFormatPainterArmed(captured);
                  showToast('Formato copiado: selecciona otro texto para aplicarlo.');
                }
              }
            }}
            onSaveCustomTextStyle={handleSaveCustomTextStyle}
            onOpenFindReplace={() => setFindReplaceOpen(true)}
            onToggleSpellCheck={async () => {
              const next = {
                ...settings,
                spellCheckEnabled: settings.spellCheckEnabled === false,
              };
              await updateAndPersistSettings(next);
            }}
            onOpenLeftTab={(tab) => {
              setLeftTab(tab);
              setLeftDrawerOpen(true);
            }}
            onToggleLeftDrawer={() => setLeftDrawerOpen((v) => !v)}
            onToggleRightPanel={() => {
              if (helperOpen) {
                setHelperOpen(false);
                setRightCollapsed(false);
              } else {
                setRightCollapsed((c) => !c);
              }
            }}
            onSaveVersionSnapshot={() => handleSaveVersionSnapshot()}
            onImportImages={() => fileInputRef.current?.click()}
            onImportDocument={() => documentInputRef.current?.click()}
            onImportFromUrl={() => setUrlModalOpen(true)}
            onPasteSystemClipboard={handlePasteSystemClipboard}
            onInsertShape={handleInsertShape}
            pendingShapeToDraw={pendingShapeToDraw}
            onArmDrawShape={handleArmDrawShape}
            onInsertTable={handleInsertTable}
            onInsertPageBreak={() => {
              if (textEditingTarget === 'document' && richTextApiRef.current) {
                const trailing =
                  richTextApiRef.current.splitAtCaretForPageBreak();
                handleDocumentPageBreak(trailing);
              } else {
                handleDocumentPageBreak('');
              }
            }}
            onInsertHyperlink={handleOpenHyperlinkModal}
            onAddPage={handleAddPage}
            onDuplicatePage={() => handleDuplicatePage(activePage.id)}
            onAlign={handleAlignSelected}
            onLayerAction={handleLayerAction}
            onGroupSelected={handleGroupSelected}
            onUngroupSelected={handleUngroupSelected}
            onApplyQuickTemplate={handleApplyQuickTemplate}
            onChangePaperPreset={handleChangePaperPresetQuick}
            onToggleOrientation={handleToggleOrientationQuick}
            onApplyMarginsPreset={(marginsMm) =>
              handleUpdatePageSettings({ marginsMm })
            }
            onZoomChange={setZoom}
            onZoomPreset={(mode) => zoomCommandRef.current?.(mode)}
            onToggleViewFlag={async (flag) => {
              const next = {
                ...settings,
                [flag]: !settings[flag],
              };
              await updateAndPersistSettings(next);
            }}
            onOpenPrintCenter={() => {
              setResumeJobContext(null);
              setPrintCenterPageIds(undefined);
              setView('print');
            }}
            onExportPdf={handleQuickExportPdf}
            onOpenQueue={() => setView('queue')}
            onOpenSettings={() => setView('settings')}
            onOpenHelp={() => setHelpOpen(true)}
            helperOpen={helperOpen}
            onToggleHelper={() => {
              setHelperOpen((v) => {
                const next = !v;
                if (next && helperSection === 'chat') {
                  setHelperChatMode((m) => m || 'general');
                }
                return next;
              });
            }}
            onOpenHelperSection={(sec) => {
              setHelperSection(sec);
              setHelperChatMode(
                sec === 'fonts'
                  ? 'fonts'
                  : sec === 'audio'
                    ? 'audio'
                    : sec === 'vision'
                      ? 'vision'
                      : 'general'
              );
              setHelperOpen(true);
            }}
            onTriggerHelperPrompt={(prompt) => {
              setHelperSection('chat');
              setHelperChatMode('edit');
              setHelperOpen(true);
              void handleSendHelperPrompt(prompt, undefined, 'edit');
            }}
          />

          <div className="flex-1 flex min-h-0">
            <LeftStudioPanel
              drawerOpen={leftDrawerOpen}
              activeTab={leftTab}
              onSelectCategory={(cat) => {
                if (cat === 'select') {
                  handleSelectDrawingTool('select');
                  setTextEditingTarget('none');
                  setLeftDrawerOpen(false);
                  return;
                }
                if (leftDrawerOpen && leftTab === cat) {
                  setLeftDrawerOpen(false);
                } else {
                  setLeftTab(cat);
                  setLeftDrawerOpen(true);
                }
              }}
              onCloseDrawer={() => setLeftDrawerOpen(false)}
              activePage={activePage}
              pagesCount={currentProject.pages.length}
              selectedElementIds={selectedElementIds}
              assets={assets}
              customAssets={customAssets}
              savedTemplates={savedTemplates}
              recentJobs={jobs}
              drawingTool={drawingTool}
              onSetDrawingTool={handleSelectDrawingTool}
              connectorMode={connectorMode}
              onChangeConnectorMode={setConnectorMode}
              pendingShapeToDraw={pendingShapeToDraw}
              onArmDrawShape={handleArmDrawShape}
              drawingWidthMm={drawingWidthMm}
              onChangeDrawingWidthMm={setDrawingWidthMm}
              drawingOpacity={drawingOpacity}
              onChangeDrawingOpacity={setDrawingOpacity}
              drawingStrokeStyle={drawingStrokeStyle}
              onChangeDrawingStrokeStyle={setDrawingStrokeStyle}
              eraserSizeMm={eraserSizeMm}
              onChangeEraserSizeMm={setEraserSizeMm}
              onToggleDocumentBodyMode={handleToggleDocumentBodyMode}
              onInsertTextBoxAt={() => handleInsertTextBoxAt()}
              onInsertTextPreset={handleInsertTextPreset}
              activeFill={activeFill}
              onChangeActiveFill={(nextFill) => {
                setActiveFill(nextFill);
                if (nextFill.type !== 'none') {
                  setDrawingColor(nextFill.color);
                }
              }}
              bucketTolerance={settings.bucketTolerance ?? 32}
              onChangeBucketTolerance={(tol) =>
                void updateAndPersistSettings({
                  ...settings,
                  bucketTolerance: tol,
                })
              }
              settings={settings}
              onRecordRecentColor={handleRecordRecentColor}
              onAddFavoriteColor={handleAddFavoriteColor}
              onSaveCustomPalettes={handleSaveCustomPalettes}
              onImportImages={() => fileInputRef.current?.click()}
              onImportDocument={() => documentInputRef.current?.click()}
              onImportFromUrl={handleImportFromUrl}
              onPasteSystemClipboard={handlePasteSystemClipboard}
              onInsertExistingAsset={(asset) => insertAssetsIntoProject([asset])}
              onDeleteGlobalImageAsset={(id) => void handleDeleteGlobalImageAsset(id)}
              onInsertCustomAsset={handleInsertCustomAsset}
              onDeleteCustomAsset={(id) => void handleDeleteCustomAsset(id)}
              onApplyTemplate={handleApplySmartTemplate}
              onSaveCustomTemplate={async (name, config) => {
                const tpl: SavedTemplate = {
                  id: crypto.randomUUID(),
                  name,
                  description: `${config.columns}×${config.rows} · Espaciado ${config.spacingMm} mm`,
                  category: 'personalizada',
                  config,
                  createdAt: Date.now(),
                };
                await saveCustomTemplate(tpl);
                setSavedTemplates((prev) => [tpl, ...prev]);
                showToast(`Plantilla "${name}" guardada.`);
              }}
              onDeleteCustomTemplate={async (id) => {
                await deleteCustomTemplate(id);
                setSavedTemplates((prev) => prev.filter((t) => t.id !== id));
              }}
              onToggleGroupSync={(enabled) => {
                if (!activePage.templateConfig) return;
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id && p.templateConfig
                      ? {
                          ...p,
                          templateConfig: {
                            ...p.templateConfig,
                            groupSyncEnabled: enabled,
                          },
                        }
                      : p
                  ),
                }));
              }}
              onSyncTemplateGroupSizes={handleSyncTemplateGroupSizes}
              onDuplicateSelectedInGrid={handleDuplicateSelectedInGrid}
              onInsertShape={handleInsertShape}
              onInsertIcon={handleInsertIcon}
              onSelectElements={setSelectedElementIds}
              onToggleElementVisible={(id) =>
                handleUpdateSingleElement(id, (el) => ({
                  ...el,
                  visible: el.visible === false ? true : false,
                }))
              }
              onToggleElementLocked={(id) => handleToggleLockSelected(id)}
              onRenameElement={(id, name) =>
                handleUpdateSingleElement(id, (el) => ({ ...el, name }))
              }
              onMoveElementLayer={(id, dir) =>
                handleLayerAction(dir === 'up' ? 'forward' : 'backward', id)
              }
              onOpenPrintCenter={() => {
                setResumeJobContext(null);
                setPrintCenterPageIds(undefined);
                setView('print');
              }}
              onExportPdf={handleQuickExportPdf}
              onOpenQueue={() => setView('queue')}
              onAddPage={handleAddPage}
              onDuplicatePage={() => handleDuplicatePage(activePage.id)}
              headings={documentHeadings}
              versions={projectVersions}
              onJumpToHeading={handleJumpToHeading}
              onSaveVersionSnapshot={handleSaveVersionSnapshot}
              onRestoreVersionSnapshot={handleRestoreVersionSnapshot}
              onDeleteVersionSnapshot={handleDeleteVersionSnapshot}
              onElementContextMenu={(x, y, el) => {
                if (!selectedElementIds.includes(el.id)) {
                  setSelectedElementIds([el.id]);
                }
                const kind =
                  selectedElementIds.length > 1 && selectedElementIds.includes(el.id)
                    ? 'multi'
                    : el.templateGroupId
                      ? 'grid'
                      : isImageElement(el)
                        ? 'image'
                        : isTextElement(el)
                          ? 'text'
                          : 'shape';
                setContextMenu({
                  x,
                  y,
                  kind,
                  targetElement: el,
                });
              }}
              onOpenHelperWithMode={(section, mode) => {
                setHelperSection(section);
                setHelperChatMode(mode);
                setHelperOpen(true);
              }}
            />

            <EditorCanvas
              page={activePage}
              allPages={currentProject.pages}
              viewLayout={viewLayout}
              onSelectPage={(pageId) => {
                commitProjectChange(
                  (prev) => ({ ...prev, activePageId: pageId }),
                  false
                );
                setSelectedElementIds([]);
                setTextEditingTarget('none');
                setEditingVectorElementId(null);
                setActiveSelectionPolygonMm(null);
              }}
              onAddPage={handleAddPage}
              pageNumber={activePageIndex + 1}
              totalPages={currentProject.pages.length}
              unit={currentProject.unit}
              zoom={zoom}
              selectedElementIds={selectedElementIds}
              showRulers={settings.showRulers}
              showGrid={settings.showGrid}
              gridSizeMm={settings.gridSizeMm}
              snapToGrid={settings.snapToGrid}
              showMarginGuides={settings.showMarginGuides}
              snapToGuides={settings.snapToGuides}
              drawingTool={drawingTool}
              connectorMode={connectorMode}
              activeSelectionPolygonMm={activeSelectionPolygonMm}
              onCompleteConnector={handleCompleteConnector}
              onCompleteSelectionBrush={handleCompleteSelectionBrush}
              onClearSelectionPolygon={() => setActiveSelectionPolygonMm(null)}
              onSelectionPolygonAction={(act) => void handleSelectionPolygonAction(act)}
              drawingColor={drawingColor}
              drawingWidthMm={drawingWidthMm}
              drawingOpacity={drawingOpacity}
              drawingStrokeStyle={drawingStrokeStyle}
              eraserSizeMm={eraserSizeMm}
              pendingShapeToDraw={pendingShapeToDraw}
              activeFill={activeFill}
              editingVectorElementId={editingVectorElementId}
              spellCheckEnabled={settings.spellCheckEnabled !== false}
              textEditingTarget={textEditingTarget}
              formatPainterArmed={formatPainterArmed}
              wordCountText={`${textCounts.pageWords} pal. · ${textCounts.pageCharsWithSpaces} car.`}
              richTextApiRef={richTextApiRef}
              onZoomChange={setZoom}
              onSelectElements={setSelectedElementIds}
              onUpdateElements={updateActivePageElements}
              onDeleteElementById={handleDeleteElementById}
              onDropFiles={handleImportDocumentFiles}
              onThumbnailGenerated={handleThumbnailGenerated}
              onOpenContextMenu={(x, y, kind, targetElement) =>
                setContextMenu({ x, y, kind, targetElement })
              }
              onSetTextEditingTarget={setTextEditingTarget}
              onChangeDocumentHtml={handleChangeDocumentHtml}
              onChangeTextBoxHtml={handleChangeTextBoxHtml}
              onInsertTextBoxAt={handleInsertTextBoxAt}
              onFinishDrawShape={handleFinishDrawShape}
              onCancelPendingShape={() => setPendingShapeToDraw(null)}
              onDocumentOverflow={handleDocumentOverflow}
              onDocumentPageBreak={handleDocumentPageBreak}
              onDocumentMergePrevious={handleDocumentMergePrevious}
              onPasteImageBlob={handlePasteImageBlob}
              onConsumeFormatPainter={() => {
                setFormatPainterArmed(null);
                showToast('Formato aplicado.');
              }}
              onSelectionFormatChange={(fmt) => {
                setActiveTextFormat(fmt);
                const snap = richTextApiRef.current?.getSelectedTextAndHtml();
                if (snap) {
                  setLiveSelectionSnapshot(snap);
                }
              }}
              onPickEyedropperColor={handlePickEyedropperColor}
              onBucketFillElement={handleBucketFillElement}
              onBucketFloodFillImage={handleBucketFloodFillImage}
              onCreateVectorPath={handleCreateVectorPath}
              onUpdateVectorElement={handleUpdateVectorElement}
              onConvertDrawingToShape={handleConvertDrawingToShape}
              onExitVectorEditing={() => setEditingVectorElementId(null)}
              zoomCommandRef={zoomCommandRef}
              accentColor={settings.accentColor}
              helperPendingEdit={helperPendingEdit}
              helperBusy={helperBusy}
              onHelperAccelerate={handleHelperAccelerate}
              onHelperFinalize={handleHelperFinalize}
              onHelperDiscard={handleHelperDiscard}
              onHelperRequestChanges={handleHelperRequestChanges}
            />

            {helperOpen ? (
              <HelperPanel
                open={helperOpen}
                section={helperSection}
                onChangeSection={(sec) => {
                  setHelperSection(sec);
                  setHelperChatMode(
                    sec === 'fonts'
                      ? 'fonts'
                      : sec === 'audio'
                        ? 'audio'
                        : sec === 'vision'
                          ? 'vision'
                          : helperChatMode === 'edit'
                            ? 'edit'
                            : 'general'
                  );
                }}
                chatMode={helperChatMode}
                onChangeChatMode={setHelperChatMode}
                onClose={() => setHelperOpen(false)}
                accentColor={settings.accentColor}
                project={currentProject}
                page={activePage}
                selectionContext={helperSelectionContext}
                messages={helperMessages}
                busy={helperBusy}
                pendingEdit={helperPendingEdit}
                onSendChatPrompt={(p) => handleSendHelperPrompt(p)}
                onAcceleratePendingEdit={handleHelperAccelerate}
                onFinalizePendingEdit={handleHelperFinalize}
                onDiscardPendingEdit={handleHelperDiscard}
                onApplyFontRecommendation={handleHelperApplyFontRecommendation}
                onInsertTranscription={handleHelperInsertTranscription}
                onApplyVisionLayers={handleHelperApplyVisionLayers}
              />
            ) : (
              <PropertiesPanel
                collapsed={rightCollapsed}
                onToggleCollapse={() => setRightCollapsed((c) => !c)}
                page={activePage}
                unit={currentProject.unit}
                settings={settings}
                selectedElements={selectedElements}
                textEditingTarget={textEditingTarget}
                activeTextFormat={activeTextFormat}
                onRichTextCommand={(fn) => {
                  if (richTextApiRef.current) {
                    fn(richTextApiRef.current);
                  }
                }}
                onToggleDocumentBodyMode={handleToggleDocumentBodyMode}
                onChangeUnit={(unit: UnitType) =>
                  commitProjectChange((prev) => ({ ...prev, unit }), false)
                }
                onUpdateSelectedElement={handleUpdateSingleElement}
                onOpenCropModal={() => {
                  if (selectedImageElements[0]) {
                    setCropTargetId(selectedImageElements[0].id);
                  }
                }}
                onSmartFitSelected={handleSmartFitSelected}
                onApplyImageStyleToTemplate={handleApplyImageStyleToTemplate}
                onUpdatePageSettings={handleUpdatePageSettings}
                onEditTextBox={(id) => {
                  setTextEditingTarget(id);
                  setTimeout(() => richTextApiRef.current?.focus(), 40);
                }}
                onEditVectorNodes={(id) => {
                  setSelectedElementIds([id]);
                  setEditingVectorElementId(id);
                }}
                onFlipSelected={(axis) => handleFlipSelected(axis)}
                onSaveElementAsImage={(el) => void handleSaveElementAsImage(el)}
                onMoveElementLayer={(id, dir) =>
                  handleLayerAction(
                    dir === 'up' ? 'forward' : dir === 'down' ? 'backward' : dir,
                    id
                  )
                }
                onAlignSelected={handleAlignSelected}
                onDistributeSelected={handleDistributeSelected}
                onGroupSelected={handleGroupSelected}
                onUngroupSelected={handleUngroupSelected}
                onDuplicateSelected={handleDuplicateSelected}
                onDeleteSelected={handleDeleteSelected}
                onRecordRecentColor={handleRecordRecentColor}
                onAddFavoriteColor={handleAddFavoriteColor}
                onSaveCustomPalettes={handleSaveCustomPalettes}
                onActivateEyedropper={() => handleSelectDrawingTool('eyedropper')}
                onChangeImageWrapMode={(elementId, mode) =>
                  void handleChangeImageWrapMode(elementId, mode)
                }
              />
            )}
          </div>
        </div>
      )}

      {view === 'print' && currentProject && activePage && (
        <PrintCenterView
          project={currentProject}
          activePageId={activePage.id}
          initialSelectedPageIds={printCenterPageIds}
          resumeJob={resumeJobContext}
          onBackToEditor={() => {
            setView('editor');
            setResumeJobContext(null);
            setPrintCenterPageIds(undefined);
          }}
          onCreateNewProject={() =>
            void handleCreateProject({
              name: `Documento ${projects.length + 1}`,
              preset: settings.defaultPaperPreset,
              orientation: settings.defaultOrientation,
            })
          }
          onOpenProjects={() => setView('projects')}
          onOpenComplements={() => {
            setView('editor');
            setRibbonTab('complementos');
            setLeftTab('addons');
            setLeftDrawerOpen(true);
          }}
          onSaveProjectNow={handleSaveNow}
          onOpenQueue={() => setView('queue')}
          onSavePrintJob={handleSavePrintJob}
        />
      )}

      {view === 'queue' && (
        <PrintQueueView
          jobs={jobs}
          onResumeJob={handleResumeJob}
          onUpdateJob={handleSavePrintJob}
          onDeleteJob={handleDeletePrintJob}
          onOpenProject={handleOpenProject}
        />
      )}

      {view === 'settings' && (
        <SettingsView
          settings={settings}
          onSaveSettings={updateAndPersistSettings}
          onWorkspaceRestored={loadAllLocalData}
        />
      )}

      {/* Right-Click Context Menu */}
      {contextMenu && activePage && currentProject && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          kind={contextMenu.kind}
          targetElement={contextMenu.targetElement}
          selectedElements={selectedElements}
          targetPage={contextMenu.targetPage ?? null}
          activePage={activePage}
          totalPages={currentProject.pages.length}
          pageIndex={Math.max(
            0,
            currentProject.pages.findIndex(
              (p) => p.id === (contextMenu.targetPage?.id ?? activePage.id)
            )
          )}
          canUndo={historyPast.length > 0}
          canRedo={historyFuture.length > 0}
          canCutOrCopy={
            selectedElements.length > 0 || textEditingTarget !== 'none'
          }
          canPaste={
            clipboardElements.length > 0 ||
            Boolean(clipboardText?.text) ||
            textEditingTarget !== 'none'
          }
          showGrid={settings.showGrid}
          showRulers={settings.showRulers}
          showMarginGuides={settings.showMarginGuides}
          onAction={handleContextMenuAction}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* Selective Multi-Page PDF / DOCX Import Modal (when inside open project) */}
      <ImportPageSelectorModal
        isOpen={importSelectorOpen}
        isLoading={importLoading}
        loadingFileName={importLoadingFileName}
        parsedDocument={parsedImportDoc}
        currentPageNumber={activePageIndex + 1}
        onCancel={() => {
          setImportSelectorOpen(false);
          setImportLoading(false);
          setParsedImportDoc(null);
        }}
        onConfirmImport={(pagesNums, mode) =>
          void handleConfirmImportPages(pagesNums, mode)
        }
      />

      {/* Visual Crop Modal */}
      {cropTargetElement && (
        <CropModal
          element={cropTargetElement}
          onConfirm={(crop: ImageCropRect | undefined) => {
            handleUpdateSingleElement(cropTargetElement.id, (el) => {
              if (!isImageElement(el)) return el;
              if (!crop) {
                return restoreOriginalAspectAndRemoveCrop(el);
              }
              const newRatio = crop.widthPx / Math.max(1, crop.heightPx);
              return {
                ...el,
                crop,
                heightMm: Number((el.widthMm / newRatio).toFixed(2)),
              };
            });
            setCropTargetId(null);
          }}
          onClose={() => setCropTargetId(null)}
        />
      )}

      {/* Import Image from URL Modal */}
      {urlModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 layco-accent-text" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Importar imagen desde URL
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUrlModalOpen(false)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!urlModalInput.trim()) return;
                setUrlModalLoading(true);
                try {
                  await handleImportFromUrl(urlModalInput);
                  setUrlModalInput('');
                  setUrlModalOpen(false);
                } finally {
                  setUrlModalLoading(false);
                }
              }}
              className="space-y-3"
            >
              <input
                type="url"
                autoFocus
                required
                placeholder="https://ejemplo.com/imagen.jpg"
                value={urlModalInput}
                onChange={(e) => setUrlModalInput(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUrlModalOpen(false)}
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={urlModalLoading}
                  className="h-8 px-4 rounded-lg layco-accent-btn text-xs font-medium disabled:opacity-50 cursor-pointer"
                >
                  {urlModalLoading ? 'Descargando...' : 'Importar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hyperlink Insert Modal */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 layco-accent-text" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Insertar enlace web
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const url = linkUrlInput.trim();
                if (!url) return;
                if (textEditingTarget === 'none') {
                  if (activePage && !activePage.documentContent?.enabled) {
                    handleToggleDocumentBodyMode();
                  } else {
                    setTextEditingTarget('document');
                  }
                  setTimeout(() => {
                    richTextApiRef.current?.focus();
                    richTextApiRef.current?.insertHyperlink(
                      url,
                      linkLabelInput.trim() || undefined
                    );
                  }, 45);
                } else {
                  richTextApiRef.current?.insertHyperlink(
                    url,
                    linkLabelInput.trim() || undefined
                  );
                }
                setLinkModalOpen(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Dirección URL
                </label>
                <input
                  type="url"
                  autoFocus
                  required
                  placeholder="https://ejemplo.com"
                  value={linkUrlInput}
                  onChange={(e) => setLinkUrlInput(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Texto visible (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Texto del enlace"
                  value={linkLabelInput}
                  onChange={(e) => setLinkLabelInput(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-8 px-4 rounded-lg layco-accent-btn text-xs font-medium cursor-pointer"
                >
                  Insertar enlace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Find & Replace Modal */}
      {findReplaceOpen && currentProject && activePage && (
        <FindReplaceModal
          project={currentProject}
          activePageId={activePage.id}
          onReplacePages={(nextPages, count) => {
            commitProjectChange((prev) => ({ ...prev, pages: nextPages }));
            showToast(
              count === 1
                ? '1 reemplazo aplicado.'
                : `${count} reemplazos aplicados.`
            );
          }}
          onClose={() => setFindReplaceOpen(false)}
        />
      )}

      {/* Help & Shortcuts Modal */}
      {helpOpen && (
        <HelpModal
          onClose={() => setHelpOpen(false)}
          onOpenChangelog={() => setChangelogOpen(true)}
        />
      )}

      {/* Changelog Modal */}
      {changelogOpen && (
        <ChangelogModal onClose={() => setChangelogOpen(false)} />
      )}
    </div>
  );
}
