import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  Layers,
  Link2,
  Plus,
  Star,
  Trash2,
  Upload,
  Workflow,
  X,
} from 'lucide-react';
import {
  DEFAULT_GHOST_FRAME_CONFIG,
  exportSnapMotionPresetsJson,
  importSnapMotionPresetsJson,
  STARTER_SNAP_MOTION_PRESETS,
} from '../lib/motionEcosystemEngine';
import type {
  GhostFrameConfig,
  LayerSyncGroup,
  LayerSyncProperty,
  PrintProject,
  SceneFlowCategory,
  SceneFlowScene,
  SnapMotionPreset,
} from '../types/print';

// ── 1. GhostFrame Settings Modal ────────────────────────────────────────────

export const GhostFrameSettingsModal: React.FC<{
  open: boolean;
  config: GhostFrameConfig;
  onChange: (next: GhostFrameConfig) => void;
  onClose: () => void;
}> = ({ open, config, onChange, onClose }) => {
  if (!open) return null;
  const cfg = { ...DEFAULT_GHOST_FRAME_CONFIG, ...config };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Configuración de GhostFrame (Papel cebolla)
            </h3>
            <p className="text-[11px] text-slate-500">
              Visualización de estados anteriores y posteriores sin alterar elementos
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between">
            <span>Activar GhostFrame</span>
            <input
              type="checkbox"
              checked={cfg.enabled}
              onChange={(e) => onChange({ ...cfg, enabled: e.target.checked })}
            />
          </label>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">Atajo de teclado personalizable</label>
            <input
              type="text"
              value={cfg.shortcut}
              onChange={(e) => onChange({ ...cfg, shortcut: e.target.value })}
              placeholder="Shift+O"
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-slate-50 dark:bg-[#151621] font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Estados previos</span>
                <span className="font-mono">{cfg.prevCount}</span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                value={cfg.prevCount}
                onChange={(e) => onChange({ ...cfg, prevCount: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Estados posteriores</span>
                <span className="font-mono">{cfg.nextCount}</span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                value={cfg.nextCount}
                onChange={(e) => onChange({ ...cfg, nextCount: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Opacidad base</span>
                <span className="font-mono">{Math.round(cfg.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.08}
                max={0.65}
                step={0.02}
                value={cfg.opacity}
                onChange={(e) => onChange({ ...cfg, opacity: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Separación</span>
                <span className="font-mono">{cfg.distanceScale.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={cfg.distanceScale}
                onChange={(e) => onChange({ ...cfg, distanceScale: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center justify-between border border-slate-200 dark:border-[#2B2D40] rounded-lg px-2.5 py-1.5">
              <span className="text-[11px]">Color previo</span>
              <input
                type="color"
                value={cfg.prevColor}
                onChange={(e) => onChange({ ...cfg, prevColor: e.target.value })}
                className="w-6 h-6 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between border border-slate-200 dark:border-[#2B2D40] rounded-lg px-2.5 py-1.5">
              <span className="text-[11px]">Color posterior</span>
              <input
                type="color"
                value={cfg.nextColor}
                onChange={(e) => onChange({ ...cfg, nextColor: e.target.value })}
                className="w-6 h-6 rounded cursor-pointer"
              />
            </label>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="flex items-center justify-between">
              <span>Solo objeto seleccionado</span>
              <input
                type="checkbox"
                checked={cfg.selectedOnly}
                onChange={(e) => onChange({ ...cfg, selectedOnly: e.target.checked, showAllAnimated: e.target.checked ? false : cfg.showAllAnimated })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Mostrar todos los animados</span>
              <input
                type="checkbox"
                checked={cfg.showAllAnimated}
                onChange={(e) => onChange({ ...cfg, showAllAnimated: e.target.checked, selectedOnly: e.target.checked ? false : cfg.selectedOnly })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Caída progresiva de intensidad</span>
              <input
                type="checkbox"
                checked={cfg.progressiveFalloff}
                onChange={(e) => onChange({ ...cfg, progressiveFalloff: e.target.checked })}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── 2. SnapMotion Preset Library Modal ──────────────────────────────────────

export const SnapMotionModal: React.FC<{
  open: boolean;
  customPresets: SnapMotionPreset[];
  hasSelectedElement: boolean;
  selectedAnimationsCount: number;
  onApplyPreset: (preset: SnapMotionPreset) => void;
  onSaveSelectedAsPreset: (name: string, category: SnapMotionPreset['category']) => void;
  onUpdateCustomPresets: (next: SnapMotionPreset[]) => void;
  onClose: () => void;
}> = ({
  open,
  customPresets,
  hasSelectedElement,
  selectedAnimationsCount,
  onApplyPreset,
  onSaveSelectedAsPreset,
  onUpdateCustomPresets,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<SnapMotionPreset['category']>('personalizado');
  const [filterCat, setFilterCat] = useState<string>('todos');
  const importRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const allPresets = [...STARTER_SNAP_MOTION_PRESETS, ...customPresets];
  const filtered = filterCat === 'todos' ? allPresets : allPresets.filter((p) => p.category === filterCat);

  const handleExport = () => {
    const json = exportSnapMotionPresetsJson(customPresets);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'snapmotion-presets.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = importSnapMotionPresetsJson(await file.text());
      onUpdateCustomPresets([...customPresets, ...imported]);
    } catch {
      // Ignore malformed file gracefully
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[82vh] rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#222334] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              SnapMotion — Biblioteca de animaciones reutilizables
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <input ref={importRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3 h-3" /> Importar
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" /> Exportar
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-[#1E2030] flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={
              selectedAnimationsCount > 0
                ? 'Nombre del preset desde el objeto seleccionado...'
                : 'Selecciona un objeto animado para guardar su preset'
            }
            disabled={!hasSelectedElement || selectedAnimationsCount === 0}
            className="flex-1 min-w-[200px] h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-slate-50 dark:bg-[#151621] text-xs disabled:opacity-50"
          />
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as SnapMotionPreset['category'])}
            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-slate-50 dark:bg-[#151621] text-xs"
          >
            <option value="entrada">Entrada</option>
            <option value="enfasis">Énfasis</option>
            <option value="salida">Salida</option>
            <option value="datos">Datos</option>
            <option value="cinematico">Cinemático</option>
            <option value="personalizado">Personalizado</option>
          </select>
          <button
            type="button"
            disabled={!newName.trim() || !hasSelectedElement || selectedAnimationsCount === 0}
            onClick={() => {
              onSaveSelectedAsPreset(newName.trim(), newCat);
              setNewName('');
            }}
            className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            Guardar
          </button>
        </div>

        <div className="px-4 pt-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {['todos', 'entrada', 'enfasis', 'salida', 'datos', 'cinematico', 'personalizado'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilterCat(c)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer ${
                filterCat === c
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((preset) => (
            <div
              key={preset.id}
              className="rounded-xl border border-slate-200 dark:border-[#252638] p-3 flex flex-col justify-between gap-2 bg-slate-50/60 dark:bg-[#12131C]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-xs text-slate-900 dark:text-white">{preset.name}</div>
                  {!preset.builtIn && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCustomPresets(
                            customPresets.map((p) => (p.id === preset.id ? { ...p, favorite: !p.favorite } : p))
                          )
                        }
                        className="text-amber-500 cursor-pointer"
                      >
                        <Star className={`w-3.5 h-3.5 ${preset.favorite ? 'fill-amber-400' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateCustomPresets(customPresets.filter((p) => p.id !== preset.id))}
                        className="text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{preset.description || `${preset.animations.length} animación(es)`}</p>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-mono text-slate-400 capitalize">
                  {preset.category} · {(preset.durationMs / 1000).toFixed(1)}s
                </span>
                <button
                  type="button"
                  disabled={!hasSelectedElement}
                  onClick={() => onApplyPreset(preset)}
                  className="h-6 px-2.5 rounded-md bg-blue-600 text-white text-[10.5px] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Aplicar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── 3. LayerSync Manager Modal ──────────────────────────────────────────────

const SYNC_PROPS: Array<{ id: LayerSyncProperty; label: string }> = [
  { id: 'text', label: 'Texto' },
  { id: 'colors', label: 'Colores' },
  { id: 'position', label: 'Posición' },
  { id: 'size', label: 'Tamaño' },
  { id: 'opacity', label: 'Opacidad' },
  { id: 'effects', label: 'Efectos' },
  { id: 'chartConfig', label: 'Config. gráfico' },
  { id: 'dataFlow', label: 'Enlace DataFlow' },
];

export const LayerSyncModal: React.FC<{
  open: boolean;
  project: PrintProject;
  activeSlideId: string;
  selectedElementId: string | null;
  onUpdateGroups: (groups: LayerSyncGroup[]) => void;
  onClose: () => void;
}> = ({ open, project, activeSlideId, selectedElementId, onUpdateGroups, onClose }) => {
  const [name, setName] = useState('Encabezado Corporativo');
  const [category, setCategory] = useState<LayerSyncGroup['category']>('identidad');
  const [props, setProps] = useState<LayerSyncProperty[]>(['text', 'colors', 'position', 'size']);

  if (!open) return null;
  const groups = project.presentationSettings?.layerSyncGroups ?? [];

  const createGroup = () => {
    if (!selectedElementId || !name.trim()) return;
    const g: LayerSyncGroup = {
      id: `ls-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      category,
      properties: props,
      masterSlideId: activeSlideId,
      masterElementId: selectedElementId,
      members: [{ slideId: activeSlideId, elementId: selectedElementId }],
    };
    onUpdateGroups([...groups, g]);
    setName('');
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[80vh] rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#222334] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              LayerSync — Sincronización entre diapositivas
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-[#1E2030] space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre del grupo (ej: Logo principal)"
              className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-slate-50 dark:bg-[#151621] text-xs"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as LayerSyncGroup['category'])}
              className="h-8 px-2 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-slate-50 dark:bg-[#151621] text-xs"
            >
              <option value="identidad">Identidad</option>
              <option value="encabezado">Encabezado</option>
              <option value="logo">Logo</option>
              <option value="indicador">Indicador</option>
              <option value="decorativo">Decorativo</option>
            </select>
            <button
              type="button"
              disabled={!selectedElementId || !name.trim()}
              onClick={createGroup}
              className="h-8 px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Crear grupo
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {SYNC_PROPS.map((sp) => (
              <label key={sp.id} className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={props.includes(sp.id)}
                  onChange={(e) =>
                    setProps((prev) =>
                      e.target.checked ? [...prev, sp.id] : prev.filter((p) => p !== sp.id)
                    )
                  }
                />
                {sp.label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {groups.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              Selecciona un elemento y crea un grupo para vincular sus propiedades entre diapositivas.
            </p>
          ) : (
            groups.map((g) => {
              const alreadyIn = selectedElementId
                ? g.members.some((m) => m.slideId === activeSlideId && m.elementId === selectedElementId)
                : false;
              return (
                <div
                  key={g.id}
                  className="rounded-xl border border-slate-200 dark:border-[#252638] p-3 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-[#12131C]"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {g.name}{' '}
                      <span className="font-normal text-slate-400">({g.members.length} enlazados)</span>
                    </div>
                    <div className="text-[10.5px] text-slate-500">
                      {g.properties.join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {selectedElementId && !alreadyIn && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateGroups(
                            groups.map((grp) =>
                              grp.id === g.id
                                ? {
                                    ...grp,
                                    members: [...grp.members, { slideId: activeSlideId, elementId: selectedElementId }],
                                  }
                                : grp
                            )
                          )
                        }
                        className="h-7 px-2.5 rounded-lg bg-blue-600 text-white text-[10.5px] font-semibold cursor-pointer"
                      >
                        Vincular selección
                      </button>
                    )}
                    {selectedElementId && alreadyIn && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateGroups(
                            groups.map((grp) =>
                              grp.id === g.id
                                ? {
                                    ...grp,
                                    members: grp.members.filter(
                                      (m) => !(m.slideId === activeSlideId && m.elementId === selectedElementId)
                                    ),
                                  }
                                : grp
                            )
                          )
                        }
                        className="h-7 px-2.5 rounded-lg border border-amber-400 text-amber-600 text-[10.5px] font-semibold cursor-pointer"
                      >
                        Desvincular
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpdateGroups(groups.filter((grp) => grp.id !== g.id))}
                      className="p-1 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

// ── 4. SceneFlow Organizer Modal ────────────────────────────────────────────

const SCENE_CATS: Array<{ id: SceneFlowCategory; label: string; color: string }> = [
  { id: 'intro', label: 'Introducción', color: '#2563EB' },
  { id: 'context', label: 'Contexto', color: '#0F766E' },
  { id: 'problem', label: 'Problema', color: '#BE123C' },
  { id: 'development', label: 'Desarrollo', color: '#4F46E5' },
  { id: 'comparison', label: 'Comparativa', color: '#D97706' },
  { id: 'conclusion', label: 'Conclusión', color: '#059669' },
];

export const SceneFlowModal: React.FC<{
  open: boolean;
  project: PrintProject;
  onUpdateScenes: (scenes: SceneFlowScene[]) => void;
  onApplySharedBg: (slideIds: string[], color: string) => void;
  onClose: () => void;
}> = ({ open, project, onUpdateScenes, onApplySharedBg, onClose }) => {
  const [name, setName] = useState('');
  const [cat, setCat] = useState<SceneFlowCategory>('intro');

  if (!open) return null;
  const scenes = project.presentationSettings?.scenes ?? [];

  const addScene = () => {
    const meta = SCENE_CATS.find((c) => c.id === cat) ?? SCENE_CATS[0];
    const next: SceneFlowScene = {
      id: `sc-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim() || meta.label,
      category: cat,
      color: meta.color,
      slideIds: [project.activePageId],
    };
    onUpdateScenes([...scenes, next]);
    setName('');
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[82vh] rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#222334] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              SceneFlow — Mapa de escenas y bloques narrativos
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-[#1E2030] flex flex-wrap gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre de escena (ej: Contexto de mercado)"
            className="flex-1 min-w-[180px] h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-slate-50 dark:bg-[#151621] text-xs"
          />
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as SceneFlowCategory)}
            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-slate-50 dark:bg-[#151621] text-xs"
          >
            {SCENE_CATS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addScene}
            className="h-8 px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nueva escena
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {scenes.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <Layers className="w-8 h-8 text-slate-300 dark:text-zinc-600 mx-auto" />
              <p className="text-xs text-slate-500">
                Agrupa tus diapositivas en bloques narrativos para aplicar fondos compartidos y visualizar el flujo completo.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scenes.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-xl border border-slate-200 dark:border-[#252638] p-3.5 space-y-2.5 bg-slate-50/50 dark:bg-[#12131C]"
                  style={{ borderTopWidth: 3, borderTopColor: sc.color }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-xs text-slate-900 dark:text-white">{sc.name}</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        title="Fondo compartido de la escena"
                        value={sc.sharedBackground || '#FFFFFF'}
                        onChange={(e) => {
                          const color = e.target.value;
                          onUpdateScenes(
                            scenes.map((s) => (s.id === sc.id ? { ...s, sharedBackground: color } : s))
                          );
                          onApplySharedBg(sc.slideIds, color);
                        }}
                        className="w-6 h-6 rounded cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateScenes(scenes.filter((s) => s.id !== sc.id))}
                        className="text-red-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {project.pages.map((p, idx) => {
                      const included = sc.slideIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            onUpdateScenes(
                              scenes.map((s) =>
                                s.id !== sc.id
                                  ? s
                                  : {
                                      ...s,
                                      slideIds: included
                                        ? s.slideIds.filter((id) => id !== p.id)
                                        : [...s.slideIds, p.id],
                                    }
                              )
                            )
                          }
                          className={`px-2 py-0.5 rounded text-[10.5px] font-mono border cursor-pointer ${
                            included
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                              : 'border-slate-200 dark:border-[#2C2E42] text-slate-400'
                          }`}
                        >
                          D{idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
