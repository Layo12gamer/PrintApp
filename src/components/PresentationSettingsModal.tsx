import React, { useState } from 'react';
import {
  Film,
  Keyboard,
  LayoutPanelLeft,
  Mouse,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { PresentationEditorPrefs } from '../types/print';

export const DEFAULT_PRESENTATION_EDITOR_PREFS: PresentationEditorPrefs = {
  uiDensity: 'comfortable',
  iconSize: 'normal',
  showSlidePanel: true,
  showInspector: true,
  // Mandatory safe default: wheel NEVER switches slides unless enabled manually
  wheelSlideNavEnabled: false,
  wheelInvert: false,
  wheelSensitivity: 1,
  ctrlWheelZoom: true,
  plainWheelZoom: false,
  middleMousePan: true,
  shortcuts: {
    prevSlide: 'PageUp',
    nextSlide: 'PageDown',
    firstSlide: 'Home',
    lastSlide: 'End',
    zoomIn: 'Ctrl+=',
    zoomOut: 'Ctrl+-',
    zoomFit: 'Ctrl+0',
    panTool: 'H',
    ghostFrame: 'Shift+O',
  },
  showGrid: false,
  snapToGrid: false,
  gridSizeMm: 8,
  smartGuides: true,
  keepAspectOnResize: false,
  // Mandatory safe default: timeline starts hidden and reserves zero space
  timelineVisible: false,
  fps: 30,
  showProgressBar: true,
  autoLoopShow: false,
  advanceOnClick: true,
};

export function normalizePresentationPrefs(
  raw?: Partial<PresentationEditorPrefs>
): PresentationEditorPrefs {
  return {
    ...DEFAULT_PRESENTATION_EDITOR_PREFS,
    ...(raw ?? {}),
    shortcuts: {
      ...DEFAULT_PRESENTATION_EDITOR_PREFS.shortcuts,
      ...(raw?.shortcuts ?? {}),
    },
  };
}

type SettingsTab = 'interfaz' | 'navegacion' | 'edicion' | 'animacion' | 'presentacion';

interface PresentationSettingsModalProps {
  open: boolean;
  prefs: PresentationEditorPrefs;
  initialTab?: SettingsTab;
  onChange: (next: PresentationEditorPrefs) => void;
  onClose: () => void;
}

const ToggleRow: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onToggle: (val: boolean) => void;
}> = ({ label, description, checked, onToggle }) => (
  <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
    <div className="min-w-0">
      <div className="text-xs font-medium text-slate-800 dark:text-zinc-100">{label}</div>
      {description && (
        <div className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
          {description}
        </div>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        e.preventDefault();
        onToggle(!checked);
      }}
      className={`relative mt-0.5 w-9 h-5 rounded-full shrink-0 transition-colors cursor-pointer ${
        checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-zinc-700'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  </label>
);

export const PresentationSettingsModal: React.FC<PresentationSettingsModalProps> = ({
  open,
  prefs,
  initialTab = 'navegacion',
  onChange,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  if (!open) return null;

  const update = <K extends keyof PresentationEditorPrefs>(
    key: K,
    value: PresentationEditorPrefs[K]
  ) => onChange({ ...prefs, [key]: value });

  const updateShortcut = (key: keyof PresentationEditorPrefs['shortcuts'], value: string) =>
    onChange({ ...prefs, shortcuts: { ...prefs.shortcuts, [key]: value } });

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }> = [
    { id: 'interfaz', label: 'Interfaz', icon: LayoutPanelLeft },
    { id: 'navegacion', label: 'Navegación', icon: Mouse },
    { id: 'edicion', label: 'Edición', icon: SlidersHorizontal },
    { id: 'animacion', label: 'Animación', icon: Film },
    { id: 'presentacion', label: 'Presentación', icon: Play },
  ];

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl h-[80vh] max-h-[640px] rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#222334] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Configuración del Estudio de Presentaciones
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Preferencias centralizadas guardadas automáticamente en este equipo
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_PRESENTATION_EDITOR_PREFS)}
              className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#2B2D40] text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-[#191B28] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
              Restaurar valores
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C1D2B] cursor-pointer"
              title="Cerrar"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <nav className="w-[180px] border-r border-slate-200 dark:border-[#222334] bg-slate-50/70 dark:bg-[#0A0B10] p-2.5 space-y-1 shrink-0 overflow-y-auto">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-[#171924]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {tab === 'interfaz' && (
              <div className="space-y-4 divide-y divide-slate-100 dark:divide-[#1E2030]">
                <div className="space-y-2 pb-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Distribución y paneles
                  </div>
                  <ToggleRow
                    label="Mostrar panel de diapositivas"
                    description="Muestra las miniaturas y secciones en el lateral izquierdo."
                    checked={prefs.showSlidePanel}
                    onToggle={(v) => update('showSlidePanel', v)}
                  />
                  <ToggleRow
                    label="Mostrar inspector derecho"
                    description="Propiedades, capas y controles contextuales del objeto seleccionado."
                    checked={prefs.showInspector}
                    onToggle={(v) => update('showInspector', v)}
                  />
                </div>
                <div className="pt-3 grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700 dark:text-zinc-200">
                      Densidad de interfaz
                    </label>
                    <select
                      value={prefs.uiDensity}
                      onChange={(e) => update('uiDensity', e.target.value as PresentationEditorPrefs['uiDensity'])}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] bg-slate-50 dark:bg-[#151621] text-xs"
                    >
                      <option value="comfortable">Cómoda</option>
                      <option value="compact">Compacta</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700 dark:text-zinc-200">
                      Tamaño de iconos
                    </label>
                    <select
                      value={prefs.iconSize}
                      onChange={(e) => update('iconSize', e.target.value as PresentationEditorPrefs['iconSize'])}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] bg-slate-50 dark:bg-[#151621] text-xs"
                    >
                      <option value="normal">Estándar</option>
                      <option value="compact">Discreto</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {tab === 'navegacion' && (
              <div className="space-y-5">
                <div className="space-y-1 divide-y divide-slate-100 dark:divide-[#1E2030]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-1">
                    Rueda del ratón y desplazamiento
                  </div>
                  <ToggleRow
                    label="Cambiar de diapositiva con la rueda del ratón"
                    description="Desactivado por defecto para evitar cambios accidentales mientras te desplazas por el área de trabajo."
                    checked={prefs.wheelSlideNavEnabled}
                    onToggle={(v) => update('wheelSlideNavEnabled', v)}
                  />
                  {prefs.wheelSlideNavEnabled && (
                    <div className="py-2 pl-3 border-l-2 border-blue-500/40 space-y-2.5">
                      <ToggleRow
                        label="Invertir dirección de cambio"
                        description="Al bajar la rueda retrocede en lugar de avanzar."
                        checked={prefs.wheelInvert}
                        onToggle={(v) => update('wheelInvert', v)}
                      />
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Sensibilidad de rueda</span>
                          <span className="font-mono tabular-nums">{prefs.wheelSensitivity.toFixed(1)}×</span>
                        </div>
                        <input
                          type="range"
                          min={0.5}
                          max={2}
                          step={0.1}
                          value={prefs.wheelSensitivity}
                          onChange={(e) => update('wheelSensitivity', Number(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    </div>
                  )}
                  <ToggleRow
                    label="Usar Ctrl + rueda para hacer zoom"
                    description="Acerca o aleja la diapositiva sin alterar sus dimensiones reales."
                    checked={prefs.ctrlWheelZoom}
                    onToggle={(v) => update('ctrlWheelZoom', v)}
                  />
                  <ToggleRow
                    label="Usar rueda normal para hacer zoom"
                    description="Si se desactiva, la rueda normal desplaza el área de trabajo verticalmente."
                    checked={prefs.plainWheelZoom}
                    onToggle={(v) => update('plainWheelZoom', v)}
                  />
                  <ToggleRow
                    label="Desplazar área de trabajo con botón central"
                    description="Mantén pulsada la rueda o activa la herramienta Mano (H) para mover el visor."
                    checked={prefs.middleMousePan}
                    onToggle={(v) => update('middleMousePan', v)}
                  />
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-[#222334]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Atajos de navegación y visor
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        ['prevSlide', 'Diapositiva anterior'],
                        ['nextSlide', 'Diapositiva siguiente'],
                        ['firstSlide', 'Primera diapositiva'],
                        ['lastSlide', 'Última diapositiva'],
                        ['zoomIn', 'Acercar zoom'],
                        ['zoomOut', 'Alejar zoom'],
                        ['zoomFit', 'Ajustar al espacio'],
                        ['panTool', 'Herramienta Mano (Pan)'],
                        ['ghostFrame', 'Alternar GhostFrame'],
                      ] as Array<[keyof PresentationEditorPrefs['shortcuts'], string]>
                    ).map(([k, lbl]) => (
                      <div key={k} className="space-y-1">
                        <label className="text-[11px] text-slate-500">{lbl}</label>
                        <input
                          type="text"
                          value={prefs.shortcuts[k]}
                          onChange={(e) => updateShortcut(k, e.target.value)}
                          className="w-full h-7 px-2 rounded-md border border-slate-200 dark:border-[#2C2E42] bg-slate-50 dark:bg-[#151621] font-mono text-[11px]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'edicion' && (
              <div className="space-y-2 divide-y divide-slate-100 dark:divide-[#1E2030]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-1">
                  Guías, cuadrícula y transformación
                </div>
                <ToggleRow
                  label="Mostrar cuadrícula sobre la diapositiva"
                  description="Visualiza una retícula discreta para alinear composiciones."
                  checked={prefs.showGrid}
                  onToggle={(v) => update('showGrid', v)}
                />
                <ToggleRow
                  label="Ajustar elementos a la cuadrícula"
                  description="Encaja posición y tamaño al tamaño de paso configurado."
                  checked={prefs.snapToGrid}
                  onToggle={(v) => update('snapToGrid', v)}
                />
                <div className="py-2 space-y-1">
                  <div className="flex justify-between text-xs text-slate-700 dark:text-zinc-200">
                    <span>Tamaño de cuadrícula</span>
                    <span className="font-mono tabular-nums">{prefs.gridSizeMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={24}
                    step={2}
                    value={prefs.gridSizeMm}
                    onChange={(e) => update('gridSizeMm', Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <ToggleRow
                  label="Guías inteligentes de alineación"
                  description="Muestra líneas magnéticas al alinear objetos con el centro o con otros elementos."
                  checked={prefs.smartGuides}
                  onToggle={(v) => update('smartGuides', v)}
                />
                <ToggleRow
                  label="Mantener proporción al redimensionar"
                  description="Conserva la relación ancho/alto de los objetos al usar las esquinas."
                  checked={prefs.keepAspectOnResize}
                  onToggle={(v) => update('keepAspectOnResize', v)}
                />
              </div>
            )}

            {tab === 'animacion' && (
              <div className="space-y-3 divide-y divide-slate-100 dark:divide-[#1E2030]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-1">
                  Línea de tiempo (Timeline) y Motion
                </div>
                <ToggleRow
                  label="Mostrar línea de tiempo (Timeline)"
                  description="Permanece oculta por defecto para maximizar el visor central. Al cerrarla no se pierde ninguna animación."
                  checked={prefs.timelineVisible}
                  onToggle={(v) => update('timelineVisible', v)}
                />
                <div className="pt-3 space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-zinc-200">
                    Cuadros por segundo (FPS) de reproducción
                  </label>
                  <select
                    value={prefs.fps}
                    onChange={(e) => update('fps', Number(e.target.value) as 24 | 30 | 60)}
                    className="w-40 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] bg-slate-50 dark:bg-[#151621] text-xs font-mono"
                  >
                    <option value={24}>24 FPS</option>
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                  </select>
                </div>
              </div>
            )}

            {tab === 'presentacion' && (
              <div className="space-y-2 divide-y divide-slate-100 dark:divide-[#1E2030]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-1">
                  Modo de presentación
                </div>
                <ToggleRow
                  label="Mostrar barra de progreso"
                  description="Línea sutil inferior que indica el avance de la presentación."
                  checked={prefs.showProgressBar}
                  onToggle={(v) => update('showProgressBar', v)}
                />
                <ToggleRow
                  label="Avanzar diapositiva al hacer clic"
                  description="Permite pasar a la siguiente diapositiva haciendo clic en el escenario."
                  checked={prefs.advanceOnClick}
                  onToggle={(v) => update('advanceOnClick', v)}
                />
                <ToggleRow
                  label="Repetir presentación en bucle"
                  description="Al llegar al final vuelve automáticamente a la primera diapositiva."
                  checked={prefs.autoLoopShow}
                  onToggle={(v) => update('autoLoopShow', v)}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
