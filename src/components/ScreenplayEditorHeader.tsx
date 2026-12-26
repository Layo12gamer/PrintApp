import React from 'react';
import {
  BarChart3,
  BookmarkPlus,
  Check,
  Clapperboard,
  Download,
  GitCompare,
  HelpCircle,
  Redo2,
  Undo2,
} from 'lucide-react';
import type { PrintProject } from '../types/print';
import { PrintAppBrandLogo } from './icons/PrintAppIcons';

interface ScreenplayEditorHeaderProps {
  project: PrintProject;
  projects: PrintProject[];
  saveState: 'idle' | 'saved' | 'saving' | 'error';
  canUndo: boolean;
  canRedo: boolean;
  totalPages: number;
  totalScenes: number;
  onGoHome: () => void;
  onSwitchProject: (id: string) => void;
  onRenameProject: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveSnapshot: () => void;
  onOpenCompare: () => void;
  onOpenReports: () => void;
  onOpenExport: () => void;
  onOpenHelp: () => void;
}

export const ScreenplayEditorHeader: React.FC<ScreenplayEditorHeaderProps> = ({
  project,
  projects,
  saveState,
  canUndo,
  canRedo,
  totalPages,
  totalScenes,
  onGoHome,
  onSwitchProject,
  onRenameProject,
  onUndo,
  onRedo,
  onSaveSnapshot,
  onOpenCompare,
  onOpenReports,
  onOpenExport,
  onOpenHelp,
}) => {
  return (
    <header
      data-no-context-menu="true"
      className="h-12 layco-header-grad border-b px-3.5 flex items-center justify-between gap-3 shrink-0 select-none"
    >
      {/* Zone 1: Brand + Switcher + Editable Script Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 pr-2.5 border-r border-[var(--layco-border)] shrink-0 cursor-pointer"
          title="Volver a Inicio / Proyectos"
        >
          <PrintAppBrandLogo size={26} />
          <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap hidden sm:inline">
            Print App
          </span>
        </button>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0">
          <Clapperboard className="w-3.5 h-3.5" />
          <span>Guion</span>
        </span>

        {projects.length > 1 && (
          <select
            aria-label="Cambiar de proyecto"
            value={project.id}
            onChange={(e) => onSwitchProject(e.target.value)}
            className="hidden md:block h-7 max-w-[130px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.projectType === 'screenplay'
                  ? '[Guion] '
                  : p.projectType === 'presentation'
                    ? '[Pres] '
                    : '[Doc] '}
                {p.name}
              </option>
            ))}
          </select>
        )}

        <input
          type="text"
          value={project.name}
          onChange={(e) => onRenameProject(e.target.value)}
          aria-label="Título del guion"
          className="text-xs font-semibold text-slate-900 dark:text-white bg-transparent border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-amber-500 focus:bg-white dark:focus:bg-slate-800 rounded-lg px-2 py-1 min-w-[120px] max-w-[210px] focus:outline-none truncate"
        />

        <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          <span>{totalScenes} esc.</span>
          <span aria-hidden="true">·</span>
          <span>{totalPages} pág.</span>
        </span>
      </div>

      {/* Zone 2: Save state + Undo/Redo + Screenplay quick actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="hidden xl:inline-flex items-center gap-1.5 px-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{saveState === 'saving' ? 'Guardando...' : 'Guardado'}</span>
        </span>

        <div className="hidden sm:flex items-center gap-0.5 mr-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Deshacer (Ctrl+Z)"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Rehacer (Ctrl+Y)"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onSaveSnapshot}
          title="Guardar versión para comparar cambios después"
          className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
        >
          <BookmarkPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Guardar versión</span>
        </button>

        <button
          type="button"
          onClick={onOpenCompare}
          title="Comparar versiones del guion"
          className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
        >
          <GitCompare className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
          <span>Comparar</span>
        </button>

        <button
          type="button"
          onClick={onOpenReports}
          title="Ver estadísticas e informes del guion"
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span className="hidden sm:inline">Informe</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs whitespace-nowrap cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar</span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Atajos y guía de escritura de guion"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
