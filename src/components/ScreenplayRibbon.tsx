import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  Bookmark,
  Camera,
  CheckCircle2,
  Clapperboard,
  CopyPlus,
  Download,
  Eye,
  FileCode2,
  FilePlus2,
  FileText,
  Film,
  GitCompare,
  Hash,
  Layers,
  ListOrdered,
  Maximize2,
  MessageSquareQuote,
  PanelLeft,
  PanelRight,
  Parentheses,
  Plus,
  ScrollText,
  Settings,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Upload,
  UserCheck,
  Users,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ScreenplayDocument,
  ScreenplayElementType,
  ScreenplayProfileId,
  ScreenplayViewMode,
} from '../types/print';
import { SCREENPLAY_ELEMENT_ORDER, SCREENPLAY_PROFILE_PRESETS } from '../lib/screenplayEngine';

export type ScreenplayRibbonTab =
  | 'archivo'
  | 'guion'
  | 'insertar'
  | 'formato'
  | 'escenas'
  | 'personajes'
  | 'herramientas'
  | 'revisar'
  | 'vista'
  | 'configuracion';

interface ScreenplayRibbonProps {
  activeTab: ScreenplayRibbonTab;
  onSelectTab: (tab: ScreenplayRibbonTab) => void;
  doc: ScreenplayDocument;
  activeBlockType: ScreenplayElementType;
  issuesCount: number;
  zoom: number;
  leftSidebarOpen: boolean;
  rightInspectorOpen: boolean;
  onChangeBlockType: (type: ScreenplayElementType) => void;
  onInsertBlockAfter: (type: ScreenplayElementType) => void;
  onRenumberScenes: () => void;
  onMoveActiveScene: (dir: -1 | 1) => void;
  onDuplicateActiveScene: () => void;
  onToggleBookmarkActive: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onChangeViewMode: (mode: ScreenplayViewMode) => void;
  onChangeZoom: (z: number) => void;
  onToggleLeftSidebar: () => void;
  onToggleRightInspector: () => void;
  onSelectProfile: (profileId: ScreenplayProfileId) => void;
  onToggleFormatFlag: (
    key:
      | 'showSceneNumbers'
      | 'showPageNumbers'
      | 'smartAutoDetect'
      | 'autocompleteEnabled'
      | 'autoUppercase'
      | 'enableDialogueContinuation'
      | 'includeNotesInExport'
  ) => void;
  onSyncCharacters: () => void;
  onOpenModal: (
    modal: 'reports' | 'checker' | 'compare' | 'export' | 'import' | 'settings' | 'cover'
  ) => void;
  onOpenHelper: () => void;
  onSaveSnapshot: () => void;
  onExportBackup: () => void;
  onNewScript: () => void;
}

const TAB_ITEMS: Array<{ id: ScreenplayRibbonTab; label: string }> = [
  { id: 'archivo', label: 'Archivo' },
  { id: 'guion', label: 'Guion' },
  { id: 'insertar', label: 'Insertar' },
  { id: 'formato', label: 'Formato' },
  { id: 'escenas', label: 'Escenas' },
  { id: 'personajes', label: 'Personajes' },
  { id: 'herramientas', label: 'Herramientas' },
  { id: 'revisar', label: 'Revisar' },
  { id: 'vista', label: 'Vista' },
  { id: 'configuracion', label: 'Configuración' },
];

const ELEMENT_ICON: Record<ScreenplayElementType, React.ComponentType<{ className?: string }>> = {
  scene: Clapperboard,
  action: ScrollText,
  character: Users,
  dialogue: MessageSquareQuote,
  parenthetical: Parentheses,
  transition: Film,
  shot: Camera,
  act: Layers,
  note: StickyNote,
};

export const ScreenplayRibbon: React.FC<ScreenplayRibbonProps> = ({
  activeTab,
  onSelectTab,
  doc,
  activeBlockType,
  issuesCount,
  zoom,
  leftSidebarOpen,
  rightInspectorOpen,
  onChangeBlockType,
  onInsertBlockAfter,
  onRenumberScenes,
  onMoveActiveScene,
  onDuplicateActiveScene,
  onToggleBookmarkActive,
  onPrevScene,
  onNextScene,
  onChangeViewMode,
  onChangeZoom,
  onToggleLeftSidebar,
  onToggleRightInspector,
  onSelectProfile,
  onToggleFormatFlag,
  onSyncCharacters,
  onOpenModal,
  onOpenHelper,
  onSaveSnapshot,
  onExportBackup,
  onNewScript,
}) => {
  const btnCls =
    'inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors';

  const activeBtnCls =
    'inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-[11px] font-semibold text-amber-800 dark:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors';

  return (
    <div
      data-no-context-menu="true"
      className="layco-panel border-b select-none shrink-0"
    >
      {/* Category Tabs */}
      <div className="flex items-center justify-between gap-3 px-3 pt-1.5 border-b border-slate-200/80 dark:border-slate-800 overflow-x-auto">
        <div className="flex items-center gap-1">
          {TAB_ITEMS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTab(t.id)}
                className={`px-2.5 py-1.5 text-[11.5px] font-medium rounded-t-md border-b-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'border-amber-600 text-amber-700 dark:text-amber-300 font-semibold bg-white/70 dark:bg-slate-900/60'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenHelper}
          className="inline-flex items-center gap-1.5 h-7 px-2.5 mb-1 rounded-md bg-slate-900 dark:bg-amber-600 text-white text-[11px] font-semibold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Asistente IA</span>
        </button>
      </div>

      {/* Contextual Command Row */}
      <div className="px-3 py-2 flex items-center gap-2 overflow-x-auto min-h-[44px]">
        {activeTab === 'archivo' && (
          <>
            <button type="button" onClick={onNewScript} className={btnCls}>
              <FilePlus2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Nuevo guion</span>
            </button>
            <button type="button" onClick={() => onOpenModal('import')} className={btnCls}>
              <Upload className="w-3.5 h-3.5" />
              <span>Importar (FDX / Fountain / TXT)</span>
            </button>
            <button type="button" onClick={() => onOpenModal('export')} className={btnCls}>
              <Download className="w-3.5 h-3.5 text-amber-600" />
              <span>Exportar (PDF / FDX / Fountain / TXT / RTF)</span>
            </button>
            <button type="button" onClick={() => onOpenModal('cover')} className={btnCls}>
              <BookOpen className="w-3.5 h-3.5" />
              <span>Portada del guion</span>
            </button>
            <button type="button" onClick={onSaveSnapshot} className={btnCls}>
              <GitCompare className="w-3.5 h-3.5" />
              <span>Guardar versión</span>
            </button>
            <button type="button" onClick={onExportBackup} className={btnCls}>
              <FileCode2 className="w-3.5 h-3.5" />
              <span>Respaldo .layco</span>
            </button>
          </>
        )}

        {activeTab === 'guion' && (
          <>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap mr-1">
              Elemento activo:
            </span>
            {SCREENPLAY_ELEMENT_ORDER.map((type) => {
              const Icon = ELEMENT_ICON[type];
              const rule = doc.format.elements[type];
              const isAct = activeBlockType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onChangeBlockType(type)}
                  title={`${rule.label} (${rule.shortcut})`}
                  className={isAct ? activeBtnCls : btnCls}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{rule.shortLabel}</span>
                </button>
              );
            })}
            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
            <button type="button" onClick={onToggleBookmarkActive} className={btnCls}>
              <Bookmark className="w-3.5 h-3.5 text-amber-600" />
              <span>Marcador</span>
            </button>
          </>
        )}

        {activeTab === 'insertar' && (
          <>
            {SCREENPLAY_ELEMENT_ORDER.map((type) => {
              const Icon = ELEMENT_ICON[type];
              const rule = doc.format.elements[type];
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onInsertBlockAfter(type)}
                  className={btnCls}
                >
                  <Plus className="w-3 h-3 text-amber-600" />
                  <Icon className="w-3.5 h-3.5" />
                  <span>{rule.shortLabel}</span>
                </button>
              );
            })}
          </>
        )}

        {activeTab === 'formato' && (
          <>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
              <span>Perfil:</span>
              <select
                value={doc.format.profileId}
                onChange={(e) => onSelectProfile(e.target.value as ScreenplayProfileId)}
                className="h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-[11px] font-medium"
              >
                {SCREENPLAY_PROFILE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => onToggleFormatFlag('showSceneNumbers')}
              className={doc.format.showSceneNumbers ? activeBtnCls : btnCls}
            >
              <Hash className="w-3.5 h-3.5" />
              <span>Números de escena</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFormatFlag('showPageNumbers')}
              className={doc.format.showPageNumbers ? activeBtnCls : btnCls}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Numeración de páginas</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFormatFlag('enableDialogueContinuation')}
              className={doc.format.enableDialogueContinuation ? activeBtnCls : btnCls}
            >
              <span>(MÁS) / (CONT&apos;D)</span>
            </button>
            <button type="button" onClick={() => onOpenModal('cover')} className={btnCls}>
              <BookOpen className="w-3.5 h-3.5" />
              <span>Portada ({doc.coverPage.enabled ? 'Activa' : 'Inactiva'})</span>
            </button>
            <button type="button" onClick={() => onOpenModal('settings')} className={btnCls}>
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Márgenes y sangrías</span>
            </button>
          </>
        )}

        {activeTab === 'escenas' && (
          <>
            <button type="button" onClick={() => onInsertBlockAfter('scene')} className={btnCls}>
              <Plus className="w-3.5 h-3.5 text-amber-600" />
              <span>Nueva escena</span>
            </button>
            <button type="button" onClick={onPrevScene} className={btnCls}>
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Escena anterior</span>
            </button>
            <button type="button" onClick={onNextScene} className={btnCls}>
              <ArrowDown className="w-3.5 h-3.5" />
              <span>Siguiente escena</span>
            </button>
            <button type="button" onClick={() => onMoveActiveScene(-1)} className={btnCls}>
              <ArrowUp className="w-3.5 h-3.5 text-amber-600" />
              <span>Subir escena</span>
            </button>
            <button type="button" onClick={() => onMoveActiveScene(1)} className={btnCls}>
              <ArrowDown className="w-3.5 h-3.5 text-amber-600" />
              <span>Bajar escena</span>
            </button>
            <button type="button" onClick={onDuplicateActiveScene} className={btnCls}>
              <CopyPlus className="w-3.5 h-3.5" />
              <span>Duplicar escena</span>
            </button>
            <button type="button" onClick={onRenumberScenes} className={btnCls}>
              <Hash className="w-3.5 h-3.5" />
              <span>Renumerar todas</span>
            </button>
          </>
        )}

        {activeTab === 'personajes' && (
          <>
            <button type="button" onClick={() => onInsertBlockAfter('character')} className={btnCls}>
              <Plus className="w-3.5 h-3.5 text-amber-600" />
              <span>Insertar intervención</span>
            </button>
            <button type="button" onClick={onSyncCharacters} className={btnCls}>
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sincronizar reparto ({doc.characters.length})</span>
            </button>
            <button type="button" onClick={() => onOpenModal('reports')} className={btnCls}>
              <BarChart3 className="w-3.5 h-3.5 text-amber-600" />
              <span>Estadísticas de diálogo</span>
            </button>
            <button type="button" onClick={() => onOpenModal('checker')} className={btnCls}>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Detectar inconsistencias</span>
            </button>
          </>
        )}

        {activeTab === 'herramientas' && (
          <>
            <button type="button" onClick={() => onOpenModal('reports')} className={btnCls}>
              <BarChart3 className="w-3.5 h-3.5 text-amber-600" />
              <span>Informes y gráficas</span>
            </button>
            <button type="button" onClick={() => onOpenModal('compare')} className={btnCls}>
              <GitCompare className="w-3.5 h-3.5" />
              <span>Comparar versiones</span>
            </button>
            <button type="button" onClick={() => onOpenModal('import')} className={btnCls}>
              <Upload className="w-3.5 h-3.5" />
              <span>Importar guion</span>
            </button>
            <button type="button" onClick={() => onOpenModal('export')} className={btnCls}>
              <Download className="w-3.5 h-3.5" />
              <span>Exportar guion</span>
            </button>
            <button type="button" onClick={onOpenHelper} className={btnCls}>
              <Wand2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Analizar continuidad con IA</span>
            </button>
          </>
        )}

        {activeTab === 'revisar' && (
          <>
            <button type="button" onClick={() => onOpenModal('checker')} className={btnCls}>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Comprobador del guion ({issuesCount})</span>
            </button>
            <button type="button" onClick={() => onOpenModal('compare')} className={btnCls}>
              <GitCompare className="w-3.5 h-3.5" />
              <span>Comparar contra versión guardada</span>
            </button>
            <button type="button" onClick={() => onInsertBlockAfter('note')} className={btnCls}>
              <StickyNote className="w-3.5 h-3.5 text-amber-600" />
              <span>Añadir nota de guion</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFormatFlag('includeNotesInExport')}
              className={doc.format.includeNotesInExport ? activeBtnCls : btnCls}
            >
              <span>Incluir notas al exportar</span>
            </button>
          </>
        )}

        {activeTab === 'vista' && (
          <>
            {(
              [
                { id: 'pages', label: 'Vista de páginas', icon: FileText },
                { id: 'continuous', label: 'Vista continua', icon: ScrollText },
                { id: 'draft', label: 'Vista de borrador', icon: Eye },
                { id: 'fullscreen', label: 'Pantalla completa', icon: Maximize2 },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChangeViewMode(v.id)}
                  className={doc.viewMode === v.id ? activeBtnCls : btnCls}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{v.label}</span>
                </button>
              );
            })}
            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
            <button
              type="button"
              onClick={onToggleLeftSidebar}
              className={leftSidebarOpen ? activeBtnCls : btnCls}
            >
              <PanelLeft className="w-3.5 h-3.5" />
              <span>Navegación</span>
            </button>
            <button
              type="button"
              onClick={onToggleRightInspector}
              className={rightInspectorOpen ? activeBtnCls : btnCls}
            >
              <PanelRight className="w-3.5 h-3.5" />
              <span>Inspector</span>
            </button>
            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
            <button
              type="button"
              onClick={() => onChangeZoom(Math.max(0.75, Number((zoom - 0.1).toFixed(2))))}
              className={btnCls}
              title="Alejar"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-300 px-1">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => onChangeZoom(Math.min(1.5, Number((zoom + 0.1).toFixed(2))))}
              className={btnCls}
              title="Acercar"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        {activeTab === 'configuracion' && (
          <>
            <button
              type="button"
              onClick={() => onToggleFormatFlag('smartAutoDetect')}
              className={doc.format.smartAutoDetect ? activeBtnCls : btnCls}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Detección inteligente INT./EXT.</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFormatFlag('autocompleteEnabled')}
              className={doc.format.autocompleteEnabled ? activeBtnCls : btnCls}
            >
              <span>Autocompletado</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleFormatFlag('autoUppercase')}
              className={doc.format.autoUppercase ? activeBtnCls : btnCls}
            >
              <span>Mayúsculas automáticas</span>
            </button>
            <button type="button" onClick={() => onOpenModal('settings')} className={btnCls}>
              <Settings className="w-3.5 h-3.5 text-amber-600" />
              <span>Reglas de flujo y formato avanzado</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
