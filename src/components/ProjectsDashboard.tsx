import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  Copy,
  Download,
  FileClock,
  FileInput,
  FilePlus2,
  FileText,
  FolderKanban,
  FolderOpen,
  HelpCircle,
  Home,
  LayoutGrid,
  Moon,
  Play,
  Plus,
  Printer,
  Search,
  Settings,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { fromMm } from '../lib/paperFormats';
import {
  STARTER_PROJECT_TEMPLATES,
  type StarterProjectTemplate,
  type TemplateCustomizationOptions,
} from '../lib/projectTemplates';
import type {
  PaperOrientation,
  PaperPresetId,
  PrintJob,
  PrintProject,
  SavedTemplate,
} from '../types/print';
import {
  HeroPrinterIllustration,
  LaycoCrownBadge,
  PrintAppBrandLogo,
} from './icons/PrintAppIcons';
import { NewProjectTemplateModal } from './NewProjectTemplateModal';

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
}

type HomeSubSection = 'inicio' | 'proyectos' | 'plantillas';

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
  onOpenHelp,
  onOpenChangelog,
}) => {
  const [section, setSection] = useState<HomeSubSection>('inicio');
  const [searchQuery, setSearchQuery] = useState('');
  const [templateModalSection, setTemplateModalSection] = useState<
    'templates' | 'blank' | 'import' | 'custom' | 'recent' | 'projects' | null
  >(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const pdfImportInputRef = useRef<HTMLInputElement | null>(null);
  const docxImportInputRef = useRef<HTMLInputElement | null>(null);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.clientName ?? '').toLowerCase().includes(q)
    );
  }, [projects, searchQuery]);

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
    <div className="flex-1 flex min-h-0 bg-gradient-to-br from-[#FAF9FF] via-[#F5F3FC] to-[#FFFDF8] dark:from-[#050507] dark:via-[#050507] dark:to-[#08080C]">
      {/* Left Vertical Navigation Rail */}
      <aside className="w-56 bg-gradient-to-b from-white via-[#FCFBFD] to-[#F7F4FF] dark:from-[#0B0B0F] dark:via-[#0B0B0F] dark:to-[#07070A] border-r border-[#EDE9FE]/70 dark:border-[#252531] flex flex-col justify-between p-3 shrink-0 hidden md:flex select-none">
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
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id as HomeSubSection)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'layco-pill-active font-semibold'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenQueue}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-[#F5F3FF] dark:hover:bg-[#191922] transition-colors cursor-pointer"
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
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-[#F5F3FF] dark:hover:bg-[#191922] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Configuración</span>
            </button>

            <button
              type="button"
              onClick={onOpenHelp}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-[#F5F3FF] dark:hover:bg-[#191922] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>Ayuda</span>
            </button>

            <button
              type="button"
              onClick={onOpenChangelog}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-[#F5F3FF] dark:hover:bg-[#191922] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <FileClock className="w-4 h-4 shrink-0 layco-accent-text" />
                <span>Changelog</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-full layco-pill-active font-mono text-[10px]">
                v7.5.1
              </span>
            </button>
          </nav>
        </div>

        {/* Bottom Theme Switch */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#EDE9FE] dark:border-[#252531] bg-[#FAF9FE] dark:bg-[#121218] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:border-[var(--layco-accent)] transition-colors cursor-pointer"
        >
          {themeMode === 'dark' ? (
            <>
              <Moon className="w-4 h-4 layco-accent-text" />
              <span>Modo obsidiana</span>
            </>
          ) : (
            <>
              <Sun className="w-4 h-4 layco-accent-text" />
              <span>Modo claro</span>
            </>
          )}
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
                    <h1 className="text-2xl font-bold text-[#1E1B4B] dark:text-white tracking-tight">
                      Print App
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Tu editor documental y centro de impresión
                    </p>
                  </div>
                </div>
                <LaycoCrownBadge />
              </div>

              {/* Hero Card */}
              <div className="relative overflow-hidden rounded-2xl border border-[#EDE9FE]/80 dark:border-[#252531] bg-gradient-to-br from-[#F3EFFF] via-white to-[#FFF7E6]/90 dark:from-[#121218] dark:via-[#0B0B0F] dark:to-[#07070A] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
                <div className="space-y-4 max-w-lg">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white leading-tight">
                    Crea, edita e imprime tus ideas fácilmente
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-zinc-300">
                    Diseña documentos, organiza tus imágenes con precisión milimétrica y prepárate para imprimir en segundos.
                  </p>
                  <div className="flex items-center gap-2.5 flex-wrap pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onCreateProject({
                          name: `Documento ${projects.length + 1}`,
                          preset: 'A4',
                          orientation: 'vertical',
                          templateId: 'blank',
                        })
                      }
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                    >
                      <FilePlus2 className="w-4 h-4" />
                      <span>Documento en blanco</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemplateModalSection('templates')}
                      className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#DDD6FE] dark:border-[#252531] bg-white dark:bg-[#121218] text-xs font-semibold layco-accent-text hover:bg-[#F5F3FF] dark:hover:bg-[#191922] cursor-pointer"
                    >
                      <LayoutGrid className="w-4 h-4" />
                      <span>Plantillas</span>
                    </button>
                    {projects[0] && (
                      <button
                        type="button"
                        onClick={() => onOpenProject(projects[0].id)}
                        className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#DDD6FE] dark:border-[#252531] bg-white dark:bg-[#121218] text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-[#F5F3FF] dark:hover:bg-[#191922] cursor-pointer"
                      >
                        <FolderOpen className="w-4 h-4" />
                        <span>Continuar último</span>
                      </button>
                    )}
                  </div>
                </div>

                <HeroPrinterIllustration className="w-56 sm:w-64 h-auto shrink-0" />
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
                      <h3 className="text-sm font-bold text-[#1E1B4B] dark:text-white">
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
                          title: 'Hoja en blanco',
                          sub: 'Elige papel y márgenes',
                          icon: FilePlus2,
                          onClick: () => setTemplateModalSection('blank'),
                        },
                        {
                          title: 'Plantillas listas',
                          sub: 'CVs, cartas y más',
                          icon: LayoutGrid,
                          onClick: () => setTemplateModalSection('templates'),
                        },
                        {
                          title: 'Abrir proyecto',
                          sub: `${projects.length} guardados aquí`,
                          icon: FolderOpen,
                          onClick: () => setTemplateModalSection('projects'),
                        },
                      ].map((card) => {
                        const Icon = card.icon;
                        return (
                          <button
                            key={card.title}
                            type="button"
                            onClick={card.onClick}
                            className="p-4 rounded-2xl border border-[#EDE9FE]/80 dark:border-[#252531] bg-gradient-to-b from-white to-[#FAF8FF] dark:from-[#0E0E13] dark:to-[#0B0B0F] hover:border-[var(--layco-accent)] hover:shadow-md transition-all flex flex-col items-start text-left gap-3 cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center shadow-2xs">
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-[#1E1B4B] dark:text-white">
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
                      <h3 className="text-sm font-bold text-[#1E1B4B] dark:text-white">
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
                            className="p-4 rounded-2xl border border-dashed border-[#DDD6FE] dark:border-[#2C2C3B] bg-white/80 dark:bg-[#0D0D12] hover:border-[var(--layco-accent)] hover:bg-[#FAF9FE] dark:hover:bg-[#14141D] transition-all flex flex-col items-center text-center gap-2.5 cursor-pointer"
                          >
                            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#181822] text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                              <Icon className="w-4.5 h-4.5" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-[#1E1B4B] dark:text-white">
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
                <div className="pt-2 space-y-3 border-t border-[#EDE9FE]/60 dark:border-[#252531]/80">
                  <div className="flex items-center justify-between pt-1">
                    <h3 className="text-sm font-bold text-[#1E1B4B] dark:text-white">
                      Plantillas profesionales listas para editar
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('plantillas')}
                      className="inline-flex items-center gap-1 text-xs font-semibold layco-accent-text hover:underline cursor-pointer"
                    >
                      <span>Ver catálogo completo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {STARTER_PROJECT_TEMPLATES.filter((t) =>
                      [
                        'cv-profesional',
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
                        className="p-3 rounded-xl border border-[#EDE9FE] dark:border-[#252531] bg-white dark:bg-[#0E0E13] hover:border-[var(--layco-accent)] text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5"
                      >
                        <span className="text-[10px] font-semibold layco-accent-text">
                          {tpl.badge}
                        </span>
                        <p className="text-xs font-bold text-[#1E1B4B] dark:text-white leading-snug">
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
                    accept=".json,.laicoprint,.laycoprint"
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
                    onClick={() => setTemplateModalSection('templates')}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nuevo proyecto</span>
                  </button>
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
                      onClick={() => setTemplateModalSection('templates')}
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
                    const firstPage = proj.pages[0];
                    const totalElements = proj.pages.reduce(
                      (acc, p) => acc + p.elements.length,
                      0
                    );
                    return (
                      <div
                        key={proj.id}
                        className="bg-white dark:bg-[#0E0E13] border border-[#EDE9FE] dark:border-[#252531] rounded-2xl overflow-hidden flex flex-col hover:border-[var(--layco-accent)] transition-colors shadow-2xs"
                      >
                        <div
                          onClick={() => onOpenProject(proj.id)}
                          className="h-36 bg-[#F5F3FF]/60 dark:bg-[#14141B] border-b border-[#EDE9FE] dark:border-[#252531] flex items-center justify-center p-4 cursor-pointer"
                        >
                          {firstPage?.thumbnailDataUrl ? (
                            <img
                              src={firstPage.thumbnailDataUrl}
                              alt={proj.name}
                              className="max-h-full max-w-full object-contain bg-white shadow-xs border border-slate-200 rounded-xs"
                            />
                          ) : (
                            <div className="w-20 h-26 bg-white border border-violet-200 shadow-xs rounded-xs flex items-center justify-center text-[11px] text-violet-400 font-medium">
                              {firstPage?.paperPreset ?? 'A4'}
                            </div>
                          )}
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <h3
                              onClick={() => onOpenProject(proj.id)}
                              className="text-sm font-bold text-[#1E1B4B] dark:text-white truncate cursor-pointer hover:text-[var(--layco-accent)]"
                            >
                              {proj.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-mono tabular-nums">
                              {proj.pages.length}{' '}
                              {proj.pages.length === 1 ? 'página' : 'páginas'} ·{' '}
                              {totalElements}{' '}
                              {totalElements === 1 ? 'elemento' : 'elementos'}
                              {firstPage
                                ? ` · ${firstPage.paperPreset} (${fromMm(firstPage.widthMm, proj.unit)}×${fromMm(firstPage.heightMm, proj.unit)} ${proj.unit})`
                                : ''}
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
                              className="h-7 px-3 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                            >
                              Abrir editor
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
    </div>
  );
};
