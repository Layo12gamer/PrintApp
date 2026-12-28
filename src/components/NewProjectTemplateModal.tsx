import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileInput,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutGrid,
  Ruler,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { createDefaultPage, PAPER_PRESETS } from '../lib/paperFormats';
import {
  buildProjectPagesFromStarterTemplate,
  STARTER_PROJECT_TEMPLATES,
  type StarterProjectTemplate,
  type TemplateCustomizationOptions,
} from '../lib/projectTemplates';
import type {
  PageDocument,
  PaperOrientation,
  PaperPresetId,
  PrintProject,
  SavedTemplate,
} from '../types/print';
import { PageSheetRenderer } from './PageSheetRenderer';
import { CvQuestionnaireModal } from './CvQuestionnaireModal';
import { IdPhotoPrintModal } from './IdPhotoPrintModal';

interface NewProjectTemplateModalProps {
  initialSection?: 'templates' | 'blank' | 'import' | 'custom' | 'recent' | 'projects';
  initialCategory?: ModalFilterTab;
  projects: PrintProject[];
  savedTemplates?: SavedTemplate[];
  onDeleteSavedTemplate?: (id: string) => void;
  onCreate: (options: {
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
  onImportDocumentFiles?: (files: File[]) => void;
  onImportBackupFile?: (file: File) => void;
  onBackToChooser?: () => void;
  onClose: () => void;
}

export type ModalFilterTab =
  | 'secciones'
  | 'basicas'
  | 'profesionales'
  | 'desarrollo'
  | 'diseno'
  | 'educativo'
  | 'rapida'
  | 'mis-plantillas';

const FILTER_TABS: Array<{ id: ModalFilterTab; label: string }> = [
  { id: 'secciones', label: 'Por secciones' },
  { id: 'basicas', label: 'Básicas' },
  { id: 'profesionales', label: 'Profesionales' },
  { id: 'desarrollo', label: 'Desarrollo y Juegos' },
  { id: 'diseno', label: 'Diseño' },
  { id: 'educativo', label: 'Educativo' },
  { id: 'rapida', label: 'Impresión rápida' },
  { id: 'mis-plantillas', label: 'Mis plantillas' },
];

const TEMPLATE_SECTIONS: Array<{
  id: Exclude<ModalFilterTab, 'secciones' | 'mis-plantillas'>;
  title: string;
  subtitle: string;
}> = [
  { id: 'basicas', title: 'Básicas', subtitle: 'Hojas en blanco, títulos y listas rápidas' },
  { id: 'profesionales', title: 'Profesionales y CVs', subtitle: 'Currículums, cartas formales, actas y presupuestos' },
  { id: 'desarrollo', title: 'Desarrollo y Juegos', subtitle: 'GDD, Character Design Sheet y especificaciones técnicas' },
  { id: 'diseno', title: 'Diseño y Marketing', subtitle: 'Moodboards, pósters, branding, flyers e invitaciones' },
  { id: 'educativo', title: 'Educativo', subtitle: 'Diplomas, portadas, calendarios y planners' },
  { id: 'rapida', title: 'Impresión rápida', subtitle: 'Cuadrículas, tarjetas, credenciales y etiquetas' },
];

const ACCENT_PRESETS = [
  { label: 'Violeta', hex: '#6D28D9', secondary: '#EDE9FE' },
  { label: 'Azul ejecutivo', hex: '#1D4ED8', secondary: '#DBEAFE' },
  { label: 'Esmeralda', hex: '#047857', secondary: '#D1FAE5' },
  { label: 'Terracota', hex: '#B45309', secondary: '#FEF3C7' },
  { label: 'Borgoña', hex: '#9F1239', secondary: '#FFE4E6' },
  { label: 'Grafito', hex: '#0F172A', secondary: '#E2E8F0' },
];

const QUICK_PRINT_IDS = new Set([
  'grid-6x1',
  'grid-3x3',
  'business-card',
  'label-tag',
  'id-card-cr80',
  'foto-identidad',
]);

function matchesFilterTab(tpl: StarterProjectTemplate, tab: ModalFilterTab): boolean {
  if (tab === 'secciones') return true;
  if (tab === 'mis-plantillas') return false;
  if (tab === 'basicas') return tpl.category === 'basicas' || tpl.id === 'todo-list';
  if (tab === 'profesionales') {
    return (
      tpl.id.startsWith('cv-') ||
      (tpl.category === 'documentos' && tpl.id !== 'blank' && !QUICK_PRINT_IDS.has(tpl.id))
    );
  }
  if (tab === 'desarrollo') return tpl.category === 'desarrollo';
  if (tab === 'diseno') {
    return (
      tpl.category === 'diseno' ||
      (tpl.category === 'marketing' && !QUICK_PRINT_IDS.has(tpl.id))
    );
  }
  if (tab === 'educativo') return tpl.category === 'educativo';
  if (tab === 'rapida') return QUICK_PRINT_IDS.has(tpl.id);
  return true;
}

// Global cache so switching tabs or reopening Templates never recomputes pages
const liveProjectPageCache = new Map<string, PageDocument[]>();
const starterPreviewPageCache = new Map<string, PageDocument>();
function getCachedStarterPreviewPage(template: StarterProjectTemplate): PageDocument {
  const key = `${template.id}:${template.paperPreset}:${template.orientation}:v9`;
  const hit = starterPreviewPageCache.get(key);
  if (hit) return hit;
  const pages = buildProjectPagesFromStarterTemplate(template.id, {
    preset: template.paperPreset,
    orientation: template.orientation,
    marginMm: 12,
    spacingMm: 4,
  });
  starterPreviewPageCache.set(key, pages[0]);
  return pages[0];
}

// Ultra-light placeholder while card scrolls into view or yields first frame
const LazySheetSlot: React.FC<{
  widthPx: number;
  heightPx: number;
  label?: string;
  renderSheet: () => React.ReactNode;
}> = ({ widthPx, heightPx, label, renderSheet }) => {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = slotRef.current;
    if (!el || ready) return;
    let rafId = 0;
    let timerId = 0;
    let idleId: number | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const scheduleMount = () => {
      rafId = requestAnimationFrame(() => {
        if (idleWindow.requestIdleCallback) {
          idleId = idleWindow.requestIdleCallback(() => setReady(true), { timeout: 700 });
        } else {
          timerId = window.setTimeout(() => setReady(true), 60);
        }
      });
    };
    if (typeof IntersectionObserver === 'undefined') {
      scheduleMount();
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      };
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          scheduleMount();
        }
      },
      { rootMargin: '180px' }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
    };
  }, [ready]);

  return (
    <div
      ref={slotRef}
      style={{ width: widthPx, height: heightPx }}
      className="relative pointer-events-none shadow-sm border border-slate-200 dark:border-[#2E2644] bg-white overflow-hidden" style={{ width: widthPx, height: heightPx, contentVisibility: 'auto', containIntrinsicSize: `${widthPx}px ${heightPx}px` }}
    >
      {ready ? (
        <div className="layco-reveal w-full h-full">{renderSheet()}</div>
      ) : (
        <div className="w-full h-full p-2.5 flex flex-col gap-1.5 bg-gradient-to-b from-white to-slate-50">
          <div className="h-2.5 w-2/3 rounded bg-slate-200/80 animate-pulse" />
          <div className="h-1.5 w-full rounded bg-slate-100 animate-pulse" />
          <div className="h-1.5 w-5/6 rounded bg-slate-100 animate-pulse" />
          <div className="mt-2 h-8 w-full rounded bg-slate-100/90 animate-pulse" />
          {label && (
            <span className="mt-auto text-[8px] font-medium text-slate-300 truncate">
              {label}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

const StarterThumbnail = memo<{
  template: StarterProjectTemplate;
}>(({ template }) => {
  const isLandscape = template.orientation === 'horizontal';
  const boxW = 128;
  const boxH = 148;
  const ratio = isLandscape ? 1.414 : 1 / 1.414;
  const estW = ratio >= 1 ? boxW : Math.round(boxH * ratio);
  const estH = ratio >= 1 ? Math.round(boxW / ratio) : boxH;
  const wPx = Math.max(48, Math.min(boxW, estW));
  const hPx = Math.max(48, Math.min(boxH, estH));

  return (
    <LazySheetSlot
      widthPx={wPx}
      heightPx={hPx}
      label={template.paperPreset}
      renderSheet={() => {
        const previewPage = getCachedStarterPreviewPage(template);
        const scale = Math.min(boxW / previewPage.widthMm, boxH / previewPage.heightMm);
        return (
          <PageSheetRenderer
            page={previewPage}
            widthPx={Math.max(40, Math.round(previewPage.widthMm * scale))}
            heightPx={Math.max(40, Math.round(previewPage.heightMm * scale))}
            showMarginGuides={false}
          />
        );
      }}
    />
  );
});
StarterThumbnail.displayName = 'StarterThumbnail';

const SavedTemplateThumbnail = memo<{
  template: SavedTemplate;
}>(({ template }) => {
  const previewPage = useMemo<PageDocument | null>(() => {
    if (template.kind === 'project' && template.projectPages && template.projectPages.length > 0) {
      return template.projectPages[0];
    }
    return null;
  }, [template]);

  if (!previewPage) {
    const cols = Math.max(1, Math.min(6, template.config.columns));
    const rows = Math.max(1, Math.min(6, template.config.rows));
    return (
      <div
        className="w-[104px] h-[144px] bg-white border border-slate-200 p-2 grid gap-1 shadow-sm"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: cols * rows }).map((_, i) => (
          <div key={i} className="border border-slate-300 bg-slate-50" />
        ))}
      </div>
    );
  }

  const boxW = 128;
  const boxH = 148;
  const scale = Math.min(boxW / previewPage.widthMm, boxH / previewPage.heightMm);
  const wPx = Math.max(40, Math.round(previewPage.widthMm * scale));
  const hPx = Math.max(40, Math.round(previewPage.heightMm * scale));

  return (
    <LazySheetSlot
      widthPx={wPx}
      heightPx={hPx}
      renderSheet={() => (
        <PageSheetRenderer
          page={previewPage}
          widthPx={wPx}
          heightPx={hPx}
          showMarginGuides={false}
        />
      )}
    />
  );
});
SavedTemplateThumbnail.displayName = 'SavedTemplateThumbnail';

export const NewProjectTemplateModal: React.FC<NewProjectTemplateModalProps> = ({
  initialSection = 'templates',
  initialCategory = 'secciones',
  projects,
  savedTemplates = [],
  onDeleteSavedTemplate,
  onCreate,
  onOpenProject,
  onImportDocumentFiles,
  onImportBackupFile,
  onBackToChooser,
  onClose,
}) => {
  const [section, setSection] = useState<
    'templates' | 'blank' | 'import' | 'custom' | 'recent' | 'projects'
  >(initialSection);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const docxInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState<ModalFilterTab>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTpl, setSelectedTpl] = useState<StarterProjectTemplate>(
    () =>
      STARTER_PROJECT_TEMPLATES.find((t) => t.id === 'cv-clasico-banda') ??
      STARTER_PROJECT_TEMPLATES[0]
  );
  const [selectedSavedTplId, setSelectedSavedTplId] = useState<string | null>(null);
  const [previewPageIdx, setPreviewPageIdx] = useState(0);

  // Direct configuration & live customization
  const [projectName, setProjectName] = useState('');
  const [clientName, setClientName] = useState('');
  const [preset, setPreset] = useState<PaperPresetId>('Carta');
  const [orientation, setOrientation] = useState<PaperOrientation>('vertical');
  const [marginMm, setMarginMm] = useState(12);
  const [customWidthMm, setCustomWidthMm] = useState(210);
  const [customHeightMm, setCustomHeightMm] = useState(297);

  const [accentColor, setAccentColor] = useState('#6D28D9');
  const [secondaryColor, setSecondaryColor] = useState('#EDE9FE');
  const [primaryTitle, setPrimaryTitle] = useState('');
  const [subtitleRole, setSubtitleRole] = useState('');
  const [contactLine, setContactLine] = useState('');
  const [cvWizardOpen, setCvWizardOpen] = useState(false);
  const [idPhotoWizardOpen, setIdPhotoWizardOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const requestClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => onClose(), 190);
  }, [isClosing, onClose]);

  const filteredStarterTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STARTER_PROJECT_TEMPLATES.filter((t) => {
      const catOk = matchesFilterTab(t, category);
      if (!catOk) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.badge.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  const filteredSavedTemplates = useMemo(() => {
    if (category !== 'secciones' && category !== 'mis-plantillas') return [];
    const q = searchQuery.trim().toLowerCase();
    return savedTemplates.filter((t) => {
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
      );
    });
  }, [category, savedTemplates, searchQuery]);

  const activeSavedTemplate = useMemo(
    () =>
      selectedSavedTplId
        ? savedTemplates.find((s) => s.id === selectedSavedTplId) ?? null
        : null,
    [savedTemplates, selectedSavedTplId]
  );

  const customization = useMemo<TemplateCustomizationOptions>(
    () => ({
      accentColor,
      secondaryColor,
      primaryTitle: primaryTitle.trim() || undefined,
      subtitleRole: subtitleRole.trim() || undefined,
      contactLine: contactLine.trim() || undefined,
    }),
    [accentColor, secondaryColor, primaryTitle, subtitleRole, contactLine]
  );

  const livePreviewPages = useMemo<PageDocument[]>(() => {
    if (section === 'custom') {
      return [
        createDefaultPage(1, {
          preset: 'Personalizado',
          orientation: customWidthMm > customHeightMm ? 'horizontal' : 'vertical',
          marginMm,
          spacingMm: 4,
          customWidthMm,
          customHeightMm,
        }),
      ];
    }
    if (section === 'blank') {
      return [
        createDefaultPage(1, {
          preset,
          orientation,
          marginMm,
          spacingMm: 4,
        }),
      ];
    }
    if (activeSavedTemplate) {
      if (
        activeSavedTemplate.kind === 'project' &&
        activeSavedTemplate.projectPages &&
        activeSavedTemplate.projectPages.length > 0
      ) {
        return activeSavedTemplate.projectPages;
      }
      return [
        createDefaultPage(1, {
          preset,
          orientation,
          marginMm,
          spacingMm: activeSavedTemplate.config.spacingMm ?? 4,
        }),
      ];
    }
    const cacheKey = JSON.stringify({
      id: selectedTpl.id,
      preset,
      orientation,
      marginMm,
      customization,
    });
    const cachedPages = liveProjectPageCache.get(cacheKey);
    if (cachedPages) return cachedPages;
    const builtPages = buildProjectPagesFromStarterTemplate(
      selectedTpl.id,
      { preset, orientation, marginMm, spacingMm: 4 },
      customization
    );
    // Bound the cache so a long editing session cannot grow it indefinitely.
    if (liveProjectPageCache.size >= 48) {
      const oldestKey = liveProjectPageCache.keys().next().value;
      if (oldestKey) liveProjectPageCache.delete(oldestKey);
    }
    liveProjectPageCache.set(cacheKey, builtPages);
    return builtPages;
  }, [
    activeSavedTemplate,
    customHeightMm,
    customWidthMm,
    customization,
    marginMm,
    orientation,
    preset,
    section,
    selectedTpl.id,
  ]);

  const safePreviewPageIdx = Math.min(previewPageIdx, Math.max(0, livePreviewPages.length - 1));
  const currentPreviewPage = livePreviewPages[safePreviewPageIdx] || livePreviewPages[0];

  const handleSelectStarterTemplate = (tpl: StarterProjectTemplate) => {
    setSelectedSavedTplId(null);
    setSelectedTpl(tpl);
    setPreset(tpl.paperPreset);
    setOrientation(tpl.orientation);
    setPreviewPageIdx(0);
  };

  const handleSelectSavedTemplate = (tpl: SavedTemplate) => {
    setSelectedSavedTplId(tpl.id);
    setPreviewPageIdx(0);
    if (tpl.kind === 'project' && tpl.projectPages && tpl.projectPages[0]) {
      setPreset(tpl.projectPages[0].paperPreset);
      setOrientation(tpl.projectPages[0].orientation);
      setMarginMm(tpl.projectPages[0].marginsMm.top ?? 12);
    }
  };

  const handleCreateSelected = () => {
    if (section === 'blank') {
      onCreate({
        name: projectName.trim() || `Documento ${projects.length + 1}`,
        clientName: clientName.trim() || undefined,
        preset,
        orientation,
        templateId: 'blank',
        marginMm,
      });
      onClose();
      return;
    }

    if (section === 'custom') {
      onCreate({
        name: projectName.trim() || `Personalizado ${customWidthMm}×${customHeightMm} mm`,
        clientName: clientName.trim() || undefined,
        preset: 'Personalizado',
        orientation: customWidthMm > customHeightMm ? 'horizontal' : 'vertical',
        templateId: 'blank',
        marginMm,
        customWidthMm,
        customHeightMm,
      });
      onClose();
      return;
    }

    if (activeSavedTemplate) {
      onCreate({
        name: projectName.trim() || `${activeSavedTemplate.name} — ${projects.length + 1}`,
        clientName: clientName.trim() || undefined,
        preset,
        orientation,
        marginMm,
        savedTemplate: activeSavedTemplate,
      });
      onClose();
      return;
    }

    if (selectedTpl.id === 'foto-identidad') {
      setIdPhotoWizardOpen(true);
      return;
    }

    const finalName =
      projectName.trim() ||
      (selectedTpl.id === 'blank'
        ? `Documento ${projects.length + 1}`
        : `${selectedTpl.name} — ${projects.length + 1}`);

    onCreate({
      name: finalName,
      clientName: clientName.trim() || undefined,
      preset,
      orientation,
      templateId: selectedTpl.id,
      marginMm,
      customization,
    });
    onClose();
  };

  const showContentCustomizer =
    !activeSavedTemplate &&
    section === 'templates' &&
    selectedTpl.id !== 'blank' &&
    !selectedTpl.id.startsWith('grid-');

  const inspectorBoxW = 280;
  const inspectorBoxH = 300;
  const inspectorScale = currentPreviewPage
    ? Math.min(inspectorBoxW / currentPreviewPage.widthMm, inspectorBoxH / currentPreviewPage.heightMm)
    : 1;
  const inspectorW = currentPreviewPage
    ? Math.max(80, Math.round(currentPreviewPage.widthMm * inspectorScale))
    : 210;
  const inspectorH = currentPreviewPage
    ? Math.max(80, Math.round(currentPreviewPage.heightMm * inspectorScale))
    : 280;

  return (
    <>
    <div
      className={`fixed inset-0 z-50 bg-black/72 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 ${
        isClosing ? 'layco-modal-backdrop-out' : 'layco-modal-backdrop'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !cvWizardOpen && !idPhotoWizardOpen) {
          requestClose();
        }
      }}
    >
      <div
        className={`layco-panel border rounded-2xl shadow-2xl w-full max-w-6xl h-[88vh] max-h-[820px] flex flex-col overflow-hidden ${
          isClosing ? 'layco-modal-panel-out' : 'layco-modal-panel'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar Contract (single clean row) */}
        <div className="layco-header-grad px-5 py-3 border-b flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {onBackToChooser && (
              <button
                type="button"
                onClick={onBackToChooser}
                title="Volver al selector de tipo de proyecto"
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-600 dark:text-zinc-300 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-7 h-7 rounded-lg layco-accent-btn flex items-center justify-center shrink-0">
              <LayoutGrid className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-none truncate">
                Nuevo Documento y Estudio de Plantillas
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 truncate">
                Hojas paginadas, personalización directa, CVs e impresión precisa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCreate({
                  name: `Documento ${projects.length + 1}`,
                  preset: 'A4',
                  orientation: 'vertical',
                  templateId: 'blank',
                });
                onClose();
              }}
              className="h-8 px-3.5 rounded-lg layco-accent-btn text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Hoja en blanco (A4)</span>
            </button>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Cerrar"
              className="p-1.5 rounded-lg layco-neutral-btn cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Workspace Body */}
        <div className="flex-1 flex min-h-0">
          {/* Left Rail — clearly separated groups */}
          <aside className="w-56 bg-slate-50/75 dark:bg-[#09090D] border-r border-slate-200 dark:border-[#252531] p-3.5 flex flex-col gap-5 shrink-0 hidden md:flex overflow-y-auto">
            {/* Hidden file inputs shared across rail & import view */}
            {onImportDocumentFiles && (
              <>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) {
                      onImportDocumentFiles(files);
                      onClose();
                    }
                    e.target.value = '';
                  }}
                />
                <input
                  ref={docxInputRef}
                  type="file"
                  accept=".docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length > 0) {
                      onImportDocumentFiles(files);
                      onClose();
                    }
                    e.target.value = '';
                  }}
                />
              </>
            )}
            {onImportBackupFile && (
              <input
                ref={backupInputRef}
                type="file"
                accept=".layco,.json,.laicoprint,.laycoprint"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    onImportBackupFile(f);
                    onClose();
                  }
                  e.target.value = '';
                }}
              />
            )}

            <div className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Crear
              </p>
              {[
                { id: 'templates', label: 'Plantillas', icon: LayoutGrid },
                { id: 'blank', label: 'Hoja en blanco', icon: FilePlus2 },
                { id: 'custom', label: 'Tamaño personalizado', icon: Ruler },
              ].map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id as typeof section)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'layco-pill-active font-semibold'
                        : 'text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#14141B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1 pt-3 border-t border-slate-200/80 dark:border-[#252531]">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Importar
              </p>
              <button
                type="button"
                onClick={() => setSection('import')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  section === 'import'
                    ? 'layco-pill-active font-semibold'
                    : 'text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#14141B]'
                }`}
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">PDF, DOCX y respaldo</span>
              </button>
            </div>

            <div className="space-y-1 pt-3 border-t border-slate-200/80 dark:border-[#252531]">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Biblioteca local
              </p>
              {savedTemplates.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSection('templates');
                    setCategory('mis-plantillas');
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    section === 'templates' && category === 'mis-plantillas'
                      ? 'bg-slate-200/70 dark:bg-[#1C1C26] text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#14141B]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <BookmarkCheck className="w-4 h-4 shrink-0 layco-accent-text" />
                    <span className="truncate">Mis plantillas</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {savedTemplates.length}
                  </span>
                </button>
              )}
              {[
                { id: 'recent', label: 'Recientes', icon: Clock },
                { id: 'projects', label: 'Todos los proyectos', icon: FolderOpen },
              ].map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id as typeof section)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'layco-pill-active font-semibold'
                        : 'text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#14141B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Center Gallery + Right Live Inspector */}
          {section === 'templates' && (
            <div className="flex-1 flex min-w-0">
              {/* Center Catalog Pane */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-white dark:bg-[#0B0B0F]">
                {/* Quick Search + Filter Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar plantilla, CV o formato..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50/50 dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                    />
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                    {filteredStarterTemplates.length + filteredSavedTemplates.length} disponibles
                  </div>
                </div>

                {/* Segmented Filter Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#121218] rounded-lg overflow-x-auto no-scrollbar">
                  {FILTER_TABS.map((tab) => {
                    const active = category === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setCategory(tab.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#1F1F2B] text-slate-900 dark:text-white shadow-xs font-semibold'
                            : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                        {tab.id === 'mis-plantillas' && savedTemplates.length > 0
                          ? ` (${savedTemplates.length})`
                          : ''}
                      </button>
                    );
                  })}
                </div>

                {/* Saved Project & Grid Templates Section */}
                {filteredSavedTemplates.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#252531] pb-2">
                      <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                        Mis plantillas guardadas
                      </h3>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {filteredSavedTemplates.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredSavedTemplates.map((st) => {
                        const isSelected = selectedSavedTplId === st.id;
                        const pageCount =
                          st.kind === 'project' ? st.projectPages?.length || 1 : 1;
                        return (
                          <div
                            key={st.id}
                            onClick={() => handleSelectSavedTemplate(st)}
                            onDoubleClick={handleCreateSelected}
                            className={`group relative rounded-2xl border p-3.5 text-left flex flex-col gap-3 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[var(--layco-accent)] bg-[#FAF9FE] dark:bg-[#151520] ring-1 ring-[var(--layco-accent)] shadow-sm'
                                : 'border-slate-200 dark:border-[#252531] bg-white dark:bg-[#111117] hover:border-[var(--layco-accent)] hover:shadow-sm'
                            }`}
                          >
                            <div className="h-[172px] w-full bg-slate-100/80 dark:bg-[#08080C] rounded-xl flex items-center justify-center p-2.5 overflow-hidden border border-slate-200/50 dark:border-[#1E1E29]">
                              <SavedTemplateThumbnail template={st} />
                            </div>
                            <div className="min-w-0 flex-1 flex flex-col justify-between gap-1 px-0.5">
                              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {st.name}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 truncate tabular-nums">
                                <span>{st.kind === 'project' ? 'Proyecto' : 'Cuadrícula'}</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {pageCount} {pageCount === 1 ? 'hoja' : 'hojas'}
                                </span>
                              </div>
                            </div>
                            {onDeleteSavedTemplate && (
                              <button
                                type="button"
                                title="Eliminar plantilla guardada"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (selectedSavedTplId === st.id) {
                                    setSelectedSavedTplId(null);
                                  }
                                  onDeleteSavedTemplate(st.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/95 dark:bg-[#191922] border border-slate-200 dark:border-[#252531] text-slate-500 hover:text-red-500 shadow-xs transition-opacity cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {category === 'mis-plantillas' && filteredSavedTemplates.length === 0 && (
                  <div className="border border-dashed border-slate-200 dark:border-[#252531] rounded-2xl p-12 text-center space-y-2.5">
                    <BookmarkCheck className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-800 dark:text-white">
                      Aún no tienes plantillas guardadas
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                      Abre cualquier proyecto o usa «Convertir en plantilla» desde el editor o panel de inicio para reutilizar diseños completos aquí.
                    </p>
                  </div>
                )}

                {/* Starter Realistic Templates Grid (Grouped Sections or Filtered Tab) */}
                {filteredStarterTemplates.length > 0 && category === 'secciones' && !searchQuery.trim() ? (
                  <div className="space-y-6">
                    {TEMPLATE_SECTIONS.map((sec) => {
                      const items = filteredStarterTemplates.filter((t) => matchesFilterTab(t, sec.id));
                      if (items.length === 0) return null;
                      return (
                        <div key={sec.id} className="space-y-3">
                          <div className="flex items-end justify-between border-b border-slate-100 dark:border-[#252531] pb-2">
                            <div>
                              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                                {sec.title}
                              </h3>
                              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                                {sec.subtitle}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setCategory(sec.id)}
                              className="text-[11px] font-semibold layco-accent-text hover:underline cursor-pointer shrink-0"
                            >
                              Ver sección ({items.length})
                            </button>
                          </div>
                          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                            {items.map((tpl) => {
                              const selected = !selectedSavedTplId && selectedTpl.id === tpl.id;
                              return (
                                <button
                                  key={tpl.id}
                                  type="button"
                                  data-layco-tilt=""
                                  onClick={() => handleSelectStarterTemplate(tpl)}
                                  onDoubleClick={handleCreateSelected}
                                  className={`group rounded-2xl border p-3.5 text-left flex flex-col gap-3 transition-all cursor-pointer ${
                                    selected
                                      ? 'border-[var(--layco-accent)] layco-card-grad ring-2 ring-[var(--layco-accent-ring)] shadow-md'
                                      : 'layco-card-grad hover:border-[var(--layco-accent)] hover:shadow-md'
                                  }`}
                                >
                                  <div className="h-[172px] w-full bg-slate-100/80 dark:bg-[#07050D] rounded-xl flex items-center justify-center p-2.5 overflow-hidden border border-slate-200/50 dark:border-[#2B2242]">
                                    <div className="transition-transform duration-200 group-hover:scale-[1.03]">
                                      <StarterThumbnail template={tpl} />
                                    </div>
                                  </div>
                                  <div className="w-full min-w-0 px-0.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                        {tpl.name}
                                      </p>
                                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1C1C27] text-slate-500 dark:text-zinc-400 shrink-0">
                                        {tpl.paperPreset}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                                      {tpl.badge} · {tpl.orientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : filteredStarterTemplates.length > 0 ? (
                  <div className="space-y-3">
                    {filteredSavedTemplates.length > 0 && (
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#252531] pb-2">
                        <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                          Plantillas Print App
                        </h3>
                      </div>
                    )}
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredStarterTemplates.map((tpl) => {
                        const selected = !selectedSavedTplId && selectedTpl.id === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            data-layco-tilt=""
                            onClick={() => handleSelectStarterTemplate(tpl)}
                            onDoubleClick={handleCreateSelected}
                            className={`group rounded-2xl border p-3.5 text-left flex flex-col gap-3 transition-all cursor-pointer ${
                              selected
                                ? 'border-[var(--layco-accent)] layco-card-grad ring-2 ring-[var(--layco-accent-ring)] shadow-md'
                                : 'layco-card-grad hover:border-[var(--layco-accent)] hover:shadow-md'
                            }`}
                          >
                            <div className="h-[172px] w-full bg-slate-100/80 dark:bg-[#07050D] rounded-xl flex items-center justify-center p-2.5 overflow-hidden border border-slate-200/50 dark:border-[#2B2242]">
                              <div className="transition-transform duration-200 group-hover:scale-[1.03]">
                                <StarterThumbnail template={tpl} />
                              </div>
                            </div>
                            <div className="w-full min-w-0 px-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                  {tpl.name}
                                </p>
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1C1C27] text-slate-500 dark:text-zinc-400 shrink-0">
                                  {tpl.paperPreset}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                                {tpl.badge} · {tpl.orientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Right Live Inspector & Direct Customization Column */}
              <div className="w-[340px] lg:w-[372px] border-l border-slate-200 dark:border-[#252531] bg-slate-50/70 dark:bg-[#09090D] flex flex-col shrink-0">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* Real Live Sheet Preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                      <span className="font-medium text-slate-700 dark:text-zinc-200">
                        Vista previa en vivo
                      </span>
                      {livePreviewPages.length > 1 ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={safePreviewPageIdx <= 0}
                            onClick={() => setPreviewPageIdx((i) => Math.max(0, i - 1))}
                            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-[#191922] disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span>
                            {safePreviewPageIdx + 1} / {livePreviewPages.length}
                          </span>
                          <button
                            type="button"
                            disabled={safePreviewPageIdx >= livePreviewPages.length - 1}
                            onClick={() =>
                              setPreviewPageIdx((i) =>
                                Math.min(livePreviewPages.length - 1, i + 1)
                              )
                            }
                            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-[#191922] disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span>
                          {currentPreviewPage.widthMm} × {currentPreviewPage.heightMm} mm
                        </span>
                      )}
                    </div>

                    <div className="h-[316px] rounded-xl bg-slate-200/70 dark:bg-[#050507] border border-slate-200 dark:border-[#252531] flex items-center justify-center p-2 overflow-hidden">
                      {currentPreviewPage && (
                        <div className="shadow-md border border-slate-300 dark:border-[#252531] bg-white overflow-hidden">
                          <PageSheetRenderer
                            page={currentPreviewPage}
                            widthPx={inspectorW}
                            heightPx={inspectorH}
                            showMarginGuides={false}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Selected Template Summary */}
                  <div className="space-y-1 border-b border-slate-200 dark:border-[#252531] pb-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {activeSavedTemplate ? activeSavedTemplate.name : selectedTpl.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                      {activeSavedTemplate
                        ? activeSavedTemplate.description ||
                          'Plantilla personalizada guardada en este dispositivo.'
                        : selectedTpl.description}
                    </p>
                  </div>

                  {/* Direct Customization Fields */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                          Nombre del proyecto
                        </span>
                        <input
                          type="text"
                          placeholder={
                            activeSavedTemplate ? activeSavedTemplate.name : selectedTpl.name
                          }
                          value={projectName}
                          onChange={(e) => setProjectName(e.target.value)}
                          className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                          Cliente (opcional)
                        </span>
                        <input
                          type="text"
                          placeholder="Ej. Área comercial"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                        />
                      </label>
                    </div>

                    {showContentCustomizer && (
                      <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-[#252531]">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                            Personalización directa
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Actualiza la hoja en vivo
                          </span>
                        </div>

                        <div>
                          <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-400 block mb-1.5">
                            Color principal de plantilla
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {ACCENT_PRESETS.map((swatch) => (
                              <button
                                key={swatch.hex}
                                type="button"
                                title={swatch.label}
                                onClick={() => {
                                  setAccentColor(swatch.hex);
                                  setSecondaryColor(swatch.secondary);
                                }}
                                style={{ backgroundColor: swatch.hex }}
                                className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                                  accentColor.toUpperCase() === swatch.hex
                                    ? 'ring-2 ring-offset-1 ring-slate-900 dark:ring-white scale-105'
                                    : 'border-black/15 hover:scale-105'
                                }`}
                              />
                            ))}
                            <input
                              type="color"
                              aria-label="Color personalizado de plantilla"
                              value={accentColor}
                              onChange={(e) => setAccentColor(e.target.value.toUpperCase())}
                              className="w-7 h-6 rounded cursor-pointer border border-slate-200 dark:border-[#252531] bg-transparent p-0"
                            />
                          </div>
                        </div>

                        <label className="block">
                          <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                            {selectedTpl.id.startsWith('cv-')
                              ? 'Nombre del candidato'
                              : 'Título principal'}
                          </span>
                          <input
                            type="text"
                            placeholder={
                              selectedTpl.id.startsWith('cv-')
                                ? 'Ej. Valeria Montes Rivera'
                                : 'Opcional: sobrescribir título'
                            }
                            value={primaryTitle}
                            onChange={(e) => setPrimaryTitle(e.target.value)}
                            className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                          />
                        </label>

                        <label className="block">
                          <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                            {selectedTpl.id.startsWith('cv-')
                              ? 'Puesto o especialidad'
                              : 'Subtítulo o rol'}
                          </span>
                          <input
                            type="text"
                            placeholder={
                              selectedTpl.id.startsWith('cv-')
                                ? 'Ej. Directora de Estrategia Digital'
                                : 'Opcional: subtítulo o departamento'
                            }
                            value={subtitleRole}
                            onChange={(e) => setSubtitleRole(e.target.value)}
                            className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                          />
                        </label>

                        <label className="block">
                          <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                            Contacto / Línea pie
                          </span>
                          <input
                            type="text"
                            placeholder="correo@ejemplo.com · +52 55 1234 5678"
                            value={contactLine}
                            onChange={(e) => setContactLine(e.target.value)}
                            className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                          />
                        </label>
                      </div>
                    )}

                    {/* Paper Configuration */}
                    {!activeSavedTemplate && (
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-[#252531]">
                        <label className="block">
                          <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                            Papel
                          </span>
                          <select
                            value={selectedTpl.id.startsWith('cv-') ? 'Carta' : preset}
                            disabled={selectedTpl.id.startsWith('cv-')}
                            onChange={(e) => setPreset(e.target.value as PaperPresetId)}
                            className="mt-1 w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white disabled:opacity-75"
                          >
                            {PAPER_PRESETS.filter((p) => p.id !== 'Personalizado').map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.id}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                            Orientación
                          </span>
                          <select
                            value={orientation}
                            onChange={(e) =>
                              setOrientation(e.target.value as PaperOrientation)
                            }
                            className="mt-1 w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white"
                          >
                            <option value="vertical">Vertical</option>
                            <option value="horizontal">Horizontal</option>
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                            Margen
                          </span>
                          <select
                            value={marginMm}
                            onChange={(e) => setMarginMm(Number(e.target.value))}
                            className="mt-1 w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white tabular-nums"
                          >
                            <option value={5}>5 mm</option>
                            <option value={10}>10 mm</option>
                            <option value={12}>12 mm</option>
                            <option value={20}>20 mm</option>
                          </select>
                        </label>
                      </div>
                    )}
                  </div>
                </div>

                {/* Inspector Footer Action */}
                <div className="p-4 border-t border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] shrink-0 space-y-2">
                  {!activeSavedTemplate && selectedTpl.id.startsWith('cv-') && (
                    <button
                      type="button"
                      onClick={() => setCvWizardOpen(true)}
                      className="w-full h-9 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                    >
                      Llenar datos con cuestionario
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCreateSelected}
                    className={`w-full h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                      !activeSavedTemplate && selectedTpl.id.startsWith('cv-')
                        ? 'layco-neutral-btn'
                        : 'layco-accent-btn'
                    }`}
                  >
                    {activeSavedTemplate
                      ? 'Crear desde mi plantilla'
                      : selectedTpl.id === 'foto-identidad'
                        ? 'Abrir asistente Frente y Reverso'
                        : selectedTpl.id.startsWith('cv-')
                          ? 'Abrir plantilla directamente'
                          : 'Abrir y editar plantilla'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'blank' && (
            <div className="flex-1 p-6 lg:p-8 overflow-y-auto bg-white dark:bg-[#0B0B0F]">
              <div className="max-w-3xl space-y-6">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Crear documento en blanco
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Elige el tamaño de papel, la orientación y los márgenes iniciales antes de abrir el lienzo.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Nombre del proyecto
                    </span>
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder={`Documento ${projects.length + 1}`}
                      className="mt-1.5 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50/50 dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Cliente o etiqueta (opcional)
                    </span>
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ej. Administración"
                      className="mt-1.5 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50/50 dark:bg-[#121218] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                    />
                  </label>
                </div>

                <div className="space-y-2.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-zinc-300 block">
                    Formato de papel
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {PAPER_PRESETS.filter((p) => p.id !== 'Personalizado').map((p) => {
                      const active = preset === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPreset(p.id)}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                            active
                              ? 'border-[var(--layco-accent)] bg-[#FAF9FE] dark:bg-[#151520] ring-1 ring-[var(--layco-accent)]'
                              : 'border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] hover:border-[var(--layco-accent)]'
                          }`}
                        >
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {p.id}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                            {p.baseWidthMm}×{p.baseHeightMm} mm
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5 max-w-md">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Orientación
                    </span>
                    <select
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value as PaperOrientation)}
                      className="mt-1.5 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white"
                    >
                      <option value="vertical">Vertical</option>
                      <option value="horizontal">Horizontal</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Márgenes iniciales
                    </span>
                    <select
                      value={marginMm}
                      onChange={(e) => setMarginMm(Number(e.target.value))}
                      className="mt-1.5 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white tabular-nums"
                    >
                      <option value={5}>5 mm (estrecho)</option>
                      <option value={10}>10 mm</option>
                      <option value={12}>12 mm (estándar)</option>
                      <option value={20}>20 mm (amplio)</option>
                    </select>
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleCreateSelected}
                    className="h-10 px-6 rounded-xl layco-accent-btn text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <FilePlus2 className="w-4 h-4" />
                    <span>Crear hoja en blanco</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'import' && (
            <div className="flex-1 p-6 lg:p-8 overflow-y-auto bg-white dark:bg-[#0B0B0F]">
              <div className="max-w-4xl space-y-6">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Importar archivos y respaldos locales
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Convierte documentos existentes en hojas editables o restaura un proyecto completo guardado en tu equipo.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {onImportDocumentFiles && (
                    <>
                      <button
                        type="button"
                        onClick={() => pdfInputRef.current?.click()}
                        className="group p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-[#2B2B3A] bg-slate-50/60 dark:bg-[#111117] hover:border-[var(--layco-accent)] hover:bg-[#FAF9FE] dark:hover:bg-[#151521] transition-all text-left flex flex-col justify-between gap-5 cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Documento PDF
                          </p>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                            Importa páginas individuales o el archivo completo manteniendo medidas exactas.
                          </p>
                        </div>
                        <span className="text-xs font-semibold layco-accent-text group-hover:underline">
                          Seleccionar .PDF →
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => docxInputRef.current?.click()}
                        className="group p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-[#2B2B3A] bg-slate-50/60 dark:bg-[#111117] hover:border-[var(--layco-accent)] hover:bg-[#FAF9FE] dark:hover:bg-[#151521] transition-all text-left flex flex-col justify-between gap-5 cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center">
                          <FileInput className="w-6 h-6" />
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            Documento Word (DOCX)
                          </p>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                            Convierte textos, títulos, listas y estructura en un documento editable en la hoja.
                          </p>
                        </div>
                        <span className="text-xs font-semibold layco-accent-text group-hover:underline">
                          Seleccionar .DOCX →
                        </span>
                      </button>
                    </>
                  )}

                  {onImportBackupFile && (
                    <button
                      type="button"
                      onClick={() => backupInputRef.current?.click()}
                      className="group p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-[#2B2B3A] bg-slate-50/60 dark:bg-[#111117] hover:border-[var(--layco-accent)] hover:bg-[#FAF9FE] dark:hover:bg-[#151521] transition-all text-left flex flex-col justify-between gap-5 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-xl bg-slate-200/70 dark:bg-[#1E1E2A] text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          Respaldo Print App
                        </p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                          Restaura un proyecto exportado previamente (.layco, .json, .laycoprint o .laicoprint) con sus capas, comentarios e imágenes.
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200 group-hover:underline">
                        Cargar respaldo →
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'custom' && (
            <div className="flex-1 p-6 overflow-y-auto bg-white dark:bg-[#0B0B0F]">
              <div className="max-w-lg space-y-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Tamaño de papel personalizado (mm)
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Define dimensiones exactas en milímetros para etiquetas térmicas, tarjetones o formatos especiales.
                </p>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Nombre del proyecto
                  </span>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Formato personalizado"
                    className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white"
                  />
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Ancho (mm)
                    </span>
                    <input
                      type="number"
                      min={20}
                      max={1200}
                      value={customWidthMm}
                      onChange={(e) =>
                        setCustomWidthMm(Math.max(20, Number(e.target.value) || 20))
                      }
                      className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Alto (mm)
                    </span>
                    <input
                      type="number"
                      min={20}
                      max={1200}
                      value={customHeightMm}
                      onChange={(e) =>
                        setCustomHeightMm(Math.max(20, Number(e.target.value) || 20))
                      }
                      className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Margen (mm)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={marginMm}
                      onChange={(e) => setMarginMm(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleCreateSelected}
                  className="h-9 px-5 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  Crear Proyecto Personalizado
                </button>
              </div>
            </div>
          )}

          {(section === 'recent' || section === 'projects') && (
            <div className="flex-1 p-5 overflow-y-auto bg-white dark:bg-[#0B0B0F]">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                {section === 'recent' ? 'Abiertos recientemente' : 'Todos tus proyectos locales'}
              </h3>
              {projects.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-zinc-400 py-10 text-center border border-dashed border-slate-200 dark:border-[#252531] rounded-xl">
                  Aún no has creado ningún proyecto en este navegador.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(section === 'recent' ? projects.slice(0, 9) : projects).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onOpenProject(p.id);
                        onClose();
                      }}
                      className="p-3 rounded-xl border border-slate-200 dark:border-[#252531] hover:border-[var(--layco-accent)] bg-white dark:bg-[#121218] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <div className="w-12 h-14 bg-slate-100 dark:bg-[#191922] rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                        {p.pages[0]?.thumbnailDataUrl ? (
                          <img
                            src={p.pages[0].thumbnailDataUrl}
                            alt={p.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                            {p.pages[0]?.paperPreset ?? 'A4'}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
                          {p.pages.length} pág. · {p.pages[0]?.paperPreset ?? 'A4'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

      {cvWizardOpen && (
        <CvQuestionnaireModal
          template={selectedTpl}
          preset="Carta"
          orientation={orientation}
          marginMm={marginMm}
          initialAccent={accentColor}
          onCancel={() => setCvWizardOpen(false)}
          onConfirm={(name, pages, personFullName, action, savedQuestionnaire) => {
            setCvWizardOpen(false);
            onCreate({
              name,
              clientName: personFullName ? `CV: ${personFullName}` : 'CV',
              preset: 'Carta',
              orientation,
              marginMm,
              customPages: pages,
              postAction: action,
              cvQuestionnaireData: savedQuestionnaire,
            });
            onClose();
          }}
        />
      )}

      {idPhotoWizardOpen && (
        <IdPhotoPrintModal
          onCancel={() => setIdPhotoWizardOpen(false)}
          onConfirm={(name, pages) => {
            setIdPhotoWizardOpen(false);
            onCreate({
              name,
              preset: pages[0]?.paperPreset || 'A4',
              orientation: pages[0]?.orientation || 'vertical',
              marginMm: pages[0]?.marginsMm.top ?? 12,
              customPages: pages,
            });
            onClose();
          }}
        />
      )}
    </>
  );
};
