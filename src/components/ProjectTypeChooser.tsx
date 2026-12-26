import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clapperboard,
  Compass,
  FilePlus2,
  FileText,
  Film,
  LayoutGrid,
  Play,
  Presentation,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  DOCUMENT_HUB_CATEGORIES,
  getDocumentCategoryLabel,
  getDocumentTemplateHubCategory,
  type DocumentHubCategoryId,
} from '../lib/documentTemplateTaxonomy';
import {
  buildProjectPagesFromStarterTemplate,
  STARTER_PROJECT_TEMPLATES,
  type StarterProjectTemplate,
} from '../lib/projectTemplates';
import {
  buildPresentationSlidesFromTemplate,
  PRESENTATION_CATEGORY_LABELS,
  PRESENTATION_TEMPLATES_META,
  type PresentationTemplateCategory,
  type PresentationTemplateMeta,
} from '../lib/presentationTemplates';
import {
  buildScreenplayFromTemplate,
  createBlankScreenplayDocument,
  SCREENPLAY_CATEGORY_LABELS,
  SCREENPLAY_TEMPLATES_META,
  type ScreenplayTemplateMeta,
} from '../lib/screenplayTemplates';
import { SLIDE_16_9_MM, SLIDE_THEME_PALETTES } from '../lib/motionEngine';
import type {
  PageDocument,
  PresentationSettings,
  ScreenplayDocument,
} from '../types/print';
import { PageSheetRenderer } from './PageSheetRenderer';

export type ProjectHubMode = 'select' | 'blank' | 'templates';
type TemplateLibraryScope = 'documents' | 'presentations' | 'screenplays' | 'all';

interface ProjectTypeChooserProps {
  initialMode?: ProjectHubMode;
  projectCount: number;
  onChooseDocumentStudio: (section: 'templates' | 'blank' | 'custom') => void;
  onCreateBlankDocument: () => void;
  onCreateDocumentTemplate: (template: StarterProjectTemplate, customName?: string) => void;
  onCreatePresentation: (options: {
    name: string;
    slides: PageDocument[];
    presentationSettings: PresentationSettings;
  }) => void;
  onCreateScreenplay: (options: {
    name: string;
    screenplay: ScreenplayDocument;
  }) => void;
  onClose: () => void;
}

type UnifiedTemplateItem =
  | {
      kind: 'document';
      id: string;
      doc: StarterProjectTemplate;
      hubCategory: Exclude<DocumentHubCategoryId, 'todas'>;
    }
  | { kind: 'presentation'; id: string; pres: PresentationTemplateMeta }
  | { kind: 'screenplay'; id: string; sp: ScreenplayTemplateMeta };

const docPreviewCache = new Map<string, PageDocument>();
function getDocPreviewPage(tpl: StarterProjectTemplate): PageDocument {
  const key = `${tpl.id}:${tpl.paperPreset}:${tpl.orientation}:hub`;
  const hit = docPreviewCache.get(key);
  if (hit) return hit;
  const page = buildProjectPagesFromStarterTemplate(tpl.id, {
    preset: tpl.paperPreset,
    orientation: tpl.orientation,
    marginMm: 12,
    spacingMm: 4,
  })[0];
  docPreviewCache.set(key, page);
  return page;
}

const presPreviewCache = new Map<string, PageDocument[]>();
function getPresPreviewSlides(id: string): PageDocument[] {
  const hit = presPreviewCache.get(id);
  if (hit) return hit;
  const built = buildPresentationSlidesFromTemplate(id).slides;
  presPreviewCache.set(id, built);
  return built;
}

const spPreviewCache = new Map<string, ScreenplayDocument>();
function getScreenplayPreviewDoc(id: string): ScreenplayDocument {
  const hit = spPreviewCache.get(id);
  if (hit) return hit;
  const built = buildScreenplayFromTemplate(id);
  spPreviewCache.set(id, built);
  return built;
}

export const ProjectTypeChooser: React.FC<ProjectTypeChooserProps> = ({
  initialMode = 'select',
  projectCount,
  onChooseDocumentStudio,
  onCreateBlankDocument,
  onCreateDocumentTemplate,
  onCreatePresentation,
  onCreateScreenplay,
  onClose,
}) => {
  const [mode, setMode] = useState<ProjectHubMode>(initialMode);
  const [scope, setScope] = useState<TemplateLibraryScope>('all');
  const [docCategory, setDocCategory] = useState<DocumentHubCategoryId>('todas');
  const [presCategory, setPresCategory] = useState<'todas' | PresentationTemplateCategory>('todas');
  const [spCategory, setSpCategory] = useState<'todas' | ScreenplayTemplateMeta['category']>(
    'todas'
  );
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<{
    kind: 'document' | 'presentation' | 'screenplay';
    id: string;
  }>(() => ({
    kind: 'presentation',
    id: PRESENTATION_TEMPLATES_META[0].id,
  }));
  const [customName, setCustomName] = useState('');
  const [presPreviewIdx, setPresPreviewIdx] = useState(0);

  const unifiedDocs = useMemo<UnifiedTemplateItem[]>(
    () =>
      STARTER_PROJECT_TEMPLATES.map((doc) => ({
        kind: 'document' as const,
        id: doc.id,
        doc,
        hubCategory: getDocumentTemplateHubCategory(doc),
      })),
    []
  );

  const unifiedPres = useMemo<UnifiedTemplateItem[]>(
    () =>
      PRESENTATION_TEMPLATES_META.map((pres) => ({
        kind: 'presentation' as const,
        id: pres.id,
        pres,
      })),
    []
  );

  const unifiedSp = useMemo<UnifiedTemplateItem[]>(
    () =>
      SCREENPLAY_TEMPLATES_META.map((sp) => ({
        kind: 'screenplay' as const,
        id: sp.id,
        sp,
      })),
    []
  );

  const visibleItems = useMemo<UnifiedTemplateItem[]>(() => {
    const q = search.trim().toLowerCase();
    const pool =
      scope === 'documents'
        ? unifiedDocs.filter(
            (item) =>
              item.kind === 'document' &&
              (docCategory === 'todas' || item.hubCategory === docCategory)
          )
        : scope === 'presentations'
          ? unifiedPres.filter(
              (item) =>
                item.kind === 'presentation' &&
                (presCategory === 'todas' || item.pres.category === presCategory)
            )
          : scope === 'screenplays'
            ? unifiedSp.filter(
                (item) =>
                  item.kind === 'screenplay' &&
                  (spCategory === 'todas' || item.sp.category === spCategory)
              )
            : [...unifiedSp, ...unifiedPres, ...unifiedDocs];

    if (!q) return pool;
    return pool.filter((item) => {
      if (item.kind === 'document') {
        const label = getDocumentCategoryLabel(item.hubCategory).toLowerCase();
        return (
          item.doc.name.toLowerCase().includes(q) ||
          item.doc.description.toLowerCase().includes(q) ||
          item.doc.badge.toLowerCase().includes(q) ||
          label.includes(q) ||
          'documento'.includes(q)
        );
      }
      if (item.kind === 'presentation') {
        const presLabel =
          PRESENTATION_CATEGORY_LABELS.find((c) => c.id === item.pres.category)?.label.toLowerCase() ??
          '';
        return (
          item.pres.name.toLowerCase().includes(q) ||
          item.pres.description.toLowerCase().includes(q) ||
          item.pres.badge.toLowerCase().includes(q) ||
          presLabel.includes(q) ||
          'presentacion presentación diapositiva'.includes(q)
        );
      }
      const spLabel =
        SCREENPLAY_CATEGORY_LABELS.find((c) => c.id === item.sp.category)?.label.toLowerCase() ?? '';
      return (
        item.sp.name.toLowerCase().includes(q) ||
        item.sp.description.toLowerCase().includes(q) ||
        item.sp.badge.toLowerCase().includes(q) ||
        spLabel.includes(q) ||
        'guion screenplay cine serie trelby'.includes(q)
      );
    });
  }, [scope, docCategory, presCategory, spCategory, search, unifiedDocs, unifiedPres, unifiedSp]);

  const activeSelection = useMemo<UnifiedTemplateItem | null>(() => {
    const match = visibleItems.find(
      (i) => i.kind === selectedItem.kind && i.id === selectedItem.id
    );
    return match ?? visibleItems[0] ?? null;
  }, [visibleItems, selectedItem]);

  const handleBlankPresentation = () => {
    const pal = SLIDE_THEME_PALETTES[0];
    const blankSlide: PageDocument = {
      id: crypto.randomUUID(),
      title: 'Diapositiva 1',
      selectedForPrint: true,
      paperPreset: 'Personalizado',
      orientation: 'horizontal',
      widthMm: SLIDE_16_9_MM.widthMm,
      heightMm: SLIDE_16_9_MM.heightMm,
      marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
      spacingMm: 4,
      backgroundFill: { type: 'solid', color: pal.background },
      elements: [
        {
          id: crypto.randomUUID(),
          motionKey: 'accent-bar',
          kind: 'shape',
          name: 'Acento',
          shapeType: 'rect',
          centerXMm: 40,
          centerYMm: 58,
          widthMm: 32,
          heightMm: 3,
          angle: 0,
          opacity: 1,
          visible: true,
          fill: { type: 'solid', color: pal.accent },
          stroke: { enabled: false, color: pal.accent, widthMm: 0, style: 'solid' },
        },
        {
          id: crypto.randomUUID(),
          motionKey: 'hero-title',
          kind: 'text',
          name: 'Título principal',
          centerXMm: 169,
          centerYMm: 92,
          widthMm: 290,
          heightMm: 38,
          angle: 0,
          opacity: 1,
          visible: true,
          paddingMm: 0,
          verticalAlign: 'middle',
          html: `<p style="margin:0;font-family:${pal.displayFont};font-size:40pt;font-weight:800;color:${pal.ink};">Título de la presentación</p>`,
        },
        {
          id: crypto.randomUUID(),
          motionKey: 'hero-sub',
          kind: 'text',
          name: 'Subtítulo',
          centerXMm: 169,
          centerYMm: 124,
          widthMm: 290,
          heightMm: 18,
          angle: 0,
          opacity: 1,
          visible: true,
          paddingMm: 0,
          verticalAlign: 'top',
          html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:15pt;color:${pal.muted};">Haz doble clic para editar o añade diapositivas desde el panel lateral.</p>`,
        },
      ],
      transition: { type: 'fade', durationMs: 550, easing: { name: 'expoOut' }, advanceOnClick: true },
      layoutId: 'title',
      durationSec: 5,
    };
    onCreatePresentation({
      name: customName.trim() || `Presentación ${projectCount + 1}`,
      slides: [blankSlide],
      presentationSettings: {
        fps: 30,
        aspectRatio: '16:9',
        themeId: pal.id,
        palette: pal,
        showProgressBar: true,
        defaultTransition: {
          type: 'morph',
          durationMs: 700,
          easing: { name: 'expoOut' },
          advanceOnClick: true,
        },
      },
    });
  };

  const handleBlankScreenplay = () => {
    const name = customName.trim() || `Guion ${projectCount + 1}`;
    onCreateScreenplay({
      name,
      screenplay: createBlankScreenplayDocument(name),
    });
  };

  const handleConfirmSelection = (item: UnifiedTemplateItem) => {
    if (item.kind === 'document') {
      onCreateDocumentTemplate(item.doc, customName.trim() || undefined);
      return;
    }
    if (item.kind === 'screenplay') {
      const name = customName.trim() || `${item.sp.name} — ${projectCount + 1}`;
      onCreateScreenplay({
        name,
        screenplay: buildScreenplayFromTemplate(item.sp.id, name),
      });
      return;
    }
    const built = buildPresentationSlidesFromTemplate(item.pres.id);
    onCreatePresentation({
      name: customName.trim() || `${item.pres.name} — ${projectCount + 1}`,
      slides: built.slides,
      presentationSettings: {
        fps: 30,
        aspectRatio: '16:9',
        themeId: built.palette.id,
        palette: built.palette,
        showProgressBar: true,
        defaultTransition: {
          type: 'morph',
          durationMs: 720,
          easing: { name: 'expoOut' },
          advanceOnClick: true,
        },
      },
    });
  };

  const openTemplatesScope = (nextScope: TemplateLibraryScope) => {
    setScope(nextScope);
    setDocCategory('todas');
    setPresCategory('todas');
    setSpCategory('todas');
    setSearch('');
    setPresPreviewIdx(0);
    setMode('templates');
    if (nextScope === 'documents') {
      setSelectedItem({ kind: 'document', id: STARTER_PROJECT_TEMPLATES[0].id });
    } else if (nextScope === 'screenplays') {
      setSelectedItem({ kind: 'screenplay', id: SCREENPLAY_TEMPLATES_META[0].id });
    } else {
      setSelectedItem({ kind: 'presentation', id: PRESENTATION_TEMPLATES_META[0].id });
    }
  };

  const headerTitle =
    mode === 'select'
      ? 'Crear nuevo proyecto'
      : mode === 'blank'
        ? 'Crear proyecto en blanco'
        : scope === 'documents'
          ? 'Plantillas de documentos'
          : scope === 'presentations'
            ? 'Plantillas de presentaciones'
            : scope === 'screenplays'
              ? 'Plantillas de guion'
              : 'Todas las plantillas';

  const headerSubtitle =
    mode === 'select'
      ? 'Elige el entorno especializado: Documento (páginas), Presentación (diapositivas) o Guion (formato audiovisual).'
      : mode === 'blank'
        ? 'Selecciona el formato antes de abrir su editor independiente.'
        : 'Cada plantilla abre automáticamente su propio editor especializado.';

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl rounded-2xl border border-slate-200 dark:border-[#262535] bg-white dark:bg-[#0D0D12] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#20202E] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {mode !== 'select' && (
              <button
                type="button"
                onClick={() => setMode('select')}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#191924] text-slate-600 dark:text-zinc-300 cursor-pointer shrink-0"
                aria-label="Volver al selector"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {headerTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                {headerSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#191924] text-slate-500 dark:text-zinc-400 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode 1: Primary 3-way selector (Documento / Presentación / Guion) */}
        {mode === 'select' && (
          <div className="p-6 md:p-8 overflow-y-auto bg-slate-50/70 dark:bg-[#09090D] space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {/* A. DOCUMENTO */}
              <div className="rounded-xl border border-slate-200 dark:border-[#262536] bg-white dark:bg-[#121219] p-5 flex flex-col gap-5 hover:border-slate-400 dark:hover:border-zinc-500 transition-colors">
                <div className="h-44 rounded-lg bg-slate-100 dark:bg-[#171722] p-4 flex items-center justify-center gap-3 overflow-hidden border border-slate-200/80 dark:border-[#252436]">
                  <div className="w-20 h-28 bg-white/80 dark:bg-zinc-100/90 border border-slate-200 shadow-sm p-2 space-y-1.5 -rotate-6 translate-y-2">
                    <div className="h-1.5 w-10 bg-slate-400 rounded-xs" />
                    <div className="h-1 w-full bg-slate-200 rounded-xs" />
                    <div className="h-1 w-5/6 bg-slate-200 rounded-xs" />
                    <div className="h-1 w-full bg-slate-200 rounded-xs" />
                    <div className="h-6 w-full bg-slate-100 border border-slate-200 rounded-xs mt-1" />
                  </div>
                  <div className="w-24 h-34 bg-white border border-slate-200 shadow-md p-2.5 space-y-1.5 z-10">
                    <div className="h-2.5 w-4/5 bg-slate-900 rounded-xs" />
                    <div className="h-1 w-1/2 bg-slate-400 rounded-xs" />
                    <div className="pt-1 space-y-1">
                      <div className="h-1 w-full bg-slate-200 rounded-xs" />
                      <div className="h-1 w-11/12 bg-slate-200 rounded-xs" />
                      <div className="h-1 w-4/5 bg-slate-200 rounded-xs" />
                    </div>
                    <div className="h-8 w-full bg-slate-100 border border-slate-200 rounded-xs mt-1" />
                    <div className="h-1 w-full bg-slate-200 rounded-xs" />
                    <div className="h-1 w-2/3 bg-slate-200 rounded-xs" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-zinc-100 text-white dark:text-slate-900 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Documento
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Crea documentos tradicionales, informes, textos, currículums y archivos preparados para editar e imprimir en páginas.
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                    Páginas · Márgenes · Encabezados · Impresión
                  </p>
                </div>

                <div className="mt-auto flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => openTemplatesScope('documents')}
                    className="w-full h-9 px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Explorar documentos ({STARTER_PROJECT_TEMPLATES.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={onCreateBlankDocument}
                      className="flex-1 h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2C2A3B] text-slate-700 dark:text-zinc-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#191923] cursor-pointer whitespace-nowrap"
                    >
                      En blanco
                    </button>
                    <button
                      type="button"
                      onClick={() => onChooseDocumentStudio('custom')}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2C2A3B] text-slate-700 dark:text-zinc-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#191923] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Papel / CVs</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* B. PRESENTACIÓN */}
              <div className="rounded-xl border border-slate-200 dark:border-[#262536] bg-white dark:bg-[#121219] p-5 flex flex-col gap-5 hover:border-blue-500 transition-colors">
                <div className="h-44 rounded-lg bg-[#0F172A] p-3.5 flex flex-col gap-2.5 overflow-hidden border border-slate-800">
                  <div className="flex-1 flex gap-2 min-h-0">
                    <div className="w-9 flex flex-col gap-1.5 shrink-0">
                      <div className="h-6 rounded-xs bg-white/95 ring-1 ring-blue-400" />
                      <div className="h-6 rounded-xs bg-slate-700/80" />
                      <div className="h-6 rounded-xs bg-slate-700/60" />
                    </div>
                    <div className="flex-1 rounded-sm bg-slate-900 border border-slate-700/80 p-3 flex flex-col justify-center gap-1.5">
                      <div className="h-1 w-7 bg-blue-500" />
                      <div className="h-3 w-4/5 bg-white/95 rounded-xs" />
                      <div className="h-2 w-3/5 bg-slate-400/60 rounded-xs" />
                    </div>
                  </div>
                  <div className="h-4 pt-1.5 border-t border-white/10 flex items-center gap-1.5">
                    <Play className="w-2.5 h-2.5 text-blue-400 fill-blue-400 shrink-0" />
                    <div className="h-1.5 flex-1 rounded-xs bg-blue-500/80" />
                    <div className="h-1.5 w-10 rounded-xs bg-emerald-400/80" />
                    <div className="h-1.5 w-8 rounded-xs bg-amber-400/80" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Presentation className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Presentación
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Crea presentaciones mediante diapositivas 16:9, elementos visuales, capas, gráficos, transiciones y animaciones.
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                    Diapositivas · Morph · Timeline · Modo presentador
                  </p>
                </div>

                <div className="mt-auto flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => openTemplatesScope('presentations')}
                    className="w-full h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Explorar presentaciones ({PRESENTATION_TEMPLATES_META.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleBlankPresentation}
                    className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2C2A3B] text-slate-700 dark:text-zinc-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#191923] cursor-pointer whitespace-nowrap"
                  >
                    Presentación en blanco
                  </button>
                </div>
              </div>

              {/* C. GUION */}
              <div className="rounded-xl border border-slate-200 dark:border-[#262536] bg-white dark:bg-[#121219] p-5 flex flex-col gap-5 hover:border-amber-500 transition-colors">
                <div className="h-44 rounded-lg bg-[#1A1612] p-3.5 flex items-center justify-center overflow-hidden border border-amber-950/60">
                  <div className="w-48 h-36 bg-white rounded-xs shadow-md p-3 font-mono text-[7px] text-slate-900 space-y-1.5 leading-tight">
                    <div className="font-bold tracking-tight">1  INT. ESTUDIO - NOCHE  1</div>
                    <div className="text-slate-600">
                      Luz cálida sobre el escritorio. Dos hojas de guion impresas junto a la lámpara.
                    </div>
                    <div className="pl-14 font-bold pt-0.5">ELENA</div>
                    <div className="pl-8 pr-6 text-slate-800">
                      Cada escena respira a su propio ritmo desde la primera línea.
                    </div>
                    <div className="text-right font-semibold text-slate-500 pt-0.5">
                      CORTE A:
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <Clapperboard className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Guion</h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Escribe guiones cinematográficos, series, cortometrajes y piezas audiovisuales con formato automático, escenas y personajes.
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                    Escenas · Diálogos · Paginación · FDX / Fountain / PDF
                  </p>
                </div>

                <div className="mt-auto flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => openTemplatesScope('screenplays')}
                    className="w-full h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Explorar guiones ({SCREENPLAY_TEMPLATES_META.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleBlankScreenplay}
                    className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2C2A3B] text-slate-700 dark:text-zinc-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#191923] cursor-pointer whitespace-nowrap"
                  >
                    Guion en blanco
                  </button>
                </div>
              </div>
            </div>

            {/* Clean Unified Explorer Strip */}
            <div className="rounded-xl border border-slate-200 dark:border-[#262536] bg-white dark:bg-[#121219] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#232333] text-slate-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Explorar todo el catálogo unificado
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                    {STARTER_PROJECT_TEMPLATES.length +
                      PRESENTATION_TEMPLATES_META.length +
                      SCREENPLAY_TEMPLATES_META.length}{' '}
                    plantillas entre documentos, presentaciones y guiones
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('blank')}
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2C2A3B] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-[#191923] cursor-pointer"
                >
                  Proyectos en blanco
                </button>
                <button
                  type="button"
                  onClick={() => openTemplatesScope('all')}
                  className="h-8 px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Ver todas las plantillas</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mode 2: Blank Project Explicit Chooser */}
        {mode === 'blank' && (
          <div className="p-6 md:p-8 overflow-y-auto bg-slate-50/70 dark:bg-[#09090D]">
            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              <button
                type="button"
                onClick={onCreateBlankDocument}
                className="text-left rounded-xl border border-slate-200 dark:border-[#282638] bg-white dark:bg-[#121219] p-6 flex flex-col gap-4 hover:border-slate-500 dark:hover:border-zinc-400 transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center">
                  <FilePlus2 className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Documento en blanco
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Abre directamente el editor tradicional de páginas para texto, tablas, márgenes, encabezados e impresión.
                  </p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white pt-2">
                  <span>Crear documento A4</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={handleBlankPresentation}
                className="text-left rounded-xl border border-slate-200 dark:border-[#282638] bg-white dark:bg-[#121219] p-6 flex flex-col gap-4 hover:border-blue-500 transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <Film className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Presentación en blanco
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Abre el entorno de diapositivas 16:9 con capas, transiciones, animaciones, Motion Timeline y modo presentador.
                  </p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 pt-2">
                  <span>Crear presentación 16:9</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={handleBlankScreenplay}
                className="text-left rounded-xl border border-slate-200 dark:border-[#282638] bg-white dark:bg-[#121219] p-6 flex flex-col gap-4 hover:border-amber-500 transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                  <Clapperboard className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Guion en blanco
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Abre el motor de escritura de guiones con formato automático INT./EXT., diálogos, escenas y paginación real.
                  </p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 pt-2">
                  <span>Crear guion en Courier 12pt</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Mode 3: Unified / Scoped Template Browser */}
        {mode === 'templates' && (
          <div className="flex-1 flex min-h-0 overflow-hidden">
            <div className="flex-1 p-5 overflow-y-auto space-y-4">
              {/* Segmented Type Scope + Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#161620] shrink-0 overflow-x-auto">
                  {[
                    { id: 'all' as const, label: 'Todas' },
                    { id: 'documents' as const, label: 'Documentos' },
                    { id: 'presentations' as const, label: 'Presentaciones' },
                    { id: 'screenplays' as const, label: 'Guiones' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => openTemplatesScope(tab.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        scope === tab.id
                          ? 'bg-white dark:bg-[#232333] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar plantilla..."
                      className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-[#282638] bg-slate-50 dark:bg-[#13131C] text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  {scope === 'documents' && (
                    <button
                      type="button"
                      onClick={() => onChooseDocumentStudio('templates')}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#282638] text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#181823] whitespace-nowrap cursor-pointer"
                    >
                      Galería avanzada
                    </button>
                  )}
                </div>
              </div>

              {/* Scoped Category Strip */}
              {scope === 'documents' && (
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  {DOCUMENT_HUB_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setDocCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 ${
                        docCategory === cat.id
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#181823]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              )}

              {scope === 'presentations' && (
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setPresCategory('todas')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 ${
                      presCategory === 'todas'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#181823]'
                    }`}
                  >
                    Todas
                  </button>
                  {PRESENTATION_CATEGORY_LABELS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPresCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 ${
                        presCategory === cat.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#181823]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              )}

              {scope === 'screenplays' && (
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setSpCategory('todas')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 ${
                      spCategory === 'todas'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#181823]'
                    }`}
                  >
                    Todas
                  </button>
                  {SCREENPLAY_CATEGORY_LABELS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSpCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 ${
                        spCategory === cat.id
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#181823]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Grid */}
              {visibleItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-zinc-400">
                  No se encontraron plantillas con esa búsqueda o categoría.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {visibleItems.map((item) => {
                    const isPres = item.kind === 'presentation';
                    const isSp = item.kind === 'screenplay';
                    const active =
                      activeSelection?.kind === item.kind && activeSelection?.id === item.id;
                    const title = isPres
                      ? item.pres.name
                      : isSp
                        ? item.sp.name
                        : item.doc.name;
                    const subtitle = isPres
                      ? `${item.pres.slideCount} diapositivas · ${
                          PRESENTATION_CATEGORY_LABELS.find((c) => c.id === item.pres.category)
                            ?.label ?? item.pres.category
                        }`
                      : isSp
                        ? `${item.sp.badge} · ${item.sp.estimatedLength}`
                        : `${item.doc.paperPreset} · ${getDocumentCategoryLabel(item.hubCategory)}`;

                    const spDoc = isSp ? getScreenplayPreviewDoc(item.sp.id) : null;

                    return (
                      <button
                        key={`${item.kind}:${item.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedItem({ kind: item.kind, id: item.id });
                          setPresPreviewIdx(0);
                        }}
                        onDoubleClick={() => handleConfirmSelection(item)}
                        className={`rounded-xl border p-2.5 text-left flex flex-col gap-2 cursor-pointer transition-colors ${
                          active
                            ? isPres
                              ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20'
                              : isSp
                                ? 'border-amber-600 bg-amber-50/40 dark:bg-amber-950/20'
                                : 'border-slate-800 dark:border-zinc-300 bg-slate-100/70 dark:bg-[#1A1A26]'
                            : 'border-slate-200 dark:border-[#242334] bg-white dark:bg-[#121219] hover:border-slate-400 dark:hover:border-zinc-500'
                        }`}
                      >
                        <div className="w-full h-[126px] rounded-lg overflow-hidden border border-slate-200/70 dark:border-[#262536] flex items-center justify-center bg-slate-100 dark:bg-[#08080D]">
                          {isPres ? (
                            <PageSheetRenderer
                              page={getPresPreviewSlides(item.pres.id)[0]}
                              widthPx={208}
                              heightPx={117}
                              showMarginGuides={false}
                              isFinalStatic
                            />
                          ) : isSp && spDoc ? (
                            <div className="w-[100px] h-[116px] bg-white text-slate-900 border border-slate-200 shadow-xs p-2 font-mono text-[6px] leading-tight overflow-hidden space-y-1">
                              {spDoc.blocks.slice(0, 5).map((b) => (
                                <div
                                  key={b.id}
                                  className={
                                    b.type === 'scene'
                                      ? 'font-bold truncate'
                                      : b.type === 'character'
                                        ? 'pl-5 font-bold truncate'
                                        : b.type === 'dialogue'
                                          ? 'pl-2.5 pr-2 line-clamp-2'
                                          : 'line-clamp-2 text-slate-600'
                                  }
                                >
                                  {b.text}
                                </div>
                              ))}
                            </div>
                          ) : item.kind === 'document' ? (
                            <PageSheetRenderer
                              page={getDocPreviewPage(item.doc)}
                              widthPx={item.doc.orientation === 'horizontal' ? 160 : 84}
                              heightPx={item.doc.orientation === 'horizontal' ? 113 : 118}
                              showMarginGuides={false}
                            />
                          ) : null}
                        </div>
                        <div className="px-0.5 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold">
                            {isPres ? (
                              <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                <Presentation className="w-3 h-3" />
                                Presentación
                              </span>
                            ) : isSp ? (
                              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                                <Clapperboard className="w-3 h-3" />
                                Guion
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-300">
                                <FileText className="w-3 h-3" />
                                Documento
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                            {subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Preview & Launch Inspector */}
            {activeSelection && (
              <aside className="w-[320px] border-l border-slate-200 dark:border-[#242334] bg-slate-50/70 dark:bg-[#09090D] p-4 flex flex-col gap-4 shrink-0 overflow-y-auto">
                {activeSelection.kind === 'presentation' ? (
                  (() => {
                    const slides = getPresPreviewSlides(activeSelection.pres.id);
                    const activeSlide =
                      slides[Math.min(presPreviewIdx, slides.length - 1)] ?? slides[0];
                    return (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
                            <span className="font-semibold text-blue-600 dark:text-blue-400">
                              Presentación · 16:9
                            </span>
                            <span className="tabular-nums">
                              {presPreviewIdx + 1} / {slides.length}
                            </span>
                          </div>
                          <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-[#282738] bg-white flex items-center justify-center">
                            <PageSheetRenderer
                              page={activeSlide}
                              widthPx={286}
                              heightPx={161}
                              showMarginGuides={false}
                              isFinalStatic
                            />
                          </div>
                          <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                            {slides.map((s, idx) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setPresPreviewIdx(idx)}
                                className={`px-2 py-1 text-[10px] font-semibold rounded border cursor-pointer shrink-0 tabular-nums ${
                                  idx === presPreviewIdx
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white dark:bg-[#13131B] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-[#282738]'
                                }`}
                              >
                                {idx + 1}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {activeSelection.pres.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                            {activeSelection.pres.description}
                          </p>
                        </div>
                      </>
                    );
                  })()
                ) : activeSelection.kind === 'screenplay' ? (
                  (() => {
                    const spDoc = getScreenplayPreviewDoc(activeSelection.sp.id);
                    return (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
                            <span className="font-semibold text-amber-700 dark:text-amber-300">
                              Guion · {spDoc.format.paperSize}
                            </span>
                            <span>{activeSelection.sp.estimatedLength}</span>
                          </div>
                          <div className="rounded-lg border border-slate-200 dark:border-[#282738] bg-white text-slate-900 p-4 font-mono text-[9.5px] leading-relaxed space-y-2 max-h-[240px] overflow-y-auto shadow-2xs">
                            {spDoc.blocks.slice(0, 7).map((b) => (
                              <div
                                key={b.id}
                                className={
                                  b.type === 'scene'
                                    ? 'font-bold uppercase'
                                    : b.type === 'character'
                                      ? 'pl-14 font-bold uppercase'
                                      : b.type === 'dialogue'
                                        ? 'pl-7 pr-5'
                                        : b.type === 'parenthetical'
                                          ? 'pl-11 italic'
                                          : b.type === 'transition'
                                            ? 'text-right font-semibold uppercase'
                                            : b.type === 'act'
                                              ? 'text-center font-bold underline'
                                              : ''
                                }
                              >
                                {b.text}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {activeSelection.sp.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                            {activeSelection.sp.description}
                          </p>
                        </div>
                      </>
                    );
                  })()
                ) : (
                  (() => {
                    const previewPage = getDocPreviewPage(activeSelection.doc);
                    const isLand = activeSelection.doc.orientation === 'horizontal';
                    return (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
                            <span className="font-semibold text-slate-800 dark:text-zinc-200">
                              Documento · {activeSelection.doc.paperPreset}
                            </span>
                            <span>{isLand ? 'Horizontal' : 'Vertical'}</span>
                          </div>
                          <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-[#282738] bg-slate-200/60 dark:bg-[#14141D] py-3 flex items-center justify-center">
                            <PageSheetRenderer
                              page={previewPage}
                              widthPx={isLand ? 256 : 162}
                              heightPx={isLand ? 181 : 229}
                              showMarginGuides={false}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {activeSelection.doc.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                            {activeSelection.doc.description}
                          </p>
                        </div>
                      </>
                    );
                  })()
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                    Nombre del proyecto
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={
                      activeSelection.kind === 'presentation'
                        ? activeSelection.pres.name
                        : activeSelection.kind === 'screenplay'
                          ? activeSelection.sp.name
                          : activeSelection.doc.name
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-[#282638] bg-white dark:bg-[#121219] text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleConfirmSelection(activeSelection)}
                  className={`mt-auto w-full h-10 rounded-lg text-white text-xs font-semibold cursor-pointer transition-colors ${
                    activeSelection.kind === 'presentation'
                      ? 'bg-blue-600 hover:bg-blue-700'
                      : activeSelection.kind === 'screenplay'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-slate-900 dark:bg-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {activeSelection.kind === 'presentation'
                    ? 'Abrir en editor de presentaciones'
                    : activeSelection.kind === 'screenplay'
                      ? 'Abrir en editor de guion'
                      : 'Abrir en editor de documentos'}
                </button>
              </aside>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
