import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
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
  Plus,
  Printer,
  Redo2,
  Settings,
  Undo2,
  X,
  Zap,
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
import { buildCompositeTextPreset } from './lib/textTemplates';
import { NewProjectTemplateModal } from './components/NewProjectTemplateModal';
import { ProjectTypeChooser, type ProjectHubMode } from './components/ProjectTypeChooser';
import { ScreenplayEditor } from './components/ScreenplayEditor';
import {
  createDefaultScreenplayDocument,
  createScreenplayBlock,
  renameCharacterAcrossBlocks,
  renumberScenesSequentially,
  syncCharactersFromBlocks,
} from './lib/screenplayEngine';
import { PresentationEditorHeader } from './components/PresentationEditorHeader';
import { PresentationRibbon, type PresentationTool } from './components/PresentationRibbon';
import { SlidePanel } from './components/SlidePanel';
import { PresentationCanvasStage } from './components/PresentationCanvasStage';
import { MotionTimelineDock } from './components/MotionTimelineDock';
import {
  AnimationsGalleryModal,
  TransitionsGalleryModal,
} from './components/PresentationGalleries';
import type { PreviewControllerState } from './components/PresentationObjectInspector';
import { PresentationPlayer } from './components/PresentationPlayer';
import { ExportPresentationModal } from './components/ExportPresentationModal';
import { AiPresentationModal } from './components/AiPresentationModal';
import {
  computeSlideDurationMs,
  createAnimationFromPreset,
  duplicateSlidePreservingMotionKeys,
  MOTION_PRESETS,
  SLIDE_16_9_MM,
  SLIDE_THEME_PALETTES,
} from './lib/motionEngine';
import {
  applyTextStylePatch,
  replacePlainTextPreservingStyle,
} from './lib/presentationTextHelpers';
import {
  createDefaultDataFlowStore,
} from './lib/dataFlowEngine';
import {
  buildComparisonSlideFromDataset,
  DEFAULT_GHOST_FRAME_CONFIG,
  matchesCustomShortcut,
  propagateLayerSync,
} from './lib/motionEcosystemEngine';
import { DataFlowStudioModal } from './components/DataFlowStudioModal';
import { WarpStudioModal } from './components/WarpStudioOverlay';
import {
  GhostFrameSettingsModal,
  LayerSyncModal,
  SceneFlowModal,
  SnapMotionModal,
} from './components/EcosystemPanels';
import {
  normalizePresentationPrefs,
  PresentationSettingsModal,
} from './components/PresentationSettingsModal';
import type {
  CardTemplateMeta,
  PresentationEditorPrefs,
  PresentationSettings,
  SceneFlowCategory,
  ScreenplayDocument,
  ScreenplayElementType,
  ScreenplayViewMode,
} from './types/print';
import { EditorCanvas } from './components/EditorCanvas';
import type { AlignAction } from './components/EditorToolbar';
import { FindReplaceModal } from './components/FindReplaceModal';
import { ChangelogModal } from './components/ChangelogModal';
import { HelpModal } from './components/HelpModal';
import { LabelEditorModal } from './components/LabelEditorModal';
import { GridUploadWizardModal } from './components/GridUploadWizardModal';
import {
  IdCardCreatorModal,
  type IdCardModalFinishResult,
} from './components/IdCardCreatorModal';
import { HelperReviewModal } from './components/HelperReviewModal';
import {
  HelperPanel,
  type HelperPanelSection,
} from './components/HelperPanel';
import { CompanionQuickWidget } from './components/CompanionQuickWidget';
import { CompanionCallOverlay } from './components/CompanionCallOverlay';
import { ImageAiModifierModal } from './components/ImageAiModifierModal';
import { ImageViewerModal } from './components/ImageViewerModal';
import { PrintAppBrandLogo } from './components/icons/PrintAppIcons';
import { LeftStudioPanel } from './components/LeftStudioPanel';
import { PrintCenterView } from './components/PrintCenterView';
import { PrintQueueView } from './components/PrintQueueView';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { PricingFloatingWidget } from './components/PricingFloatingWidget';
import { PropertiesPanel } from './components/PropertiesPanel';
import { RibbonToolbar } from './components/RibbonToolbar';
import { ScannerModal, type ScannerCommitOptions } from './components/ScannerModal';
import { deriveThemeVars } from './lib/themeHarmony';
import {
  countVisibleHtmlChars,
  injectTypoAtHtmlEnd,
  sliceHtmlByVisibleChars,
} from './lib/htmlTypewriter';
import { CHANGELOG_KNOWLEDGE_SUMMARY } from './lib/changelogWikiData';
import { isCvProject, saveCvToRepository } from './lib/cvRepository';
import {
  HEADER_STYLE_PRESETS,
  PAGE_NUMBER_FORMAT_OPTIONS,
  normalizeHeaderFooterSettings,
} from './lib/headerFooterUtils';
import {
  HELPER_SLASH_COMMANDS,
  type HelperChatMessage,
  type HelperChatMode,
  type HelperElementOp,
  type HelperHeaderFooterPatch,
  type HelperPagePatch,
  type HelperPendingEdit,
  type HelperSelectionContext,
  type HelperStylePatch,
  type HelperSummaryCommentDto,
  type HelperVisionLayerDto,
  type HelperWebSource,
} from './lib/helperTypes';
import { speakCompanionText, stopCompanionSpeech } from './lib/voiceCompanion';
import {
  DEFAULT_ACTIVE_FORMAT,
  type ActiveTextFormatState,
  type CapturedInlineFormat,
  type RichTextCommandApi,
} from './components/RichTextSurface';
import { SettingsView } from './components/SettingsView';
import {
  DEFAULT_AI_PERMISSIONS,
  DEFAULT_AI_VOICE,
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
  saveImageAsset,
  savePrintJob,
  saveProject,
  saveProjectVersion,
  saveSettings,
  updateCustomAssetScope,
  updateImageAssetScope,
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
import { StudioDragOverlay } from './components/StudioDragOverlay';
import {
  type ActiveStudioDrag,
  type StudioDragPayload,
  type StudioDragVisual,
  type StudioSheetHit,
} from './lib/studioDrag';
import {
  createDefaultPage,
  getPaperDimensionsForPreset,
  SCENE_PX_PER_MM,
} from './lib/paperFormats';
import {
  downloadBlob,
  exportPageElementToPngBlob,
  generateProjectPdf,
} from './lib/pdfEngine';
import { triggerFastDirectDomPrint } from './lib/platformAdapter';
import {
  buildProjectPagesFromStarterTemplate,
  type TemplateCustomizationOptions,
} from './lib/projectTemplates';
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
  isCuadroShape,
  isLineLikeShape,
  isMarcoShape,
  SHAPE_CATALOG,
  VECTOR_ICONS,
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
  type DocumentComment,
  type DocumentHeadingItem,
  type DrawingTool,
  type FillStyle,
  type ImageAsset,
  type ImageCropRect,
  type ImageWrapMode,
  type LeftPanelTab,
  type MarginsMm,
  type MotionPreset,
  type PageDocument,
  type PageDrawingElement,
  type PageElement,
  type PageIconElement,
  type PageImageElement,
  type PageNumberFormat,
  type PageNumberPosition,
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
  const [dashboardInitialSection, setDashboardInitialSection] = useState<
    'inicio' | 'cv-repo'
  >('inicio');
  const [settingsInitialTab, setSettingsInitialTab] = useState<
    'apariencia' | 'ia' | 'cv-repo' | 'calculadora'
  >('apariencia');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [projects, setProjects] = useState<PrintProject[]>([]);
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [assets, setAssets] = useState<ImageAsset[]>([]);
  const [customAssets, setCustomAssets] = useState<SavedCustomAsset[]>([]);
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([]);
  const [docHistory, setDocHistory] = useState<{
    past: PrintProject[];
    present: PrintProject | null;
    future: PrintProject[];
  }>({ past: [], present: null, future: [] });
  const currentProject = docHistory.present;
  const historyPast = docHistory.past;
  const historyFuture = docHistory.future;
  const textUndoBurstRef = useRef<{ key: string; lastAt: number }>({
    key: '',
    lastAt: 0,
  });
  const [isLoaded, setIsLoaded] = useState(false);

  // Studio UI layout state
  const [ribbonTab, setRibbonTab] = useState<RibbonCategory>('inicio');
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('images');
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [leftRailCollapsed, setLeftRailCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [viewLayout, setViewLayout] = useState<
    'single' | 'double' | 'continuous'
  >('continuous');
  const [activeStudioDrag, setActiveStudioDrag] =
    useState<ActiveStudioDrag | null>(null);
  const [boingDropTrigger, setBoingDropTrigger] = useState<{
    nonce: number;
    elementIds: string[];
  } | null>(null);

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
  const [imageViewerTarget, setImageViewerTarget] = useState<PageImageElement | null>(null);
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
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerChargeCount, setScannerChargeCount] = useState(0);
  const [labelEditorOpen, setLabelEditorOpen] = useState(false);
  const [gridWizardState, setGridWizardState] = useState<{
    open: boolean;
    gridType: '3x3' | '6x1';
  }>({ open: false, gridType: '3x3' });
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [newProjectStep, setNewProjectStep] = useState<'chooser' | 'document'>('chooser');
  const [newProjectHubMode, setNewProjectHubMode] = useState<ProjectHubMode>('select');
  const [docModalInitialSection, setDocModalInitialSection] = useState<'templates' | 'blank' | 'custom'>('templates');
  const [presPlaybackMs, setPresPlaybackMs] = useState<number | null>(null);
  const [presSelectedElId, setPresSelectedElId] = useState<string | null>(null);
  const [presTransitionOpen, setPresTransitionOpen] = useState(false);
  const [presAnimGalleryOpen, setPresAnimGalleryOpen] = useState(false);
  const [presExportOpen, setPresExportOpen] = useState(false);
  const [presAiOpen, setPresAiOpen] = useState(false);
  const [presActiveTool, setPresActiveTool] = useState<PresentationTool>('select');
  const [presBucketColor, setPresBucketColor] = useState<string>('#2563EB');
  const [presPreviewPreset, setPresPreviewPreset] = useState<import('./types/print').MotionPreset | null>(null);
  const [presPreview, setPresPreview] = useState<PreviewControllerState>({
    active: false,
    playing: false,
    scope: 'element',
    targetElementId: null,
    timeMs: 0,
    durationMs: 1200,
    loop: false,
    speed: 1,
  });
  const [presCopiedSlides, setPresCopiedSlides] = useState<PageDocument[]>([]);
  const [presDataFlowModal, setPresDataFlowModal] = useState<{ open: boolean; tab: 'variables' | 'tables' | 'lab' }>({ open: false, tab: 'variables' });
  const [presWarpTarget, setPresWarpTarget] = useState<PageImageElement | null>(null);
  const [presGhostSettingsOpen, setPresGhostSettingsOpen] = useState(false);
  const [presSnapMotionOpen, setPresSnapMotionOpen] = useState(false);
  const [presLayerSyncOpen, setPresLayerSyncOpen] = useState(false);
  const [presSceneFlowOpen, setPresSceneFlowOpen] = useState(false);
  const [presSettingsModal, setPresSettingsModal] = useState<{
    open: boolean;
    tab: 'interfaz' | 'navegacion' | 'edicion' | 'animacion' | 'presentacion';
  }>({ open: false, tab: 'navegacion' });
  const presImageInputRef = useRef<HTMLInputElement | null>(null);
  const presSvgInputRef = useRef<HTMLInputElement | null>(null);
  const [presentingState, setPresentingState] = useState<{
    open: boolean;
    startIndex: number;
    presenterMode: boolean;
  }>({ open: false, startIndex: 0, presenterMode: false });
  const [idCardModalState, setIdCardModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit-single' | 'edit-all';
    targetElementId?: string;
    initialMeta?: CardTemplateMeta;
    initialCardName?: string;
  }>({ open: false, mode: 'create' });
  const idCardModalOpen = idCardModalState.open;
  const setIdCardModalOpen = useCallback((open: boolean) => {
    setIdCardModalState((prev) => ({ ...prev, open, mode: 'create' }));
  }, []);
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
  const [screenplayActiveBlockId, setScreenplayActiveBlockId] = useState<string | null>(null);

  // Helper AI Studio State
  const [helperOpen, setHelperOpen] = useState(false);
  const [helperSection, setHelperSection] = useState<HelperPanelSection>('chat');
  const [helperChatMode, setHelperChatMode] = useState<HelperChatMode>('edit');
  const [helperMessages, setHelperMessages] = useState<HelperChatMessage[]>([]);
  const [helperBusy, setHelperBusy] = useState(false);
  const [helperPendingEdit, setHelperPendingEdit] =
    useState<HelperPendingEdit | null>(null);
  const [helperReviewOpen, setHelperReviewOpen] = useState(false);
  const [liveSelectionSnapshot, setLiveSelectionSnapshot] = useState<{
    text: string;
    html: string;
  }>({ text: '', html: '' });
  const [aiModifierTarget, setAiModifierTarget] = useState<PageImageElement | null>(null);
  const [aiModifierInitialPrompt, setAiModifierInitialPrompt] = useState('');
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
  const [commentBusyId, setCommentBusyId] = useState<string | null>(null);
  const [proactivePrompt, setProactivePrompt] = useState<string | null>(null);
  const [proactiveQuickReplies, setProactiveQuickReplies] = useState<string[]>([
    'Dame tu opinión sobre esta hoja',
    'Resúmeme el documento',
    '¿Qué mejorarías visualmente?',
  ]);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [callModeOpen, setCallModeOpen] = useState(false);
  const [callActionLabel, setCallActionLabel] = useState<string | null>(null);
  const helperTypoStateRef = useRef<{ editId: string; stage: number; atChar: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const globalFileInputRef = useRef<HTMLInputElement | null>(null);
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

  // Apply Dark Mode & Hue-Consistent Custom Accent Theme CSS Variables
  useEffect(() => {
    const root = document.documentElement;
    const isDark = settings.themeMode === 'dark';
    root.classList.toggle('dark', isDark);
    root.classList.toggle('layco-no-motion', settings.smoothTransitionsEnabled === false);
    root.classList.toggle('layco-no-boing', settings.boingDropEnabled === false);
    root.classList.toggle('layco-no-tilt', settings.mouseSwayEnabled === false);
    root.classList.toggle('layco-density-compact', settings.uiDensity === 'compact');
    root.classList.toggle('layco-corners-sharp', settings.uiCornerStyle === 'sharp');

    const vars = deriveThemeVars({
      isDark,
      baseTheme: settings.baseTheme,
      accentColor: settings.accentColor || '#6D28D9',
      accentGradientTo: settings.accentGradientTo || '#7C3AED',
      accentType: settings.accentType === 'gradient' ? 'gradient' : 'solid',
      buttonColorMode: settings.buttonColorMode || 'follow-accent',
      buttonColorType: settings.buttonColorType === 'solid' ? 'solid' : 'gradient',
      buttonColor: settings.buttonColor || settings.accentColor || '#6D28D9',
      buttonColorTo: settings.buttonColorTo || settings.accentGradientTo || '#9333EA',
      bgPreset: settings.bgGradientPreset || 'obsidian-purple',
      customBgFrom: settings.bgGradientFrom,
      customBgTo: settings.bgGradientTo,
      bgIntensity: settings.bgGradientIntensity ?? 0.78,
    });

    root.style.setProperty('--layco-accent', vars.accent);
    root.style.setProperty('--layco-accent-2', vars.accent2);
    root.style.setProperty('--layco-accent-on', vars.accentOn);
    root.style.setProperty('--layco-accent-text', vars.accentText);
    root.style.setProperty(
      '--layco-accent-bg',
      settings.accentType === 'gradient'
        ? `linear-gradient(135deg, ${vars.accent}, ${vars.accent2})`
        : vars.accent
    );
    root.style.setProperty('--layco-btn-bg', vars.btnBg);
    root.style.setProperty('--layco-btn-on', vars.btnOn);
    root.style.setProperty('--layco-btn-glow', vars.btnGlow);
    root.style.setProperty('--layco-accent-soft', vars.accentSoft);
    root.style.setProperty('--layco-accent-border', vars.accentBorder);
    root.style.setProperty('--layco-accent-ring', vars.accentRing);
    root.style.setProperty('--layco-accent-glow', vars.accentGlow);
    root.style.setProperty('--layco-bg-grad-from', vars.bgFrom);
    root.style.setProperty('--layco-bg-grad-to', vars.bgTo);
    root.style.setProperty('--layco-bg-grad-alpha', vars.bgAlpha);
    root.style.setProperty('--layco-panel-base', vars.panelBase);
    root.style.setProperty('--layco-panel-bottom', vars.panelBottom);
    root.style.setProperty('--layco-card-base', vars.cardBase);
    root.style.setProperty('--layco-card-bottom', vars.cardBottom);
    root.style.setProperty('--layco-neutral-top', vars.neutralTop);
    root.style.setProperty('--layco-neutral-bottom', vars.neutralBottom);
    root.style.setProperty('--layco-neutral-hover-top', vars.neutralHoverTop);
    root.style.setProperty('--layco-neutral-hover-bottom', vars.neutralHoverBottom);
    root.style.setProperty('--layco-neutral-border', vars.neutralBorder);
    root.style.setProperty('--layco-neutral-text', vars.neutralText);
    root.style.setProperty('--layco-surface', vars.surface);
    root.style.setProperty('--layco-surface-elevated', vars.surfaceElevated);
    root.style.setProperty('--layco-surface-hover', vars.surfaceHover);
    root.style.setProperty('--layco-border', vars.border);
    root.style.setProperty('--layco-panel-border', vars.panelBorder);
    root.style.setProperty('--layco-card-border', vars.cardBorder);
    root.style.setProperty('--layco-scroll-thumb', vars.scrollThumb);

    const strength =
      settings.dragDropWobbleEnabled === false
        ? 0
        : settings.dragDropWobbleStrength ?? 1;
    root.style.setProperty('--layco-wobble-deg', `${(3.2 * strength).toFixed(2)}deg`);
  }, [
    settings.themeMode,
    settings.baseTheme,
    settings.accentType,
    settings.accentColor,
    settings.accentGradientTo,
    settings.buttonColorMode,
    settings.buttonColorType,
    settings.buttonColor,
    settings.buttonColorTo,
    settings.bgGradientPreset,
    settings.bgGradientFrom,
    settings.bgGradientTo,
    settings.bgGradientIntensity,
    settings.dragDropWobbleEnabled,
    settings.dragDropWobbleStrength,
    settings.smoothTransitionsEnabled,
    settings.boingDropEnabled,
    settings.mouseSwayEnabled,
    settings.uiDensity,
    settings.uiCornerStyle,
  ]);

  // Lightweight rAF mouse-follow tilt/sway on [data-layco-tilt] interactive cards & swatches
  useEffect(() => {
    if (settings.mouseSwayEnabled === false) return;
    let rafId = 0;
    let activeEl: HTMLElement | null = null;
    const strength = Math.max(0.2, Math.min(2, settings.dragDropWobbleStrength ?? 1));
    const maxDeg = 4.5 * Math.min(1.4, strength);

    const resetEl = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.removeProperty('--layco-tilt-x');
      el.style.removeProperty('--layco-tilt-y');
      el.style.removeProperty('--layco-tilt-lift');
      el.style.removeProperty('--layco-tilt-scale');
    };

    const onMove = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.('[data-layco-tilt]') as HTMLElement | null;
      if (activeEl && activeEl !== target) {
        resetEl(activeEl);
        activeEl = null;
      }
      if (!target) return;
      activeEl = target;
      const cx = e.clientX;
      const cy = e.clientY;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!activeEl) return;
        const rect = activeEl.getBoundingClientRect();
        if (rect.width < 8 || rect.height < 8) return;
        const nx = (cx - rect.left) / rect.width - 0.5;
        const ny = (cy - rect.top) / rect.height - 0.5;
        activeEl.style.setProperty('--layco-tilt-y', `${(nx * maxDeg * 2).toFixed(2)}deg`);
        activeEl.style.setProperty('--layco-tilt-x', `${(-ny * maxDeg * 2).toFixed(2)}deg`);
        activeEl.style.setProperty('--layco-tilt-lift', '-2px');
        activeEl.style.setProperty('--layco-tilt-scale', '1.015');
      });
    };

    const onLeaveWindow = () => {
      resetEl(activeEl);
      activeEl = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('blur', onLeaveWindow);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('pointermove', onMove);
      window.removeEventListener('blur', onLeaveWindow);
      resetEl(activeEl);
    };
  }, [settings.mouseSwayEnabled, settings.dragDropWobbleStrength]);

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

  const presPrefs = useMemo(
    () => normalizePresentationPrefs(settings.presentationPrefs),
    [settings.presentationPrefs]
  );

  const updatePresPrefs = useCallback(
    (patch: Partial<PresentationEditorPrefs>) => {
      const next = normalizePresentationPrefs({ ...settings.presentationPrefs, ...patch });
      if (patch.timelineVisible === false) {
        setPresPlaybackMs(null);
      }
      void updateAndPersistSettings({ ...settings, presentationPrefs: next });
    },
    [settings, updateAndPersistSettings]
  );

  // Safe customizable Presentation Editor shortcuts (never hijack text inputs)
  useEffect(() => {
    if (view !== 'editor' || !currentProject || currentProject.projectType !== 'presentation' || presentingState.open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      const ghostShortcut = currentProject.presentationSettings?.ghostFrame?.shortcut || presPrefs.shortcuts.ghostFrame || 'Shift+O';
      if (matchesCustomShortcut(e, ghostShortcut)) {
        e.preventDefault();
        commitProjectChange((prev) => {
          const gf = { ...DEFAULT_GHOST_FRAME_CONFIG, ...(prev.presentationSettings?.ghostFrame ?? {}) };
          return {
            ...prev,
            presentationSettings: {
              ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
              ghostFrame: { ...gf, enabled: !gf.enabled },
            },
          };
        });
        return;
      }
      if (matchesCustomShortcut(e, presPrefs.shortcuts.panTool)) {
        e.preventDefault();
        setPresActiveTool((t) => (t === 'hand' ? 'select' : 'hand'));
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'v') { setPresActiveTool('select'); return; }
        if (k === 'l') { setPresActiveTool('lasso'); return; }
        if (k === 'p') { setPresActiveTool('pen'); return; }
        if (k === 'g') { setPresActiveTool('bucket'); return; }
        if (k === 't') { setPresActiveTool('text'); return; }
        if (k === 'z') { setPresActiveTool('zoom'); return; }
      }
      if (matchesCustomShortcut(e, presPrefs.shortcuts.prevSlide)) {
        e.preventDefault();
        const idx = currentProject.pages.findIndex((p) => p.id === currentProject.activePageId);
        if (idx > 0) {
          commitProjectChange((prev) => ({ ...prev, activePageId: prev.pages[idx - 1].id }), false);
        }
        return;
      }
      if (matchesCustomShortcut(e, presPrefs.shortcuts.nextSlide)) {
        e.preventDefault();
        const idx = currentProject.pages.findIndex((p) => p.id === currentProject.activePageId);
        if (idx >= 0 && idx < currentProject.pages.length - 1) {
          commitProjectChange((prev) => ({ ...prev, activePageId: prev.pages[idx + 1].id }), false);
        }
        return;
      }
      if (matchesCustomShortcut(e, presPrefs.shortcuts.firstSlide)) {
        e.preventDefault();
        if (currentProject.pages[0]) {
          commitProjectChange((prev) => ({ ...prev, activePageId: prev.pages[0].id }), false);
        }
        return;
      }
      if (matchesCustomShortcut(e, presPrefs.shortcuts.lastSlide)) {
        e.preventDefault();
        const last = currentProject.pages[currentProject.pages.length - 1];
        if (last) commitProjectChange((prev) => ({ ...prev, activePageId: last.id }), false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, currentProject, presentingState.open, presPrefs.shortcuts]);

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

  const presSelectedEl = useMemo(() => {
    if (!activePage || !presSelectedElId) return null;
    return activePage.elements.find((e) => e.id === presSelectedElId) ?? null;
  }, [activePage, presSelectedElId]);

  const stopPresPreview = useCallback(() => {
    setPresPreviewPreset(null);
    setPresPreview((prev) => ({
      ...prev,
      active: false,
      playing: false,
      timeMs: 0,
    }));
  }, []);

  const startPresPreview = useCallback(
    (scope: 'element' | 'slide', targetId?: string) => {
      if (!activePage) return;
      setPresPreviewPreset(null);
      if (scope === 'element') {
        const tid = targetId ?? presSelectedElId;
        const el = activePage.elements.find((e) => e.id === tid);
        if (!tid || !el) return;
        const anims = el.animations ?? [];
        const endMs =
          anims.length > 0
            ? Math.max(...anims.map((a) => a.startMs + (a.delayMs ?? 0) + a.durationMs))
            : 1000;
        setPresPreview((prev) => ({
          ...prev,
          active: true,
          playing: true,
          scope: 'element',
          targetElementId: tid,
          timeMs: 0,
          durationMs: Math.max(400, endMs),
        }));
      } else {
        const endMs = computeSlideDurationMs(activePage);
        setPresPreview((prev) => ({
          ...prev,
          active: true,
          playing: true,
          scope: 'slide',
          targetElementId: null,
          timeMs: 0,
          durationMs: Math.max(800, endMs),
        }));
      }
    },
    [activePage, presSelectedElId]
  );

  const startPresetPreview = useCallback(
    (preset: MotionPreset) => {
      if (!presSelectedElId) return;
      setPresPreviewPreset(preset);
      setPresPreview((prev) => ({
        ...prev,
        active: true,
        playing: true,
        scope: 'preset',
        targetElementId: presSelectedElId,
        timeMs: 0,
        durationMs: Math.max(350, preset.durationMs),
      }));
    },
    [presSelectedElId]
  );

  useEffect(() => {
    if (!presPreview.active || !presPreview.playing) return;
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTs) * (presPreview.speed || 1);
      lastTs = now;
      let shouldContinue = true;
      setPresPreview((prev) => {
        if (!prev.active || !prev.playing) {
          shouldContinue = false;
          return prev;
        }
        const nextTime = prev.timeMs + dt;
        if (nextTime >= prev.durationMs) {
          if (prev.loop) {
            return { ...prev, timeMs: 0 };
          }
          shouldContinue = false;
          if (prev.scope === 'preset') {
            window.setTimeout(() => setPresPreviewPreset(null), 0);
          }
          return { ...prev, active: false, playing: false, timeMs: 0 };
        }
        return { ...prev, timeMs: nextTime };
      });
      if (shouldContinue) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [presPreview.active, presPreview.playing, presPreview.speed, presPreview.loop]);

  useEffect(() => {
    stopPresPreview();
  }, [activePage?.id, view, stopPresPreview]);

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

  const resetProjectHistory = useCallback((project: PrintProject | null) => {
    textUndoBurstRef.current = { key: '', lastAt: 0 };
    setDocHistory({ past: [], present: project, future: [] });
  }, []);

  const patchProjectSilent = useCallback(
    (updater: (prev: PrintProject) => PrintProject) => {
      setDocHistory((h) => {
        if (!h.present) return h;
        const next = updater(h.present);
        if (next === h.present) return h;
        return { ...h, present: next };
      });
    },
    []
  );

  // Project mutation helper with atomic Undo stack
  const commitProjectChange = useCallback(
    (updater: (prev: PrintProject) => PrintProject, recordUndo = true) => {
      if (recordUndo) {
        textUndoBurstRef.current = { key: '', lastAt: 0 };
      }
      setDocHistory((h) => {
        if (!h.present) return h;
        const nextRaw = updater(h.present);
        const next: PrintProject = {
          ...nextRaw,
          updatedAt: Date.now(),
        };
        if (!recordUndo) {
          return { ...h, present: next };
        }
        return {
          past: [...h.past.slice(-49), h.present],
          present: next,
          future: [],
        };
      });
    },
    []
  );

  // Burst-grouped Undo recording for typing in document body or text boxes
  const commitTextChangeBurst = useCallback(
    (burstKey: string, updater: (prev: PrintProject) => PrintProject) => {
      const now = Date.now();
      const burst = textUndoBurstRef.current;
      const startNewStep = burst.key !== burstKey || now - burst.lastAt > 600;
      textUndoBurstRef.current = { key: burstKey, lastAt: now };

      setDocHistory((h) => {
        if (!h.present) return h;
        const nextRaw = updater(h.present);
        if (nextRaw === h.present) return h;
        const next: PrintProject = {
          ...nextRaw,
          updatedAt: Date.now(),
        };
        if (startNewStep) {
          return {
            past: [...h.past.slice(-49), h.present],
            present: next,
            future: [],
          };
        }
        return {
          ...h,
          present: next,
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
      patchProjectSilent(() => stamped);
      setProjects((prev) =>
        prev.map((p) => (p.id === stamped.id ? stamped : p))
      );
      setSaveState('saved');
      showToast('Proyecto guardado localmente.');
    } catch {
      setErrorBanner('No se pudo guardar el proyecto en IndexedDB.');
    }
  }, [currentProject, patchProjectSilent, showToast]);

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0 || !currentProject) return;
    textUndoBurstRef.current = { key: '', lastAt: 0 };
    const previous = historyPast[historyPast.length - 1];
    setDocHistory((h) => {
      if (h.past.length === 0 || !h.present) return h;
      const prevProj = h.past[h.past.length - 1];
      return {
        past: h.past.slice(0, -1),
        present: prevProj,
        future: [h.present, ...h.future.slice(0, 49)],
      };
    });
    const prevPage =
      previous.pages.find((pg) => pg.id === previous.activePageId) ??
      previous.pages[0];
    setSelectedElementIds((prevIds) =>
      prevPage
        ? prevIds.filter((id) => prevPage.elements.some((el) => el.id === id))
        : []
    );
    if (textEditingTarget !== 'none' && textEditingTarget !== 'document') {
      const stillExists = previous.pages.some((pg) =>
        pg.elements.some((el) => el.id === textEditingTarget)
      );
      if (!stillExists) setTextEditingTarget('none');
    }
  }, [historyPast, currentProject, textEditingTarget]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0 || !currentProject) return;
    textUndoBurstRef.current = { key: '', lastAt: 0 };
    const next = historyFuture[0];
    setDocHistory((h) => {
      if (h.future.length === 0 || !h.present) return h;
      const nextProj = h.future[0];
      return {
        past: [...h.past.slice(-49), h.present],
        present: nextProj,
        future: h.future.slice(1),
      };
    });
    const nextPage =
      next.pages.find((pg) => pg.id === next.activePageId) ?? next.pages[0];
    setSelectedElementIds((prevIds) =>
      nextPage
        ? prevIds.filter((id) => nextPage.elements.some((el) => el.id === id))
        : []
    );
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
    savedTemplate?: SavedTemplate;
    marginMm?: number;
    customWidthMm?: number;
    customHeightMm?: number;
    customization?: TemplateCustomizationOptions;
    customPages?: PageDocument[];
    postAction?: 'edit' | 'print' | 'save';
    cvQuestionnaireData?: PrintProject['cvQuestionnaireData'];
  }) => {
    const resolvedMargin = options.marginMm ?? settings.defaultMarginMm;
    let pages: PageDocument[];
    if (options.customPages && options.customPages.length > 0) {
      pages = options.customPages;
    } else if (
      options.savedTemplate?.kind === 'project' &&
      options.savedTemplate.projectPages &&
      options.savedTemplate.projectPages.length > 0
    ) {
      pages = options.savedTemplate.projectPages.map((pg, idx) => ({
        ...pg,
        id: crypto.randomUUID(),
        title: pg.title || `Página ${idx + 1}`,
        elements: pg.elements.map((el) => ({ ...el, id: crypto.randomUUID() })),
        documentContent: pg.documentContent
          ? { ...pg.documentContent }
          : undefined,
        marginsMm: { ...pg.marginsMm },
        backgroundFill: pg.backgroundFill ? { ...pg.backgroundFill } : undefined,
      }));
    } else if (options.templateId) {
      pages = buildProjectPagesFromStarterTemplate(
        options.templateId,
        {
          preset: options.preset,
          orientation: options.orientation,
          marginMm: resolvedMargin,
          spacingMm: settings.defaultSpacingMm,
          customWidthMm: options.customWidthMm,
          customHeightMm: options.customHeightMm,
        },
        options.customization
      );
    } else {
      pages = [
        createDefaultPage(1, {
          preset: options.preset,
          orientation: options.orientation,
          marginMm: resolvedMargin,
          spacingMm: settings.defaultSpacingMm,
          customWidthMm: options.customWidthMm,
          customHeightMm: options.customHeightMm,
        }),
      ];
    }
    const now = Date.now();
    const project: PrintProject = {
      id: crypto.randomUUID(),
      name: options.name,
      clientName: options.clientName,
      unit: options.savedTemplate?.unit ?? settings.defaultUnit,
      projectType: 'document',
      cvQuestionnaireData: options.cvQuestionnaireData,
      headerFooter: options.savedTemplate?.headerFooter
        ? { ...options.savedTemplate.headerFooter }
        : undefined,
      pages,
      activePageId: pages[0].id,
      createdAt: now,
      updatedAt: now,
      lastAutoSavedAt: now,
    };

    await saveProject(project);
    setProjects((prev) => [project, ...prev]);
    resetProjectHistory(project);
    setSelectedElementIds([]);
    setEditingVectorElementId(null);

    if (options.postAction === 'print') {
      setResumeJobContext(null);
      setPrintCenterPageIds(undefined);
      setView('print');
    } else if (options.postAction === 'save') {
      setView('projects');
      showToast(`Guardado: ${project.name}`);
    } else {
      setView('editor');
    }

    if (
      settings.cvRepoEnabled &&
      settings.cvRepoAutoSave !== false &&
      isCvProject(project)
    ) {
      const personName = (options.clientName ?? options.name).replace(/^CV:\s*/i, '');
      void saveCvToRepository(project, personName, settings)
        .then((res) => {
          showToast(
            `CV guardado en ${res.folderLabel}: ${res.savedFiles.join(', ')}`
          );
        })
        .catch(() => {
          // Non-blocking auto-save fallback
        });
    }

    if (options.templateId === 'label-tag') {
      setLabelEditorOpen(true);
    } else if (options.templateId === 'grid-3x3') {
      setGridWizardState({ open: true, gridType: '3x3' });
    } else if (options.templateId === 'grid-6x1') {
      setGridWizardState({ open: true, gridType: '6x1' });
    } else if (options.templateId === 'id-card-cr80') {
      setIdCardModalOpen(true);
    }
  };

  const handleOpenProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) {
      setErrorBanner('No se encontró el proyecto seleccionado.');
      return;
    }
    resetProjectHistory(found);
    setSelectedElementIds([]);
    setPresSelectedElId(null);
    setPresPlaybackMs(null);
    setScreenplayActiveBlockId(found.screenplay?.blocks[0]?.id ?? null);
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
      screenplay: orig.screenplay ? structuredClone(orig.screenplay) : undefined,
      createdAt: now,
      updatedAt: now,
    };
    await saveProject(copy);
    setProjects((prev) => [copy, ...prev]);
  };

  const handleConvertProjectToTemplate = async (targetProj?: PrintProject) => {
    const src = targetProj ?? currentProject;
    if (!src) return;
    const clonedPages: PageDocument[] = src.pages.map((pg) => ({
      ...pg,
      id: crypto.randomUUID(),
      elements: pg.elements.map((el) => ({ ...el, id: crypto.randomUUID() })),
      documentContent: pg.documentContent ? { ...pg.documentContent } : undefined,
      marginsMm: { ...pg.marginsMm },
      backgroundFill: pg.backgroundFill ? { ...pg.backgroundFill } : undefined,
    }));
    const first = clonedPages[0];
    const tpl: SavedTemplate = {
      id: crypto.randomUUID(),
      name: src.name,
      description: `${clonedPages.length} ${
        clonedPages.length === 1 ? 'página' : 'páginas'
      } · ${first?.paperPreset ?? 'A4'} ${
        first?.orientation === 'horizontal' ? 'Horizontal' : 'Vertical'
      }`,
      category: 'personalizada',
      kind: 'project',
      unit: src.unit,
      headerFooter: src.headerFooter ? { ...src.headerFooter } : undefined,
      projectPages: clonedPages,
      thumbnailDataUrl: first?.thumbnailDataUrl,
      config: {
        presetId: 'custom',
        name: src.name,
        columns: 1,
        rows: 1,
        spacingMm: first?.spacingMm ?? 4,
        fillCrop: true,
        autoRotateToMatchCell: false,
        distribution: 'horizontal',
        alignment: 'center',
        groupSyncEnabled: false,
      },
      createdAt: Date.now(),
    };
    await saveCustomTemplate(tpl);
    setSavedTemplates((prev) => [tpl, ...prev]);
    showToast(`«${src.name}» guardado en Mis plantillas.`);
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteProject(projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (currentProject?.id === projectId) {
      resetProjectHistory(null);
      setView('projects');
    }
  };

  const handleExportProjectBackup = async (projectId: string) => {
    try {
      const json = await exportProjectBackup(projectId, { laycoFormat: true });
      const proj = projects.find((p) => p.id === projectId);
      const safeName = (proj?.name ?? 'Proyecto')
        .replace(/[^\w\d\-áéíóúÁÉÍÓÚñÑ\s]/g, '')
        .replace(/\s+/g, '_');
      downloadBlob(
        new Blob([json], { type: 'application/json' }),
        `${safeName}.layco`
      );
      showToast(`Exportado en formato .layco con comentarios y recursos.`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'No se pudo exportar el archivo .layco.'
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
      resetProjectHistory(restored);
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

  const findCuadroElementAtPoint = useCallback(
    (page: PageDocument, xMm: number, yMm: number): PageShapeElement | null => {
      for (let i = page.elements.length - 1; i >= 0; i--) {
        const el = page.elements[i];
        if (!isShapeElement(el) || el.visible === false) continue;
        if (!isCuadroShape(el.shapeType) && !el.imageFill) continue;
        const rad = (-el.angle * Math.PI) / 180;
        const dx = xMm - el.centerXMm;
        const dy = yMm - el.centerYMm;
        const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
        const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
        if (Math.abs(lx) <= el.widthMm / 2 && Math.abs(ly) <= el.heightMm / 2) {
          return el;
        }
      }
      return null;
    },
    []
  );

  const assignAssetToCuadro = useCallback(
    (pageId: string, shapeId: string, assetId: string) => {
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === pageId
            ? {
                ...p,
                elements: p.elements.map((el) =>
                  el.id === shapeId && isShapeElement(el)
                    ? {
                        ...el,
                        imageFill: {
                          assetId,
                          fit: el.imageFill?.fit ?? 'cover',
                          offsetX: 0,
                          offsetY: 0,
                          zoom: 1,
                          rotationDeg: 0,
                          flipX: false,
                          flipY: false,
                        },
                      }
                    : el
                ),
              }
            : p
        ),
      }));
      setSelectedElementIds([shapeId]);
      showToast('Imagen colocada dentro del cuadro.');
    },
    [commitProjectChange, showToast]
  );

  const handleImportCuadroImageFile = useCallback(
    async (shapeId: string, file: File) => {
      if (!activePage) return;
      const { imported, errors } = await importImageFiles([file], { scope: 'document', projectId: currentProject?.id });
      if (errors.length > 0) setErrorBanner(errors.join(' '));
      if (imported.length === 0) return;
      const refreshed = await listImageAssets();
      setAssets(refreshed);
      assignAssetToCuadro(activePage.id, shapeId, imported[0].id);
    },
    [activePage, currentProject?.id, assignAssetToCuadro]
  );

  // Unified Import: Word (.docx), PDF (with OCR fallback), TXT or Image files
  const handleImportDocumentFiles = async (
    files: File[],
    options?: {
      forceNewProject?: boolean;
      dropTarget?: { xMm: number; yMm: number; pageId: string };
    }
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

    if (imageFiles.length > 0 && currentProject && view === 'editor') {
      const targetPage =
        (options?.dropTarget?.pageId
          ? currentProject.pages.find((p) => p.id === options.dropTarget?.pageId)
          : undefined) ?? activePage;
      const hitCuadro =
        targetPage && options?.dropTarget
          ? findCuadroElementAtPoint(
              targetPage,
              options.dropTarget.xMm,
              options.dropTarget.yMm
            )
          : null;

      if (targetPage && hitCuadro) {
        const { imported, errors } = await importImageFiles([imageFiles[0]], { scope: 'document', projectId: currentProject.id });
        if (errors.length > 0) setErrorBanner(errors.join(' '));
        if (imported.length > 0) {
          const refreshed = await listImageAssets();
          setAssets(refreshed);
          assignAssetToCuadro(targetPage.id, hitCuadro.id, imported[0].id);
          setBoingDropTrigger({
            nonce: Date.now() + Math.random(),
            elementIds: [hitCuadro.id],
          });
        }
        if (imageFiles.length > 1) {
          await handleImportImageFiles(imageFiles.slice(1));
        }
      } else if (activePage) {
        await handleImportImageFiles(imageFiles);
      }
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
          const importedProjectId = crypto.randomUUID();
          const createdPages = await materializeSelectedImportPages(
            parsed,
            parsed.pages.map((p) => p.pageNumber),
            importedProjectId
          );
          if (createdPages.length === 0) {
            throw new Error('No se detectaron páginas utilizables en el documento.');
          }
          const now = Date.now();
          const newProj: PrintProject = {
            id: importedProjectId,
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
          resetProjectHistory(newProj);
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
        selectedPageNumbers,
        currentProject.id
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

  // Import Images from Device (scoped to current project by default)
  const handleImportImageFiles = async (files: File[]) => {
    if (!activePage || files.length === 0) return;
    const projId = currentProject?.id;
    const { imported, errors } = await importImageFiles(
      files,
      projId ? { scope: 'document', projectId: projId } : undefined
    );
    if (errors.length > 0) {
      setErrorBanner(errors.join(' '));
    }
    if (imported.length === 0) return;
    if (projId) {
      await Promise.all(
        imported.map((a) => updateImageAssetScope(a.id, 'document', projId))
      );
    }
    const refreshed = await listImageAssets();
    setAssets(refreshed);
    insertAssetsIntoProject(imported);
  };

  // Import Images directly into Global Library (works with or without an open project)
  const handleImportGlobalImageFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const { imported, errors } = await importImageFiles(files, { scope: 'global' });
    if (errors.length > 0) {
      setErrorBanner(errors.join(' '));
    }
    if (imported.length === 0) return;
    await Promise.all(
      imported.map((a) => updateImageAssetScope(a.id, 'global', undefined))
    );
    const refreshed = await listImageAssets();
    setAssets(refreshed);
    showToast(`${imported.length} asset(s) añadido(s) a la biblioteca global.`);
  };

  const handleToggleImageAssetScope = async (
    id: string,
    nextScope: 'document' | 'global'
  ) => {
    await updateImageAssetScope(
      id,
      nextScope,
      nextScope === 'document' ? currentProject?.id : undefined
    );
    setAssets(await listImageAssets());
    showToast(
      nextScope === 'global'
        ? 'Asset guardado de forma global para todos tus proyectos.'
        : 'Asset limitado únicamente a este documento.'
    );
  };

  const handleToggleCustomAssetScope = async (
    id: string,
    nextScope: 'document' | 'global'
  ) => {
    await updateCustomAssetScope(
      id,
      nextScope,
      nextScope === 'document' ? currentProject?.id : undefined
    );
    setCustomAssets(await listCustomAssets());
    showToast(
      nextScope === 'global'
        ? 'Forma guardada en Assets globales.'
        : 'Forma limitada a este documento.'
    );
  };

  const handleDuplicateImageAsset = async (asset: ImageAsset) => {
    try {
      const url = await getAssetObjectUrl(asset.id);
      if (!url) return;
      const resp = await fetch(url);
      const blob = await resp.blob();
      const dupName = asset.name.replace(/(\.[^.]+)?$/, '_copia$1');
      const dup = await importImageBlob(blob, dupName);
      if (asset.scope === 'document' && (asset.projectId || currentProject?.id)) {
        await updateImageAssetScope(dup.id, 'document', asset.projectId || currentProject?.id);
      } else {
        await updateImageAssetScope(dup.id, 'global', undefined);
      }
      setAssets(await listImageAssets());
      showToast(`Asset duplicado: ${dupName}`);
    } catch {
      showToast('No se pudo duplicar el asset.');
    }
  };

  // Document Comments CRUD + AI Opinion
  const handleAddCommentOnActivePage = useCallback(
    (payload: {
      quote: string;
      text: string;
      author: 'user' | 'ai';
      kind?: DocumentComment['kind'];
      actionLabel?: string;
      anchorElementId?: string;
    }) => {
      if (!activePage) return;
      const existingCount = activePage.comments?.length ?? 0;
      const commentId = crypto.randomUUID();
      const now = Date.now();
      const newComment: DocumentComment = {
        id: commentId,
        pageId: activePage.id,
        elementId: payload.anchorElementId,
        quote: payload.quote.slice(0, 260),
        anchorYR: Math.min(0.92, Math.max(0.08, 0.12 + (existingCount % 8) * 0.1)),
        kind: payload.kind ?? (payload.author === 'ai' ? 'suggestion' : 'note'),
        author: payload.author,
        actionLabel: payload.actionLabel,
        text: payload.text,
        resolved: false,
        createdAt: now,
        updatedAt: now,
        messages: [
          {
            id: crypto.randomUUID(),
            author: payload.author,
            authorName: payload.author === 'ai' ? 'Lazo IA' : 'Tú',
            text: payload.text,
            createdAt: now,
            actionTag: payload.actionLabel,
          },
        ],
      };
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, comments: [...(p.comments ?? []), newComment] }
            : p
        ),
      }));
      setActiveCommentId(commentId);
      showToast(
        payload.author === 'ai'
          ? 'La IA dejó una burbuja de comentario en la hoja.'
          : 'Comentario anclado en la hoja.'
      );
    },
    [activePage, commitProjectChange, showToast]
  );

  const handleReplyComment = (commentId: string, text: string) => {
    if (!activePage) return;
    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              comments: (p.comments ?? []).map((c) =>
                c.id === commentId
                    ? {
                        ...c,
                        updatedAt: Date.now(),
                        messages: [
                          ...c.messages,
                          {
                            id: crypto.randomUUID(),
                            author: 'user' as const,
                            authorName: 'Tú',
                            text,
                            createdAt: Date.now(),
                          },
                        ],
                      }
                  : c
              ),
            }
          : p
      ),
    }));
  };

  const handleAskAiCommentOpinion = async (commentId: string, userPrompt?: string) => {
    if (!activePage) return;
    const comment = (activePage.comments ?? []).find((c) => c.id === commentId);
    if (!comment) return;
    setCommentBusyId(commentId);
    try {
      const resp = await fetch('/api/helper/comment-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quote: comment.quote,
          thread: comment.messages.map((m) => ({ author: m.author, text: m.text })),
          userPrompt: userPrompt || '',
          language: settings.aiVoice?.language ?? 'es',
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok) throw new Error(data.error || 'No se pudo obtener opinión de la IA.');
      const replyText = data.reply?.trim() || 'Me parece buena idea mantener esta redacción clara.';
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? {
                ...p,
                comments: (p.comments ?? []).map((c) =>
                  c.id === commentId
                      ? {
                          ...c,
                          updatedAt: Date.now(),
                          messages: [
                            ...c.messages,
                            {
                              id: crypto.randomUUID(),
                              author: 'ai' as const,
                              authorName: 'Lazo IA',
                              text: replyText,
                              createdAt: Date.now(),
                            },
                          ],
                        }
                      : c
                  ),
                }
              : p
          ),
        }));
        if (settings.aiVoice?.autoSpeak) {
          setIsAiSpeaking(true);
          speakCompanionText(replyText, settings.aiVoice ?? DEFAULT_AI_VOICE, {
            onEnd: () => setIsAiSpeaking(false),
            onError: () => setIsAiSpeaking(false),
          });
        }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error consultando a la IA.');
    } finally {
      setCommentBusyId(null);
    }
  };

  const handleToggleCommentResolved = (commentId: string) => {
    if (!activePage) return;
    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? {
              ...p,
              comments: (p.comments ?? []).map((c) =>
                c.id === commentId ? { ...c, resolved: !c.resolved } : c
              ),
            }
          : p
      ),
    }));
  };

  const handleDeleteComment = (commentId: string) => {
    if (!activePage) return;
    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id
          ? { ...p, comments: (p.comments ?? []).filter((c) => c.id !== commentId) }
          : p
      ),
    }));
    if (activeCommentId === commentId) setActiveCommentId(null);
  };

  const handleSaveSummaryCache = (summary: string, keyPoints: string[]) => {
    commitProjectChange((prev) => ({
      ...prev,
      aiSummaryCache: { summary, keyPoints, updatedAt: Date.now() },
    }));
  };

  const handleApplyAiModifiedImage = async (
    elementId: string,
    newDataUrl: string,
    mode: 'replace' | 'insert-copy'
  ) => {
    if (!activePage) return;
    const resp = await fetch(newDataUrl);
    const blob = await resp.blob();
    const newAsset = await importImageBlob(blob, `ai_edit_${Date.now()}.png`);
    if (currentProject?.id) {
      await updateImageAssetScope(newAsset.id, 'document', currentProject.id);
    }
    setAssets(await listImageAssets());

    if (mode === 'replace') {
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? {
                ...p,
                elements: p.elements.map((el) =>
                  el.id === elementId && isImageElement(el)
                    ? {
                        ...el,
                        assetId: newAsset.id,
                        naturalWidthPx: newAsset.widthPx,
                        naturalHeightPx: newAsset.heightPx,
                        crop: undefined,
                      }
                    : el
                ),
              }
            : p
        ),
      }));
      showToast('Imagen actualizada con IA.');
    } else {
      const target = activePage.elements.find((e) => e.id === elementId);
      const copyEl = createInitialElementForPage(newAsset, activePage, 1);
      if (target) {
        copyEl.centerXMm = Math.min(activePage.widthMm - 20, target.centerXMm + 8);
        copyEl.centerYMm = Math.min(activePage.heightMm - 20, target.centerYMm + 8);
        copyEl.widthMm = target.widthMm;
        copyEl.heightMm = target.heightMm;
      }
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, elements: [...p.elements, copyEl] }
            : p
        ),
      }));
      setSelectedElementIds([copyEl.id]);
      showToast('Copia editada con IA insertada en la hoja.');
    }
  };

  const handleTriggerProactiveCheck = async () => {
    if (!activePage || !currentProject) return;
    const perms = { ...DEFAULT_AI_PERMISSIONS, ...(settings.aiPermissions || {}) };
    const voice = { ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) };
    if (!perms.readDocumentText) {
      showToast('Activa "Leer texto del documento" en Configuración → Asistente IA.');
      return;
    }
    const textPieces: string[] = [];
    if (activePage.documentContent?.html) {
      textPieces.push(htmlToPlainText(activePage.documentContent.html));
    }
    for (const el of activePage.elements) {
      if (isTextElement(el)) textPieces.push(htmlToPlainText(el.html));
    }
    const plain = textPieces.join('\n').trim().slice(0, 2200);
    try {
      const resp = await fetch('/api/helper/companion-proactive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageTitle: activePage.title,
          pageNumber: activePageIndex + 1,
          plainText: plain,
          elementCount: activePage.elements.length,
          language: voice.language,
          companionMemory: settings.aiCompanionMemory ?? [],
          pageSnapshotBase64: perms.capturePageSnapshots
            ? activePage.thumbnailDataUrl
            : undefined,
        }),
      });
      const data = (await resp.json()) as {
        message?: string;
        quickReplies?: string[];
        suggestedCommentQuote?: string;
        suggestedCommentText?: string;
      };
      if (!resp.ok || !data.message) return;
      setProactivePrompt(data.message);
      if (Array.isArray(data.quickReplies) && data.quickReplies.length > 0) {
        setProactiveQuickReplies(data.quickReplies);
      }
      setHelperMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: data.message!,
          createdAt: Date.now(),
          proactive: true,
          pageNumberRef: activePageIndex + 1,
          actionTag: 'Compañero IA revisando hoja',
          chatMode: 'companion',
        },
      ]);
      if (
        perms.leaveProactiveComments &&
        data.suggestedCommentQuote &&
        data.suggestedCommentText
      ) {
        handleAddCommentOnActivePage({
          quote: data.suggestedCommentQuote,
          text: data.suggestedCommentText,
          author: 'ai',
          kind: 'suggestion',
          actionLabel: 'La IA piensa que esto podría quedar mejor',
        });
      }
      if (voice.autoSpeak) {
        setIsAiSpeaking(true);
        speakCompanionText(data.message, voice, {
          onEnd: () => setIsAiSpeaking(false),
          onError: () => setIsAiSpeaking(false),
        });
      }
    } catch {
      // Quiet fallback if offline
    }
  };

  // Scanner Outputs: Edit as Image, Print Direct, or Save Asset Backup
  const handleScannerEditAsImage = async (
    file: File,
    options: ScannerCommitOptions
  ) => {
    const { imported, errors } = await importImageFiles([file]);
    if (errors.length > 0) setErrorBanner(errors.join(' '));
    if (imported.length === 0) return;
    const asset = imported[0];
    const refreshed = await listImageAssets();
    setAssets(refreshed);

    if (view === 'editor' && currentProject && activePage) {
      insertAssetsIntoProject([asset]);
      showToast('Escaneo insertado como imagen editable.');
      return;
    }

    const orientation: PaperOrientation =
      asset.widthPx > asset.heightPx ? 'horizontal' : 'vertical';
    const basePage = createDefaultPage(1, {
      preset: options.paperPreset,
      orientation,
      marginMm: settings.defaultMarginMm,
      spacingMm: settings.defaultSpacingMm,
    });
    const el = createInitialElementForPage(asset, basePage, 0);
    const pageWithScan: PageDocument = {
      ...basePage,
      title: 'Documento escaneado',
      elements: [el],
    };
    const now = Date.now();
    const scanProject: PrintProject = {
      id: crypto.randomUUID(),
      name: `Escaneo ${new Date().toLocaleDateString('es-MX')}`,
      unit: settings.defaultUnit,
      pages: [pageWithScan],
      activePageId: pageWithScan.id,
      createdAt: now,
      updatedAt: now,
      lastAutoSavedAt: now,
    };
    await saveProject(scanProject);
    setProjects((prev) => [scanProject, ...prev]);
    resetProjectHistory(scanProject);
    setSelectedElementIds([el.id]);
    setDrawingTool('select');
    setView('editor');
    showToast('Escaneo abierto en el editor como imagen editable.');
  };

  const handleScannerPrintDirect = async (
    file: File,
    options: ScannerCommitOptions
  ) => {
    const { imported, errors } = await importImageFiles([file]);
    if (errors.length > 0) setErrorBanner(errors.join(' '));
    if (imported.length === 0) return;
    const asset = imported[0];
    if (options.saveAssetBackup) {
      const refreshed = await listImageAssets();
      setAssets(refreshed);
    }

    const orientation: PaperOrientation =
      asset.widthPx > asset.heightPx ? 'horizontal' : 'vertical';
    const scanPage = createDefaultPage(1, {
      preset: options.paperPreset,
      orientation,
      marginMm: 4,
      spacingMm: 0,
    });
    const el = createInitialElementForPage(asset, scanPage, 0);
    scanPage.elements = [el];
    const now = Date.now();
    const tempProj: PrintProject = {
      id: crypto.randomUUID(),
      name: `Escaneo directo ${new Date().toLocaleTimeString('es-MX')}`,
      unit: settings.defaultUnit,
      pages: [scanPage],
      activePageId: scanPage.id,
      createdAt: now,
      updatedAt: now,
    };

    showToast('Preparando impresión directa del escaneo...');
    const res = await triggerFastDirectDomPrint({
      project: tempProj,
      pages: [scanPage],
      colorMode: options.colorMode,
      orientation: scanPage.orientation,
      paperFormat: options.paperPreset === 'Personalizado' ? 'Original' : options.paperPreset,
      quality: 'high',
    });
    if (res.usedNativeBridge) {
      showToast('Escaneo enviado directamente a la impresora.');
    }
  };

  const handleScannerSaveAssetOnly = async (file: File) => {
    const { imported, errors } = await importImageFiles([file]);
    if (errors.length > 0) setErrorBanner(errors.join(' '));
    if (imported.length === 0) return;
    const refreshed = await listImageAssets();
    setAssets(refreshed);
    showToast('Copia escaneada guardada en Assets.');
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

  // Clean Clipboard Reader (always pastes images as free-floating movable overlays)
  const handlePasteSystemClipboard = useCallback(async () => {
    try {
      const imported = await readImagesFromSystemClipboard();
      if (imported.length > 0) {
        const refreshed = await listImageAssets();
        setAssets(refreshed);
        if (textEditingTarget !== 'none') {
          setTextEditingTarget('none');
          setDrawingTool('select');
        }
        insertAssetsIntoProject(imported);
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
        insertAssetsIntoProject([asset]);
      } catch {
        // Ignore unreadable paste blob
      }
    },
    [insertAssetsIntoProject]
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

  const handleSyncTemplateGroupSize = useCallback(
    (groupId: string, widthScaleRatio: number, heightScaleRatio: number) => {
      commitProjectChange((prev) => ({
        ...prev,
        pages: prev.pages.map((p) => {
          if (p.id === activePage?.id) return p;
          const hasGroup = p.elements.some((e) => e.templateGroupId === groupId);
          if (!hasGroup) return p;
          return {
            ...p,
            elements: p.elements.map((el) => {
              if (el.templateGroupId === groupId && !el.anchoring?.lockSize) {
                return {
                  ...el,
                  widthMm: Number(Math.max(2, el.widthMm * widthScaleRatio).toFixed(2)),
                  heightMm: Number(Math.max(2, el.heightMm * heightScaleRatio).toFixed(2)),
                };
              }
              return el;
            }),
          };
        }),
      }));
    },
    [activePage?.id, commitProjectChange]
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
      const isMarco = isMarcoShape(shapeType);
      const isCuadro = isCuadroShape(shapeType);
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
          type:
            isLine || isMarco || (isCuadro && shapeType !== 'cuadro-polaroid')
              ? 'none'
              : isCuadro
                ? 'solid'
                : activeFill.type,
          color: isLine
            ? drawingColor
            : isCuadro
              ? '#FFFFFF'
              : activeFill.color || settings.accentColor || '#2563EB',
          secondaryColor:
            activeFill.secondaryColor || settings.accentGradientTo || '#0EA5E9',
          opacity: drawingOpacity,
        },
        stroke: {
          enabled: true,
          color: isCuadro
            ? shapeType === 'cuadro-polaroid'
              ? '#CBD5E1'
              : '#64748B'
            : isMarco
              ? settings.accentColor || '#1E293B'
              : drawingColor,
          widthMm: isCuadro ? 0.6 : isMarco ? 1.2 : Math.max(0.4, drawingWidthMm),
          style:
            shapeType === 'dashed-line' || shapeType === 'marco-punteado'
              ? 'dashed'
              : drawingStrokeStyle,
        },
        cornerRadiusMm:
          shapeType === 'rect' ? 3 : shapeType === 'cuadro-redondeado' ? 5 : 0,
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

  // Insert Vector Shape, Decorative Frame (Marco), Image Clip Frame (Cuadro), or Line
  const handleInsertShape = useCallback(
    (
      shapeType: ShapeKind,
      dropCenter?: { xMm: number; yMm: number }
    ): string[] => {
      if (!activePage) return [];
      const def = SHAPE_CATALOG.find((s) => s.shapeType === shapeType);
      const isLine = isLineLikeShape(shapeType);
      const isMarco = isMarcoShape(shapeType);
      const isCuadro = isCuadroShape(shapeType);
      const isSquareOrCircle =
        shapeType === 'square' || shapeType === 'circle' || shapeType === 'star';

      const widthMm = isLine
        ? 90
        : isMarco
          ? shapeType === 'marco-polaroid'
            ? 54
            : 68
          : isCuadro
            ? shapeType === 'cuadro-polaroid'
              ? 54
              : 52
            : isSquareOrCircle
              ? 44
              : 56;
      const heightMm = isLine
        ? 8
        : isMarco
          ? shapeType === 'marco-polaroid'
            ? 66
            : 52
          : isCuadro
            ? shapeType === 'cuadro-polaroid'
              ? 66
              : 52
            : isSquareOrCircle
              ? 44
              : 38;

      const cx = Number(
        (dropCenter?.xMm ?? activePage.widthMm / 2).toFixed(2)
      );
      const cy = Number(
        (dropCenter?.yMm ?? activePage.heightMm / 2).toFixed(2)
      );

      const el: PageShapeElement = {
        kind: 'shape',
        id: crypto.randomUUID(),
        name: def?.label ?? 'Forma',
        shapeType,
        centerXMm: cx,
        centerYMm: cy,
        widthMm,
        heightMm,
        angle: 0,
        opacity: drawingOpacity,
        visible: true,
        fill: {
          type:
            isLine || isMarco || (isCuadro && shapeType !== 'cuadro-polaroid')
              ? 'none'
              : 'solid',
          color: isLine
            ? drawingColor
            : isCuadro
              ? '#FFFFFF'
              : settings.accentColor || '#2563EB',
          secondaryColor: settings.accentGradientTo || '#0EA5E9',
          angle: 45,
          opacity: drawingOpacity,
        },
        stroke: {
          enabled: true,
          color: isCuadro
            ? shapeType === 'cuadro-polaroid'
              ? '#CBD5E1'
              : '#64748B'
            : isMarco
              ? settings.accentColor || '#1E293B'
              : '#1E293B',
          widthMm: isCuadro ? 0.6 : isMarco ? 1.2 : isLine ? 1 : 0.8,
          style:
            shapeType === 'dashed-line' || shapeType === 'marco-punteado'
              ? 'dashed'
              : drawingStrokeStyle,
        },
        cornerRadiusMm:
          shapeType === 'rect' ? 3 : shapeType === 'cuadro-redondeado' ? 5 : 0,
        lockAspectRatio: isSquareOrCircle,
      };

      updateActivePageElements([...activePage.elements, el]);
      setSelectedElementIds([el.id]);
      setPendingShapeToDraw(null);
      setDrawingTool('select');
      return [el.id];
    },
    [
      activePage,
      drawingColor,
      drawingOpacity,
      drawingStrokeStyle,
      settings.accentColor,
      settings.accentGradientTo,
      updateActivePageElements,
    ]
  );

  // Insert SVG Icon, Symbol or Emoji
  const handleInsertIcon = useCallback(
    (
      iconKind: 'svg' | 'emoji' | 'symbol',
      iconKey: string,
      label: string,
      dropCenter?: { xMm: number; yMm: number }
    ): string[] => {
      if (!activePage) return [];
      const el: PageIconElement = {
        kind: 'icon',
        id: crypto.randomUUID(),
        name: label,
        iconKind,
        iconKey,
        color: settings.accentColor || '#1E40AF',
        centerXMm: Number((dropCenter?.xMm ?? activePage.widthMm / 2).toFixed(2)),
        centerYMm: Number((dropCenter?.yMm ?? activePage.heightMm / 2).toFixed(2)),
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
      return [el.id];
    },
    [activePage, settings.accentColor, updateActivePageElements]
  );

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
    (xMm?: number, yMm?: number): string[] => {
      if (!activePage) return [];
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
      return [el.id];
    },
    [activePage, updateActivePageElements]
  );

  const handleInsertTextPreset = useCallback(
    (
      presetId: string,
      dropCenter?: { xMm: number; yMm: number }
    ): string[] => {
      if (!activePage) return [];
      const cx = Number((dropCenter?.xMm ?? activePage.widthMm / 2).toFixed(2));
      const cy = Number((dropCenter?.yMm ?? activePage.heightMm / 2).toFixed(2));
      const accent = settings.accentColor || '#6D28D9';

      const composite = buildCompositeTextPreset(presetId, cx, cy, accent);
      if (composite.length > 0) {
        updateActivePageElements([...activePage.elements, ...composite]);
        const ids = composite.map((el) => el.id);
        setSelectedElementIds(ids);
        setDrawingTool('select');
        setTextEditingTarget('none');
        showToast('Plantilla de texto insertada. Edita sus campos en Propiedades.');
        return ids;
      }

      const fallbackEl: PageTextElement = {
        kind: 'text',
        id: crypto.randomUUID(),
        name: 'Texto prearmado',
        centerXMm: cx,
        centerYMm: cy,
        widthMm: 110,
        heightMm: 30,
        angle: 0,
        opacity: 1,
        visible: true,
        html: createDefaultTextBoxHtml(),
        backgroundColor: 'transparent',
        border: { enabled: false, color: '#DDD6FE', widthMm: 0.4, style: 'solid' },
        cornerRadiusMm: 0,
        paddingMm: 3,
        verticalAlign: 'top',
      };
      updateActivePageElements([...activePage.elements, fallbackEl]);
      setSelectedElementIds([fallbackEl.id]);
      setDrawingTool('select');
      setTextEditingTarget(fallbackEl.id);
      setTimeout(() => richTextApiRef.current?.focus(), 40);
      showToast('Bloque de texto insertado en la hoja.');
      return [fallbackEl.id];
    },
    [activePage, settings.accentColor, showToast, updateActivePageElements]
  );

  const handleInsertCustomAsset = useCallback(
    (
      cAsset: SavedCustomAsset,
      dropCenter?: { xMm: number; yMm: number }
    ): string[] => {
      if (!activePage) return [];
      const cloned: PageShapeElement | PageDrawingElement = {
        ...JSON.parse(JSON.stringify(cAsset.element)),
        id: crypto.randomUUID(),
        centerXMm: Number((dropCenter?.xMm ?? activePage.widthMm / 2).toFixed(2)),
        centerYMm: Number((dropCenter?.yMm ?? activePage.heightMm / 2).toFixed(2)),
      };
      updateActivePageElements([...activePage.elements, cloned]);
      setSelectedElementIds([cloned.id]);
      setDrawingTool('select');
      showToast(`"${cAsset.name}" insertado en la hoja.`);
      return [cloned.id];
    },
    [activePage, showToast, updateActivePageElements]
  );

  const triggerBoingDrop = useCallback((elementIds: string[]) => {
    if (elementIds.length === 0) return;
    setBoingDropTrigger({
      nonce: Date.now() + Math.random(),
      elementIds,
    });
  }, []);

  const handleDropStudioPayload = useCallback(
    (
      payload: Record<string, unknown>,
      xMm: number,
      yMm: number,
      pageId: string
    ) => {
      if (!activePage) return;
      const targetPage =
        currentProject?.pages.find((p) => p.id === pageId) ?? activePage;
      if (pageId !== activePage.id) {
        commitProjectChange(
          (prev) => ({ ...prev, activePageId: pageId }),
          false
        );
      }
      const kind = typeof payload.kind === 'string' ? payload.kind : '';
      if (kind === 'asset-image' && typeof payload.assetId === 'string') {
        const hitCuadro = findCuadroElementAtPoint(targetPage, xMm, yMm);
        if (hitCuadro) {
          assignAssetToCuadro(targetPage.id, hitCuadro.id, payload.assetId);
          triggerBoingDrop([hitCuadro.id]);
          return;
        }
        const matchedAsset = assets.find((a) => a.id === payload.assetId);
        if (matchedAsset) {
          const base = createInitialElementForPage(
            matchedAsset,
            targetPage,
            targetPage.elements.length
          );
          const placed: PageImageElement = {
            ...base,
            centerXMm: Number(
              Math.max(
                base.widthMm / 2,
                Math.min(targetPage.widthMm - base.widthMm / 2, xMm)
              ).toFixed(2)
            ),
            centerYMm: Number(
              Math.max(
                base.heightMm / 2,
                Math.min(targetPage.heightMm - base.heightMm / 2, yMm)
              ).toFixed(2)
            ),
          };
          commitProjectChange((prev) => ({
            ...prev,
            pages: prev.pages.map((p) =>
              p.id === targetPage.id
                ? { ...p, elements: [...p.elements, placed] }
                : p
            ),
          }));
          setSelectedElementIds([placed.id]);
          setDrawingTool('select');
          triggerBoingDrop([placed.id]);
          return;
        }
      }
      if (kind === 'custom-asset' && typeof payload.customAssetId === 'string') {
        const cAsset = customAssets.find((c) => c.id === payload.customAssetId);
        if (cAsset) {
          triggerBoingDrop(handleInsertCustomAsset(cAsset, { xMm, yMm }));
        }
        return;
      }
      if (kind === 'text-box') {
        triggerBoingDrop(handleInsertTextBoxAt(xMm, yMm));
        return;
      }
      if (kind === 'doc-mode') {
        handleToggleDocumentBodyMode();
        return;
      }
      if (kind === 'text-preset' && typeof payload.presetId === 'string') {
        triggerBoingDrop(handleInsertTextPreset(payload.presetId, { xMm, yMm }));
        return;
      }
      if (kind === 'shape' && typeof payload.shapeType === 'string') {
        triggerBoingDrop(
          handleInsertShape(payload.shapeType as ShapeKind, { xMm, yMm })
        );
        return;
      }
      if (
        kind === 'icon' &&
        typeof payload.iconKey === 'string' &&
        typeof payload.label === 'string'
      ) {
        const iconKind =
          payload.iconKind === 'emoji' || payload.iconKind === 'symbol'
            ? payload.iconKind
            : 'svg';
        triggerBoingDrop(
          handleInsertIcon(iconKind, payload.iconKey, payload.label, {
            xMm,
            yMm,
          })
        );
        return;
      }
      if (kind === 'tool' && typeof payload.tool === 'string') {
        if (payload.tool === 'text') {
          triggerBoingDrop(handleInsertTextBoxAt(xMm, yMm));
        } else {
          setDrawingTool(payload.tool as DrawingTool);
        }
      }
    },
    [
      activePage,
      assets,
      assignAssetToCuadro,
      commitProjectChange,
      currentProject?.pages,
      customAssets,
      findCuadroElementAtPoint,
      handleInsertCustomAsset,
      handleInsertIcon,
      handleInsertShape,
      handleInsertTextBoxAt,
      handleInsertTextPreset,
      handleToggleDocumentBodyMode,
      triggerBoingDrop,
    ]
  );

  // Refs to read latest state cleanly inside global window drag listeners
  const studioDragDepsRef = useRef({
    currentProject,
    activePage,
    zoom,
    handleDropStudioPayload,
  });
  studioDragDepsRef.current = {
    currentProject,
    activePage,
    zoom,
    handleDropStudioPayload,
  };
  const studioDragCleanupRef = useRef<(() => void) | null>(null);

  const handleStartStudioDrag = useCallback(
    (
      payload: StudioDragPayload,
      visual: StudioDragVisual,
      e: React.PointerEvent<HTMLElement>
    ) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      studioDragCleanupRef.current?.();

      const startX = e.clientX;
      const startY = e.clientY;
      const dragId = crypto.randomUUID();
      let activated = false;

      const computeSheetHit = (
        clientX: number,
        clientY: number
      ): StudioSheetHit | null => {
        const els = document.elementsFromPoint(clientX, clientY);
        const sheetEl = els.find((el) =>
          el.hasAttribute('data-page-sheet')
        ) as HTMLElement | undefined;
        if (!sheetEl) return null;

        const deps = studioDragDepsRef.current;
        const pageIdAttr = sheetEl.getAttribute('data-page-id');
        const targetPg =
          (pageIdAttr
            ? deps.currentProject?.pages.find((pg) => pg.id === pageIdAttr)
            : undefined) ?? deps.activePage;
        if (!targetPg) return null;

        const rect = sheetEl.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return null;
        const zoomScale =
          rect.width / Math.max(1, targetPg.widthMm) ||
          SCENE_PX_PER_MM * deps.zoom;
        const xMm = Number(
          Math.max(
            0,
            Math.min(targetPg.widthMm, (clientX - rect.left) / zoomScale)
          ).toFixed(2)
        );
        const yMm = Number(
          Math.max(
            0,
            Math.min(targetPg.heightMm, (clientY - rect.top) / zoomScale)
          ).toFixed(2)
        );
        const matchedCuadro =
          payload.kind === 'asset-image'
            ? findCuadroElementAtPoint(targetPg, xMm, yMm)
            : null;

        return {
          pageId: targetPg.id,
          xMm,
          yMm,
          zoomScale,
          matchedCuadro,
          sheetLeftPx: rect.left,
          sheetTopPx: rect.top,
        };
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        window.removeEventListener('keydown', onKeyDown);
        document.body.style.removeProperty('cursor');
        document.body.style.removeProperty('user-select');
        studioDragCleanupRef.current = null;
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (!activated) {
          if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) {
            return;
          }
          activated = true;
          window.getSelection()?.removeAllRanges();
          document.body.style.cursor = 'grabbing';
          document.body.style.userSelect = 'none';
        }
        const sheetHit = computeSheetHit(ev.clientX, ev.clientY);
        setActiveStudioDrag({
          id: dragId,
          payload,
          visual,
          startX,
          startY,
          clientX: ev.clientX,
          clientY: ev.clientY,
          sheetHit,
        });
      };

      const suppressNextClick = () => {
        const stopClick = (cev: MouseEvent) => {
          const target = cev.target as HTMLElement | null;
          if (target?.closest?.('[data-studio-draggable="true"]')) {
            cev.preventDefault();
            cev.stopPropagation();
          }
          window.removeEventListener('click', stopClick, true);
        };
        window.addEventListener('click', stopClick, true);
        window.setTimeout(() => {
          window.removeEventListener('click', stopClick, true);
        }, 90);
      };

      const onPointerUp = (ev: PointerEvent) => {
        cleanup();
        if (!activated) return;
        suppressNextClick();
        const hit = computeSheetHit(ev.clientX, ev.clientY);
        setActiveStudioDrag(null);
        if (hit) {
          studioDragDepsRef.current.handleDropStudioPayload(
            payload as unknown as Record<string, unknown>,
            hit.xMm,
            hit.yMm,
            hit.pageId
          );
        }
      };

      const onPointerCancel = () => {
        cleanup();
        if (activated) {
          setActiveStudioDrag(null);
        }
      };

      const onKeyDown = (kev: KeyboardEvent) => {
        if (kev.key === 'Escape') {
          cleanup();
          setActiveStudioDrag(null);
        }
      };

      studioDragCleanupRef.current = cleanup;
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);
      window.addEventListener('keydown', onKeyDown);
    },
    [findCuadroElementAtPoint]
  );

  useEffect(() => {
    return () => {
      studioDragCleanupRef.current?.();
    };
  }, []);

  const handleChangeDocumentHtml = useCallback(
    (html: string) => {
      if (!activePage) return;
      if ((activePage.documentContent?.html ?? '') === html) return;
      commitTextChangeBurst(`doc:${activePage.id}`, (prev) => {
        const pg = prev.pages.find((p) => p.id === activePage.id);
        if (pg && (pg.documentContent?.html ?? '') === html) return prev;
        return {
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === activePage.id
              ? { ...p, documentContent: { enabled: true, html } }
              : p
          ),
        };
      });
    },
    [activePage, commitTextChangeBurst]
  );

  const handleChangeTextBoxHtml = useCallback(
    (elementId: string, html: string) => {
      if (!activePage) return;
      const existing = activePage.elements.find((el) => el.id === elementId);
      if (existing && isTextElement(existing) && existing.html === html) return;
      commitTextChangeBurst(`tb:${activePage.id}:${elementId}`, (prev) => {
        const pg = prev.pages.find((p) => p.id === activePage.id);
        const cur = pg?.elements.find((el) => el.id === elementId);
        if (!cur || !isTextElement(cur) || cur.html === html) return prev;
        return {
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
        };
      });
    },
    [activePage, commitTextChangeBurst]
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
      if (!target) return;

      // Images support inline insertion into rich text HTML
      if (mode === 'inline' && isImageElement(target)) {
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
        if (isImageElement(el)) {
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
        }
        if (isShapeElement(el) || isIconElement(el)) {
          return { ...el, wrapMode: mode };
        }
        return el;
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
        screenplay: currentProject.screenplay
          ? structuredClone(currentProject.screenplay)
          : undefined,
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
      const clonedScreenplay = snapshot.screenplay
        ? structuredClone(snapshot.screenplay)
        : undefined;
      commitProjectChange((prev) => ({
        ...prev,
        pages: clonedPages,
        activePageId: clonedPages[0]?.id ?? prev.activePageId,
        screenplay: clonedScreenplay ?? prev.screenplay,
      }));
      if (clonedScreenplay) {
        setScreenplayActiveBlockId(clonedScreenplay.blocks[0]?.id ?? null);
      }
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
      patchProjectSilent((prev) => {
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
    [patchProjectSilent]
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

  const handleDirectQuickPrint = async () => {
    if (!currentProject || currentProject.pages.length === 0) return;
    try {
      showToast('Preparando impresión directa...');
      const res = await triggerFastDirectDomPrint({
        project: currentProject,
        pages: currentProject.pages,
        orientation: activePage?.orientation,
        quality: 'high',
      });
      if (res.usedNativeBridge) {
        showToast('Documento enviado directamente a impresora.');
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar la impresión directa.'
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

    resetProjectHistory(project);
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
      // Clicking the active non-select tool (e.g. Cubeta) again returns cleanly to Seleccionar
      // without closing the Dibujar panel.
      if (nextTool !== 'select' && nextTool === drawingTool) {
        previousToolRef.current = null;
        setPendingShapeToDraw(null);
        setDrawingTool('select');
        return;
      }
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
          const isLine = isLineLikeShape(el.shapeType);
          const updated: PageShapeElement = isLine
            ? {
                ...el,
                fill: fillCopy,
                stroke: {
                  widthMm: el.stroke?.widthMm ?? 0.8,
                  style: el.stroke?.style ?? 'solid',
                  enabled: true,
                  color: fillCopy.type === 'none' ? '#000000' : fillCopy.color,
                },
              }
            : { ...el, fill: fillCopy };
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
      showToast('Pintado aplicado.');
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

  const handleBucketFillPageBackground = useCallback(() => {
    if (!activePage) return;
    const fillCopy: FillStyle = {
      ...activeFill,
      stops: activeFill.stops?.map((s) => ({ ...s })),
    };
    commitProjectChange((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePage.id ? { ...p, backgroundFill: fillCopy } : p
      ),
    }));
    if (fillCopy.type !== 'none') {
      void handleRecordRecentColor(fillCopy.color);
    }
    showToast('Fondo de hoja pintado.');
  }, [
    activeFill,
    activePage,
    commitProjectChange,
    handleRecordRecentColor,
    showToast,
  ]);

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
    const targetWrapEl =
      target && (isImageElement(target) || isShapeElement(target) || isIconElement(target))
        ? target
        : selectedElements.find(
            (el) => isImageElement(el) || isShapeElement(el) || isIconElement(el)
          ) ?? null;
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
        setHelperOpen(false);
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
      case 'viewImage':
        if (targetImageEl) setImageViewerTarget(targetImageEl);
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
      case 'modifyImageAi':
        if (targetImageEl) {
          setAiModifierInitialPrompt('');
          const perms = { ...DEFAULT_AI_PERMISSIONS, ...(settings.aiPermissions || {}) };
          if (!perms.allowImageModify) {
            showToast('Activa "Modificar imágenes con IA" en Configuración → Asistente IA.');
            setSettingsInitialTab('ia');
            setView('settings');
          } else {
            setAiModifierTarget(targetImageEl);
          }
        }
        break;
      case 'leaveComment': {
        const selectedTxt =
          liveSelectionSnapshot.text?.trim() ||
          (target && isTextElement(target)
            ? htmlToPlainText(target.html).trim().slice(0, 140)
            : '') ||
          activePage?.title ||
          'Fragmento seleccionado';
        handleAddCommentOnActivePage({
          quote: selectedTxt,
          text: 'Nota añadida sobre este fragmento. Pulsa "Pedir opinión IA" si quieres sugerencias.',
          author: 'user',
          kind: 'note',
          anchorElementId: target?.id,
        });
        break;
      }
      case 'wrapInline':
        if (targetImageEl) void handleChangeImageWrapMode(targetImageEl.id, 'inline');
        break;
      case 'wrapSquare':
        if (targetWrapEl) void handleChangeImageWrapMode(targetWrapEl.id, 'square');
        break;
      case 'wrapTight':
        if (targetWrapEl) void handleChangeImageWrapMode(targetWrapEl.id, 'tight');
        break;
      case 'wrapTopBottom':
        if (targetWrapEl) void handleChangeImageWrapMode(targetWrapEl.id, 'top-bottom');
        break;
      case 'wrapBehind':
        if (targetWrapEl) void handleChangeImageWrapMode(targetWrapEl.id, 'behind');
        break;
      case 'wrapInFront':
        if (targetWrapEl) void handleChangeImageWrapMode(targetWrapEl.id, 'in-front');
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
        setHelperOpen(false);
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
      case 'editCardSingle':
        if (target && isImageElement(target)) {
          setIdCardModalState({
            open: true,
            mode: 'edit-single',
            targetElementId: target.id,
            initialMeta: target.cardMeta,
            initialCardName: target.name.replace(/ - (Frente|Reverso)$/i, ''),
          });
        }
        break;
      case 'editCardAll':
        if (target && isImageElement(target)) {
          setIdCardModalState({
            open: true,
            mode: 'edit-all',
            targetElementId: target.id,
            initialMeta: target.cardMeta,
            initialCardName: target.name.replace(/ - (Frente|Reverso)$/i, ''),
          });
        }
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
        setHelperOpen(false);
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
        // Initialize one harmless typo→backspace correction beat for longer edits
        if (!helperTypoStateRef.current || helperTypoStateRef.current.editId !== prev.id) {
          helperTypoStateRef.current = {
            editId: prev.id,
            stage: prev.totalChars > 35 ? 0 : 99,
            atChar: Math.floor(prev.totalChars * 0.42),
          };
        }
        const ts = helperTypoStateRef.current;
        const step = Math.max(2, Math.ceil(prev.totalChars / 62));
        let nextChars = Math.min(prev.totalChars, prev.revealedChars + step);
        let partial = sliceHtmlByVisibleChars(fullTarget, nextChars);

        if (ts.stage === 0 && nextChars >= ts.atChar) {
          ts.stage = 1;
          partial = injectTypoAtHtmlEnd(sliceHtmlByVisibleChars(fullTarget, ts.atChar), 'xq');
          nextChars = ts.atChar;
          setCallActionLabel('Escribiendo en la hoja...');
        } else if (ts.stage === 1) {
          ts.stage = 2;
          partial = injectTypoAtHtmlEnd(sliceHtmlByVisibleChars(fullTarget, ts.atChar), 'x');
          nextChars = ts.atChar;
          setCallActionLabel('Corrigiendo detalle...');
        } else if (ts.stage === 2) {
          ts.stage = 99;
          partial = sliceHtmlByVisibleChars(fullTarget, ts.atChar);
          nextChars = ts.atChar;
          setCallActionLabel('Escribiendo en la hoja...');
        }

        const composed = composeHelperFinalHtml(prev, partial);
        const isDone = nextChars >= prev.totalChars && ts.stage === 99;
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
        if (isDone) {
          setCallActionLabel(null);
        }

        return {
          ...prev,
          revealedChars: nextChars,
          isAnimating: !isDone,
        };
      });
    }, 32);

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
    textUndoBurstRef.current = { key: '', lastAt: 0 };
    setDocHistory((h) => ({
      past: [...h.past.slice(-49), preAiSnapshot],
      present: h.present,
      future: [],
    }));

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

  const applyHelperElementOpsAnimated = useCallback(
    async (ops: HelperElementOp[], targetPageId: string) => {
      if (!ops.length) return;
      const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

      const resolveTargets = (
        elements: PageElement[],
        op: HelperElementOp
      ): PageElement[] => {
        if (op.targetIds && op.targetIds.length > 0) {
          const set = new Set(op.targetIds);
          return elements.filter((e) => set.has(e.id));
        }
        if (op.targetId) {
          const byId = elements.filter((e) => e.id === op.targetId);
          if (byId.length > 0) return byId;
        }
        if (op.targetName) {
          const q = op.targetName.toLowerCase();
          return elements.filter((e) => (e.name || '').toLowerCase().includes(q));
        }
        return [];
      };

      for (const op of ops) {
        const label = op.label || `Ejecutando: ${op.op}`;
        setCallActionLabel(label);

        if (op.op === 'move' || op.op === 'resize' || op.op === 'rotate' || op.op === 'centerH' || op.op === 'centerV') {
          let snapshot: PageElement[] = [];
          let pageW = 210;
          let pageH = 297;
          commitProjectChange((proj) => {
            const pg = proj.pages.find((p) => p.id === targetPageId);
            if (pg) {
              snapshot = pg.elements;
              pageW = pg.widthMm;
              pageH = pg.heightMm;
            }
            return proj;
          }, false);
          const targets = resolveTargets(snapshot, op);
          if (targets.length === 0) {
            await sleep(160);
            continue;
          }
          const startMap = new Map(
            targets.map((t) => [
              t.id,
              {
                cx: t.centerXMm,
                cy: t.centerYMm,
                w: t.widthMm,
                h: t.heightMm,
                a: t.angle ?? 0,
              },
            ])
          );
          const steps = 10;
          for (let s = 1; s <= steps; s++) {
            const t = easeOut(s / steps);
            commitProjectChange((proj) => ({
              ...proj,
              pages: proj.pages.map((pg) => {
                if (pg.id !== targetPageId) return pg;
                return {
                  ...pg,
                  elements: pg.elements.map((el) => {
                    const st = startMap.get(el.id);
                    if (!st) return el;
                    const nextCx =
                      op.op === 'centerH'
                        ? pageW / 2
                        : op.centerXMm != null
                          ? op.centerXMm
                          : op.deltaXMm != null
                            ? st.cx + op.deltaXMm
                            : st.cx;
                    const nextCy =
                      op.op === 'centerV'
                        ? pageH / 2
                        : op.centerYMm != null
                          ? op.centerYMm
                          : op.deltaYMm != null
                            ? st.cy + op.deltaYMm
                            : st.cy;
                    const nextW = op.widthMm != null ? Math.max(4, op.widthMm) : st.w;
                    const nextH = op.heightMm != null ? Math.max(4, op.heightMm) : st.h;
                    const nextA = op.angle != null ? op.angle : st.a;
                    return {
                      ...el,
                      centerXMm: lerp(st.cx, nextCx, t),
                      centerYMm: lerp(st.cy, nextCy, t),
                      widthMm: lerp(st.w, nextW, t),
                      heightMm: lerp(st.h, nextH, t),
                      angle: lerp(st.a, nextA, t),
                    };
                  }),
                };
              }),
            }), s === steps);
            await sleep(28);
          }
          continue;
        }

        commitProjectChange((proj) => ({
          ...proj,
          pages: proj.pages.map((pg) => {
            if (pg.id !== targetPageId) return pg;
            const targets = resolveTargets(pg.elements, op);
            const targetIdSet = new Set(targets.map((t) => t.id));

            if (op.op === 'group' && targets.length >= 2) {
              const gid = `grp-${crypto.randomUUID().slice(0, 8)}`;
              return {
                ...pg,
                elements: pg.elements.map((el) =>
                  targetIdSet.has(el.id) ? { ...el, groupId: gid } : el
                ),
              };
            }
            if (op.op === 'ungroup' && targets.length > 0) {
              const groupIds = new Set(targets.map((t) => t.groupId).filter(Boolean));
              return {
                ...pg,
                elements: pg.elements.map((el) =>
                  targetIdSet.has(el.id) || (el.groupId && groupIds.has(el.groupId))
                    ? { ...el, groupId: undefined }
                    : el
                ),
              };
            }
            if (op.op === 'delete' && targetIdSet.size > 0) {
              return {
                ...pg,
                elements: pg.elements.filter((el) => !targetIdSet.has(el.id)),
              };
            }
            if (op.op === 'duplicate' && targets.length > 0) {
              const clones = targets.map((t) => ({
                ...t,
                id: crypto.randomUUID(),
                centerXMm: t.centerXMm + 6,
                centerYMm: t.centerYMm + 6,
                name: `${t.name || 'Elemento'} copia`,
              }));
              return { ...pg, elements: [...pg.elements, ...clones] };
            }
            if (op.op === 'bringFront' && targetIdSet.size > 0) {
              const rest = pg.elements.filter((el) => !targetIdSet.has(el.id));
              const moved = pg.elements.filter((el) => targetIdSet.has(el.id));
              return { ...pg, elements: [...rest, ...moved] };
            }
            if (op.op === 'sendBack' && targetIdSet.size > 0) {
              const rest = pg.elements.filter((el) => !targetIdSet.has(el.id));
              const moved = pg.elements.filter((el) => targetIdSet.has(el.id));
              return { ...pg, elements: [...moved, ...rest] };
            }
            if (op.op === 'setWrapMode' && op.wrapMode && targetIdSet.size > 0) {
              return {
                ...pg,
                elements: pg.elements.map((el) =>
                  targetIdSet.has(el.id) &&
                  (isImageElement(el) || isShapeElement(el) || isIconElement(el))
                    ? { ...el, wrapMode: op.wrapMode }
                    : el
                ),
              };
            }
            if (op.op === 'setStyle' && targetIdSet.size > 0) {
              return {
                ...pg,
                elements: pg.elements.map((el) => {
                  if (!targetIdSet.has(el.id)) return el;
                  let next = { ...el };
                  if (op.opacity != null) next.opacity = Math.max(0.05, Math.min(1, op.opacity));
                  if (isShapeElement(next)) {
                    next = {
                      ...next,
                      fill: op.fillColor
                        ? { ...next.fill, type: 'solid' as const, color: op.fillColor }
                        : next.fill,
                      stroke: op.strokeColor || op.strokeWidthMm != null
                        ? {
                            ...next.stroke,
                            enabled: true,
                            color: op.strokeColor ?? next.stroke.color,
                            widthMm: op.strokeWidthMm ?? next.stroke.widthMm,
                          }
                        : next.stroke,
                      cornerRadiusMm: op.cornerRadiusMm ?? next.cornerRadiusMm,
                    };
                  } else if (isIconElement(next) && op.fillColor) {
                    next = {
                      ...next,
                      color: op.fillColor,
                      fill: { type: 'solid' as const, color: op.fillColor, opacity: 1 },
                    };
                  } else if (isTextElement(next) && op.fillColor) {
                    next = { ...next, backgroundColor: op.fillColor };
                  }
                  return next;
                }),
              };
            }
            if (op.op === 'addShape') {
              const newShape: PageShapeElement = {
                id: crypto.randomUUID(),
                kind: 'shape',
                name: op.label || 'Forma IA',
                shapeType: (op.shapeType as ShapeKind) || 'rounded-rect',
                centerXMm: op.centerXMm ?? pg.widthMm / 2,
                centerYMm: op.centerYMm ?? 60,
                widthMm: op.widthMm ?? 60,
                heightMm: op.heightMm ?? 24,
                angle: op.angle ?? 0,
                opacity: op.opacity ?? 1,
                visible: true,
                fill: { type: 'solid', color: op.fillColor || '#EEF2FF', opacity: 1 },
                stroke: {
                  enabled: Boolean(op.strokeColor || op.strokeWidthMm),
                  color: op.strokeColor || '#6366F1',
                  widthMm: op.strokeWidthMm ?? 0.4,
                  style: 'solid',
                },
                cornerRadiusMm: op.cornerRadiusMm ?? 3,
                wrapMode: op.wrapMode ?? 'behind',
              };
              return { ...pg, elements: [...pg.elements, newShape] };
            }
            if (op.op === 'addTextBox') {
              const newBox: PageTextElement = {
                id: crypto.randomUUID(),
                kind: 'text',
                name: op.label || 'Texto IA',
                centerXMm: op.centerXMm ?? pg.widthMm / 2,
                centerYMm: op.centerYMm ?? 70,
                widthMm: op.widthMm ?? 90,
                heightMm: op.heightMm ?? 24,
                angle: op.angle ?? 0,
                opacity: op.opacity ?? 1,
                visible: true,
                backgroundColor: op.fillColor || 'transparent',
                paddingMm: 2.5,
                html: `<p style="font-family:${op.fontFamily || 'Inter, Arial, sans-serif'};font-size:${op.fontSizePt ?? 11}pt;color:${op.color || '#0F172A'};">${(op.text || 'Nuevo texto').replace(/</g, '&lt;')}</p>`,
              };
              return { ...pg, elements: [...pg.elements, newBox] };
            }
            return pg;
          }),
        }));
        await sleep(220);
      }
      setCallActionLabel(null);
      showToast(`Helper completó ${ops.length} acción${ops.length === 1 ? '' : 'es'} en el lienzo.`);
    },
    [commitProjectChange, showToast]
  );

  const handleSendHelperPrompt = useCallback(
    async (
      prompt: string,
      refinement?: { pending: HelperPendingEdit; note: string },
      modeOverride?: HelperChatMode,
      options?: { isCallMode?: boolean }
    ) => {
      if (!activePage || helperBusy) return;
      const trimmed = (refinement ? refinement.note : prompt).trim();
      if (!trimmed) return;
      const effectiveChatMode = modeOverride ?? helperChatMode;

      // Detect @/... or /... slash command hint
      const matchedCmd = HELPER_SLASH_COMMANDS.find((c) =>
        trimmed.toLowerCase().startsWith(c.command.toLowerCase())
      );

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

        const currentHf = normalizeHeaderFooterSettings(currentProject?.headerFooter);
        const elementsContext = activePage.elements.slice(0, 35).map((el) => ({
          id: el.id,
          kind: el.kind,
          name: el.name,
          groupId: el.groupId,
          centerXMm: Math.round(el.centerXMm * 10) / 10,
          centerYMm: Math.round(el.centerYMm * 10) / 10,
          widthMm: Math.round(el.widthMm * 10) / 10,
          heightMm: Math.round(el.heightMm * 10) / 10,
          angle: el.angle ?? 0,
          opacity: el.opacity ?? 1,
          wrapMode:
            isImageElement(el) || isShapeElement(el) || isIconElement(el)
              ? el.wrapMode
              : undefined,
          textPreview: isTextElement(el)
            ? htmlToPlainText(el.html).slice(0, 60)
            : undefined,
          fillColor: isShapeElement(el) ? el.fill?.color : undefined,
        }));

        const resp = await fetch('/api/helper/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            chatMode: effectiveChatMode,
            commandHint: matchedCmd?.command,
            isCallMode: Boolean(options?.isCallMode),
            changelogSummary: CHANGELOG_KNOWLEDGE_SUMMARY,
            selectionContext: activeCtx,
            elementsContext,
            documentContext: {
              projectType:
                currentProject?.projectType === 'presentation'
                  ? 'presentation'
                  : currentProject?.projectType === 'screenplay'
                    ? 'screenplay'
                    : 'document',
              pageTitle: activePage.title,
              paperSummary:
                currentProject?.projectType === 'presentation'
                  ? `Presentación 16:9 (${activePage.widthMm}x${activePage.heightMm}mm)`
                  : currentProject?.projectType === 'screenplay'
                    ? `Guion (${currentProject.screenplay?.format.paperSize ?? 'Letter'}, ${(currentProject.screenplay?.blocks ?? []).filter((b) => b.type === 'scene').length} escenas)`
                    : `${activePage.paperPreset} ${activePage.orientation} (${activePage.widthMm}x${activePage.heightMm}mm)`,
              documentPlainText:
                currentProject?.projectType === 'screenplay'
                  ? (currentProject.screenplay?.blocks ?? [])
                      .slice(0, 45)
                      .map((b) => `[${b.type.toUpperCase()} id=${b.id}] ${b.text}`)
                      .join('\n')
                      .slice(0, 3500)
                  : htmlToPlainText(
                      activePage.documentContent?.html ?? ''
                    ).slice(0, 2500),
              activeScreenplayBlockId:
                currentProject?.projectType === 'screenplay' ? screenplayActiveBlockId : undefined,
              elementCount:
                currentProject?.projectType === 'screenplay'
                  ? currentProject.screenplay?.blocks.length ?? 0
                  : activePage.elements.length,
              skipPageNumbering: Boolean(activePage.skipPageNumbering),
              customPageNumberOverride: activePage.customPageNumberOverride ?? '',
              uniqueHeader: Boolean(activePage.uniqueHeader),
              uniqueFooter: Boolean(activePage.uniqueFooter),
              marginsMm: activePage.marginsMm,
            },
            headerFooterContext: {
              enabled: currentHf.enabled,
              headerPresetId: currentHf.headerPresetId,
              headerText: currentHf.header.text,
              footerText: currentHf.footer.text,
              showPageNumbers: currentHf.showPageNumbers,
              pageNumberFormat: currentHf.pageNumberFormat,
              pageNumberPosition: currentHf.pageNumberPosition,
              allowDualPageNumber: Boolean(currentHf.allowDualPageNumber),
              secondaryPageNumberPosition: currentHf.secondaryPageNumberPosition,
              differentFirstPage: currentHf.differentFirstPage,
              differentOddEven: currentHf.differentOddEven,
            },
            availableHeaderPresets: HEADER_STYLE_PRESETS.map((p) => ({
              id: p.id,
              name: p.name,
            })),
            availableNumberFormats: PAGE_NUMBER_FORMAT_OPTIONS.map((f) => ({
              id: f.id,
              label: f.label,
              preview: f.preview,
            })),
            history: helperMessages.slice(-6).map((m) => ({
              role: m.role,
              text: m.text,
            })),
            previousPlan: refinement?.pending.previousPlan,
            refinementNote: refinement?.note,
            companionMemory: settings.aiCompanionMemory ?? [],
            language: settings.aiVoice?.language ?? 'es',
            allowWebSearch: (settings.aiPermissions?.allowWebSearch ?? true),
            pageSnapshotBase64: settings.aiPermissions?.capturePageSnapshots
              ? activePage.thumbnailDataUrl
              : undefined,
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
          elementOps?: HelperElementOp[];
          headerFooterPatch?: HelperHeaderFooterPatch;
          pagePatch?: HelperPagePatch;
          webSources?: HelperWebSource[];
          presentationActions?: Array<{
            type: string;
            enabled?: boolean;
            targetElementId?: string;
            categoryIndices?: number[];
            morphMode?: string;
            name?: string;
            formula?: string;
            value?: string;
            label?: string;
            body?: string;
            sceneCategory?: string;
            presetId?: string;
            transitionType?: string;
            durationMs?: number;
            color?: string;
            fontFamily?: string;
            fontSizePt?: number;
            textAlign?: string;
            plainText?: string;
            fillColor?: string;
            opacity?: number;
          }>;
          screenplayActions?: Array<{
            type: string;
            afterBlockId?: string;
            targetBlockId?: string;
            blockType?: string;
            text?: string;
            fromName?: string;
            toName?: string;
            viewMode?: string;
            blocks?: Array<{ type: string; text: string }>;
          }>;
        };

        if (!resp.ok) {
          throw new Error(data.error || 'Helper no pudo procesar tu solicitud.');
        }

        const replyText =
          data.reply ||
          (data.hasEdit
            ? 'Listo, estoy aplicando la mejora en tu hoja.'
            : 'He revisado tu documento.');

        const assistantMsg: HelperChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: replyText,
          createdAt: Date.now(),
          planSummary: data.planSummary,
          chatMode: effectiveChatMode,
          webSources: data.webSources,
        };
        setHelperMessages((prev) => [...prev, assistantMsg]);
        if (settings.aiVoice?.autoSpeak || options?.isCallMode) {
          setIsAiSpeaking(true);
          speakCompanionText(replyText, settings.aiVoice ?? DEFAULT_AI_VOICE, {
            onEnd: () => setIsAiSpeaking(false),
            onError: () => setIsAiSpeaking(false),
          });
        }

        // Animated canvas element/group operations (move, resize, rotate, group, wrap, add...)
        if (Array.isArray(data.elementOps) && data.elementOps.length > 0) {
          void applyHelperElementOpsAnimated(data.elementOps, activePage.id);
        }

        // v9.0.0 Presentation Ecosystem AI actions (Undo/Redo-able)
        if (Array.isArray(data.presentationActions) && data.presentationActions.length > 0 && currentProject?.projectType === 'presentation') {
          commitProjectChange((prev) => {
            let next = prev;
            for (const act of data.presentationActions!) {
              if (act.type === 'toggleGhostFrame') {
                const gf = { ...DEFAULT_GHOST_FRAME_CONFIG, ...(next.presentationSettings?.ghostFrame ?? {}) };
                next = {
                  ...next,
                  presentationSettings: {
                    ...(next.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                    ghostFrame: { ...gf, enabled: act.enabled ?? !gf.enabled },
                  },
                };
              } else if (act.type === 'upsertDataFlowVariable' && act.name) {
                const store = next.presentationSettings?.dataFlow ?? createDefaultDataFlowStore();
                const exists = store.variables.find((v) => v.name.toLowerCase() === act.name!.toLowerCase());
                const nextVars = exists
                  ? store.variables.map((v) =>
                      v.id === exists.id
                        ? { ...v, formula: act.formula ?? v.formula, value: act.value ?? v.value, updatedAt: Date.now() }
                        : v
                    )
                  : [
                      ...store.variables,
                      {
                        id: `var-${crypto.randomUUID().slice(0, 8)}`,
                        name: act.name,
                        formula: act.formula,
                        value: act.value ?? 0,
                        scope: (act.formula ? 'formula' : 'global') as 'formula' | 'global',
                        format: 'number' as const,
                        updatedAt: Date.now(),
                      },
                    ];
                next = {
                  ...next,
                  presentationSettings: {
                    ...(next.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                    dataFlow: { ...store, variables: nextVars },
                  },
                };
              } else if (act.type === 'focusChartCategories' && Array.isArray(act.categoryIndices)) {
                next = {
                  ...next,
                  pages: next.pages.map((p) =>
                    p.id !== activePage.id
                      ? p
                      : {
                          ...p,
                          elements: p.elements.map((el) =>
                            el.kind === 'chart' && (!act.targetElementId || el.id === act.targetElementId)
                              ? {
                                  ...el,
                                  focusPoint: {
                                    enabled: act.categoryIndices!.length > 0,
                                    items: act.categoryIndices!.slice(0, 3).map((ci, idx) => ({
                                      categoryIndex: ci,
                                      intensity: 1,
                                      separationPx: 14,
                                      scale: 1.07,
                                      glow: true,
                                      showPercent: true,
                                      revealOrder: idx + 1,
                                    })),
                                    restOpacity: 0.35,
                                    progressiveReveal: false,
                                    durationMs: 420,
                                  },
                                }
                              : el
                          ),
                        }
                  ),
                };
              } else if (act.type === 'setMorphData') {
                next = {
                  ...next,
                  pages: next.pages.map((p) =>
                    p.id !== activePage.id
                      ? p
                      : {
                          ...p,
                          elements: p.elements.map((el) =>
                            el.kind === 'chart' && (!act.targetElementId || el.id === act.targetElementId)
                              ? {
                                  ...el,
                                  morphData: {
                                    enabled: act.enabled ?? true,
                                    mode: (act.morphMode as 'smooth' | 'cinematic' | 'shift' | 'transform' | 'direct') || 'smooth',
                                    trigger: 'onSlideEnter' as const,
                                    durationMs: 700,
                                  },
                                }
                              : el
                          ),
                        }
                  ),
                };
              } else if (act.type === 'addSmartCallout') {
                const targetId = act.targetElementId || presSelectedElId || activePage.elements[0]?.id;
                if (targetId) {
                  next = {
                    ...next,
                    pages: next.pages.map((p) =>
                      p.id !== activePage.id
                        ? p
                        : {
                            ...p,
                            elements: p.elements.map((el) =>
                              el.id === targetId
                                ? {
                                    ...el,
                                    smartCallout: {
                                      enabled: true,
                                      targetElementId: targetId,
                                      label: act.label || 'Nota IA',
                                      body: act.body || '',
                                      connectorStyle: 'curved',
                                      accentColor: '#2563EB',
                                      showArrow: true,
                                      autoAvoid: true,
                                      offsetXMm: 54,
                                      offsetYMm: -32,
                                    },
                                  }
                                : el
                            ),
                          }
                    ),
                  };
                }
              } else if (act.type === 'createScene') {
                const scenes = next.presentationSettings?.scenes ?? [];
                next = {
                  ...next,
                  presentationSettings: {
                    ...(next.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                    scenes: [
                      ...scenes,
                      {
                        id: `sc-${crypto.randomUUID().slice(0, 8)}`,
                        name: act.name || 'Escena IA',
                        category: (act.sceneCategory as SceneFlowCategory) || 'development',
                        color: '#2563EB',
                        slideIds: [activePage.id],
                      },
                    ],
                  },
                };
              } else if (act.type === 'generateComparisonSlide') {
                const store = next.presentationSettings?.dataFlow ?? createDefaultDataFlowStore();
                const ds = store.datasets[0];
                if (ds) {
                  const cmp = buildComparisonSlideFromDataset(next, ds);
                  next = { ...next, pages: [...next.pages, cmp], activePageId: cmp.id };
                }
              } else if (act.type === 'updateElementProps') {
                // Normal property edits NEVER overwrite or remove animations!
                const targetId = act.targetElementId || presSelectedElId;
                if (targetId) {
                  next = {
                    ...next,
                    pages: next.pages.map((p) =>
                      p.id !== activePage.id
                        ? p
                        : {
                            ...p,
                            elements: p.elements.map((el) => {
                              if (el.id !== targetId) return el;
                              let updated = { ...el } as PageElement;
                              if (act.opacity !== undefined) updated.opacity = Math.max(0.05, Math.min(1, act.opacity));
                              if (updated.kind === 'text') {
                                let nextHtml = updated.html;
                                if (act.plainText !== undefined) nextHtml = replacePlainTextPreservingStyle(nextHtml, act.plainText);
                                nextHtml = applyTextStylePatch(nextHtml, {
                                  color: act.color,
                                  fontFamily: act.fontFamily,
                                  fontSizePt: act.fontSizePt,
                                  textAlign: act.textAlign as 'left' | 'center' | 'right' | 'justify' | undefined,
                                });
                                updated = { ...updated, html: nextHtml, ...(act.fillColor ? { backgroundColor: act.fillColor } : {}) };
                              } else if (updated.kind === 'shape' && act.fillColor) {
                                updated = { ...updated, fill: { ...updated.fill, type: 'solid' as const, color: act.fillColor } };
                              } else if (updated.kind === 'icon' && (act.color || act.fillColor)) {
                                const c = act.color || act.fillColor || '#2563EB';
                                updated = { ...updated, color: c, fill: { type: 'solid' as const, color: c } };
                              }
                              return updated;
                            }),
                          }
                    ),
                  };
                }
              } else if (act.type === 'addAnimation') {
                const targetId = act.targetElementId || presSelectedElId;
                const preset = MOTION_PRESETS.find((p) => p.id === act.presetId) || MOTION_PRESETS[0];
                if (targetId && preset) {
                  const newAnim = createAnimationFromPreset(preset, 0);
                  if (act.durationMs) newAnim.durationMs = Math.max(80, act.durationMs);
                  next = {
                    ...next,
                    pages: next.pages.map((p) =>
                      p.id !== activePage.id
                        ? p
                        : {
                            ...p,
                            elements: p.elements.map((el) =>
                              el.id === targetId ? { ...el, animations: [...(el.animations ?? []), newAnim] } : el
                            ),
                          }
                    ),
                  };
                }
              } else if (act.type === 'removeAnimations') {
                const targetId = act.targetElementId || presSelectedElId;
                if (targetId) {
                  next = {
                    ...next,
                    pages: next.pages.map((p) =>
                      p.id !== activePage.id
                        ? p
                        : {
                            ...p,
                            elements: p.elements.map((el) =>
                              el.id === targetId ? { ...el, animations: [] } : el
                            ),
                          }
                    ),
                  };
                }
              } else if (act.type === 'setTransition' && act.transitionType) {
                next = {
                  ...next,
                  pages: next.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          transition: {
                            ...(p.transition ?? { durationMs: 550, easing: { name: 'expoOut' }, advanceOnClick: true }),
                            type: act.transitionType as import('./types/print').TransitionType,
                            durationMs: act.durationMs ?? p.transition?.durationMs ?? 550,
                          },
                        }
                      : p
                  ),
                };
              } else if (act.type === 'previewAnimation') {
                const targetId = act.targetElementId || presSelectedElId;
                const targetEl = activePage.elements.find((e) => e.id === targetId);
                if (targetId && targetEl && (targetEl.animations?.length ?? 0) > 0) {
                  const endMs = Math.max(...targetEl.animations!.map((a) => a.startMs + (a.delayMs ?? 0) + a.durationMs));
                  window.setTimeout(() => {
                    setPresPreview({
                      active: true,
                      playing: true,
                      scope: 'element',
                      targetElementId: targetId,
                      timeMs: 0,
                      durationMs: Math.max(400, endMs),
                      loop: false,
                      speed: 1,
                    });
                  }, 50);
                }
              }
            }
            return next;
          });
        }

        // Screenplay Studio AI Actions (Undo/Redo-able)
        if (
          Array.isArray(data.screenplayActions) &&
          data.screenplayActions.length > 0 &&
          currentProject?.projectType === 'screenplay'
        ) {
          commitProjectChange((prev) => {
            let sp = prev.screenplay ?? createDefaultScreenplayDocument(prev.name);
            const validTypes = new Set<ScreenplayElementType>([
              'scene',
              'action',
              'character',
              'dialogue',
              'parenthetical',
              'transition',
              'shot',
              'act',
              'note',
            ]);
            for (const act of data.screenplayActions!) {
              if (act.type === 'insertBlocks' && Array.isArray(act.blocks) && act.blocks.length > 0) {
                const newBlocks = act.blocks
                  .filter((b) => validTypes.has(b.type as ScreenplayElementType))
                  .map((b) => createScreenplayBlock(b.type as ScreenplayElementType, b.text || ''));
                if (newBlocks.length > 0) {
                  const anchorId = act.afterBlockId || screenplayActiveBlockId;
                  const idx = anchorId ? sp.blocks.findIndex((b) => b.id === anchorId) : -1;
                  const insertAt = idx >= 0 ? idx + 1 : sp.blocks.length;
                  const merged = [
                    ...sp.blocks.slice(0, insertAt),
                    ...newBlocks,
                    ...sp.blocks.slice(insertAt),
                  ];
                  sp = {
                    ...sp,
                    blocks: renumberScenesSequentially(merged),
                    characters: syncCharactersFromBlocks(merged, sp.characters),
                  };
                }
              } else if (act.type === 'updateBlock' && act.targetBlockId) {
                const updatedBlocks = sp.blocks.map((b) => {
                  if (b.id !== act.targetBlockId) return b;
                  const nextType =
                    act.blockType && validTypes.has(act.blockType as ScreenplayElementType)
                      ? (act.blockType as ScreenplayElementType)
                      : b.type;
                  return {
                    ...b,
                    type: nextType,
                    text: act.text ?? b.text,
                    updatedAt: Date.now(),
                  };
                });
                sp = {
                  ...sp,
                  blocks: renumberScenesSequentially(updatedBlocks),
                  characters: syncCharactersFromBlocks(updatedBlocks, sp.characters),
                };
              } else if (act.type === 'renameCharacter' && act.fromName && act.toName) {
                sp = renameCharacterAcrossBlocks(sp, act.fromName, act.toName);
              } else if (act.type === 'setSceneNote' && act.targetBlockId && act.text !== undefined) {
                sp = {
                  ...sp,
                  sceneNotes: {
                    ...sp.sceneNotes,
                    [act.targetBlockId]: {
                      sceneBlockId: act.targetBlockId,
                      note: act.text,
                      status: 'revision',
                    },
                  },
                };
              } else if (act.type === 'setViewMode' && act.viewMode) {
                sp = { ...sp, viewMode: act.viewMode as ScreenplayViewMode };
              }
            }
            return { ...prev, screenplay: sp };
          });
        }

        // Apply optional header/footer/numbering & page-level configuration patches immediately
        if (data.headerFooterPatch || data.pagePatch) {
          const hfPatch = data.headerFooterPatch;
          const pgPatch = data.pagePatch;
          const validFormats = new Set(PAGE_NUMBER_FORMAT_OPTIONS.map((o) => o.id));
          const validPositions = new Set<PageNumberPosition>([
            'header-left',
            'header-center',
            'header-right',
            'footer-left',
            'footer-center',
            'footer-right',
          ]);

          const parseCssFill = (
            rawCss?: string,
            fallbackColor?: string
          ): FillStyle | undefined => {
            const src = (rawCss || fallbackColor || '').trim();
            if (!src) return undefined;
            if (/^transparent|none$/i.test(src)) {
              return { type: 'none', color: '#ffffff', opacity: 0 };
            }
            const linearMatch = src.match(/linear-gradient\(([^)]+)\)/i);
            if (linearMatch) {
              const parts = linearMatch[1].split(',').map((s) => s.trim());
              let angle = 135;
              let colorTokens = parts;
              const angleMatch = parts[0]?.match(/^(-?\d+(?:\.\d+)?)deg$/i);
              if (angleMatch) {
                angle = Number(angleMatch[1]);
                colorTokens = parts.slice(1);
              }
              const hexColors = colorTokens
                .map((t) => t.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/)?.[0])
                .filter((c): c is string => Boolean(c));
              if (hexColors.length >= 2) {
                return {
                  type: 'linear',
                  color: hexColors[0],
                  secondaryColor: hexColors[hexColors.length - 1],
                  angle,
                  stops: hexColors.map((color, idx) => ({
                    color,
                    offset: idx / (hexColors.length - 1),
                  })),
                  opacity: 1,
                };
              }
            }
            const radialMatch = src.match(/radial-gradient\(([^)]+)\)/i);
            if (radialMatch) {
              const hexColors = radialMatch[1]
                .match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g)
                ?.filter(Boolean);
              if (hexColors && hexColors.length >= 2) {
                return {
                  type: 'radial',
                  color: hexColors[0],
                  secondaryColor: hexColors[hexColors.length - 1],
                  stops: hexColors.map((color, idx) => ({
                    color,
                    offset: idx / (hexColors.length - 1),
                  })),
                  opacity: 1,
                };
              }
            }
            const singleHex = src.match(/^#[0-9a-fA-F]{3,8}$/)?.[0];
            if (singleHex) {
              return { type: 'solid', color: singleHex, opacity: 1 };
            }
            return undefined;
          };

          commitProjectChange((proj) => {
            let nextHf = normalizeHeaderFooterSettings(proj.headerFooter);
            if (hfPatch) {
              if (hfPatch.headerPresetId) {
                const preset = HEADER_STYLE_PRESETS.find(
                  (p) => p.id === hfPatch.headerPresetId
                );
                if (preset) {
                  nextHf = {
                    ...nextHf,
                    enabled: true,
                    headerPresetId: preset.id,
                    header: { ...nextHf.header, ...preset.header },
                    footer: { ...nextHf.footer, ...preset.footer },
                    pageNumberPosition:
                      preset.pageNumberPosition ?? nextHf.pageNumberPosition,
                    pageNumberFormat:
                      preset.pageNumberFormat ?? nextHf.pageNumberFormat,
                  };
                }
              }
              if (typeof hfPatch.enabled === 'boolean') nextHf.enabled = hfPatch.enabled;
              if (typeof hfPatch.headerText === 'string') {
                nextHf.header = { ...nextHf.header, text: hfPatch.headerText };
              }
              if (typeof hfPatch.footerText === 'string') {
                nextHf.footer = { ...nextHf.footer, text: hfPatch.footerText };
              }
              if (typeof hfPatch.headerColor === 'string' && hfPatch.headerColor.trim()) {
                nextHf.header = { ...nextHf.header, color: hfPatch.headerColor.trim() };
              }
              if (typeof hfPatch.footerColor === 'string' && hfPatch.footerColor.trim()) {
                nextHf.footer = { ...nextHf.footer, color: hfPatch.footerColor.trim() };
              }
              if (typeof hfPatch.headerFontFamily === 'string' && hfPatch.headerFontFamily.trim()) {
                nextHf.header = {
                  ...nextHf.header,
                  fontFamily: hfPatch.headerFontFamily.trim(),
                };
              }
              if (typeof hfPatch.showPageNumbers === 'boolean') {
                nextHf.showPageNumbers = hfPatch.showPageNumbers;
              }
              if (
                hfPatch.pageNumberFormat &&
                validFormats.has(hfPatch.pageNumberFormat as PageNumberFormat)
              ) {
                nextHf.pageNumberFormat = hfPatch.pageNumberFormat as PageNumberFormat;
              }
              if (
                hfPatch.pageNumberPosition &&
                validPositions.has(hfPatch.pageNumberPosition as PageNumberPosition)
              ) {
                nextHf.pageNumberPosition =
                  hfPatch.pageNumberPosition as PageNumberPosition;
              }
              if (typeof hfPatch.allowDualPageNumber === 'boolean') {
                nextHf.allowDualPageNumber = hfPatch.allowDualPageNumber;
              }
              if (
                hfPatch.secondaryPageNumberPosition &&
                validPositions.has(
                  hfPatch.secondaryPageNumberPosition as PageNumberPosition
                )
              ) {
                nextHf.secondaryPageNumberPosition =
                  hfPatch.secondaryPageNumberPosition as PageNumberPosition;
              }
              if (typeof hfPatch.differentFirstPage === 'boolean') {
                nextHf.differentFirstPage = hfPatch.differentFirstPage;
              }
              if (typeof hfPatch.differentOddEven === 'boolean') {
                nextHf.differentOddEven = hfPatch.differentOddEven;
              }
            }

            const nextPages = pgPatch
              ? proj.pages.map((pg) => {
                  if (pg.id !== activePage.id) return pg;
                  const parsedBg = parseCssFill(
                    pgPatch.backgroundFillCss,
                    pgPatch.backgroundColor
                  );
                  const nextMargins: MarginsMm = pgPatch.marginsMm
                    ? {
                        top:
                          typeof pgPatch.marginsMm.top === 'number'
                            ? Math.max(0, Math.min(60, pgPatch.marginsMm.top))
                            : pg.marginsMm.top,
                        right:
                          typeof pgPatch.marginsMm.right === 'number'
                            ? Math.max(0, Math.min(60, pgPatch.marginsMm.right))
                            : pg.marginsMm.right,
                        bottom:
                          typeof pgPatch.marginsMm.bottom === 'number'
                            ? Math.max(0, Math.min(60, pgPatch.marginsMm.bottom))
                            : pg.marginsMm.bottom,
                        left:
                          typeof pgPatch.marginsMm.left === 'number'
                            ? Math.max(0, Math.min(60, pgPatch.marginsMm.left))
                            : pg.marginsMm.left,
                      }
                    : pg.marginsMm;
                  return {
                    ...pg,
                    ...(parsedBg ? { backgroundFill: parsedBg } : {}),
                    ...(typeof pgPatch.skipPageNumbering === 'boolean'
                      ? { skipPageNumbering: pgPatch.skipPageNumbering }
                      : {}),
                    ...(typeof pgPatch.customPageNumberOverride === 'string'
                      ? {
                          customPageNumberOverride:
                            pgPatch.customPageNumberOverride.trim() || undefined,
                        }
                      : {}),
                    ...(typeof pgPatch.uniqueHeader === 'boolean'
                      ? { uniqueHeader: pgPatch.uniqueHeader }
                      : {}),
                    ...(typeof pgPatch.customHeader === 'string'
                      ? { customHeader: pgPatch.customHeader }
                      : {}),
                    ...(typeof pgPatch.uniqueFooter === 'boolean'
                      ? { uniqueFooter: pgPatch.uniqueFooter }
                      : {}),
                    ...(typeof pgPatch.customFooter === 'string'
                      ? { customFooter: pgPatch.customFooter }
                      : {}),
                    marginsMm: nextMargins,
                  };
                })
              : proj.pages;

            return {
              ...proj,
              ...(hfPatch ? { headerFooter: nextHf } : {}),
              pages: nextPages,
            };
          });
        }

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
      commitProjectChange,
      computeHighlightBoundsMm,
      currentProject?.headerFooter,
      handleHelperFinalize,
      helperBusy,
      helperChatMode,
      helperMessages,
      helperPendingEdit,
      helperSelectionContext,
      applyHelperElementOpsAnimated,
      htmlToPlainText,
      settings.aiCompanionMemory,
      settings.aiPermissions?.allowWebSearch,
      settings.aiPermissions?.capturePageSnapshots,
      settings.aiVoice,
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
      if (!activePage || !currentProject || layers.length === 0) return;
      if (helperPendingEdit) {
        handleHelperFinalize();
      }

      const targetPage = createDefaultPage(currentProject.pages.length + 1, {
        preset: activePage.paperPreset,
        orientation: activePage.orientation,
        marginMm: activePage.marginsMm.top ?? settings.defaultMarginMm,
        spacingMm: activePage.spacingMm,
      });
      targetPage.title = `Reconstrucción IA · Pág. ${currentProject.pages.length + 1}`;
      targetPage.documentContent = { enabled: false, html: '<p><br></p>' };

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
          Math.min(targetPage.widthMm, (layer.wPct / 100) * targetPage.widthMm)
        );
        const hMm = Math.max(
          3,
          Math.min(targetPage.heightMm, (layer.hPct / 100) * targetPage.heightMm)
        );
        const leftMm = Math.max(
          0,
          Math.min(
            targetPage.widthMm - wMm,
            (layer.xPct / 100) * targetPage.widthMm
          )
        );
        const topMm = Math.max(
          0,
          Math.min(
            targetPage.heightMm - hMm,
            (layer.yPct / 100) * targetPage.heightMm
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
              color:
                layer.fillColor && layer.fillColor !== 'transparent'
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

      commitProjectChange((prev) => {
        const activeIdx = prev.pages.findIndex((p) => p.id === activePage.id);
        const insertAt = activeIdx >= 0 ? activeIdx + 1 : prev.pages.length;
        const nextPages = [...prev.pages];
        nextPages.splice(insertAt, 0, targetPage);
        return {
          ...prev,
          pages: nextPages,
          activePageId: targetPage.id,
        };
      });
      setSelectedElementIds([]);

      setHelperPendingEdit({
        id: crypto.randomUUID(),
        pageId: targetPage.id,
        targetKind: 'layers',
        originalElementsSnapshot: [],
        addedLayers: builtLayers,
        revealedLayersCount: 0,
        totalChars: builtLayers.length,
        revealedChars: 0,
        isAnimating: true,
        previousPlan: summary,
        userPrompt: 'Imagen a documento editable por capas',
        highlightBoundsMm: computeHighlightBoundsMm(
          targetPage,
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
          text: `Se creó «${targetPage.title}» con ${builtLayers.length} capas editables: ${summary}`,
          createdAt: Date.now(),
          planSummary: summary,
        },
      ]);
      showToast(
        `Nueva hoja creada con ${builtLayers.length} capas editables.`
      );
    },
    [
      activePage,
      commitProjectChange,
      computeHighlightBoundsMm,
      currentProject,
      handleHelperFinalize,
      helperPendingEdit,
      settings.defaultMarginMm,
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
      const isRangeInput =
        tag === 'INPUT' && (targetEl as HTMLInputElement).type === 'range';
      if (
        (tag === 'INPUT' && !isRangeInput) ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT'
      ) {
        return;
      }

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

      // Unified Ctrl+Z / Ctrl+Y Undo & Redo works everywhere (canvas objects, document body, and text boxes)
      if (mod && key === 'z') {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        e.stopPropagation();
        handleRedo();
        return;
      }

      // While actively typing inside RichTextSurface, let other native text editing keys work
      if (targetEl?.isContentEditable || textEditingTarget !== 'none') {
        if (e.key === 'Escape') {
          setTextEditingTarget('none');
        }
        return;
      }

      if (mod && key === 'c') {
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
      {/* Hidden Multi-Image File Input (Document-scoped) */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) void handleImportImageFiles(files);
          e.target.value = '';
        }}
      />

      {/* Hidden Global Asset File Input */}
      <input
        ref={globalFileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) void handleImportGlobalImageFiles(files);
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

      {/* DEDICATED PRESENTATION EDITOR HEADER (Zero Document print/PDF controls) */}
      {view === 'editor' && currentProject && currentProject.projectType === 'presentation' && (
        <PresentationEditorHeader
          project={currentProject}
          projects={projects}
          saveState={saveState}
          canUndo={historyPast.length > 0}
          canRedo={historyFuture.length > 0}
          onGoHome={() => {
            setDashboardInitialSection('inicio');
            setView('projects');
          }}
          onSwitchProject={handleOpenProject}
          onRenameProject={(name) =>
            commitProjectChange((prev) => ({ ...prev, name }), false)
          }
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSaveAsTemplate={() => void handleConvertProjectToTemplate()}
          onOpenExport={() => setPresExportOpen(true)}
          onStartPresentation={() =>
            setPresentingState({
              open: true,
              startIndex: Math.max(0, activePageIndex),
              presenterMode: false,
            })
          }
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}

      {/* DEDICATED DOCUMENT EDITOR HEADER (Zero Presentation/Screenplay controls) */}
      {view === 'editor' &&
        currentProject &&
        currentProject.projectType !== 'presentation' &&
        currentProject.projectType !== 'screenplay' && (
        <header
          data-no-context-menu="true"
          className="h-12 layco-header-grad border-b px-3.5 flex items-center justify-between gap-3 shrink-0 select-none"
        >
          {/* Left: Clickable Print App Logo (returns to Inicio) + Document Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setDashboardInitialSection('inicio');
                setView('projects');
              }}
              className="flex items-center gap-2 pr-2.5 border-r border-[var(--layco-border)] shrink-0 cursor-pointer"
              title="Volver a Inicio / Proyectos"
            >
              <PrintAppBrandLogo size={28} />
              <div className="leading-tight text-left">
                <p className="text-xs font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  Print App
                </p>
              </div>
            </button>

            <div className="hidden md:flex items-center gap-1.5 min-w-0">
                {projects.length > 1 && (
                  <select
                    aria-label="Cambiar de proyecto"
                    value={currentProject.id}
                    onChange={(e) => handleOpenProject(e.target.value)}
                    className="h-7 max-w-[120px] rounded-lg border border-[#EDE9FE] dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#7C3AED] cursor-pointer"
                  >
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.projectType === 'presentation' ? '[Pres] ' : '[Doc] '}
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
                  onClick={() => void handleConvertProjectToTemplate()}
                  title="Convertir este proyecto en plantilla reutilizable"
                  className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-[#F5F3FF] dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A78BFA]" />
                  <span>A plantilla</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleDirectQuickPrint()}
                  title="Impresión rápida directa sin pasos intermedios"
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-[#F5F3FF] dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span className="hidden xl:inline">Impresión rápida</span>
                </button>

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
          savedTemplates={savedTemplates}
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
          onDeleteSavedTemplate={async (id) => {
            await deleteCustomTemplate(id);
            setSavedTemplates((prev) => prev.filter((t) => t.id !== id));
          }}
          onConvertProjectToTemplate={(proj) => void handleConvertProjectToTemplate(proj)}
          onExportBackup={handleExportProjectBackup}
          onImportBackupFile={handleImportBackupFile}
          onImportDocumentFiles={(files) =>
            void handleImportDocumentFiles(files, { forceNewProject: true })
          }
          onResumeJob={handleResumeJob}
          onOpenQueue={() => setView('queue')}
          onOpenSettings={() => {
            setSettingsInitialTab('apariencia');
            setView('settings');
          }}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenChangelog={() => setChangelogOpen(true)}
          cvRepoEnabled={settings.cvRepoEnabled ?? false}
          cvRepoFolderPath={settings.cvRepoFolderPath ?? ''}
          initialSection={dashboardInitialSection}
          onOpenCvRepoSettings={() => {
            setSettingsInitialTab('cv-repo');
            setView('settings');
          }}
          onPrintProject={(projectId) => {
            const found = projects.find((p) => p.id === projectId);
            if (!found) return;
            resetProjectHistory(found);
            setResumeJobContext(null);
            setPrintCenterPageIds(undefined);
            setView('print');
          }}
          onOpenScanner={() => setScannerOpen(true)}
          onSaveCvToRepo={async (proj) => {
            const personName = (proj.clientName ?? proj.name).replace(/^CV:\s*/i, '');
            const res = await saveCvToRepository(proj, personName, settings);
            showToast(`CV guardado en ${res.folderLabel}: ${res.savedFiles.join(', ')}`);
          }}
          onUpdateCvProject={async (projectId, payload) => {
            const existing = projects.find((p) => p.id === projectId);
            if (!existing) return;
            const updated: PrintProject = {
              ...existing,
              name: payload.name,
              clientName: payload.clientName,
              pages: payload.pages,
              activePageId: payload.pages[0]?.id ?? existing.activePageId,
              cvQuestionnaireData: payload.cvQuestionnaireData,
              updatedAt: Date.now(),
            };
            await saveProject(updated);
            setProjects((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
            if (settings.cvRepoEnabled && settings.cvRepoAutoSave !== false) {
              const personName = (updated.clientName ?? updated.name).replace(/^CV:\s*/i, '');
              try {
                await saveCvToRepository(updated, personName, settings);
              } catch {
                // Silent fallback if folder permission revoked
              }
            }
            if (payload.postAction === 'print') {
              resetProjectHistory(updated);
              setResumeJobContext(null);
              setPrintCenterPageIds(undefined);
              setView('print');
            } else if (payload.postAction === 'save') {
              showToast(`CV actualizado: ${updated.name}`);
            } else {
              resetProjectHistory(updated);
              setView('editor');
            }
          }}
          globalAssets={assets.filter((a) => !a.scope || a.scope === 'global')}
          onUploadGlobalAssets={() => globalFileInputRef.current?.click()}
          onDeleteGlobalAsset={(id) => void handleDeleteGlobalImageAsset(id)}
          onOpenNewProjectHub={(hubMode) => {
            setNewProjectHubMode(hubMode);
            setNewProjectStep('chooser');
            setNewProjectModalOpen(true);
          }}
        />
      )}

      {view === 'editor' && currentProject && activePage && currentProject.projectType === 'presentation' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <input
            ref={presImageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                const dims = await new Promise<{ w: number; h: number }>((resolve) => {
                  const url = URL.createObjectURL(file);
                  const img = new Image();
                  img.onload = () => {
                    resolve({ w: img.naturalWidth || 800, h: img.naturalHeight || 600 });
                    URL.revokeObjectURL(url);
                  };
                  img.onerror = () => {
                    resolve({ w: 800, h: 600 });
                    URL.revokeObjectURL(url);
                  };
                  img.src = url;
                });
                const assetId = crypto.randomUUID();
                await saveImageAsset({
                  id: assetId,
                  name: file.name,
                  mimeType: file.type || 'image/png',
                  sizeBytes: file.size,
                  widthPx: dims.w,
                  heightPx: dims.h,
                  blob: file,
                  createdAt: Date.now(),
                  scope: 'document',
                  projectId: currentProject.id,
                });
                const aspect = dims.w / Math.max(1, dims.h);
                const wMm = Math.min(180, Math.max(60, 110 * Math.min(1.8, aspect)));
                const hMm = wMm / Math.max(0.25, aspect);
                const newId = crypto.randomUUID();
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          elements: [
                            ...p.elements,
                            {
                              id: newId,
                              kind: 'image' as const,
                              name: file.name.replace(/\.[^.]+$/, '') || 'Imagen',
                              assetId,
                              naturalWidthPx: dims.w,
                              naturalHeightPx: dims.h,
                              lockAspectRatio: true,
                              centerXMm: p.widthMm / 2,
                              centerYMm: p.heightMm / 2,
                              widthMm: Math.round(wMm),
                              heightMm: Math.round(hMm),
                              angle: 0,
                              opacity: 1,
                              visible: true,
                            },
                          ],
                        }
                      : p
                  ),
                }));
                setPresSelectedElId(newId);
                showToast('Imagen añadida a la diapositiva.');
              } catch {
                showToast('No se pudo cargar la imagen.');
              }
            }}
          />
          <input
            ref={presSvgInputRef}
            type="file"
            accept=".svg,image/svg+xml"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                const dims = await new Promise<{ w: number; h: number }>((resolve) => {
                  const url = URL.createObjectURL(file);
                  const img = new Image();
                  img.onload = () => {
                    resolve({ w: img.naturalWidth || 400, h: img.naturalHeight || 400 });
                    URL.revokeObjectURL(url);
                  };
                  img.onerror = () => {
                    resolve({ w: 400, h: 400 });
                    URL.revokeObjectURL(url);
                  };
                  img.src = url;
                });
                const assetId = crypto.randomUUID();
                await saveImageAsset({
                  id: assetId,
                  name: file.name,
                  mimeType: file.type || 'image/svg+xml',
                  sizeBytes: file.size,
                  widthPx: dims.w,
                  heightPx: dims.h,
                  blob: file,
                  createdAt: Date.now(),
                  scope: 'document',
                  projectId: currentProject.id,
                });
                const aspect = dims.w / Math.max(1, dims.h);
                const wMm = Math.min(140, Math.max(42, 72 * Math.min(1.6, aspect)));
                const hMm = wMm / Math.max(0.25, aspect);
                const newId = crypto.randomUUID();
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          elements: [
                            ...p.elements,
                            {
                              id: newId,
                              kind: 'image' as const,
                              name: file.name.replace(/\.[^.]+$/, '') || 'Gráfico SVG',
                              assetId,
                              naturalWidthPx: dims.w,
                              naturalHeightPx: dims.h,
                              lockAspectRatio: true,
                              centerXMm: p.widthMm / 2,
                              centerYMm: p.heightMm / 2,
                              widthMm: Math.round(wMm),
                              heightMm: Math.round(hMm),
                              angle: 0,
                              opacity: 1,
                              visible: true,
                            },
                          ],
                        }
                      : p
                  ),
                }));
                setPresSelectedElId(newId);
                showToast('Gráfico SVG añadido a la diapositiva.');
              } catch {
                showToast('No se pudo importar el archivo SVG.');
              }
            }}
          />
          <PresentationRibbon
            activeSlide={activePage}
            prefs={presPrefs}
            selectedElement={presSelectedEl}
            activeTool={presActiveTool}
            ghostFrameEnabled={Boolean(currentProject.presentationSettings?.ghostFrame?.enabled)}
            bucketColor={presBucketColor}
            onChangeBucketColor={setPresBucketColor}
            onChangeTool={setPresActiveTool}
            onUpdatePrefs={updatePresPrefs}
            onUpdateSlide={(patch) => {
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) => (p.id === activePage.id ? { ...p, ...patch } : p)),
              }));
            }}
            onUpdateElement={(id, patch) => {
              commitProjectChange((prev) => {
                const updated = {
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          elements: p.elements.map((el) =>
                            el.id === id ? ({ ...el, ...patch } as typeof el) : el
                          ),
                        }
                      : p
                  ),
                };
                return propagateLayerSync(updated, activePage.id, id);
              });
            }}
            onToggleGhostFrame={() => {
              commitProjectChange((prev) => {
                const gf = { ...DEFAULT_GHOST_FRAME_CONFIG, ...(prev.presentationSettings?.ghostFrame ?? {}) };
                return {
                  ...prev,
                  presentationSettings: {
                    ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                    ghostFrame: { ...gf, enabled: !gf.enabled },
                  },
                };
              });
            }}
            onOpenGhostFrameSettings={() => setPresGhostSettingsOpen(true)}
            onInsertImage={() => presImageInputRef.current?.click()}
            onInsertSvg={() => presSvgInputRef.current?.click()}
            onSaveAsTemplate={() => void handleConvertProjectToTemplate()}
            onOpenDataFlow={(tab = 'variables') => setPresDataFlowModal({ open: true, tab })}
            onOpenSnapMotion={() => setPresSnapMotionOpen(true)}
            onOpenLayerSync={() => setPresLayerSyncOpen(true)}
            onOpenSceneFlow={() => setPresSceneFlowOpen(true)}
            onOpenSettingsModal={(tab = 'navegacion') => setPresSettingsModal({ open: true, tab })}
            onAddSlide={() => {
              const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
              const newSlide: PageDocument = {
                id: crypto.randomUUID(),
                title: `Diapositiva ${currentProject.pages.length + 1}`,
                selectedForPrint: true,
                paperPreset: 'Personalizado',
                orientation: 'horizontal',
                widthMm: activePage.widthMm || SLIDE_16_9_MM.widthMm,
                heightMm: activePage.heightMm || SLIDE_16_9_MM.heightMm,
                marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
                spacingMm: 4,
                backgroundFill: { type: 'solid', color: pal.background },
                elements: [
                  {
                    id: crypto.randomUUID(),
                    motionKey: 'hero-title',
                    kind: 'text',
                    name: 'Título',
                    centerXMm: 169,
                    centerYMm: 38,
                    widthMm: 290,
                    heightMm: 22,
                    angle: 0,
                    opacity: 1,
                    visible: true,
                    paddingMm: 0,
                    html: `<p style="margin:0;font-family:${pal.displayFont};font-size:28pt;font-weight:800;color:${pal.ink};">Nuevo título</p>`,
                  },
                ],
                transition: currentProject.presentationSettings?.defaultTransition ?? {
                  type: 'morph',
                  durationMs: 650,
                  easing: { name: 'expoOut' },
                  advanceOnClick: true,
                },
                durationSec: 5,
              };
              commitProjectChange((prev) => ({
                ...prev,
                pages: [...prev.pages, newSlide],
                activePageId: newSlide.id,
              }));
              setPresSelectedElId(null);
              setPresPlaybackMs(null);
            }}
            onDuplicateSelected={() => {
              if (!presSelectedElId) return;
              const src = activePage.elements.find((e) => e.id === presSelectedElId);
              if (!src) return;
              const clone: PageElement = {
                ...src,
                id: crypto.randomUUID(),
                name: `${src.name} (copia)`,
                centerXMm: src.centerXMm + 8,
                centerYMm: src.centerYMm + 8,
              };
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id ? { ...p, elements: [...p.elements, clone] } : p
                ),
              }));
              setPresSelectedElId(clone.id);
              showToast('Objeto duplicado.');
            }}
            onDeleteSelected={() => {
              if (!presSelectedElId) return;
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? { ...p, elements: p.elements.filter((el) => el.id !== presSelectedElId) }
                    : p
                ),
              }));
              setPresSelectedElId(null);
            }}
            onInsertText={() => {
              const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
              const newId = crypto.randomUUID();
              stopPresPreview();
              setPresPlaybackMs(null);
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: [
                          ...p.elements,
                          {
                            id: newId,
                            kind: 'text' as const,
                            name: 'Cuadro de texto',
                            centerXMm: p.widthMm / 2,
                            centerYMm: p.heightMm / 2,
                            widthMm: 120,
                            heightMm: 24,
                            angle: 0,
                            opacity: 1,
                            visible: true,
                            paddingMm: 1,
                            html: `<p style="margin:0;font-family:${pal.bodyFont.replace(/"/g, "'")};font-size:15pt;color:${pal.ink};">Doble clic para editar este texto</p>`,
                          },
                        ],
                      }
                    : p
                ),
              }));
              setPresSelectedElId(newId);
            }}
            onInsertShape={(shapeType) => {
              const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
              const mapped: ShapeKind =
                shapeType === 'rectangle'
                  ? 'rect'
                  : shapeType === 'arrow-right'
                    ? 'arrow'
                    : (shapeType ?? 'rounded-rect');
              const isLine = mapped === 'line';
              const isCircle = mapped === 'ellipse';
              const isArrow = mapped === 'arrow';
              const newId = crypto.randomUUID();
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: [
                          ...p.elements,
                          {
                            id: newId,
                            kind: 'shape' as const,
                            name: isLine ? 'Línea' : isArrow ? 'Flecha' : isCircle ? 'Elipse' : 'Forma',
                            shapeType: mapped,
                            centerXMm: p.widthMm / 2,
                            centerYMm: p.heightMm / 2,
                            widthMm: isLine ? 110 : isCircle ? 58 : isArrow ? 84 : 86,
                            heightMm: isLine ? 6 : isCircle ? 58 : isArrow ? 28 : 46,
                            angle: 0,
                            opacity: 1,
                            visible: true,
                            cornerRadiusMm: mapped === 'rounded-rect' ? 4 : 0,
                            fill: isLine
                              ? { type: 'none' as const, color: 'transparent' }
                              : { type: 'solid' as const, color: pal.accent },
                            stroke: {
                              enabled: isLine,
                              color: pal.accent,
                              widthMm: isLine ? 1.2 : 0,
                              style: 'solid' as const,
                            },
                          },
                        ],
                      }
                    : p
                ),
              }));
              setPresSelectedElId(newId);
            }}
            onInsertIcon={(iconKey) => {
              const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
              const meta = VECTOR_ICONS.find((ic) => ic.key === iconKey);
              const newId = crypto.randomUUID();
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: [
                          ...p.elements,
                          {
                            id: newId,
                            kind: 'icon' as const,
                            name: meta?.label ?? 'Icono',
                            iconKind: 'svg' as const,
                            iconKey,
                            color: pal.accent,
                            fill: { type: 'solid' as const, color: pal.accent },
                            centerXMm: p.widthMm / 2,
                            centerYMm: p.heightMm / 2,
                            widthMm: 28,
                            heightMm: 28,
                            angle: 0,
                            opacity: 1,
                            visible: true,
                            lockAspectRatio: true,
                          },
                        ],
                      }
                    : p
                ),
              }));
              setPresSelectedElId(newId);
            }}
            onInsertTable={() => {
              const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
              const rows = 3;
              const cols = 3;
              const cellW = 54;
              const cellH = 14;
              const startX = (activePage.widthMm - cols * cellW) / 2 + cellW / 2;
              const startY = (activePage.heightMm - rows * cellH) / 2 + cellH / 2;
              const groupId = crypto.randomUUID();
              const borderColor = pal.isDark ? '#334155' : '#CBD5E1';
              const cells: PageTextElement[] = [];
              for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                  const isHeader = r === 0;
                  cells.push({
                    id: crypto.randomUUID(),
                    kind: 'text',
                    groupId,
                    name: isHeader ? `Encabezado ${c + 1}` : `Celda ${r}.${c + 1}`,
                    centerXMm: Number((startX + c * cellW).toFixed(2)),
                    centerYMm: Number((startY + r * cellH).toFixed(2)),
                    widthMm: cellW,
                    heightMm: cellH,
                    angle: 0,
                    opacity: 1,
                    visible: true,
                    backgroundColor: isHeader ? pal.accent : pal.surface,
                    border: { enabled: true, color: borderColor, widthMm: 0.35, style: 'solid' },
                    paddingMm: 2,
                    verticalAlign: 'middle',
                    html: isHeader
                      ? `<p style="margin:0;font-family:${pal.bodyFont};font-size:11pt;font-weight:700;color:#FFFFFF;">Columna ${c + 1}</p>`
                      : `<p style="margin:0;font-family:${pal.bodyFont};font-size:10.5pt;color:${pal.ink};">Dato ${r}.${c + 1}</p>`,
                  });
                }
              }
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id ? { ...p, elements: [...p.elements, ...cells] } : p
                ),
              }));
              setPresSelectedElId(cells[0].id);
              showToast('Tabla editable (3×3) insertada como grupo.');
            }}
            onInsertChart={(kind) => {
              const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
              const newId = crypto.randomUUID();
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: [
                          ...p.elements,
                          {
                            id: newId,
                            kind: 'chart' as const,
                            name: `Gráfico ${kind}`,
                            chartKind: kind,
                            title: 'Datos comparativos',
                            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
                            series: [{ id: 's1', name: 'Serie 1', color: pal.accent, values: [28, 46, 72, 95] }],
                            showGrid: true,
                            showValues: true,
                            backgroundColor: pal.surface,
                            borderColor: pal.isDark ? '#2A3346' : '#E2E8F0',
                            cornerRadiusMm: 3,
                            textColor: pal.ink,
                            accentColor: pal.accent,
                            animateProgress: true,
                            centerXMm: p.widthMm / 2,
                            centerYMm: p.heightMm / 2 + 12,
                            widthMm: 168,
                            heightMm: 90,
                            angle: 0,
                            opacity: 1,
                            visible: true,
                          },
                        ],
                      }
                    : p
                ),
              }));
              setPresSelectedElId(newId);
            }}
            onInsertInfographic={(kind) => {
              const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
              const newId = crypto.randomUUID();
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: [
                          ...p.elements,
                          {
                            id: newId,
                            kind: 'infographic' as const,
                            name: `Infografía ${kind}`,
                            infographicKind: kind,
                            title: 'Flujo de trabajo',
                            items: [
                              { id: '1', title: 'Idea', subtitle: 'Inicio', value: '01', color: pal.accent },
                              { id: '2', title: 'Diseño', subtitle: 'Prototipo', value: '02', color: pal.accentAlt },
                              { id: '3', title: 'Entrega', subtitle: 'Lanzamiento', value: '03', color: pal.accent },
                            ],
                            accentColor: pal.accent,
                            secondaryColor: pal.accentAlt,
                            textColor: pal.ink,
                            backgroundColor: pal.surface,
                            cornerRadiusMm: 3,
                            centerXMm: p.widthMm / 2,
                            centerYMm: p.heightMm / 2 + 12,
                            widthMm: 220,
                            heightMm: 78,
                            angle: 0,
                            opacity: 1,
                            visible: true,
                          },
                        ],
                      }
                    : p
                ),
              }));
              setPresSelectedElId(newId);
            }}
            onInsertMedia={(mediaKind) => {
              const newId = crypto.randomUUID();
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: [
                          ...p.elements,
                          mediaKind === 'video'
                            ? {
                                id: newId,
                                kind: 'video' as const,
                                name: 'Clip de vídeo',
                                title: 'Clip de vídeo (configura URL en propiedades)',
                                centerXMm: p.widthMm / 2,
                                centerYMm: p.heightMm / 2,
                                widthMm: 140,
                                heightMm: 78,
                                angle: 0,
                                opacity: 1,
                                visible: true,
                              }
                            : {
                                id: newId,
                                kind: 'audio' as const,
                                name: 'Pista de audio',
                                title: 'Audio de fondo',
                                centerXMm: p.widthMm / 2,
                                centerYMm: p.heightMm - 32,
                                widthMm: 96,
                                heightMm: 18,
                                angle: 0,
                                opacity: 1,
                                visible: true,
                              },
                        ],
                      }
                    : p
                ),
              }));
              setPresSelectedElId(newId);
            }}
            onApplyTheme={(pal) => {
              commitProjectChange((prev) => ({
                ...prev,
                presentationSettings: {
                  ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                  themeId: pal.id,
                  palette: pal,
                },
                pages: prev.pages.map((p) => ({
                  ...p,
                  backgroundFill: { type: 'solid', color: pal.background },
                })),
              }));
              showToast(`Tema aplicado: ${pal.name}`);
            }}
            onApplyTransitionPreset={(transition) => {
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id ? { ...p, transition } : p
                ),
              }));
              showToast(`Transición aplicada: ${transition.type}`);
            }}
            onApplyMotionPreset={(preset) => {
              if (!presSelectedElId) return;
              stopPresPreview();
              const anim = createAnimationFromPreset(preset, presPlaybackMs ?? 0);
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: p.elements.map((el) =>
                          el.id === presSelectedElId
                            ? { ...el, animations: [...(el.animations ?? []), anim] }
                            : el
                        ),
                      }
                    : p
                ),
              }));
              showToast(`Animación «${preset.name}» añadida`);
            }}
            onPreviewMotionPreset={startPresetPreview}
            onOpenTransitionsGallery={() => setPresTransitionOpen(true)}
            onOpenAnimationsGallery={() => setPresAnimGalleryOpen(true)}
            onStartPresentation={(fromCurrent, presenterMode) => {
              setPresentingState({
                open: true,
                startIndex: fromCurrent ? Math.max(0, activePageIndex) : 0,
                presenterMode,
              });
            }}
            onOpenExportModal={() => setPresExportOpen(true)}
            onOpenAiDeckPrompt={() => setPresAiOpen(true)}
          />

          <div className="flex-1 flex min-h-0 overflow-hidden">
            <SlidePanel
              project={currentProject}
              activeSlideId={activePage.id}
              collapsed={!presPrefs.showSlidePanel}
              onToggleCollapse={() => updatePresPrefs({ showSlidePanel: !presPrefs.showSlidePanel })}
              onSelectSlide={(id) => {
                commitProjectChange((prev) => ({ ...prev, activePageId: id }));
                setPresSelectedElId(null);
                setPresPlaybackMs(null);
              }}
              onAddSlide={(layoutId) => {
                const pal = currentProject.presentationSettings?.palette ?? SLIDE_THEME_PALETTES[0];
                const newSlide: PageDocument = {
                  id: crypto.randomUUID(),
                  title: `Diapositiva ${currentProject.pages.length + 1}`,
                  selectedForPrint: true,
                  paperPreset: 'Personalizado',
                  orientation: 'horizontal',
                  widthMm: activePage.widthMm || SLIDE_16_9_MM.widthMm,
                  heightMm: activePage.heightMm || SLIDE_16_9_MM.heightMm,
                  marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
                  spacingMm: 4,
                  backgroundFill: { type: 'solid', color: pal.background },
                  layoutId: layoutId ?? 'title-content',
                  elements: layoutId === 'blank' ? [] : [
                    {
                      id: crypto.randomUUID(),
                      motionKey: 'hero-title',
                      kind: 'text',
                      name: 'Título',
                      centerXMm: 169,
                      centerYMm: 44,
                      widthMm: 290,
                      heightMm: 24,
                      angle: 0,
                      opacity: 1,
                      visible: true,
                      paddingMm: 0,
                      html: `<p style="margin:0;font-family:${pal.displayFont};font-size:30pt;font-weight:800;color:${pal.ink};">Título de diapositiva</p>`,
                    },
                  ],
                  transition: { type: 'morph', durationMs: 650, easing: { name: 'expoOut' }, advanceOnClick: true },
                  durationSec: 5,
                };
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: [...prev.pages, newSlide],
                  activePageId: newSlide.id,
                }));
              }}
              onDuplicateSlide={(id) => {
                const source = currentProject.pages.find((p) => p.id === id);
                if (!source) return;
                const copy = duplicateSlidePreservingMotionKeys(source);
                commitProjectChange((prev) => {
                  const idx = prev.pages.findIndex((p) => p.id === id);
                  const next = [...prev.pages];
                  next.splice(idx + 1, 0, copy);
                  return { ...prev, pages: next, activePageId: copy.id };
                });
                showToast('Diapositiva duplicada.');
              }}
              onDeleteSlides={(ids) => {
                if (currentProject.pages.length <= ids.length) return;
                const idSet = new Set(ids);
                commitProjectChange((prev) => {
                  const next = prev.pages.filter((p) => !idSet.has(p.id));
                  if (next.length === 0) return prev;
                  return {
                    ...prev,
                    pages: next,
                    activePageId: idSet.has(prev.activePageId) ? next[0].id : prev.activePageId,
                  };
                });
              }}
              onReorderSlides={(movingIds, targetIndex) => {
                commitProjectChange((prev) => {
                  const movingSet = new Set(movingIds);
                  const moving = prev.pages.filter((p) => movingSet.has(p.id));
                  if (moving.length === 0) return prev;
                  const removedBefore = prev.pages.slice(0, targetIndex).filter((p) => movingSet.has(p.id)).length;
                  const rest = prev.pages.filter((p) => !movingSet.has(p.id));
                  const insertAt = Math.max(0, Math.min(rest.length, targetIndex - removedBefore));
                  rest.splice(insertAt, 0, ...moving);
                  return { ...prev, pages: rest };
                });
              }}
              onCopySlides={(ids) => {
                const copied = currentProject.pages.filter((p) => ids.includes(p.id));
                if (copied.length > 0) {
                  setPresCopiedSlides(copied);
                  showToast(`${copied.length} diapositiva(s) copiada(s).`);
                }
              }}
              onPasteSlides={() => {
                if (presCopiedSlides.length === 0) return;
                const clones = presCopiedSlides.map((s) => duplicateSlidePreservingMotionKeys(s));
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: [...prev.pages, ...clones],
                  activePageId: clones[0].id,
                }));
                showToast(`${clones.length} diapositiva(s) pegada(s).`);
              }}
              hasCopiedSlides={presCopiedSlides.length > 0}
              onToggleHideSlide={(id) => {
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) => (p.id === id ? { ...p, hidden: !p.hidden } : p)),
                }));
              }}
              onAddSection={(name) => {
                const sec = { id: crypto.randomUUID(), name, collapsed: false };
                commitProjectChange((prev) => ({
                  ...prev,
                  presentationSettings: {
                    ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                    sections: [...(prev.presentationSettings?.sections ?? []), sec],
                  },
                }));
              }}
              onToggleSection={(sectionId) => {
                commitProjectChange((prev) => ({
                  ...prev,
                  presentationSettings: {
                    ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                    sections: (prev.presentationSettings?.sections ?? []).map((s) =>
                      s.id === sectionId ? { ...s, collapsed: !s.collapsed } : s
                    ),
                  },
                }));
              }}
              onOpenTransitionPanel={() => setPresTransitionOpen(true)}
            />

            <PresentationCanvasStage
              project={currentProject}
              slide={activePage}
              prefs={presPrefs}
              selectedElementId={presSelectedElId}
              playbackTimeMs={presPlaybackMs}
              activeTool={presActiveTool}
              bucketColor={presBucketColor}
              previewPreset={presPreviewPreset}
              previewState={presPreview}
              onStartPreview={startPresPreview}
              onTogglePausePreview={() =>
                setPresPreview((prev) => ({
                  ...prev,
                  active: prev.active || true,
                  playing: !prev.playing,
                }))
              }
              onStopPreview={stopPresPreview}
              onRestartPreview={() =>
                setPresPreview((prev) => ({
                  ...prev,
                  active: true,
                  playing: true,
                  timeMs: 0,
                }))
              }
              onToggleLoopPreview={() =>
                setPresPreview((prev) => ({ ...prev, loop: !prev.loop }))
              }
              onChangePreviewSpeed={(speed) =>
                setPresPreview((prev) => ({ ...prev, speed }))
              }
              onSeekPreview={(ms) =>
                setPresPreview((prev) => ({
                  ...prev,
                  active: true,
                  playing: false,
                  timeMs: Math.max(0, Math.min(prev.durationMs, ms)),
                }))
              }
              onChangeTool={setPresActiveTool}
              onUpdatePrefs={updatePresPrefs}
              onSelectElement={setPresSelectedElId}
              onUpdateSlide={(patch) => {
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) => (p.id === activePage.id ? { ...p, ...patch } : p)),
                }));
              }}
              onUpdateElement={(id, patch) => {
                commitProjectChange((prev) => {
                  const updated = {
                    ...prev,
                    pages: prev.pages.map((p) =>
                      p.id === activePage.id
                        ? {
                            ...p,
                            elements: p.elements.map((el) =>
                              el.id === id ? ({ ...el, ...patch } as typeof el) : el
                            ),
                          }
                        : p
                    ),
                  };
                  return propagateLayerSync(updated, activePage.id, id);
                });
              }}
              onUpdateElementsBatch={(updates) => {
                const map = new Map(updates.map((u) => [u.id, u.patch]));
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          elements: p.elements.map((el) => {
                            const patch = map.get(el.id);
                            return patch ? ({ ...el, ...patch } as typeof el) : el;
                          }),
                        }
                      : p
                  ),
                }));
              }}
              onDuplicateElements={(ids) => {
                commitProjectChange((prev) => {
                  const clones: PageElement[] = [];
                  for (const id of ids) {
                    const src = activePage.elements.find((e) => e.id === id);
                    if (src) {
                      clones.push({
                        ...src,
                        id: crypto.randomUUID(),
                        name: `${src.name} (copia)`,
                        centerXMm: src.centerXMm + 8,
                        centerYMm: src.centerYMm + 8,
                      });
                    }
                  }
                  if (clones.length === 0) return prev;
                  return {
                    ...prev,
                    pages: prev.pages.map((p) =>
                      p.id === activePage.id ? { ...p, elements: [...p.elements, ...clones] } : p
                    ),
                  };
                });
              }}
              onDeleteElements={(ids) => {
                const set = new Set(ids);
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? { ...p, elements: p.elements.filter((el) => !set.has(el.id)) }
                      : p
                  ),
                }));
                if (presSelectedElId && set.has(presSelectedElId)) setPresSelectedElId(null);
              }}
              onInsertElementAt={(el) => {
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id ? { ...p, elements: [...p.elements, el] } : p
                  ),
                }));
              }}
              onNavigateSlideDelta={(delta) => {
                const idx = currentProject.pages.findIndex((p) => p.id === activePage.id);
                const target = Math.max(0, Math.min(currentProject.pages.length - 1, idx + delta));
                if (target !== idx) {
                  commitProjectChange((prev) => ({ ...prev, activePageId: prev.pages[target].id }), false);
                }
              }}
              onToggleGhostFrame={() => {
                commitProjectChange((prev) => {
                  const gf = { ...DEFAULT_GHOST_FRAME_CONFIG, ...(prev.presentationSettings?.ghostFrame ?? {}) };
                  return {
                    ...prev,
                    presentationSettings: {
                      ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                      ghostFrame: { ...gf, enabled: !gf.enabled },
                    },
                  };
                });
              }}
              onOpenGhostFrameSettings={() => setPresGhostSettingsOpen(true)}
              onOpenDataFlow={(tab = 'variables') => setPresDataFlowModal({ open: true, tab })}
              onOpenWarpStudio={(img) => setPresWarpTarget(img)}
              onOpenLayerSync={() => setPresLayerSyncOpen(true)}
              onOpenSnapMotion={() => setPresSnapMotionOpen(true)}
              onOpenTransitionsGallery={() => setPresTransitionOpen(true)}
              onOpenAnimationsGallery={() => setPresAnimGalleryOpen(true)}
              onOpenTimeline={() => updatePresPrefs({ timelineVisible: true })}
              onToast={showToast}
            />
          </div>

          {presPrefs.timelineVisible && (
            <MotionTimelineDock
              slide={activePage}
              selectedElementId={presSelectedElId}
              fps={presPrefs.fps}
              currentTimeMs={presPlaybackMs}
              onChangeTimeMs={setPresPlaybackMs}
              onChangeFps={(fps) => {
                commitProjectChange((prev) => ({
                  ...prev,
                  presentationSettings: {
                    ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                    fps,
                  },
                }));
              }}
              onSelectElement={setPresSelectedElId}
              onUpdateElementAnimations={(elementId, animations) => {
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          elements: p.elements.map((el) =>
                            el.id === elementId ? { ...el, animations } : el
                          ),
                        }
                      : p
                  ),
                }));
              }}
            />
          )}
        </div>
      )}

      {view === 'editor' && currentProject && currentProject.projectType === 'screenplay' && (
        <ScreenplayEditor
          project={currentProject}
          projects={projects}
          saveState={saveState}
          canUndo={historyPast.length > 0}
          canRedo={historyFuture.length > 0}
          versions={projectVersions}
          onGoHome={() => {
            setDashboardInitialSection('inicio');
            setView('projects');
          }}
          onSwitchProject={handleOpenProject}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onCommitProject={commitProjectChange}
          onSaveVersionSnapshot={(label) => handleSaveVersionSnapshot(label)}
          onCreateImportedProject={async (title, importedDoc) => {
            const now = Date.now();
            const page = createDefaultPage(1);
            const spProj: PrintProject = {
              id: crypto.randomUUID(),
              name: title,
              unit: settings.defaultUnit,
              projectType: 'screenplay',
              screenplay: importedDoc,
              pages: [page],
              activePageId: page.id,
              createdAt: now,
              updatedAt: now,
              lastAutoSavedAt: now,
            };
            await saveProject(spProj);
            setProjects((prev) => [spProj, ...prev]);
            resetProjectHistory(spProj);
            setView('editor');
            showToast(`Guion «${spProj.name}» importado como proyecto.`);
          }}
          onExportBackup={() => void handleExportProjectBackup(currentProject.id)}
          onNewScript={() => {
            setNewProjectHubMode('select');
            setNewProjectStep('chooser');
            setNewProjectModalOpen(true);
          }}
          onOpenHelper={() => setHelperOpen((v) => !v)}
          onOpenHelp={() => setHelpOpen(true)}
          onNotify={showToast}
          onActiveBlockChange={setScreenplayActiveBlockId}
          helperSlot={
            helperOpen && activePage ? (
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
                onOpenReviewModal={() => setHelperReviewOpen(true)}
                pageComments={activePage.comments ?? []}
                onAddCommentFromSummary={(item: HelperSummaryCommentDto) =>
                  handleAddCommentOnActivePage({
                    quote: item.quote,
                    text: item.comment,
                    author: 'ai',
                    kind: item.type,
                    actionLabel: item.actionLabel,
                  })
                }
                onAddManualComment={(quote, text) =>
                  handleAddCommentOnActivePage({
                    quote,
                    text,
                    author: 'user',
                    kind: 'note',
                  })
                }
                onSelectCommentOnPage={(cid) => setActiveCommentId(cid)}
                onReplyComment={handleReplyComment}
                onAskAiCommentOpinion={handleAskAiCommentOpinion}
                onToggleCommentResolved={handleToggleCommentResolved}
                onDeleteComment={handleDeleteComment}
                onSaveSummaryCache={handleSaveSummaryCache}
                onOpenAiPermissions={() => {
                  setSettingsInitialTab('ia');
                  setView('settings');
                }}
                onOpenCallMode={() => setCallModeOpen(true)}
                voiceConfig={{ ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) }}
                aiPermissions={{ ...DEFAULT_AI_PERMISSIONS, ...(settings.aiPermissions || {}) }}
              />
            ) : undefined
          }
        />
      )}

      {view === 'editor' &&
        currentProject &&
        activePage &&
        currentProject.projectType !== 'presentation' &&
        currentProject.projectType !== 'screenplay' && (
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
                textUndoBurstRef.current = { key: '', lastAt: 0 };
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
              setLeftRailCollapsed(false);
              setLeftTab(tab);
              setLeftDrawerOpen(true);
            }}
            onToggleLeftDrawer={() => {
              setLeftRailCollapsed(false);
              setLeftDrawerOpen((v) => !v);
            }}
            onToggleRightPanel={() => {
              if (helperOpen) {
                setHelperOpen(false);
                setRightCollapsed(false);
              } else {
                setRightCollapsed((c) => !c);
              }
            }}
            collapsed={ribbonCollapsed}
            onToggleCollapse={() => setRibbonCollapsed((c) => !c)}
            onSaveVersionSnapshot={() => handleSaveVersionSnapshot()}
            onImportImages={() => fileInputRef.current?.click()}
            onOpenScanner={() => setScannerOpen(true)}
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
            onConvertToTemplate={() => void handleConvertProjectToTemplate()}
            onQuickDirectPrint={() => void handleDirectQuickPrint()}
            projectHeaderFooter={currentProject.headerFooter}
            onUpdateProjectHeaderFooter={(hf) =>
              commitProjectChange((prev) => ({
                ...prev,
                headerFooter: hf,
              }))
            }
            onUpdatePageDocument={(patch) => {
              if (!activePage) return;
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id ? { ...p, ...patch } : p
                ),
              }));
            }}
          />

          <div className="flex-1 flex min-h-0">
            <LeftStudioPanel
              drawerOpen={leftDrawerOpen}
              railCollapsed={leftRailCollapsed}
              activeTab={leftTab}
              onSelectCategory={(cat) => {
                setLeftRailCollapsed(false);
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
              onOpenDrawer={() => {
                setLeftRailCollapsed(false);
                setLeftDrawerOpen(true);
              }}
              onCloseDrawer={() => setLeftDrawerOpen(false)}
              onToggleRailCollapse={() => setLeftRailCollapsed((c) => !c)}
              onStartStudioDrag={handleStartStudioDrag}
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
              activeProjectId={currentProject.id}
              onImportImages={() => fileInputRef.current?.click()}
              onImportGlobalImages={() => globalFileInputRef.current?.click()}
              onOpenScanner={() => setScannerOpen(true)}
              onImportDocument={() => documentInputRef.current?.click()}
              onImportFromUrl={handleImportFromUrl}
              onPasteSystemClipboard={handlePasteSystemClipboard}
              onInsertExistingAsset={(asset) => insertAssetsIntoProject([asset])}
              onDeleteGlobalImageAsset={(id) => void handleDeleteGlobalImageAsset(id)}
              onToggleImageAssetScope={(id, nextScope) =>
                void handleToggleImageAssetScope(id, nextScope)
              }
              onDuplicateImageAsset={(asset) => void handleDuplicateImageAsset(asset)}
              onInsertCustomAsset={handleInsertCustomAsset}
              onDeleteCustomAsset={(id) => void handleDeleteCustomAsset(id)}
              onToggleCustomAssetScope={(id, nextScope) =>
                void handleToggleCustomAssetScope(id, nextScope)
              }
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
              onDropFiles={(files, dropTarget) =>
                void handleImportDocumentFiles(files, { dropTarget })
              }
              onThumbnailGenerated={handleThumbnailGenerated}
              onOpenContextMenu={(x, y, kind, targetElement, targetPage) =>
                setContextMenu({
                  x,
                  y,
                  kind,
                  targetElement,
                  targetPage: targetPage ?? null,
                })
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
              project={currentProject}
              onSyncTemplateGroupSize={handleSyncTemplateGroupSize}
              accentColor={settings.accentColor}
              croppingElementId={cropTargetId}
              onFinishOnSheetCrop={(elementId, crop) => {
                handleUpdateSingleElement(elementId, (el) => {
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
              onCancelOnSheetCrop={() => setCropTargetId(null)}
              dragDropWobbleEnabled={settings.dragDropWobbleEnabled !== false}
              dragDropWobbleStrength={settings.dragDropWobbleStrength ?? 1}
              boingDropEnabled={settings.boingDropEnabled !== false}
              activeStudioDrag={activeStudioDrag}
              boingDropTrigger={boingDropTrigger}
              leftRailCollapsed={leftRailCollapsed}
              onReopenLeftTools={() => setLeftRailCollapsed(false)}
              onDropStudioPayload={handleDropStudioPayload}
              leftTab={leftTab}
              onSelectDrawingTool={handleSelectDrawingTool}
              onBucketFillPageBackground={handleBucketFillPageBackground}
              helperPendingEdit={helperPendingEdit}
              helperBusy={helperBusy}
              onHelperAccelerate={handleHelperAccelerate}
              onHelperFinalize={handleHelperFinalize}
              onHelperDiscard={handleHelperDiscard}
              onHelperRequestChanges={handleHelperRequestChanges}
              onOpenReviewModal={() => setHelperReviewOpen(true)}
              activeCommentId={activeCommentId}
              onSelectCommentId={setActiveCommentId}
              onReplyComment={handleReplyComment}
              onAskAiCommentOpinion={handleAskAiCommentOpinion}
              onToggleCommentResolved={handleToggleCommentResolved}
              onDeleteComment={handleDeleteComment}
              commentBusyId={commentBusyId}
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
                onOpenReviewModal={() => setHelperReviewOpen(true)}
                pageComments={activePage.comments ?? []}
                onAddCommentFromSummary={(item: HelperSummaryCommentDto) =>
                  handleAddCommentOnActivePage({
                    quote: item.quote,
                    text: item.comment,
                    author: 'ai',
                    kind: item.type,
                    actionLabel: item.actionLabel,
                  })
                }
                onAddManualComment={(quote, text) =>
                  handleAddCommentOnActivePage({
                    quote,
                    text,
                    author: 'user',
                    kind: 'note',
                  })
                }
                onSelectCommentOnPage={(cid) => setActiveCommentId(cid)}
                onReplyComment={handleReplyComment}
                onAskAiCommentOpinion={handleAskAiCommentOpinion}
                onToggleCommentResolved={handleToggleCommentResolved}
                onDeleteComment={handleDeleteComment}
                onSaveSummaryCache={handleSaveSummaryCache}
                onOpenAiPermissions={() => {
                  setSettingsInitialTab('ia');
                  setView('settings');
                }}
                onOpenCallMode={() => setCallModeOpen(true)}
                voiceConfig={{ ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) }}
                aiPermissions={{ ...DEFAULT_AI_PERMISSIONS, ...(settings.aiPermissions || {}) }}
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
                assets={assets}
                onImportCuadroImageFile={(shapeId, file) =>
                  void handleImportCuadroImageFile(shapeId, file)
                }
                onRichTextCommand={(fn) => {
                  if (richTextApiRef.current) {
                    textUndoBurstRef.current = { key: '', lastAt: 0 };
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
                onEditTextBox={(id, selectAll) => {
                  setTextEditingTarget(id);
                  setTimeout(() => {
                    if (selectAll) {
                      richTextApiRef.current?.selectAll();
                    } else {
                      richTextApiRef.current?.focus();
                    }
                  }, 45);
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
                projectHeaderFooter={currentProject.headerFooter}
                onUpdateProjectHeaderFooter={(hf) =>
                  commitProjectChange((prev) => ({
                    ...prev,
                    headerFooter: hf,
                  }))
                }
                onUpdatePageDocument={(patch) => {
                  if (!activePage) return;
                  commitProjectChange((prev) => ({
                    ...prev,
                    pages: prev.pages.map((p) =>
                      p.id === activePage.id ? { ...p, ...patch } : p
                    ),
                  }));
                }}
                onOpenLabelEditor={() => setLabelEditorOpen(true)}
              />
            )}
          </div>

          {settings.pricingCalculatorEnabled && (
            <PricingFloatingWidget
              pages={currentProject.pages}
              config={settings.pricingConfig}
              swayEnabled={settings.dragDropWobbleEnabled !== false}
              swayStrength={settings.dragDropWobbleStrength ?? 1}
              scanCount={scannerChargeCount}
              onChangeScanCount={setScannerChargeCount}
              onOpenSettings={() => {
                setSettingsInitialTab('calculadora');
                setView('settings');
              }}
            />
          )}

          <StudioDragOverlay
            drag={activeStudioDrag}
            activePage={activePage}
            assets={assets}
            customAssets={customAssets}
            accentColor={settings.accentColor || '#6D28D9'}
            drawingColor={drawingColor}
            wobbleEnabled={settings.dragDropWobbleEnabled !== false}
            wobbleStrength={settings.dragDropWobbleStrength ?? 1}
          />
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
          onCreateNewProject={() => setNewProjectModalOpen(true)}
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
          pricingCalculatorEnabled={settings.pricingCalculatorEnabled ?? false}
          pricingConfig={settings.pricingConfig}
          scanCount={scannerChargeCount}
          onChangeScanCount={setScannerChargeCount}
        />
      )}

      {view === 'queue' && (
        <PrintQueueView
          jobs={jobs}
          onResumeJob={handleResumeJob}
          onUpdateJob={handleSavePrintJob}
          onDeleteJob={handleDeletePrintJob}
          onOpenProject={handleOpenProject}
          onBack={() => {
            setDashboardInitialSection('inicio');
            setView('projects');
          }}
        />
      )}

      {view === 'settings' && (
        <SettingsView
          settings={settings}
          onSaveSettings={updateAndPersistSettings}
          onWorkspaceRestored={loadAllLocalData}
          initialTab={settingsInitialTab}
          cvCount={projects.filter(isCvProject).length}
          onBack={() => {
            setDashboardInitialSection('inicio');
            setView('projects');
          }}
          onOpenCvRepo={() => {
            setDashboardInitialSection('cv-repo');
            setView('projects');
          }}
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
          currentFontFamily={activeTextFormat.fontFamily}
          onSelectFontFamily={(fam) => {
            const ctxTarget = contextMenu?.targetElement;
            if (ctxTarget && isTextElement(ctxTarget) && textEditingTarget !== ctxTarget.id) {
              setSelectedElementIds([ctxTarget.id]);
              setTextEditingTarget(ctxTarget.id);
              setTimeout(() => {
                richTextApiRef.current?.selectAll();
                richTextApiRef.current?.setFontFamily(fam);
              }, 45);
            } else if (richTextApiRef.current) {
              richTextApiRef.current.setFontFamily(fam);
            }
          }}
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

      <ImageViewerModal
        element={imageViewerTarget}
        onClose={() => setImageViewerTarget(null)}
        onApplyAdjustments={(elementId, adjustments) => {
          handleUpdateSingleElement(elementId, (el) =>
            isImageElement(el) ? { ...el, adjustments } : el
          );
          showToast('Ajustes de imagen aplicados.');
        }}
        onEditWithAi={(element) => {
          setImageViewerTarget(null);
          const perms = { ...DEFAULT_AI_PERMISSIONS, ...(settings.aiPermissions || {}) };
          if (!perms.allowImageModify) {
            showToast('Activa "Modificar imágenes con IA" en Configuración → Asistente IA.');
            setSettingsInitialTab('ia');
            setView('settings');
          } else {
            setAiModifierInitialPrompt('Elimina el fondo por completo y conserva únicamente el sujeto principal. Mantén sus bordes limpios, cabello y detalles finos, sin cambiar su forma, colores ni proporciones. Devuelve el sujeto con fondo transparente.');
            setAiModifierTarget(element);
          }
        }}
      />

      {/* AI Image Region Modifier Modal (v8.5.0) */}
      <ImageAiModifierModal
        open={Boolean(aiModifierTarget)}
        element={aiModifierTarget}
        accentColor={settings.accentColor}
        initialPrompt={aiModifierInitialPrompt}
        onClose={() => {
          setAiModifierTarget(null);
          setAiModifierInitialPrompt('');
        }}
        onApplyModified={handleApplyAiModifiedImage}
      />

      {/* Proactive Friendly AI Companion Quick Widget (v8.5.0) */}
      {view === 'editor' && currentProject && activePage && !helperOpen && (
        <CompanionQuickWidget
          accentColor={settings.accentColor}
          messages={helperMessages}
          busy={helperBusy}
          proactivePrompt={proactivePrompt}
          quickReplies={proactiveQuickReplies}
          commentsCount={(activePage.comments ?? []).filter((c) => !c.resolved).length}
          voiceConfig={{ ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) }}
          permissions={{ ...DEFAULT_AI_PERMISSIONS, ...(settings.aiPermissions || {}) }}
          isSpeaking={isAiSpeaking}
          onDismissProactive={() => setProactivePrompt(null)}
          onSendMessage={async (text) => {
            setProactivePrompt(null);
            await handleSendHelperPrompt(text, undefined, 'companion');
          }}
          onOpenFullHelper={(sec) => {
            setHelperSection(sec ?? 'chat');
            if (sec === 'summary') setHelperChatMode('summary');
            else if (sec === 'chat') setHelperChatMode('companion');
            setHelperOpen(true);
          }}
          onOpenPermissionsSettings={() => {
            setSettingsInitialTab('ia');
            setView('settings');
          }}
          onToggleVoiceGender={() => {
            const cur = { ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) };
            void updateAndPersistSettings({
              ...settings,
              aiVoice: { ...cur, gender: cur.gender === 'female' ? 'male' : 'female' },
            });
          }}
          onToggleVoiceLang={() => {
            const cur = { ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) };
            void updateAndPersistSettings({
              ...settings,
              aiVoice: { ...cur, language: cur.language === 'es' ? 'en' : 'es' },
            });
          }}
          onToggleAutoSpeak={() => {
            const cur = { ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) };
            const nextAuto = !cur.autoSpeak;
            void updateAndPersistSettings({
              ...settings,
              aiVoice: { ...cur, autoSpeak: nextAuto },
              aiPermissions: {
                ...DEFAULT_AI_PERMISSIONS,
                ...(settings.aiPermissions || {}),
                autoSpeakVoice: nextAuto,
              },
            });
          }}
          onStopSpeaking={() => {
            stopCompanionSpeech();
            setIsAiSpeaking(false);
          }}
          onTriggerCheckNow={() => void handleTriggerProactiveCheck()}
        />
      )}

      {/* Live Voice Call Mode with Helper Companion (v8.10.2) */}
      {view === 'editor' && currentProject && activePage && (
        <CompanionCallOverlay
          open={callModeOpen}
          onClose={() => {
            stopCompanionSpeech();
            setIsAiSpeaking(false);
            setCallModeOpen(false);
          }}
          accentColor={settings.accentColor}
          voiceConfig={{ ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) }}
          onChangeVoiceConfig={(patch) => {
            const cur = { ...DEFAULT_AI_VOICE, ...(settings.aiVoice || {}) };
            void updateAndPersistSettings({
              ...settings,
              aiVoice: { ...cur, ...patch },
            });
          }}
          busy={helperBusy}
          isSpeaking={isAiSpeaking}
          activeActionLabel={callActionLabel}
          lastAssistantMessage={
            [...helperMessages].reverse().find((m) => m.role === 'assistant')?.text
          }
          onSendCallMessage={async (text) => {
            await handleSendHelperPrompt(text, undefined, 'companion', {
              isCallMode: true,
            });
          }}
        />
      )}

      {/* Direct On-Sheet Crop replaces legacy CropModal */}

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

      {/* Label Content Mini-Editor Modal */}
      {labelEditorOpen && activePage && (
        <LabelEditorModal
          isOpen={labelEditorOpen}
          initialDesign={activePage.labelDesign}
          onClose={() => setLabelEditorOpen(false)}
          onFinish={(design) => {
            const cols = activePage.templateConfig?.columns || 2;
            const rows = activePage.templateConfig?.rows || 5;
            const gapX = 8;
            const gapY = 6;
            const mLeft = activePage.marginsMm.left || 10;
            const mRight = activePage.marginsMm.right || 10;
            const mTop = activePage.marginsMm.top || 10;
            const mBottom = activePage.marginsMm.bottom || 10;
            const labelW = (activePage.widthMm - mLeft - mRight - gapX * (cols - 1)) / cols;
            const labelH = (activePage.heightMm - mTop - mBottom - gapY * (rows - 1)) / rows;
            const newElements: PageElement[] = [];

            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                const cx = mLeft + c * (labelW + gapX) + labelW / 2;
                const cy = mTop + r * (labelH + gapY) + labelH / 2;
                newElements.push({
                  id: crypto.randomUUID(),
                  kind: 'shape',
                  name: `Etiqueta ${r * cols + c + 1}`,
                  shapeType: 'rounded-rect',
                  centerXMm: cx,
                  centerYMm: cy,
                  widthMm: Number(labelW.toFixed(1)),
                  heightMm: Number(labelH.toFixed(1)),
                  cornerRadiusMm: design.cornerRadiusMm,
                  angle: 0,
                  opacity: 1,
                  visible: true,
                  fill: { type: 'solid', color: design.backgroundColor },
                  stroke: {
                    enabled: true,
                    color: design.borderColor,
                    widthMm: 0.45,
                    style: 'solid',
                    lineCap: 'round',
                  },
                });

                if (design.assetId) {
                  newElements.push({
                    id: crypto.randomUUID(),
                    kind: 'image',
                    name: `Logo Etiqueta ${r * cols + c + 1}`,
                    assetId: design.assetId,
                    naturalWidthPx: 400,
                    naturalHeightPx: 400,
                    lockAspectRatio: true,
                    centerXMm: cx - labelW * 0.3,
                    centerYMm: cy,
                    widthMm: Math.min(18, labelH * 0.65),
                    heightMm: Math.min(18, labelH * 0.65),
                    angle: 0,
                    opacity: 1,
                    visible: true,
                    wrapMode: 'in-front',
                    anchorMode: 'fixed-page',
                  });
                }

                const textX = design.assetId ? cx + labelW * 0.1 : cx;
                const textW = design.assetId ? labelW * 0.68 : labelW - 8;
                const safeAlign = design.align || 'center';
                newElements.push({
                  id: crypto.randomUUID(),
                  kind: 'text',
                  name: `Contenido Etiqueta ${r * cols + c + 1}`,
                  centerXMm: textX,
                  centerYMm: cy,
                  widthMm: Number(textW.toFixed(1)),
                  heightMm: Number((labelH - 6).toFixed(1)),
                  angle: 0,
                  opacity: 1,
                  visible: true,
                  paddingMm: 2,
                  verticalAlign: 'middle',
                  html:
                    `<p style="text-align:${safeAlign};font-family:${design.fontFamily};margin:0"><span style="color:${design.textColor};font-size:10.5pt;font-weight:700">${design.title}</span></p>` +
                    (design.subtitle
                      ? `<p style="text-align:${safeAlign};font-family:${design.fontFamily};margin:1pt 0 0"><span style="color:${design.accentColor};font-size:8.5pt;font-weight:600">${design.subtitle}</span></p>`
                      : '') +
                    (design.details
                      ? `<p style="text-align:${safeAlign};font-family:${design.fontFamily};margin:2pt 0 0"><span style="color:${design.textColor};opacity:0.8;font-size:7.5pt">${design.details}</span></p>`
                      : ''),
                });
              }
            }

            commitProjectChange((prev) => ({
              ...prev,
              pages: prev.pages.map((p) =>
                p.id === activePage.id
                  ? { ...p, labelDesign: design, elements: newElements }
                  : p
              ),
            }));
            showToast('Todas las etiquetas de la hoja fueron actualizadas.');
          }}
        />
      )}

      {/* Grid Upload Wizard Modal */}
      {gridWizardState.open && activePage && (
        <GridUploadWizardModal
          isOpen={gridWizardState.open}
          gridType={gridWizardState.gridType}
          onClose={() => setGridWizardState((s) => ({ ...s, open: false }))}
          onFinish={(items, fitMode) => {
            const cols = gridWizardState.gridType === '3x3' ? 3 : 2;
            const rows = 3;
            const gap = 5;
            const mLeft = activePage.marginsMm.left || 10;
            const mRight = activePage.marginsMm.right || 10;
            const mTop = activePage.marginsMm.top || 10;
            const mBottom = activePage.marginsMm.bottom || 10;
            const cellW = (activePage.widthMm - mLeft - mRight - gap * (cols - 1)) / cols;
            const cellH = (activePage.heightMm - mTop - mBottom - gap * (rows - 1)) / rows;
            const groupId = crypto.randomUUID();
            const newElements: PageElement[] = [];

            items.forEach((item, idx) => {
              const r = Math.floor(idx / cols);
              const c = idx % cols;
              if (r >= rows) return;
              const cx = mLeft + c * (cellW + gap) + cellW / 2;
              const cy = mTop + r * (cellH + gap) + cellH / 2;
              newElements.push({
                id: crypto.randomUUID(),
                kind: 'image',
                name: item.file.name || `Foto ${idx + 1}`,
                assetId: item.assetId,
                naturalWidthPx: 1000,
                naturalHeightPx: 1000,
                lockAspectRatio: fitMode === 'contain',
                centerXMm: cx,
                centerYMm: cy,
                widthMm: Number(cellW.toFixed(1)),
                heightMm: Number(cellH.toFixed(1)),
                angle: 0,
                opacity: 1,
                visible: true,
                cornerRadiusMm: 2,
                templateGroupId: groupId,
                wrapMode: 'in-front',
                anchorMode: 'fixed-page',
              });
            });

            commitProjectChange((prev) => ({
              ...prev,
              pages: prev.pages.map((p) =>
                p.id === activePage.id ? { ...p, elements: newElements } : p
              ),
            }));
            showToast(
              `Cuadrícula sincronizada creada con ${newElements.length} imágenes.`
            );
          }}
        />
      )}

      {/* Unified Project Creation & Template Hub (Documento / Presentación / Explorar todo) */}
      {newProjectModalOpen && newProjectStep === 'chooser' && (
        <ProjectTypeChooser
          initialMode={newProjectHubMode}
          projectCount={projects.length}
          onChooseDocumentStudio={(sec) => {
            setDocModalInitialSection(sec);
            setNewProjectStep('document');
          }}
          onCreateBlankDocument={() => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            void handleCreateProject({
              name: `Documento ${projects.length + 1}`,
              preset: 'A4',
              orientation: 'vertical',
              templateId: 'blank',
            });
          }}
          onCreateDocumentTemplate={(tpl, customName) => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            void handleCreateProject({
              name: customName || `${tpl.name} — ${projects.length + 1}`,
              preset: tpl.paperPreset,
              orientation: tpl.orientation,
              templateId: tpl.id,
            });
          }}
          onCreatePresentation={async (opts: {
            name: string;
            slides: PageDocument[];
            presentationSettings: PresentationSettings;
          }) => {
            const now = Date.now();
            const presProject: PrintProject = {
              id: crypto.randomUUID(),
              name: opts.name,
              unit: settings.defaultUnit,
              projectType: 'presentation',
              presentationSettings: opts.presentationSettings,
              pages: opts.slides,
              activePageId: opts.slides[0].id,
              createdAt: now,
              updatedAt: now,
              lastAutoSavedAt: now,
            };
            await saveProject(presProject);
            setProjects((prev) => [presProject, ...prev]);
            resetProjectHistory(presProject);
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            setPresSelectedElId(null);
            setPresPlaybackMs(null);
            setView('editor');
            showToast(`Presentación «${presProject.name}» creada.`);
          }}
          onCreateScreenplay={async (opts: {
            name: string;
            screenplay: ScreenplayDocument;
          }) => {
            const now = Date.now();
            const backingPage = createDefaultPage(1);
            const spProject: PrintProject = {
              id: crypto.randomUUID(),
              name: opts.name,
              unit: settings.defaultUnit,
              projectType: 'screenplay',
              screenplay: opts.screenplay,
              pages: [backingPage],
              activePageId: backingPage.id,
              createdAt: now,
              updatedAt: now,
              lastAutoSavedAt: now,
            };
            await saveProject(spProject);
            setProjects((prev) => [spProject, ...prev]);
            resetProjectHistory(spProject);
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            setScreenplayActiveBlockId(opts.screenplay.blocks[0]?.id ?? null);
            setView('editor');
            showToast(`Guion «${spProject.name}» creado.`);
          }}
          onClose={() => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
          }}
        />
      )}

      {/* New Document Template Selector Modal */}
      {newProjectModalOpen && newProjectStep === 'document' && (
        <NewProjectTemplateModal
          initialSection={docModalInitialSection}
          projects={projects}
          savedTemplates={savedTemplates}
          onBackToChooser={() => {
            setNewProjectHubMode('select');
            setNewProjectStep('chooser');
          }}
          onDeleteSavedTemplate={async (id) => {
            await deleteCustomTemplate(id);
            setSavedTemplates((prev) => prev.filter((t) => t.id !== id));
          }}
          onCreate={(options) => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            void handleCreateProject(options);
          }}
          onOpenProject={(projectId) => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            handleOpenProject(projectId);
          }}
          onImportDocumentFiles={(files) => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            void handleImportDocumentFiles(files, { forceNewProject: true });
          }}
          onImportBackupFile={(file) => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
            void handleImportBackupFile(file);
          }}
          onClose={() => {
            setNewProjectModalOpen(false);
            setNewProjectStep('chooser');
          }}
        />
      )}

      {/* v9.0.0 Presentation Modals & Fullscreen Player */}
      {presTransitionOpen && currentProject && activePage && (
        <TransitionsGalleryModal
          currentTransition={activePage.transition}
          slideCount={currentProject.pages.length}
          onApplyToCurrent={(transition) => {
            commitProjectChange((prev) => ({
              ...prev,
              pages: prev.pages.map((p) =>
                p.id === activePage.id ? { ...p, transition } : p
              ),
            }));
            showToast('Transición aplicada a esta diapositiva.');
          }}
          onApplyToAll={(transition) => {
            commitProjectChange((prev) => ({
              ...prev,
              pages: prev.pages.map((p) => ({ ...p, transition })),
            }));
            showToast('Transición aplicada a todas las diapositivas.');
          }}
          onClose={() => setPresTransitionOpen(false)}
        />
      )}

      {presAnimGalleryOpen && currentProject && activePage && (
        <AnimationsGalleryModal
          hasSelectedElement={Boolean(presSelectedElId)}
          onPreviewPreset={startPresetPreview}
          onStopPreview={stopPresPreview}
          onApplyPreset={(preset) => {
            if (!presSelectedElId) return;
            const anim = createAnimationFromPreset(preset, presPlaybackMs ?? 0);
            commitProjectChange((prev) => ({
              ...prev,
              pages: prev.pages.map((p) =>
                p.id === activePage.id
                  ? {
                      ...p,
                      elements: p.elements.map((el) =>
                        el.id === presSelectedElId
                          ? { ...el, animations: [...(el.animations ?? []), anim] }
                          : el
                      ),
                    }
                  : p
              ),
            }));
            showToast(`Animación «${preset.name}» aplicada.`);
          }}
          onClose={() => {
            stopPresPreview();
            setPresAnimGalleryOpen(false);
          }}
        />
      )}

      {presExportOpen && currentProject && (
        <ExportPresentationModal
          project={currentProject}
          onPrintSlides={() => {
            setResumeJobContext(null);
            setPrintCenterPageIds(undefined);
            setView('print');
          }}
          onClose={() => setPresExportOpen(false)}
        />
      )}

      {presAiOpen && currentProject && (
        <AiPresentationModal
          onGenerated={(title, slides, palette) => {
            commitProjectChange((prev) => ({
              ...prev,
              name: title || prev.name,
              presentationSettings: {
                ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                themeId: palette.id,
                palette,
              },
              pages: slides,
              activePageId: slides[0].id,
            }));
            setPresSelectedElId(null);
            setPresPlaybackMs(null);
            showToast(`Presentación IA creada con ${slides.length} diapositivas.`);
          }}
          onClose={() => setPresAiOpen(false)}
        />
      )}

      {presentingState.open && currentProject && (
        <PresentationPlayer
          project={currentProject}
          startIndex={presentingState.startIndex}
          initialPresenterMode={presentingState.presenterMode}
          onClose={() => setPresentingState({ open: false, startIndex: 0, presenterMode: false })}
        />
      )}

      {/* v9.0.0 Ecosystem & Centralized Settings Modals */}
      {currentProject && activePage && (
        <>
          <DataFlowStudioModal
            open={presDataFlowModal.open}
            initialTab={presDataFlowModal.tab}
            project={currentProject}
            activeSlideId={activePage.id}
            onClose={() => setPresDataFlowModal((prev) => ({ ...prev, open: false }))}
            onUpdateStore={(nextStore) =>
              commitProjectChange((prev) => ({
                ...prev,
                presentationSettings: {
                  ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                  dataFlow: nextStore,
                },
              }))
            }
            onInsertComparisonSlide={(slide) =>
              commitProjectChange((prev) => ({
                ...prev,
                pages: [...prev.pages, slide],
                activePageId: slide.id,
              }))
            }
            onToast={showToast}
          />

          {presWarpTarget && (
            <WarpStudioModal
              element={presWarpTarget}
              onApply={(warp) => {
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          elements: p.elements.map((el) =>
                            el.id === presWarpTarget.id ? { ...el, warp } : el
                          ),
                        }
                      : p
                  ),
                }));
                showToast('Deformación WarpStudio aplicada.');
              }}
              onDisable={() => {
                commitProjectChange((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) =>
                    p.id === activePage.id
                      ? {
                          ...p,
                          elements: p.elements.map((el) =>
                            el.id === presWarpTarget.id ? { ...el, warp: undefined } : el
                          ),
                        }
                      : p
                  ),
                }));
                showToast('WarpStudio desactivado (imagen original restaurada).');
              }}
              onClose={() => setPresWarpTarget(null)}
            />
          )}

          <GhostFrameSettingsModal
            open={presGhostSettingsOpen}
            config={currentProject.presentationSettings?.ghostFrame ?? DEFAULT_GHOST_FRAME_CONFIG}
            onChange={(ghostFrame) =>
              commitProjectChange((prev) => ({
                ...prev,
                presentationSettings: {
                  ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                  ghostFrame,
                },
              }))
            }
            onClose={() => setPresGhostSettingsOpen(false)}
          />

          <SnapMotionModal
            open={presSnapMotionOpen}
            customPresets={currentProject.presentationSettings?.snapMotionPresets ?? []}
            hasSelectedElement={Boolean(presSelectedElId)}
            selectedAnimationsCount={
              activePage.elements.find((e) => e.id === presSelectedElId)?.animations?.length ?? 0
            }
            onApplyPreset={(preset) => {
              if (!presSelectedElId) return;
              const newAnims = preset.animations.map((a) => ({
                ...a,
                id: crypto.randomUUID(),
              }));
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  p.id === activePage.id
                    ? {
                        ...p,
                        elements: p.elements.map((el) =>
                          el.id === presSelectedElId
                            ? { ...el, animations: [...(el.animations ?? []), ...newAnims] }
                            : el
                        ),
                      }
                    : p
                ),
              }));
              showToast(`Preset SnapMotion «${preset.name}» aplicado.`);
              setPresSnapMotionOpen(false);
            }}
            onSaveSelectedAsPreset={(name, category) => {
              const target = activePage.elements.find((e) => e.id === presSelectedElId);
              if (!target || !target.animations?.length) return;
              const preset = {
                id: `snap-${crypto.randomUUID().slice(0, 8)}`,
                name,
                category,
                animations: target.animations.map(({ id: _id, ...rest }) => rest),
                durationMs: Math.max(...target.animations.map((a) => a.startMs + a.durationMs)),
                builtIn: false,
              };
              commitProjectChange((prev) => ({
                ...prev,
                presentationSettings: {
                  ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                  snapMotionPresets: [...(prev.presentationSettings?.snapMotionPresets ?? []), preset],
                },
              }));
              showToast(`Preset «${name}» guardado en SnapMotion.`);
            }}
            onUpdateCustomPresets={(snapMotionPresets) =>
              commitProjectChange((prev) => ({
                ...prev,
                presentationSettings: {
                  ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                  snapMotionPresets,
                },
              }))
            }
            onClose={() => setPresSnapMotionOpen(false)}
          />

          <LayerSyncModal
            open={presLayerSyncOpen}
            project={currentProject}
            activeSlideId={activePage.id}
            selectedElementId={presSelectedElId}
            onUpdateGroups={(layerSyncGroups) =>
              commitProjectChange((prev) => ({
                ...prev,
                presentationSettings: {
                  ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                  layerSyncGroups,
                },
              }))
            }
            onClose={() => setPresLayerSyncOpen(false)}
          />

          <SceneFlowModal
            open={presSceneFlowOpen}
            project={currentProject}
            onUpdateScenes={(scenes) =>
              commitProjectChange((prev) => ({
                ...prev,
                presentationSettings: {
                  ...(prev.presentationSettings ?? { fps: 30, aspectRatio: '16:9' }),
                  scenes,
                },
              }))
            }
            onApplySharedBg={(slideIds, color) => {
              const idSet = new Set(slideIds);
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) =>
                  idSet.has(p.id) ? { ...p, backgroundFill: { type: 'solid', color } } : p
                ),
              }));
            }}
            onClose={() => setPresSceneFlowOpen(false)}
          />

          <PresentationSettingsModal
            open={presSettingsModal.open}
            initialTab={presSettingsModal.tab}
            prefs={presPrefs}
            onChange={(next) => void updateAndPersistSettings({ ...settings, presentationPrefs: next })}
            onClose={() => setPresSettingsModal((prev) => ({ ...prev, open: false }))}
          />
        </>
      )}

      {/* ID Card CR80 Creator & Editor Modal */}
      {idCardModalOpen && activePage && (
        <IdCardCreatorModal
          isOpen={idCardModalOpen}
          mode={idCardModalState.mode}
          initialMeta={idCardModalState.initialMeta}
          initialCardName={idCardModalState.initialCardName}
          accentColor={settings.accentColor}
          onClose={() => setIdCardModalOpen(false)}
          onFinish={(result: IdCardModalFinishResult) => {
            const {
              frontAssetId,
              backAssetId,
              cardName,
              includeCropMarks,
              cardMeta,
              editScope,
            } = result;
            const borderCfg = includeCropMarks
              ? { enabled: true, color: '#94A3B8', widthMm: 0.25, style: 'dashed' as const }
              : undefined;

            if (editScope === 'single' && idCardModalState.targetElementId) {
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) => ({
                  ...p,
                  elements: p.elements.map((el) => {
                    if (el.id !== idCardModalState.targetElementId || !isImageElement(el)) {
                      return el;
                    }
                    const isBack = /Reverso/i.test(el.name);
                    return {
                      ...el,
                      assetId: isBack && backAssetId ? backAssetId : frontAssetId,
                      name: `${cardName} - ${isBack ? 'Reverso' : 'Frente'}`,
                      border: borderCfg,
                      cardMeta: { ...cardMeta },
                    };
                  }),
                })),
              }));
              setIdCardModalOpen(false);
              showToast('Tarjeta actualizada (única).');
              return;
            }

            if (editScope === 'all') {
              const targetCardId = idCardModalState.initialMeta?.cardId;
              commitProjectChange((prev) => ({
                ...prev,
                pages: prev.pages.map((p) => ({
                  ...p,
                  elements: p.elements.map((el) => {
                    if (!isImageElement(el)) return el;
                    const matchesGroup = targetCardId
                      ? el.cardMeta?.cardId === targetCardId
                      : Boolean(el.cardMeta);
                    if (!matchesGroup) return el;
                    const isBack = /Reverso/i.test(el.name);
                    return {
                      ...el,
                      assetId: isBack && backAssetId ? backAssetId : frontAssetId,
                      name: `${cardName} - ${isBack ? 'Reverso' : 'Frente'}`,
                      border: borderCfg,
                      cardMeta: { ...cardMeta },
                    };
                  }),
                })),
              }));
              setIdCardModalOpen(false);
              showToast('Todas las tarjetas vinculadas fueron actualizadas.');
              return;
            }

            const cardW = 85.6;
            const cardH = 53.98;
            const pairGap = Math.max(6, Math.min(12, activePage.widthMm - cardW * 2 - 16));
            const pairW = cardW * 2 + pairGap;
            const frontX = backAssetId
              ? (activePage.widthMm - pairW) / 2 + cardW / 2
              : activePage.widthMm / 2;
            const backX = frontX + cardW + pairGap;
            const topY = backAssetId ? 26 + cardH / 2 : activePage.heightMm / 2;
            const newElements: PageElement[] = [
              {
                id: crypto.randomUUID(),
                kind: 'image',
                name: `${cardName} - Frente`,
                assetId: frontAssetId,
                naturalWidthPx: 1027,
                naturalHeightPx: 648,
                lockAspectRatio: true,
                centerXMm: frontX,
                centerYMm: topY,
                widthMm: cardW,
                heightMm: cardH,
                cornerRadiusMm: 3.18,
                angle: 0,
                opacity: 1,
                visible: true,
                wrapMode: 'in-front',
                anchorMode: 'fixed-page',
                border: borderCfg,
                cardMeta: { ...cardMeta },
              },
            ];

            if (backAssetId) {
              newElements.push({
                id: crypto.randomUUID(),
                kind: 'image',
                name: `${cardName} - Reverso`,
                assetId: backAssetId,
                naturalWidthPx: 1027,
                naturalHeightPx: 648,
                lockAspectRatio: true,
                centerXMm: backX,
                centerYMm: topY,
                widthMm: cardW,
                heightMm: cardH,
                cornerRadiusMm: 3.18,
                angle: 0,
                opacity: 1,
                visible: true,
                wrapMode: 'in-front',
                anchorMode: 'fixed-page',
                border: borderCfg,
                cardMeta: { ...cardMeta },
              });
            }

            commitProjectChange((prev) => ({
              ...prev,
              pages: prev.pages.map((p) =>
                p.id === activePage.id
                  ? { ...p, title: cardName, elements: [...p.elements, ...newElements] }
                  : p
              ),
            }));
            setIdCardModalOpen(false);
            showToast('Credencial CR80 lista para impresión.');
          }}
        />
      )}
      {/* Helper Review & Context Modal */}
      <HelperReviewModal
        isOpen={helperReviewOpen}
        onClose={() => setHelperReviewOpen(false)}
        pendingEdit={helperPendingEdit}
        onAccept={handleHelperFinalize}
        onAccelerate={handleHelperAccelerate}
        onDiscard={handleHelperDiscard}
        onRefine={(note) => {
          void handleHelperRequestChanges(note);
        }}
      />

      {/* Hardware / Camera / File Scanner with Safety Verification */}
      <ScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        hasActiveProject={Boolean(view === 'editor' && currentProject && activePage)}
        currencySymbol={settings.pricingConfig?.currencySymbol ?? 'RD$'}
        scannerPrice={settings.pricingConfig?.scannerPrice ?? 20}
        pricingCalculatorEnabled={settings.pricingCalculatorEnabled ?? false}
        onEditAsImage={handleScannerEditAsImage}
        onPrintDirect={handleScannerPrintDirect}
        onSaveAssetOnly={handleScannerSaveAssetOnly}
        onAddScanToCalculator={(count) =>
          setScannerChargeCount((prev) => Math.max(0, prev + count))
        }
      />
    </div>
  );
}
