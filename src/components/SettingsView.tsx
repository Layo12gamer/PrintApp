import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  HardDrive,
  Moon,
  MousePointer2,
  Palette,
  RotateCcw,
  Sun,
  Upload,
  RefreshCw,
  MonitorDown,
} from 'lucide-react';
import {
  applyCursorConfigToDocument,
  buildCursorCssValue,
  DEFAULT_CURSOR_CONFIG,
} from '../lib/cursors';
import {
  DEFAULT_SETTINGS,
  exportFullWorkspaceBackup,
  importFullWorkspaceBackup,
} from '../lib/db';
import { saveBlobToUserDevice } from '../lib/platformAdapter';
import { PAPER_PRESETS } from '../lib/paperFormats';
import type {
  AppSettings,
  CursorConfig,
  CursorContrast,
  CursorSize,
  CursorVisualStyle,
  PaperOrientation,
  PaperPresetId,
  UnitType,
} from '../types/print';

type LatestRelease = {
  tag_name: string;
  name: string;
  assets: Array<{ name: string; browser_download_url: string; size: number }>;
};

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => Promise<void>;
  onWorkspaceRestored: () => Promise<void>;
}

const ACCENT_PRESETS = [
  { name: 'Violeta Estudio (layCO)', type: 'gradient' as const, c1: '#6D28D9', c2: '#7C3AED' },
  { name: 'Azul Corporativo', type: 'solid' as const, c1: '#1E40AF', c2: '#0EA5E9' },
  { name: 'Índigo Estudio', type: 'solid' as const, c1: '#3730A3', c2: '#6366F1' },
  { name: 'Esmeralda', type: 'solid' as const, c1: '#047857', c2: '#10B981' },
  { name: 'Degradado Océano', type: 'gradient' as const, c1: '#1E40AF', c2: '#0284C7' },
  { name: 'Degradado Sunset', type: 'gradient' as const, c1: '#BE123C', c2: '#EA580C' },
];

const QUICK_ACTION_OPTIONS = [
  { id: 'import', label: 'Importar imágenes' },
  { id: 'templates', label: 'Plantillas' },
  { id: 'save', label: 'Guardar proyecto' },
  { id: 'pdf', label: 'Exportar PDF' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onWorkspaceRestored,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [appVersion, setAppVersion] = useState('7.5.1 (Web)');
  const [release, setRelease] = useState<LatestRelease | null>(null);
  const [updateStatus, setUpdateStatus] = useState('Consultando versión disponible…');
  const [updateBusy, setUpdateBusy] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadRelease = async () => {
      try {
        const response = await fetch('https://api.github.com/repos/Layo12gamer/PrintApp/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
        if (!response.ok) throw new Error('Todavía no hay una versión pública disponible.');
        const data = (await response.json()) as LatestRelease;
        const installer = data.assets.find((asset) => asset.name.toLowerCase().endsWith('.exe'));
        if (!active) return;
        setRelease(data);
        setDownloadUrl(installer?.browser_download_url ?? null);
        if (!window.printAppDesktop) setUpdateStatus(installer ? `Última versión disponible: ${data.tag_name}` : 'La publicación no incluye todavía el instalador.');
      } catch (error) {
        if (active && !window.printAppDesktop) setUpdateStatus(error instanceof Error ? error.message : 'No se pudo consultar la versión.');
      }
    };
    if (window.printAppDesktop) {
      window.printAppDesktop.getVersion().then((version) => { if (active) setAppVersion(version); }).catch(() => undefined);
      const unsubscribe = window.printAppDesktop.onUpdateStatus((payload) => {
        if (!active) return;
        if (payload.state === 'checking') setUpdateStatus('Buscando actualizaciones…');
        else if (payload.state === 'available') setUpdateStatus(`Nueva versión ${payload.version ?? ''} encontrada. Descargando…`);
        else if (payload.state === 'downloading') setUpdateStatus(`Descargando actualización: ${payload.percent ?? 0}%`);
        else if (payload.state === 'downloaded') setUpdateStatus(payload.message ?? 'Actualización descargada. Se instalará al cerrar Print App.');
        else if (payload.state === 'current') setUpdateStatus(`Print App está actualizada (${payload.version ?? appVersion}).`);
        else if (payload.state === 'error') setUpdateStatus(payload.message ?? 'No se pudo actualizar.');
      });
      void loadRelease();
      return () => { active = false; unsubscribe(); };
    }
    void loadRelease();
    return () => { active = false; };
  }, []);

  const handleCheckUpdates = async () => {
    setUpdateBusy(true);
    try {
      if (window.printAppDesktop) {
        const result = await window.printAppDesktop.checkForUpdates();
        if (result.state === 'error') setUpdateStatus(result.message ?? 'No se pudo comprobar.');
        else if (result.state === 'development') setUpdateStatus('Las actualizaciones automáticas funcionan en la versión de Windows instalada.');
        else setUpdateStatus('Comprobación iniciada. Print App descargará la actualización si existe.');
      } else {
        const response = await fetch('https://api.github.com/repos/Layo12gamer/PrintApp/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
        if (!response.ok) throw new Error('No hay una versión pública disponible todavía.');
        const data = (await response.json()) as LatestRelease;
        const installer = data.assets.find((asset) => asset.name.toLowerCase().endsWith('.exe'));
        setRelease(data);
        setDownloadUrl(installer?.browser_download_url ?? null);
        setUpdateStatus(installer ? `Última versión disponible: ${data.tag_name}` : 'No se encontró el instalador en la última publicación.');
      }
    } catch (error) {
      setUpdateStatus(error instanceof Error ? error.message : 'No se pudo comprobar la actualización.');
    } finally {
      setUpdateBusy(false);
    }
  };



  const handleUpdate = async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    await onSaveSettings(next);
    setStatusMessage('Configuración guardada localmente.');
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const handleFullExport = async () => {
    try {
      setErrorMessage(null);
      const json = await exportFullWorkspaceBackup();
      const dateStr = new Date().toISOString().slice(0, 10);
      await saveBlobToUserDevice(
        new Blob([json], { type: 'application/json' }),
        `layCO_Print_App_Respaldo_${dateStr}.json`,
        [{ name: 'Respaldo JSON', extensions: ['json'] }]
      );
      setStatusMessage('Respaldo completo exportado correctamente.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Error al exportar respaldo completo.'
      );
    }
  };

  const handleFullImport = async (file: File) => {
    try {
      setErrorMessage(null);
      const text = await file.text();
      const res = await importFullWorkspaceBackup(text);
      await onWorkspaceRestored();
      setStatusMessage(
        `Respaldo restaurado: ${res.projectsCount} proyectos y ${res.jobsCount} trabajos.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No se pudo importar el archivo de respaldo.'
      );
    }
  };

  const toggleQuickAction = (id: string) => {
    const exists = settings.quickActions.includes(id);
    const next = exists
      ? settings.quickActions.filter((x) => x !== id)
      : [...settings.quickActions, id];
    handleUpdate({ quickActions: next });
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-[#252531]">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          Configuración de Print App — layCO
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Personaliza la apariencia, valores predeterminados de papelería y copias de seguridad locales.
        </p>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      {/* Apariencia y personalización */}
      <section className="bg-white dark:bg-[#0B0B0F] border border-slate-200 dark:border-[#252531] rounded-xl p-5 space-y-5">
        <div className="flex items-start gap-3">
          <Palette className="w-5 h-5 layco-accent-text shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Apariencia y personalización
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cambia entre modo claro y oscuro y personaliza el color principal sólido o degradado de Print App.
            </p>
          </div>
        </div>

        {/* Light / Dark Mode */}
        <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Tema de la interfaz
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#252531] p-1 bg-slate-100 dark:bg-[#121218] gap-1">
            <button
              type="button"
              onClick={() => handleUpdate({ themeMode: 'light' })}
              className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-xs font-medium cursor-pointer ${
                settings.themeMode === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Modo claro</span>
            </button>
            <button
              type="button"
              onClick={() => handleUpdate({ themeMode: 'dark' })}
              className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-xs font-medium cursor-pointer ${
                settings.themeMode === 'dark'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Modo oscuro</span>
            </button>
          </div>
        </div>

        {/* Theme Presets */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
            Temas predefinidos
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() =>
                  handleUpdate({
                    accentType: preset.type,
                    accentColor: preset.c1,
                    accentGradientTo: preset.c2,
                  })
                }
                className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-slate-400 text-left cursor-pointer"
              >
                <span
                  className="w-6 h-6 rounded-md shrink-0 border border-black/10"
                  style={{
                    background:
                      preset.type === 'gradient'
                        ? `linear-gradient(135deg, ${preset.c1}, ${preset.c2})`
                        : preset.c1,
                  }}
                />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                  {preset.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Accent Color & Gradient */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Tipo de acento
            </span>
            <select
              value={settings.accentType}
              onChange={(e) =>
                handleUpdate({
                  accentType: e.target.value as 'solid' | 'gradient',
                })
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] dark:bg-[#121218] text-xs"
            >
              <option value="solid">Color sólido</option>
              <option value="gradient">Degradado lineal</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Color principal
            </span>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={settings.accentColor}
                onChange={(e) => handleUpdate({ accentColor: e.target.value })}
                className="w-10 h-9 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                {settings.accentColor}
              </span>
            </div>
          </label>

          {settings.accentType === 'gradient' && (
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Color secundario
              </span>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={settings.accentGradientTo}
                  onChange={(e) =>
                    handleUpdate({ accentGradientTo: e.target.value })
                  }
                  className="w-10 h-9 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                  {settings.accentGradientTo}
                </span>
              </div>
            </label>
          )}
        </div>

        {/* Language & Bucket Tolerance & Reset Defaults */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 items-end">
          <div>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              Idioma de la interfaz
            </span>
            <div className="mt-1 h-9 px-3 rounded-lg border border-[#EDE9FE] dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-xs flex items-center font-medium text-slate-700 dark:text-slate-200">
              Español (México / Latino)
            </div>
          </div>

          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Tolerancia de cubeta</span>
              <span className="font-mono layco-accent-text">
                {settings.bucketTolerance ?? 32}%
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="80"
              value={settings.bucketTolerance ?? 32}
              onChange={(e) =>
                handleUpdate({ bucketTolerance: Number(e.target.value) })
              }
              className="mt-2 w-full accent-[var(--layco-accent)] cursor-pointer"
            />
          </label>

          <div className="flex sm:justify-end">
            <button
              type="button"
              onClick={() => handleUpdate(DEFAULT_SETTINGS)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#DDD6FE] dark:border-slate-700 text-xs font-medium text-[#6D28D9] dark:text-violet-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar predeterminados</span>
            </button>
          </div>
        </div>

        {/* Configurable Drag & Drop Balanceo (Wobble) + Quick Actions */}
        <div className="pt-2 border-t border-slate-100 dark:border-[#252531] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-[#252531] bg-slate-50/70 dark:bg-[#121218]">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.dragDropWobbleEnabled !== false}
                onChange={(e) =>
                  handleUpdate({ dragDropWobbleEnabled: e.target.checked })
                }
              />
              <span>Animación de balanceo al arrastrar y soltar herramientas</span>
            </label>
            <div className="flex items-center gap-2.5 min-w-[190px]">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                Fuerza:
              </span>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                disabled={settings.dragDropWobbleEnabled === false}
                value={settings.dragDropWobbleStrength ?? 55}
                onChange={(e) =>
                  handleUpdate({ dragDropWobbleStrength: Number(e.target.value) })
                }
                className="flex-1 accent-[var(--layco-accent)] cursor-pointer disabled:opacity-40"
              />
              <span className="font-mono text-[11px] tabular-nums layco-accent-text w-8 text-right">
                {settings.dragDropWobbleStrength ?? 55}%
              </span>
            </div>
          </div>

          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
            Accesos rápidos en la barra superior
          </span>
          <div className="flex flex-wrap gap-3">
            {QUICK_ACTION_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={settings.quickActions.includes(opt.id)}
                  onChange={() => toggleQuickAction(opt.id)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Default Paper & Units */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Valores predeterminados para nuevos proyectos
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Unidad de medida preferida
            </span>
            <select
              value={settings.defaultUnit}
              onChange={(e) =>
                handleUpdate({ defaultUnit: e.target.value as UnitType })
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              <option value="mm">Milímetros (mm)</option>
              <option value="cm">Centímetros (cm)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Formato de papel predeterminado
            </span>
            <select
              value={settings.defaultPaperPreset}
              onChange={(e) =>
                handleUpdate({
                  defaultPaperPreset: e.target.value as PaperPresetId,
                })
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              {PAPER_PRESETS.filter((p) => p.id !== 'Personalizado').map(
                (p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.description}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Orientación predeterminada
            </span>
            <select
              value={settings.defaultOrientation}
              onChange={(e) =>
                handleUpdate({
                  defaultOrientation: e.target.value as PaperOrientation,
                })
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              <option value="vertical">Vertical</option>
              <option value="horizontal">Horizontal</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Margen estándar (mm)
            </span>
            <input
              type="number"
              min="0"
              max="50"
              value={settings.defaultMarginMm}
              onChange={(e) =>
                handleUpdate({
                  defaultMarginMm: Math.max(0, parseFloat(e.target.value) || 0),
                })
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono tabular-nums"
            />
          </label>
        </div>
      </section>

      {/* Cursores y herramientas */}
      {(() => {
        const cursorCfg: CursorConfig = {
          ...DEFAULT_CURSOR_CONFIG,
          ...(settings.cursorConfig ?? {}),
        };
        const updateCursorCfg = (patch: Partial<CursorConfig>) => {
          const nextCfg = { ...cursorCfg, ...patch };
          applyCursorConfigToDocument(nextCfg);
          void handleUpdate({ cursorConfig: nextCfg });
        };

        const testZones: Array<{ label: string; hint: string; cssCursor: string }> = [
          {
            label: 'Selección',
            hint: 'Puntero base',
            cssCursor: buildCursorCssValue('default', cursorCfg),
          },
          {
            label: 'Texto',
            hint: 'Edición directa',
            cssCursor: buildCursorCssValue('text', cursorCfg),
          },
          {
            label: 'Movimiento',
            hint: 'Mover objeto',
            cssCursor: buildCursorCssValue('move', cursorCfg),
          },
          {
            label: 'Redimensionamiento',
            hint: 'Esquinas y lados',
            cssCursor: buildCursorCssValue('nwse-resize', cursorCfg),
          },
          {
            label: 'Rotación',
            hint: 'Girar elemento',
            cssCursor: buildCursorCssValue('rotate', cursorCfg),
          },
          {
            label: 'Pluma',
            hint: 'Dibujo y nodos',
            cssCursor: buildCursorCssValue('pen', cursorCfg),
          },
          {
            label: 'Borrador',
            hint: 'Herramienta borrar',
            cssCursor: buildCursorCssValue('eraser', cursorCfg),
          },
          {
            label: 'Cuentagotas',
            hint: 'Capturar color',
            cssCursor: buildCursorCssValue('eyedropper', cursorCfg),
          },
          {
            label: 'Zoom',
            hint: 'Acercar vista',
            cssCursor: buildCursorCssValue('zoom-in', cursorCfg),
          },
        ];

        return (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <MousePointer2 className="w-5 h-5 layco-accent-text shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Cursores y herramientas
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Ajusta el tamaño, estilo visual y contraste de los cursores de Print App para mantener precisión al dibujar y escribir.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  applyCursorConfigToDocument(DEFAULT_CURSOR_CONFIG);
                  void handleUpdate({ cursorConfig: DEFAULT_CURSOR_CONFIG });
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DDD6FE] dark:border-slate-700 text-[11px] font-medium text-[#6D28D9] dark:text-violet-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar predeterminados</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Tamaño del cursor</span>
                  <span className="font-mono text-[11px] text-[#6D28D9]">{cursorCfg.sizePx ?? 32} px</span>
                </span>
                <input
                  type="range"
                  min="20"
                  max="48"
                  step="2"
                  value={cursorCfg.sizePx ?? 32}
                  onChange={(e) =>
                    updateCursorCfg({ sizePx: parseInt(e.target.value, 10) })
                  }
                  className="mt-2 w-full accent-[#6D28D9] cursor-pointer"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Estilo visual
                </span>
                <select
                  value={cursorCfg.style}
                  onChange={(e) =>
                    updateCursorCfg({
                      style: e.target.value as CursorVisualStyle,
                    })
                  }
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="print-app">Print App (Ilustrado PNG)</option>
                  <option value="classic">Clásico (Ilustrado PNG)</option>
                  <option value="minimal">Minimalista (Trazo vectorial)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Contraste
                </span>
                <select
                  value={cursorCfg.contrast}
                  onChange={(e) =>
                    updateCursorCfg({
                      contrast: e.target.value as CursorContrast,
                    })
                  }
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="standard">Estándar</option>
                  <option value="high">Alto contraste</option>
                </select>
              </label>
            </div>

            <div className="pt-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-2">
                Pruebas de cursor (Pasa el cursor sobre cada botón para probarlo)
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  ['default', 'Predeterminado'],
                  ['pointer', 'Apuntador'],
                  ['pen', 'Pluma'],
                  ['brush', 'Pincel'],
                  ['pencil', 'Lápiz'],
                  ['eyedropper', 'Cuentagotas'],
                  ['bucket', 'Bote de pintura'],
                  ['eraser', 'Borrador'],
                  ['zoom-in', 'Zoom (+ / -)'],
                  ['grab', 'Mano (Grab)'],
                  ['move', 'Mover'],
                ].map(([key, label]) => (
                  <div
                    key={key}
                    style={{ cursor: buildCursorCssValue(key as any, cursorCfg) }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-[#F8F7FC] dark:bg-[#121218] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[var(--layco-accent)] transition-colors select-none"
                  >
                    {label}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cursorCfg.showInteractionIndicators}
                  onChange={(e) =>
                    updateCursorCfg({
                      showInteractionIndicators: e.target.checked,
                    })
                  }
                />
                <span>Mostrar indicadores visuales de acción en cursores</span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Área de prueba de cursores (pasa el ratón por cada herramienta)
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">
                {testZones.map((zone) => (
                  <div
                    key={zone.label}
                    style={{ cursor: zone.cssCursor }}
                    className="h-16 rounded-xl border border-[#EDE9FE] dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800/80 hover:border-[#6D28D9] hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex flex-col items-center justify-center px-2 text-center transition-colors select-none"
                  >
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {zone.label}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {zone.hint}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Print App updates and Windows installer */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <MonitorDown className="w-5 h-5 layco-accent-text shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Print App y actualizaciones</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Descarga el instalador de Windows o comprueba actualizaciones sin salir de esta pantalla.</p>
          </div>
        </div>
        <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">Versión instalada</span>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{appVersion}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300" aria-live="polite">{updateStatus}</p>
          {release && <p className="text-[11px] text-slate-500 dark:text-slate-400">Publicación más reciente: {release.name || release.tag_name}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {downloadUrl ? (
            <a href={downloadUrl} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg layco-accent-btn text-xs font-medium">
              <Download className="w-4 h-4" />Descargar instalador para Windows
            </a>
          ) : <span className="text-[11px] text-slate-500 dark:text-slate-400">El instalador aparecerá aquí cuando se publique una versión.</span>}
          <button type="button" onClick={() => void handleCheckUpdates()} disabled={updateBusy} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${updateBusy ? 'animate-spin' : ''}`} />Comprobar actualizaciones
          </button>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">En Windows, las actualizaciones descargadas se aplican al cerrar y volver a abrir Print App. En la versión web, el botón descarga el instalador más reciente.</p>
      </section>

      {/* Local Storage & Backups */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <HardDrive className="w-5 h-5 layco-accent-text shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Almacenamiento local (IndexedDB) y respaldos
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Todos tus proyectos, plantillas personalizadas, imágenes originales intactas e historial de impresión se conservan en el navegador sin servidores externos.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleFullExport}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg layco-accent-btn text-xs font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar respaldo completo</span>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFullImport(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Restaurar respaldo completo</span>
          </button>
        </div>
      </section>
    </div>
  );
};
