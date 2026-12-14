import type {
  MarginsMm,
  PageDocument,
  PaperOrientation,
  PaperPresetId,
  UnitType,
} from '../types/print';

export interface PaperPresetDefinition {
  id: PaperPresetId;
  label: string;
  baseWidthMm: number;
  baseHeightMm: number;
  description: string;
}

export const PAPER_PRESETS: PaperPresetDefinition[] = [
  {
    id: 'A4',
    label: 'A4',
    baseWidthMm: 210,
    baseHeightMm: 297,
    description: '210 × 297 mm · Estándar ISO',
  },
  {
    id: 'Carta',
    label: 'Carta (Letter)',
    baseWidthMm: 215.9,
    baseHeightMm: 279.4,
    description: '215.9 × 279.4 mm · Estándar oficina',
  },
  {
    id: 'Oficio',
    label: 'Oficio',
    baseWidthMm: 216,
    baseHeightMm: 330,
    description: '216 × 330 mm · Folio / Oficio',
  },
  {
    id: 'Legal',
    label: 'Legal EE. UU.',
    baseWidthMm: 215.9,
    baseHeightMm: 355.6,
    description: '215.9 × 355.6 mm',
  },
  {
    id: 'A3',
    label: 'A3',
    baseWidthMm: 297,
    baseHeightMm: 420,
    description: '297 × 420 mm · Doble A4',
  },
  {
    id: 'Personalizado',
    label: 'Personalizado',
    baseWidthMm: 210,
    baseHeightMm: 297,
    description: 'Medidas definidas por el usuario',
  },
];

export const MM_PER_INCH = 25.4;
export const PT_PER_INCH = 72;
export const PT_PER_MM = PT_PER_INCH / MM_PER_INCH; // 2.834645669291339

// Internal Fabric.js scene resolution: 4 scene px per 1 mm (~101.6 DPI scene space)
export const SCENE_PX_PER_MM = 4;

export function mmToPt(mm: number): number {
  return mm * PT_PER_MM;
}

export function mmToScenePx(mm: number): number {
  return mm * SCENE_PX_PER_MM;
}

export function scenePxToMm(px: number): number {
  return px / SCENE_PX_PER_MM;
}

export function fromMm(mm: number, unit: UnitType): number {
  if (unit === 'cm') {
    return Number((mm / 10).toFixed(2));
  }
  return Number(mm.toFixed(1));
}

export function toMm(value: number, unit: UnitType): number {
  if (!Number.isFinite(value)) return 0;
  return unit === 'cm' ? value * 10 : value;
}

export function formatMeasure(mm: number, unit: UnitType): string {
  const converted = fromMm(mm, unit);
  return `${converted} ${unit}`;
}

export function getPaperDimensionsForPreset(
  preset: PaperPresetId,
  orientation: PaperOrientation,
  customWidthMm?: number,
  customHeightMm?: number
): { widthMm: number; heightMm: number } {
  const def = PAPER_PRESETS.find((p) => p.id === preset) ?? PAPER_PRESETS[0];
  const rawW =
    preset === 'Personalizado' && customWidthMm && customWidthMm > 0
      ? customWidthMm
      : def.baseWidthMm;
  const rawH =
    preset === 'Personalizado' && customHeightMm && customHeightMm > 0
      ? customHeightMm
      : def.baseHeightMm;

  const shortSide = Math.min(rawW, rawH);
  const longSide = Math.max(rawW, rawH);

  if (orientation === 'horizontal') {
    return { widthMm: longSide, heightMm: shortSide };
  }
  return { widthMm: shortSide, heightMm: longSide };
}

export function createUniformMargins(marginMm: number): MarginsMm {
  const clamped = Math.max(0, marginMm);
  return {
    top: clamped,
    right: clamped,
    bottom: clamped,
    left: clamped,
  };
}

export function createDefaultPage(
  index: number,
  options?: {
    preset?: PaperPresetId;
    orientation?: PaperOrientation;
    marginMm?: number;
    spacingMm?: number;
    customWidthMm?: number;
    customHeightMm?: number;
    enableDocumentWriting?: boolean;
  }
): PageDocument {
  const preset = options?.preset ?? 'A4';
  const orientation = options?.orientation ?? 'vertical';
  const dims = getPaperDimensionsForPreset(
    preset,
    orientation,
    options?.customWidthMm,
    options?.customHeightMm
  );
  const docWriting = options?.enableDocumentWriting ?? true;
  return {
    id: crypto.randomUUID(),
    title: `Página ${index}`,
    selectedForPrint: true,
    paperPreset: preset,
    orientation,
    widthMm: dims.widthMm,
    heightMm: dims.heightMm,
    marginsMm: createUniformMargins(options?.marginMm ?? 10),
    spacingMm: options?.spacingMm ?? 5,
    elements: [],
    documentContent: docWriting
      ? { enabled: true, html: '<p><br></p>' }
      : undefined,
  };
}
