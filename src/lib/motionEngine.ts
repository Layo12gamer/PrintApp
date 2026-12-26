import type {
  AnimatableProperty,
  AnimationKeyframe,
  EasingDef,
  EasingName,
  ElementAnimation,
  MotionPathDef,
  MotionPreset,
  PageDocument,
  PageElement,
  SlideThemePalette,
  SlideTransition,
  TransitionType,
} from '../types/print';

// ── Widescreen Slide Dimensions (PowerPoint standard 16:9 in mm) ──────────
export const SLIDE_16_9_MM = { widthMm: 338.67, heightMm: 190.5 };
export const SLIDE_16_10_MM = { widthMm: 280, heightMm: 175 };
export const SLIDE_4_3_MM = { widthMm: 254, heightMm: 190.5 };

export const SLIDE_THEME_PALETTES: SlideThemePalette[] = [
  {
    id: 'editorial-ivory',
    name: 'Editorial Marfil',
    background: '#FAF9F6',
    surface: '#FFFFFF',
    ink: '#12151C',
    muted: '#5A6270',
    accent: '#1E40AF',
    accentAlt: '#0F766E',
    displayFont: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    bodyFont: "'DM Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    isDark: false,
  },
  {
    id: 'obsidian-cinema',
    name: 'Cine Obsidiana',
    background: '#0D0F14',
    surface: '#161A22',
    ink: '#F4F6FA',
    muted: '#9CA6B8',
    accent: '#F59E0B',
    accentAlt: '#38BDF8',
    displayFont: "'Outfit', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    bodyFont: "'DM Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    isDark: true,
  },
  {
    id: 'swiss-slate',
    name: 'Suizo Grafito',
    background: '#FFFFFF',
    surface: '#F1F5F9',
    ink: '#0F172A',
    muted: '#64748B',
    accent: '#DC2626',
    accentAlt: '#0F172A',
    displayFont: "'Archivo', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    bodyFont: "'Manrope', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    isDark: false,
  },
  {
    id: 'nordic-emerald',
    name: 'Nórdico Esmeralda',
    background: '#F4F7F5',
    surface: '#FFFFFF',
    ink: '#0E241C',
    muted: '#4B6359',
    accent: '#047857',
    accentAlt: '#B45309',
    displayFont: "'Fraunces', Georgia, 'Times New Roman', serif",
    bodyFont: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    isDark: false,
  },
  {
    id: 'cobalt-tech',
    name: 'Tecnológico Cobalto',
    background: '#0B1220',
    surface: '#131E34',
    ink: '#EEF2FF',
    muted: '#93A4C3',
    accent: '#3B82F6',
    accentAlt: '#14B8A6',
    displayFont: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    bodyFont: "'DM Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    isDark: true,
  },
  {
    id: 'terracotta-studio',
    name: 'Estudio Terracota',
    background: '#FBF7F3',
    surface: '#FFFFFF',
    ink: '#211A16',
    muted: '#736156',
    accent: '#C2410C',
    accentAlt: '#1D4ED8',
    displayFont: "'Playfair Display', Georgia, 'Times New Roman', serif",
    bodyFont: "'DM Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
    isDark: false,
  },
];

// ── Easing Library (15 curves + custom cubic-Bézier) ───────────────────────

export const EASING_CATALOG: Array<{ id: EasingName; label: string; bezier: [number, number, number, number] }> = [
  { id: 'linear', label: 'Lineal', bezier: [0, 0, 1, 1] },
  { id: 'easeIn', label: 'Acelerar (Ease In)', bezier: [0.42, 0, 1, 1] },
  { id: 'easeOut', label: 'Frenar (Ease Out)', bezier: [0, 0, 0.58, 1] },
  { id: 'easeInOut', label: 'Suave (In-Out)', bezier: [0.42, 0, 0.58, 1] },
  { id: 'sineInOut', label: 'Seno', bezier: [0.37, 0, 0.63, 1] },
  { id: 'quadOut', label: 'Cuadrática', bezier: [0.25, 0.46, 0.45, 0.94] },
  { id: 'cubicInOut', label: 'Cúbica', bezier: [0.65, 0, 0.35, 1] },
  { id: 'quartOut', label: 'Cuártica', bezier: [0.25, 1, 0.5, 1] },
  { id: 'quintOut', label: 'Quíntica', bezier: [0.22, 1, 0.36, 1] },
  { id: 'expoOut', label: 'Exponencial', bezier: [0.16, 1, 0.3, 1] },
  { id: 'circInOut', label: 'Circular', bezier: [0.85, 0, 0.15, 1] },
  { id: 'backOut', label: 'Retroceso (Back)', bezier: [0.34, 1.56, 0.64, 1] },
  { id: 'elasticOut', label: 'Elástica', bezier: [0.34, 1.56, 0.64, 1] },
  { id: 'bounceOut', label: 'Rebote', bezier: [0.2, 1.1, 0.4, 1] },
  { id: 'custom', label: 'Bézier personalizada', bezier: [0.2, 0.85, 0.25, 1] },
];

function cubicBezierSample(t: number, p1x: number, p1y: number, p2x: number, p2y: number): number {
  const clampT = Math.max(0, Math.min(1, t));
  if (p1x === p1y && p2x === p2y) return clampT;
  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;
  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const derivX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  let u = clampT;
  for (let i = 0; i < 6; i++) {
    const dx = sampleX(u) - clampT;
    if (Math.abs(dx) < 1e-4) break;
    const d = derivX(u);
    if (Math.abs(d) < 1e-5) break;
    u -= dx / d;
  }
  u = Math.max(0, Math.min(1, u));
  return sampleY(u);
}

export function evaluateEasing(tRaw: number, easing?: EasingDef): number {
  const t = Math.max(0, Math.min(1, tRaw));
  const name = easing?.name ?? 'expoOut';
  if (name === 'linear') return t;
  if (name === 'easeIn') return t * t;
  if (name === 'easeOut') return 1 - (1 - t) * (1 - t);
  if (name === 'easeInOut') return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  if (name === 'sineInOut') return -(Math.cos(Math.PI * t) - 1) / 2;
  if (name === 'quadOut') return 1 - (1 - t) * (1 - t);
  if (name === 'cubicInOut') return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  if (name === 'quartOut') return 1 - Math.pow(1 - t, 4);
  if (name === 'quintOut') return 1 - Math.pow(1 - t, 5);
  if (name === 'expoOut') return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  if (name === 'circInOut') {
    return t < 0.5
      ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2
      : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2;
  }
  if (name === 'backOut') {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  if (name === 'elasticOut') {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  }
  if (name === 'bounceOut') {
    const n1 = 7.5625;
    const d1 = 2.75;
    let x = t;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  }
  if (name === 'custom' && easing?.bezier) {
    const [p1x, p1y, p2x, p2y] = easing.bezier;
    return cubicBezierSample(t, p1x, p1y, p2x, p2y);
  }
  return t;
}

export function easingToCssBezier(easing?: EasingDef): string {
  if (!easing) return 'cubic-bezier(0.16, 1, 0.3, 1)';
  if (easing.name === 'custom' && easing.bezier) {
    return `cubic-bezier(${easing.bezier.join(', ')})`;
  }
  const found = EASING_CATALOG.find((e) => e.id === easing.name);
  return found ? `cubic-bezier(${found.bezier.join(', ')})` : 'cubic-bezier(0.16, 1, 0.3, 1)';
}

// ── Transition Catalog (23 transitions across 6 categories) ───────────────

export interface TransitionCatalogItem {
  type: TransitionType;
  label: string;
  category: 'Básicas' | 'Desplazamiento' | 'Geométricas' | 'Motion' | '3D' | 'Cinematográficas';
  description: string;
  supportsDirection?: boolean;
  defaultDurationMs: number;
  pptxEquivalent?: string;
}

export const TRANSITION_CATALOG: TransitionCatalogItem[] = [
  { type: 'none', label: 'Ninguna', category: 'Básicas', description: 'Cambio instantáneo sin efecto.', defaultDurationMs: 0, pptxEquivalent: 'none' },
  { type: 'fade', label: 'Fundido', category: 'Básicas', description: 'Transición suave de opacidad.', defaultDurationMs: 550, pptxEquivalent: 'fade' },
  { type: 'dissolve', label: 'Disolver', category: 'Básicas', description: 'Disolución limpia y sutil.', defaultDurationMs: 650, pptxEquivalent: 'fade' },
  { type: 'cut', label: 'Corte', category: 'Básicas', description: 'Corte editorial directo.', defaultDurationMs: 120, pptxEquivalent: 'cut' },

  { type: 'push', label: 'Empujar', category: 'Desplazamiento', description: 'La nueva diapositiva empuja a la anterior.', supportsDirection: true, defaultDurationMs: 650, pptxEquivalent: 'push' },
  { type: 'slide', label: 'Deslizar', category: 'Desplazamiento', description: 'Desplazamiento lateral o vertical fluido.', supportsDirection: true, defaultDurationMs: 600, pptxEquivalent: 'push' },
  { type: 'cover', label: 'Cubrir', category: 'Desplazamiento', description: 'Entra sobre la diapositiva actual.', supportsDirection: true, defaultDurationMs: 580, pptxEquivalent: 'cover' },
  { type: 'uncover', label: 'Descubrir', category: 'Desplazamiento', description: 'La diapositiva sale revelando la siguiente.', supportsDirection: true, defaultDurationMs: 580, pptxEquivalent: 'uncover' },
  { type: 'wipe', label: 'Barrido', category: 'Desplazamiento', description: 'Barrido progresivo direccional.', supportsDirection: true, defaultDurationMs: 620, pptxEquivalent: 'wipe' },

  { type: 'zoom', label: 'Zoom', category: 'Geométricas', description: 'Acercamiento o alejamiento focal.', supportsDirection: true, defaultDurationMs: 620, pptxEquivalent: 'zoom' },
  { type: 'split', label: 'División', category: 'Geométricas', description: 'Apertura simétrica desde el centro.', defaultDurationMs: 680, pptxEquivalent: 'split' },
  { type: 'blinds', label: 'Persianas', category: 'Geométricas', description: 'Apertura por franjas paralelas.', defaultDurationMs: 700, pptxEquivalent: 'blinds' },
  { type: 'checkerboard', label: 'Cuadros', category: 'Geométricas', description: 'Revelado geométrico en retícula.', defaultDurationMs: 720, pptxEquivalent: 'checker' },
  { type: 'circle', label: 'Círculo', category: 'Geométricas', description: 'Iris circular expansivo.', defaultDurationMs: 700, pptxEquivalent: 'circle' },
  { type: 'diamond', label: 'Diamante', category: 'Geométricas', description: 'Apertura en rombo central.', defaultDurationMs: 700, pptxEquivalent: 'diamond' },

  { type: 'morph', label: 'Morph (Transformar)', category: 'Motion', description: 'Interpola automáticamente posición, escala, rotación y opacidad de elementos compartidos.', defaultDurationMs: 850, pptxEquivalent: 'morph' },

  { type: 'rotate', label: 'Rotación', category: '3D', description: 'Giro sutil de entrada.', defaultDurationMs: 700 },
  { type: 'cube', label: 'Cubo 3D', category: '3D', description: 'Rotación espacial tipo caras de cubo.', supportsDirection: true, defaultDurationMs: 820 },
  { type: 'perspective', label: 'Perspectiva', category: '3D', description: 'Inclinación en profundidad con enfoque.', defaultDurationMs: 760 },
  { type: 'flip', label: 'Giro de tarjeta', category: '3D', description: 'Volteo limpio sobre el eje vertical.', defaultDurationMs: 720 },

  { type: 'reveal', label: 'Revelado', category: 'Cinematográficas', description: 'Revelado editorial con deslizamiento mínimo.', defaultDurationMs: 780 },
  { type: 'blur', label: 'Desenfoque', category: 'Cinematográficas', description: 'Cruce cinematográfico con foco suave.', defaultDurationMs: 700 },
  { type: 'mask', label: 'Máscara', category: 'Cinematográficas', description: 'Máscara direccional recortada.', supportsDirection: true, defaultDurationMs: 760 },
];

export const DEFAULT_TRANSITION: SlideTransition = {
  type: 'fade',
  durationMs: 550,
  easing: { name: 'expoOut' },
  advanceOnClick: true,
};

// ── Motion Presets Catalog (18 presets) ────────────────────────────────────

export const MOTION_PRESETS: MotionPreset[] = [
  { id: 'smooth-slide-up', name: 'Deslizar suave (abajo)', description: 'Entrada limpia con freno exponencial.', category: 'entrance', effect: 'slideInUp', durationMs: 650, easing: { name: 'expoOut' }, direction: 'up' },
  { id: 'smooth-slide-left', name: 'Deslizar lateral', description: 'Entrada horizontal elegante.', category: 'entrance', effect: 'slideInLeft', durationMs: 620, easing: { name: 'expoOut' }, direction: 'left' },
  { id: 'smooth-slide-right', name: 'Deslizar derecha', description: 'Entrada desde el borde derecho.', category: 'entrance', effect: 'slideInRight', durationMs: 620, easing: { name: 'expoOut' }, direction: 'right' },
  { id: 'fade-in-soft', name: 'Fundido sutil', description: 'Aparición suave de opacidad.', category: 'entrance', effect: 'fadeIn', durationMs: 520, easing: { name: 'easeOut' } },
  { id: 'pop-in', name: 'Pop', description: 'Aparición ágil con ligero sobreimpulso.', category: 'entrance', effect: 'pop', durationMs: 480, easing: { name: 'backOut' } },
  { id: 'zoom-in', name: 'Zoom de entrada', description: 'Escala desde el centro.', category: 'entrance', effect: 'zoomIn', durationMs: 600, easing: { name: 'quintOut' } },
  { id: 'bounce-in', name: 'Rebote', description: 'Entrada energética con rebote.', category: 'entrance', effect: 'bounce', durationMs: 720, easing: { name: 'bounceOut' } },
  { id: 'rotate-in', name: 'Rotación de entrada', description: 'Giro sutil hasta su ángulo final.', category: 'entrance', effect: 'rotateIn', durationMs: 640, easing: { name: 'expoOut' } },
  { id: 'elastic-move', name: 'Elástico', description: 'Desplazamiento con elasticidad.', category: 'entrance', effect: 'elasticMove', durationMs: 820, easing: { name: 'elasticOut' } },
  { id: 'blur-in', name: 'Desenfoque focal', description: 'Pasa de desenfocado a nítido.', category: 'entrance', effect: 'blurIn', durationMs: 680, easing: { name: 'expoOut' } },
  { id: 'reveal-wipe', name: 'Revelado editorial', description: 'Aparece descubierto por máscara.', category: 'entrance', effect: 'revealWipe', durationMs: 700, easing: { name: 'cubicInOut' }, direction: 'right' },
  { id: 'cinematic-in', name: 'Entrada cinematográfica', description: 'Escala, desplazamiento y foco combinados.', category: 'entrance', effect: 'cinematicIn', durationMs: 920, easing: { name: 'expoOut' } },
  { id: 'overshoot', name: 'Sobreimpulso (Overshoot)', description: 'Cruza la meta y se asienta con precisión.', category: 'motion', effect: 'overshoot', durationMs: 680, easing: { name: 'backOut' } },
  { id: 'spring-settle', name: 'Resorte', description: 'Movimiento físico amortiguado.', category: 'motion', effect: 'spring', durationMs: 750, easing: { name: 'elasticOut' } },
  { id: 'floating', name: 'Flotación continua', description: 'Levita con suavidad sobre su eje.', category: 'emphasis', effect: 'float', durationMs: 2400, easing: { name: 'sineInOut' } },
  { id: 'pulse', name: 'Pulso', description: 'Enfatiza ligeramente el tamaño.', category: 'emphasis', effect: 'pulse', durationMs: 950, easing: { name: 'sineInOut' } },
  { id: 'drift', name: 'Deriva lenta', description: 'Desplazamiento sutil para fondos o gráficos.', category: 'emphasis', effect: 'drift', durationMs: 3200, easing: { name: 'sineInOut' } },
  { id: 'focus', name: 'Enfoque', description: 'Aumenta nitidez y escala brevemente.', category: 'emphasis', effect: 'focus', durationMs: 700, easing: { name: 'cubicInOut' } },
  { id: 'shake', name: 'Vibración alerta', description: 'Sacudida corta para captar atención.', category: 'emphasis', effect: 'shake', durationMs: 520, easing: { name: 'easeInOut' } },
  { id: 'fade-out', name: 'Salida desvanecida', description: 'Desaparece suavemente.', category: 'exit', effect: 'fadeOut', durationMs: 480, easing: { name: 'easeIn' } },
  { id: 'cinematic-out', name: 'Salida cinematográfica', description: 'Salida suave con ligero desenfoque.', category: 'exit', effect: 'cinematicOut', durationMs: 680, easing: { name: 'easeIn' } },
];

export function createAnimationFromPreset(preset: MotionPreset, startMs = 0): ElementAnimation {
  return {
    id: `anim-${crypto.randomUUID().slice(0, 8)}`,
    name: preset.name,
    category: preset.category,
    effect: preset.effect,
    startMs,
    durationMs: preset.durationMs,
    easing: { ...preset.easing },
    trigger: 'withPrevious',
    direction: preset.direction,
    intensity: preset.intensity ?? 1,
    keyframes: preset.keyframes?.map((k) => ({ ...k, id: `kf-${crypto.randomUUID().slice(0, 8)}` })),
  };
}

// ── Motion Path Sampling ───────────────────────────────────────────────────

export function sampleMotionPath(path: MotionPathDef, progressRaw: number): { dxMm: number; dyMm: number; angleDeg: number } {
  const t = Math.max(0, Math.min(1, progressRaw));
  const eased = evaluateEasing(t, path.easing);
  if (path.kind === 'circle' || path.kind === 'ellipse') {
    const rx = path.points[0]?.xMm ?? 24;
    const ry = path.kind === 'circle' ? rx : (path.points[0]?.yMm ?? 14);
    const theta = eased * Math.PI * 2;
    const dxMm = Math.cos(theta) * rx - rx;
    const dyMm = Math.sin(theta) * ry;
    const angleDeg = (Math.atan2(Math.cos(theta) * ry, -Math.sin(theta) * rx) * 180) / Math.PI;
    return { dxMm, dyMm, angleDeg };
  }
  if (path.kind === 'arc') {
    const end = path.points[path.points.length - 1] ?? { xMm: 40, yMm: 0 };
    const mid = path.points[1] ?? { xMm: end.xMm / 2, yMm: -22 };
    const u = 1 - eased;
    const dxMm = 2 * u * eased * mid.xMm + eased * eased * end.xMm;
    const dyMm = 2 * u * eased * mid.yMm + eased * eased * end.yMm;
    const vx = 2 * (1 - 2 * eased) * mid.xMm + 2 * eased * end.xMm;
    const vy = 2 * (1 - 2 * eased) * mid.yMm + 2 * eased * end.yMm;
    return { dxMm, dyMm, angleDeg: (Math.atan2(vy, vx) * 180) / Math.PI };
  }
  if (!path.points || path.points.length === 0) return { dxMm: 0, dyMm: 0, angleDeg: 0 };
  if (path.points.length === 1) {
    const p = path.points[0];
    return { dxMm: p.xMm * eased, dyMm: p.yMm * eased, angleDeg: (Math.atan2(p.yMm, p.xMm) * 180) / Math.PI };
  }
  // Multi-segment polyline / cubic Bézier approximation
  const segCount = path.points.length - 1;
  const scaled = eased * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const a = path.points[idx];
  const b = path.points[idx + 1];
  if (path.kind === 'curved' || path.kind === 'custom') {
    const p0x = a.xMm;
    const p0y = a.yMm;
    const p1x = a.cx2Mm ?? (a.xMm + (b.xMm - a.xMm) * 0.35);
    const p1y = a.cy2Mm ?? a.yMm;
    const p2x = b.cx1Mm ?? (b.xMm - (b.xMm - a.xMm) * 0.35);
    const p2y = b.cy1Mm ?? b.yMm;
    const p3x = b.xMm;
    const p3y = b.yMm;
    const u = 1 - localT;
    const dxMm = u * u * u * p0x + 3 * u * u * localT * p1x + 3 * u * localT * localT * p2x + localT * localT * localT * p3x;
    const dyMm = u * u * u * p0y + 3 * u * u * localT * p1y + 3 * u * localT * localT * p2y + localT * localT * localT * p3y;
    const vx = 3 * u * u * (p1x - p0x) + 6 * u * localT * (p2x - p1x) + 3 * localT * localT * (p3x - p2x);
    const vy = 3 * u * u * (p1y - p0y) + 6 * u * localT * (p2y - p1y) + 3 * localT * localT * (p3y - p2y);
    return { dxMm, dyMm, angleDeg: (Math.atan2(vy, vx) * 180) / Math.PI };
  }
  const dxMm = a.xMm + (b.xMm - a.xMm) * localT;
  const dyMm = a.yMm + (b.yMm - a.yMm) * localT;
  return { dxMm, dyMm, angleDeg: (Math.atan2(b.yMm - a.yMm, b.xMm - a.xMm) * 180) / Math.PI };
}

// ── Pure Deterministic Time Evaluator ─────────────────────────────────────

export interface EvaluatedElementState {
  txMm: number;
  tyMm: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number;
  blurPx: number;
  glowPx: number;
  clipPath?: string;
  progress: number; // 0..1 for charts/infographics progressive entry
  visible: boolean;
  fillColorOverride?: string;
}

function interpolateKeyframes(
  keyframes: AnimationKeyframe[],
  prop: AnimatableProperty,
  localMs: number
): number | string | undefined {
  const matching = keyframes
    .filter((k) => k.property === prop)
    .sort((a, b) => a.timeOffsetMs - b.timeOffsetMs);
  if (matching.length === 0) return undefined;
  if (localMs <= matching[0].timeOffsetMs) return matching[0].value;
  if (localMs >= matching[matching.length - 1].timeOffsetMs) return matching[matching.length - 1].value;
  for (let i = 0; i < matching.length - 1; i++) {
    const a = matching[i];
    const b = matching[i + 1];
    if (localMs >= a.timeOffsetMs && localMs <= b.timeOffsetMs) {
      const span = Math.max(1, b.timeOffsetMs - a.timeOffsetMs);
      const t = evaluateEasing((localMs - a.timeOffsetMs) / span, b.easing ?? a.easing);
      if (typeof a.value === 'number' && typeof b.value === 'number') {
        return a.value + (b.value - a.value) * t;
      }
      return t < 0.5 ? a.value : b.value;
    }
  }
  return matching[matching.length - 1].value;
}

export function evaluateElementAtTime(
  element: PageElement,
  timeMs: number | null | undefined,
  options?: { isFinalStatic?: boolean }
): EvaluatedElementState {
  const baseOpacity = element.opacity ?? 1;
  const baseBlur = element.visualEffects?.blurPx ?? 0;
  const baseGlow = element.visualEffects?.glowBlurPx ?? 0;

  if (options?.isFinalStatic || timeMs == null) {
    return {
      txMm: 0,
      tyMm: 0,
      scaleX: 1,
      scaleY: 1,
      rotationDeg: 0,
      opacity: baseOpacity,
      blurPx: baseBlur,
      glowPx: baseGlow,
      progress: 1,
      visible: element.visible !== false,
    };
  }

  let txMm = 0;
  let tyMm = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotationDeg = 0;
  let opacity = baseOpacity;
  let blurPx = baseBlur;
  let glowPx = baseGlow;
  let clipPath: string | undefined;
  let progress = 1;
  let fillColorOverride: string | undefined;

  const anims = element.animations ?? [];
  const hasEntrance = anims.some((a) => a.category === 'entrance');
  const firstEntranceStart = hasEntrance
    ? Math.min(...anims.filter((a) => a.category === 'entrance').map((a) => a.startMs + (a.delayMs ?? 0)))
    : 0;

  if (hasEntrance && timeMs < firstEntranceStart) {
    opacity = 0;
    progress = 0;
  }

  for (const anim of anims) {
    const start = anim.startMs + (anim.delayMs ?? 0);
    const dur = Math.max(60, anim.durationMs);
    const rawElapsed = timeMs - start;
    if (rawElapsed < 0) continue;

    let rawT = rawElapsed / dur;
    if (anim.repeat === -1) {
      rawT = anim.yoyo
        ? (Math.floor(rawT) % 2 === 1 ? 1 - (rawT % 1) : rawT % 1)
        : rawT % 1;
    } else if (anim.repeat && anim.repeat > 1) {
      rawT = Math.min(1, rawT <= anim.repeat ? rawT % 1 : 1);
    } else {
      rawT = Math.min(1, rawT);
    }

    const e = evaluateEasing(rawT, anim.easing);
    const intensity = anim.intensity ?? 1;

    switch (anim.effect) {
      case 'fadeIn':
        opacity *= e;
        progress = Math.min(progress, e);
        break;
      case 'fadeOut':
        opacity *= 1 - e;
        break;
      case 'slideInUp':
        tyMm += (1 - e) * 26 * intensity;
        opacity *= Math.min(1, e * 1.6);
        progress = Math.min(progress, e);
        break;
      case 'slideInDown':
        tyMm -= (1 - e) * 26 * intensity;
        opacity *= Math.min(1, e * 1.6);
        progress = Math.min(progress, e);
        break;
      case 'slideInLeft':
        txMm -= (1 - e) * 34 * intensity;
        opacity *= Math.min(1, e * 1.6);
        progress = Math.min(progress, e);
        break;
      case 'slideInRight':
        txMm += (1 - e) * 34 * intensity;
        opacity *= Math.min(1, e * 1.6);
        progress = Math.min(progress, e);
        break;
      case 'slideOutLeft':
        txMm -= e * 40 * intensity;
        opacity *= 1 - e;
        break;
      case 'slideOutRight':
        txMm += e * 40 * intensity;
        opacity *= 1 - e;
        break;
      case 'slideOutUp':
        tyMm -= e * 32 * intensity;
        opacity *= 1 - e;
        break;
      case 'slideOutDown':
        tyMm += e * 32 * intensity;
        opacity *= 1 - e;
        break;
      case 'zoomIn':
      case 'pop': {
        const s = 0.72 + e * 0.28;
        scaleX *= s;
        scaleY *= s;
        opacity *= Math.min(1, e * 1.9);
        progress = Math.min(progress, e);
        break;
      }
      case 'zoomOut': {
        const s = 1 - e * 0.3;
        scaleX *= s;
        scaleY *= s;
        opacity *= 1 - e;
        break;
      }
      case 'bounce':
        tyMm += (1 - e) * -28 * intensity;
        opacity *= Math.min(1, rawT * 2.4);
        break;
      case 'rotateIn':
        rotationDeg += (1 - e) * -24 * intensity;
        scaleX *= 0.86 + e * 0.14;
        scaleY *= 0.86 + e * 0.14;
        opacity *= Math.min(1, e * 1.5);
        break;
      case 'flipIn':
        scaleX *= Math.max(0.05, e);
        opacity *= Math.min(1, e * 1.6);
        break;
      case 'blurIn':
        blurPx += (1 - e) * 14 * intensity;
        opacity *= Math.min(1, e * 1.5);
        break;
      case 'elasticMove':
        txMm += (1 - e) * -32 * intensity;
        opacity *= Math.min(1, rawT * 2.8);
        break;
      case 'overshoot':
      case 'spring':
        tyMm += (1 - e) * 20 * intensity;
        scaleX *= 0.9 + e * 0.1;
        scaleY *= 0.9 + e * 0.1;
        opacity *= Math.min(1, rawT * 2.2);
        break;
      case 'cinematicIn':
        tyMm += (1 - e) * 14 * intensity;
        scaleX *= 1.06 - e * 0.06;
        scaleY *= 1.06 - e * 0.06;
        blurPx += (1 - e) * 10 * intensity;
        opacity *= Math.min(1, e * 1.4);
        progress = Math.min(progress, e);
        break;
      case 'cinematicOut':
        scaleX *= 1 + e * 0.05;
        scaleY *= 1 + e * 0.05;
        blurPx += e * 8 * intensity;
        opacity *= 1 - e;
        break;
      case 'revealWipe': {
        const pct = Math.max(0, Math.min(100, (1 - e) * 100));
        if (anim.direction === 'left') clipPath = `inset(0 0 0 ${pct}%)`;
        else if (anim.direction === 'up') clipPath = `inset(${pct}% 0 0 0)`;
        else if (anim.direction === 'down') clipPath = `inset(0 0 ${pct}% 0)`;
        else clipPath = `inset(0 ${pct}% 0 0)`;
        progress = Math.min(progress, e);
        break;
      }
      case 'float':
        tyMm += Math.sin(rawT * Math.PI * 2) * 3.5 * intensity;
        break;
      case 'drift':
        txMm += Math.sin(rawT * Math.PI * 2) * 5 * intensity;
        tyMm += Math.cos(rawT * Math.PI * 2) * 2.2 * intensity;
        break;
      case 'pulse': {
        const p = 1 + Math.sin(rawT * Math.PI) * 0.08 * intensity;
        scaleX *= p;
        scaleY *= p;
        break;
      }
      case 'shake':
        txMm += Math.sin(rawT * Math.PI * 8) * (1 - rawT) * 3.5 * intensity;
        break;
      case 'focus': {
        const f = 1 + Math.sin(rawT * Math.PI) * 0.05 * intensity;
        scaleX *= f;
        scaleY *= f;
        glowPx += Math.sin(rawT * Math.PI) * 10 * intensity;
        break;
      }
      case 'customKeyframes': {
        if (anim.keyframes && anim.keyframes.length > 0) {
          const kx = interpolateKeyframes(anim.keyframes, 'x', rawElapsed);
          const ky = interpolateKeyframes(anim.keyframes, 'y', rawElapsed);
          const ksx = interpolateKeyframes(anim.keyframes, 'scaleX', rawElapsed);
          const ksy = interpolateKeyframes(anim.keyframes, 'scaleY', rawElapsed);
          const kr = interpolateKeyframes(anim.keyframes, 'rotation', rawElapsed);
          const ko = interpolateKeyframes(anim.keyframes, 'opacity', rawElapsed);
          const kb = interpolateKeyframes(anim.keyframes, 'blur', rawElapsed);
          const kg = interpolateKeyframes(anim.keyframes, 'glow', rawElapsed);
          const kp = interpolateKeyframes(anim.keyframes, 'progress', rawElapsed);
          const kc = interpolateKeyframes(anim.keyframes, 'fillColor', rawElapsed);
          if (typeof kx === 'number') txMm += kx;
          if (typeof ky === 'number') tyMm += ky;
          if (typeof ksx === 'number') scaleX *= ksx;
          if (typeof ksy === 'number') scaleY *= ksy;
          if (typeof kr === 'number') rotationDeg += kr;
          if (typeof ko === 'number') opacity *= Math.max(0, Math.min(1, ko));
          if (typeof kb === 'number') blurPx = Math.max(0, kb);
          if (typeof kg === 'number') glowPx = Math.max(0, kg);
          if (typeof kp === 'number') progress = Math.max(0, Math.min(1, kp));
          if (typeof kc === 'string') fillColorOverride = kc;
        }
        break;
      }
      default:
        break;
    }
  }

  // Motion path evaluation
  if (element.motionPath) {
    const mp = element.motionPath;
    const elapsed = timeMs - mp.startMs;
    if (elapsed >= 0) {
      const dur = Math.max(100, mp.durationMs);
      const t = mp.loop ? (elapsed / dur) % 1 : Math.min(1, elapsed / dur);
      const sample = sampleMotionPath(mp, t);
      txMm += sample.dxMm;
      tyMm += sample.dyMm;
      if (mp.orientToPath) rotationDeg += sample.angleDeg;
    }
  }

  return {
    txMm,
    tyMm,
    scaleX,
    scaleY,
    rotationDeg,
    opacity: Math.max(0, Math.min(1, opacity)),
    blurPx: Math.max(0, blurPx),
    glowPx: Math.max(0, glowPx),
    clipPath,
    progress: Math.max(0, Math.min(1, progress)),
    visible: element.visible !== false && opacity > 0.005,
    fillColorOverride,
  };
}

export function computeSlideDurationMs(page: PageDocument): number {
  let maxMs = (page.durationSec ?? 5) * 1000;
  for (const el of page.elements) {
    for (const a of el.animations ?? []) {
      const end = a.startMs + (a.delayMs ?? 0) + a.durationMs;
      if (end > maxMs) maxMs = end;
    }
    if (el.motionPath) {
      const end = el.motionPath.startMs + el.motionPath.durationMs;
      if (end > maxMs) maxMs = end;
    }
    if (el.textAnimation?.enabled) {
      const end = el.textAnimation.startMs + el.textAnimation.durationMs + 800;
      if (end > maxMs) maxMs = end;
    }
  }
  return Math.max(2000, Math.ceil(maxMs / 500) * 500);
}

/**
 * Duplicates a slide while keeping each element's `motionKey` intact
 * so Morph transitions automatically animate between Slide N and Slide N+1.
 */
export function duplicateSlidePreservingMotionKeys(slide: PageDocument, newTitle?: string): PageDocument {
  return {
    ...JSON.parse(JSON.stringify(slide)),
    id: crypto.randomUUID(),
    title: newTitle ?? `${slide.title} (copia)`,
    elements: slide.elements.map((el) => ({
      ...JSON.parse(JSON.stringify(el)),
      id: crypto.randomUUID(),
      motionKey: el.motionKey ?? el.id,
    })),
    comments: [],
  };
}

/** Compute Morph interpolation pairs between two slides based on motionKey. */
export interface MorphPair {
  key: string;
  from: PageElement;
  to: PageElement;
}

export function findMorphPairs(fromSlide: PageDocument, toSlide: PageDocument): MorphPair[] {
  const fromMap = new Map<string, PageElement>();
  for (const el of fromSlide.elements) {
    const key = el.motionKey || el.name;
    if (key) fromMap.set(key, el);
  }
  const pairs: MorphPair[] = [];
  for (const toEl of toSlide.elements) {
    const key = toEl.motionKey || toEl.name;
    if (key && fromMap.has(key)) {
      pairs.push({ key, from: fromMap.get(key)!, to: toEl });
    }
  }
  return pairs;
}

export function getTextAnimationStyleForUnit(
  config: NonNullable<PageElement['textAnimation']>,
  unitIndex: number,
  timeMs: number | null | undefined
): { opacity: number; transform?: string; filter?: string } {
  if (!config.enabled || timeMs == null) return { opacity: 1 };
  const start = config.startMs + unitIndex * (config.staggerMs ?? 35);
  const dur = Math.max(80, config.durationMs);
  const rawT = Math.max(0, Math.min(1, (timeMs - start) / dur));
  const e = evaluateEasing(rawT, config.easing ?? { name: 'expoOut' });
  switch (config.style) {
    case 'typewriter':
      return { opacity: rawT > 0.01 ? 1 : 0 };
    case 'fade':
      return { opacity: e };
    case 'slide':
      return { opacity: e, transform: `translateY(${(1 - e) * 14}px)` };
    case 'wave':
      return { opacity: e, transform: `translateY(${Math.sin((1 - e) * Math.PI) * -10}px)` };
    case 'scale':
    case 'pop':
      return { opacity: e, transform: `scale(${0.65 + e * 0.35})` };
    case 'rotate':
      return { opacity: e, transform: `rotate(${(1 - e) * -14}deg)` };
    case 'blur':
      return { opacity: e, filter: `blur(${(1 - e) * 6}px)` };
    case 'bounce':
      return { opacity: Math.min(1, rawT * 2), transform: `translateY(${(1 - e) * -18}px)` };
    case 'stagger':
    case 'reveal':
    case 'split':
      return { opacity: e, transform: `translateY(${(1 - e) * 10}px)` };
    default:
      return { opacity: 1 };
  }
}
