import { SLIDE_16_9_MM, SLIDE_THEME_PALETTES } from './motionEngine';
import type {
  ElementAnimation,
  PageChartElement,
  PageDocument,
  PageElement,
  PageInfographicElement,
  PageShapeElement,
  PageTextElement,
  SlideThemePalette,
  SlideTransition,
} from '../types/print';

export type PresentationTemplateCategory =
  | 'empresariales'
  | 'educativas'
  | 'academicas'
  | 'tecnologicas'
  | 'creativas'
  | 'minimalistas'
  | 'marketing'
  | 'portafolios'
  | 'infografias'
  | 'pitch-decks'
  | 'cinematograficas'
  | 'motion-graphics'
  | 'productos';

export interface PresentationTemplateMeta {
  id: string;
  name: string;
  category: PresentationTemplateCategory;
  description: string;
  paletteId: string;
  slideCount: number;
  badge: string;
}

export const PRESENTATION_CATEGORY_LABELS: Array<{
  id: PresentationTemplateCategory;
  label: string;
}> = [
  { id: 'empresariales', label: 'Empresariales' },
  { id: 'pitch-decks', label: 'Pitch decks' },
  { id: 'tecnologicas', label: 'Tecnológicas' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'educativas', label: 'Educativas' },
  { id: 'academicas', label: 'Académicas' },
  { id: 'creativas', label: 'Creativas' },
  { id: 'minimalistas', label: 'Minimalistas' },
  { id: 'portafolios', label: 'Portafolios' },
  { id: 'infografias', label: 'Infografías' },
  { id: 'cinematograficas', label: 'Cinematográficas' },
  { id: 'motion-graphics', label: 'Motion Graphics' },
  { id: 'productos', label: 'Productos' },
];

// ── Clean 16:9 Slide Builder Helpers (with stable motionKey for Morph!) ────

const W = SLIDE_16_9_MM.widthMm; // 338.67
const H = SLIDE_16_9_MM.heightMm; // 190.5

function anim(
  effect: ElementAnimation['effect'],
  startMs: number,
  durationMs = 620,
  category: ElementAnimation['category'] = 'entrance',
  easingName: ElementAnimation['easing']['name'] = 'expoOut'
): ElementAnimation {
  return {
    id: `anim-${crypto.randomUUID().slice(0, 8)}`,
    category,
    effect,
    startMs,
    durationMs,
    easing: { name: easingName },
    trigger: 'withPrevious',
  };
}

function shape(params: {
  key?: string;
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  stroke?: string;
  radius?: number;
  shapeType?: PageShapeElement['shapeType'];
  opacity?: number;
  animations?: ElementAnimation[];
}): PageShapeElement {
  return {
    id: crypto.randomUUID(),
    motionKey: params.key,
    kind: 'shape',
    name: params.name ?? 'Forma',
    shapeType: params.shapeType ?? (params.radius ? 'rounded-rect' : 'rect'),
    centerXMm: params.x + params.w / 2,
    centerYMm: params.y + params.h / 2,
    widthMm: params.w,
    heightMm: params.h,
    angle: 0,
    opacity: params.opacity ?? 1,
    visible: true,
    fill: { type: params.fill ? 'solid' : 'none', color: params.fill || '#FFFFFF' },
    stroke: {
      enabled: Boolean(params.stroke),
      color: params.stroke || '#CBD5E1',
      widthMm: 0.35,
      style: 'solid',
    },
    cornerRadiusMm: params.radius ?? 0,
    animations: params.animations,
  };
}

function text(params: {
  key?: string;
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  html: string;
  valign?: 'top' | 'middle' | 'bottom';
  animations?: ElementAnimation[];
}): PageTextElement {
  return {
    id: crypto.randomUUID(),
    motionKey: params.key,
    kind: 'text',
    name: params.name ?? 'Texto',
    centerXMm: params.x + params.w / 2,
    centerYMm: params.y + params.h / 2,
    widthMm: params.w,
    heightMm: params.h,
    angle: 0,
    opacity: 1,
    visible: true,
    html: params.html,
    verticalAlign: params.valign ?? 'top',
    paddingMm: 0,
    animations: params.animations,
  };
}

function chart(params: {
  key?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  chartKind: PageChartElement['chartKind'];
  title: string;
  labels: string[];
  series: PageChartElement['series'];
  pal: SlideThemePalette;
  animations?: ElementAnimation[];
}): PageChartElement {
  return {
    id: crypto.randomUUID(),
    motionKey: params.key,
    kind: 'chart',
    name: params.title,
    centerXMm: params.x + params.w / 2,
    centerYMm: params.y + params.h / 2,
    widthMm: params.w,
    heightMm: params.h,
    angle: 0,
    opacity: 1,
    visible: true,
    chartKind: params.chartKind,
    title: params.title,
    labels: params.labels,
    series: params.series,
    showLegend: params.series.length > 1,
    showGrid: true,
    showValues: true,
    backgroundColor: params.pal.surface,
    borderColor: params.pal.isDark ? '#2A3346' : '#E2E8F0',
    cornerRadiusMm: 3,
    textColor: params.pal.ink,
    accentColor: params.pal.accent,
    animateProgress: true,
    animations: params.animations ?? [anim('fadeIn', 250, 750)],
  };
}

function infographic(params: {
  key?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  infographicKind: PageInfographicElement['infographicKind'];
  title?: string;
  items: PageInfographicElement['items'];
  pal: SlideThemePalette;
  animations?: ElementAnimation[];
}): PageInfographicElement {
  return {
    id: crypto.randomUUID(),
    motionKey: params.key,
    kind: 'infographic',
    name: params.title ?? 'Infografía',
    centerXMm: params.x + params.w / 2,
    centerYMm: params.y + params.h / 2,
    widthMm: params.w,
    heightMm: params.h,
    angle: 0,
    opacity: 1,
    visible: true,
    infographicKind: params.infographicKind,
    title: params.title,
    items: params.items,
    accentColor: params.pal.accent,
    secondaryColor: params.pal.accentAlt,
    textColor: params.pal.ink,
    backgroundColor: params.pal.surface,
    cornerRadiusMm: 3,
    animations: params.animations ?? [anim('slideInUp', 220, 680)],
  };
}

function mkSlide(
  title: string,
  pal: SlideThemePalette,
  elements: PageElement[],
  transition: SlideTransition,
  speakerNotes = '',
  layoutId: PageDocument['layoutId'] = 'title-content',
  durationSec = 5
): PageDocument {
  return {
    id: crypto.randomUUID(),
    title,
    selectedForPrint: true,
    paperPreset: 'Personalizado',
    orientation: 'horizontal',
    widthMm: W,
    heightMm: H,
    marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
    spacingMm: 4,
    backgroundFill: { type: 'solid', color: pal.background },
    elements,
    transition,
    speakerNotes,
    layoutId,
    durationSec,
    documentContent: undefined,
  };
}

function buildDeck(
  pal: SlideThemePalette,
  spec: {
    kicker: string;
    title: string;
    subtitle: string;
    coverMeta: string;
    agenda: Array<{ title: string; subtitle: string; value: string }>;
    kpis: Array<{ value: string; label: string; detail: string }>;
    chartTitle: string;
    chartKind: PageChartElement['chartKind'];
    labels: string[];
    values: number[];
    closing: string;
    mainTransition?: SlideTransition['type'];
  }
): PageDocument[] {
  const tr: SlideTransition = {
    type: spec.mainTransition ?? 'morph',
    durationMs: 720,
    easing: { name: 'expoOut' },
    advanceOnClick: true,
  };
  const borderCol = pal.isDark ? '#2A3346' : '#E2E8F0';

  // Slide 1: Cover (bold editorial asymmetry + Morph anchor orb/bar)
  const s1 = mkSlide(
    'Portada',
    pal,
    [
      shape({ key: 'accent-orb', x: W - 110, y: -28, w: 140, h: 140, fill: pal.accent, shapeType: 'circle', opacity: pal.isDark ? 0.24 : 0.14, animations: [anim('zoomIn', 0, 900)] }),
      shape({ key: 'accent-bar', x: 24, y: 46, w: 28, h: 3, fill: pal.accent, animations: [anim('revealWipe', 100, 500)] }),
      text({ key: 'kicker', x: 24, y: 54, w: 200, h: 10, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:10pt;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${pal.accent};">${spec.kicker}</p>`, animations: [anim('fadeIn', 150, 500)] }),
      text({ key: 'hero-title', x: 24, y: 68, w: 265, h: 56, html: `<p style="margin:0;font-family:${pal.displayFont};font-size:40pt;font-weight:800;line-height:1.02;letter-spacing:-0.03em;color:${pal.ink};">${spec.title}</p>`, animations: [anim('slideInUp', 220, 700)] }),
      text({ key: 'hero-sub', x: 24, y: 128, w: 230, h: 24, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:15pt;line-height:1.4;color:${pal.muted};">${spec.subtitle}</p>`, animations: [anim('slideInUp', 380, 620)] }),
      shape({ x: 24, y: H - 28, w: W - 48, h: 0.4, fill: borderCol }),
      text({ x: 24, y: H - 22, w: 240, h: 10, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:10pt;color:${pal.muted};">${spec.coverMeta}</p>` }),
    ],
    { type: 'fade', durationMs: 550, easing: { name: 'expoOut' }, advanceOnClick: true },
    `Apertura: presentar el objetivo central de "${spec.title}" y anticipar los tres bloques clave.`,
    'title',
    5
  );

  // Slide 2: Agenda / Roadmap Infographic (Morph moves accent-orb & bar!)
  const s2 = mkSlide(
    'Agenda y Estructura',
    pal,
    [
      shape({ key: 'accent-orb', x: W - 48, y: H - 48, w: 72, h: 72, fill: pal.accentAlt, shapeType: 'circle', opacity: pal.isDark ? 0.18 : 0.1 }),
      shape({ key: 'accent-bar', x: 24, y: 20, w: 18, h: 2.5, fill: pal.accent }),
      text({ key: 'kicker', x: 46, y: 17, w: 180, h: 9, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:9pt;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${pal.accent};">Recorrido</p>` }),
      text({ key: 'hero-title', x: 24, y: 28, w: 260, h: 22, html: `<p style="margin:0;font-family:${pal.displayFont};font-size:26pt;font-weight:800;color:${pal.ink};">Estructura de la presentación</p>`, animations: [anim('slideInLeft', 120, 560)] }),
      infographic({
        key: 'agenda-flow',
        x: 24,
        y: 66,
        w: W - 48,
        h: 88,
        infographicKind: 'process',
        items: spec.agenda.map((a, i) => ({ id: `ag-${i}`, title: a.title, subtitle: a.subtitle, value: a.value, color: i % 2 === 0 ? pal.accent : pal.accentAlt })),
        pal,
      }),
      text({ x: 24, y: H - 20, w: 180, h: 8, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:8.5pt;color:${pal.muted};">${spec.title} · 02</p>` }),
    ],
    tr,
    'Recorrer los bloques de la agenda y señalar cuánto tiempo se dedicará a cada sección.',
    'timeline',
    5
  );

  // Slide 3: KPI Dashboard (3 bold typographic metric cards)
  const kw = (W - 48 - 16) / 3;
  const s3 = mkSlide(
    'Indicadores Clave',
    pal,
    [
      shape({ key: 'accent-bar', x: 24, y: 20, w: 18, h: 2.5, fill: pal.accent }),
      text({ key: 'hero-title', x: 24, y: 28, w: 280, h: 22, html: `<p style="margin:0;font-family:${pal.displayFont};font-size:26pt;font-weight:800;color:${pal.ink};">Impacto en cifras</p>`, animations: [anim('fadeIn', 100, 500)] }),
      ...spec.kpis.slice(0, 3).flatMap((k, i) => {
        const kx = 24 + i * (kw + 8);
        return [
          shape({ key: `kpi-card-${i}`, x: kx, y: 66, w: kw, h: 84, fill: pal.surface, stroke: borderCol, radius: 4, animations: [anim('slideInUp', 160 + i * 110, 620)] }),
          shape({ x: kx, y: 66, w: kw, h: 3.5, fill: i === 0 ? pal.accent : i === 1 ? pal.accentAlt : pal.ink }),
          text({ x: kx + 10, y: 80, w: kw - 20, h: 28, html: `<p style="margin:0;font-family:${pal.displayFont};font-size:34pt;font-weight:800;color:${pal.ink};line-height:1;">${k.value}</p>`, animations: [anim('pop', 280 + i * 110, 520)] }),
          text({ x: kx + 10, y: 112, w: kw - 20, h: 12, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:12pt;font-weight:700;color:${pal.accent};">${k.label}</p>` }),
          text({ x: kx + 10, y: 124, w: kw - 20, h: 20, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:10pt;color:${pal.muted};line-height:1.35;">${k.detail}</p>` }),
        ];
      }),
      text({ x: 24, y: H - 20, w: 180, h: 8, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:8.5pt;color:${pal.muted};">${spec.title} · 03</p>` }),
    ],
    tr,
    'Destacar la métrica principal primero y luego contextualizar las dos métricas complementarias.',
    'kpi-dashboard',
    6
  );

  // Slide 4: Editable Vector Chart + Insights
  const s4 = mkSlide(
    'Análisis de Datos',
    pal,
    [
      shape({ key: 'accent-bar', x: 24, y: 20, w: 18, h: 2.5, fill: pal.accent }),
      text({ key: 'hero-title', x: 24, y: 28, w: 280, h: 22, html: `<p style="margin:0;font-family:${pal.displayFont};font-size:25pt;font-weight:800;color:${pal.ink};">${spec.chartTitle}</p>`, animations: [anim('slideInLeft', 100, 520)] }),
      chart({
        key: 'main-chart',
        x: 24,
        y: 60,
        w: 196,
        h: 106,
        chartKind: spec.chartKind,
        title: spec.chartTitle,
        labels: spec.labels,
        series: [{ id: 's1', name: 'Resultados', color: pal.accent, values: spec.values }],
        pal,
      }),
      shape({ x: 230, y: 60, w: W - 254, h: 106, fill: pal.surface, stroke: borderCol, radius: 4, animations: [anim('slideInRight', 260, 620)] }),
      text({ x: 240, y: 72, w: W - 274, h: 10, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:9pt;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${pal.accent};">Lectura ejecutiva</p>` }),
      text({ x: 240, y: 86, w: W - 274, h: 72, html: `<p style="margin:0 0 10px 0;font-family:${pal.bodyFont};font-size:11pt;color:${pal.ink};line-height:1.45;"><b>Tendencia sostenida:</b> los datos confirman un impulso consistente durante todo el periodo evaluado.</p><p style="margin:0;font-family:${pal.bodyFont};font-size:10.5pt;color:${pal.muted};line-height:1.45;">Todos los valores de este gráfico son 100% editables desde el panel derecho de Print App.</p>` }),
      text({ x: 24, y: H - 20, w: 180, h: 8, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:8.5pt;color:${pal.muted};">${spec.title} · 04</p>` }),
    ],
    { type: 'slide', direction: 'left', durationMs: 600, easing: { name: 'expoOut' }, advanceOnClick: true },
    'Explicar el crecimiento observado en el gráfico y recalcar que las decisiones parten de datos verificables.',
    'caption-media',
    6
  );

  // Slide 5: Closing CTA
  const s5 = mkSlide(
    'Cierre',
    pal,
    [
      shape({ key: 'accent-orb', x: -35, y: H - 90, w: 150, h: 150, fill: pal.accent, shapeType: 'circle', opacity: pal.isDark ? 0.25 : 0.14 }),
      shape({ key: 'accent-bar', x: W / 2 - 20, y: 58, w: 40, h: 3, fill: pal.accent }),
      text({ key: 'hero-title', x: 40, y: 68, w: W - 80, h: 34, html: `<p style="margin:0;font-family:${pal.displayFont};font-size:38pt;font-weight:800;color:${pal.ink};text-align:center;">${spec.closing}</p>`, animations: [anim('cinematicIn', 140, 800)] }),
      text({ key: 'hero-sub', x: 64, y: 108, w: W - 128, h: 20, html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:14pt;color:${pal.muted};text-align:center;">${spec.coverMeta}</p>`, animations: [anim('fadeIn', 420, 620)] }),
    ],
    tr,
    'Abrir espacio para preguntas, feedback y definición de próximos pasos.',
    'closing',
    4
  );

  return [s1, s2, s3, s4, s5];
}

function getPal(id: string): SlideThemePalette {
  return SLIDE_THEME_PALETTES.find((p) => p.id === id) ?? SLIDE_THEME_PALETTES[0];
}

export const PRESENTATION_TEMPLATES_META: PresentationTemplateMeta[] = [
  { id: 'pres-empresarial', name: 'Estrategia Corporativa', category: 'empresariales', description: 'Informe de dirección con KPIs, gráfico trimestral y Morph.', paletteId: 'editorial-ivory', slideCount: 5, badge: '16:9 · Morph' },
  { id: 'pres-pitch-deck', name: 'Pitch Deck Inversionistas', category: 'pitch-decks', description: 'Narrativa ágil de problema, tracción, métricas y cierre.', paletteId: 'obsidian-cinema', slideCount: 5, badge: '16:9 · Oscuro' },
  { id: 'pres-tecnologica', name: 'Arquitectura y Plataforma', category: 'tecnologicas', description: 'Deck técnico cobalto con diagramas de flujo y métricas SLA.', paletteId: 'cobalt-tech', slideCount: 5, badge: '16:9 · Tech' },
  { id: 'pres-marketing', name: 'Lanzamiento de Campaña', category: 'marketing', description: 'Estrategia comercial con embudo, canales y proyección ROAS.', paletteId: 'terracotta-studio', slideCount: 5, badge: '16:9 · Campaña' },
  { id: 'pres-educativa', name: 'Clase y Taller Visual', category: 'educativas', description: 'Secuencia didáctica clara con proceso paso a paso.', paletteId: 'nordic-emerald', slideCount: 5, badge: '16:9 · Didáctica' },
  { id: 'pres-academica', name: 'Defensa de Tesis', category: 'academicas', description: 'Presentación sobria ideal para ponencias y comités académicos.', paletteId: 'editorial-ivory', slideCount: 5, badge: '16:9 · Académica' },
  { id: 'pres-creativa', name: 'Estudio Creativo', category: 'creativas', description: 'Tipografía expresiva, ritmo editorial y acentos cálidos.', paletteId: 'terracotta-studio', slideCount: 5, badge: '16:9 · Editorial' },
  { id: 'pres-minimalista', name: 'Suizo Minimalista', category: 'minimalistas', description: 'Blanco puro, grafito y rojo preciso con cero ruido.', paletteId: 'swiss-slate', slideCount: 5, badge: '16:9 · Minimal' },
  { id: 'pres-portafolio', name: 'Portafolio de Proyectos', category: 'portafolios', description: 'Escaparate oscuro de alto contraste para casos de estudio.', paletteId: 'obsidian-cinema', slideCount: 5, badge: '16:9 · Showcase' },
  { id: 'pres-infografia', name: 'Informe Infográfico', category: 'infografias', description: 'Visualización directa de procesos, métricas y datos.', paletteId: 'nordic-emerald', slideCount: 5, badge: '16:9 · Datos' },
  { id: 'pres-cinematografica', name: 'Presentación Cinematográfica', category: 'cinematograficas', description: 'Transiciones fluidas, enfoque suave y ritmo de película.', paletteId: 'obsidian-cinema', slideCount: 5, badge: '16:9 · Cine' },
  { id: 'pres-motion-graphics', name: 'Motion Graphics Studio', category: 'motion-graphics', description: 'Secuencias dinámicas con entradas escalonadas y Morph.', paletteId: 'cobalt-tech', slideCount: 5, badge: '16:9 · Motion' },
  { id: 'pres-producto', name: 'Lanzamiento de Producto', category: 'productos', description: 'Keynote de producto con foco en beneficio y adopción.', paletteId: 'swiss-slate', slideCount: 5, badge: '16:9 · Keynote' },
];

export function buildPresentationSlidesFromTemplate(templateId: string): {
  slides: PageDocument[];
  palette: SlideThemePalette;
  meta: PresentationTemplateMeta;
} {
  const meta =
    PRESENTATION_TEMPLATES_META.find((t) => t.id === templateId) ??
    PRESENTATION_TEMPLATES_META[0];
  const pal = getPal(meta.paletteId);

  const specs: Record<string, Parameters<typeof buildDeck>[1]> = {
    'pres-empresarial': {
      kicker: 'Plan Estratégico',
      title: 'Crecimiento Sostenible 2026',
      subtitle: 'Prioridades operativas, objetivos comerciales y hoja de ruta anual.',
      coverMeta: 'Dirección Ejecutiva · Presentación Q4',
      agenda: [
        { title: 'Diagnóstico', subtitle: 'Estado actual', value: '01' },
        { title: 'Estrategia', subtitle: '3 pilares clave', value: '02' },
        { title: 'Métricas', subtitle: 'Metas anuales', value: '03' },
        { title: 'Ejecución', subtitle: 'Plan Q1–Q4', value: '04' },
      ],
      kpis: [
        { value: '+38%', label: 'Ingresos recurrentes', detail: 'Comparativa interanual consolidada.' },
        { value: '94%', label: 'Retención neta', detail: 'Cuentas activas con renovación.' },
        { value: '18d', label: 'Ciclo de cierre', detail: 'Reducción de 9 días vs. año previo.' },
      ],
      chartTitle: 'Evolución trimestral de ingresos',
      chartKind: 'column',
      labels: ['Q1', 'Q2', 'Q3', 'Q4'],
      values: [120, 158, 196, 244],
      closing: 'Gracias · ¿Preguntas?',
      mainTransition: 'morph',
    },
    'pres-pitch-deck': {
      kicker: 'Seed Round · 2026',
      title: 'El nuevo estándar de diseño colaborativo',
      subtitle: 'Transformamos documentos estáticos en experiencias interactivas y exportables.',
      coverMeta: 'Pitch Deck · Confidencial para Inversionistas',
      agenda: [
        { title: 'Problema', subtitle: 'Flujos fragmentados', value: '01' },
        { title: 'Solución', subtitle: 'Un solo estudio', value: '02' },
        { title: 'Tracción', subtitle: 'Métricas reales', value: '03' },
        { title: 'Ronda', subtitle: 'Uso de fondos', value: '04' },
      ],
      kpis: [
        { value: '$1.4M', label: 'ARR proyectado', detail: 'Crecimiento mensual compuesto.' },
        { value: '42K', label: 'Equipos activos', detail: 'En 18 países de habla hispana.' },
        { value: '6.2x', label: 'LTV / CAC', detail: 'Retorno eficiente de adquisición.' },
      ],
      chartTitle: 'Crecimiento de usuarios activos (miles)',
      chartKind: 'area',
      labels: ['Ene', 'Mar', 'May', 'Jul', 'Sep', 'Nov'],
      values: [6, 12, 19, 27, 35, 42],
      closing: 'Construyamos juntos el futuro',
      mainTransition: 'morph',
    },
    'pres-tecnologica': {
      kicker: 'Ingeniería & Arquitectura',
      title: 'Plataforma Distribuida v4',
      subtitle: 'Rendimiento predecible, observabilidad y exportación determinista.',
      coverMeta: 'Arquitectura de Sistemas · 2026',
      agenda: [
        { title: 'Núcleo', subtitle: 'Modelo unificado', value: '01' },
        { title: 'Motor', subtitle: 'Render determinista', value: '02' },
        { title: 'API', subtitle: 'Integración limpia', value: '03' },
        { title: 'Escala', subtitle: 'SLA 99.95%', value: '04' },
      ],
      kpis: [
        { value: '60 fps', label: 'Fluidez de canvas', detail: 'Compositor transform + opacity.' },
        { value: '42 ms', label: 'Latencia p95', detail: 'Evaluación pura sin bloqueo.' },
        { value: '99.9%', label: 'Disponibilidad', detail: 'Respaldo automático local.' },
      ],
      chartTitle: 'Tiempos de respuesta por versión (ms)',
      chartKind: 'line',
      labels: ['v6', 'v7', 'v8', 'v8.5', 'v9'],
      values: [148, 112, 86, 62, 42],
      closing: 'Arquitectura lista para escalar',
      mainTransition: 'morph',
    },
    'pres-marketing': {
      kicker: 'Campaña de Lanzamiento',
      title: 'Conquista del Mercado Q4',
      subtitle: 'Posicionamiento, canales digitales y estrategia de conversión.',
      coverMeta: 'Dirección de Marketing · 2026',
      agenda: [
        { title: 'Audiencia', subtitle: 'Segmentos clave', value: '01' },
        { title: 'Mensaje', subtitle: 'Propuesta de valor', value: '02' },
        { title: 'Canales', subtitle: 'Mix de inversión', value: '03' },
        { title: 'Resultados', subtitle: 'ROAS proyectado', value: '04' },
      ],
      kpis: [
        { value: '3.8x', label: 'ROAS estimado', detail: 'Retorno sobre pauta digital.' },
        { value: '120K', label: 'Impresiones', detail: 'Alcance orgánico y pagado.' },
        { value: '4.6%', label: 'Conversión', detail: 'Optimización de landing.' },
      ],
      chartTitle: 'Conversión por canal (%)',
      chartKind: 'bar',
      labels: ['Email', 'Orgánico', 'Video', 'Social'],
      values: [6.4, 4.9, 3.8, 2.7],
      closing: 'Siguiente paso: activar campaña',
      mainTransition: 'slide',
    },
  };

  const chosen = specs[meta.id] ?? {
    kicker: meta.badge,
    title: meta.name,
    subtitle: meta.description,
    coverMeta: `Print App 9.0.0 · ${meta.name}`,
    agenda: [
      { title: 'Contexto', subtitle: 'Punto de partida', value: '01' },
      { title: 'Desarrollo', subtitle: 'Ideas centrales', value: '02' },
      { title: 'Evidencia', subtitle: 'Datos y métricas', value: '03' },
      { title: 'Conclusión', subtitle: 'Acciones clave', value: '04' },
    ],
    kpis: [
      { value: '98%', label: 'Claridad visual', detail: 'Diseño limpio y jerárquico.' },
      { value: '5', label: 'Diapositivas', detail: 'Totalmente editables en 16:9.' },
      { value: 'PPTX', label: 'Exportación', detail: 'Compatible con PDF, Beamer y ODP.' },
    ],
    chartTitle: 'Resumen comparativo',
    chartKind: meta.category === 'infografias' ? 'donut' : meta.category === 'academicas' ? 'line' : 'column',
    labels: ['A', 'B', 'C', 'D'],
    values: [42, 68, 84, 96],
    closing: 'Gracias por su atención',
    mainTransition:
      meta.category === 'cinematograficas'
        ? 'blur'
        : meta.category === 'motion-graphics'
          ? 'morph'
          : 'fade',
  };

  return { slides: buildDeck(pal, chosen), palette: pal, meta };
}
