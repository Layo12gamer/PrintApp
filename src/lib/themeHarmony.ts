/**
 * Hue-aware theme harmony utilities.
 * Ensures yellow stays crisp gold (never muddy brown), orange stays vibrant (never murky black),
 * and dark/light panels, borders, and button foregrounds always maintain clear contrast.
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number; // 0-360
  s: number; // 0-100
  l: number; // 0-100
}

export function normalizeHex(hex: string, fallback = '#6D28D9'): string {
  const raw = (hex || '').trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw}`.toUpperCase();
  }
  return fallback.toUpperCase();
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex);
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: HslColor): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;

  if (hh < 60) {
    rn = c;
    gn = x;
  } else if (hh < 120) {
    rn = x;
    gn = c;
  } else if (hh < 180) {
    gn = c;
    bn = x;
  } else if (hh < 240) {
    gn = x;
    bn = c;
  } else if (hh < 300) {
    rn = x;
    bn = c;
  } else {
    rn = c;
    bn = x;
  }

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rn)}${toHex(gn)}${toHex(bn)}`.toUpperCase();
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * Returns crisp dark ink (#111118) for bright colors like yellow/lime/cyan/light orange,
 * and crisp white (#FFFFFF) for rich/deep colors.
 */
export function getReadableOnColor(hex: string): string {
  const lum = relativeLuminance(hex);
  return lum > 0.36 ? '#111218' : '#FFFFFF';
}

export interface DerivedThemeCssVars {
  accent: string;
  accent2: string;
  accentOn: string;
  accentText: string;
  accentSoft: string;
  accentBorder: string;
  accentRing: string;
  accentGlow: string;
  btnBg: string;
  btnOn: string;
  btnGlow: string;
  bgFrom: string;
  bgTo: string;
  bgAlpha: string;
  panelBase: string;
  panelBottom: string;
  cardBase: string;
  cardBottom: string;
  neutralTop: string;
  neutralBottom: string;
  neutralHoverTop: string;
  neutralHoverBottom: string;
  neutralBorder: string;
  neutralText: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  border: string;
  panelBorder: string;
  cardBorder: string;
  scrollThumb: string;
}

export type BaseThemePresetId =
  | 'diurno'
  | 'obsidian'
  | 'papel'
  | 'pizarra'
  | 'bosque'
  | 'medianoche';

export interface BaseThemeMeta {
  id: BaseThemePresetId;
  label: string;
  description: string;
  isDark: boolean;
  swatchBg: string;
  swatchSurface: string;
  swatchAccent: string;
  bgFrom: string;
  bgTo: string;
  panelBase: string;
  panelBottom: string;
  cardBase: string;
  cardBottom: string;
  borderHex: string;
}

export const BASE_THEMES: BaseThemeMeta[] = [
  {
    id: 'diurno',
    label: 'Diurno',
    description: 'Blanco limpio y luminoso para trabajar con luz natural.',
    isDark: false,
    swatchBg: '#F4F6FA',
    swatchSurface: '#FFFFFF',
    swatchAccent: '#4F46E5',
    bgFrom: '#F7F8FC',
    bgTo: '#EAEEF7',
    panelBase: '#FFFFFF',
    panelBottom: '#F5F7FB',
    cardBase: '#FFFFFF',
    cardBottom: '#FAFBFD',
    borderHex: '#DFE4EE',
  },
  {
    id: 'papel',
    label: 'Papel',
    description: 'Crema editorial cálido, cómodo para lectura e impresión.',
    isDark: false,
    swatchBg: '#F5F0E6',
    swatchSurface: '#FCF9F2',
    swatchAccent: '#8B5E3C',
    bgFrom: '#F7F3EA',
    bgTo: '#EBE2D2',
    panelBase: '#FCF9F2',
    panelBottom: '#F3EDE1',
    cardBase: '#FFFCF6',
    cardBottom: '#F6F1E6',
    borderHex: '#DED5C5',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    description: 'Oscuro profundo con matiz sutil violeta para largas sesiones.',
    isDark: true,
    swatchBg: '#09070F',
    swatchSurface: '#151220',
    swatchAccent: '#7C3AED',
    bgFrom: '#07050D',
    bgTo: '#241242',
    panelBase: '#12101B',
    panelBottom: '#0B0912',
    cardBase: '#161322',
    cardBottom: '#100D18',
    borderHex: '#352E4A',
  },
  {
    id: 'pizarra',
    label: 'Pizarra',
    description: 'Gris azulado arquitectónico, serio y equilibrado.',
    isDark: true,
    swatchBg: '#0F141B',
    swatchSurface: '#1A222D',
    swatchAccent: '#3B82F6',
    bgFrom: '#0E131A',
    bgTo: '#1A2535',
    panelBase: '#141B24',
    panelBottom: '#0F151D',
    cardBase: '#19222D',
    cardBottom: '#131A23',
    borderHex: '#2A384A',
  },
  {
    id: 'bosque',
    label: 'Bosque',
    description: 'Verde pino oscuro y sereno con alto descanso visual.',
    isDark: true,
    swatchBg: '#0B1411',
    swatchSurface: '#14221D',
    swatchAccent: '#10B981',
    bgFrom: '#09120F',
    bgTo: '#122A22',
    panelBase: '#101C18',
    panelBottom: '#0B1411',
    cardBase: '#14231E',
    cardBottom: '#0F1B17',
    borderHex: '#223B32',
  },
  {
    id: 'medianoche',
    label: 'Medianoche',
    description: 'Negro puro tipo OLED con bordes nítidos y cero distracción.',
    isDark: true,
    swatchBg: '#030304',
    swatchSurface: '#111114',
    swatchAccent: '#E4E4E7',
    bgFrom: '#020203',
    bgTo: '#121216',
    panelBase: '#0A0A0D',
    panelBottom: '#050507',
    cardBase: '#101014',
    cardBottom: '#0B0B0E',
    borderHex: '#24242B',
  },
];

export function resolveBaseThemeMeta(
  baseTheme?: BaseThemePresetId,
  themeMode?: 'light' | 'dark'
): BaseThemeMeta {
  const found = baseTheme ? BASE_THEMES.find((t) => t.id === baseTheme) : undefined;
  if (found) return found;
  return BASE_THEMES.find((t) => t.id === (themeMode === 'dark' ? 'obsidian' : 'diurno'))!;
}

export function deriveThemeVars(params: {
  isDark: boolean;
  baseTheme?: BaseThemePresetId;
  accentColor: string;
  accentGradientTo: string;
  accentType: 'solid' | 'gradient';
  buttonColorMode?: 'follow-accent' | 'custom';
  buttonColorType?: 'solid' | 'gradient';
  buttonColor?: string;
  buttonColorTo?: string;
  bgPreset: string;
  customBgFrom?: string;
  customBgTo?: string;
  bgIntensity: number;
}): DerivedThemeCssVars {
  const { accentType, bgPreset, bgIntensity } = params;
  const baseMeta = resolveBaseThemeMeta(params.baseTheme, params.isDark ? 'dark' : 'light');
  const isDark = baseMeta.isDark;
  const accent = normalizeHex(params.accentColor, baseMeta.swatchAccent);
  const accent2 =
    accentType === 'gradient'
      ? normalizeHex(params.accentGradientTo || accent, accent)
      : accent;

  const accentHsl = rgbToHsl(hexToRgb(accent));
  const avgLum =
    accentType === 'gradient'
      ? (relativeLuminance(accent) + relativeLuminance(accent2)) / 2
      : relativeLuminance(accent);

  // Independent button color (separate from background & general accent when custom)
  const useCustomBtn = params.buttonColorMode === 'custom';
  const btnType = useCustomBtn ? params.buttonColorType || 'gradient' : accentType;
  const btnC1 = useCustomBtn ? normalizeHex(params.buttonColor || accent, accent) : accent;
  const btnC2 = useCustomBtn
    ? btnType === 'gradient'
      ? normalizeHex(params.buttonColorTo || btnC1, btnC1)
      : btnC1
    : accent2;
  const btnHsl = rgbToHsl(hexToRgb(btnC1));
  const btnAvgLum =
    btnType === 'gradient'
      ? (relativeLuminance(btnC1) + relativeLuminance(btnC2)) / 2
      : relativeLuminance(btnC1);
  const btnBg =
    btnType === 'gradient'
      ? `linear-gradient(135deg, ${btnC1}, ${btnC2})`
      : btnC1;
  const btnOn = btnAvgLum > 0.34 ? '#111218' : '#FFFFFF';
  const btnIsYellow = btnHsl.h >= 38 && btnHsl.h <= 68;
  const btnGlow = hexToRgba(btnC1, btnIsYellow ? 0.34 : 0.44);

  const isWarmHue = accentHsl.h >= 12 && accentHsl.h <= 68;
  const isYellowHue = accentHsl.h >= 38 && accentHsl.h <= 68;
  const isOrangeHue = accentHsl.h >= 12 && accentHsl.h < 38;
  const isLowSat = accentHsl.s < 14;

  // Choose foreground ink on accent buttons using average gradient luminance
  const accentOn = avgLum > 0.34 ? '#111218' : '#FFFFFF';

  // Derive vivid, legible accent text that NEVER turns yellow into mud or orange into black
  let accentText: string;
  if (isDark) {
    if (isLowSat) {
      accentText = '#F1F2F6';
    } else if (isYellowHue) {
      accentText = hslToHex({ h: accentHsl.h, s: Math.min(96, Math.max(76, accentHsl.s)), l: 68 });
    } else if (isOrangeHue) {
      accentText = hslToHex({ h: accentHsl.h, s: Math.min(95, Math.max(78, accentHsl.s)), l: 69 });
    } else {
      accentText = hslToHex({ h: accentHsl.h, s: Math.min(88, Math.max(58, accentHsl.s)), l: 78 });
    }
  } else {
    if (isLowSat) {
      accentText = '#1E2430';
    } else if (isYellowHue) {
      // Rich crisp golden amber — legible on light surfaces, never dull brown-grey
      accentText = hslToHex({ h: Math.max(36, accentHsl.h - 10), s: 94, l: 33 });
    } else if (isOrangeHue) {
      accentText = hslToHex({ h: accentHsl.h, s: 92, l: 38 });
    } else {
      accentText = hslToHex({ h: accentHsl.h, s: Math.min(88, Math.max(55, accentHsl.s)), l: 36 });
    }
  }

  // Ambient background gradient presets
  const presetMapDark: Record<string, [string, string]> = {
    'obsidian-purple': ['#07050D', '#291152'],
    'midnight-indigo': ['#060812', '#172554'],
    'deep-cyan': ['#050C12', '#0E3A4A'],
    'graphite-neutral': ['#0A0A0E', '#1F212B'],
    'emerald-night': ['#050F0B', '#0F3D2E'],
    'follow-accent': [
      isLowSat
        ? '#0A0A0E'
        : hslToHex({ h: accentHsl.h, s: isWarmHue ? 20 : 28, l: 4.5 }),
      isLowSat
        ? '#262834'
        : isYellowHue
          ? hslToHex({ h: 46, s: 80, l: 24 }) // Rich warm gold-obsidian, never muddy earth
          : isOrangeHue
            ? hslToHex({ h: 24, s: 82, l: 24 }) // Vibrant ember-tangerine glow, never murky black
            : hslToHex({ h: accentHsl.h, s: Math.min(72, Math.max(40, accentHsl.s)), l: 23 }),
    ],
    custom: [
      normalizeHex(params.customBgFrom || '#07050D', '#07050D'),
      normalizeHex(params.customBgTo || '#291152', '#291152'),
    ],
  };

  const presetMapLight: Record<string, [string, string]> = {
    'obsidian-purple': ['#F8F6FD', '#E7DDFB'],
    'midnight-indigo': ['#F5F7FE', '#DCE6FD'],
    'deep-cyan': ['#F2FAFC', '#D6EFF5'],
    'graphite-neutral': ['#F7F7FA', '#E5E7EE'],
    'emerald-night': ['#F3FAF7', '#D6F0E4'],
    'follow-accent': [
      isLowSat
        ? '#F8F8FA'
        : hslToHex({ h: accentHsl.h, s: isWarmHue ? 65 : 42, l: 97 }),
      isLowSat
        ? '#E6E7EE'
        : hslToHex({ h: accentHsl.h, s: isYellowHue ? 86 : isOrangeHue ? 82 : 68, l: isYellowHue ? 86 : 89 }),
    ],
    custom: [
      normalizeHex(params.customBgFrom || '#F8F6FD', '#F8F6FD'),
      normalizeHex(params.customBgTo || '#E7DDFB', '#E7DDFB'),
    ],
  };

  const isDefaultBg =
    !bgPreset ||
    bgPreset === (isDark ? 'obsidian-purple' : 'obsidian-purple');

  const [bgFrom, bgTo] =
    params.baseTheme && isDefaultBg && bgPreset !== 'custom' && bgPreset !== 'follow-accent'
      ? [baseMeta.bgFrom, baseMeta.bgTo]
      : (isDark ? presetMapDark : presetMapLight)[bgPreset] || [baseMeta.bgFrom, baseMeta.bgTo];

  // CRITICAL: Derive neutral structural surfaces (panels, cards, buttons, borders)
  // from the active base theme / gradient hue so themes stay crisp and cohesive.
  const bgToHsl = rgbToHsl(hexToRgb(bgTo));
  const surfaceHue = bgToHsl.s < 8 ? accentHsl.h : bgToHsl.h;
  const surfaceIsNeutral = params.baseTheme === 'medianoche' || (bgToHsl.s < 10 && isLowSat);
  const darkSat = surfaceIsNeutral ? 3 : bgToHsl.h >= 12 && bgToHsl.h <= 68 ? 14 : 18;
  const lightSat = params.baseTheme === 'papel' ? 28 : surfaceIsNeutral ? 8 : bgToHsl.h >= 12 && bgToHsl.h <= 68 ? 24 : 20;

  if (isDark) {
    const useExactBase = Boolean(params.baseTheme && bgPreset !== 'custom' && bgPreset !== 'follow-accent');
    const panelBase = useExactBase ? baseMeta.panelBase : hslToHex({ h: surfaceHue, s: darkSat, l: 9.5 });
    const panelBottom = useExactBase ? baseMeta.panelBottom : hslToHex({ h: surfaceHue, s: Math.min(22, darkSat + 3), l: 6.5 });
    const cardBase = useExactBase ? baseMeta.cardBase : hslToHex({ h: surfaceHue, s: darkSat, l: 11.5 });
    const cardBottom = useExactBase ? baseMeta.cardBottom : hslToHex({ h: surfaceHue, s: Math.min(20, darkSat + 2), l: 8.5 });
    const neutralTop = hslToHex({ h: surfaceHue, s: darkSat, l: params.baseTheme === 'medianoche' ? 12 : 16 });
    const neutralBottom = hslToHex({ h: surfaceHue, s: darkSat, l: params.baseTheme === 'medianoche' ? 8 : 11.5 });
    const neutralHoverTop = hslToHex({ h: surfaceHue, s: Math.min(26, darkSat + 6), l: params.baseTheme === 'medianoche' ? 16 : 21 });
    const neutralHoverBottom = hslToHex({ h: surfaceHue, s: darkSat, l: params.baseTheme === 'medianoche' ? 11 : 15 });
    const borderRgb = hslToHex({ h: surfaceHue, s: Math.min(34, darkSat + 16), l: 78 });
    const neutralText = surfaceIsNeutral ? '#F3F4F6' : hslToHex({ h: surfaceHue, s: 22, l: 94 });
    const scrollThumb = hslToHex({ h: surfaceHue, s: Math.min(30, darkSat + 10), l: 26 });

    return {
      accent,
      accent2,
      accentOn,
      accentText,
      accentSoft: hexToRgba(accent, isYellowHue || isOrangeHue ? 0.16 : 0.2),
      accentBorder: hexToRgba(accent, isYellowHue || isOrangeHue ? 0.56 : 0.48),
      accentRing: hexToRgba(accent, 0.42),
      accentGlow: hexToRgba(accent, isYellowHue ? 0.36 : 0.46),
      btnBg,
      btnOn,
      btnGlow,
      bgFrom,
      bgTo,
      bgAlpha: String(Math.max(0, Math.min(1, bgIntensity))),
      panelBase,
      panelBottom,
      cardBase,
      cardBottom,
      neutralTop,
      neutralBottom,
      neutralHoverTop,
      neutralHoverBottom,
      neutralBorder: hexToRgba(borderRgb, 0.16),
      neutralText,
      surface: hslToHex({ h: surfaceHue, s: darkSat, l: 8 }),
      surfaceElevated: hslToHex({ h: surfaceHue, s: darkSat, l: 12.5 }),
      surfaceHover: hslToHex({ h: surfaceHue, s: darkSat + 4, l: 18 }),
      border: hexToRgba(borderRgb, 0.13),
      panelBorder: hexToRgba(borderRgb, 0.145),
      cardBorder: hexToRgba(borderRgb, 0.14),
      scrollThumb,
    };
  }

  // Light (Diurno / Papel) harmonious derivation
  const useExactLightBase = Boolean(params.baseTheme && bgPreset !== 'custom' && bgPreset !== 'follow-accent');
  const panelBase = useExactLightBase ? baseMeta.panelBase : hslToHex({ h: surfaceHue, s: lightSat, l: 99 });
  const panelBottom = useExactLightBase ? baseMeta.panelBottom : hslToHex({ h: surfaceHue, s: lightSat, l: 95.5 });
  const cardBase = useExactLightBase ? baseMeta.cardBase : '#FFFFFF';
  const cardBottom = useExactLightBase ? baseMeta.cardBottom : hslToHex({ h: surfaceHue, s: lightSat, l: 97.5 });
  const neutralTop = useExactLightBase ? baseMeta.cardBase : '#FFFFFF';
  const neutralBottom = useExactLightBase ? baseMeta.panelBottom : hslToHex({ h: surfaceHue, s: lightSat, l: 95 });
  const neutralHoverTop = useExactLightBase ? baseMeta.cardBase : hslToHex({ h: surfaceHue, s: lightSat, l: 98.5 });
  const neutralHoverBottom = useExactLightBase ? baseMeta.bgTo : hslToHex({ h: surfaceHue, s: Math.min(34, lightSat + 8), l: 92 });
  const neutralBorder = useExactLightBase ? baseMeta.borderHex : hslToHex({ h: surfaceHue, s: Math.min(26, lightSat + 2), l: 84 });
  const border = useExactLightBase ? baseMeta.borderHex : hslToHex({ h: surfaceHue, s: Math.min(22, lightSat), l: 87 });
  const scrollThumb = hslToHex({ h: surfaceHue, s: Math.min(24, lightSat + 2), l: 78 });

  return {
    accent,
    accent2,
    accentOn,
    accentText,
    accentSoft: hexToRgba(accent, isYellowHue ? 0.2 : isOrangeHue ? 0.15 : 0.13),
    accentBorder: hexToRgba(accent, isYellowHue ? 0.55 : 0.36),
    accentRing: hexToRgba(accent, 0.38),
    accentGlow: hexToRgba(accent, isYellowHue ? 0.32 : 0.42),
    btnBg,
    btnOn,
    btnGlow,
    bgFrom,
    bgTo,
    bgAlpha: String(Math.max(0, Math.min(1, bgIntensity))),
    panelBase,
    panelBottom,
    cardBase,
    cardBottom,
    neutralTop,
    neutralBottom,
    neutralHoverTop,
    neutralHoverBottom,
    neutralBorder,
    neutralText: '#1F2937',
    surface: '#FFFFFF',
    surfaceElevated: hslToHex({ h: surfaceHue, s: lightSat, l: 97.5 }),
    surfaceHover: hslToHex({ h: surfaceHue, s: lightSat, l: 93 }),
    border,
    panelBorder: border,
    cardBorder: border,
    scrollThumb,
  };
}
