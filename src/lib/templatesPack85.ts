import { createDefaultPage } from './paperFormats';
import type {
  PageChartElement,
  PageDocument,
  PageElement,
  PageInfographicElement,
  PageShapeElement,
  PageTextElement,
  PaperOrientation,
  PaperPresetId,
} from '../types/print';
import type {
  StarterProjectTemplate,
  TemplateCustomizationOptions,
} from './projectTemplates';

// ── Vector Composition Helpers (CV-grade multi-element architecture) ───────

function rect(params: {
  name?: string;
  x: number; // left mm
  y: number; // top mm
  w: number;
  h: number;
  fill?: string;
  stroke?: string;
  strokeW?: number;
  radius?: number;
  shapeType?: PageShapeElement['shapeType'];
  opacity?: number;
}): PageShapeElement {
  return {
    id: crypto.randomUUID(),
    kind: 'shape',
    name: params.name ?? 'Bloque',
    shapeType: params.shapeType ?? (params.radius ? 'rounded-rect' : 'rect'),
    centerXMm: params.x + params.w / 2,
    centerYMm: params.y + params.h / 2,
    widthMm: params.w,
    heightMm: params.h,
    angle: 0,
    opacity: params.opacity ?? 1,
    visible: true,
    fill: { type: params.fill ? 'solid' : 'none', color: params.fill || '#FFFFFF', opacity: 1 },
    stroke: {
      enabled: Boolean(params.stroke),
      color: params.stroke || '#CBD5E1',
      widthMm: params.strokeW ?? 0.35,
      style: 'solid',
    },
    cornerRadiusMm: params.radius ?? 0,
  };
}

function txt(params: {
  name?: string;
  x: number; // left mm
  y: number; // top mm
  w: number;
  h: number;
  html: string;
  bg?: string;
  pad?: number;
  valign?: 'top' | 'middle' | 'bottom';
  borderColor?: string;
  radius?: number;
}): PageTextElement {
  return {
    id: crypto.randomUUID(),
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
    backgroundColor: params.bg,
    paddingMm: params.pad ?? 0,
    verticalAlign: params.valign ?? 'top',
    cornerRadiusMm: params.radius ?? 0,
    border: params.borderColor
      ? { enabled: true, color: params.borderColor, widthMm: 0.3, style: 'solid' }
      : undefined,
  };
}

function chartEl(params: {
  x: number;
  y: number;
  w: number;
  h: number;
  chartKind: PageChartElement['chartKind'];
  title: string;
  labels: string[];
  series: PageChartElement['series'];
  accentColor: string;
  bg?: string;
  textColor?: string;
}): PageChartElement {
  return {
    id: crypto.randomUUID(),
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
    showValues: false,
    backgroundColor: params.bg ?? '#FFFFFF',
    borderColor: '#E2E8F0',
    cornerRadiusMm: 2,
    textColor: params.textColor ?? '#0F172A',
    accentColor: params.accentColor,
  };
}

function infoEl(params: {
  x: number;
  y: number;
  w: number;
  h: number;
  infographicKind: PageInfographicElement['infographicKind'];
  title?: string;
  items: PageInfographicElement['items'];
  accentColor: string;
  bg?: string;
  textColor?: string;
}): PageInfographicElement {
  return {
    id: crypto.randomUUID(),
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
    accentColor: params.accentColor,
    backgroundColor: params.bg ?? '#FFFFFF',
    textColor: params.textColor ?? '#0F172A',
    cornerRadiusMm: 2,
  };
}

const FONT_SANS = '"Plus Jakarta Sans", Arial, Helvetica, sans-serif';
const FONT_SERIF = '"Fraunces", Georgia, "Times New Roman", serif';
const FONT_MONO = '"JetBrains Mono", Consolas, monospace';

const p = (text: string, size = 8.8, color = '#334155', extra = '') =>
  `<p style="margin:0;font-family:${FONT_SANS};font-size:${size}pt;line-height:1.42;color:${color};${extra}">${text}</p>`;

const hLabel = (text: string, accent: string, size = 7.4) =>
  `<p style="margin:0 0 2px 0;font-family:${FONT_SANS};font-size:${size}pt;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${accent};">${text}</p>`;

const hTitle = (text: string, ink: string, size = 20, font = FONT_SANS, extra = '') =>
  `<p style="margin:0;font-family:${font};font-size:${size}pt;font-weight:800;line-height:1.08;color:${ink};letter-spacing:-0.02em;${extra}">${text}</p>`;

const hSec = (text: string, color = '#0F172A', size = 10) =>
  `<p style="margin:0 0 2px 0;font-family:${FONT_SANS};font-size:${size}pt;font-weight:700;color:${color};">${text}</p>`;

const bulletRows = (items: string[], size = 8.2, color = '#334155', dotColor = '#1E40AF') =>
  items
    .map(
      (it) =>
        `<p style="margin:0 0 3px 0;font-family:${FONT_SANS};font-size:${size}pt;line-height:1.38;color:${color};"><span style="color:${dotColor};font-weight:700;margin-right:4px;">•</span>${it}</p>`
    )
    .join('');

// ── Shared Layout Archetypes (visually distinct, zero overlap, print-ready) ──

type Archetype =
  | 'editorial-magazine'
  | 'executive-band'
  | 'sidebar-dossier'
  | 'kpi-report'
  | 'brand-specimen'
  | 'storyboard-grid'
  | 'invoice-ledger'
  | 'character-sheet'
  | 'wireframe-ui'
  | 'poster-bold'
  | 'certificate-classic'
  | 'planner-columns'
  | 'letter-formal'
  | 'checklist-cards'
  | 'timeline-roadmap'
  | 'comparison-split';

interface Pack85Def {
  meta: StarterProjectTemplate;
  archetype: Archetype;
  accent: string;
  accentAlt: string;
  ink: string;
  surface: string;
  paperBg?: string;
  kicker: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  stats?: Array<{ value: string; label: string }>;
  sections: Array<{ heading: string; body: string[]; tag?: string }>;
  footerLeft: string;
  footerRight: string;
  swatches?: string[];
  chartData?: { labels: string[]; values: number[]; label: string; kind: PageChartElement['chartKind'] };
  timelineItems?: Array<{ title: string; subtitle: string; value: string }>;
}

function buildElementsForDef(
  def: Pack85Def,
  W: number,
  H: number,
  accent: string,
  surface: string
): PageElement[] {
  const els: PageElement[] = [];
  const ink = def.ink;
  const alt = def.accentAlt;
  const M = 14;
  const innerW = W - M * 2;
  const muted = '#64748B';

  switch (def.archetype) {
    // 1. Editorial Magazine — dark header stripe, serif headline, drop-cap lead, 2-column body + side note card
    case 'editorial-magazine': {
      els.push(rect({ x: 0, y: 0, w: W, h: 4, fill: accent }));
      els.push(txt({ x: M, y: 12, w: innerW * 0.65, h: 7, html: hLabel(def.kicker, accent, 8) }));
      els.push(txt({ x: W - M - 48, y: 12, w: 48, h: 7, html: p(def.footerRight, 7.6, muted, 'text-align:right;') }));
      els.push(rect({ x: M, y: 19, w: innerW, h: 0.4, fill: '#CBD5E1' }));
      els.push(txt({ x: M, y: 24, w: innerW, h: 24, html: hTitle(def.title, ink, 25, FONT_SERIF) }));
      els.push(txt({ x: M, y: 49, w: innerW * 0.85, h: 12, html: p(def.subtitle, 10, muted, 'font-style:italic;') }));

      // Featured accent band / pull-quote card
      els.push(rect({ x: M, y: 65, w: innerW, h: 24, fill: surface, stroke: '#E2E8F0', radius: 2 }));
      els.push(rect({ x: M, y: 65, w: 2.5, h: 24, fill: accent }));
      els.push(txt({ x: M + 8, y: 70, w: innerW - 14, h: 16, valign: 'middle', html: p(`“${def.sections[0]?.body[0] ?? def.subtitle}”`, 9.8, ink, `font-family:${FONT_SERIF};font-style:italic;`) }));

      // 2-column balanced body
      const colW = (innerW - 10) / 2;
      const bodyTop = 98;
      def.sections.slice(0, 4).forEach((sec, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = M + col * (colW + 10);
        const cy = bodyTop + row * 68;
        els.push(txt({ x: cx, y: cy, w: colW, h: 8, html: hSec(`0${i + 1}. ${sec.heading}`, accent, 9.5) }));
        els.push(rect({ x: cx, y: cy + 8, w: 18, h: 0.7, fill: accent }));
        els.push(txt({ x: cx, y: cy + 12, w: colW, h: 48, html: bulletRows(sec.body, 8.4, '#334155', accent) }));
      });

      // Bottom highlight strip
      els.push(rect({ x: M, y: H - 36, w: innerW, h: 18, fill: ink, radius: 1.5 }));
      els.push(txt({ x: M + 6, y: H - 32, w: innerW - 12, h: 11, valign: 'middle', html: p(`${def.footerLeft}  ·  ${def.badgeText ?? 'Edición editorial'}`, 8.2, '#F8FAFC', 'font-weight:600;') }));
      els.push(txt({ x: M, y: H - 14, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 2. Executive Band — deep full-width hero banner, 3 KPI tiles, structured section cards
    case 'executive-band': {
      els.push(rect({ x: 0, y: 0, w: W, h: 52, fill: ink }));
      els.push(rect({ x: 0, y: 52, w: W, h: 2.2, fill: accent }));
      els.push(txt({ x: M, y: 12, w: innerW, h: 7, html: hLabel(def.kicker, '#93C5FD', 7.8) }));
      els.push(txt({ x: M, y: 20, w: innerW * 0.88, h: 18, html: hTitle(def.title, '#FFFFFF', 21, FONT_SANS) }));
      els.push(txt({ x: M, y: 39, w: innerW * 0.82, h: 10, html: p(def.subtitle, 9, '#CBD5E1') }));

      const stats = def.stats ?? [
        { value: '12+', label: 'Entregables' },
        { value: 'Q2', label: 'Horizonte' },
        { value: '98%', label: 'Meta KPI' },
      ];
      const sw = (innerW - 8) / 3;
      stats.slice(0, 3).forEach((s, i) => {
        const sx = M + i * (sw + 4);
        els.push(rect({ x: sx, y: 62, w: sw, h: 22, fill: surface, stroke: '#E2E8F0', radius: 2 }));
        els.push(txt({ x: sx + 5, y: 65, w: sw - 10, h: 10, html: `<p style="margin:0;font-family:${FONT_SANS};font-size:16pt;font-weight:800;color:${accent};line-height:1;">${s.value}</p>` }));
        els.push(txt({ x: sx + 5, y: 76, w: sw - 10, h: 6, html: p(s.label, 7.2, muted, 'font-weight:600;text-transform:uppercase;letter-spacing:0.06em;') }));
      });

      const secTop = 94;
      const cardH = Math.min(40, (H - secTop - 22) / Math.max(2, Math.min(4, def.sections.length)) - 4);
      def.sections.slice(0, 4).forEach((sec, i) => {
        const cy = secTop + i * (cardH + 4);
        els.push(rect({ x: M, y: cy, w: innerW, h: cardH, fill: '#FFFFFF', stroke: '#E2E8F0', radius: 2 }));
        els.push(rect({ x: M, y: cy, w: 12, h: cardH, fill: i % 2 === 0 ? accent : ink }));
        els.push(txt({ x: M, y: cy, w: 12, h: cardH, valign: 'middle', html: p(`0${i + 1}`, 9.5, '#FFFFFF', 'font-weight:800;text-align:center;') }));
        els.push(txt({ x: M + 17, y: cy + 4, w: innerW - 22, h: 7, html: hSec(sec.heading, ink, 9.5) }));
        els.push(txt({ x: M + 17, y: cy + 12, w: innerW - 22, h: cardH - 15, html: bulletRows(sec.body.slice(0, 3), 8.2, '#334155', accent) }));
      });
      els.push(rect({ x: M, y: H - 16, w: innerW, h: 0.35, fill: '#CBD5E1' }));
      els.push(txt({ x: M, y: H - 13, w: innerW / 2, h: 7, html: p(def.footerLeft, 7.2, muted) }));
      els.push(txt({ x: W - M - innerW / 2, y: H - 13, w: innerW / 2, h: 7, html: p(def.footerRight, 7.2, muted, 'text-align:right;') }));
      break;
    }

    // 3. Sidebar Dossier — strong left column inspired directly by our CV layouts!
    case 'sidebar-dossier': {
      const sideW = 62;
      els.push(rect({ x: 0, y: 0, w: sideW, h: H, fill: ink }));
      els.push(rect({ x: 0, y: 0, w: sideW, h: 5, fill: accent }));
      // Geometric badge inside sidebar
      els.push(rect({ x: 11, y: 18, w: 40, h: 40, fill: accent, shapeType: 'circle' }));
      const initials = def.title.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
      els.push(txt({ x: 11, y: 18, w: 40, h: 40, valign: 'middle', html: p(initials, 20, '#FFFFFF', 'font-weight:800;text-align:center;letter-spacing:0.04em;') }));

      els.push(txt({ x: 8, y: 68, w: sideW - 16, h: 12, html: p(def.badgeText ?? def.kicker, 7.8, '#93C5FD', 'font-weight:700;text-transform:uppercase;letter-spacing:0.08em;text-align:center;') }));
      els.push(rect({ x: 14, y: 83, w: sideW - 28, h: 0.5, fill: '#334155' }));

      // Sidebar stats/summary blocks
      const sItems = def.stats ?? [
        { value: 'v2.4', label: 'Versión' },
        { value: 'Alta', label: 'Prioridad' },
        { value: '2026', label: 'Ciclo' },
      ];
      sItems.slice(0, 3).forEach((st, i) => {
        const sy = 94 + i * 24;
        els.push(rect({ x: 8, y: sy, w: sideW - 16, h: 19, fill: '#1E293B', radius: 1.5 }));
        els.push(txt({ x: 12, y: sy + 3, w: sideW - 24, h: 8, html: p(st.value, 11, '#FFFFFF', 'font-weight:800;') }));
        els.push(txt({ x: 12, y: sy + 11, w: sideW - 24, h: 6, html: p(st.label, 6.8, '#94A3B8', 'text-transform:uppercase;letter-spacing:0.06em;') }));
      });
      if (def.sections[3]) {
        els.push(txt({ x: 8, y: 176, w: sideW - 16, h: 7, html: hLabel(def.sections[3].heading, '#93C5FD', 7) }));
        els.push(txt({ x: 8, y: 185, w: sideW - 16, h: 70, html: bulletRows(def.sections[3].body, 7.6, '#CBD5E1', accent) }));
      }
      els.push(txt({ x: 8, y: H - 15, w: sideW - 16, h: 8, html: p(def.footerRight, 7, '#64748B', 'text-align:center;') }));

      // Main right area
      const rx = sideW + 12;
      const rw = W - rx - 12;
      els.push(txt({ x: rx, y: 16, w: rw, h: 7, html: hLabel(def.kicker, accent, 7.8) }));
      els.push(txt({ x: rx, y: 24, w: rw, h: 20, html: hTitle(def.title, ink, 19.5, FONT_SANS) }));
      els.push(txt({ x: rx, y: 45, w: rw, h: 11, html: p(def.subtitle, 9, muted) }));
      els.push(rect({ x: rx, y: 59, w: rw, h: 0.7, fill: accent }));

      def.sections.slice(0, 3).forEach((sec, i) => {
        const sy = 67 + i * 62;
        els.push(txt({ x: rx, y: sy, w: rw, h: 7, html: hSec(sec.heading, accent, 9.6) }));
        els.push(rect({ x: rx, y: sy + 9, w: rw, h: 48, fill: surface, stroke: '#E2E8F0', radius: 2 }));
        els.push(txt({ x: rx + 5, y: sy + 13, w: rw - 10, h: 40, html: bulletRows(sec.body, 8.3, '#1E293B', accent) }));
      });
      els.push(txt({ x: rx, y: H - 14, w: rw, h: 7, html: p(def.footerLeft, 7.2, muted) }));
      break;
    }

    // 4. KPI Report — executive dashboard with real vector Chart element!
    case 'kpi-report': {
      els.push(rect({ x: 0, y: 0, w: W, h: 36, fill: '#FFFFFF' }));
      els.push(rect({ x: 0, y: 36, w: W, h: 1.5, fill: accent }));
      els.push(txt({ x: M, y: 10, w: innerW * 0.7, h: 6, html: hLabel(def.kicker, accent, 7.5) }));
      els.push(txt({ x: M, y: 17, w: innerW * 0.72, h: 14, html: hTitle(def.title, ink, 17.5, FONT_SANS) }));
      els.push(rect({ x: W - M - 40, y: 13, w: 40, h: 16, fill: accent, radius: 1.5 }));
      els.push(txt({ x: W - M - 40, y: 13, w: 40, h: 16, valign: 'middle', html: p(def.badgeText ?? 'INFORME', 7.5, '#FFFFFF', 'font-weight:700;text-align:center;letter-spacing:0.06em;') }));

      // 4 KPI Cards
      const stats = def.stats ?? [
        { value: '+24%', label: 'Crecimiento' },
        { value: '1,420', label: 'Activos' },
        { value: '99.2%', label: 'Uptime' },
        { value: '4.9/5', label: 'CSAT' },
      ];
      const kw = (innerW - 9) / 4;
      stats.slice(0, 4).forEach((st, i) => {
        const kx = M + i * (kw + 3);
        els.push(rect({ x: kx, y: 44, w: kw, h: 25, fill: surface, stroke: '#E2E8F0', radius: 2 }));
        els.push(rect({ x: kx, y: 44, w: kw, h: 1.6, fill: i === 0 ? accent : i === 1 ? alt : '#0F172A' }));
        els.push(txt({ x: kx + 4, y: 49, w: kw - 8, h: 10, html: `<p style="margin:0;font-family:${FONT_SANS};font-size:14pt;font-weight:800;color:${ink};">${st.value}</p>` }));
        els.push(txt({ x: kx + 4, y: 60, w: kw - 8, h: 6, html: p(st.label, 6.8, muted, 'font-weight:600;') }));
      });

      // Real SVG Chart!
      const cd = def.chartData ?? {
        kind: 'column',
        label: 'Evolución trimestral',
        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
        values: [48, 66, 82, 95],
      };
      els.push(
        chartEl({
          x: M,
          y: 76,
          w: innerW,
          h: 82,
          chartKind: cd.kind,
          title: cd.label,
          labels: cd.labels,
          series: [{ id: 's1', name: 'Actual', color: accent, values: cd.values }],
          accentColor: accent,
          bg: '#FFFFFF',
        })
      );

      // Bottom 2 analysis columns
      const cw = (innerW - 6) / 2;
      def.sections.slice(0, 2).forEach((sec, i) => {
        const cx = M + i * (cw + 6);
        els.push(rect({ x: cx, y: 166, w: cw, h: H - 186, fill: surface, stroke: '#E2E8F0', radius: 2 }));
        els.push(txt({ x: cx + 5, y: 171, w: cw - 10, h: 7, html: hSec(sec.heading, accent, 9) }));
        els.push(txt({ x: cx + 5, y: 180, w: cw - 10, h: H - 204, html: bulletRows(sec.body, 8, '#334155', accent) }));
      });
      els.push(txt({ x: M, y: H - 13, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 5. Brand Specimen — giant 'Aa' display card + real color swatches + grid tokens
    case 'brand-specimen': {
      els.push(rect({ x: 0, y: 0, w: W, h: H, fill: def.paperBg ?? '#FAFAFA' }));
      els.push(txt({ x: M, y: 12, w: innerW, h: 7, html: hLabel(def.kicker, accent, 8) }));
      els.push(txt({ x: M, y: 20, w: innerW, h: 16, html: hTitle(def.title, ink, 20, FONT_SANS) }));
      els.push(rect({ x: M, y: 38, w: innerW, h: 0.6, fill: ink }));

      // Giant 'Aa' Type Specimen Card
      els.push(rect({ x: M, y: 45, w: 96, h: 68, fill: ink, radius: 2.5 }));
      els.push(txt({ x: M + 4, y: 49, w: 88, h: 46, valign: 'middle', html: `<p style="margin:0;font-family:${FONT_SERIF};font-size:46pt;font-weight:800;color:#FFFFFF;text-align:center;line-height:1;">Aa</p>` }));
      els.push(txt({ x: M + 6, y: 99, w: 84, h: 9, html: p('Tipografía Display · 400 / 700 / 800', 7.4, '#CBD5E1', 'text-align:center;') }));

      // Secondary spec block
      els.push(rect({ x: M + 102, y: 45, w: innerW - 102, h: 68, fill: '#FFFFFF', stroke: '#E2E8F0', radius: 2.5 }));
      els.push(txt({ x: M + 108, y: 50, w: innerW - 114, h: 7, html: hLabel('Escala y jerarquía', accent, 7.4) }));
      els.push(txt({ x: M + 108, y: 59, w: innerW - 114, h: 14, html: `<p style="margin:0;font-size:18pt;font-weight:800;color:${ink};">Titular Principal</p>` }));
      els.push(txt({ x: M + 108, y: 74, w: innerW - 114, h: 10, html: `<p style="margin:0;font-size:12pt;font-weight:600;color:${muted};">Subtítulo editorial 12pt</p>` }));
      els.push(txt({ x: M + 108, y: 86, w: innerW - 114, h: 20, html: p('Cuerpo legible 9.5pt para documentación, guías de uso y sistemas de diseño.', 8.5, '#334155') }));

      // Real Color Swatch Row
      const swatches = def.swatches ?? [ink, accent, alt, '#64748B', '#E2E8F0'];
      els.push(txt({ x: M, y: 121, w: innerW, h: 7, html: hLabel('Sistema cromático oficial', ink, 7.6) }));
      const swW = (innerW - (swatches.length - 1) * 4) / swatches.length;
      swatches.forEach((hex, i) => {
        const sx = M + i * (swW + 4);
        els.push(rect({ x: sx, y: 129, w: swW, h: 32, fill: hex, stroke: '#CBD5E1', strokeW: 0.25, radius: 2 }));
        els.push(rect({ x: sx, y: 161, w: swW, h: 12, fill: '#FFFFFF', stroke: '#E2E8F0', strokeW: 0.25 }));
        els.push(txt({ x: sx + 2, y: 163, w: swW - 4, h: 8, valign: 'middle', html: p(hex.toUpperCase(), 7.2, ink, `font-family:${FONT_MONO};font-weight:700;text-align:center;`) }));
      });

      // Lower design rules grid
      const cw = (innerW - 6) / 2;
      def.sections.slice(0, 2).forEach((sec, i) => {
        const cx = M + i * (cw + 6);
        els.push(rect({ x: cx, y: 182, w: cw, h: H - 202, fill: '#FFFFFF', stroke: '#E2E8F0', radius: 2 }));
        els.push(txt({ x: cx + 6, y: 187, w: cw - 12, h: 7, html: hSec(sec.heading, accent, 9.2) }));
        els.push(txt({ x: cx + 6, y: 196, w: cw - 12, h: H - 220, html: bulletRows(sec.body, 8.2, '#334155', accent) }));
      });
      els.push(txt({ x: M, y: H - 14, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 6. Storyboard / Moodboard Grid — visual 2×3 frames with caption lines
    case 'storyboard-grid': {
      els.push(rect({ x: 0, y: 0, w: W, h: 24, fill: ink }));
      els.push(txt({ x: M, y: 6, w: innerW * 0.72, h: 12, valign: 'middle', html: hTitle(def.title, '#FFFFFF', 15, FONT_SANS) }));
      els.push(txt({ x: W - M - 48, y: 6, w: 48, h: 12, valign: 'middle', html: p(def.kicker, 7.6, '#FBBF24', 'font-weight:700;text-align:right;text-transform:uppercase;') }));

      const cols = W > H ? 3 : 2;
      const rows = W > H ? 2 : 3;
      const gap = 6;
      const cw = (innerW - (cols - 1) * gap) / cols;
      const ch = (H - 48 - (rows - 1) * gap) / rows;
      const shades = [accent, '#1E293B', alt, '#475569', '#0F172A', surface];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const fx = M + c * (cw + gap);
          const fy = 31 + r * (ch + gap);
          const sec = def.sections[idx % def.sections.length];
          els.push(rect({ x: fx, y: fy, w: cw, h: ch, fill: '#FFFFFF', stroke: '#CBD5E1', radius: 2 }));
          // Visual scene box inside frame
          const picH = ch * 0.56;
          els.push(rect({ x: fx + 3, y: fy + 3, w: cw - 6, h: picH, fill: shades[idx % shades.length], opacity: idx === 5 ? 1 : 0.88, radius: 1 }));
          els.push(txt({ x: fx + 6, y: fy + 6, w: cw - 12, h: 8, html: p(`ESCENA 0${idx + 1}`, 7, idx === 5 ? ink : '#FFFFFF', `font-family:${FONT_MONO};font-weight:700;`) }));
          els.push(txt({ x: fx + 4, y: fy + picH + 6, w: cw - 8, h: 7, html: hSec(sec?.heading ?? `Plano ${idx + 1}`, ink, 8.2) }));
          els.push(txt({ x: fx + 4, y: fy + picH + 14, w: cw - 8, h: ch - picH - 18, html: p(sec?.body[0] ?? 'Acción visual, encuadre y nota de iluminación.', 7.2, muted) }));
        }
      }
      els.push(txt({ x: M, y: H - 12, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 7. Invoice Ledger — crisp commercial header, client/meta boxes, structured table, total badge
    case 'invoice-ledger': {
      els.push(rect({ x: 0, y: 0, w: 6, h: H, fill: accent }));
      els.push(txt({ x: M + 4, y: 14, w: 100, h: 12, html: hTitle(def.title, ink, 21, FONT_SANS) }));
      els.push(txt({ x: M + 4, y: 27, w: 100, h: 7, html: p(def.subtitle, 8.6, muted) }));

      els.push(rect({ x: W - M - 58, y: 14, w: 58, h: 24, fill: surface, stroke: '#CBD5E1', radius: 2 }));
      els.push(txt({ x: W - M - 54, y: 17, w: 50, h: 6, html: hLabel('Folio / Referencia', accent, 6.8) }));
      els.push(txt({ x: W - M - 54, y: 24, w: 50, h: 10, html: p(def.badgeText ?? '#2026-041', 11, ink, `font-family:${FONT_MONO};font-weight:700;`) }));

      // Client + Issuer boxes
      const bw = (innerW - 10) / 2;
      [
        { label: 'Emitido por', lines: def.sections[0]?.body ?? ['Estudio Print App', 'contacto@estudio.com'] },
        { label: 'Dirigido a', lines: def.sections[1]?.body ?? ['Cliente Corporativo S.A.', 'Dirección fiscal y RFC'] },
      ].forEach((b, i) => {
        const bx = M + 4 + i * (bw + 6);
        els.push(rect({ x: bx, y: 48, w: bw, h: 28, fill: surface, stroke: '#E2E8F0', radius: 1.5 }));
        els.push(txt({ x: bx + 5, y: 52, w: bw - 10, h: 6, html: hLabel(b.label, accent, 6.8) }));
        els.push(txt({ x: bx + 5, y: 59, w: bw - 10, h: 15, html: b.lines.slice(0, 2).map((l) => p(l, 8.2, ink)).join('') }));
      });

      // Ledger table header
      els.push(rect({ x: M + 4, y: 86, w: innerW - 4, h: 9, fill: ink }));
      els.push(txt({ x: M + 8, y: 88, w: innerW - 60, h: 6, html: p('CONCEPTO / DESCRIPCIÓN', 7.2, '#FFFFFF', 'font-weight:700;letter-spacing:0.06em;') }));
      els.push(txt({ x: W - M - 46, y: 88, w: 40, h: 6, html: p('IMPORTE', 7.2, '#FFFFFF', 'font-weight:700;text-align:right;letter-spacing:0.06em;') }));

      const rows = def.sections[2]?.body ?? [
        'Diseño de identidad y sistema editorial — $1,200.00',
        'Maquetación de entregables y exportación PDF — $640.00',
        'Revisión técnica y control de color — $280.00',
        'Soporte y entrega de archivos editables — $180.00',
      ];
      rows.slice(0, 6).forEach((row, i) => {
        const ry = 95 + i * 14;
        const parts = row.split('—');
        const desc = parts[0]?.trim() || row;
        const amt = parts[1]?.trim() || '$0.00';
        els.push(rect({ x: M + 4, y: ry, w: innerW - 4, h: 14, fill: i % 2 === 0 ? '#FFFFFF' : surface, stroke: '#E2E8F0', strokeW: 0.2 }));
        els.push(txt({ x: M + 8, y: ry + 3, w: innerW - 56, h: 8, valign: 'middle', html: p(desc, 8.6, ink) }));
        els.push(txt({ x: W - M - 46, y: ry + 3, w: 40, h: 8, valign: 'middle', html: p(amt, 8.6, ink, `font-family:${FONT_MONO};font-weight:700;text-align:right;`) }));
      });

      // Total highlight box
      const totalY = 186;
      els.push(rect({ x: W - M - 74, y: totalY, w: 74, h: 28, fill: accent, radius: 2 }));
      els.push(txt({ x: W - M - 68, y: totalY + 4, w: 62, h: 6, html: p('TOTAL ESTIMADO', 7, '#E0E7FF', 'font-weight:700;letter-spacing:0.08em;') }));
      els.push(txt({ x: W - M - 68, y: totalY + 12, w: 62, h: 12, html: p(def.stats?.[0]?.value ?? '$2,300.00', 17, '#FFFFFF', `font-family:${FONT_MONO};font-weight:800;`) }));

      // Terms
      els.push(txt({ x: M + 4, y: totalY + 2, w: innerW - 86, h: 24, html: bulletRows(def.sections[3]?.body ?? ['Validez de 15 días hábiles.', 'Pago 50% anticipo, 50% contra entrega.'], 7.6, muted, accent) }));
      els.push(rect({ x: M + 4, y: H - 24, w: 68, h: 0.4, fill: '#94A3B8' }));
      els.push(txt({ x: M + 4, y: H - 22, w: 68, h: 6, html: p('Firma autorizada', 7.2, muted) }));
      els.push(txt({ x: W - M - 68, y: H - 14, w: 68, h: 7, html: p(def.footerRight, 7.2, muted, 'text-align:right;') }));
      break;
    }

    // 8. Character Sheet — game/design sheet with portrait frame, stat bars, lore & palette swatches
    case 'character-sheet': {
      els.push(rect({ x: 0, y: 0, w: W, h: H, fill: '#F8FAFC' }));
      els.push(rect({ x: 0, y: 0, w: W, h: 28, fill: ink }));
      els.push(rect({ x: 0, y: 28, w: W, h: 2, fill: accent }));
      els.push(txt({ x: M, y: 6, w: innerW * 0.7, h: 7, html: hLabel(def.kicker, '#FBBF24', 7.4) }));
      els.push(txt({ x: M, y: 12, w: innerW * 0.75, h: 14, html: hTitle(def.title, '#FFFFFF', 16, FONT_SANS) }));
      els.push(txt({ x: W - M - 48, y: 10, w: 48, h: 10, valign: 'middle', html: p(def.badgeText ?? 'SHEET 01', 8, '#CBD5E1', `font-family:${FONT_MONO};font-weight:700;text-align:right;`) }));

      // Silhouette / Portrait frame
      const pW = 68;
      els.push(rect({ x: M, y: 38, w: pW, h: 92, fill: '#E2E8F0', stroke: ink, strokeW: 0.6, radius: 2 }));
      els.push(rect({ x: M + 18, y: 50, w: 32, h: 32, fill: '#94A3B8', shapeType: 'circle' }));
      els.push(rect({ x: M + 10, y: 86, w: 48, h: 36, fill: '#94A3B8', radius: 6 }));
      els.push(txt({ x: M + 4, y: 120, w: pW - 8, h: 7, html: p('Área para arte / retrato', 6.8, '#475569', 'text-align:center;font-weight:600;') }));

      // Attributes chart on right
      const rx = M + pW + 8;
      const rw = innerW - pW - 8;
      els.push(
        chartEl({
          x: rx,
          y: 38,
          w: rw,
          h: 92,
          chartKind: 'radar',
          title: 'Atributos / Métricas clave',
          labels: ['Fuerza', 'Agilidad', 'Carisma', 'Ingen.', 'Sigilo'],
          series: [{ id: 'at', name: 'Perfil', color: accent, values: [82, 91, 74, 88, 65] }],
          accentColor: accent,
          bg: '#FFFFFF',
        })
      );

      // Swatches strip
      const sws = def.swatches ?? [ink, accent, alt, '#F59E0B', '#CBD5E1'];
      els.push(rect({ x: M, y: 136, w: innerW, h: 16, fill: '#FFFFFF', stroke: '#E2E8F0', radius: 1.5 }));
      els.push(txt({ x: M + 4, y: 140, w: 40, h: 8, valign: 'middle', html: hLabel('Paleta', muted, 7) }));
      sws.forEach((hex, i) => {
        els.push(rect({ x: M + 46 + i * 26, y: 139, w: 22, h: 10, fill: hex, stroke: '#CBD5E1', strokeW: 0.2, radius: 1 }));
      });

      // 3 lower lore/ability cards
      const cw = (innerW - 8) / 3;
      def.sections.slice(0, 3).forEach((sec, i) => {
        const cx = M + i * (cw + 4);
        els.push(rect({ x: cx, y: 158, w: cw, h: H - 178, fill: '#FFFFFF', stroke: '#CBD5E1', radius: 2 }));
        els.push(rect({ x: cx, y: 158, w: cw, h: 8, fill: i === 0 ? accent : ink }));
        els.push(txt({ x: cx + 4, y: 159, w: cw - 8, h: 6, valign: 'middle', html: p(sec.heading.toUpperCase(), 6.8, '#FFFFFF', 'font-weight:700;letter-spacing:0.06em;') }));
        els.push(txt({ x: cx + 4, y: 170, w: cw - 8, h: H - 196, html: bulletRows(sec.body, 7.6, '#334155', accent) }));
      });
      els.push(txt({ x: M, y: H - 13, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 9. Wireframe UI — clean browser mockup frame + component specs
    case 'wireframe-ui': {
      els.push(txt({ x: M, y: 12, w: innerW, h: 6, html: hLabel(def.kicker, accent, 7.5) }));
      els.push(txt({ x: M, y: 19, w: innerW, h: 14, html: hTitle(def.title, ink, 17, FONT_SANS) }));

      // Mock browser viewport frame
      const bx = M;
      const by = 38;
      const bh = 96;
      els.push(rect({ x: bx, y: by, w: innerW, h: bh, fill: '#FFFFFF', stroke: '#94A3B8', strokeW: 0.45, radius: 2.5 }));
      els.push(rect({ x: bx, y: by, w: innerW, h: 9, fill: '#F1F5F9', stroke: '#CBD5E1', strokeW: 0.25 }));
      [0, 1, 2].forEach((d) => {
        els.push(rect({ x: bx + 5 + d * 4.5, y: by + 3.2, w: 2.6, h: 2.6, fill: d === 0 ? '#EF4444' : d === 1 ? '#F59E0B' : '#10B981', shapeType: 'circle' }));
      });
      // Wireframe hero + sidebar inside browser
      els.push(rect({ x: bx + 6, y: by + 14, w: innerW * 0.62, h: 36, fill: surface, stroke: '#CBD5E1', radius: 1.5 }));
      els.push(txt({ x: bx + 11, y: by + 24, w: innerW * 0.5, h: 14, html: p('HERO / VIEWPORT PRINCIPAL', 8.5, accent, 'font-weight:700;') }));
      els.push(rect({ x: bx + 6 + innerW * 0.65, y: by + 14, w: innerW * 0.35 - 12, h: 74, fill: '#F8FAFC', stroke: '#CBD5E1', radius: 1.5 }));
      els.push(txt({ x: bx + 10 + innerW * 0.65, y: by + 19, w: innerW * 0.25, h: 12, html: p('Panel lateral', 7.4, muted, 'font-weight:600;') }));
      [0, 1, 2].forEach((k) => {
        const kx = bx + 6 + k * ((innerW * 0.62 - 6) / 3 + 3);
        const kw = (innerW * 0.62 - 6) / 3;
        els.push(rect({ x: kx, y: by + 56, w: kw, h: 32, fill: '#F8FAFC', stroke: '#CBD5E1', radius: 1 }));
        els.push(rect({ x: kx + 4, y: by + 62, w: kw - 8, h: 3, fill: accent }));
        els.push(rect({ x: kx + 4, y: by + 69, w: kw - 12, h: 2, fill: '#CBD5E1' }));
        els.push(rect({ x: kx + 4, y: by + 74, w: kw - 16, h: 2, fill: '#CBD5E1' }));
      });

      // Lower spec cards
      const cw = (innerW - 6) / 2;
      def.sections.slice(0, 2).forEach((sec, i) => {
        const cx = M + i * (cw + 6);
        els.push(rect({ x: cx, y: 142, w: cw, h: H - 164, fill: '#FFFFFF', stroke: '#E2E8F0', radius: 2 }));
        els.push(txt({ x: cx + 6, y: 147, w: cw - 12, h: 7, html: hSec(sec.heading, accent, 9.2) }));
        els.push(txt({ x: cx + 6, y: 156, w: cw - 12, h: H - 184, html: bulletRows(sec.body, 8.2, '#334155', accent) }));
      });
      els.push(txt({ x: M, y: H - 13, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 10. Poster Bold — full-bleed color geometry & bold Swiss display headline
    case 'poster-bold': {
      els.push(rect({ x: 0, y: 0, w: W, h: H, fill: ink }));
      els.push(rect({ x: W * 0.56, y: -15, w: 120, h: 120, fill: accent, shapeType: 'circle', opacity: 0.92 }));
      els.push(rect({ x: M, y: 16, w: 28, h: 2.4, fill: accent }));
      els.push(txt({ x: M, y: 22, w: innerW, h: 8, html: hLabel(def.kicker, '#FBBF24', 8.5) }));
      els.push(txt({ x: M, y: 36, w: innerW * 0.92, h: 60, html: hTitle(def.title, '#FFFFFF', 34, FONT_SANS, 'line-height:0.98;') }));
      els.push(txt({ x: M, y: 100, w: innerW * 0.72, h: 18, html: p(def.subtitle, 11.5, '#E2E8F0', 'line-height:1.35;') }));

      // Bottom structured white info panel
      els.push(rect({ x: M, y: H - 72, w: innerW, h: 52, fill: '#FFFFFF', radius: 2.5 }));
      const cw = (innerW - 16) / 2;
      def.sections.slice(0, 2).forEach((sec, i) => {
        const cx = M + 6 + i * (cw + 4);
        els.push(txt({ x: cx, y: H - 66, w: cw, h: 7, html: hLabel(sec.heading, accent, 7.6) }));
        els.push(txt({ x: cx, y: H - 57, w: cw, h: 32, html: bulletRows(sec.body.slice(0, 3), 8.2, '#1E293B', accent) }));
      });
      els.push(txt({ x: M, y: H - 14, w: innerW, h: 7, html: p(`${def.footerLeft}  ·  ${def.footerRight}`, 7.5, '#94A3B8') }));
      break;
    }

    // 11. Certificate Classic — double ornamental frame, centered serif typography, seal
    case 'certificate-classic': {
      els.push(rect({ x: 8, y: 8, w: W - 16, h: H - 16, fill: '#FFFDF9', stroke: ink, strokeW: 1.1 }));
      els.push(rect({ x: 12, y: 12, w: W - 24, h: H - 24, fill: undefined, stroke: accent, strokeW: 0.45 }));
      els.push(txt({ x: M, y: 26, w: innerW, h: 8, html: hLabel(def.kicker, accent, 8.6) }));
      els.push(txt({ x: M, y: 36, w: innerW, h: 20, html: `<p style="margin:0;font-family:${FONT_SERIF};font-size:28pt;font-weight:700;color:${ink};text-align:center;">${def.title}</p>` }));
      els.push(rect({ x: W / 2 - 28, y: 59, w: 56, h: 0.8, fill: accent }));
      els.push(txt({ x: M + 18, y: 66, w: innerW - 36, h: 10, html: p(def.subtitle, 10, muted, 'text-align:center;font-style:italic;') }));
      els.push(txt({ x: M + 16, y: 80, w: innerW - 32, h: 18, html: `<p style="margin:0;font-family:${FONT_SERIF};font-size:22pt;font-weight:700;color:${ink};text-align:center;">Nombre del Destinatario</p>` }));
      els.push(rect({ x: W / 2 - 60, y: 100, w: 120, h: 0.35, fill: '#94A3B8' }));
      els.push(txt({ x: M + 24, y: 106, w: innerW - 48, h: 16, html: p(def.sections[0]?.body[0] ?? 'Por su sobresaliente participación y cumplimiento ejemplar del programa.', 9.5, '#334155', 'text-align:center;') }));

      // Gold/Accent Seal
      els.push(rect({ x: W / 2 - 12, y: H - 46, w: 24, h: 24, fill: accent, shapeType: 'circle' }));
      els.push(txt({ x: W / 2 - 12, y: H - 46, w: 24, h: 24, valign: 'middle', html: p('★', 13, '#FFFFFF', 'text-align:center;') }));
      // Signatures
      [M + 14, W - M - 66].forEach((sx, i) => {
        els.push(rect({ x: sx, y: H - 30, w: 52, h: 0.4, fill: ink }));
        els.push(txt({ x: sx, y: H - 27, w: 52, h: 10, html: p(i === 0 ? def.footerLeft : def.footerRight, 7.6, muted, 'text-align:center;') }));
      });
      break;
    }

    // 12. Planner Columns — weekly / structured grid columns
    case 'planner-columns': {
      els.push(rect({ x: 0, y: 0, w: W, h: 24, fill: surface }));
      els.push(rect({ x: 0, y: 24, w: W, h: 1.2, fill: accent }));
      els.push(txt({ x: M, y: 6, w: innerW * 0.72, h: 12, valign: 'middle', html: hTitle(def.title, ink, 16, FONT_SANS) }));
      els.push(txt({ x: W - M - 52, y: 6, w: 52, h: 12, valign: 'middle', html: p(def.badgeText ?? 'SEMANA 01', 8, accent, 'font-weight:700;text-align:right;') }));

      const cols = Math.min(3, Math.max(2, def.sections.length));
      const rows = Math.ceil(def.sections.length / cols);
      const cw = (innerW - (cols - 1) * 5) / cols;
      const ch = (H - 50 - (rows - 1) * 5) / rows;
      def.sections.slice(0, 6).forEach((sec, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const cx = M + c * (cw + 5);
        const cy = 32 + r * (ch + 5);
        els.push(rect({ x: cx, y: cy, w: cw, h: ch, fill: '#FFFFFF', stroke: '#CBD5E1', radius: 2 }));
        els.push(rect({ x: cx, y: cy, w: cw, h: 9, fill: i % 2 === 0 ? accent : ink }));
        els.push(txt({ x: cx + 4, y: cy + 1, w: cw - 8, h: 7, valign: 'middle', html: p(sec.heading.toUpperCase(), 7.4, '#FFFFFF', 'font-weight:700;letter-spacing:0.06em;') }));
        els.push(txt({ x: cx + 4, y: cy + 12, w: cw - 8, h: ch - 16, html: sec.body.map((b) => `<p style="margin:0 0 4px 0;font-size:8pt;color:#334155;border-bottom:1px dashed #E2E8F0;padding-bottom:3px;">☐ ${b}</p>`).join('') }));
      });
      els.push(txt({ x: M, y: H - 13, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 13. Formal Letter — classic letterhead, date line, body paragraphs, signature
    case 'letter-formal': {
      els.push(rect({ x: M, y: 14, w: innerW, h: 1.5, fill: ink }));
      els.push(txt({ x: M, y: 20, w: innerW * 0.65, h: 12, html: hTitle(def.title, ink, 16, FONT_SERIF) }));
      els.push(txt({ x: W - M - 58, y: 20, w: 58, h: 12, html: p(def.footerRight, 8, muted, 'text-align:right;') }));
      els.push(txt({ x: M, y: 31, w: innerW * 0.7, h: 7, html: p(def.kicker, 7.6, accent, 'font-weight:600;letter-spacing:0.06em;text-transform:uppercase;') }));
      els.push(rect({ x: M, y: 40, w: innerW, h: 0.35, fill: '#CBD5E1' }));

      els.push(txt({ x: M, y: 50, w: innerW, h: 16, html: p(`<b>A quien corresponda:</b><br/>${def.subtitle}`, 9.8, ink, 'line-height:1.5;') }));
      let cursor = 74;
      def.sections.slice(0, 3).forEach((sec) => {
        els.push(txt({ x: M, y: cursor, w: innerW, h: 7, html: hSec(sec.heading, accent, 9.5) }));
        els.push(txt({ x: M, y: cursor + 8, w: innerW, h: 36, html: sec.body.map((b) => p(b, 9.4, '#1E293B', 'margin-bottom:4px;line-height:1.55;')).join('') }));
        cursor += 46;
      });
      els.push(rect({ x: M, y: H - 44, w: 62, h: 0.45, fill: ink }));
      els.push(txt({ x: M, y: H - 41, w: 90, h: 14, html: p(`<b>${def.footerLeft}</b><br/>Firma y sello oficial`, 8.2, '#475569') }));
      break;
    }

    // 14. Checklist Cards — crisp visual cards with check badges
    case 'checklist-cards': {
      els.push(rect({ x: 0, y: 0, w: W, h: 30, fill: accent }));
      els.push(txt({ x: M, y: 7, w: innerW, h: 6, html: hLabel(def.kicker, '#DBEAFE', 7.4) }));
      els.push(txt({ x: M, y: 13, w: innerW, h: 13, html: hTitle(def.title, '#FFFFFF', 16.5, FONT_SANS) }));

      let cy = 40;
      def.sections.slice(0, 4).forEach((sec, i) => {
        const ch = Math.min(46, (H - 58) / Math.min(4, def.sections.length) - 4);
        els.push(rect({ x: M, y: cy, w: innerW, h: ch, fill: i % 2 === 0 ? '#FFFFFF' : surface, stroke: '#CBD5E1', radius: 2 }));
        els.push(rect({ x: M + 5, y: cy + 5, w: 9, h: 9, fill: accent, radius: 1.5 }));
        els.push(txt({ x: M + 5, y: cy + 5, w: 9, h: 9, valign: 'middle', html: p(`${i + 1}`, 7.5, '#FFFFFF', 'font-weight:800;text-align:center;') }));
        els.push(txt({ x: M + 18, y: cy + 6, w: innerW - 24, h: 7, html: hSec(sec.heading, ink, 9.5) }));
        els.push(txt({ x: M + 18, y: cy + 14, w: innerW - 24, h: ch - 18, html: sec.body.map((b) => p(`☐  ${b}`, 8.2, '#334155', 'margin-bottom:2.5px;')).join('') }));
        cy += ch + 4;
      });
      els.push(txt({ x: M, y: H - 13, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 15. Timeline Roadmap — real Infographic Timeline + milestone details
    case 'timeline-roadmap': {
      els.push(rect({ x: 0, y: 0, w: W, h: 38, fill: ink }));
      els.push(txt({ x: M, y: 10, w: innerW, h: 6, html: hLabel(def.kicker, '#93C5FD', 7.4) }));
      els.push(txt({ x: M, y: 17, w: innerW, h: 15, html: hTitle(def.title, '#FFFFFF', 18, FONT_SANS) }));

      const items = def.timelineItems ?? [
        { title: 'Fase 1', subtitle: 'Descubrimiento', value: 'S1–S2' },
        { title: 'Fase 2', subtitle: 'Arquitectura', value: 'S3–S5' },
        { title: 'Fase 3', subtitle: 'Construcción', value: 'S6–S10' },
        { title: 'Fase 4', subtitle: 'Lanzamiento', value: 'S11–S12' },
      ];
      els.push(
        infoEl({
          x: M,
          y: 48,
          w: innerW,
          h: 64,
          infographicKind: 'timeline',
          title: 'Cronograma de ejecución',
          items: items.map((it, idx) => ({ id: `tm-${idx}`, ...it, color: idx % 2 === 0 ? accent : alt })),
          accentColor: accent,
          bg: surface,
        })
      );
      const cw = (innerW - 6) / 2;
      def.sections.slice(0, 4).forEach((sec, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = M + col * (cw + 6);
        const cy = 122 + row * 60;
        els.push(rect({ x: cx, y: cy, w: cw, h: 54, fill: '#FFFFFF', stroke: '#E2E8F0', radius: 2 }));
        els.push(txt({ x: cx + 5, y: cy + 5, w: cw - 10, h: 7, html: hSec(sec.heading, accent, 9.2) }));
        els.push(txt({ x: cx + 5, y: cy + 14, w: cw - 10, h: 36, html: bulletRows(sec.body, 8, '#334155', accent) }));
      });
      els.push(txt({ x: M, y: H - 13, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }

    // 16. Comparison Split — two contrasting option cards side-by-side + verdict bar
    case 'comparison-split': {
      els.push(rect({ x: 0, y: 0, w: W, h: 34, fill: surface }));
      els.push(rect({ x: 0, y: 34, w: W, h: 1.2, fill: accent }));
      els.push(txt({ x: M, y: 8, w: innerW, h: 6, html: hLabel(def.kicker, accent, 7.6) }));
      els.push(txt({ x: M, y: 15, w: innerW, h: 14, html: hTitle(def.title, ink, 17, FONT_SANS) }));

      const cw = (innerW - 8) / 2;
      [0, 1].forEach((col) => {
        const cx = M + col * (cw + 8);
        const sec = def.sections[col] ?? { heading: `Opción ${col + 1}`, body: ['Detalle 1', 'Detalle 2'] };
        els.push(rect({ x: cx, y: 44, w: cw, h: 112, fill: '#FFFFFF', stroke: col === 1 ? accent : '#CBD5E1', strokeW: col === 1 ? 0.8 : 0.35, radius: 2.5 }));
        els.push(rect({ x: cx, y: 44, w: cw, h: 14, fill: col === 1 ? accent : ink }));
        els.push(txt({ x: cx + 6, y: 47, w: cw - 12, h: 8, valign: 'middle', html: p(sec.heading, 9.6, '#FFFFFF', 'font-weight:700;') }));
        els.push(txt({ x: cx + 6, y: 63, w: cw - 12, h: 88, html: bulletRows(sec.body, 8.6, '#1E293B', col === 1 ? accent : '#475569') }));
      });

      // Verdict / Recommendation band
      const vSec = def.sections[2] ?? { heading: 'Recomendación final', body: ['Integrar la opción que maximiza claridad, mantenimiento y retorno.'] };
      els.push(rect({ x: M, y: 164, w: innerW, h: 48, fill: surface, stroke: '#CBD5E1', radius: 2 }));
      els.push(txt({ x: M + 6, y: 169, w: innerW - 12, h: 7, html: hSec(vSec.heading, accent, 9.6) }));
      els.push(txt({ x: M + 6, y: 178, w: innerW - 12, h: 28, html: bulletRows(vSec.body, 8.4, '#334155', accent) }));
      els.push(txt({ x: M, y: H - 13, w: innerW, h: 7, html: p(`${def.footerLeft} · ${def.footerRight}`, 7.2, muted) }));
      break;
    }
  }

  return els;
}

// ── Curated Multi-Element Document Templates Catalog (24 signature layouts) ──

const PACK_85_DEFS: Pack85Def[] = [
  // BÁSICAS
  {
    meta: { id: 'p85-editorial-article', name: 'Artículo Editorial Serif', category: 'basicas', description: 'Titular serif, cita destacada, columnas equilibradas y pie profesional.', paperPreset: 'A4', orientation: 'vertical', badge: 'Editorial' },
    archetype: 'editorial-magazine', accent: '#1E3A8A', accentAlt: '#0F766E', ink: '#0F172A', surface: '#F1F5F9',
    kicker: 'Publicación Editorial', title: 'La claridad como ventaja competitiva', subtitle: 'Ensayo estructurado sobre tipografía, jerarquía visual y comunicación precisa.',
    sections: [
      { heading: 'Premisa central', body: ['Un documento bien diseñado reduce el esfuerzo cognitivo desde el primer segundo.', 'La estructura guía la lectura antes de leer una sola línea.'] },
      { heading: 'Jerarquía', body: ['Titular display con contraste real.', 'Subtítulos y listas cortas.', 'Márgenes amplios para respirar.'] },
      { heading: 'Ritmo visual', body: ['Alternar texto con bloques de cita.', 'Mantener máximo 2 familias tipográficas.'] },
      { heading: 'Cierre', body: ['Concluir con una acción clara.', 'Referenciar fuente y fecha.'] },
    ],
    footerLeft: 'Print App Editorial', footerRight: '2026',
  },
  {
    meta: { id: 'p85-meeting-minutes', name: 'Acta Ejecutiva de Reunión', category: 'basicas', description: 'Cabecera oscura, métricas de sesión y tarjetas de acuerdos.', paperPreset: 'Carta', orientation: 'vertical', badge: 'Reunión' },
    archetype: 'executive-band', accent: '#047857', accentAlt: '#0F172A', ink: '#0F172A', surface: '#F0FDF4',
    kicker: 'Acta Oficial', title: 'Revisión Trimestral de Producto', subtitle: 'Acuerdos, responsables y próximos pasos confirmados por el equipo.',
    stats: [{ value: '6', label: 'Asistentes' }, { value: '50 min', label: 'Duración' }, { value: '4', label: 'Acuerdos' }],
    sections: [
      { heading: 'Decisiones aprobadas', body: ['Publicar versión 9.0.0 con estudio de presentaciones.', 'Validar exportación PPTX y Beamer antes del cierre.'] },
      { heading: 'Bloqueos detectados', body: ['Ajustar márgenes en plantillas horizontales.', 'Simplificar vista previa móvil.'] },
      { heading: 'Próximos compromisos', body: ['Diseño: entregar guía visual (Viernes).', 'Ingeniería: cerrar suite de pruebas (Lunes).'] },
    ],
    footerLeft: 'Acta Interna', footerRight: 'Confidencial',
  },
  {
    meta: { id: 'p85-weekly-planner', name: 'Planner Semanal por Bloques', category: 'basicas', description: 'Retícula limpia en 6 bloques con casillas de seguimiento.', paperPreset: 'A4', orientation: 'horizontal', badge: 'Planner' },
    archetype: 'planner-columns', accent: '#1D4ED8', accentAlt: '#0F172A', ink: '#0F172A', surface: '#EFF6FF',
    kicker: 'Organización', title: 'Planner Semanal', subtitle: 'Prioridades clave por día.', badgeText: 'SEMANA 14',
    sections: [
      { heading: 'Lunes', body: ['Planificar sprint', 'Revisión de correo', 'Avance proyecto A'] },
      { heading: 'Martes', body: ['Sesión con cliente', 'Entrega de borrador', 'Notas de seguimiento'] },
      { heading: 'Miércoles', body: ['Prototipo visual', 'Revisión de calidad', 'Documentación'] },
      { heading: 'Jueves', body: ['Pruebas internas', 'Ajustes finales', 'Preparar demo'] },
      { heading: 'Viernes', body: ['Presentación final', 'Cierre de pendientes', 'Retrospectiva'] },
      { heading: 'Prioridades', body: ['Objetivo #1', 'Objetivo #2', 'Objetivo #3'] },
    ],
    footerLeft: 'Planner Productividad', footerRight: 'Imprimible',
  },
  {
    meta: { id: 'p85-checklist-pro', name: 'Checklist de Control Operativo', category: 'basicas', description: 'Pasos numerados en tarjetas limpias listos para verificar.', paperPreset: 'A4', orientation: 'vertical', badge: 'Checklist' },
    archetype: 'checklist-cards', accent: '#0F766E', accentAlt: '#0F172A', ink: '#0F172A', surface: '#F0FDFA',
    kicker: 'Verificación', title: 'Lista de Control Pre-Entrega', subtitle: 'Validación técnica y visual antes de publicar.',
    sections: [
      { heading: 'Estructura y contenido', body: ['Ortografía y fechas verificadas', 'Títulos con jerarquía consistente', 'Sin páginas en blanco accidentales'] },
      { heading: 'Impresión y color', body: ['Márgenes de seguridad respetados', 'Resolución de imágenes óptima', 'Vista previa en escala real revisada'] },
      { heading: 'Distribución', body: ['Exportación PDF final comprobada', 'Respaldo local guardado', 'Confirmación del cliente registrada'] },
    ],
    footerLeft: 'Control de Calidad', footerRight: 'v9.0',
  },
  // PROFESIONALES
  {
    meta: { id: 'p85-executive-report', name: 'Informe Ejecutivo con Gráfico', category: 'documentos', description: 'Cabecera corporativa, 4 KPIs y gráfico vectorial editable.', paperPreset: 'A4', orientation: 'vertical', badge: 'KPI + Gráfico' },
    archetype: 'kpi-report', accent: '#1D4ED8', accentAlt: '#0F766E', ink: '#0F172A', surface: '#F8FAFC',
    kicker: 'Reporte de Resultados', title: 'Desempeño Anual 2026', subtitle: 'Indicadores clave, crecimiento y análisis comparativo.', badgeText: 'Q4 · 2026',
    stats: [{ value: '+34%', label: 'Ingresos' }, { value: '2,840', label: 'Clientes' }, { value: '99.4%', label: 'SLA' }, { value: '4.8', label: 'NPS Score' }],
    chartData: { kind: 'column', label: 'Evolución trimestral (índice base 100)', labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: [62, 78, 94, 118] },
    sections: [
      { heading: 'Hallazgos clave', body: ['Adopción acelerada en segmento PYME.', 'Reducción del 21% en tiempo de cierre.'] },
      { heading: 'Recomendaciones', body: ['Escalar automatización comercial.', 'Priorizar retención de cuentas anuales.'] },
    ],
    footerLeft: 'Dirección General', footerRight: 'Uso interno',
  },
  {
    meta: { id: 'p85-commercial-invoice', name: 'Factura / Cotización Pro', category: 'documentos', description: 'Diseño financiero limpio con tabla de conceptos, folio y total.', paperPreset: 'Carta', orientation: 'vertical', badge: 'Finanzas' },
    archetype: 'invoice-ledger', accent: '#1E40AF', accentAlt: '#0F172A', ink: '#0F172A', surface: '#F8FAFC',
    kicker: 'Documento Comercial', title: 'COTIZACIÓN', subtitle: 'Servicios profesionales de diseño e implementación', badgeText: '#COT-2026-18',
    stats: [{ value: '$3,450.00', label: 'Total' }],
    sections: [
      { heading: 'Emisor', body: ['Estudio Creativo Norte S.A.', 'hola@estudionorte.com'] },
      { heading: 'Cliente', body: ['Grupo Industrial del Centro', 'compras@grupoindustrial.com'] },
      { heading: 'Partidas', body: ['Arquitectura y diseño de identidad — $1,400.00', 'Maquetación de presentación ejecutiva — $950.00', 'Sistema de plantillas editables — $750.00', 'Revisión y entrega de archivos fuente — $350.00'] },
      { heading: 'Condiciones', body: ['Vigencia: 15 días naturales.', 'Forma de pago: 50% anticipo / 50% entrega.'] },
    ],
    footerLeft: 'Cotización Comercial', footerRight: 'Página 1',
  },
  {
    meta: { id: 'p85-formal-letter', name: 'Carta Formal Ejecutiva', category: 'documentos', description: 'Membrete tipográfico serif sobrio con línea de firma.', paperPreset: 'Carta', orientation: 'vertical', badge: 'Carta' },
    archetype: 'letter-formal', accent: '#0F766E', accentAlt: '#0F172A', ink: '#0F172A', surface: '#F8FAFC',
    kicker: 'Correspondencia Oficial', title: 'Estudio & Consultoría', subtitle: 'Por medio de la presente me dirijo a usted con el propósito de formalizar la propuesta acordada.',
    sections: [
      { heading: 'Contexto', body: ['Agradecemos la reunión sostenida el pasado martes y el interés mostrado por nuestro equipo técnico.'] },
      { heading: 'Alcance propuesto', body: ['Presentamos un plan escalonado en tres entregas con seguimiento semanal y criterios medibles de éxito.'] },
      { heading: 'Cierre', body: ['Quedamos atentos a sus comentarios para coordinar el inicio del proyecto. Reciba un cordial saludo.'] },
    ],
    footerLeft: 'Dirección Ejecutiva', footerRight: '26 Dic 2026',
  },
  {
    meta: { id: 'p85-dossier-sidebar', name: 'Dossier Ejecutivo con Barra', category: 'documentos', description: 'Arquitectura tipo CV con columna lateral oscura y tarjetas.', paperPreset: 'A4', orientation: 'vertical', badge: 'Dossier' },
    archetype: 'sidebar-dossier', accent: '#1D4ED8', accentAlt: '#0F172A', ink: '#0F172A', surface: '#F8FAFC',
    kicker: 'Dossier Corporativo', title: 'Propuesta Estratégica 2026', subtitle: 'Resumen de capacidades, metodología y entregas clave.', badgeText: 'PROPUESTA',
    stats: [{ value: '12 sem', label: 'Plazo' }, { value: '3 fases', label: 'Estructura' }, { value: '24/7', label: 'Soporte' }],
    sections: [
      { heading: 'Objetivo del proyecto', body: ['Modernizar la identidad documental y de presentaciones.', 'Estandarizar plantillas listas para impresión y pantalla.'] },
      { heading: 'Metodología de trabajo', body: ['Diagnóstico visual en la primera semana.', 'Iteraciones quincenales con entregables editables.'] },
      { heading: 'Entregables finales', body: ['Sistema de plantillas maestras.', 'Guía de estilo y capacitación al equipo.'] },
      { heading: 'Contacto', body: ['equipo@printapp.studio', 'Ciudad de México', 'Madrid · Remoto'] },
    ],
    footerLeft: 'Dossier Ejecutivo', footerRight: '2026',
  },
  {
    meta: { id: 'p85-comparison-proposal', name: 'Comparativa de Propuestas', category: 'documentos', description: 'Dos columnas contrastadas lado a lado con recomendación.', paperPreset: 'A4', orientation: 'horizontal', badge: 'Comparativa' },
    archetype: 'comparison-split', accent: '#1D4ED8', accentAlt: '#047857', ink: '#0F172A', surface: '#F1F5F9',
    kicker: 'Análisis de Opciones', title: 'Comparativa: Plan Estándar vs. Plan Studio', subtitle: 'Evaluación clara de alcance, costos y tiempo de implementación.',
    sections: [
      { heading: 'Plan Estándar · $1,800', body: ['Hasta 6 plantillas personalizadas', 'Exportación PDF de alta calidad', '1 ronda de revisiones', 'Entrega en 10 días hábiles'] },
      { heading: 'Plan Studio (Recomendado) · $3,200', body: ['15 plantillas + diapositivas animadas', 'Exportación PDF, PPTX y Beamer', '3 rondas de revisiones', 'Soporte y ajustes durante 30 días'] },
      { heading: 'Recomendación', body: ['El Plan Studio ofrece un retorno 2.3x superior al cubrir tanto documentos impresos como presentaciones ejecutivas con transiciones.'] },
    ],
    footerLeft: 'Comparativa Comercial', footerRight: 'Válido 15 días',
  },
  {
    meta: { id: 'p85-roadmap-sheet', name: 'Hoja de Ruta / Timeline', category: 'documentos', description: 'Línea de tiempo vectorial editable con fases y entregables.', paperPreset: 'A4', orientation: 'vertical', badge: 'Roadmap' },
    archetype: 'timeline-roadmap', accent: '#047857', accentAlt: '#1D4ED8', ink: '#0F172A', surface: '#F8FAFC',
    kicker: 'Planificación Estratégica', title: 'Roadmap de Producto Q1–Q4', subtitle: 'Hitos principales y entregas por fase.',
    timelineItems: [
      { title: 'Fase 1', subtitle: 'Investigación', value: 'Q1' },
      { title: 'Fase 2', subtitle: 'Diseño UX', value: 'Q2' },
      { title: 'Fase 3', subtitle: 'Desarrollo', value: 'Q3' },
      { title: 'Fase 4', subtitle: 'Lanzamiento', value: 'Q4' },
    ],
    sections: [
      { heading: 'Q1 · Descubrimiento', body: ['Entrevistas con usuarios', 'Definición de métricas'] },
      { heading: 'Q2 · Prototipado', body: ['Sistema visual y plantillas', 'Pruebas de usabilidad'] },
      { heading: 'Q3 · Implementación', body: ['Motor de animaciones', 'Exportadores nativos'] },
      { heading: 'Q4 · Despliegue', body: ['Beta controlada', 'Lanzamiento oficial'] },
    ],
    footerLeft: 'Roadmap 2026', footerRight: 'Actualizado',
  },
  // DESARROLLO Y JUEGOS
  {
    meta: { id: 'p85-game-char-sheet', name: 'Ficha de Personaje (RPG / Juego)', category: 'desarrollo', description: 'Retrato, radar de atributos, paleta y tarjetas de lore.', paperPreset: 'A4', orientation: 'vertical', badge: 'Character Sheet' },
    archetype: 'character-sheet', accent: '#C2410C', accentAlt: '#1D4ED8', ink: '#0F172A', surface: '#F8FAFC',
    kicker: 'Diseño de Personaje', title: 'Kaelen · Vanguardia Solar', subtitle: 'Perfil completo para producción artística y narrativa.', badgeText: 'CHAR #04',
    swatches: ['#0F172A', '#C2410C', '#F59E0B', '#1D4ED8', '#E2E8F0'],
    sections: [
      { heading: 'Biografía', body: ['Guardiana del observatorio antiguo.', 'Combina táctica y precisión.', 'Busca restaurar el archivo perdido.'] },
      { heading: 'Habilidades', body: ['Pulso de luz (Área)', 'Salto cinético (Movilidad)', 'Escudo de eco (Defensa)'] },
      { heading: 'Notas de arte', body: ['Silueta angular de capa corta.', 'Detalles metálicos en bronce cálido.', 'Expresión serena y decidida.'] },
    ],
    footerLeft: 'Game Design Bible', footerRight: 'Confidencial',
  },
  {
    meta: { id: 'p85-gdd-overview', name: 'GDD · Resumen de Juego', category: 'desarrollo', description: 'Dossier con barra lateral de métricas, pilares y bucle central.', paperPreset: 'A4', orientation: 'vertical', badge: 'GDD' },
    archetype: 'sidebar-dossier', accent: '#7C3AED', accentAlt: '#0F172A', ink: '#0F172A', surface: '#F5F3FF',
    kicker: 'Game Design Document', title: 'Proyecto: Horizonte Cero', subtitle: 'Aventura táctica de exploración y construcción.', badgeText: 'ALPHA v0.8',
    stats: [{ value: 'PC / Consola', label: 'Plataforma' }, { value: '1–4', label: 'Jugadores' }, { value: 'T1 2027', label: 'Beta' }],
    sections: [
      { heading: 'Bucle central (Core Loop)', body: ['Explorar biomas -> Recolectar artefactos -> Mejorar base.', 'Cada expedición modifica las condiciones del mapa.'] },
      { heading: 'Pilares de diseño', body: ['Claridad visual inmediata en combate.', 'Decisiones con consecuencias persistentes.'] },
      { heading: 'Progresión', body: ['3 árboles de habilidades modulares.', 'Desafíos semanales cooperativos.'] },
      { heading: 'Equipo', body: ['Dirección: Alex R.', 'Arte: Sofía M.', 'Código: Diego L.'] },
    ],
    footerLeft: 'GDD Oficial', footerRight: '2026',
  },
  {
    meta: { id: 'p85-ui-wireframe-spec', name: 'Especificación de Interfaz (UI)', category: 'desarrollo', description: 'Mockup de navegador vectorial con zonas de layout y reglas.', paperPreset: 'A4', orientation: 'vertical', badge: 'Wireframe' },
    archetype: 'wireframe-ui', accent: '#1D4ED8', accentAlt: '#0F766E', ink: '#0F172A', surface: '#EFF6FF',
    kicker: 'Diseño de Producto', title: 'Wireframe: Panel Principal', subtitle: 'Arquitectura de bloques y comportamiento responsivo.',
    sections: [
      { heading: 'Estructura de rejilla', body: ['Desktop 1440px: rejilla de 12 columnas.', 'Panel lateral fijo de 260px.', 'Separación mínima de 16px.'] },
      { heading: 'Interacciones clave', body: ['Estados hover y focus visibles.', 'Atajos de teclado para acciones frecuentes.', 'Guardado automático sin bloqueo.'] },
    ],
    footerLeft: 'UI Architecture Spec', footerRight: 'v2.1',
  },
  {
    meta: { id: 'p85-storyboard-6', name: 'Storyboard Cinematográfico', category: 'desarrollo', description: '6 cuadros de escena en formato horizontal con notas de plano.', paperPreset: 'A4', orientation: 'horizontal', badge: 'Storyboard' },
    archetype: 'storyboard-grid', accent: '#B45309', accentAlt: '#0F766E', ink: '#0F172A', surface: '#F1F5F9',
    kicker: 'Secuencia A', title: 'Storyboard · Escena de Apertura', subtitle: 'Guía visual de encuadre y cámara.',
    sections: [
      { heading: 'Plano general', body: ['Vista aérea lenta al amanecer.'] },
      { heading: 'Travelling frontal', body: ['Acercamiento al personaje principal.'] },
      { heading: 'Plano detalle', body: ['Enciende el terminal y aparece el mapa.'] },
      { heading: 'Contraplano', body: ['Reacción silenciosa ante la alerta.'] },
      { heading: 'Acción rápida', body: ['Corte rítmico hacia el corredor central.'] },
      { heading: 'Cierre de título', body: ['Fundido suave y entrada de logotipo.'] },
    ],
    footerLeft: 'Producción Audiovisual', footerRight: '16:9',
  },
  // DISEÑO Y MARKETING
  {
    meta: { id: 'p85-brand-kit', name: 'Manual de Marca (Brand Sheet)', category: 'diseno', description: 'Muestra tipográfica gigante Aa, paleta oficial con HEX y reglas.', paperPreset: 'A4', orientation: 'vertical', badge: 'Branding' },
    archetype: 'brand-specimen', accent: '#C2410C', accentAlt: '#1E40AF', ink: '#0F172A', surface: '#FFFFFF', paperBg: '#F8FAFC',
    kicker: 'Identidad Visual', title: 'Sistema de Marca · Norte', subtitle: 'Tipografía, color y proporciones oficiales.',
    swatches: ['#0F172A', '#C2410C', '#1E40AF', '#64748B', '#F1F5F9'],
    sections: [
      { heading: 'Uso del logotipo', body: ['Respetar área de seguridad de 1×.', 'Preferir versión monocroma sobre foto.', 'No deformar ni añadir sombras.'] },
      { heading: 'Tono visual', body: ['Composición limpia y aireada.', 'Contraste editorial alto.', 'Imágenes naturales sin filtros excesivos.'] },
    ],
    footerLeft: 'Brand Guidelines', footerRight: '2026',
  },
  {
    meta: { id: 'p85-poster-swiss', name: 'Póster Suizo de Alto Impacto', category: 'marketing', description: 'Fondo oscuro, geometría limpia, titular gigante y datos claros.', paperPreset: 'A4', orientation: 'vertical', badge: 'Póster' },
    archetype: 'poster-bold', accent: '#E11D48', accentAlt: '#F59E0B', ink: '#0B0F17', surface: '#FFFFFF',
    kicker: 'Evento Anual · 2026', title: 'Foro de Diseño y Motion', subtitle: 'Tres días de charlas, talleres en vivo y demostraciones de diseño editorial.',
    sections: [
      { heading: 'Cuándo y dónde', body: ['14 al 16 de Noviembre, 2026', 'Auditorio Central · Sala A', 'Acceso presencial y transmisión'] },
      { heading: 'Programa destacado', body: ['Tipografía en movimiento', 'Presentaciones de alto impacto', 'Sistemas gráficos modulares'] },
    ],
    footerLeft: 'registro@forodiseno.org', footerRight: 'Entrada limitada',
  },
  {
    meta: { id: 'p85-marketing-brief', name: 'Brief de Campaña y Métricas', category: 'marketing', description: 'KPIs de campaña y gráfico de rendimiento por canal.', paperPreset: 'A4', orientation: 'vertical', badge: 'Marketing' },
    archetype: 'kpi-report', accent: '#BE123C', accentAlt: '#0F172A', ink: '#0F172A', surface: '#FFF1F2',
    kicker: 'Campaña Digital', title: 'Lanzamiento Temporada Q4', subtitle: 'Objetivos, canales prioritarios y proyección de conversión.', badgeText: 'CAMPAÑA',
    stats: [{ value: '48K', label: 'Alcance' }, { value: '4.2%', label: 'CTR Meta' }, { value: '1,150', label: 'Leads' }, { value: '3.8x', label: 'ROAS' }],
    chartData: { kind: 'bar', label: 'Distribución de inversión por canal (%)', labels: ['Social', 'Search', 'Email', 'Video'], values: [40, 28, 17, 15] },
    sections: [
      { heading: 'Audiencia objetivo', body: ['Profesionales creativos y agencias.', 'Directores de producto y marketing.'] },
      { heading: 'Entregables creativos', body: ['Serie de 6 anuncios verticales.', 'Landing de campaña y deck comercial.'] },
    ],
    footerLeft: 'Marketing Studio', footerRight: 'Q4 2026',
  },
  // EDUCATIVO
  {
    meta: { id: 'p85-certificate-gold', name: 'Diploma / Certificado Clásico', category: 'educativo', description: 'Doble marco elegante, tipografía serif, sello circular y firmas.', paperPreset: 'A4', orientation: 'horizontal', badge: 'Diploma' },
    archetype: 'certificate-classic', accent: '#B45309', accentAlt: '#0F172A', ink: '#0F172A', surface: '#FFFDF9',
    kicker: 'Reconocimiento Oficial', title: 'Certificado de Excelencia', subtitle: 'Se otorga el presente reconocimiento a',
    sections: [
      { heading: 'Motivo', body: ['Por completar satisfactoriamente el programa intensivo de Diseño Editorial, Presentaciones y Motion Graphics con mención destacada.'] },
    ],
    footerLeft: 'Dirección Académica', footerRight: 'Coordinación General',
  },
  {
    meta: { id: 'p85-study-guide', name: 'Guía de Estudio Académica', category: 'educativo', description: 'Diseño editorial con citas, secciones numeradas y resumen.', paperPreset: 'A4', orientation: 'vertical', badge: 'Académico' },
    archetype: 'editorial-magazine', accent: '#0F766E', accentAlt: '#1D4ED8', ink: '#0F172A', surface: '#F0FDFA',
    kicker: 'Material Didáctico · Unidad 3', title: 'Fundamentos de Composición Visual', subtitle: 'Resumen teórico, conceptos clave y ejercicios prácticos para clase.',
    sections: [
      { heading: 'Principio clave', body: ['El espacio en blanco es un elemento activo que ordena la información.', 'La repetición construye cohesión entre páginas.'] },
      { heading: 'Contraste', body: ['Diferenciar peso y escala tipográfica.', 'Usar un único acento cromático fuerte.'] },
      { heading: 'Alineación', body: ['Alinear cada elemento a un eje común.', 'Evitar posiciones arbitrarias.'] },
      { heading: 'Práctica sugerida', body: ['Diseñar una portada con 3 elementos.', 'Evaluar legibilidad al 25% de escala.'] },
    ],
    footerLeft: 'Guía de Estudio', footerRight: 'Semestre 2026',
  },
  {
    meta: { id: 'p85-research-roadmap', name: 'Plan de Tesis / Proyecto', category: 'educativo', description: 'Cronograma visual por etapas y bloques de entregables.', paperPreset: 'A4', orientation: 'vertical', badge: 'Tesis' },
    archetype: 'timeline-roadmap', accent: '#1D4ED8', accentAlt: '#B45309', ink: '#0F172A', surface: '#F8FAFC',
    kicker: 'Proyecto de Investigación', title: 'Cronograma de Trabajo de Grado', subtitle: 'Fases de investigación, redacción y defensa.',
    timelineItems: [
      { title: 'Cap. 1', subtitle: 'Marco teórico', value: 'Mes 1' },
      { title: 'Cap. 2', subtitle: 'Metodología', value: 'Mes 2' },
      { title: 'Cap. 3', subtitle: 'Resultados', value: 'Mes 3' },
      { title: 'Defensa', subtitle: 'Presentación', value: 'Mes 4' },
    ],
    sections: [
      { heading: 'Objetivos específicos', body: ['Revisar literatura actualizada.', 'Validar hipótesis con muestra real.'] },
      { heading: 'Fuentes principales', body: ['Artículos indexados 2022–2026.', 'Documentación técnica oficial.'] },
      { heading: 'Entregables', body: ['Borrador completo anotado.', 'Presentación Beamer / PPTX de defensa.'] },
      { heading: 'Tutoría', body: ['Revisión quincenal con asesor.', 'Control de citas APA 7ª ed.'] },
    ],
    footerLeft: 'Facultad de Diseño', footerRight: '2026',
  },
];

export const TEMPLATES_PACK_85_META: StarterProjectTemplate[] = PACK_85_DEFS.map((d) => d.meta);

export function buildPack85TemplatePage(
  templateId: string,
  options: {
    preset: PaperPresetId;
    orientation: PaperOrientation;
    marginMm: number;
    spacingMm: number;
  },
  custom?: TemplateCustomizationOptions
): PageDocument | null {
  const def = PACK_85_DEFS.find((d) => d.meta.id === templateId);
  if (!def) return null;

  const page = createDefaultPage(1, {
    preset: options.preset,
    orientation: options.orientation,
    marginMm: options.marginMm,
    spacingMm: options.spacingMm,
    enableDocumentWriting: false,
  });

  const accent = custom?.accentColor || def.accent;
  const surface = custom?.secondaryColor || def.surface;
  const patchedDef: Pack85Def = {
    ...def,
    title: custom?.primaryTitle?.trim() || def.title,
    subtitle: custom?.subtitleRole?.trim() || def.subtitle,
    footerRight: custom?.contactLine?.trim() || def.footerRight,
  };

  if (patchedDef.paperBg) {
    page.backgroundFill = { type: 'solid', color: patchedDef.paperBg };
  }

  page.elements = buildElementsForDef(patchedDef, page.widthMm, page.heightMm, accent, surface);
  return page;
}
