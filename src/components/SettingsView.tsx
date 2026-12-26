import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  FolderSync,
  HardDrive,
  Keyboard,
  LayoutTemplate,
  MonitorDown,
  Moon,
  MousePointer2,
  Palette,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { PendulumPlayground } from './PendulumPlayground';
import {
  applyCursorConfigToDocument,
  buildCursorCssValue,
  DEFAULT_CURSOR_CONFIG,
} from '../lib/cursors';
import {
  DEFAULT_AI_PERMISSIONS,
  DEFAULT_AI_VOICE,
  DEFAULT_SETTINGS,
  exportFullWorkspaceBackup,
  importFullWorkspaceBackup,
} from '../lib/db';
import {
  GEMINI_TTS_VOICES,
  pickDefaultGeminiVoice,
  speakCompanionText,
  stopCompanionSpeech,
} from '../lib/voiceCompanion';
import { BASE_THEMES, resolveBaseThemeMeta } from '../lib/themeHarmony';
import {
  buildCvBaseFileName,
  clearCvRepositoryFolder,
  openCvRepositoryFolder,
  pickCvRepositoryFolder,
} from '../lib/cvRepository';
import {
  CURRENCY_PRESETS,
  DEFAULT_PRICING_CONFIG,
  calculatePrintPrice,
  formatMoney,
  normalizePricingConfig,
  type PricingColorComplexity,
  type PricingSizeTier,
} from '../lib/pricingCalculator';
import { saveBlobToUserDevice } from '../lib/platformAdapter';
import { PAPER_PRESETS } from '../lib/paperFormats';
import type {
  AiPermissionsConfig,
  AiVoiceConfig,
  AppSettings,
  BackgroundGradientPreset,
  CursorConfig,
  CursorContrast,
  CursorSize,
  CursorVisualStyle,
  GeminiTtsVoiceName,
  PaperOrientation,
  PaperPresetId,
  PricingCalculatorConfig,
  UnitType,
} from '../types/print';

type LatestRelease = {
  tag_name: string;
  name: string;
  body?: string;
  published_at?: string;
  assets: Array<{ name: string; browser_download_url: string; size: number }>;
};

type SettingsTabId =
  | 'apariencia'
  | 'editor'
  | 'ia'
  | 'cv-repo'
  | 'calculadora'
  | 'impresion'
  | 'cursores'
  | 'respaldos'
  | 'ayuda'
  | 'actualizaciones';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => Promise<void>;
  onWorkspaceRestored: () => Promise<void>;
  onBack?: () => void;
  onOpenCvRepo?: () => void;
  cvCount?: number;
  initialTab?: SettingsTabId;
}

const SETTINGS_TABS: Array<{
  id: SettingsTabId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'apariencia',
    label: 'Apariencia y Fondos',
    description: 'Obsidian, Diurno, degradado de fondo y acentos',
    icon: Palette,
  },
  {
    id: 'editor',
    label: 'Editor y Física UI',
    description: 'Unidades, transiciones, boing y balanceo',
    icon: Sliders,
  },
  {
    id: 'ia',
    label: 'Asistente IA y Permisos',
    description: 'Autonomía, voz ES/EN (F/M), internet y memoria',
    icon: Sparkles,
  },
  {
    id: 'cv-repo',
    label: 'Repositorio de CV',
    description: 'Carpeta dedicada y autoguardado por nombre',
    icon: FolderSync,
  },
  {
    id: 'calculadora',
    label: 'Calculadora de precios',
    description: 'Tarifas color/B/N, puntos y monedas',
    icon: Calculator,
  },
  {
    id: 'impresion',
    label: 'Impresión y Papel',
    description: 'Formato predeterminado y acciones rápidas',
    icon: Printer,
  },
  {
    id: 'cursores',
    label: 'Cursores',
    description: 'Estilo, tamaño, contraste y prueba',
    icon: MousePointer2,
  },
  {
    id: 'respaldos',
    label: 'Almacenamiento',
    description: 'Respaldo y restauración local',
    icon: HardDrive,
  },
  {
    id: 'ayuda',
    label: 'Atajos y Ayuda',
    description: 'Guía rápida de teclado y consejos',
    icon: Keyboard,
  },
  {
    id: 'actualizaciones',
    label: 'Actualizaciones e Instalador',
    description: 'Versión actual, progreso y descarga',
    icon: MonitorDown,
  },
];

const ACCENT_PRESETS = [
  { name: 'Violeta Estudio', type: 'gradient' as const, c1: '#6D28D9', c2: '#9333EA' },
  { name: 'Azul Ejecutivo', type: 'gradient' as const, c1: '#1D4ED8', c2: '#0EA5E9' },
  { name: 'Esmeralda', type: 'gradient' as const, c1: '#047857', c2: '#10B981' },
  { name: 'Amarillo Dorado', type: 'gradient' as const, c1: '#EAB308', c2: '#FACC15' },
  { name: 'Naranja Vibrante', type: 'gradient' as const, c1: '#EA580C', c2: '#F97316' },
  { name: 'Sunset Editorial', type: 'gradient' as const, c1: '#BE123C', c2: '#EA580C' },
  { name: 'Índigo Profundo', type: 'solid' as const, c1: '#4338CA', c2: '#6366F1' },
  { name: 'Grafito Pro', type: 'gradient' as const, c1: '#334155', c2: '#64748B' },
];

const BG_GRADIENT_PRESETS: Array<{
  id: BackgroundGradientPreset;
  name: string;
  desc: string;
  darkFrom: string;
  darkTo: string;
  lightFrom: string;
  lightTo: string;
}> = [
  {
    id: 'obsidian-purple',
    name: 'Obsidian Morado',
    desc: 'Negro y púrpura (por defecto)',
    darkFrom: '#07050D',
    darkTo: '#291152',
    lightFrom: '#F8F6FD',
    lightTo: '#E7DDFB',
  },
  {
    id: 'midnight-indigo',
    name: 'Noche Índigo',
    desc: 'Azul marino profundo',
    darkFrom: '#060812',
    darkTo: '#172554',
    lightFrom: '#F5F7FE',
    lightTo: '#DCE6FD',
  },
  {
    id: 'deep-cyan',
    name: 'Cian Profundo',
    desc: 'Petróleo y turquesa oscuro',
    darkFrom: '#050C12',
    darkTo: '#0E3A4A',
    lightFrom: '#F2FAFC',
    lightTo: '#D6EFF5',
  },
  {
    id: 'emerald-night',
    name: 'Esmeralda Nocturno',
    desc: 'Verde bosque sobrio',
    darkFrom: '#050F0B',
    darkTo: '#0F3D2E',
    lightFrom: '#F3FAF7',
    lightTo: '#D6F0E4',
  },
  {
    id: 'graphite-neutral',
    name: 'Carbón Neutro',
    desc: 'Gris oscuro sin tinte',
    darkFrom: '#09090D',
    darkTo: '#222430',
    lightFrom: '#F7F7FA',
    lightTo: '#E5E7EE',
  },
  {
    id: 'follow-accent',
    name: 'Seguir acento',
    desc: 'Se adapta a tu color principal',
    darkFrom: '#08060E',
    darkTo: '#6D28D9',
    lightFrom: '#F8F7FC',
    lightTo: '#DDD6FE',
  },
  {
    id: 'custom',
    name: 'Personalizado',
    desc: 'Elige tus dos colores',
    darkFrom: '#07050D',
    darkTo: '#291152',
    lightFrom: '#F8F6FD',
    lightTo: '#E7DDFB',
  },
];

const QUICK_ACTION_OPTIONS = [
  { id: 'import', label: 'Importar imágenes' },
  { id: 'templates', label: 'Plantillas' },
  { id: 'save', label: 'Guardar proyecto' },
  { id: 'pdf', label: 'Exportar PDF' },
];

const SHORTCUT_GROUPS: Array<{
  title: string;
  items: Array<{ keys: string; desc: string }>;
}> = [
  {
    title: 'Edición e historial',
    items: [
      { keys: 'Ctrl + Z', desc: 'Deshacer el último cambio en texto u objetos' },
      { keys: 'Ctrl + Y / Shift+Z', desc: 'Rehacer el cambio deshecho' },
      { keys: 'Ctrl + C / V / X', desc: 'Copiar, pegar o cortar elementos o texto' },
      { keys: 'Ctrl + D', desc: 'Duplicar el elemento seleccionado' },
      { keys: 'Supr / Backspace', desc: 'Eliminar elemento seleccionado' },
      { keys: 'Ctrl + S', desc: 'Guardar cambios inmediatamente' },
    ],
  },
  {
    title: 'Texto y formato',
    items: [
      { keys: 'Ctrl + B / I / U', desc: 'Negrita, cursiva o subrayado' },
      { keys: 'Ctrl + Enter', desc: 'Insertar salto de página en el cuerpo del documento' },
      { keys: 'Tab / Shift+Tab', desc: 'Avanzar sangría o nivel de lista' },
      { keys: 'Doble clic en hoja', desc: 'Editar texto directamente dentro de la hoja' },
      { keys: 'Doble clic en caja', desc: 'Editar contenido de cuadro de texto' },
      { keys: 'Clic derecho', desc: 'Cambiar tipografía, alineación, capa u opciones rápidas' },
    ],
  },
  {
    title: 'Lienzo, dibujo e impresión',
    items: [
      { keys: 'Ctrl + P', desc: 'Abrir vista previa e impresión directa' },
      { keys: 'Rueda + Ctrl', desc: 'Acercar o alejar la hoja' },
      { keys: 'Espacio + Arrastrar', desc: 'Desplazar el lienzo con la mano' },
      { keys: 'Shift + Redimensionar', desc: 'Mantener proporción exacta' },
      { keys: 'Flechas', desc: 'Mover selección 1 mm (Shift: 5 mm)' },
      { keys: 'Esc', desc: 'Salir de edición de texto o cancelar herramienta' },
    ],
  },
];

function formatBytesMb(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onWorkspaceRestored,
  onBack,
  onOpenCvRepo,
  cvCount = 0,
  initialTab,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab ?? 'apariencia');
  const [cvBusy, setCvBusy] = useState(false);
  const [simColor, setSimColor] = useState<'color' | 'grayscale'>('color');
  const [simSize, setSimSize] = useState<PricingSizeTier>('small');
  const [simComplexity, setSimComplexity] = useState<PricingColorComplexity>('medium');
  const [simImages, setSimImages] = useState(1);
  const [simEdits, setSimEdits] = useState(0);
  const [simCopies, setSimCopies] = useState(1);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [appVersion, setAppVersion] = useState('9.0.0 (Web)');
  const [release, setRelease] = useState<LatestRelease | null>(null);
  const [recentReleases, setRecentReleases] = useState<LatestRelease[]>([]);
  const [installerSizeBytes, setInstallerSizeBytes] = useState<number>(0);
  const [updateStatus, setUpdateStatus] = useState('Consultando versión disponible…');
  const [updateState, setUpdateState] = useState<string>('idle');
  const [downloadPercent, setDownloadPercent] = useState<number>(0);
  const [downloadSpeed, setDownloadSpeed] = useState<number>(0);
  const [downloadTransferred, setDownloadTransferred] = useState<number>(0);
  const [downloadTotal, setDownloadTotal] = useState<number>(0);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const [desktopReleaseNotes, setDesktopReleaseNotes] = useState<string | null>(null);
  const [desktopAvailableVersion, setDesktopAvailableVersion] = useState<string | null>(null);
  const [showReleaseNotes, setShowReleaseNotes] = useState<boolean>(false);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [newMemoryText, setNewMemoryText] = useState('');

  const aiPerms: AiPermissionsConfig = {
    ...DEFAULT_AI_PERMISSIONS,
    ...(settings.aiPermissions || {}),
  };
  const aiVoice: AiVoiceConfig = {
    ...DEFAULT_AI_VOICE,
    ...(settings.aiVoice || {}),
  };
  const aiMemory: string[] = Array.isArray(settings.aiCompanionMemory)
    ? settings.aiCompanionMemory
    : [];

  const cursorCfg: CursorConfig = {
    ...DEFAULT_CURSOR_CONFIG,
    ...(settings.cursorConfig || {}),
  };

  useEffect(() => {
    let active = true;
    const loadRelease = async () => {
      try {
        const response = await fetch(
          'https://api.github.com/repos/Layo12gamer/PrintApp/releases/latest',
          { headers: { Accept: 'application/vnd.github+json' } }
        );
        if (!response.ok) throw new Error('Todavía no hay una versión pública disponible.');
        const data = (await response.json()) as LatestRelease;
        const installer = data.assets.find((asset) =>
          asset.name.toLowerCase().endsWith('.exe')
        );
        if (!active) return;
        setRelease(data);
        setDownloadUrl(installer?.browser_download_url ?? null);
        setInstallerSizeBytes(installer?.size ?? 0);
        setLastCheckedAt(Date.now());
        // Fetch recent releases list for clean browsing
        fetch('https://api.github.com/repos/Layo12gamer/PrintApp/releases?per_page=8', {
          headers: { Accept: 'application/vnd.github+json' },
        })
          .then((r) => (r.ok ? r.json() : []))
          .then((list) => {
            if (active && Array.isArray(list)) setRecentReleases(list as LatestRelease[]);
          })
          .catch(() => undefined);
        if (!window.printAppDesktop) {
          setUpdateState(installer ? 'available' : 'current');
          setUpdateStatus(
            installer
              ? `Última publicación en GitHub: ${data.tag_name}`
              : 'La publicación no incluye todavía el instalador.'
          );
        }
      } catch (error) {
        if (active && !window.printAppDesktop) {
          setLastCheckedAt(Date.now());
          setUpdateState('error');
          setUpdateStatus(
            error instanceof Error ? error.message : 'No se pudo consultar la versión.'
          );
        }
      }
    };
    if (window.printAppDesktop) {
      window.printAppDesktop
        .getVersion()
        .then((version) => {
          if (active) setAppVersion(version);
        })
        .catch(() => undefined);
      const unsubscribe = window.printAppDesktop.onUpdateStatus((payload) => {
        if (!active) return;
        setUpdateState(payload.state);
        if (payload.checkedAt) setLastCheckedAt(payload.checkedAt);
        if (payload.state === 'checking') {
          setUpdateStatus('Buscando actualizaciones…');
        } else if (payload.state === 'available') {
          if (payload.version) setDesktopAvailableVersion(payload.version);
          if (payload.releaseNotes) setDesktopReleaseNotes(payload.releaseNotes);
          setUpdateStatus(
            payload.autoDownload === false
              ? `Nueva versión ${payload.version ?? ''} disponible para descargar.`
              : `Nueva versión ${payload.version ?? ''} encontrada. Descargando…`
          );
        } else if (payload.state === 'downloading') {
          setDownloadPercent(payload.percent ?? 0);
          setDownloadSpeed(payload.bytesPerSecond ?? 0);
          setDownloadTransferred(payload.transferred ?? 0);
          setDownloadTotal(payload.total ?? 0);
          setUpdateStatus(`Descargando actualización: ${payload.percent ?? 0}%`);
        } else if (payload.state === 'downloaded') {
          setDownloadPercent(100);
          if (payload.version) setDesktopAvailableVersion(payload.version);
          setUpdateStatus(
            payload.message ??
              'Actualización lista. Se reemplazarán solo los archivos necesarios conservando tu tema y proyectos.'
          );
        } else if (payload.state === 'installing') {
          setDownloadPercent(100);
          setUpdateStatus(
            payload.message ??
              'Reemplazando archivos en silencio y conservando tu tema y proyectos…'
          );
        } else if (payload.state === 'current') {
          setUpdateStatus(`Print App está actualizada (${payload.version ?? appVersion}).`);
        } else if (payload.state === 'error') {
          setUpdateStatus(payload.message ?? 'No se pudo actualizar.');
        }
      });
      void loadRelease();
      return () => {
        active = false;
        unsubscribe();
      };
    }
    void loadRelease();
    return () => {
      active = false;
    };
  }, [appVersion]);

  const handleCheckUpdates = async () => {
    setUpdateBusy(true);
    try {
      if (window.printAppDesktop) {
        setUpdateState('checking');
        const result = await window.printAppDesktop.checkForUpdates();
        setUpdateState(result.state);
        setLastCheckedAt(Date.now());
        if (result.state === 'error') setUpdateStatus(result.message ?? 'No se pudo comprobar.');
        else if (result.state === 'development')
          setUpdateStatus(
            'Las actualizaciones automáticas funcionan en la versión de Windows instalada.'
          );
        else
          setUpdateStatus(
            'Comprobación iniciada. Te avisaremos si hay una nueva versión.'
          );
      } else {
        setUpdateState('checking');
        const response = await fetch(
          'https://api.github.com/repos/Layo12gamer/PrintApp/releases/latest',
          { headers: { Accept: 'application/vnd.github+json' } }
        );
        if (!response.ok) throw new Error('No hay una versión pública disponible todavía.');
        const data = (await response.json()) as LatestRelease;
        const installer = data.assets.find((asset) =>
          asset.name.toLowerCase().endsWith('.exe')
        );
        setRelease(data);
        setDownloadUrl(installer?.browser_download_url ?? null);
        setInstallerSizeBytes(installer?.size ?? 0);
        setLastCheckedAt(Date.now());
        setUpdateState(installer ? 'available' : 'current');
        setUpdateStatus(
          installer
            ? `Última versión disponible: ${data.tag_name}`
            : 'No se encontró el instalador en la última publicación.'
        );
      }
    } catch (error) {
      setLastCheckedAt(Date.now());
      setUpdateState('error');
      setUpdateStatus(
        error instanceof Error ? error.message : 'No se pudo comprobar la actualización.'
      );
    } finally {
      setUpdateBusy(false);
    }
  };

  const handleDownloadDesktopUpdate = async () => {
    if (!window.printAppDesktop?.downloadUpdate) return;
    setUpdateBusy(true);
    try {
      const res = await window.printAppDesktop.downloadUpdate();
      if (res.state === 'error') setUpdateStatus(res.message ?? 'No se pudo descargar.');
      else setUpdateStatus('Descargando actualización en segundo plano…');
    } finally {
      setUpdateBusy(false);
    }
  };

  const handleInstallDesktopUpdate = async () => {
    if (!window.printAppDesktop?.installUpdate) return;
    setUpdateBusy(true);
    setUpdateState('installing');
    setUpdateStatus('Reemplazando archivos en silencio sin perder tu tema ni proyectos…');
    try {
      const res = await window.printAppDesktop.installUpdate({ silent: true });
      if (!res.ok) {
        setUpdateState('error');
        setUpdateStatus(res.message ?? 'No se pudo iniciar la instalación.');
      }
    } finally {
      setUpdateBusy(false);
    }
  };

  const handleUpdate = async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    await onSaveSettings(next);
    if (
      window.printAppDesktop?.setUpdaterPrefs &&
      ('autoCheckUpdates' in patch || 'autoDownloadUpdates' in patch)
    ) {
      void window.printAppDesktop.setUpdaterPrefs({
        autoCheck: next.autoCheckUpdates !== false,
        autoDownload: next.autoDownloadUpdates !== false,
      });
    }
    setStatusMessage('Configuración guardada localmente.');
    setTimeout(() => setStatusMessage(null), 2200);
  };

  const updateCursorConfig = (patch: Partial<CursorConfig>) => {
    const merged: CursorConfig = { ...cursorCfg, ...patch };
    applyCursorConfigToDocument(merged);
    void handleUpdate({ cursorConfig: merged });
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
        err instanceof Error ? err.message : 'Error al exportar respaldo completo.'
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
    void handleUpdate({ quickActions: next });
  };

  const activeMeta = SETTINGS_TABS.find((t) => t.id === activeTab) ?? SETTINGS_TABS[0];
  const ActiveIcon = activeMeta.icon;
  const activeBgPreset = settings.bgGradientPreset || 'obsidian-purple';
  const bgIntensity = settings.bgGradientIntensity ?? 0.78;
  const isDarkMode = settings.themeMode === 'dark';

  return (
    <div className="flex-1 flex flex-col min-h-0 layco-shell-bg overflow-hidden">
      {/* Top Header Strip */}
      <header className="layco-header-grad border-b px-6 py-4 shrink-0">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer shrink-0"
                title="Volver a Inicio"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Inicio
              </button>
            )}
            <div className="w-10 h-10 rounded-xl layco-accent-btn flex items-center justify-center shrink-0">
              <ActiveIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                Configuración
              </h1>
              <p className="text-xs text-slate-600 dark:text-[#B9ADD6]">
                {activeMeta.label} · {activeMeta.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {statusMessage && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full layco-pill-active text-xs font-medium layco-reveal">
                <Check className="w-3.5 h-3.5" />
                {statusMessage}
              </span>
            )}
            {errorMessage && (
              <span className="px-3 py-1.5 rounded-full bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/30 text-xs font-medium layco-reveal">
                {errorMessage}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Layout */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 max-w-6xl w-full mx-auto overflow-hidden">
        {/* Category Navigation */}
        <nav className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--layco-border)] p-3 lg:p-4 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto">
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-layco-tilt=""
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all shrink-0 cursor-pointer ${
                  active
                    ? 'layco-pill-active'
                    : 'text-slate-700 dark:text-[#CFC5EA] hover:bg-black/5 dark:hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{tab.label}</div>
                  <div className="hidden lg:block text-[10.5px] opacity-70 truncate">
                    {tab.description}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Tab Content */}
        <main className="flex-1 overflow-y-auto p-5 lg:p-6">
          <div key={activeTab} className="layco-reveal space-y-5">
            {/* ── 1. APARIENCIA, TEMAS Y DEGRADADOS DE FONDO ── */}
            {activeTab === 'apariencia' && (
              <>
                <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Temas base del estudio ({BASE_THEMES.length})
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[#B9ADD6] mt-0.5">
                      Elige la atmósfera principal de la interfaz. Las hojas imprimibles siempre permanecen en blanco puro.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {BASE_THEMES.map((theme) => {
                      const activeMeta = resolveBaseThemeMeta(
                        settings.baseTheme,
                        settings.themeMode
                      );
                      const isActive = activeMeta.id === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() =>
                            void handleUpdate({
                              baseTheme: theme.id,
                              themeMode: theme.isDark ? 'dark' : 'light',
                              bgGradientFrom: theme.bgFrom,
                              bgGradientTo: theme.bgTo,
                              bgGradientPreset: 'custom',
                            })
                          }
                          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'border-[var(--layco-accent)] ring-1 ring-[var(--layco-accent-ring)] bg-[var(--layco-accent-soft)]'
                              : 'border-[var(--layco-border)] hover:border-slate-400 dark:hover:border-zinc-500'
                          }`}
                        >
                          <div
                            className="h-14 rounded-lg border p-2 flex flex-col justify-between mb-2.5"
                            style={{
                              backgroundColor: theme.swatchBg,
                              borderColor: theme.borderHex,
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <div
                                className="h-2 w-12 rounded-sm"
                                style={{ backgroundColor: theme.borderHex }}
                              />
                              <div
                                className="h-2 w-5 rounded-sm"
                                style={{ backgroundColor: theme.swatchAccent }}
                              />
                            </div>
                            <div className="flex gap-1.5">
                              <div
                                className="flex-1 h-5 rounded-sm border"
                                style={{
                                  backgroundColor: theme.swatchSurface,
                                  borderColor: theme.borderHex,
                                }}
                              />
                              <div
                                className="w-7 h-5 rounded-sm border"
                                style={{
                                  backgroundColor: theme.panelBase,
                                  borderColor: theme.borderHex,
                                }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                              {theme.isDark ? (
                                <Moon className="w-3.5 h-3.5" style={{ color: theme.swatchAccent }} />
                              ) : (
                                <Sun className="w-3.5 h-3.5 text-amber-500" />
                              )}
                              {theme.label}
                            </span>
                            {isActive && (
                              <span className="text-[10px] font-semibold layco-accent-text">
                                Activo
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-slate-500 dark:text-zinc-400 mt-1 leading-snug">
                            {theme.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Ambient Background Gradient Picker */}
                <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Fondo y degradado ambiental
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-[#B9ADD6] mt-0.5">
                        Elige el degradado del fondo (por defecto <strong>Obsidian Morado</strong>) y ajusta su intensidad para que se note suave o marcado.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full layco-pill-active font-mono text-[10.5px] font-semibold">
                      {Math.round(bgIntensity * 100)}% intensidad
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {BG_GRADIENT_PRESETS.map((preset) => {
                      const active = activeBgPreset === preset.id;
                      const previewFrom =
                        preset.id === 'custom'
                          ? settings.bgGradientFrom || (isDarkMode ? preset.darkFrom : preset.lightFrom)
                          : isDarkMode
                            ? preset.darkFrom
                            : preset.lightFrom;
                      const previewTo =
                        preset.id === 'follow-accent'
                          ? isDarkMode
                            ? settings.accentColor
                            : settings.accentGradientTo || settings.accentColor
                          : preset.id === 'custom'
                            ? settings.bgGradientTo || (isDarkMode ? preset.darkTo : preset.lightTo)
                            : isDarkMode
                              ? preset.darkTo
                              : preset.lightTo;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-layco-tilt=""
                          onClick={() =>
                            void handleUpdate({
                              bgGradientPreset: preset.id,
                              ...(preset.id === 'custom'
                                ? {
                                    bgGradientFrom: settings.bgGradientFrom || previewFrom,
                                    bgGradientTo: settings.bgGradientTo || previewTo,
                                  }
                                : {}),
                            })
                          }
                          className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[var(--layco-accent)] ring-2 ring-[var(--layco-accent-ring)] layco-pill-active'
                              : 'layco-neutral-btn'
                          }`}
                        >
                          <div
                            className="h-9 w-full rounded-lg border border-white/15 mb-2 shadow-inner"
                            style={{
                              background: `radial-gradient(60px 30px at 20% 0%, ${previewTo}, transparent), linear-gradient(135deg, ${previewFrom}, ${previewTo})`,
                            }}
                          />
                          <div className="text-[11px] font-semibold truncate">{preset.name}</div>
                          <div className="text-[10px] opacity-70 truncate">{preset.desc}</div>
                        </button>
                      );
                    })}
                  </div>

                  {activeBgPreset === 'custom' && (
                    <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--layco-border)] layco-reveal">
                      <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl layco-neutral-btn text-xs">
                        <span className="font-medium">Fondo base</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={settings.bgGradientFrom || (isDarkMode ? '#07050D' : '#F8F6FD')}
                            onChange={(e) =>
                              void handleUpdate({
                                bgGradientPreset: 'custom',
                                bgGradientFrom: e.target.value,
                              })
                            }
                            className="w-7 h-7 rounded-md cursor-pointer border-0 bg-transparent"
                          />
                          <span className="font-mono text-[11px] uppercase">
                            {settings.bgGradientFrom || (isDarkMode ? '#07050D' : '#F8F6FD')}
                          </span>
                        </div>
                      </label>
                      <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl layco-neutral-btn text-xs">
                        <span className="font-medium">Brillo del degradado</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={settings.bgGradientTo || (isDarkMode ? '#291152' : '#E7DDFB')}
                            onChange={(e) =>
                              void handleUpdate({
                                bgGradientPreset: 'custom',
                                bgGradientTo: e.target.value,
                              })
                            }
                            className="w-7 h-7 rounded-md cursor-pointer border-0 bg-transparent"
                          />
                          <span className="font-mono text-[11px] uppercase">
                            {settings.bgGradientTo || (isDarkMode ? '#291152' : '#E7DDFB')}
                          </span>
                        </div>
                      </label>
                    </div>
                  )}

                  <div className="space-y-1.5 pt-2 border-t border-[var(--layco-border)]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-[#DCD4F2]">
                        Intensidad visible del degradado de fondo
                      </span>
                      <span className="text-[11px] font-mono opacity-80">
                        {bgIntensity < 0.35 ? 'Muy sutil' : bgIntensity < 0.7 ? 'Equilibrado' : 'Vívido'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={bgIntensity}
                      onChange={(e) =>
                        void handleUpdate({ bgGradientIntensity: parseFloat(e.target.value) })
                      }
                      className="w-full cursor-pointer"
                    />
                  </div>
                </section>

                {/* Accent Color / Gradient Picker */}
                <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Color de acento de botones y selección
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-[#B9ADD6] mt-0.5">
                        Afecta botones principales, pestañas activas, bordes de selección y resaltados en todo el estudio.
                      </p>
                    </div>
                    <div className="inline-flex rounded-xl border border-[var(--layco-neutral-border)] p-0.5 bg-slate-100/70 dark:bg-[#0D0916]">
                      {(['solid', 'gradient'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => void handleUpdate({ accentType: mode })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            settings.accentType === mode
                              ? 'layco-pill-active'
                              : 'text-slate-600 dark:text-[#A99DC9]'
                          }`}
                        >
                          {mode === 'solid' ? 'Sólido' : 'Degradado'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {ACCENT_PRESETS.map((preset) => {
                      const active =
                        settings.accentColor.toLowerCase() === preset.c1.toLowerCase() &&
                        settings.accentType === preset.type;
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          data-layco-tilt=""
                          onClick={() =>
                            void handleUpdate({
                              accentType: preset.type,
                              accentColor: preset.c1,
                              accentGradientTo: preset.c2,
                            })
                          }
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active ? 'layco-pill-active' : 'layco-neutral-btn'
                          }`}
                        >
                          <span
                            className="w-7 h-7 rounded-lg shrink-0 shadow-xs border border-white/25"
                            style={{
                              background:
                                preset.type === 'gradient'
                                  ? `linear-gradient(135deg, ${preset.c1}, ${preset.c2})`
                                  : preset.c1,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold truncate">{preset.name}</div>
                            <div className="text-[10px] opacity-70 capitalize">{preset.type}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--layco-border)]">
                    <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl layco-neutral-btn text-xs">
                      <span className="font-medium">Color primario</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={settings.accentColor}
                          onChange={(e) => void handleUpdate({ accentColor: e.target.value })}
                          className="w-7 h-7 rounded-md cursor-pointer border-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] uppercase">{settings.accentColor}</span>
                      </div>
                    </label>
                    <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl layco-neutral-btn text-xs">
                      <span className="font-medium">Color secundario (degradado)</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={settings.accentGradientTo || '#7C3AED'}
                          onChange={(e) =>
                            void handleUpdate({ accentGradientTo: e.target.value })
                          }
                          className="w-7 h-7 rounded-md cursor-pointer border-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] uppercase">
                          {settings.accentGradientTo || '#7C3AED'}
                        </span>
                      </div>
                    </label>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--layco-border)]">
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                        Densidad de paneles
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'comfortable', label: 'Cómoda' },
                            { id: 'compact', label: 'Compacta' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => void handleUpdate({ uiDensity: opt.id })}
                            className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                              (settings.uiDensity || 'comfortable') === opt.id
                                ? 'layco-pill-active'
                                : 'layco-neutral-btn'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                        Estilo de esquinas
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'rounded', label: 'Redondeado' },
                            { id: 'sharp', label: 'Editorial' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => void handleUpdate({ uiCornerStyle: opt.id })}
                            className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                              (settings.uiCornerStyle || 'rounded') === opt.id
                                ? 'layco-pill-active'
                                : 'layco-neutral-btn'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Independent Button Color Customization */}
                <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Color de botones (independiente del fondo)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                        Elige un color exclusivo para los botones principales sin alterar el fondo degradado ni los paneles.
                      </p>
                    </div>
                    <div className="inline-flex rounded-xl border border-[var(--layco-neutral-border)] p-0.5 bg-black/[0.03] dark:bg-black/30">
                      {(
                        [
                          { id: 'follow-accent', label: 'Seguir acento' },
                          { id: 'custom', label: 'Personalizado' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => void handleUpdate({ buttonColorMode: opt.id })}
                          className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            (settings.buttonColorMode || 'follow-accent') === opt.id
                              ? 'layco-pill-active'
                              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {settings.buttonColorMode === 'custom' && (
                    <div className="space-y-4 pt-2 border-t border-[var(--layco-border)] layco-reveal">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                          Estilo de relleno de los botones
                        </span>
                        <div className="inline-flex rounded-xl border border-[var(--layco-neutral-border)] p-0.5 bg-black/[0.03] dark:bg-black/30">
                          {(['solid', 'gradient'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => void handleUpdate({ buttonColorType: mode })}
                              className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                (settings.buttonColorType || 'gradient') === mode
                                  ? 'layco-pill-active'
                                  : 'text-slate-600 dark:text-zinc-400'
                              }`}
                            >
                              {mode === 'solid' ? 'Sólido' : 'Degradado'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          ...ACCENT_PRESETS,
                          { name: 'Negro Puro', type: 'solid' as const, c1: '#18181B', c2: '#27272A' },
                        ].map((preset) => {
                          const active =
                            (settings.buttonColor || '').toLowerCase() === preset.c1.toLowerCase() &&
                            (settings.buttonColorType || 'gradient') === preset.type;
                          return (
                            <button
                              key={`btn-${preset.name}`}
                              type="button"
                              onClick={() =>
                                void handleUpdate({
                                  buttonColorType: preset.type,
                                  buttonColor: preset.c1,
                                  buttonColorTo: preset.c2,
                                })
                              }
                              className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                                active ? 'layco-pill-active' : 'layco-neutral-btn'
                              }`}
                            >
                              <span
                                className="w-6 h-6 rounded-lg shrink-0 border border-white/25"
                                style={{
                                  background:
                                    preset.type === 'gradient'
                                      ? `linear-gradient(135deg, ${preset.c1}, ${preset.c2})`
                                      : preset.c1,
                                }}
                              />
                              <span className="text-[10.5px] font-semibold truncate">
                                {preset.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3">
                        <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl layco-neutral-btn text-xs">
                          <span className="font-medium">Color inicial</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={settings.buttonColor || settings.accentColor || '#6D28D9'}
                              onChange={(e) =>
                                void handleUpdate({ buttonColor: e.target.value })
                              }
                              className="w-7 h-7 rounded-md cursor-pointer border-0 bg-transparent"
                            />
                            <span className="font-mono text-[11px] uppercase">
                              {settings.buttonColor || settings.accentColor || '#6D28D9'}
                            </span>
                          </div>
                        </label>
                        {(settings.buttonColorType || 'gradient') === 'gradient' && (
                          <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl layco-neutral-btn text-xs">
                            <span className="font-medium">Color final</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={settings.buttonColorTo || settings.accentGradientTo || '#9333EA'}
                                onChange={(e) =>
                                  void handleUpdate({ buttonColorTo: e.target.value })
                                }
                                className="w-7 h-7 rounded-md cursor-pointer border-0 bg-transparent"
                              />
                              <span className="font-mono text-[11px] uppercase">
                                {settings.buttonColorTo || settings.accentGradientTo || '#9333EA'}
                              </span>
                            </div>
                          </label>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[var(--layco-border)] flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Vista previa instantánea con contraste automático de texto
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                          >
                            Botón principal
                          </button>
                          <button
                            type="button"
                            className="h-9 px-3.5 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                          >
                            Botón neutro
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}

            {/* ── 2. EDITOR, TRANSICIONES Y FÍSICA UI ── */}
            {activeTab === 'editor' && (
              <>
                <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Comportamiento del editor
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                        Unidad de medida predeterminada
                      </span>
                      <select
                        value={settings.defaultUnit}
                        onChange={(e) =>
                          void handleUpdate({ defaultUnit: e.target.value as UnitType })
                        }
                        className="w-full h-9 px-3 rounded-xl layco-neutral-btn text-xs font-medium"
                      >
                        <option value="mm">Milímetros (mm)</option>
                        <option value="cm">Centímetros (cm)</option>
                        <option value="in">Pulgadas (in)</option>
                        <option value="px">Píxeles (px)</option>
                      </select>
                    </label>

                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer mt-auto">
                      <div>
                        <div className="text-xs font-semibold">Corrector ortográfico</div>
                        <div className="text-[10.5px] opacity-70">
                          Subraya posibles errores al redactar
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.spellCheckEnabled ?? true}
                        onChange={(e) =>
                          void handleUpdate({ spellCheckEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--layco-border)]">
                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold">Reglas visibles al abrir</div>
                        <div className="text-[10.5px] opacity-70">
                          Muestra medidas reales en el borde
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.showRulers ?? true}
                        onChange={(e) => void handleUpdate({ showRulers: e.target.checked })}
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold">Guías de margen visibles</div>
                        <div className="text-[10.5px] opacity-70">
                          Desactívalas para ver la hoja completamente limpia
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.showMarginGuides ?? true}
                        onChange={(e) =>
                          void handleUpdate({ showMarginGuides: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </label>
                  </div>
                </section>

                <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 layco-accent-text" />
                      Física de interfaz, boing y balanceo
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[#B9ADD6] mt-0.5">
                      Controla los cierres suaves, el balanceo con el mouse y el rebote elástico al arrastrar y soltar herramientas o formas.
                    </p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold">Cierres y transiciones suaves</div>
                        <div className="text-[10.5px] opacity-70">
                          Ventanas y pestañas animadas
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.smoothTransitionsEnabled ?? true}
                        onChange={(e) =>
                          void handleUpdate({ smoothTransitionsEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold">Animación «boing» al soltar</div>
                        <div className="text-[10.5px] opacity-70">
                          Rebote elástico al insertar formas o fotos
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.boingDropEnabled ?? true}
                        onChange={(e) =>
                          void handleUpdate({ boingDropEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold">Balanceo con el mouse</div>
                        <div className="text-[10.5px] opacity-70">
                          Inclinación 3D sutil en tarjetas y botones
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.mouseSwayEnabled ?? true}
                        onChange={(e) =>
                          void handleUpdate({ mouseSwayEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                      <div>
                        <div className="text-xs font-semibold">Balanceo al arrastrar</div>
                        <div className="text-[10.5px] opacity-70">
                          Oscilación en herramientas y plantillas
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.dragDropWobbleEnabled ?? true}
                        onChange={(e) =>
                          void handleUpdate({ dragDropWobbleEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[var(--layco-border)]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-[#DCD4F2]">
                        Fuerza del balanceo y boing
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-md layco-pill-active">
                        {Math.round((settings.dragDropWobbleStrength ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2}
                      step={0.1}
                      disabled={
                        settings.dragDropWobbleEnabled === false &&
                        settings.boingDropEnabled === false &&
                        settings.mouseSwayEnabled === false
                      }
                      value={settings.dragDropWobbleStrength ?? 1}
                      onChange={(e) =>
                        void handleUpdate({
                          dragDropWobbleStrength: parseFloat(e.target.value),
                        })
                      }
                      className="w-full cursor-pointer disabled:opacity-40"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 dark:text-[#9D8FC2]">
                      <span>Sutil (20%)</span>
                      <span>Equilibrado (100%)</span>
                      <span>Expresivo (200%)</span>
                    </div>
                  </div>

                  <PendulumPlayground
                    enabled={settings.dragDropWobbleEnabled !== false}
                    strength={settings.dragDropWobbleStrength ?? 1}
                  />
                </section>
              </>
            )}

            {/* ── 3. IMPRESIÓN Y PAPEL ── */}
            {activeTab === 'impresion' && (
              <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <LayoutTemplate className="w-4 h-4 layco-accent-text" />
                  Papelería predeterminada para nuevos proyectos
                </h3>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <label className="space-y-1.5 block">
                    <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                      Tamaño de papel
                    </span>
                    <select
                      value={settings.defaultPaperPreset}
                      onChange={(e) =>
                        void handleUpdate({
                          defaultPaperPreset: e.target.value as PaperPresetId,
                        })
                      }
                      className="w-full h-9 px-3 rounded-xl layco-neutral-btn text-xs font-medium"
                    >
                      {PAPER_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                      Orientación
                    </span>
                    <select
                      value={settings.defaultOrientation}
                      onChange={(e) =>
                        void handleUpdate({
                          defaultOrientation: e.target.value as PaperOrientation,
                        })
                      }
                      className="w-full h-9 px-3 rounded-xl layco-neutral-btn text-xs font-medium"
                    >
                      <option value="vertical">Vertical</option>
                      <option value="horizontal">Horizontal</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                      Margen inicial (mm)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={settings.defaultMarginMm}
                      onChange={(e) =>
                        void handleUpdate({
                          defaultMarginMm: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 px-3 rounded-xl layco-neutral-btn text-xs font-mono"
                    />
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                      Espaciado (mm)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={settings.defaultSpacingMm}
                      onChange={(e) =>
                        void handleUpdate({
                          defaultSpacingMm: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 px-3 rounded-xl layco-neutral-btn text-xs font-mono"
                    />
                  </label>
                </div>

                <div className="pt-3 border-t border-[var(--layco-border)] space-y-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                    Acciones rápidas en inicio
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_ACTION_OPTIONS.map((opt) => {
                      const active = settings.quickActions.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleQuickAction(opt.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                            active ? 'layco-pill-active' : 'layco-neutral-btn'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* ── 4. CURSORES (SINGLE LIVE PREVIEW) ── */}
            {activeTab === 'cursores' && (
              <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Cursores personalizados
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[#B9ADD6] mt-0.5">
                      Ajusta la apariencia del puntero y pruébalo en la zona interactiva.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateCursorConfig(DEFAULT_CURSOR_CONFIG)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restablecer
                  </button>
                </div>

                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                  <span className="text-xs font-semibold">
                    Mostrar indicadores de interacción en el cursor
                  </span>
                  <input
                    type="checkbox"
                    checked={cursorCfg.showInteractionIndicators}
                    onChange={(e) =>
                      updateCursorConfig({ showInteractionIndicators: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                  />
                </label>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                      Estilo visual
                    </span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          { id: 'print-app', label: 'Print App' },
                          { id: 'classic', label: 'Clásico' },
                          { id: 'minimal', label: 'Minimalista' },
                        ] as Array<{ id: CursorVisualStyle; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateCursorConfig({ style: opt.id })}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold text-left cursor-pointer ${
                            cursorCfg.style === opt.id
                              ? 'layco-pill-active'
                              : 'layco-neutral-btn'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                      Tamaño
                    </span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          { id: 'compact', label: 'Compacto' },
                          { id: 'normal', label: 'Estándar' },
                          { id: 'large', label: 'Grande' },
                        ] as Array<{ id: CursorSize; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateCursorConfig({ size: opt.id })}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold text-left cursor-pointer ${
                            cursorCfg.size === opt.id
                              ? 'layco-pill-active'
                              : 'layco-neutral-btn'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-[#DCD4F2]">
                      Contraste
                    </span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          { id: 'standard', label: 'Estándar' },
                          { id: 'high', label: 'Alto contraste' },
                        ] as Array<{ id: CursorContrast; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateCursorConfig({ contrast: opt.id })}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold text-left cursor-pointer ${
                            cursorCfg.contrast === opt.id
                              ? 'layco-pill-active'
                              : 'layco-neutral-btn'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Single Clean Live Cursor Preview Zone */}
                <div className="pt-3 border-t border-[var(--layco-border)] space-y-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                    Zona de prueba interactiva (pasa el mouse sobre cada bloque)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {(
                      [
                        { key: 'default', label: 'Normal' },
                        { key: 'pointer', label: 'Botón' },
                        { key: 'text', label: 'Texto' },
                        { key: 'move', label: 'Mover' },
                        { key: 'crosshair', label: 'Dibujo' },
                      ] as const
                    ).map((z) => (
                      <div
                        key={z.key}
                        style={{ cursor: buildCursorCssValue(z.key, cursorCfg) }}
                        className="h-16 rounded-xl border border-dashed border-[var(--layco-neutral-border)] bg-white/70 dark:bg-[#0D0916] flex items-center justify-center text-[11px] font-medium text-slate-700 dark:text-[#DCD4F2] select-none hover:border-[var(--layco-accent)] transition-colors"
                      >
                        {z.label}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ── 5. ALMACENAMIENTO Y RESPALDOS ── */}
            {activeTab === 'respaldos' && (
              <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Respaldo completo del espacio de trabajo
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-[#B9ADD6] mt-0.5">
                    Todos tus proyectos, imágenes, plantillas guardadas y trabajos de impresión viven en IndexedDB dentro de tu dispositivo. Exporta un archivo JSON para resguardarlos o moverlos de equipo.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void handleFullExport()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Exportar respaldo completo (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => restoreInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Restaurar desde respaldo
                  </button>
                  <input
                    ref={restoreInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFullImport(file);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="pt-4 border-t border-[var(--layco-border)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-[#EAE6F5]">
                      Restablecer preferencias de interfaz
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-[#A99DC9]">
                      No borra tus proyectos ni documentos guardados.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSaveSettings(DEFAULT_SETTINGS)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Valores por defecto
                  </button>
                </div>
              </section>
            )}

            {/* ── REPOSITORIO DE CV ── */}
            {activeTab === 'cv-repo' && (
              <div className="space-y-4">
                <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <FolderSync className="w-4 h-4 layco-accent-text" />
                        Repositorio de CV
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-[#B9ADD6] leading-relaxed">
                        Al activarlo, aparece el acceso directo <strong>Repositorio de CV</strong> en la barra lateral de Inicio para buscar, editar, imprimir o crear currículums (con <strong>CV Clásico Banda Azul</strong> por defecto) y guardarlos automáticamente con el nombre de la persona.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl layco-neutral-btn cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={settings.cvRepoEnabled ?? false}
                        onChange={(e) =>
                          void handleUpdate({ cvRepoEnabled: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                      />
                      <span className="text-xs font-semibold">
                        {settings.cvRepoEnabled ? 'Activado' : 'Desactivado'}
                      </span>
                    </label>
                  </div>

                  {settings.cvRepoEnabled && (
                    <div className="layco-reveal space-y-4 pt-4 border-t border-[var(--layco-border)]">
                      {/* Folder Picker */}
                      <div className="rounded-xl border border-[var(--layco-border)] bg-black/5 dark:bg-[#0D0917]/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#A598C7]">
                            Carpeta de guardado automático
                          </div>
                          <div className="text-xs font-mono text-slate-900 dark:text-white truncate">
                            {settings.cvRepoFolderPath?.trim()
                              ? settings.cvRepoFolderPath
                              : 'Sin carpeta configurada todavía (se usará Descargas)'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-[#9D8FC2]">
                            {cvCount} {cvCount === 1 ? 'CV guardado' : 'CVs guardados'} actualmente en tu biblioteca local.
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={cvBusy}
                            onClick={async () => {
                              setCvBusy(true);
                              try {
                                const res = await pickCvRepositoryFolder();
                                if (res.ok && res.folderPath) {
                                  await handleUpdate({ cvRepoFolderPath: res.folderPath });
                                } else if (res.message) {
                                  setErrorMessage(res.message);
                                  window.setTimeout(() => setErrorMessage(null), 3200);
                                }
                              } finally {
                                setCvBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            {settings.cvRepoFolderPath ? 'Cambiar carpeta' : 'Elegir carpeta'}
                          </button>

                          {settings.cvRepoFolderPath &&
                            Boolean(window.printAppDesktop?.openFolder) && (
                              <button
                                type="button"
                                onClick={() =>
                                  void openCvRepositoryFolder(settings.cvRepoFolderPath)
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Abrir
                              </button>
                            )}

                          {settings.cvRepoFolderPath && (
                            <button
                              type="button"
                              onClick={async () => {
                                await clearCvRepositoryFolder();
                                await handleUpdate({ cvRepoFolderPath: '' });
                              }}
                              className="p-2 rounded-xl layco-neutral-btn text-rose-500 cursor-pointer"
                              title="Quitar carpeta vinculada"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Naming Pattern */}
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-slate-800 dark:text-[#E5DCFA]">
                          Formato del nombre de archivo
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2.5">
                          {(
                            [
                              { id: 'cv-nombre', label: 'CV - Nombre', example: 'CV - Ana Perez' },
                              { id: 'nombre', label: 'Solo Nombre', example: 'Ana Perez' },
                              {
                                id: 'cv-nombre-fecha',
                                label: 'CV - Nombre (Fecha)',
                                example: 'CV - Ana Perez (2026-12-23)',
                              },
                            ] as const
                          ).map((opt) => {
                            const active =
                              (settings.cvRepoNamePattern ?? 'cv-nombre') === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => void handleUpdate({ cvRepoNamePattern: opt.id })}
                                className={`p-3 rounded-xl text-left cursor-pointer transition-all ${
                                  active ? 'layco-pill-active' : 'layco-neutral-btn'
                                }`}
                              >
                                <div className="text-xs font-semibold">{opt.label}</div>
                                <div className="text-[10.5px] font-mono opacity-75 mt-0.5 truncate">
                                  {buildCvBaseFileName('Ana Pérez', opt.id)}.pdf
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Save Options */}
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        <label className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                          <div>
                            <div className="text-xs font-semibold">Autoguardar al crear</div>
                            <div className="text-[10.5px] opacity-70">
                              Guarda cada nuevo CV solo
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={settings.cvRepoAutoSave ?? true}
                            onChange={(e) =>
                              void handleUpdate({ cvRepoAutoSave: e.target.checked })
                            }
                            className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                          <div>
                            <div className="text-xs font-semibold">Guardar como PDF</div>
                            <div className="text-[10.5px] opacity-70">
                              Listo para imprimir
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={settings.cvRepoSavePdf ?? true}
                            onChange={(e) =>
                              void handleUpdate({ cvRepoSavePdf: e.target.checked })
                            }
                            className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                          <div>
                            <div className="text-xs font-semibold">Copia editable (.json)</div>
                            <div className="text-[10.5px] opacity-70">
                              Permite reabrirlo luego
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={settings.cvRepoSaveBackup ?? true}
                            onChange={(e) =>
                              void handleUpdate({ cvRepoSaveBackup: e.target.checked })
                            }
                            className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                          />
                        </label>
                      </div>

                      {onOpenCvRepo && (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={onOpenCvRepo}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Abrir Repositorio de CV
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ── CALCULADORA DE PRECIOS ── */}
            {activeTab === 'calculadora' && (() => {
              const pCfg = normalizePricingConfig(settings.pricingConfig);
              const updatePricing = (patch: Partial<PricingCalculatorConfig>) =>
                void handleUpdate({ pricingConfig: { ...pCfg, ...patch } });
              const simRes = calculatePrintPrice({
                config: pCfg,
                colorMode: simColor,
                copies: simCopies,
                duplex: 'single',
                pageCount: 1,
                sizeTier: simSize,
                imageCount: simImages,
                colorComplexity: simComplexity,
                editsCount: simEdits,
              });
              const numInputCls =
                'mt-1 w-full h-9 px-3 rounded-xl border border-[var(--layco-border)] bg-white/90 dark:bg-[#110C1E] text-xs font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]';
              return (
                <div className="space-y-4">
                  <section className="layco-card-grad border rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1 max-w-xl">
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Calculator className="w-4 h-4 layco-accent-text" />
                          Calculadora de precios de impresión
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-[#B9ADD6] leading-relaxed">
                          Calcula automáticamente cuánto cobrar por cada impresión según color (<strong>15</strong> por defecto) o blanco y negro (<strong>10</strong> por defecto), sumando o restando puntos por tamaño, imágenes, complejidad de color y ediciones (cada aumento de puntos sube <strong>+5</strong>).
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl layco-neutral-btn cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settings.pricingCalculatorEnabled ?? false}
                          onChange={(e) =>
                            void handleUpdate({
                              pricingCalculatorEnabled: e.target.checked,
                              pricingConfig: settings.pricingConfig ?? DEFAULT_PRICING_CONFIG,
                            })
                          }
                          className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                        />
                        <span className="text-xs font-semibold">
                          {settings.pricingCalculatorEnabled ? 'Activada' : 'Desactivada'}
                        </span>
                      </label>
                    </div>

                    {settings.pricingCalculatorEnabled && (
                      <div className="layco-reveal space-y-5 pt-4 border-t border-[var(--layco-border)]">
                        {/* Currency */}
                        <div className="flex flex-wrap items-end justify-between gap-3">
                          <div className="space-y-1.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-[#E5DCFA] block">
                              Moneda / Símbolo
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {CURRENCY_PRESETS.map((cur) => (
                                <button
                                  key={cur}
                                  type="button"
                                  onClick={() => updatePricing({ currencySymbol: cur })}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                                    pCfg.currencySymbol === cur ? 'layco-pill-active' : 'layco-neutral-btn'
                                  }`}
                                >
                                  {cur}
                                </button>
                              ))}
                              <input
                                type="text"
                                maxLength={6}
                                value={pCfg.currencySymbol}
                                onChange={(e) => updatePricing({ currencySymbol: e.target.value })}
                                placeholder="Otra"
                                className="w-16 h-8 px-2 rounded-lg border border-[var(--layco-border)] bg-white/90 dark:bg-[#110C1E] text-xs font-mono text-center text-slate-900 dark:text-white"
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => updatePricing(DEFAULT_PRICING_CONFIG)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restaurar (15 / 10 / +5)
                          </button>
                        </div>

                        {/* Base Rates & Point Rule */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                          <label className="block">
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-[#DCD4F2]">
                              Base Color ({pCfg.currencySymbol})
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={pCfg.baseColorPrice}
                              onChange={(e) => updatePricing({ baseColorPrice: Number(e.target.value) || 0 })}
                              className={numInputCls}
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-[#DCD4F2]">
                              Base B/N ({pCfg.currencySymbol})
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={pCfg.baseBwPrice}
                              onChange={(e) => updatePricing({ baseBwPrice: Number(e.target.value) || 0 })}
                              className={numInputCls}
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-semibold layco-accent-text">
                              Escáner ({pCfg.currencySymbol})
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={pCfg.scannerPrice ?? 20}
                              onChange={(e) => updatePricing({ scannerPrice: Number(e.target.value) || 0 })}
                              className={numInputCls}
                              title="Tarifa independiente por cada documento escaneado (20 pesos por defecto)"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-[#DCD4F2]">
                              Aumento ({pCfg.currencySymbol})
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={pCfg.pricePerStep}
                              onChange={(e) => updatePricing({ pricePerStep: Number(e.target.value) || 0 })}
                              className={numInputCls}
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-[#DCD4F2]">
                              Puntos por +{pCfg.pricePerStep}
                            </span>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              value={pCfg.pointsPerStep}
                              onChange={(e) => updatePricing({ pointsPerStep: Math.max(0.25, Number(e.target.value) || 1) })}
                              className={numInputCls}
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-[#DCD4F2]">
                              Mínimo / pág.
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={pCfg.minPagePrice}
                              onChange={(e) => updatePricing({ minPagePrice: Number(e.target.value) || 0 })}
                              className={numInputCls}
                            />
                          </label>
                        </div>

                        {/* Point Weights */}
                        <div className="space-y-2">
                          <div className="text-xs font-semibold text-slate-800 dark:text-[#E5DCFA]">
                            Puntos por característica (usa valores negativos si quieres bajar el precio)
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Tamaño normal (A4/Carta)</span>
                              <input type="number" step={0.5} value={pCfg.sizeSmallPoints} onChange={(e) => updatePricing({ sizeSmallPoints: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Tamaño mediano (Oficio/Legal)</span>
                              <input type="number" step={0.5} value={pCfg.sizeMediumPoints} onChange={(e) => updatePricing({ sizeMediumPoints: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Tamaño grande (A3+)</span>
                              <input type="number" step={0.5} value={pCfg.sizeLargePoints} onChange={(e) => updatePricing({ sizeLargePoints: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Por cada imagen</span>
                              <input type="number" step={0.5} value={pCfg.pointsPerImage} onChange={(e) => updatePricing({ pointsPerImage: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Color complejidad media</span>
                              <input type="number" step={0.5} value={pCfg.mediumColorComplexityPoints} onChange={(e) => updatePricing({ mediumColorComplexityPoints: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Color complejidad alta</span>
                              <input type="number" step={0.5} value={pCfg.highColorComplexityPoints} onChange={(e) => updatePricing({ highColorComplexityPoints: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Por cada edición</span>
                              <input type="number" step={0.5} value={pCfg.pointsPerEdit} onChange={(e) => updatePricing({ pointsPerEdit: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">Ajuste doble cara</span>
                              <input type="number" step={0.5} value={pCfg.duplexDiscountPoints} onChange={(e) => updatePricing({ duplexDiscountPoints: Number(e.target.value) || 0 })} className={numInputCls} />
                            </label>
                          </div>
                        </div>

                        {/* Live Simulator */}
                        <div className="rounded-2xl border border-[var(--layco-border)] bg-black/5 dark:bg-[#0C0816]/85 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold layco-accent-text">
                              Simulador rápido en vivo
                            </span>
                            <span className="text-lg font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                              Cobrar: {formatMoney(simRes.grandTotal, pCfg.currencySymbol)}
                              <span className="text-[11px] font-normal text-slate-500 dark:text-[#A598C7] ml-2">
                                ({simRes.totalPoints >= 0 ? `+${simRes.totalPoints}` : simRes.totalPoints} pt)
                              </span>
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                            <select value={simColor} onChange={(e) => setSimColor(e.target.value as 'color' | 'grayscale')} className={numInputCls}>
                              <option value="color">Color</option>
                              <option value="grayscale">B/N</option>
                            </select>
                            <select value={simSize} onChange={(e) => setSimSize(e.target.value as PricingSizeTier)} className={numInputCls}>
                              <option value="small">Normal</option>
                              <option value="medium">Mediano</option>
                              <option value="large">Grande</option>
                            </select>
                            <select value={simComplexity} onChange={(e) => setSimComplexity(e.target.value as PricingColorComplexity)} className={numInputCls}>
                              <option value="low">Color bajo</option>
                              <option value="medium">Color medio</option>
                              <option value="high">Color alto</option>
                            </select>
                            <input type="number" min={0} value={simImages} onChange={(e) => setSimImages(Math.max(0, Number(e.target.value) || 0))} title="Imágenes" placeholder="Imgs" className={numInputCls} />
                            <input type="number" min={0} value={simEdits} onChange={(e) => setSimEdits(Math.max(0, Number(e.target.value) || 0))} title="Ediciones" placeholder="Edits" className={numInputCls} />
                            <input type="number" min={1} value={simCopies} onChange={(e) => setSimCopies(Math.max(1, Number(e.target.value) || 1))} title="Copias" placeholder="Copias" className={numInputCls} />
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              );
            })()}

            {/* ── 6. ATAJOS Y AYUDA ── */}
            {activeTab === 'ayuda' && (
              <div className="grid md:grid-cols-3 gap-4">
                {SHORTCUT_GROUPS.map((group) => (
                  <section
                    key={group.title}
                    data-layco-tilt=""
                    className="layco-card-grad border rounded-2xl p-4 space-y-3"
                  >
                    <h3 className="text-xs font-bold uppercase tracking-wider layco-accent-text">
                      {group.title}
                    </h3>
                    <ul className="space-y-2.5">
                      {group.items.map((item) => (
                        <li key={item.keys} className="space-y-0.5">
                          <kbd className="inline-block px-2 py-0.5 rounded-md layco-neutral-btn font-mono text-[10.5px] font-semibold">
                            {item.keys}
                          </kbd>
                          <p className="text-[11px] text-slate-600 dark:text-[#B9ADD6] leading-snug">
                            {item.desc}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}

            {/* ── ASISTENTE IA, VOZ Y PERMISOS (v8.5.0) ── */}
            {activeTab === 'ia' && (
              <div className="space-y-4">
                <section className="layco-card-grad border border-[var(--layco-border)] rounded-2xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 layco-accent-text" />
                        Permisos del compañero IA
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                        Decide exactamente qué puede hacer la IA en tus documentos, incluyendo acciones proactivas y búsqueda en internet.
                      </p>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(
                      [
                        ['readDocumentText', 'Leer texto del documento', 'Permite resumir, citar párrafos y entender el contexto real.'],
                        ['capturePageSnapshots', 'Capturar vista previa de páginas', 'Permite enviar capturas ligeras para opinar sobre el diseño visual.'],
                        ['leaveProactiveComments', 'Dejar burbujas de comentario', 'La IA puede señalar partes del texto con sugerencias propias.'],
                        ['proactiveChat', 'Iniciar conversación primero', 'El widget rápido te saluda, opina y pregunta mientras trabajas.'],
                        ['autoApplyEdits', 'Aplicar cambios automáticamente', 'Autoriza ediciones menores sin preguntar antes (luego te avisa).'],
                        ['allowWebSearch', 'Usar internet (Google Search)', 'Consulta datos actualizados en la web e incluye fuentes citadas.'],
                        ['allowImageModify', 'Modificar imágenes con IA', 'Habilita el selector de zona para editar texto u objetos en fotos.'],
                        ['autoSpeakVoice', 'Responder siempre en voz alta', 'Lee automáticamente las respuestas del compañero IA.'],
                      ] as Array<[keyof AiPermissionsConfig, string, string]>
                    ).map(([key, title, desc]) => (
                      <label
                        key={key}
                        className="flex items-start justify-between gap-3 p-3 rounded-xl border border-[var(--layco-border)] bg-black/[0.02] dark:bg-black/20 cursor-pointer hover:border-[var(--layco-accent)] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            {title}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 mt-0.5 leading-snug">
                            {desc}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean(aiPerms[key])}
                          onChange={(e) => {
                            const nextPerms = { ...aiPerms, [key]: e.target.checked };
                            void handleUpdate({
                              aiPermissions: nextPerms,
                              ...(key === 'autoSpeakVoice'
                                ? { aiVoice: { ...aiVoice, autoSpeak: e.target.checked } }
                                : {}),
                            });
                          }}
                          className="w-4 h-4 mt-0.5 accent-[var(--layco-accent)] cursor-pointer shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                </section>

                <section className="layco-card-grad border border-[var(--layco-border)] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Voz del compañero (Español e Inglés)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                        Elige idioma, género de voz (femenina o masculina) y velocidad de lectura.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          stopCompanionSpeech();
                          speakCompanionText(
                            aiVoice.language === 'en'
                              ? 'Hey! I am ready to help you polish this document.'
                              : '¡Hola! Ya estoy listo para ayudarte a mejorar este documento.',
                            aiVoice
                          );
                        }}
                        className="h-8 px-3 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                      >
                        Probar voz
                      </button>
                      <button
                        type="button"
                        onClick={() => stopCompanionSpeech()}
                        className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-medium cursor-pointer"
                      >
                        Detener
                      </button>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                        Motor de voz
                      </span>
                      <select
                        value={aiVoice.ttsEngine ?? 'gemini'}
                        onChange={(e) =>
                          void handleUpdate({
                            aiVoice: {
                              ...aiVoice,
                              ttsEngine: e.target.value as 'gemini' | 'browser',
                            },
                          })
                        }
                        className="w-full h-9 px-2.5 rounded-xl border border-[var(--layco-border)] bg-white dark:bg-[#11111A] text-xs"
                      >
                        <option value="gemini">Natural (Gemini TTS)</option>
                        <option value="browser">Local del navegador</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                        Idioma
                      </span>
                      <select
                        value={aiVoice.language}
                        onChange={(e) =>
                          void handleUpdate({
                            aiVoice: { ...aiVoice, language: e.target.value as 'es' | 'en' },
                          })
                        }
                        className="w-full h-9 px-2.5 rounded-xl border border-[var(--layco-border)] bg-white dark:bg-[#11111A] text-xs"
                      >
                        <option value="es">Español</option>
                        <option value="en">Inglés</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                        Voz / Persona
                      </span>
                      <select
                        value={
                          aiVoice.ttsVoiceName ||
                          pickDefaultGeminiVoice(aiVoice.gender)
                        }
                        onChange={(e) => {
                          const v = e.target.value as GeminiTtsVoiceName;
                          const found = GEMINI_TTS_VOICES.find((x) => x.id === v);
                          void handleUpdate({
                            aiVoice: {
                              ...aiVoice,
                              ttsVoiceName: v,
                              gender: found ? found.gender : aiVoice.gender,
                            },
                          });
                        }}
                        className="w-full h-9 px-2.5 rounded-xl border border-[var(--layco-border)] bg-white dark:bg-[#11111A] text-xs"
                      >
                        {GEMINI_TTS_VOICES.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label} — {v.gender === 'female' ? 'F' : 'M'}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                        Velocidad ({aiVoice.rate.toFixed(1)}×)
                      </span>
                      <input
                        type="range"
                        min="0.7"
                        max="1.5"
                        step="0.1"
                        value={aiVoice.rate}
                        onChange={(e) =>
                          void handleUpdate({
                            aiVoice: { ...aiVoice, rate: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-[var(--layco-accent)] mt-2"
                      />
                    </label>
                  </div>
                  {(aiVoice.ttsEngine ?? 'gemini') === 'gemini' && (
                    <label className="flex items-start justify-between gap-3 pt-2 border-t border-[var(--layco-border)] cursor-pointer">
                      <div>
                        <span className="text-xs font-medium text-slate-800 dark:text-zinc-200 block">
                          Modo voz expresiva en llamada
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Usa un modelo más natural y conversacional cuando hablas por llamada (puede tardar ~1 segundo más).
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(aiVoice.ttsExpressive)}
                        onChange={(e) =>
                          void handleUpdate({
                            aiVoice: { ...aiVoice, ttsExpressive: e.target.checked },
                          })
                        }
                        className="w-4 h-4 mt-0.5 accent-[var(--layco-accent)] cursor-pointer shrink-0"
                      />
                    </label>
                  )}
                </section>

                <section className="layco-card-grad border border-[var(--layco-border)] rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Memoria del compañero ({aiMemory.length})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Preferencias o notas que le pides recordar entre conversaciones.
                      </p>
                    </div>
                    {aiMemory.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleUpdate({ aiCompanionMemory: [] })}
                        className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                      >
                        Limpiar todo
                      </button>
                    )}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const clean = newMemoryText.trim();
                      if (!clean) return;
                      void handleUpdate({
                        aiCompanionMemory: [clean, ...aiMemory.slice(0, 29)],
                      });
                      setNewMemoryText('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={newMemoryText}
                      onChange={(e) => setNewMemoryText(e.target.value)}
                      placeholder="Ej. Prefiero un tono profesional y fuentes sans-serif..."
                      className="flex-1 h-9 px-3 rounded-xl border border-[var(--layco-border)] bg-white dark:bg-[#11111A] text-xs"
                    />
                    <button
                      type="submit"
                      className="h-9 px-3.5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                    >
                      Guardar
                    </button>
                  </form>
                  {aiMemory.length > 0 ? (
                    <ul className="space-y-1.5 max-h-48 overflow-y-auto">
                      {aiMemory.map((note, idx) => (
                        <li
                          key={`${idx}-${note.slice(0, 12)}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/[0.03] dark:bg-black/25 border border-[var(--layco-border)] text-xs"
                        >
                          <span className="text-slate-700 dark:text-zinc-200">{note}</span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdate({
                                aiCompanionMemory: aiMemory.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                            title="Eliminar nota"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      Sin notas guardadas todavía.
                    </p>
                  )}
                </section>
              </div>
            )}

            {/* ── 7. ACTUALIZACIONES E INSTALADOR WINDOWS ── */}
            {activeTab === 'actualizaciones' && (() => {
              const isDesktop = Boolean(window.printAppDesktop);
              const latestLabel = desktopAvailableVersion
                ? `v${desktopAvailableVersion}`
                : release?.tag_name || 'Pendiente de publicación';
              const releaseNotes = desktopReleaseNotes || release?.body?.trim() || '';
              const publishedDateLabel = release?.published_at
                ? new Date(release.published_at).toLocaleDateString('es-MX', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : null;
              const lastCheckedLabel = lastCheckedAt
                ? new Date(lastCheckedAt).toLocaleTimeString('es-MX', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : null;
              const stepIdx =
                updateState === 'downloaded'
                  ? 3
                  : updateState === 'downloading'
                    ? 2
                    : updateState === 'available'
                      ? 1
                      : updateState === 'checking'
                        ? 0
                        : -1;
              const steps = [
                'Comprobar',
                'Disponible',
                'Descargando',
                'Lista para instalar',
              ];

              return (
                <div className="space-y-4">
                  <section className="layco-card-grad border border-[var(--layco-border)] rounded-2xl p-5 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Centro de actualizaciones
                          </h3>
                          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600">·</span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                            {isDesktop ? 'Aplicación de escritorio Windows' : 'Modo navegador (Web)'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                          {updateStatus}
                        </p>
                        {lastCheckedLabel && (
                          <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
                            <Clock className="w-3 h-3" />
                            <span>Última comprobación: {lastCheckedLabel}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={updateBusy}
                          onClick={() => void handleCheckUpdates()}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${updateBusy || updateState === 'checking' ? 'animate-spin' : ''}`} />
                          Buscar ahora
                        </button>

                        {updateState === 'available' && window.printAppDesktop?.downloadUpdate && (
                          <button
                            type="button"
                            disabled={updateBusy}
                            onClick={() => void handleDownloadDesktopUpdate()}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Descargar actualización
                          </button>
                        )}

                        {(updateState === 'downloaded' || updateState === 'installing') && window.printAppDesktop?.installUpdate && (
                          <button
                            type="button"
                            disabled={updateState === 'installing'}
                            onClick={() => void handleInstallDesktopUpdate()}
                            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            {updateState === 'installing'
                              ? 'Reemplazando archivos…'
                              : 'Reemplazar archivos y reiniciar'}
                          </button>
                        )}

                        {downloadUrl && (
                          <a
                            href={downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-accent-btn text-xs font-semibold whitespace-nowrap"
                          >
                            <MonitorDown className="w-3.5 h-3.5" />
                            Descargar .exe
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Version Comparison Row */}
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-[var(--layco-border)] bg-black/[0.025] dark:bg-black/25 p-3.5 space-y-1">
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Versión instalada
                        </div>
                        <div className="text-base font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          v{appVersion}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Tus proyectos se guardan localmente en este equipo.
                        </div>
                      </div>
                      <div className="rounded-xl border border-[var(--layco-border)] bg-black/[0.025] dark:bg-black/25 p-3.5 space-y-1">
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Última en GitHub Releases
                        </div>
                        <div className="text-base font-mono font-bold layco-accent-text tabular-nums">
                          {latestLabel}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                          {installerSizeBytes > 0 ? `Instalador: ${formatBytesMb(installerSizeBytes)}` : 'Instalador Windows NSIS'}
                          {publishedDateLabel ? ` · ${publishedDateLabel}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* 4-Step Update Stepper */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {steps.map((label, idx) => {
                        const completed = stepIdx > idx || (stepIdx === 3 && idx === 3);
                        const active = stepIdx === idx && !completed;
                        return (
                          <div
                            key={label}
                            className={`rounded-xl border px-3 py-2 text-[11px] font-medium flex items-center gap-2 transition ${
                              completed
                                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                : active
                                  ? 'border-[var(--layco-accent-border)] bg-[var(--layco-accent-soft)] layco-accent-text font-semibold'
                                  : 'border-[var(--layco-border)] text-slate-500 dark:text-zinc-400'
                            }`}
                          >
                            <span className="font-mono text-[10px] shrink-0">
                              {completed ? <Check className="w-3.5 h-3.5" /> : `0${idx + 1}`}
                            </span>
                            <span className="truncate">{label}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Friendly Error Box */}
                    {updateState === 'error' && (
                      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{updateStatus}</span>
                      </div>
                    )}

                    {/* Live Download Progress Bar */}
                    {(updateState === 'downloading' || updateState === 'downloaded') && (
                      <div className="space-y-1.5 pt-2 border-t border-[var(--layco-border)] layco-reveal">
                        <div className="flex justify-between text-[11px] font-mono tabular-nums">
                          <span>
                            {updateState === 'downloaded'
                              ? 'Listo para reemplazar la versión anterior'
                              : 'Descargando paquete diferencial…'}
                          </span>
                          <span>
                            {downloadPercent}%
                            {downloadTotal > 0
                              ? ` · ${formatBytesMb(downloadTransferred)} / ${formatBytesMb(downloadTotal)}`
                              : ''}
                            {downloadSpeed > 0 && updateState === 'downloading'
                              ? ` · ${(downloadSpeed / (1024 * 1024)).toFixed(1)} MB/s`
                              : ''}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-200"
                            style={{
                              width: `${Math.max(4, downloadPercent)}%`,
                              background: 'var(--layco-accent-bg)',
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Collapsible Release Notes */}
                    {releaseNotes && (
                      <div className="border-t border-[var(--layco-border)] pt-3 space-y-2">
                        <button
                          type="button"
                          onClick={() => setShowReleaseNotes((v) => !v)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold layco-accent-text cursor-pointer"
                        >
                          {showReleaseNotes ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {showReleaseNotes ? 'Ocultar notas de la publicación' : 'Ver notas de la publicación'}
                          </span>
                        </button>
                        {showReleaseNotes && (
                          <pre className="rounded-xl border border-[var(--layco-border)] bg-black/[0.025] dark:bg-black/25 p-3.5 text-[11.5px] text-slate-700 dark:text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed max-h-56 overflow-y-auto">
                            {releaseNotes}
                          </pre>
                        )}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--layco-border)]">
                      <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                        <div>
                          <div className="text-xs font-semibold">Buscar al iniciar</div>
                          <div className="text-[10.5px] opacity-75">
                            Revisa GitHub Releases en segundo plano
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.autoCheckUpdates ?? true}
                          onChange={(e) =>
                            void handleUpdate({ autoCheckUpdates: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl layco-neutral-btn cursor-pointer">
                        <div>
                          <div className="text-xs font-semibold">Descarga automática</div>
                          <div className="text-[10.5px] opacity-75">
                            Prepara el paquete diferencial para instalar al reiniciar
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.autoDownloadUpdates ?? true}
                          onChange={(e) =>
                            void handleUpdate({ autoDownloadUpdates: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                        />
                      </label>
                    </div>
                  </section>

                  <section className="layco-card-grad border border-[var(--layco-border)] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 max-w-2xl">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Actualización ligera por bloques y respaldo automático de tema
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-relaxed">
                        En Windows se descargan únicamente los bloques modificados (.blockmap) y se reemplazan los archivos en silencio sin borrar tus proyectos, tu tema, tus colores ni tu configuración en la carpeta de usuario.
                      </p>
                    </div>
                    <a
                      href="https://github.com/Layo12gamer/PrintApp/releases"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-neutral-btn text-xs font-semibold whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Ver publicaciones en GitHub
                    </a>
                  </section>

                  {recentReleases.length > 0 && (
                    <section className="layco-card-grad border border-[var(--layco-border)] rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                          Historial reciente de publicaciones ({recentReleases.length})
                        </h3>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Ordenadas de la más reciente
                        </span>
                      </div>
                      <div className="divide-y divide-[var(--layco-border)]">
                        {recentReleases.map((rel) => {
                          const exe = rel.assets?.find((a) =>
                            a.name.toLowerCase().endsWith('.exe')
                          );
                          const dateStr = rel.published_at
                            ? new Date(rel.published_at).toLocaleDateString('es-MX', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '';
                          return (
                            <div
                              key={rel.tag_name}
                              className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="px-2 py-0.5 rounded-md layco-pill-active font-mono text-[10.5px] font-bold">
                                    {rel.tag_name}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                    {rel.name || rel.tag_name}
                                  </span>
                                  {dateStr && (
                                    <span className="text-[10.5px] text-slate-400 tabular-nums">
                                      · {dateStr}
                                    </span>
                                  )}
                                </div>
                                {rel.body && (
                                  <p className="text-[11px] text-slate-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                                    {rel.body.replace(/[#*_`]/g, '').trim()}
                                  </p>
                                )}
                              </div>
                              {exe && (
                                <a
                                  href={exe.browser_download_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="h-7 px-2.5 rounded-lg layco-neutral-btn text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                                >
                                  <Download className="w-3 h-3" />
                                  {formatBytesMb(exe.size)}
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              );
            })()}
          </div>
        </main>
      </div>
    </div>
  );
};
