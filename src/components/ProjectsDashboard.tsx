import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  Clapperboard,
  Copy,
  Download,
  FileClock,
  FileEdit,
  FileInput,
  FilePlus2,
  FileText,
  FolderKanban,
  FolderOpen,
  FolderSync,
  Globe,
  Home,
  ImagePlus,
  LayoutGrid,
  List,
  Moon,
  Play,
  Plus,
  Presentation,
  Printer,
  Save,
  ScanLine,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { fromMm } from '../lib/paperFormats';
import { getAssetObjectUrl } from '../lib/imageUtils';
import { isCvProject } from '../lib/cvRepository';
import {
  STARTER_PROJECT_TEMPLATES,
  type StarterProjectTemplate,
  type TemplateCustomizationOptions,
} from '../lib/projectTemplates';
import { CvQuestionnaireModal } from './CvQuestionnaireModal';
import type {
  ImageAsset,
  PageDocument,
  PaperOrientation,
  PaperPresetId,
  PrintJob,
  PrintProject,
  SavedTemplate,
} from '../types/print';
import {
  CreateDocsMiniArt,
  ImportTrayMiniArt,
  LaycoCrownBadge,
  PrintAppBrandLogo,
  RotatingHubIllustration,
} from './icons/PrintAppIcons';
import { NewProjectTemplateModal } from './NewProjectTemplateModal';

const CV_REPO_VIEW_KEY = 'layco_cv_repo_view_v1';
const UPDATE_BANNER_DISMISSED_KEY = 'layco_update_banner_dismissed_v850';

const CvPhotoAvatar: React.FC<{ project: PrintProject; size?: 'sm' | 'md' }> = ({
  project,
  size = 'sm',
}) => {
  const [url, setUrl] = useState<string | null>(null);
  const photoAssetId = project.cvQuestionnaireData?.data?.photoAssetId;

  useEffect(() => {
    if (!photoAssetId) {
      setUrl(null);
      return;
    }
    let active = true;
    void getAssetObjectUrl(photoAssetId).then((res) => {
      if (active) setUrl(res || null);
    });
    return () => {
      active = false;
    };
  }, [photoAssetId]);

  const displayName = (project.clientName ?? project.name).replace(/^CV[:—\-\s]+/i, '').trim();
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'CV';
  const dim = size === 'md' ? 'w-12 h-12 rounded-xl text-sm' : 'w-11 h-11 rounded-xl text-xs';

  if (url) {
    return (
      <img
        src={url}
        alt={displayName || project.name}
        className={`${dim} object-cover border border-[var(--layco-border)] shadow-xs shrink-0`}
      />
    );
  }
  if (project.pages[0]?.thumbnailDataUrl) {
    return (
      <img
        src={project.pages[0].thumbnailDataUrl}
        alt={project.name}
        className={`${dim} object-cover object-top bg-white border border-[var(--layco-border)] shadow-xs shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dim} layco-accent-soft-bg layco-accent-text font-bold flex items-center justify-center border border-[var(--layco-accent-border)] shrink-0`}
    >
      {initials}
    </div>
  );
};

interface ProjectsDashboardProps {
  projects: PrintProject[];
  savedTemplates?: SavedTemplate[];
  pendingJobs: PrintJob[];
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
  onCreateProject: (options: {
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
  }) => void;
  onOpenProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onDeleteSavedTemplate?: (id: string) => void;
  onConvertProjectToTemplate?: (project: PrintProject) => void;
  onExportBackup: (projectId: string) => void;
  onImportBackupFile: (file: File) => void;
  onImportDocumentFiles: (files: File[]) => void;
  onResumeJob: (job: PrintJob) => void;
  onOpenQueue: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenChangelog: () => void;
  cvRepoEnabled?: boolean;
  cvRepoFolderPath?: string;
  initialSection?: HomeSubSection;
  onOpenCvRepoSettings?: () => void;
  onPrintProject?: (projectId: string) => void;
  onOpenScanner?: () => void;
  onSaveCvToRepo?: (project: PrintProject) => Promise<void> | void;
  onUpdateCvProject?: (
    projectId: string,
    payload: {
      name: string;
      clientName?: string;
      pages: PageDocument[];
      postAction?: 'edit' | 'print' | 'save';
      cvQuestionnaireData?: PrintProject['cvQuestionnaireData'];
    }
  ) => Promise<void> | void;
  globalAssets?: ImageAsset[];
  onUploadGlobalAssets?: () => void;
  onDeleteGlobalAsset?: (id: string) => void;
  onOpenNewProjectHub?: (mode: 'select' | 'blank' | 'templates') => void;
}

type HomeSubSection = 'inicio' | 'proyectos' | 'plantillas' | 'cv-repo';

export const ProjectsDashboard: React.FC<ProjectsDashboardProps> = ({
  projects,
  savedTemplates = [],
  pendingJobs,
  themeMode,
  onToggleTheme,
  onCreateProject,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onDeleteSavedTemplate,
  onConvertProjectToTemplate,
  onExportBackup,
  onImportBackupFile,
  onImportDocumentFiles,
  onResumeJob,
  onOpenQueue,
  onOpenSettings,
  onOpenChangelog,
  cvRepoEnabled = false,
  cvRepoFolderPath = '',
  initialSection = 'inicio',
  onOpenCvRepoSettings,
  onPrintProject,
  onOpenScanner,
  onSaveCvToRepo,
  onUpdateCvProject,
  globalAssets = [],
  onUploadGlobalAssets,
  onDeleteGlobalAsset,
  onOpenNewProjectHub,
}) => {
  const [section, setSection] = useState<HomeSubSection>(
    initialSection === 'plantillas' ? 'inicio' : initialSection
  );
  const [globalAssetsModalOpen, setGlobalAssetsModalOpen] = useState(false);
  const [globalAssetUrls, setGlobalAssetUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!globalAssetsModalOpen) return;
    let active = true;
    const load = async () => {
      const next: Record<string, string> = {};
      for (const a of globalAssets) {
        const u = await getAssetObjectUrl(a.id);
        if (u) next[a.id] = u;
      }
      if (active) setGlobalAssetUrls(next);
    };
    void load();
    return () => {
      active = false;
    };
  }, [globalAssetsModalOpen, globalAssets]);
  const [searchQuery, setSearchQuery] = useState('');
  const [projectTypeFilter, setProjectTypeFilter] = useState<
    'all' | 'document' | 'presentation' | 'screenplay'
  >('all');
  const [cvSearchQuery, setCvSearchQuery] = useState('');
  const [cvViewMode, setCvViewMode] = useState<'grid' | 'list'>(() => {
    try {
      return localStorage.getItem(CV_REPO_VIEW_KEY) === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });
  const [showUpdateBanner, setShowUpdateBanner] = useState<boolean>(() => {
    try {
      return localStorage.getItem(UPDATE_BANNER_DISMISSED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [quickCvModalName, setQuickCvModalName] = useState<string | null>(null);
  const [editingCvProject, setEditingCvProject] = useState<PrintProject | null>(null);
  const [templateModalSection, setTemplateModalSection] = useState<
    'templates' | 'blank' | 'import' | 'custom' | 'recent' | 'projects' | null
  >(initialSection === 'plantillas' ? 'templates' : null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const toggleCvViewMode = (mode: 'grid' | 'list') => {
    setCvViewMode(mode);
    try {
      localStorage.setItem(CV_REPO_VIEW_KEY, mode);
    } catch {
      // ignore
    }
  };

  const dismissUpdateBanner = () => {
    setShowUpdateBanner(false);
    try {
      localStorage.setItem(UPDATE_BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  };

  const cvProjects = useMemo(() => projects.filter(isCvProject), [projects]);
  const filteredCvProjects = useMemo(() => {
    const q = cvSearchQuery.trim().toLowerCase();
    if (!q) return cvProjects;
    return cvProjects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.clientName ?? '').toLowerCase().includes(q)
    );
  }, [cvProjects, cvSearchQuery]);
  const defaultCvTemplate = useMemo(
    () =>
      STARTER_PROJECT_TEMPLATES.find((t) => t.id === 'cv-clasico-banda') ??
      STARTER_PROJECT_TEMPLATES[0],
    []
  );

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const pdfImportInputRef = useRef<HTMLInputElement | null>(null);
  const docxImportInputRef = useRef<HTMLInputElement | null>(null);

  const projectCounts = useMemo(() => {
    const presentations = projects.filter((p) => p.projectType === 'presentation').length;
    const screenplays = projects.filter(
      (p) => p.projectType === 'screenplay' || Boolean(p.screenplay)
    ).length;
    return {
      all: projects.length,
      documents: Math.max(0, projects.length - presentations - screenplays),
      presentations,
      screenplays,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const isPres = p.projectType === 'presentation';
      const isSp = p.projectType === 'screenplay' || Boolean(p.screenplay);
      if (projectTypeFilter === 'presentation' && !isPres) return false;
      if (projectTypeFilter === 'screenplay' && !isSp) return false;
      if (projectTypeFilter === 'document' && (isPres || isSp)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.clientName ?? '').toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, projectTypeFilter]);

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleString('es-MX', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleLaunchTemplate = (tpl: StarterProjectTemplate) => {
    onCreateProject({
      name: `${tpl.name} — ${new Date().toLocaleDateString('es-MX')}`,
      preset: tpl.paperPreset,
      orientation: tpl.orientation,
      templateId: tpl.id,
    });
  };

  return (
    <div className="flex-1 flex min-h-0 layco-shell-bg">
      {/* Left Vertical Navigation Rail */}
      <aside className="w-56 layco-panel border-r flex flex-col justify-between p-3 shrink-0 hidden md:flex select-none">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <PrintAppBrandLogo size={30} />
            <span className="text-sm font-bold text-[#1E1B4B] dark:text-white tracking-tight">
              Print App
            </span>
          </div>

          <nav className="space-y-1">
            {[
              { id: 'inicio', label: 'Inicio', icon: Home },
              { id: 'proyectos', label: 'Proyectos', icon: FolderKanban },
              { id: 'plantillas', label: 'Plantillas', icon: LayoutGrid },
            ].map((item) => {
              const Icon = item.icon;
              const active =
                item.id === 'plantillas'
                  ? templateModalSection === 'templates'
                  : section === item.id && templateModalSection !== 'templates';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'plantillas') {
                      if (onOpenNewProjectHub) onOpenNewProjectHub('templates');
                      else setTemplateModalSection('templates');
                    } else {
                      setSection(item.id as HomeSubSection);
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'layco-pill-active font-semibold'
                      : 'text-slate-700 dark:text-zinc-300 border border-transparent hover:bg-slate-100/90 dark:hover:bg-white/5 hover:border-[var(--layco-border)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {cvRepoEnabled && (
              <button
                type="button"
                onClick={() => setSection('cv-repo')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  section === 'cv-repo' && templateModalSection !== 'templates'
                    ? 'layco-pill-active font-semibold'
                    : 'text-slate-700 dark:text-zinc-300 border border-transparent hover:bg-slate-100/90 dark:hover:bg-white/5 hover:border-[var(--layco-border)]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <FolderSync className="w-4 h-4 shrink-0 layco-accent-text" />
                  <span className="truncate">Repositorio de CV</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 font-mono text-[10px]">
                  {cvProjects.length}
                </span>
              </button>
            )}

            {onOpenScanner && (
              <button
                type="button"
                onClick={onOpenScanner}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-zinc-300 border border-transparent hover:bg-slate-100/90 dark:hover:bg-white/5 hover:border-[var(--layco-border)] transition-all cursor-pointer"
              >
                <ScanLine className="w-4 h-4 shrink-0 layco-accent-text" />
                <span>Escáner</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGlobalAssetsModalOpen(true)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-zinc-300 border border-transparent hover:bg-slate-100/90 dark:hover:bg-white/5 hover:border-[var(--layco-border)] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <Globe className="w-4 h-4 shrink-0 text-emerald-500" />
                <span className="truncate">Assets globales</span>
              </span>
              {globalAssets.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-mono text-[10px]">
                  {globalAssets.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenQueue}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-zinc-300 border border-transparent hover:bg-slate-100/90 dark:hover:bg-white/5 hover:border-[var(--layco-border)] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Printer className="w-4 h-4 shrink-0" />
                <span>Impresión</span>
              </span>
              {pendingJobs.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-mono text-[10px]">
                  {pendingJobs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-zinc-300 border border-transparent hover:bg-slate-100/90 dark:hover:bg-white/5 hover:border-[var(--layco-border)] transition-all cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Configuración</span>
            </button>

            <button
              type="button"
              onClick={onOpenChangelog}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-zinc-300 border border-transparent hover:bg-slate-100/90 dark:hover:bg-white/5 hover:border-[var(--layco-border)] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <FileClock className="w-4 h-4 shrink-0 layco-accent-text" />
                <span>Changelog</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-full layco-pill-active font-mono text-[10px]">
                v9.0.0
              </span>
            </button>
          </nav>
        </div>

        {/* Bottom Theme Switch */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
          title={themeMode === 'dark' ? 'Cambiar a tema Diurno (Daylight)' : 'Cambiar a tema Obsidian'}
        >
          <span className="flex items-center gap-2.5">
            {themeMode === 'dark' ? (
              <>
                <Moon className="w-4 h-4 layco-accent-text" />
                <span>Obsidian</span>
              </>
            ) : (
              <>
                <Sun className="w-4 h-4 layco-accent-text" />
                <span>Diurno</span>
              </>
            )}
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
            {themeMode === 'dark' ? 'Oscuro' : 'Daylight'}
          </span>
        </button>
      </aside>

      {/* Main Content Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Pending Jobs Alert Banner */}
          {pendingJobs.length > 0 && (
            <section className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                    Trabajos de impresión pendientes ({pendingJobs.length})
                  </h2>
                  <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                    Último registro: <strong>{pendingJobs[0].projectName}</strong> ·{' '}
                    {pendingJobs[0].status} ·{' '}
                    {pendingJobs[0].pages.filter((p) => !p.confirmedPrinted).length}{' '}
                    páginas sin confirmar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onResumeJob(pendingJobs[0])}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-amber-900 text-white text-xs font-medium hover:bg-amber-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Reanudar último trabajo</span>
              </button>
            </section>
          )}

          {/* Header Bar */}
          {section === 'inicio' && (
            <>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <PrintAppBrandLogo size={46} />
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                      Print App
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Estudio de Documentos, Presentaciones e Impresión
                    </p>
                  </div>
                </div>
                <LaycoCrownBadge />
              </div>

              {/* Friendly latest update announcement */}
              {showUpdateBanner && (
                <div className="layco-card-grad border border-[var(--layco-border)] rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 layco-reveal">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Novedades de la versión 9.0.0
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                          · Presentaciones 16:9, Motion Timeline y plantillas rediseñadas
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5 leading-relaxed">
                        Nuevo estudio completo de Presentaciones y Motion Graphics con línea de tiempo, 23 transiciones y Morph real, gráficos e infografías vectoriales, exportación a PPTX/ODP/Beamer/WebM, generación con IA, plantillas editoriales reconstruidas e identidad frente/reverso lado a lado.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onOpenChangelog}
                      className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Leer más
                    </button>
                    <button
                      type="button"
                      onClick={dismissUpdateBanner}
                      title="Ocultar anuncio"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Hero Card with rotating studio illustrations */}
              <div className="relative overflow-hidden rounded-2xl border layco-card-grad p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-4 max-w-lg">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight text-balance">
                    Crea, edita e imprime tus ideas fácilmente
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-zinc-300">
                    Diseña documentos, organiza tus imágenes con precisión milimétrica y prepárate para imprimir en segundos.
                  </p>
                  <div className="flex items-center gap-2.5 flex-wrap pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenNewProjectHub) onOpenNewProjectHub('select');
                        else setTemplateModalSection('templates');
                      }}
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Nuevo proyecto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenNewProjectHub) onOpenNewProjectHub('blank');
                        else setTemplateModalSection('blank');
                      }}
                      className="inline-flex items-center gap-2 h-10 px-4 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                    >
                      <FilePlus2 className="w-4 h-4 layco-accent-text" />
                      <span>Crear en blanco</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenNewProjectHub) onOpenNewProjectHub('templates');
                        else setTemplateModalSection('templates');
                      }}
                      className="inline-flex items-center gap-2 h-10 px-4 rounded-xl layco-neutral-btn text-xs font-semibold layco-accent-text cursor-pointer"
                    >
                      <LayoutGrid className="w-4 h-4" />
                      <span>Plantillas</span>
                    </button>
                    {onOpenScanner && (
                      <button
                        type="button"
                        onClick={onOpenScanner}
                        className="inline-flex items-center gap-2 h-10 px-4 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                      >
                        <ScanLine className="w-4 h-4 layco-accent-text" />
                        <span>Escanear documento</span>
                      </button>
                    )}
                    {projects[0] && (
                      <button
                        type="button"
                        onClick={() => onOpenProject(projects[0].id)}
                        className="inline-flex items-center gap-2 h-10 px-4 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                      >
                        <FolderOpen className="w-4 h-4" />
                        <span>Continuar último</span>
                      </button>
                    )}
                  </div>
                </div>

                <RotatingHubIllustration />
              </div>

              {/* Hidden PDF & DOCX direct file inputs for dashboard */}
              <input
                ref={pdfImportInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (files.length > 0) onImportDocumentFiles(files);
                  e.target.value = '';
                }}
              />
              <input
                ref={docxImportInputRef}
                type="file"
                accept=".docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (files.length > 0) onImportDocumentFiles(files);
                  e.target.value = '';
                }}
              />

              {/* Accesos rápidos — Crear vs Importar claramente separados */}
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Crear nuevo */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                        <CreateDocsMiniArt className="w-6 h-5 layco-accent-text shrink-0" />
                        Crear nuevo documento
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTemplateModalSection('custom')}
                        className="inline-flex items-center gap-1 text-xs font-semibold layco-accent-text hover:underline cursor-pointer"
                      >
                        <span>Tamaño personalizado</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      {[
                        {
                          title: 'Crear en blanco',
                          sub: 'Elige documento o presentación',
                          icon: FilePlus2,
                          onClick: () => {
                            if (onOpenNewProjectHub) onOpenNewProjectHub('blank');
                            else setTemplateModalSection('blank');
                          },
                        },
                        {
                          title: 'Plantillas listas',
                          sub: 'Documentos y diapositivas',
                          icon: LayoutGrid,
                          onClick: () => {
                            if (onOpenNewProjectHub) onOpenNewProjectHub('templates');
                            else setTemplateModalSection('templates');
                          },
                        },
                        {
                          title: 'Abrir proyecto',
                          sub: `${projects.length} guardados aquí`,
                          icon: FolderOpen,
                          onClick: () => setSection('proyectos'),
                        },
                      ].map((card) => {
                        const Icon = card.icon;
                        return (
                          <button
                            key={card.title}
                            type="button"
                            data-layco-tilt=""
                            onClick={card.onClick}
                            className="p-4 rounded-2xl border layco-card-grad hover:border-[var(--layco-accent)] transition-all flex flex-col items-start text-left gap-3 cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center">
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white">
                                {card.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                                {card.sub}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Importar */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                        <ImportTrayMiniArt className="w-6 h-5 layco-accent-text shrink-0" />
                        Importar archivo o respaldo
                      </h3>
                      <button
                        type="button"
                        onClick={() => setTemplateModalSection('import')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-zinc-400 hover:text-[var(--layco-accent)] hover:underline cursor-pointer"
                      >
                        <span>Centro de importación</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        {
                          title: 'PDF',
                          sub: 'Páginas editables',
                          icon: FileText,
                          onClick: () => pdfImportInputRef.current?.click(),
                        },
                        {
                          title: 'DOCX',
                          sub: 'Desde Word',
                          icon: FileInput,
                          onClick: () => docxImportInputRef.current?.click(),
                        },
                        {
                          title: 'Respaldo',
                          sub: '.json / .layco',
                          icon: Upload,
                          onClick: () => importInputRef.current?.click(),
                        },
                      ].map((card) => {
                        const Icon = card.icon;
                        return (
                          <button
                            key={card.title}
                            type="button"
                            onClick={card.onClick}
                            className="p-4 rounded-2xl border border-dashed border-[var(--layco-border)] layco-card-grad hover:border-[var(--layco-accent)] transition-all flex flex-col items-center text-center gap-2.5 cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-xl bg-black/[0.04] dark:bg-white/[0.07] text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                              <Icon className="w-4.5 h-4.5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white">
                                {card.title}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5">
                                {card.sub}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Plantillas listas con contenido */}
                <div className="pt-2 space-y-3 border-t border-[var(--layco-border)]">
                  <div className="flex items-center justify-between pt-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Plantillas profesionales listas para editar
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTemplateModalSection('templates')}
                      className="inline-flex items-center gap-1 text-xs font-semibold layco-accent-text hover:underline cursor-pointer"
                    >
                      <span>Ver catálogo completo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {STARTER_PROJECT_TEMPLATES.filter((t) =>
                      [
                        'cv-clasico-banda',
                        'carta-formal',
                        'carta-recomendacion',
                        'cotizacion-servicio',
                        'flyer-evento',
                        'portada-informe',
                      ].includes(t.id)
                    ).map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleLaunchTemplate(tpl)}
                        className="p-3 rounded-xl border border-[var(--layco-border)] layco-card-grad hover:border-[var(--layco-accent)] text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5"
                      >
                        <span className="text-[10px] font-semibold layco-accent-text">
                          {tpl.badge}
                        </span>
                        <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                          {tpl.name}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Plantillas Catalog Section */}
          {section === 'plantillas' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#1E1B4B] dark:text-white">
                    Plantillas Listas · layCO
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Haz clic en cualquier plantilla para abrir un proyecto preconfigurado al instante.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTemplateModalSection('custom')}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tamaño personalizado</span>
                </button>
              </div>

              {savedTemplates.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#1E1B4B] dark:text-white">
                      Mis plantillas guardadas ({savedTemplates.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTemplateModalSection('templates')}
                      className="text-xs font-semibold layco-accent-text hover:underline cursor-pointer"
                    >
                      Abrir galería completa
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {savedTemplates.map((st) => (
                      <div
                        key={st.id}
                        className="group relative p-4 rounded-2xl border border-[#EDE9FE] dark:border-[#252531] bg-white dark:bg-[#0E0E13] hover:border-[var(--layco-accent)] text-left space-y-2 transition-all"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onCreateProject({
                              name: `${st.name} — ${new Date().toLocaleDateString('es-MX')}`,
                              preset: st.projectPages?.[0]?.paperPreset ?? 'A4',
                              orientation: st.projectPages?.[0]?.orientation ?? 'vertical',
                              savedTemplate: st,
                            })
                          }
                          className="w-full text-left space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-semibold layco-accent-text">
                              {st.kind === 'project' ? 'Proyecto' : 'Cuadrícula'}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                              {st.projectPages?.length || 1} pág.
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#1E1B4B] dark:text-white truncate">
                            {st.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-2">
                            {st.description}
                          </p>
                        </button>
                        {onDeleteSavedTemplate && (
                          <button
                            type="button"
                            onClick={() => onDeleteSavedTemplate(st.id)}
                            title="Eliminar plantilla"
                            className="opacity-0 group-hover:opacity-100 absolute top-3 right-3 p-1 rounded-md text-slate-400 hover:text-red-500 cursor-pointer transition-opacity"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {STARTER_PROJECT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLaunchTemplate(tpl)}
                    className="p-4 rounded-2xl border border-[#EDE9FE] dark:border-[#252531] bg-white dark:bg-[#0E0E13] hover:border-[var(--layco-accent)] text-left space-y-2 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full layco-pill-active">
                        {tpl.badge}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase">
                        {tpl.paperPreset}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1E1B4B] dark:text-white">
                      {tpl.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-2">
                      {tpl.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Repositorio de CV View */}
          {section === 'cv-repo' && (
            <div className="space-y-5 layco-reveal">
              <div className="layco-card-grad border rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl layco-accent-btn flex items-center justify-center shrink-0">
                      <FolderSync className="w-4 h-4" />
                    </span>
                    <h1 className="text-xl font-bold text-[#1E1B4B] dark:text-white">
                      Repositorio de CV
                    </h1>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-[#B9ADD6]">
                    Plantilla predeterminada: <strong>CV Clásico Banda Azul</strong>. Carpeta:{' '}
                    <span className="font-mono text-[11px]">
                      {cvRepoFolderPath?.trim() || 'Sin carpeta vinculada (se usa Descargas)'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenCvRepoSettings && (
                    <button
                      type="button"
                      onClick={onOpenCvRepoSettings}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Configurar carpeta
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setQuickCvModalName(cvSearchQuery.trim())}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Nuevo CV (Banda Azul)
                  </button>
                </div>
              </div>

              {/* Search bar & View mode toggle (Vista previa / Lista) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar CV por nombre de persona..."
                    value={cvSearchQuery}
                    onChange={(e) => setCvSearchQuery(e.target.value)}
                    className="w-full h-10 pl-10 pr-4 rounded-xl border border-[var(--layco-card-border,var(--layco-border))] bg-white/90 dark:bg-[var(--layco-surface)] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[var(--layco-accent)] focus:ring-2 focus:ring-[var(--layco-accent-ring)]"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                    {filteredCvProjects.length}{' '}
                    {filteredCvProjects.length === 1 ? 'documento' : 'documentos'}
                  </span>
                  <div className="inline-flex items-center p-0.5 rounded-xl border border-[var(--layco-border)] bg-black/[0.03] dark:bg-white/[0.04]">
                    <button
                      type="button"
                      onClick={() => toggleCvViewMode('grid')}
                      title="Vista previa en cuadrícula"
                      className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        cvViewMode === 'grid'
                          ? 'layco-pill-active'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Vista previa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCvViewMode('list')}
                      title="Vista en lista con foto"
                      className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        cvViewMode === 'list'
                          ? 'layco-pill-active'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Lista</span>
                    </button>
                  </div>
                </div>
              </div>

              {filteredCvProjects.length === 0 ? (
                <div className="layco-card-grad border rounded-2xl p-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl layco-accent-soft-bg layco-accent-text flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-md mx-auto">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {cvSearchQuery.trim()
                        ? `No se encontró ningún CV para «${cvSearchQuery.trim()}»`
                        : 'Aún no hay currículums en tu repositorio'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-zinc-300">
                      Crea uno paso a paso con la plantilla predeterminada <strong>CV Clásico Banda Azul</strong>. Al finalizar se guardará automáticamente con el nombre de la persona.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickCvModalName(cvSearchQuery.trim())}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {cvSearchQuery.trim()
                      ? `Crear CV para «${cvSearchQuery.trim()}»`
                      : 'Crear primer CV ahora'}
                  </button>
                </div>
              ) : cvViewMode === 'list' ? (
                <div className="space-y-2.5">
                  {filteredCvProjects.map((proj) => {
                    const hasQuestionnaire = Boolean(proj.cvQuestionnaireData);
                    return (
                      <div
                        key={proj.id}
                        className="layco-card-grad border rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj.id)}
                          className="flex items-center gap-3.5 min-w-0 text-left cursor-pointer flex-1"
                        >
                          <CvPhotoAvatar project={proj} size="md" />
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {proj.name}
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                              {proj.pages.length} {proj.pages.length === 1 ? 'página' : 'páginas'} ·{' '}
                              {hasQuestionnaire ? 'Creado en Print App' : 'Documento externo / manual'} ·{' '}
                              Actualizado {formatDate(proj.updatedAt)}
                            </p>
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {hasQuestionnaire && onUpdateCvProject && (
                            <button
                              type="button"
                              onClick={() => setEditingCvProject(proj)}
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
                              title="Editar los datos desde el cuestionario guiado"
                            >
                              <FileEdit className="w-3.5 h-3.5 layco-accent-text" />
                              Editar cuestionario
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj.id)}
                            className="h-8 px-3 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                          >
                            Editar
                          </button>
                          {onPrintProject && (
                            <button
                              type="button"
                              onClick={() => onPrintProject(proj.id)}
                              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
                              title="Imprimir este CV"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Imprimir
                            </button>
                          )}
                          {onSaveCvToRepo && (
                            <button
                              type="button"
                              onClick={() => void onSaveCvToRepo(proj)}
                              className="h-8 w-8 rounded-lg layco-neutral-btn flex items-center justify-center cursor-pointer"
                              title="Guardar copia en carpeta del repositorio"
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredCvProjects.map((proj) => {
                    const firstPage = proj.pages[0];
                    const hasQuestionnaire = Boolean(proj.cvQuestionnaireData);
                    return (
                      <div
                        key={proj.id}
                        className="layco-card-grad border rounded-2xl overflow-hidden flex flex-col"
                      >
                        <div
                          onClick={() => onOpenProject(proj.id)}
                          className="h-44 bg-black/[0.03] dark:bg-black/30 border-b border-[var(--layco-border)] flex items-center justify-center p-4 cursor-pointer"
                        >
                          {firstPage?.thumbnailDataUrl ? (
                            <img
                              src={firstPage.thumbnailDataUrl}
                              alt={proj.name}
                              className="max-h-full max-w-full object-contain bg-white shadow-md border border-slate-200/80 rounded-xs"
                            />
                          ) : (
                            <div className="w-24 h-32 bg-white border border-slate-200 shadow-sm rounded-xs flex items-center justify-center text-[11px] font-semibold text-slate-500">
                              CV
                            </div>
                          )}
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <CvPhotoAvatar project={proj} size="sm" />
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {proj.name}
                              </h3>
                              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                                {hasQuestionnaire ? 'Cuestionario · ' : ''}
                                {formatDate(proj.updatedAt)}
                              </p>
                            </div>
                          </div>
                          <div className="pt-2.5 border-t border-[var(--layco-border)] space-y-1.5">
                            {hasQuestionnaire && onUpdateCvProject && (
                              <button
                                type="button"
                                onClick={() => setEditingCvProject(proj)}
                                className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
                              >
                                <FileEdit className="w-3.5 h-3.5 layco-accent-text" />
                                Editar cuestionario
                              </button>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenProject(proj.id)}
                                className="flex-1 h-8 px-3 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                              >
                                Editar
                              </button>
                              {onPrintProject && (
                                <button
                                  type="button"
                                  onClick={() => onPrintProject(proj.id)}
                                  className="inline-flex items-center gap-1 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
                                  title="Imprimir este CV"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  Imprimir
                                </button>
                              )}
                              {onSaveCvToRepo && (
                                <button
                                  type="button"
                                  onClick={() => void onSaveCvToRepo(proj)}
                                  className="h-8 w-8 rounded-lg layco-neutral-btn flex items-center justify-center cursor-pointer"
                                  title="Guardar copia en carpeta del repositorio"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Projects Section (shown in Inicio below quick actions and full in Proyectos tab) */}
          {(section === 'inicio' || section === 'proyectos') && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div>
                  <h2 className="text-base font-bold text-[#1E1B4B] dark:text-white">
                    {section === 'inicio'
                      ? 'Proyectos recientes'
                      : `Todos los proyectos (${projects.length})`}
                  </h2>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar proyecto o cliente..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-9 pl-8 pr-3 rounded-xl border border-[#EDE9FE] dark:border-[#252531] bg-white dark:bg-[#0E0E13] text-xs text-slate-900 dark:text-white w-56 focus:outline-none focus:border-[var(--layco-accent)]"
                    />
                  </div>

                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".layco,.json,.laicoprint,.laycoprint"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportBackupFile(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#EDE9FE] dark:border-[#252531] bg-white dark:bg-[#0E0E13] text-slate-700 dark:text-zinc-200 text-xs font-medium hover:bg-[#F5F3FF] dark:hover:bg-[#191922] whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Importar respaldo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenNewProjectHub) onOpenNewProjectHub('select');
                      else setTemplateModalSection('templates');
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nuevo proyecto</span>
                  </button>
                </div>
              </div>

              {/* Project Type Filter Bar */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.05]">
                  {[
                    { id: 'all' as const, label: 'Todos', count: projectCounts.all },
                    { id: 'document' as const, label: 'Documentos', count: projectCounts.documents },
                    { id: 'presentation' as const, label: 'Presentaciones', count: projectCounts.presentations },
                    { id: 'screenplay' as const, label: 'Guiones', count: projectCounts.screenplays },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setProjectTypeFilter(f.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                        projectTypeFilter === f.id
                          ? 'bg-white dark:bg-[#222230] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {f.label} ({f.count})
                    </button>
                  ))}
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="bg-white dark:bg-[#0E0E13] border border-[#EDE9FE] dark:border-[#252531] rounded-2xl p-12 text-center">
                  <FolderOpen className="w-9 h-9 text-violet-300 dark:text-zinc-600 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                    {projects.length === 0
                      ? 'Aún no hay proyectos guardados'
                      : 'No se encontraron proyectos con esa búsqueda'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-md mx-auto">
                    Crea un proyecto desde cero o elige una plantilla lista para comenzar a diseñar e imprimir.
                  </p>
                  {projects.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenNewProjectHub) onOpenNewProjectHub('select');
                        else setTemplateModalSection('templates');
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Crear primer proyecto</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(section === 'inicio' && !searchQuery
                    ? filteredProjects.slice(0, 6)
                    : filteredProjects
                  ).map((proj) => {
                    const isPres = proj.projectType === 'presentation';
                    const isSp = proj.projectType === 'screenplay' || Boolean(proj.screenplay);
                    const firstPage = proj.pages[0];
                    const totalElements = proj.pages.reduce(
                      (acc, p) => acc + p.elements.length,
                      0
                    );
                    const spScenes = (proj.screenplay?.blocks ?? []).filter(
                      (b) => b.type === 'scene'
                    ).length;
                    const spBlocksCount = proj.screenplay?.blocks?.length ?? 0;
                    return (
                      <div
                        key={proj.id}
                        className="bg-white dark:bg-[#0E0E13] border border-[#EDE9FE] dark:border-[#252531] rounded-2xl overflow-hidden flex flex-col hover:border-[var(--layco-accent)] transition-colors shadow-2xs"
                      >
                        <div
                          onClick={() => onOpenProject(proj.id)}
                          className={`h-36 border-b border-[#EDE9FE] dark:border-[#252531] flex items-center justify-center p-4 cursor-pointer ${
                            isPres
                              ? 'bg-[#0F172A]/95 dark:bg-[#0B1020]'
                              : isSp
                                ? 'bg-[#1A1612]'
                                : 'bg-[#F5F3FF]/60 dark:bg-[#14141B]'
                          }`}
                        >
                          {isSp ? (
                            <div className="w-40 h-28 bg-white text-slate-900 rounded-xs shadow-md border border-slate-200 p-2.5 font-mono text-[6.5px] leading-tight overflow-hidden space-y-1">
                              {(proj.screenplay?.blocks ?? []).slice(0, 4).map((b) => (
                                <div
                                  key={b.id}
                                  className={
                                    b.type === 'scene'
                                      ? 'font-bold truncate'
                                      : b.type === 'character'
                                        ? 'pl-6 font-bold truncate'
                                        : b.type === 'dialogue'
                                          ? 'pl-3 pr-2 line-clamp-2'
                                          : 'line-clamp-2 text-slate-600'
                                  }
                                >
                                  {b.text}
                                </div>
                              ))}
                            </div>
                          ) : firstPage?.thumbnailDataUrl ? (
                            <img
                              src={firstPage.thumbnailDataUrl}
                              alt={proj.name}
                              className="max-h-full max-w-full object-contain bg-white shadow-xs border border-slate-200 rounded-xs"
                            />
                          ) : isPres ? (
                            <div
                              className="w-44 aspect-video rounded-sm shadow-md border border-white/15 p-3 flex flex-col justify-between"
                              style={{
                                backgroundColor: firstPage?.backgroundFill?.color || '#0F172A',
                              }}
                            >
                              <div className="h-1 w-6 bg-blue-500" />
                              <div className="space-y-1">
                                <div className="h-2 w-4/5 rounded-xs bg-white/80" />
                                <div className="h-1.5 w-3/5 rounded-xs bg-slate-400/60" />
                              </div>
                            </div>
                          ) : (
                            <div className="w-20 h-26 bg-white border border-violet-200 shadow-xs rounded-xs flex items-center justify-center text-[11px] text-violet-400 font-medium">
                              {firstPage?.paperPreset ?? 'A4'}
                            </div>
                          )}
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-1">
                              {isPres ? (
                                <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                  <Presentation className="w-3.5 h-3.5" />
                                  Presentación
                                </span>
                              ) : isSp ? (
                                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                                  <Clapperboard className="w-3.5 h-3.5" />
                                  Guion
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-300">
                                  <FileText className="w-3.5 h-3.5" />
                                  Documento
                                </span>
                              )}
                            </div>
                            <h3
                              onClick={() => onOpenProject(proj.id)}
                              className="text-sm font-bold text-[#1E1B4B] dark:text-white truncate cursor-pointer hover:text-[var(--layco-accent)]"
                            >
                              {proj.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-mono tabular-nums">
                              {isSp
                                ? `${spScenes} ${spScenes === 1 ? 'escena' : 'escenas'} · ${spBlocksCount} bloques · ${proj.screenplay?.format.paperSize ?? 'Letter'}`
                                : `${proj.pages.length} ${
                                    isPres
                                      ? proj.pages.length === 1
                                        ? 'diapositiva'
                                        : 'diapositivas'
                                      : proj.pages.length === 1
                                        ? 'página'
                                        : 'páginas'
                                  } · ${totalElements} ${
                                    totalElements === 1 ? 'elemento' : 'elementos'
                                  }${
                                    !isPres && firstPage
                                      ? ` · ${firstPage.paperPreset} (${fromMm(firstPage.widthMm, proj.unit)}×${fromMm(firstPage.heightMm, proj.unit)} ${proj.unit})`
                                      : isPres
                                        ? ' · 16:9'
                                        : ''
                                  }`}
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                              {proj.clientName ? `${proj.clientName} · ` : ''}
                              Actualizado {formatDate(proj.updatedAt)}
                            </p>
                          </div>

                          <div className="pt-2.5 border-t border-slate-100 dark:border-[#252531] flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj.id)}
                              className={`h-7 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                                isPres
                                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                  : isSp
                                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                    : 'layco-accent-btn'
                              }`}
                            >
                              {isPres
                                ? 'Abrir presentación'
                                : isSp
                                  ? 'Abrir guion'
                                  : 'Abrir documento'}
                            </button>

                            <div className="flex items-center gap-1">
                              {onConvertProjectToTemplate && (
                                <button
                                  type="button"
                                  onClick={() => onConvertProjectToTemplate(proj)}
                                  title="Convertir en plantilla reutilizable"
                                  aria-label="Convertir en plantilla"
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F5F3FF] hover:text-[var(--layco-accent)] dark:hover:bg-[#191922] cursor-pointer"
                                >
                                  <BookmarkPlus className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDuplicateProject(proj.id)}
                                title="Duplicar proyecto"
                                aria-label="Duplicar proyecto"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F5F3FF] hover:text-[var(--layco-accent)] dark:hover:bg-[#191922] cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onExportBackup(proj.id)}
                                title="Exportar respaldo del proyecto"
                                aria-label="Exportar respaldo"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F5F3FF] hover:text-[var(--layco-accent)] dark:hover:bg-[#191922] cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteId === proj.id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteProject(proj.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-medium cursor-pointer"
                                >
                                  Confirmar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(proj.id)}
                                  title="Eliminar proyecto"
                                  aria-label="Eliminar proyecto"
                                  className="p-1.5 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Template Gallery / New Project Modal */}
      {templateModalSection && (
        <NewProjectTemplateModal
          initialSection={templateModalSection}
          projects={projects}
          savedTemplates={savedTemplates}
          onDeleteSavedTemplate={onDeleteSavedTemplate}
          onCreate={onCreateProject}
          onOpenProject={onOpenProject}
          onImportDocumentFiles={onImportDocumentFiles}
          onImportBackupFile={onImportBackupFile}
          onClose={() => setTemplateModalSection(null)}
        />
      )}
      {/* Direct CV Questionnaire (CV Clásico Banda Azul por defecto) */}
      {quickCvModalName !== null && (
        <CvQuestionnaireModal
          template={defaultCvTemplate}
          preset="Carta"
          orientation="vertical"
          marginMm={10}
          initialAccent="#0D67AC"
          initialFullName={quickCvModalName}
          onCancel={() => setQuickCvModalName(null)}
          onConfirm={(name, pages, personFullName, action, savedQuestionnaire) => {
            setQuickCvModalName(null);
            onCreateProject({
              name,
              clientName: personFullName ? `CV: ${personFullName}` : 'CV',
              preset: 'Carta',
              orientation: 'vertical',
              marginMm: 10,
              customPages: pages,
              postAction: action,
              cvQuestionnaireData: savedQuestionnaire,
            });
          }}
        />
      )}

      {/* Reopen in-app CV in Questionnaire Wizard for quick editing */}
      {editingCvProject && editingCvProject.cvQuestionnaireData && onUpdateCvProject && (
        <CvQuestionnaireModal
          template={
            STARTER_PROJECT_TEMPLATES.find(
              (t) => t.id === editingCvProject.cvQuestionnaireData?.templateId
            ) ?? defaultCvTemplate
          }
          preset="Carta"
          orientation={editingCvProject.pages[0]?.orientation ?? 'vertical'}
          marginMm={editingCvProject.pages[0]?.marginsMm?.top ?? 10}
          initialAccent={editingCvProject.cvQuestionnaireData.accentColor}
          initialSavedData={editingCvProject.cvQuestionnaireData.data}
          onCancel={() => setEditingCvProject(null)}
          onConfirm={(name, pages, personFullName, action, savedQuestionnaire) => {
            const targetId = editingCvProject.id;
            setEditingCvProject(null);
            void onUpdateCvProject(targetId, {
              name,
              clientName: personFullName ? `CV: ${personFullName}` : 'CV',
              pages,
              postAction: action,
              cvQuestionnaireData: savedQuestionnaire,
            });
          }}
        />
      )}

      {/* Direct Global Assets Library Modal (usable without opening a project) */}
      {globalAssetsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setGlobalAssetsModalOpen(false);
          }}
        >
          <div className="layco-panel border border-[var(--layco-border)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden">
            <div className="layco-header-grad px-5 py-3.5 border-b border-[var(--layco-border)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Assets globales de Print App
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Imágenes reutilizables en cualquier proyecto sin volver a subirlas.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onUploadGlobalAssets && (
                  <button
                    type="button"
                    onClick={onUploadGlobalAssets}
                    className="h-8 px-3 rounded-lg layco-accent-btn text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Agregar global
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setGlobalAssetsModalOpen(false)}
                  className="p-1.5 rounded-lg layco-neutral-btn cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {globalAssets.length === 0 ? (
                <div className="border border-dashed border-[var(--layco-border)] rounded-2xl p-10 text-center space-y-2">
                  <Globe className="w-8 h-8 text-emerald-500/70 mx-auto" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-white">
                    Aún no tienes assets globales
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                    Sube logotipos, firmas o recursos aquí, o haz clic derecho sobre cualquier asset dentro de un documento y elige «Hacer asset global».
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {globalAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="group relative rounded-xl border border-[var(--layco-border)] bg-black/[0.02] dark:bg-black/20 p-2 space-y-1.5"
                    >
                      <div className="aspect-square rounded-lg overflow-hidden bg-slate-100 dark:bg-[#121218] flex items-center justify-center">
                        {globalAssetUrls[asset.id] ? (
                          <img
                            src={globalAssetUrls[asset.id]}
                            alt={asset.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-400">IMG</span>
                        )}
                      </div>
                      <p className="text-[10px] font-medium text-slate-700 dark:text-zinc-300 truncate">
                        {asset.name}
                      </p>
                      {onDeleteGlobalAsset && (
                        <button
                          type="button"
                          onClick={() => onDeleteGlobalAsset(asset.id)}
                          title="Eliminar asset global"
                          className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 p-1 rounded-md bg-white/90 dark:bg-slate-900/90 text-slate-500 hover:text-rose-500 shadow cursor-pointer transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
