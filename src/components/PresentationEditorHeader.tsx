import React from 'react';
import {
  BookmarkPlus,
  Check,
  Download,
  HelpCircle,
  Home,
  Play,
  Presentation,
  Redo2,
  Undo2,
} from 'lucide-react';
import type { PrintProject } from '../types/print';
import { PrintAppBrandLogo } from './icons/PrintAppIcons';

interface PresentationEditorHeaderProps {
  project: PrintProject;
  projects: PrintProject[];
  saveState: 'idle' | 'saved' | 'saving' | 'error';
  canUndo: boolean;
  canRedo: boolean;
  onGoHome: () => void;
  onSwitchProject: (projectId: string) => void;
  onRenameProject: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveAsTemplate: () => void;
  onOpenExport: () => void;
  onStartPresentation: () => void;
  onOpenHelp: () => void;
}

export const PresentationEditorHeader: React.FC<PresentationEditorHeaderProps> = ({
  project,
  projects,
  saveState,
  canUndo,
  canRedo,
  onGoHome,
  onSwitchProject,
  onRenameProject,
  onUndo,
  onRedo,
  onSaveAsTemplate,
  onOpenExport,
  onStartPresentation,
  onOpenHelp,
}) => {
  return (
    <header
      data-no-context-menu="true"
      className="h-12 border-b border-slate-200 dark:border-[#222133] bg-white dark:bg-[#0B0B11] px-3.5 flex items-center justify-between gap-4 shrink-0 select-none"
    >
      {/* Zone 1: Brand / Home + Presentation identity */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 pr-2.5 border-r border-slate-200 dark:border-[#242336] shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
          title="Volver a Inicio sin perder los cambios"
        >
          <PrintAppBrandLogo size={26} />
          <Home className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
          <span className="text-xs font-semibold text-slate-800 dark:text-zinc-100 whitespace-nowrap">
            Inicio
          </span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <Presentation className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="hidden sm:inline text-[11px] font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
            Presentación
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-zinc-700">
            ·
          </span>
          {projects.length > 1 && (
            <select
              aria-label="Cambiar de proyecto"
              value={project.id}
              onChange={(e) => onSwitchProject(e.target.value)}
              className="hidden lg:block h-7 max-w-[155px] rounded-lg border border-slate-200 dark:border-[#2A283A] bg-slate-50 dark:bg-[#14141D] px-2 text-[11px] font-medium text-slate-700 dark:text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectType === 'presentation' ? '[Pres] ' : '[Doc] '}
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            value={project.name}
            onChange={(e) => onRenameProject(e.target.value)}
            aria-label="Nombre de la presentación"
            className="text-xs font-semibold text-slate-900 dark:text-white bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-[#2B293C] focus:border-blue-500 focus:bg-white dark:focus:bg-[#14141D] rounded-lg px-2 py-1 min-w-[110px] max-w-[230px] focus:outline-none truncate"
          />
        </div>
      </div>

      {/* Zone 2: Save state + Undo/Redo + Presentation Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="hidden xl:inline-flex items-center gap-1.5 px-2 text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{saveState === 'saving' ? 'Guardando...' : 'Guardado automático'}</span>
        </span>

        <div className="hidden sm:flex items-center gap-0.5 mr-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Deshacer (Ctrl+Z)"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1A1A26] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Rehacer (Ctrl+Y)"
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1A1A26] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onSaveAsTemplate}
          title="Guardar presentación como plantilla reutilizable"
          className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2A283A] bg-white dark:bg-[#14141D] text-slate-700 dark:text-zinc-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#1D1D2A] whitespace-nowrap cursor-pointer"
        >
          <BookmarkPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>A plantilla</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2A283A] bg-white dark:bg-[#14141D] text-slate-700 dark:text-zinc-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#1D1D2A] whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar</span>
        </button>

        <button
          type="button"
          onClick={onStartPresentation}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
        >
          <Play className="w-3.5 h-3.5 fill-white" />
          <span>Presentar</span>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Ayuda y atajos de teclado"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#1A1A26] cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
