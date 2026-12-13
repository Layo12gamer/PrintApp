import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileEdit,
  FolderKanban,
  HelpCircle,
  ImagePlus,
  LayoutGrid,
  Link2,
  ListChecks,
  Printer,
  Redo2,
  Save,
  Settings,
  Undo2,
  X,
} from 'lucide-react';
import {
  ContextMenu,
  type ContextMenuAction,
  type ContextMenuState,
} from './components/ContextMenu';
import { CropModal } from './components/CropModal';
import { EditorCanvas } from './components/EditorCanvas';
import type { AlignAction } from './components/EditorToolbar';
import { FindReplaceModal } from './components/FindReplaceModal';
import { HelpModal } from './components/HelpModal';
import { PrintAppBrandLogo } from './components/icons/PrintAppIcons';
import { LeftStudioPanel } from './components/LeftStudioPanel';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { PrintQueueView } from './components/PrintQueueView';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { PropertiesPanel } from './components/PropertiesPanel';
import { RibbonToolbar } from './components/RibbonToolbar';
import {
  DEFAULT_ACTIVE_FORMAT,
  type ActiveTextFormatState,
  type CapturedInlineFormat,
  type RichTextCommandApi,
} from './components/RichTextSurface';
import { SettingsView } from './components/SettingsView';
import {
  DEFAULT_SETTINGS,
  deleteCustomTemplate,
  deletePrintJob,
  deleteProject,
  deleteProjectVersion,
  exportProjectBackup,
  importProjectBackup,
  listImageAssets,
  listPrintJobs,
  listProjectVersions,
  listProjects,
  listSavedTemplates,
  loadSettings,
  saveCustomTemplate,
  savePrintJob,
  saveProject,
  saveProjectVersion,
  saveSettings,
} from './lib/db';
import {
  createInitialElementForPage,
  fitElementToBoxContain,
  fitElementToBoxCoverCrop,
  floodFillImageAsset,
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
import { SHAPE_CATALOG } from './lib/vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type AppSettings,
  type AppView,
  type CustomColorPalette,
  type DocumentHeadingItem,
  type DrawingTool,
  type FillStyle,
  type ImageAsset,
  type ImageCropRect,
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
  type RightInspectorTab,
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
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([]);
  const [currentProject, setCurrentProject] = useState<PrintProject | null>(
    null
  );
  const [isLoaded, setIsLoaded] = useState(false);

  // Studio UI layout state
  const [ribbonTab, setRibbonTab] = useState<RibbonCategory>('inicio');
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('pages');
  const [rightTab, setRightTab] = useState<RightInspectorTab>('properties');
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  // Editor transient state
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [clipboardElements, setClipboardElements] = useState<PageElement[]>([]);
  const [zoom, setZoom] = useState<number>(0.65);
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('select');
  const [drawingColor, setDrawingColor] = useState<string>('#6D28D9');
  const [drawingWidthMm, setDrawingWidthMm] = useState<number>(1.2);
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

  // Modals & Floating Menus
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printModalPageIds, setPrintModalPageIds] = useState<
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
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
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

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);
  const richTextApiRef = useRef<RichTextCommandApi | null>(null);
  const zoomCommandRef = useRef<
    ((mode: 'fit' | 'full' | 'width' | 'center') => void) | null
  >(null);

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
      loadedTemplates,
    ] = await Promise.all([
      loadSettings(),
      listProjects(),
      listPrintJobs(),
      listImageAssets(),
      listSavedTemplates(),
    ]);
    setSettings(loadedSettings);
    setProjects(loadedProjects);
    setJobs(loadedJobs);
    setAssets(loadedAssets);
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

  // Read Image from System Clipboard
  const handlePasteSystemClipboard = useCallback(async () => {
    try {
      setErrorBanner(null);
      const imported = await readImagesFromSystemClipboard();
      const refreshed = await listImageAssets();
      setAssets(refreshed);
      insertAssetsIntoProject(imported);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'No se pudo leer ninguna imagen del portapapeles.'
      );
    }
  }, [insertAssetsIntoProject]);

  // Element Editing Actions
  const updateActivePageElements = useCallback(
    (nextElements: PageElement[]) => {
      if (!activePage) return;
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id ? { ...p, elements: nextElements } : p
        ),
      }));
    },
    [activePage, commitProjectChange]
  );

  const handleCopySelected = useCallback(() => {
    if (selectedElements.length === 0) return;
    setClipboardElements(selectedElements.map((el) => ({ ...el })));
    showToast(
      selectedElements.length === 1
        ? 'Elemento copiado.'
        : `${selectedElements.length} elementos copiados.`
    );
  }, [selectedElements, showToast]);

  const handleCutSelected = useCallback(() => {
    if (!activePage || selectedElements.length === 0) return;
    setClipboardElements(selectedElements.map((el) => ({ ...el })));
    const delSet = new Set(selectedElementIds);
    updateActivePageElements(
      activePage.elements.filter((el) => !delSet.has(el.id))
    );
    setSelectedElementIds([]);
  }, [activePage, selectedElements, selectedElementIds, updateActivePageElements]);

  const handlePaste = useCallback(() => {
    if (!activePage || clipboardElements.length === 0) return;
    const pasted = clipboardElements.map((el) => ({
      ...el,
      id: crypto.randomUUID(),
      centerXMm: Number((el.centerXMm + 8).toFixed(2)),
      centerYMm: Number((el.centerYMm + 8).toFixed(2)),
    }));
    updateActivePageElements([...activePage.elements, ...pasted]);
    setSelectedElementIds(pasted.map((p) => p.id));
  }, [activePage, clipboardElements, updateActivePageElements]);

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
    updateActivePageElements(
      activePage.elements.map((el) => (el.id === elementId ? updater(el) : el))
    );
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

  // Insert Vector Shape or Decorative Line
  const handleInsertShape = (shapeType: ShapeKind) => {
    if (!activePage) return;
    const def = SHAPE_CATALOG.find((s) => s.shapeType === shapeType);
    const isLine = shapeType === 'line' || shapeType === 'dashed-line';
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
      heightMm: isLine ? 6 : isSquareOrCircle ? 44 : 38,
      angle: 0,
      opacity: 1,
      visible: true,
      fill: {
        type: 'solid',
        color: isLine ? '#1E293B' : settings.accentColor || '#2563EB',
        secondaryColor: settings.accentGradientTo || '#0EA5E9',
        angle: 45,
        opacity: 1,
      },
      stroke: {
        enabled: true,
        color: '#1E293B',
        widthMm: isLine ? 1 : 0.8,
        style: shapeType === 'dashed-line' ? 'dashed' : 'solid',
      },
      cornerRadiusMm: shapeType === 'rect' ? 3 : 0,
      lockAspectRatio: isSquareOrCircle,
    };

    updateActivePageElements([...activePage.elements, el]);
    setSelectedElementIds([el.id]);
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
      setRightTab('paper');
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
    setPrintModalPageIds(
      pendingPageIds.length > 0 ? pendingPageIds : undefined
    );
    setPrintModalOpen(true);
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
      setDrawingTool('bucket');
      showToast(`Color ${normalized} capturado (Cubeta activa)`);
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
      const nextElements = activePage.elements.map((el) => {
        if (el.id !== elementId) return el;
        if (isShapeElement(el)) {
          applied = true;
          return { ...el, fill: fillCopy };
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
          if (el.closed) {
            return { ...el, fill: fillCopy };
          }
          return { ...el, strokeColor: fillCopy.color };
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
      if (fillCopy.type !== 'none') {
        void handleRecordRecentColor(fillCopy.color);
      }
      showToast('Relleno aplicado.');
    },
    [
      activeFill,
      activePage,
      handleRecordRecentColor,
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
      setSelectedElementIds([el.id]);
      setEditingVectorElementId(el.id);
      setDrawingTool('select');
    },
    [
      activeFill,
      activePage,
      drawingColor,
      drawingWidthMm,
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
      updateActivePageElements(
        activePage.elements.map((el) => {
          if (el.id !== elementId) return el;
          if (isDrawingElement(el)) {
            return {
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
          }
          if (isShapeElement(el)) {
            return {
              ...el,
              shapeType: 'custom-path' as const,
              customNodes: nextNodes,
              closed: nextClosed,
              centerXMm: bounds.centerXMm,
              centerYMm: bounds.centerYMm,
              widthMm: Math.max(4, bounds.widthMm),
              heightMm: Math.max(4, bounds.heightMm),
            };
          }
          return el;
        })
      );
    },
    [activeFill, activePage, updateActivePageElements]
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
      setSelectedElementIds([converted.id]);
      setEditingVectorElementId(converted.id);
      showToast('Trazo convertido en forma vectorial editable.');
    },
    [activeFill, activePage, showToast, updateActivePageElements]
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
    setContextMenu(null);

    switch (action) {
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
        if (activePage) {
          setSelectedElementIds(
            activePage.elements
              .filter((el) => el.visible !== false)
              .map((el) => el.id)
          );
        }
        break;
      case 'group':
        handleGroupSelected();
        break;
      case 'ungroup':
        handleUngroupSelected();
        break;
      case 'crop':
        if (target && isImageElement(target)) {
          setCropTargetId(target.id);
        } else if (selectedImageElements[0]) {
          setCropTargetId(selectedImageElements[0].id);
        }
        break;
      case 'replaceImage':
        if (target && isImageElement(target)) {
          setReplaceImageTargetId(target.id);
          replaceImageInputRef.current?.click();
        }
        break;
      case 'fitMargins':
        handleSmartFitSelected('fitMargins');
        break;
      case 'fitPage':
        handleSmartFitSelected('fitPage');
        break;
      case 'openProperties':
        setRightCollapsed(false);
        setRightTab('properties');
        break;
      case 'openFormat':
      case 'openBorders':
        setRightCollapsed(false);
        setRightTab('format');
        break;
      case 'flipH':
        handleFlipSelected('x', isMultiMenu ? undefined : target?.id);
        break;
      case 'flipV':
        handleFlipSelected('y', isMultiMenu ? undefined : target?.id);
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
        setLeftCollapsed(false);
        setLeftTab('templates');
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
        setRightCollapsed(false);
        setRightTab('paper');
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
        setLeftCollapsed(false);
        setLeftTab('shapes');
        break;
    }
  };

  // Native Paste Listener for system clipboard image blobs when pasting with Ctrl+V
  useEffect(() => {
    if (
      view !== 'editor' ||
      printModalOpen ||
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
    printModalOpen,
    cropTargetId,
    urlModalOpen,
    findReplaceOpen,
    insertAssetsIntoProject,
  ]);

  // Keyboard shortcuts inside Editor
  useEffect(() => {
    if (
      view !== 'editor' ||
      printModalOpen ||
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
          setPrintModalPageIds(undefined);
          setPrintModalOpen(true);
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
        } else if (editingVectorElementId) {
          setEditingVectorElementId(null);
        } else if (drawingTool !== 'select') {
          setDrawingTool('select');
        } else {
          setSelectedElementIds([]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    printModalOpen,
    cropTargetId,
    urlModalOpen,
    findReplaceOpen,
    textEditingTarget,
    activePage,
    currentProject,
    clipboardElements.length,
    selectedElementIds,
    contextMenu,
    drawingTool,
    editingVectorElementId,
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

      {/* STUDIO TOP BAR */}
      <header className="h-13 bg-white dark:bg-slate-900 border-b border-[#EDE9FE] dark:border-slate-800 px-3 flex items-center justify-between gap-3 shrink-0 select-none">
        {/* Left: Official layCO Print App Logo + View Navigation */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 pr-2.5 border-r border-[#EDE9FE] dark:border-slate-800 shrink-0">
            <PrintAppBrandLogo size={32} />
            <div className="leading-tight">
              <p className="text-xs font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                Print App
              </p>
              <p className="text-[10px] font-medium text-[#6D28D9] dark:text-[#A78BFA] whitespace-nowrap">
                layCO Software
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setView('projects')}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                view === 'projects'
                  ? 'layco-accent-btn'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Inicio</span>
            </button>

            <button
              type="button"
              disabled={!currentProject}
              onClick={() => setView('editor')}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${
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
              onClick={() => setView('queue')}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                view === 'queue'
                  ? 'layco-accent-btn'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Cola</span>
              {pendingJobs.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono text-[10px]">
                  {pendingJobs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setView('settings')}
              title="Configuración y apariencia"
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                view === 'settings'
                  ? 'layco-accent-btn'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Configuración</span>
            </button>
          </nav>

          {/* Active Project Selector + Inline Editable Name */}
          {view === 'editor' && currentProject && (
            <div className="hidden md:flex items-center gap-1.5 pl-2.5 border-l border-[#EDE9FE] dark:border-slate-800 min-w-0">
              {projects.length > 1 && (
                <select
                  aria-label="Cambiar de proyecto"
                  value={currentProject.id}
                  onChange={(e) => handleOpenProject(e.target.value)}
                  className="h-7 max-w-[130px] rounded-lg border border-[#EDE9FE] dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#7C3AED] cursor-pointer"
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
                className="text-xs font-semibold text-slate-900 dark:text-white bg-transparent border border-transparent hover:border-[#DDD6FE] dark:hover:border-slate-700 focus:border-[#7C3AED] focus:bg-white dark:focus:bg-slate-800 rounded-lg px-2 py-1 min-w-[130px] max-w-[200px] focus:outline-none truncate"
              />
            </div>
          )}
        </div>

        {/* Right: Auto-save + Undo/Redo + Quick Actions + Help + Export & Print */}
        <div className="flex items-center gap-1.5 shrink-0">
          {view === 'editor' && currentProject && (
            <>
              {/* Auto-save green status pill */}
              <span className="hidden lg:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                {saveState === 'saving' ? (
                  <span>Guardando...</span>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Guardado automáticamente</span>
                  </>
                )}
              </span>

              {/* Quick Undo / Redo */}
              <div className="hidden sm:flex items-center gap-0.5 mr-0.5">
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

              {/* Configurable Quick Access Buttons */}
              <div className="hidden xl:flex items-center gap-1 pr-2 border-r border-[#EDE9FE] dark:border-slate-800">
                {settings.quickActions.includes('import') && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Acceso rápido: Importar imágenes"
                    className="h-8 px-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                  </button>
                )}
                {settings.quickActions.includes('templates') && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeftCollapsed(false);
                      setLeftTab('templates');
                    }}
                    title="Acceso rápido: Plantillas de impresión"
                    className="h-8 px-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                )}
                {settings.quickActions.includes('save') && (
                  <button
                    type="button"
                    onClick={handleSaveNow}
                    title="Acceso rápido: Guardar ahora (Ctrl+S)"
                    className="h-8 px-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleQuickExportPdf}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-[#F5F3FF] dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A78BFA]" />
                <span className="hidden sm:inline">Exportar PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setResumeJobContext(null);
                  setPrintModalPageIds(undefined);
                  setPrintModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg layco-accent-btn text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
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
          onResumeJob={handleResumeJob}
          onOpenQueue={() => setView('queue')}
          onOpenSettings={() => setView('settings')}
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}

      {view === 'editor' && currentProject && activePage && (
        <div className="flex-1 flex flex-col min-h-0">
          <RibbonToolbar
            activeTab={ribbonTab}
            onSelectTab={setRibbonTab}
            page={activePage}
            hasSelection={selectedElementIds.length > 0}
            selectedCount={selectedElementIds.length}
            hasGroupedSelection={selectedElements.some((el) => Boolean(el.groupId))}
            hasImageSelection={selectedImageElements.length > 0}
            canPaste={clipboardElements.length > 0}
            canUndo={historyPast.length > 0}
            canRedo={historyFuture.length > 0}
            zoom={zoom}
            drawingTool={drawingTool}
            drawingColor={drawingColor}
            drawingWidthMm={drawingWidthMm}
            showRulers={settings.showRulers}
            showGrid={settings.showGrid}
            snapToGrid={settings.snapToGrid}
            showMarginGuides={settings.showMarginGuides}
            snapToGuides={settings.snapToGuides}
            leftCollapsed={leftCollapsed}
            rightCollapsed={rightCollapsed}
            textEditingTarget={textEditingTarget}
            activeTextFormat={activeTextFormat}
            formatPainterArmed={Boolean(formatPainterArmed)}
            spellCheckEnabled={settings.spellCheckEnabled !== false}
            customTextStyles={settings.customTextStyles ?? []}
            textCounts={textCounts}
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
            onOpenOutlinePanel={() => {
              setLeftCollapsed(false);
              setLeftTab('outline');
            }}
            onSaveVersionSnapshot={() => handleSaveVersionSnapshot()}
            onToggleLeftPanel={() => setLeftCollapsed((c) => !c)}
            onToggleRightPanel={() => setRightCollapsed((c) => !c)}
            onImportImages={() => fileInputRef.current?.click()}
            onImportFromUrl={() => setUrlModalOpen(true)}
            onPasteSystemClipboard={handlePasteSystemClipboard}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onCut={handleCutSelected}
            onCopy={handleCopySelected}
            onPaste={handlePaste}
            onDuplicate={handleDuplicateSelected}
            onDelete={handleDeleteSelected}
            onRotate={handleRotateSelected}
            onAlign={handleAlignSelected}
            onDistribute={handleDistributeSelected}
            onLayerAction={handleLayerAction}
            onToggleLockSelected={() => handleToggleLockSelected()}
            onGroupSelected={handleGroupSelected}
            onUngroupSelected={handleUngroupSelected}
            onApplyQuickTemplate={handleApplyQuickTemplate}
            onChangePaperPreset={handleChangePaperPresetQuick}
            onToggleOrientation={handleToggleOrientationQuick}
            onOpenCropModal={() => {
              if (selectedImageElements[0]) {
                setCropTargetId(selectedImageElements[0].id);
              }
            }}
            onResetCrop={() => handleSmartFitSelected('restoreOriginal')}
            onSmartFit={handleSmartFitSelected}
            onApplyStyleToTemplate={handleApplyImageStyleToTemplate}
            onInsertShape={handleInsertShape}
            onAddPage={handleAddPage}
            onDuplicatePage={() => handleDuplicatePage(activePage.id)}
            onSetDrawingTool={setDrawingTool}
            onSetDrawingColor={setDrawingColor}
            onSetDrawingWidth={setDrawingWidthMm}
            onZoomChange={setZoom}
            onZoomPreset={(mode) => zoomCommandRef.current?.(mode)}
            onToggleViewFlag={async (flag) => {
              const next = {
                ...settings,
                [flag]: !settings[flag],
              };
              await updateAndPersistSettings(next);
            }}
            onOpenPrintPreview={() => {
              setResumeJobContext(null);
              setPrintModalPageIds(undefined);
              setPrintModalOpen(true);
            }}
            onExportPdf={handleQuickExportPdf}
            onOpenQueue={() => setView('queue')}
            onOpenRightFormatTab={() => {
              setRightCollapsed(false);
              setRightTab('format');
            }}
            onOpenLeftTab={(tab) => {
              setLeftCollapsed(false);
              setLeftTab(tab);
            }}
            onFlipSelected={(axis) => handleFlipSelected(axis)}
          />

          <div className="flex-1 flex min-h-0">
            <LeftStudioPanel
              collapsed={leftCollapsed}
              activeTab={leftTab}
              onChangeTab={setLeftTab}
              onToggleCollapse={() => setLeftCollapsed((c) => !c)}
              pages={currentProject.pages}
              activePage={activePage}
              unit={currentProject.unit}
              selectedElementIds={selectedElementIds}
              assets={assets}
              savedTemplates={savedTemplates}
              recentJobs={jobs}
              canUndo={historyPast.length > 0}
              canRedo={historyFuture.length > 0}
              undoCount={historyPast.length}
              redoCount={historyFuture.length}
              drawingTool={drawingTool}
              onSetDrawingTool={setDrawingTool}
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
              headings={documentHeadings}
              versions={projectVersions}
              onJumpToHeading={handleJumpToHeading}
              onSaveVersionSnapshot={handleSaveVersionSnapshot}
              onRestoreVersionSnapshot={handleRestoreVersionSnapshot}
              onDeleteVersionSnapshot={handleDeleteVersionSnapshot}
              onSelectPage={(pageId) => {
                commitProjectChange(
                  (prev) => ({ ...prev, activePageId: pageId }),
                  false
                );
                setSelectedElementIds([]);
                setTextEditingTarget('none');
                setEditingVectorElementId(null);
              }}
              onAddPage={handleAddPage}
              onDuplicatePage={handleDuplicatePage}
              onDeletePage={handleDeletePage}
              onMovePage={handleMovePage}
              onTogglePagePrint={handleTogglePagePrint}
              onImportImages={() => fileInputRef.current?.click()}
              onImportFromUrl={handleImportFromUrl}
              onPasteSystemClipboard={handlePasteSystemClipboard}
              onInsertExistingAsset={(asset) => insertAssetsIntoProject([asset])}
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
              onUndo={handleUndo}
              onRedo={handleRedo}
              onOpenQueue={() => setView('queue')}
              onPageContextMenu={(x, y, pageObj) =>
                setContextMenu({
                  x,
                  y,
                  kind: 'page',
                  targetElement: null,
                  targetPage: pageObj,
                })
              }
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
            />

            <EditorCanvas
              page={activePage}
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
              drawingColor={drawingColor}
              drawingWidthMm={drawingWidthMm}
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
              onDropFiles={handleImportImageFiles}
              onThumbnailGenerated={handleThumbnailGenerated}
              onOpenContextMenu={(x, y, kind, targetElement) =>
                setContextMenu({ x, y, kind, targetElement })
              }
              onSetTextEditingTarget={setTextEditingTarget}
              onChangeDocumentHtml={handleChangeDocumentHtml}
              onChangeTextBoxHtml={handleChangeTextBoxHtml}
              onInsertTextBoxAt={handleInsertTextBoxAt}
              onConsumeFormatPainter={() => {
                setFormatPainterArmed(null);
                showToast('Formato aplicado.');
              }}
              onSelectionFormatChange={setActiveTextFormat}
              onPickEyedropperColor={handlePickEyedropperColor}
              onBucketFillElement={handleBucketFillElement}
              onBucketFloodFillImage={handleBucketFloodFillImage}
              onCreateVectorPath={handleCreateVectorPath}
              onUpdateVectorElement={handleUpdateVectorElement}
              onConvertDrawingToShape={handleConvertDrawingToShape}
              onExitVectorEditing={() => setEditingVectorElementId(null)}
              zoomCommandRef={zoomCommandRef}
            />

            <PropertiesPanel
              collapsed={rightCollapsed}
              activeTab={rightTab}
              onChangeTab={setRightTab}
              onToggleCollapse={() => setRightCollapsed((c) => !c)}
              page={activePage}
              unit={currentProject.unit}
              settings={settings}
              selectedElements={selectedElements}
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
              onSelectElements={setSelectedElementIds}
              onMoveElementLayer={(id, dir) =>
                handleLayerAction(
                  dir === 'up' ? 'forward' : dir === 'down' ? 'backward' : dir,
                  id
                )
              }
              onToggleElementVisible={(id) =>
                handleUpdateSingleElement(id, (el) => ({
                  ...el,
                  visible: el.visible === false ? true : false,
                }))
              }
              onToggleElementLocked={(id) => handleToggleLockSelected(id)}
              onDeleteElementById={handleDeleteElementById}
              onAlignSelected={handleAlignSelected}
              onDistributeSelected={handleDistributeSelected}
              onGroupSelected={handleGroupSelected}
              onUngroupSelected={handleUngroupSelected}
              onToggleLockAllSelected={() => handleToggleLockSelected()}
              onDuplicateSelected={handleDuplicateSelected}
              onDeleteSelected={handleDeleteSelected}
              onRecordRecentColor={handleRecordRecentColor}
              onAddFavoriteColor={handleAddFavoriteColor}
              onSaveCustomPalettes={handleSaveCustomPalettes}
              onActivateEyedropper={() => setDrawingTool('eyedropper')}
            />
          </div>
        </div>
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
          canPaste={clipboardElements.length > 0}
          showGrid={settings.showGrid}
          showRulers={settings.showRulers}
          showMarginGuides={settings.showMarginGuides}
          onAction={handleContextMenuAction}
          onClose={() => setContextMenu(null)}
        />
      )}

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

      {/* Print Preview & PDF Export Modal */}
      {printModalOpen && currentProject && (
        <PrintPreviewModal
          project={currentProject}
          initialSelectedPageIds={printModalPageIds}
          resumeJob={resumeJobContext}
          onClose={() => {
            setPrintModalOpen(false);
            setResumeJobContext(null);
            setPrintModalPageIds(undefined);
          }}
          onSavePrintJob={handleSavePrintJob}
        />
      )}

      {/* Help & Shortcuts Modal */}
      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
    </div>
  );
}
