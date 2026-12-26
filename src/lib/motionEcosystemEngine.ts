import type {
  DataFlowDataset,
  DataMotionBinding,
  GhostFrameConfig,
  LayerSyncGroup,
  LayerSyncProperty,
  MorphDataMode,
  PageChartElement,
  PageDocument,
  PageElement,
  PrintProject,
  SnapMotionPreset,
  WarpPoint,
  WarpStudioConfig,
} from '../types/print';
import { evaluateElementAtTime, evaluateEasing } from './motionEngine';
import type { DataFlowEvaluationResult } from './dataFlowEngine';

// ── 1. GhostFrame (Onion Skin) ──────────────────────────────────────────────

export const DEFAULT_GHOST_FRAME_CONFIG: GhostFrameConfig = {
  enabled: false,
  shortcut: 'Shift+O',
  prevCount: 2,
  nextCount: 2,
  opacity: 0.34,
  prevColor: '#3B82F6',
  nextColor: '#F97316',
  distanceScale: 1,
  selectedOnly: true,
  showAllAnimated: false,
  showPrev: true,
  showNext: true,
  progressiveFalloff: true,
};

export interface GhostSnapshot {
  id: string;
  element: PageElement;
  direction: 'prev' | 'next';
  step: number;
  timeMs: number;
  color: string;
  opacity: number;
  txMm: number;
  tyMm: number;
  rotationDeg: number;
  scaleX: number;
  scaleY: number;
}

export function evaluateGhostFrames(
  slide: PageDocument,
  selectedElementId: string | null,
  currentTimeMs: number | null,
  config: GhostFrameConfig
): GhostSnapshot[] {
  if (!config.enabled) return [];
  const baseTime = currentTimeMs ?? 600;
  const stepMs = Math.max(120, Math.round(320 * config.distanceScale));
  const targets = slide.elements.filter((el) => {
    if (el.visible === false) return false;
    if (config.showAllAnimated) {
      return (el.animations?.length ?? 0) > 0 || Boolean(el.motionPath) || Boolean(el.warp?.keyframes?.length);
    }
    if (config.selectedOnly) {
      return el.id === selectedElementId;
    }
    return (el.animations?.length ?? 0) > 0 || el.id === selectedElementId;
  });

  const out: GhostSnapshot[] = [];

  for (const el of targets) {
    const hasMotion = (el.animations?.length ?? 0) > 0 || Boolean(el.motionPath);
    if (config.showPrev) {
      for (let s = 1; s <= config.prevCount; s++) {
        const t = Math.max(0, baseTime - s * stepMs);
        const evalState = evaluateElementAtTime(el, t);
        const falloff = config.progressiveFalloff ? Math.pow(0.68, s - 1) : 1;
        out.push({
          id: `${el.id}-prev-${s}`,
          element: el,
          direction: 'prev',
          step: s,
          timeMs: t,
          color: config.prevColor,
          opacity: Math.max(0.06, Math.min(0.8, config.opacity * falloff)),
          txMm: hasMotion ? evalState.txMm : -s * 8 * config.distanceScale,
          tyMm: hasMotion ? evalState.tyMm : -s * 2 * config.distanceScale,
          rotationDeg: hasMotion ? evalState.rotationDeg : 0,
          scaleX: evalState.scaleX,
          scaleY: evalState.scaleY,
        });
      }
    }

    if (config.showNext) {
      for (let s = 1; s <= config.nextCount; s++) {
        const t = baseTime + s * stepMs;
        const evalState = evaluateElementAtTime(el, t);
        const falloff = config.progressiveFalloff ? Math.pow(0.68, s - 1) : 1;
        out.push({
          id: `${el.id}-next-${s}`,
          element: el,
          direction: 'next',
          step: s,
          timeMs: t,
          color: config.nextColor,
          opacity: Math.max(0.06, Math.min(0.8, config.opacity * falloff)),
          txMm: hasMotion ? evalState.txMm : s * 8 * config.distanceScale,
          tyMm: hasMotion ? evalState.tyMm : s * 2 * config.distanceScale,
          rotationDeg: hasMotion ? evalState.rotationDeg : 0,
          scaleX: evalState.scaleX,
          scaleY: evalState.scaleY,
        });
      }
    }
  }

  return out;
}

export function matchesCustomShortcut(e: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return false;
  const needShift = parts.includes('shift');
  const needCtrl = parts.includes('ctrl') || parts.includes('control');
  const needAlt = parts.includes('alt');
  const needMeta = parts.includes('meta') || parts.includes('cmd');
  const key = parts.find((p) => !['shift', 'ctrl', 'control', 'alt', 'meta', 'cmd'].includes(p));
  if (!key) return false;
  return (
    e.shiftKey === needShift &&
    e.ctrlKey === needCtrl &&
    e.altKey === needAlt &&
    e.metaKey === needMeta &&
    e.key.toLowerCase() === key
  );
}

// ── 2. MorphData Chart Interpolation ────────────────────────────────────────

export function interpolateChartForMorphData(
  fromChart: PageChartElement | undefined,
  toChart: PageChartElement,
  progress: number,
  mode: MorphDataMode = 'smooth'
): PageChartElement {
  if (!fromChart || progress >= 0.999) return toChart;
  if (mode === 'direct') return progress < 0.5 ? fromChart : toChart;

  const eased =
    mode === 'cinematic'
      ? evaluateEasing(progress, { name: 'expoOut' })
      : mode === 'shift'
        ? evaluateEasing(progress, { name: 'backOut' })
        : mode === 'transform'
          ? evaluateEasing(progress, { name: 'cubicInOut' })
          : evaluateEasing(progress, { name: 'easeInOut' });

  const t = Math.max(0, Math.min(1.15, eased));

  const targetSeries = toChart.series.map((s, si) => {
    const prevSeries =
      fromChart.series.find((fs) => fs.id === s.id || fs.name === s.name) ?? fromChart.series[si];
    const values = toChart.labels.map((lbl, li) => {
      const targetVal = s.values[li] ?? 0;
      const prevIdx = fromChart.labels.findIndex(
        (fl) => fl.trim().toLowerCase() === lbl.trim().toLowerCase()
      );
      const fromVal = prevSeries
        ? prevIdx >= 0
          ? prevSeries.values[prevIdx] ?? 0
          : prevSeries.values[li] ?? 0
        : 0;
      const interp = fromVal + (targetVal - fromVal) * t;
      return Math.round(interp * 100) / 100;
    });
    return { ...s, values };
  });

  return {
    ...toChart,
    series: targetSeries,
  };
}

// ── 3. DataMotion Reactive Styles ───────────────────────────────────────────

export interface EvaluatedDataMotion {
  txMm: number;
  tyMm: number;
  scale: number;
  opacity?: number;
  rotationDeg: number;
  color?: string;
  progressOverride?: number;
  blurPx?: number;
  activeRuleLabel?: string;
}

export function evaluateDataMotion(
  binding: DataMotionBinding | undefined,
  resolvedVars: DataFlowEvaluationResult
): EvaluatedDataMotion {
  const neutral: EvaluatedDataMotion = { txMm: 0, tyMm: 0, scale: 1, rotationDeg: 0 };
  if (!binding || !binding.enabled || !binding.variableId) return neutral;
  const v = resolvedVars.variablesById[binding.variableId];
  if (!v) return neutral;

  const numVal = v.numericValue ?? 0;

  // Check conditional rules first when mode === 'conditional' or rules present
  if (binding.rules && binding.rules.length > 0) {
    for (const r of binding.rules) {
      const thr = Number(r.threshold);
      let matched = false;
      if (r.op === '>') matched = numVal > thr;
      else if (r.op === '<') matched = numVal < thr;
      else if (r.op === '>=') matched = numVal >= thr;
      else if (r.op === '<=') matched = numVal <= thr;
      else if (r.op === '===') matched = String(v.value) === String(r.threshold);
      else if (r.op === 'change') matched = Boolean(v.isOverriddenOnSlide);
      if (matched) {
        const outNum = Number(r.outputValue);
        const res: EvaluatedDataMotion = { ...neutral, activeRuleLabel: r.label || `${v.name} ${r.op} ${r.threshold}` };
        if (binding.property === 'color') res.color = String(r.outputValue);
        else if (binding.property === 'translateX') res.txMm = Number.isFinite(outNum) ? outNum : 0;
        else if (binding.property === 'translateY') res.tyMm = Number.isFinite(outNum) ? outNum : 0;
        else if (binding.property === 'scale') res.scale = Number.isFinite(outNum) ? outNum : 1;
        else if (binding.property === 'opacity') res.opacity = Number.isFinite(outNum) ? Math.max(0.05, Math.min(1, outNum)) : 1;
        else if (binding.property === 'rotation') res.rotationDeg = Number.isFinite(outNum) ? outNum : 0;
        else if (binding.property === 'progress') res.progressOverride = Number.isFinite(outNum) ? Math.max(0, Math.min(1, outNum)) : 1;
        else if (binding.property === 'blur') res.blurPx = Number.isFinite(outNum) ? Math.max(0, outNum) : 0;
        return res;
      }
    }
    if (binding.mode === 'conditional') return neutral;
  }

  const span = Math.max(0.0001, binding.inputMax - binding.inputMin);
  let ratio = Math.max(0, Math.min(1, (numVal - binding.inputMin) / span));
  if (binding.mode === 'step') {
    ratio = Math.round(ratio * 4) / 4;
  } else if (binding.mode === 'spring') {
    ratio = evaluateEasing(ratio, { name: 'backOut' });
  }
  const mapped = binding.outputMin + (binding.outputMax - binding.outputMin) * ratio;

  switch (binding.property) {
    case 'translateX':
      return { ...neutral, txMm: mapped };
    case 'translateY':
      return { ...neutral, tyMm: mapped };
    case 'scale':
      return { ...neutral, scale: Math.max(0.1, mapped) };
    case 'opacity':
      return { ...neutral, opacity: Math.max(0.05, Math.min(1, mapped)) };
    case 'rotation':
      return { ...neutral, rotationDeg: mapped };
    case 'progress':
      return { ...neutral, progressOverride: Math.max(0, Math.min(1, mapped)) };
    case 'blur':
      return { ...neutral, blurPx: Math.max(0, mapped) };
    default:
      return neutral;
  }
}

// ── 4. WarpStudio Mesh Grid & Keyframes ─────────────────────────────────────

export function createIdentityWarpGrid(cols = 3, rows = 3): WarpPoint[] {
  const pts: WarpPoint[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pts.push({
        x: c / Math.max(1, cols - 1),
        y: r / Math.max(1, rows - 1),
      });
    }
  }
  return pts;
}

export interface WarpPresetDef {
  id: string;
  name: string;
  apply: (cols: number, rows: number) => WarpPoint[];
}

export const WARP_PRESETS: WarpPresetDef[] = [
  { id: 'none', name: 'Normal', apply: (c, r) => createIdentityWarpGrid(c, r) },
  {
    id: 'perspective',
    name: 'Perspectiva',
    apply: (cols, rows) =>
      createIdentityWarpGrid(cols, rows).map((p) => {
        const shrink = (1 - p.y) * 0.16;
        return { x: shrink + p.x * (1 - 2 * shrink), y: p.y };
      }),
  },
  {
    id: 'arc',
    name: 'Arco',
    apply: (cols, rows) =>
      createIdentityWarpGrid(cols, rows).map((p) => ({
        x: p.x,
        y: p.y - Math.sin(p.x * Math.PI) * 0.14,
      })),
  },
  {
    id: 'wave',
    name: 'Onda',
    apply: (cols, rows) =>
      createIdentityWarpGrid(cols, rows).map((p) => ({
        x: p.x,
        y: p.y + Math.sin(p.x * Math.PI * 2) * 0.08,
      })),
  },
  {
    id: 'skew',
    name: 'Inclinación',
    apply: (cols, rows) =>
      createIdentityWarpGrid(cols, rows).map((p) => ({
        x: p.x + (0.5 - p.y) * 0.18,
        y: p.y,
      })),
  },
  {
    id: 'bulge',
    name: 'Lente / Curva',
    apply: (cols, rows) =>
      createIdentityWarpGrid(cols, rows).map((p) => {
        const dx = p.x - 0.5;
        const dy = p.y - 0.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const factor = 1 + Math.max(0, 0.5 - dist) * 0.45;
        return { x: 0.5 + dx * factor, y: 0.5 + dy * factor };
      }),
  },
];

export function evaluateWarpMeshPoints(warp: WarpStudioConfig, timeMs: number | null): WarpPoint[] {
  if (!warp.keyframes || warp.keyframes.length === 0 || timeMs === null) {
    return warp.points;
  }
  const sorted = [...warp.keyframes].sort((a, b) => a.timeMs - b.timeMs);
  if (timeMs <= sorted[0].timeMs) return sorted[0].points;
  if (timeMs >= sorted[sorted.length - 1].timeMs) return sorted[sorted.length - 1].points;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (timeMs >= a.timeMs && timeMs <= b.timeMs) {
      const t = (timeMs - a.timeMs) / Math.max(1, b.timeMs - a.timeMs);
      const eased = evaluateEasing(t, { name: 'easeInOut' });
      return a.points.map((pa, idx) => {
        const pb = b.points[idx] ?? pa;
        return {
          x: pa.x + (pb.x - pa.x) * eased,
          y: pa.y + (pb.y - pa.y) * eased,
        };
      });
    }
  }
  return warp.points;
}

/** Projects a quad cell via CSS matrix3d homography-friendly fallback or SVG mesh points. */
export function buildWarpCellPolygon(
  pts: WarpPoint[],
  cols: number,
  rows: number,
  r: number,
  c: number,
  w: number,
  h: number
): string {
  const tl = pts[r * cols + c];
  const tr = pts[r * cols + c + 1];
  const br = pts[(r + 1) * cols + c + 1];
  const bl = pts[(r + 1) * cols + c];
  return [tl, tr, br, bl].map((p) => `${(p.x * w).toFixed(1)},${(p.y * h).toFixed(1)}`).join(' ');
}

// ── 5. LayerSync Cross-Slide Propagation ────────────────────────────────────

export function propagateLayerSync(
  project: PrintProject,
  sourceSlideId: string,
  sourceElementId: string
): PrintProject {
  const groups = project.presentationSettings?.layerSyncGroups ?? [];
  if (groups.length === 0) return project;
  const group = groups.find((g) =>
    g.members.some((m) => m.slideId === sourceSlideId && m.elementId === sourceElementId)
  );
  if (!group) return project;

  const sourceSlide = project.pages.find((p) => p.id === sourceSlideId);
  const sourceEl = sourceSlide?.elements.find((e) => e.id === sourceElementId);
  if (!sourceEl) return project;

  const propSet = new Set<LayerSyncProperty>(group.properties);
  const memberMap = new Map<string, Set<string>>();
  for (const m of group.members) {
    if (m.slideId === sourceSlideId && m.elementId === sourceElementId) continue;
    if (!memberMap.has(m.slideId)) memberMap.set(m.slideId, new Set());
    memberMap.get(m.slideId)!.add(m.elementId);
  }
  if (memberMap.size === 0) return project;

  return {
    ...project,
    pages: project.pages.map((page) => {
      const targetIds = memberMap.get(page.id);
      if (!targetIds) return page;
      return {
        ...page,
        elements: page.elements.map((el) => {
          if (!targetIds.has(el.id)) return el;
          const next = { ...el } as PageElement;
          if (propSet.has('position')) {
            next.centerXMm = sourceEl.centerXMm;
            next.centerYMm = sourceEl.centerYMm;
            next.angle = sourceEl.angle;
          }
          if (propSet.has('size')) {
            next.widthMm = sourceEl.widthMm;
            next.heightMm = sourceEl.heightMm;
          }
          if (propSet.has('opacity')) {
            next.opacity = sourceEl.opacity;
          }
          if (propSet.has('effects')) {
            next.visualEffects = sourceEl.visualEffects ? { ...sourceEl.visualEffects } : undefined;
          }
          if (propSet.has('dataFlow')) {
            next.dataFlowBinding = sourceEl.dataFlowBinding ? { ...sourceEl.dataFlowBinding } : undefined;
          }
          if (propSet.has('text') && sourceEl.kind === 'text' && next.kind === 'text') {
            next.html = sourceEl.html;
          }
          if (propSet.has('colors')) {
            if (sourceEl.kind === 'shape' && next.kind === 'shape') {
              next.fill = { ...sourceEl.fill };
              next.stroke = { ...sourceEl.stroke };
            }
            if (sourceEl.kind === 'chart' && next.kind === 'chart') {
              next.accentColor = sourceEl.accentColor;
              next.backgroundColor = sourceEl.backgroundColor;
              next.textColor = sourceEl.textColor;
            }
          }
          if (propSet.has('chartConfig') && sourceEl.kind === 'chart' && next.kind === 'chart') {
            next.chartKind = sourceEl.chartKind;
            next.showGrid = sourceEl.showGrid;
            next.showValues = sourceEl.showValues;
            next.showLegend = sourceEl.showLegend;
          }
          return next;
        }),
      };
    }),
  };
}

export function removeMemberFromLayerSync(
  groups: LayerSyncGroup[],
  slideId: string,
  elementId: string
): LayerSyncGroup[] {
  return groups
    .map((g) => ({
      ...g,
      members: g.members.filter((m) => !(m.slideId === slideId && m.elementId === elementId)),
    }))
    .filter((g) => g.members.length > 0);
}

// ── 6. SnapMotion Starter Library & Import/Export ───────────────────────────

export const STARTER_SNAP_MOTION_PRESETS: SnapMotionPreset[] = [
  {
    id: 'snap-editorial-in',
    name: 'Entrada Editorial',
    category: 'entrada',
    description: 'Deslizamiento suave con opacidad y freno cinematográfico.',
    favorite: true,
    durationMs: 700,
    builtIn: true,
    animations: [
      {
        name: 'Entrada Editorial',
        category: 'entrance',
        effect: 'slideInUp',
        startMs: 0,
        durationMs: 700,
        easing: { name: 'expoOut' },
        trigger: 'onLoad',
        intensity: 0.7,
      },
    ],
  },
  {
    id: 'snap-focus-pop',
    name: 'Pop de Atención',
    category: 'enfasis',
    description: 'Impulso elástico breve para destacar un dato clave.',
    favorite: true,
    durationMs: 550,
    builtIn: true,
    animations: [
      {
        name: 'Pop de Atención',
        category: 'emphasis',
        effect: 'pop',
        startMs: 0,
        durationMs: 550,
        easing: { name: 'backOut' },
        trigger: 'onLoad',
        intensity: 1,
      },
    ],
  },
  {
    id: 'snap-kpi-reveal',
    name: 'Revelado de Métricas',
    category: 'datos',
    description: 'Entrada progresiva ideal para gráficos e infografías.',
    durationMs: 900,
    builtIn: true,
    animations: [
      {
        name: 'Desenfoque a Nítido',
        category: 'entrance',
        effect: 'blurIn',
        startMs: 0,
        durationMs: 550,
        easing: { name: 'easeOut' },
        trigger: 'onLoad',
        intensity: 0.8,
      },
      {
        name: 'Zoom Suave',
        category: 'entrance',
        effect: 'zoomIn',
        startMs: 120,
        durationMs: 780,
        easing: { name: 'cubicInOut' },
        trigger: 'withPrevious',
        intensity: 0.6,
      },
    ],
  },
  {
    id: 'snap-cinematic-drift',
    name: 'Flote Cinematográfico',
    category: 'cinematico',
    description: 'Movimiento continuo y sutil tipo cámara flotante.',
    durationMs: 2400,
    builtIn: true,
    animations: [
      {
        name: 'Flote',
        category: 'emphasis',
        effect: 'float',
        startMs: 0,
        durationMs: 2400,
        easing: { name: 'sineInOut' },
        trigger: 'onLoad',
        repeat: -1,
        yoyo: true,
        intensity: 0.5,
      },
    ],
  },
  {
    id: 'snap-clean-exit',
    name: 'Salida Limpia',
    category: 'salida',
    description: 'Desvanecimiento elegante con leve descenso.',
    durationMs: 500,
    builtIn: true,
    animations: [
      {
        name: 'Salida Suave',
        category: 'exit',
        effect: 'slideOutDown',
        startMs: 0,
        durationMs: 500,
        easing: { name: 'easeIn' },
        trigger: 'onLoad',
        intensity: 0.6,
      },
    ],
  },
];

export function exportSnapMotionPresetsJson(presets: SnapMotionPreset[]): string {
  return JSON.stringify(presets.filter((p) => !p.builtIn), null, 2);
}

export function importSnapMotionPresetsJson(raw: string): SnapMotionPreset[] {
  const parsed = JSON.parse(raw) as SnapMotionPreset[];
  if (!Array.isArray(parsed)) throw new Error('Formato de presets inválido.');
  return parsed
    .filter((p) => p && typeof p.name === 'string' && Array.isArray(p.animations))
    .map((p) => ({
      ...p,
      id: `snap-${crypto.randomUUID().slice(0, 8)}`,
      builtIn: false,
    }));
}

// ── 7. Visual Data Lab — Cross-Slide Comparison Slide Generator ─────────────

export interface DatasetDeltaRow {
  label: string;
  prevVal: number;
  currVal: number;
  diff: number;
  pctChange: number;
}

export function computeDatasetDeltas(
  dataset: DataFlowDataset,
  slideAId?: string,
  slideBId?: string,
  columnId?: string
): DatasetDeltaRow[] {
  const col = dataset.columns.find((c) => c.id === columnId) ?? dataset.columns[0];
  if (!col) return [];
  return dataset.rows.map((row) => {
    const base = Number(row.cells[col.id]) || 0;
    const prevVal =
      slideAId && row.slideOverrides?.[slideAId]?.[col.id] !== undefined
        ? Number(row.slideOverrides[slideAId][col.id]) || 0
        : base;
    const currVal =
      slideBId && row.slideOverrides?.[slideBId]?.[col.id] !== undefined
        ? Number(row.slideOverrides[slideBId][col.id]) || 0
        : dataset.columns[1] && !slideBId
          ? Number(row.cells[dataset.columns[1].id]) || 0
          : base;
    const diff = currVal - prevVal;
    const pctChange = prevVal !== 0 ? (diff / Math.abs(prevVal)) * 100 : currVal !== 0 ? 100 : 0;
    return { label: row.label, prevVal, currVal, diff, pctChange };
  });
}

export function buildComparisonSlideFromDataset(
  project: PrintProject,
  dataset: DataFlowDataset,
  slideAId?: string,
  slideBId?: string
): PageDocument {
  const pal = project.presentationSettings?.palette ?? {
    id: 'default',
    name: 'Editorial',
    background: '#FFFFFF',
    surface: '#F8FAFC',
    ink: '#0F172A',
    muted: '#64748B',
    accent: '#2563EB',
    accentAlt: '#0F766E',
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'Inter',
    isDark: false,
  };
  const widthMm = project.pages[0]?.widthMm || 338.67;
  const heightMm = project.pages[0]?.heightMm || 190.5;
  const deltas = computeDatasetDeltas(dataset, slideAId, slideBId);
  const totalPrev = deltas.reduce((a, b) => a + b.prevVal, 0);
  const totalCurr = deltas.reduce((a, b) => a + b.currVal, 0);
  const totalPct = totalPrev !== 0 ? ((totalCurr - totalPrev) / Math.abs(totalPrev)) * 100 : 0;

  return {
    id: crypto.randomUUID(),
    title: `Comparativa — ${dataset.name}`,
    selectedForPrint: true,
    paperPreset: 'Personalizado',
    orientation: 'horizontal',
    widthMm,
    heightMm,
    marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
    spacingMm: 4,
    backgroundFill: { type: 'solid', color: pal.background },
    transition: { type: 'morph', durationMs: 650, easing: { name: 'expoOut' }, advanceOnClick: true },
    durationSec: 6,
    elements: [
      {
        id: crypto.randomUUID(),
        motionKey: 'hero-title',
        kind: 'text',
        name: 'Título Comparativa',
        centerXMm: 169,
        centerYMm: 26,
        widthMm: 290,
        heightMm: 18,
        angle: 0,
        opacity: 1,
        visible: true,
        paddingMm: 0,
        html: `<p style="margin:0;font-family:${pal.displayFont};font-size:24pt;font-weight:800;color:${pal.ink};">Comparativa: ${dataset.name}</p>`,
      },
      {
        id: crypto.randomUUID(),
        kind: 'chart',
        name: `Gráfico Comparativo ${dataset.name}`,
        chartKind: 'column',
        title: `${dataset.name} — Antes vs Actual`,
        subtitle: `Variación total: ${totalPct >= 0 ? '+' : ''}${totalPct.toFixed(1)}%`,
        labels: deltas.map((d) => d.label),
        series: [
          { id: 'cmp-prev', name: 'Base', color: pal.muted, values: deltas.map((d) => d.prevVal) },
          { id: 'cmp-curr', name: 'Actual', color: pal.accent, values: deltas.map((d) => d.currVal) },
        ],
        showGrid: true,
        showValues: true,
        showLegend: true,
        backgroundColor: pal.surface,
        borderColor: pal.isDark ? '#2A3346' : '#E2E8F0',
        cornerRadiusMm: 3,
        textColor: pal.ink,
        accentColor: pal.accent,
        animateProgress: true,
        morphData: { enabled: true, mode: 'cinematic', trigger: 'onSlideEnter', durationMs: 700 },
        centerXMm: 126,
        centerYMm: 108,
        widthMm: 210,
        heightMm: 112,
        angle: 0,
        opacity: 1,
        visible: true,
      },
      {
        id: crypto.randomUUID(),
        kind: 'infographic',
        name: 'Resumen Variaciones',
        infographicKind: 'comparison',
        title: 'Delta por categoría',
        items: deltas.slice(0, 4).map((d) => ({
          id: crypto.randomUUID(),
          title: d.label,
          subtitle: `${d.prevVal.toLocaleString('es-ES')} → ${d.currVal.toLocaleString('es-ES')}`,
          value: `${d.pctChange >= 0 ? '▲ +' : '▼ '}${d.pctChange.toFixed(1)}%`,
          color: d.pctChange >= 0 ? '#0F766E' : '#BE123C',
        })),
        accentColor: pal.accent,
        secondaryColor: pal.accentAlt,
        textColor: pal.ink,
        backgroundColor: pal.surface,
        cornerRadiusMm: 3,
        centerXMm: 280,
        centerYMm: 108,
        widthMm: 86,
        heightMm: 112,
        angle: 0,
        opacity: 1,
        visible: true,
      },
    ],
  };
}
