import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  Pipette,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import type { CustomColorPalette, FillStyle, GradientStop } from '../types/print';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 109, g: 40, b: 217 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl(
  r: number,
  g: number,
  b: number
): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(
  h: number,
  s: number,
  l: number
): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

export function rgbToHsv(
  r: number,
  g: number,
  b: number
): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  let h = 0;
  if (d !== 0) {
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
  };
}

export function hsvToRgb(
  h: number,
  s: number,
  v: number
): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 60;
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs((hn % 2) - 1));
  const m = vn - c;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (hn >= 0 && hn < 1) [rn, gn, bn] = [c, x, 0];
  else if (hn < 2) [rn, gn, bn] = [x, c, 0];
  else if (hn < 3) [rn, gn, bn] = [0, c, x];
  else if (hn < 4) [rn, gn, bn] = [0, x, c];
  else if (hn < 5) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  return {
    r: Math.round((rn + m) * 255),
    g: Math.round((gn + m) * 255),
    b: Math.round((bn + m) * 255),
  };
}

export interface GradientPreset {
  id: string;
  name: string;
  type: 'linear' | 'radial';
  angle: number;
  stops: GradientStop[];
}

export const PRESET_GRADIENTS: GradientPreset[] = [
  {
    id: 'grad-violeta-estudio',
    name: 'Violeta Estudio',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#6D28D9' }, { offset: 1, color: '#A855F7' }],
  },
  {
    id: 'grad-oro-obsidiana',
    name: 'Oro Obsidiana',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#F59E0B' }, { offset: 1, color: '#FDE047' }],
  },
  {
    id: 'grad-oceano',
    name: 'Océano Profundo',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#1D4ED8' }, { offset: 1, color: '#06B6D4' }],
  },
  {
    id: 'grad-esmeralda',
    name: 'Esmeralda Viva',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#047857' }, { offset: 1, color: '#34D399' }],
  },
  {
    id: 'grad-atardecer',
    name: 'Atardecer Coral',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#E11D48' }, { offset: 0.55, color: '#F97316' }, { offset: 1, color: '#FACC15' }],
  },
  {
    id: 'grad-neon-berry',
    name: 'Fucsia & Índigo',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#EC4899' }, { offset: 1, color: '#6366F1' }],
  },
  {
    id: 'grad-plata',
    name: 'Plata Ejecutiva',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#334155' }, { offset: 0.5, color: '#94A3B8' }, { offset: 1, color: '#E2E8F0' }],
  },
  {
    id: 'grad-carmesi',
    name: 'Carmesí Intenso',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#7F1D1D' }, { offset: 1, color: '#EF4444' }],
  },
  {
    id: 'grad-aurora',
    name: 'Aurora Boreal',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#06B6D4' }, { offset: 0.5, color: '#3B82F6' }, { offset: 1, color: '#8B5CF6' }],
  },
  {
    id: 'grad-carbon',
    name: 'Carbón Minimal',
    type: 'linear',
    angle: 135,
    stops: [{ offset: 0, color: '#09090B' }, { offset: 1, color: '#52525B' }],
  },
];

export function fillStyleToCss(fill: FillStyle): string {
  if (fill.type === 'none') return 'transparent';
  if (fill.type === 'solid') return fill.color || '#6D28D9';
  const stops =
    fill.stops && fill.stops.length >= 2
      ? [...fill.stops].sort((a, b) => a.offset - b.offset)
      : [
          { offset: 0, color: fill.color || '#6D28D9' },
          { offset: 1, color: fill.secondaryColor || '#7C3AED' },
        ];
  const stopsStr = stops
    .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
    .join(', ');
  if (fill.type === 'radial') {
    const cx = Math.round((fill.radialCenterX ?? 0.5) * 100);
    const cy = Math.round((fill.radialCenterY ?? 0.5) * 100);
    return `radial-gradient(circle at ${cx}% ${cy}%, ${stopsStr})`;
  }
  const angle = Math.round(fill.angle ?? 135);
  return `linear-gradient(${angle}deg, ${stopsStr})`;
}

export function parseCssToFillStyle(cssValue: string): FillStyle {
  const val = (cssValue || '').trim();
  if (!val || val === 'transparent') {
    return { type: 'none', color: '#FFFFFF' };
  }
  const hexMatches = val.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g) ?? [];
  if (val.startsWith('linear-gradient(') && hexMatches.length >= 2) {
    const angleMatch = val.match(/(-?\d+(?:\.\d+)?)deg/i);
    const angle = angleMatch ? parseFloat(angleMatch[1]) : 135;
    const stops: GradientStop[] = hexMatches.map((col, idx) => ({
      offset: hexMatches.length === 1 ? 0 : idx / (hexMatches.length - 1),
      color: col,
    }));
    return {
      type: 'linear',
      angle,
      color: stops[0].color,
      secondaryColor: stops[stops.length - 1].color,
      stops,
      opacity: 1,
    };
  }
  if (val.startsWith('radial-gradient(') && hexMatches.length >= 2) {
    const stops: GradientStop[] = hexMatches.map((col, idx) => ({
      offset: hexMatches.length === 1 ? 0 : idx / (hexMatches.length - 1),
      color: col,
    }));
    return {
      type: 'radial',
      color: stops[0].color,
      secondaryColor: stops[stops.length - 1].color,
      stops,
      radialCenterX: 0.5,
      radialCenterY: 0.5,
      radialRadius: 0.9,
      opacity: 1,
    };
  }
  return { type: 'solid', color: val, opacity: 1 };
}

interface ColorWheelPickerProps {
  value: FillStyle;
  allowNone?: boolean;
  allowGradient?: boolean;
  recentColors?: string[];
  favoriteColors?: string[];
  customPalettes?: CustomColorPalette[];
  onChange: (next: FillStyle) => void;
  onAddFavoriteColor?: (hex: string) => void;
  onRecordRecentColor?: (hex: string) => void;
  onSaveCustomPalettes?: (palettes: CustomColorPalette[]) => void;
  onActivateEyedropper?: () => void;
}

export const ColorWheelPicker: React.FC<ColorWheelPickerProps> = ({
  value,
  allowNone = true,
  allowGradient = true,
  recentColors = [],
  favoriteColors = [],
  customPalettes = [],
  onChange,
  onAddFavoriteColor,
  onRecordRecentColor,
  onSaveCustomPalettes,
  onActivateEyedropper,
}) => {
  const stops: GradientStop[] = useMemo(() => {
    if (value.stops && value.stops.length >= 2) return value.stops;
    return [
      { offset: 0, color: value.color || '#6D28D9' },
      { offset: 1, color: value.secondaryColor || '#C4B5FD' },
    ];
  }, [value.stops, value.color, value.secondaryColor]);

  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const safeStopIdx = Math.min(activeStopIdx, stops.length - 1);
  const isGradient = allowGradient && (value.type === 'linear' || value.type === 'radial');
  const activeHex = isGradient
    ? stops[safeStopIdx]?.color || value.color || '#6D28D9'
    : value.color || '#6D28D9';

  const rgb = hexToRgb(activeHex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);

  const [hexDraft, setHexDraft] = useState(activeHex);
  const [copiedFlag, setCopiedFlag] = useState(false);
  const [newPaletteName, setNewPaletteName] = useState('');
  const [showNewPaletteInput, setShowNewPaletteInput] = useState(false);

  const wheelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const svCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingWheelRef = useRef(false);
  const isDraggingSvRef = useRef(false);

  useEffect(() => {
    setHexDraft(activeHex);
  }, [activeHex]);

  // Draw Hue/Saturation circular wheel
  useEffect(() => {
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const radius = size / 2;
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - radius;
        const dy = y - radius;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * size + x) * 4;
        if (dist <= radius) {
          const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          const sat = (dist / radius) * 100;
          const c = hslToRgb(angle, sat, 50);
          data[idx] = c.r;
          data[idx + 1] = c.g;
          data[idx + 2] = c.b;
          data[idx + 3] = 255;
        } else {
          data[idx + 3] = 0;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, []);

  // Draw 2D Saturation / Value square for current hue
  useEffect(() => {
    const canvas = svCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const pureRgb = hslToRgb(hsv.h, 100, 50);
    ctx.fillStyle = `rgb(${pureRgb.r}, ${pureRgb.g}, ${pureRgb.b})`;
    ctx.fillRect(0, 0, w, h);

    const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
    whiteGrad.addColorStop(0, 'rgba(255,255,255,1)');
    whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(0, 0, w, h);

    const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
    blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
    blackGrad.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(0, 0, w, h);
  }, [hsv.h]);

  const applyNewColor = (hex: string, commitRecent = false) => {
    const cleanHex = hex.toUpperCase();
    if (value.type === 'none') {
      onChange({ ...value, type: 'solid', color: cleanHex });
    } else if (isGradient) {
      const nextStops = stops.map((s, idx) =>
        idx === safeStopIdx ? { ...s, color: cleanHex } : s
      );
      onChange({
        ...value,
        color: nextStops[0]?.color || cleanHex,
        secondaryColor: nextStops[nextStops.length - 1]?.color || cleanHex,
        stops: nextStops,
      });
    } else {
      onChange({ ...value, color: cleanHex });
    }
    if (commitRecent && onRecordRecentColor) {
      onRecordRecentColor(cleanHex);
    }
  };

  const pickFromWheelPointer = (clientX: number, clientY: number, commit = false) => {
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = clientX - (rect.left + radius);
    const dy = clientY - (rect.top + radius);
    const dist = Math.min(radius, Math.sqrt(dx * dx + dy * dy));
    const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    const sat = (dist / radius) * 100;
    const nextRgb = hslToRgb(angle, sat, hsl.l === 0 || hsl.l === 100 ? 50 : hsl.l);
    applyNewColor(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b), commit);
  };

  const pickFromSvPointer = (clientX: number, clientY: number, commit = false) => {
    const canvas = svCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
    const nextRgb = hsvToRgb(hsv.h, s, v);
    applyNewColor(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b), commit);
  };

  const handleCopyHex = async () => {
    try {
      await navigator.clipboard.writeText(activeHex);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 1400);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePasteHex = async () => {
    try {
      const txt = (await navigator.clipboard.readText()).trim();
      const match = txt.match(/#?[0-9A-Fa-f]{6}/);
      if (match) {
        const normalized = match[0].startsWith('#') ? match[0] : `#${match[0]}`;
        applyNewColor(normalized.toUpperCase(), true);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const wheelSize = 112;
  const markerRadius = (hsl.s / 100) * (wheelSize / 2);
  const markerAngleRad = (hsl.h * Math.PI) / 180;
  const markerX = wheelSize / 2 + Math.cos(markerAngleRad) * markerRadius;
  const markerY = wheelSize / 2 + Math.sin(markerAngleRad) * markerRadius;

  const svSize = 112;
  const svX = (hsv.s / 100) * svSize;
  const svY = (1 - hsv.v / 100) * svSize;

  const gradientCss = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.offset - b.offset);
    return `linear-gradient(90deg, ${sorted
      .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
      .join(', ')})`;
  }, [stops]);

  return (
    <div className="space-y-3 text-xs">
      {/* Fill Mode Switch */}
      {(allowGradient || allowNone) && (
        <div
          className={`grid gap-1 p-1 rounded-xl bg-[#F5F3FF] dark:bg-[#121218] border border-[#EDE9FE] dark:border-[#252531] ${
            allowNone && allowGradient
              ? 'grid-cols-4'
              : allowGradient
                ? 'grid-cols-3'
                : 'grid-cols-2'
          }`}
        >
          {allowNone && (
            <button
              type="button"
              onClick={() => onChange({ ...value, type: 'none' })}
              className={`py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
                value.type === 'none'
                  ? 'layco-pill-active shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Ninguno
            </button>
          )}
          <button
            type="button"
            onClick={() => onChange({ ...value, type: 'solid' })}
            className={`py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
              value.type === 'solid'
                ? 'layco-pill-active shadow-xs'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Sólido
          </button>
          {allowGradient && (
            <>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    type: 'linear',
                    secondaryColor: value.secondaryColor || '#C4B5FD',
                    stops: value.stops && value.stops.length >= 2 ? value.stops : stops,
                    angle: value.angle ?? 90,
                  })
                }
                className={`py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
                  value.type === 'linear'
                    ? 'layco-pill-active shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Lineal
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    type: 'radial',
                    secondaryColor: value.secondaryColor || '#C4B5FD',
                    stops: value.stops && value.stops.length >= 2 ? value.stops : stops,
                    radialCenterX: value.radialCenterX ?? 0.5,
                    radialCenterY: value.radialCenterY ?? 0.5,
                    radialRadius: value.radialRadius ?? 0.9,
                  })
                }
                className={`py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
                  value.type === 'radial'
                    ? 'layco-pill-active shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Radial
              </button>
            </>
          )}
        </div>
      )}

      {/* Curated Preset Gradients */}
      {allowGradient && (
        <div className="space-y-1.5">
          <span className="text-[10px] font-semibold text-slate-600 dark:text-zinc-300 block">
            Degradados predeterminados
          </span>
          <div className="grid grid-cols-5 gap-1.5">
            {PRESET_GRADIENTS.map((gp) => {
              const gpCss = `linear-gradient(${gp.angle}deg, ${gp.stops
                .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
                .join(', ')})`;
              return (
                <button
                  key={gp.id}
                  type="button"
                  title={gp.name}
                  onClick={() =>
                    onChange({
                      type: gp.type,
                      angle: gp.angle,
                      color: gp.stops[0].color,
                      secondaryColor: gp.stops[gp.stops.length - 1].color,
                      stops: gp.stops,
                      opacity: value.opacity ?? 1,
                    })
                  }
                  className="h-5 rounded-md border border-slate-300/70 dark:border-[#2C2C3A] hover:scale-105 transition-transform cursor-pointer shadow-2xs"
                  style={{ background: gpCss }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-stop Gradient Controls */}
      {isGradient && (
        <div className="p-2.5 rounded-xl border border-[#EDE9FE] dark:border-[#252531] bg-[#FAF9FE] dark:bg-[#121218] space-y-2">
          <div
            className="h-4 w-full rounded-full border border-slate-200 dark:border-[#2C2C3A]"
            style={{ background: gradientCss }}
          />
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1 flex-wrap">
              {stops.map((st, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveStopIdx(idx)}
                  className={`h-6 px-1.5 rounded-md border text-[10px] font-mono inline-flex items-center gap-1 cursor-pointer ${
                    safeStopIdx === idx
                      ? 'layco-pill-active'
                      : 'border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-slate-700 dark:text-zinc-300'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-slate-300"
                    style={{ backgroundColor: st.color }}
                  />
                  <span>{Math.round(st.offset * 100)}%</span>
                </button>
              ))}
              {stops.length < 5 && (
                <button
                  type="button"
                  title="Añadir parada"
                  onClick={() => {
                    const nextStops = [
                      ...stops,
                      { offset: 0.5, color: activeHex },
                    ].sort((a, b) => a.offset - b.offset);
                    onChange({ ...value, stops: nextStops });
                    setActiveStopIdx(nextStops.findIndex((s) => s.offset === 0.5));
                  }}
                  className="h-6 w-6 rounded-md border border-dashed layco-accent-border layco-accent-text flex items-center justify-center cursor-pointer hover:opacity-80"
                >
                  <Plus className="w-3 h-3" />
                </button>
              )}
              {stops.length > 2 && (
                <button
                  type="button"
                  title="Eliminar parada activa"
                  onClick={() => {
                    const nextStops = stops.filter((_, i) => i !== safeStopIdx);
                    onChange({
                      ...value,
                      stops: nextStops,
                      color: nextStops[0].color,
                      secondaryColor: nextStops[nextStops.length - 1].color,
                    });
                    setActiveStopIdx(0);
                  }}
                  className="h-6 w-6 rounded-md text-red-500 hover:bg-red-500/10 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <label className="block">
            <div className="flex justify-between text-[10px] text-slate-500 dark:text-zinc-400">
              <span>Posición parada #{safeStopIdx + 1}</span>
              <span className="font-mono">
                {Math.round((stops[safeStopIdx]?.offset ?? 0) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round((stops[safeStopIdx]?.offset ?? 0) * 100)}
              onChange={(e) => {
                const offset = Number(e.target.value) / 100;
                const nextStops = stops.map((s, idx) =>
                  idx === safeStopIdx ? { ...s, offset } : s
                );
                onChange({ ...value, stops: nextStops });
              }}
              className="w-full cursor-pointer"
            />
          </label>

          {value.type === 'linear' ? (
            <label className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-zinc-400">
              <span>Ángulo del degradado</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={value.angle ?? 90}
                  onChange={(e) =>
                    onChange({ ...value, angle: Number(e.target.value) || 0 })
                  }
                  className="w-24 cursor-pointer"
                />
                <span className="font-mono w-8 text-right">{value.angle ?? 90}°</span>
              </div>
            </label>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <label>
                <span className="text-slate-500 dark:text-zinc-400">Centro X%</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={Math.round((value.radialCenterX ?? 0.5) * 100)}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      radialCenterX: clamp(Number(e.target.value) / 100, 0, 1),
                    })
                  }
                  className="mt-0.5 w-full h-6 px-1.5 rounded border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-slate-900 dark:text-white font-mono"
                />
              </label>
              <label>
                <span className="text-slate-500 dark:text-zinc-400">Centro Y%</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={Math.round((value.radialCenterY ?? 0.5) * 100)}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      radialCenterY: clamp(Number(e.target.value) / 100, 0, 1),
                    })
                  }
                  className="mt-0.5 w-full h-6 px-1.5 rounded border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-slate-900 dark:text-white font-mono"
                />
              </label>
              <label>
                <span className="text-slate-500 dark:text-zinc-400">Radio%</span>
                <input
                  type="number"
                  min="15"
                  max="160"
                  value={Math.round((value.radialRadius ?? 0.9) * 100)}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      radialRadius: clamp(Number(e.target.value) / 100, 0.15, 1.6),
                    })
                  }
                  className="mt-0.5 w-full h-6 px-1.5 rounded border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-slate-900 dark:text-white font-mono"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {/* Color Wheel + 2D S/V Square matching Reference 1 */}
      <div className="flex items-center justify-between gap-2.5">
        <div
          className="relative shrink-0 cursor-crosshair"
          style={{ width: wheelSize, height: wheelSize }}
        >
          <canvas
            ref={wheelCanvasRef}
            width={wheelSize}
            height={wheelSize}
            onPointerDown={(e) => {
              isDraggingWheelRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              pickFromWheelPointer(e.clientX, e.clientY, false);
            }}
            onPointerMove={(e) => {
              if (!isDraggingWheelRef.current) return;
              pickFromWheelPointer(e.clientX, e.clientY, false);
            }}
            onPointerUp={(e) => {
              if (!isDraggingWheelRef.current) return;
              isDraggingWheelRef.current = false;
              pickFromWheelPointer(e.clientX, e.clientY, true);
            }}
            className="rounded-full block shadow-inner ring-1 ring-slate-200 dark:ring-slate-700"
          />
          <div
            className="pointer-events-none absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow ring-1 ring-slate-900/40 -translate-x-1/2 -translate-y-1/2"
            style={{ left: markerX, top: markerY, backgroundColor: activeHex }}
          />
        </div>

        <div
          className="relative shrink-0 cursor-crosshair rounded-xl overflow-hidden ring-1 ring-slate-200 dark:ring-slate-700"
          style={{ width: svSize, height: svSize }}
        >
          <canvas
            ref={svCanvasRef}
            width={svSize}
            height={svSize}
            onPointerDown={(e) => {
              isDraggingSvRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              pickFromSvPointer(e.clientX, e.clientY, false);
            }}
            onPointerMove={(e) => {
              if (!isDraggingSvRef.current) return;
              pickFromSvPointer(e.clientX, e.clientY, false);
            }}
            onPointerUp={(e) => {
              if (!isDraggingSvRef.current) return;
              isDraggingSvRef.current = false;
              pickFromSvPointer(e.clientX, e.clientY, true);
            }}
            className="block"
          />
          <div
            className="pointer-events-none absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow ring-1 ring-slate-900/40 -translate-x-1/2 -translate-y-1/2"
            style={{ left: svX, top: svY, backgroundColor: activeHex }}
          />
        </div>
      </div>

      {/* Rainbow Hue Bar + Checkerboard Opacity Bar */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min="0"
            max="359"
            value={hsv.h}
            onChange={(e) => {
              const nextRgb = hsvToRgb(Number(e.target.value), hsv.s || 80, hsv.v || 85);
              applyNewColor(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b));
            }}
            title="Matiz (Hue)"
            style={{
              background:
                'linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)',
            }}
            className="w-full h-2.5 rounded-full appearance-none cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 relative h-3 rounded-full layco-checkerboard overflow-hidden border border-slate-200 dark:border-slate-700">
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(to right, transparent, ${activeHex})`,
              }}
            />
            <input
              type="range"
              min="5"
              max="100"
              value={Math.round((value.opacity ?? 1) * 100)}
              onChange={(e) =>
                onChange({ ...value, opacity: Number(e.target.value) / 100 })
              }
              title="Opacidad"
              className="relative w-full h-full opacity-90 cursor-pointer bg-transparent"
            />
          </div>
          <span className="font-mono text-[10px] w-8 text-right text-slate-600 dark:text-slate-300">
            {Math.round((value.opacity ?? 1) * 100)}%
          </span>
        </div>
      </div>

      {/* HEX / RGB / HSL table + Eyedropper & Copy/Paste */}
      {onActivateEyedropper && (
        <button
          type="button"
          onClick={onActivateEyedropper}
          className="w-full h-7 px-2.5 rounded-lg border layco-accent-border layco-accent-soft-bg layco-accent-text hover:opacity-90 font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-opacity"
        >
          <Pipette className="w-3.5 h-3.5" />
          <span>Activar cuentagotas</span>
        </button>
      )}

      <div className="rounded-xl border border-[#EDE9FE] dark:border-[#252531] overflow-hidden divide-y divide-[#EDE9FE] dark:divide-[#252531] bg-white dark:bg-[#0B0B0F]">
        <div className="flex items-center px-2.5 py-1.5 gap-2">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 w-8">HEX</span>
          <span
            className="w-4 h-4 rounded border border-slate-300 dark:border-[#2C2C3A] shrink-0"
            style={{ backgroundColor: activeHex }}
          />
          <input
            type="text"
            value={hexDraft}
            onChange={(e) => {
              const v = e.target.value;
              setHexDraft(v);
              if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
                applyNewColor(v.toUpperCase(), true);
              }
            }}
            className="flex-1 min-w-0 font-mono text-[11px] bg-transparent focus:outline-none text-slate-800 dark:text-zinc-100"
          />
          <button
            type="button"
            onClick={handleCopyHex}
            title="Copiar HEX"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#191922] text-slate-500 dark:text-zinc-400 cursor-pointer"
          >
            {copiedFlag ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handlePasteHex}
            title="Pegar color del portapapeles"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#191922] text-slate-500 dark:text-zinc-400 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center px-2.5 py-1.5 gap-1.5">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 w-8">RGB</span>
          {(['r', 'g', 'b'] as const).map((chan) => (
            <input
              key={chan}
              type="number"
              min={0}
              max={255}
              value={rgb[chan]}
              onChange={(e) => {
                const val = clamp(Number(e.target.value) || 0, 0, 255);
                const nextRgb = { ...rgb, [chan]: val };
                applyNewColor(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b), true);
              }}
              className="w-full h-5 px-1 rounded bg-slate-50 dark:bg-[#121218] text-slate-800 dark:text-zinc-100 font-mono text-[10px] text-center"
            />
          ))}
        </div>

        <div className="flex items-center px-2.5 py-1.5 gap-1.5">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 w-8">HSL</span>
          <input
            type="number"
            min={0}
            max={360}
            value={hsl.h}
            onChange={(e) => {
              const nextRgb = hslToRgb(Number(e.target.value) || 0, hsl.s, hsl.l);
              applyNewColor(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b), true);
            }}
            className="w-full h-5 px-1 rounded bg-slate-50 dark:bg-[#121218] text-slate-800 dark:text-zinc-100 font-mono text-[10px] text-center"
          />
          <input
            type="number"
            min={0}
            max={100}
            value={hsl.s}
            onChange={(e) => {
              const nextRgb = hslToRgb(hsl.h, clamp(Number(e.target.value) || 0, 0, 100), hsl.l);
              applyNewColor(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b), true);
            }}
            className="w-full h-5 px-1 rounded bg-slate-50 dark:bg-[#121218] text-slate-800 dark:text-zinc-100 font-mono text-[10px] text-center"
          />
          <input
            type="number"
            min={0}
            max={100}
            value={hsl.l}
            onChange={(e) => {
              const nextRgb = hslToRgb(hsl.h, hsl.s, clamp(Number(e.target.value) || 0, 0, 100));
              applyNewColor(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b), true);
            }}
            className="w-full h-5 px-1 rounded bg-slate-50 dark:bg-[#121218] text-slate-800 dark:text-zinc-100 font-mono text-[10px] text-center"
          />
        </div>
      </div>

      {/* Multi-Tone Preset Swatches Matrix */}
      <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-[#252531]">
        <span className="text-[10px] font-semibold text-slate-600 dark:text-zinc-300 block">
          Paleta rápida de tonos predeterminados
        </span>
        <div className="space-y-1">
          {/* Grayscale row */}
          <div className="grid grid-cols-7 gap-1">
            {['#FFFFFF', '#E2E8F0', '#94A3B8', '#64748B', '#334155', '#0F172A', '#000000'].map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                onClick={() => applyNewColor(hex, true)}
                className={`h-4 rounded border transition-transform hover:scale-110 cursor-pointer ${
                  activeHex.toUpperCase() === hex.toUpperCase()
                    ? 'ring-2 ring-[var(--layco-accent)] border-white z-10'
                    : 'border-slate-300 dark:border-[#2C2C3A]'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          {/* Spectrum matrix: 8 hue columns x 5 tones */}
          <div className="grid grid-cols-8 gap-1">
            {[
              ['#FEE2E2', '#FCA5A5', '#EF4444', '#DC2626', '#991B1B'],
              ['#FFEDD5', '#FDBA74', '#F97316', '#EA580C', '#9A3412'],
              ['#FEF3C7', '#FCD34D', '#F59E0B', '#D97706', '#92400E'],
              ['#DCFCE7', '#86EFAC', '#22C55E', '#16A34A', '#166534'],
              ['#CCFBF1', '#5EEAD4', '#14B8A6', '#0D9488', '#115E59'],
              ['#DBEAFE', '#93C5FD', '#3B82F6', '#2563EB', '#1E40AF'],
              ['#EDE9FE', '#C4B5FD', '#8B5CF6', '#6D28D9', '#4C1D95'],
              ['#FCE7F3', '#F472B6', '#EC4899', '#DB2777', '#9D174D'],
            ].map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-1">
                {col.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    title={hex}
                    onClick={() => applyNewColor(hex, true)}
                    className={`h-3.5 rounded border transition-transform hover:scale-115 cursor-pointer ${
                      activeHex.toUpperCase() === hex.toUpperCase()
                        ? 'ring-2 ring-[var(--layco-accent)] border-white z-10'
                        : 'border-slate-200/80 dark:border-[#252531]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent & Favorite Colors */}
      <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-[#252531]">
        <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 dark:text-zinc-300">
          <span>Colores recientes y favoritos</span>
          {onAddFavoriteColor && (
            <button
              type="button"
              onClick={() => onAddFavoriteColor(activeHex)}
              title="Guardar color en favoritos"
              className="p-1 rounded hover:bg-[#F5F3FF] dark:hover:bg-[#191922] layco-accent-text cursor-pointer"
            >
              <Star className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Array.from(new Set([...favoriteColors, ...recentColors]))
            .slice(0, 12)
            .map((swatch) => (
              <button
                key={swatch}
                type="button"
                title={swatch}
                onClick={() => applyNewColor(swatch, true)}
                className={`w-5 h-5 rounded-md border cursor-pointer transition-transform hover:scale-110 ${
                  activeHex.toUpperCase() === swatch.toUpperCase()
                    ? 'ring-2 ring-[var(--layco-accent)] border-white'
                    : 'border-slate-300 dark:border-[#2C2C3A]'
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
        </div>
      </div>

      {/* Custom Palettes */}
      {onSaveCustomPalettes && (
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#252531]">
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 dark:text-zinc-300">
            <span>Paletas guardadas ({customPalettes.length})</span>
            <button
              type="button"
              onClick={() => setShowNewPaletteInput((v) => !v)}
              className="inline-flex items-center gap-0.5 layco-accent-text hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Nueva</span>
            </button>
          </div>

          {showNewPaletteInput && (
            <div className="flex gap-1">
              <input
                type="text"
                placeholder="Nombre paleta..."
                value={newPaletteName}
                onChange={(e) => setNewPaletteName(e.target.value)}
                className="flex-1 h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-[11px] dark:text-zinc-100"
              />
              <button
                type="button"
                onClick={() => {
                  const name = newPaletteName.trim() || `Paleta ${customPalettes.length + 1}`;
                  const created: CustomColorPalette = {
                    id: crypto.randomUUID(),
                    name,
                    colors: [activeHex, '#6D28D9', '#EDE9FE'],
                  };
                  onSaveCustomPalettes([created, ...customPalettes]);
                  setNewPaletteName('');
                  setShowNewPaletteInput(false);
                }}
                className="h-7 px-2.5 rounded-lg layco-accent-btn text-[10px] font-semibold cursor-pointer"
              >
                Crear
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            {customPalettes.map((pal) => (
              <div
                key={pal.id}
                className="p-2 rounded-xl border border-[#EDE9FE] dark:border-[#252531] bg-[#FAF9FE] dark:bg-[#121218] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="font-semibold text-slate-700 dark:text-zinc-200 truncate">
                    {pal.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Añadir color actual a esta paleta"
                      onClick={() => {
                        if (pal.colors.includes(activeHex)) return;
                        onSaveCustomPalettes(
                          customPalettes.map((p) =>
                            p.id === pal.id
                              ? { ...p, colors: [...p.colors, activeHex].slice(0, 12) }
                              : p
                          )
                        );
                      }}
                      className="p-0.5 rounded hover:bg-[#191922] layco-accent-text cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title="Eliminar paleta"
                      onClick={() =>
                        onSaveCustomPalettes(customPalettes.filter((p) => p.id !== pal.id))
                      }
                      className="p-0.5 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {pal.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      title={c}
                      onClick={() => applyNewColor(c, true)}
                      className="w-4 h-4 rounded border border-slate-300 dark:border-[#2C2C3A] cursor-pointer hover:scale-110 transition-transform"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
