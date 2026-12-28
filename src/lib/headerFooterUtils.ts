import type {
  HeaderFooterBandConfig,
  HeaderFooterSettings,
  PageDocument,
  PageNumberFormat,
  PageNumberPosition,
  PrintProject,
} from '../types/print';

export const DEFAULT_HEADER_BAND: HeaderFooterBandConfig = {
  enabled: true,
  text: '',
  align: 'left',
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSizePt: 9,
  bold: false,
  italic: false,
  color: '#000000',
  fillColor: 'transparent',
  borderEnabled: false,
  bottomBorderOnly: false,
  borderColor: '#000000',
  cornerRadiusMm: 0,
  shadowEnabled: false,
};

export const DEFAULT_FOOTER_BAND: HeaderFooterBandConfig = {
  enabled: true,
  text: '',
  align: 'left',
  fontFamily: 'Arial, Helvetica, sans-serif',
  fontSizePt: 9,
  bold: false,
  italic: false,
  color: '#000000',
  fillColor: 'transparent',
  borderEnabled: false,
  bottomBorderOnly: false,
  borderColor: '#000000',
  cornerRadiusMm: 0,
  shadowEnabled: false,
};

export const DEFAULT_HEADER_FOOTER_SETTINGS: HeaderFooterSettings = {
  enabled: false,
  headerPresetId: 'editorial-clean',
  header: { ...DEFAULT_HEADER_BAND },
  footer: { ...DEFAULT_FOOTER_BAND },
  showPageNumbers: true,
  pageNumberPosition: 'footer-right',
  allowDualPageNumber: false,
  secondaryPageNumberPosition: 'header-right',
  pageNumberFormat: 'pagina-n',
  differentFirstPage: false,
  firstPageHeaderText: '',
  firstPageFooterText: '',
  differentOddEven: false,
  evenHeaderText: '',
  evenFooterText: '',
};

export function normalizeHeaderFooterSettings(
  raw?: Partial<HeaderFooterSettings> | null
): HeaderFooterSettings {
  return {
    ...DEFAULT_HEADER_FOOTER_SETTINGS,
    ...(raw ?? {}),
    header: {
      ...DEFAULT_HEADER_BAND,
      ...(raw?.header ?? {}),
    },
    footer: {
      ...DEFAULT_FOOTER_BAND,
      ...(raw?.footer ?? {}),
    },
  };
}

export interface PageNumberFormatOption {
  id: PageNumberFormat;
  label: string;
  preview: string;
  category: 'Clásico' | 'Editorial' | 'Romano y Letras' | 'Simbólico';
}

export const PAGE_NUMBER_FORMAT_OPTIONS: PageNumberFormatOption[] = [
  // Clásico
  { id: 'simple', label: 'Simple (1)', preview: '1', category: 'Clásico' },
  { id: 'zero-padded-2', label: 'Dos dígitos (01)', preview: '01', category: 'Clásico' },
  { id: 'zero-padded-3', label: 'Tres dígitos (001)', preview: '001', category: 'Clásico' },
  { id: 'page-of-total', label: 'Barra (1 / 5)', preview: '1 / 5', category: 'Clásico' },
  { id: 'zero-of-total', label: 'Doble dígito (01 / 05)', preview: '01 / 05', category: 'Clásico' },
  { id: 'n-de-total', label: 'N de Total (1 de 5)', preview: '1 de 5', category: 'Clásico' },
  // Editorial
  { id: 'pagina-n', label: 'Página N', preview: 'Página 1', category: 'Editorial' },
  { id: 'pagina-n-de-total', label: 'Página N de M', preview: 'Página 1 de 5', category: 'Editorial' },
  { id: 'pag-n', label: 'Pág. N', preview: 'Pág. 1', category: 'Editorial' },
  { id: 'pag-n-de-total', label: 'Pág. N de M', preview: 'Pág. 1 de 5', category: 'Editorial' },
  { id: 'p-n', label: 'Abreviado P.', preview: 'P. 1', category: 'Editorial' },
  { id: 'p-n-slash', label: 'Abreviado P. N/M', preview: 'P. 1/5', category: 'Editorial' },
  { id: 'folio-n', label: 'Folio 001', preview: 'Folio 001', category: 'Editorial' },
  { id: 'folio-total', label: 'Folio N / M', preview: 'Folio 1 / 5', category: 'Editorial' },
  { id: 'hoja-n', label: 'Hoja N', preview: 'Hoja 1', category: 'Editorial' },
  { id: 'hoja-n-de-total', label: 'Hoja N de M', preview: 'Hoja 1 de 5', category: 'Editorial' },
  { id: 'ordinal-es', label: 'Ordinal (1.º)', preview: '1.º', category: 'Editorial' },
  // Romano y Letras
  { id: 'roman', label: 'Romano Mayús.', preview: 'I', category: 'Romano y Letras' },
  { id: 'roman-lower', label: 'Romano Minús.', preview: 'i', category: 'Romano y Letras' },
  { id: 'roman-of-total', label: 'Romano N / M', preview: 'I / V', category: 'Romano y Letras' },
  { id: 'roman-paren', label: 'Romano paréntesis', preview: '(I)', category: 'Romano y Letras' },
  { id: 'alpha-upper', label: 'Alfabético A, B, C', preview: 'A', category: 'Romano y Letras' },
  { id: 'alpha-lower', label: 'Alfabético a, b, c', preview: 'a', category: 'Romano y Letras' },
  // Simbólico
  { id: 'dashed', label: 'Guion corto', preview: '- 1 -', category: 'Simbólico' },
  { id: 'double-dash', label: 'Raya tipográfica', preview: '— 1 —', category: 'Simbólico' },
  { id: 'brackets', label: 'Corchetes', preview: '[ 1 ]', category: 'Simbólico' },
  { id: 'parens', label: 'Paréntesis', preview: '(1)', category: 'Simbólico' },
  { id: 'parens-total', label: 'Paréntesis total', preview: '(1/5)', category: 'Simbólico' },
  { id: 'braces', label: 'Llaves', preview: '{ 1 }', category: 'Simbólico' },
  { id: 'chevrons', label: 'Comillas angulares', preview: '« 1 »', category: 'Simbólico' },
  { id: 'arrows', label: 'Puntas editoriales', preview: '▸ 1 ◂', category: 'Simbólico' },
  { id: 'bullets', label: 'Puntos centrales', preview: '• 1 •', category: 'Simbólico' },
  { id: 'stars', label: 'Estrellas finas', preview: '✦ 1 ✦', category: 'Simbólico' },
  { id: 'pipe-total', label: 'Barra vertical', preview: '1 | 5', category: 'Simbólico' },
  { id: 'dot-suffix', label: 'Punto final', preview: '1.', category: 'Simbólico' },
  { id: 'hash-n', label: 'Numeral (#1)', preview: '#1', category: 'Simbólico' },
];

export interface HeaderStylePreset {
  id: string;
  name: string;
  description: string;
  previewBg: string;
  previewTextColor: string;
  previewBorderCss: string;
  header: Partial<HeaderFooterBandConfig>;
  footer: Partial<HeaderFooterBandConfig>;
  pageNumberPosition?: PageNumberPosition;
  pageNumberFormat?: PageNumberFormat;
}

export const HEADER_STYLE_PRESETS: HeaderStylePreset[] = [
  {
    id: 'editorial-clean',
    name: 'Editorial Limpio',
    description: 'Línea inferior negra sutil y tipografía clara',
    previewBg: 'transparent',
    previewTextColor: '#000000',
    previewBorderCss: '1px solid #000000',
    header: {
      enabled: true,
      align: 'left',
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePt: 9,
      bold: false,
      italic: false,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: true,
      bottomBorderOnly: true,
      borderColor: '#000000',
      cornerRadiusMm: 0,
      shadowEnabled: false,
    },
    footer: {
      enabled: true,
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSizePt: 9,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: false,
      bottomBorderOnly: false,
    },
    pageNumberPosition: 'footer-right',
    pageNumberFormat: 'pagina-n',
  },
  {
    id: 'executive-dark',
    name: 'Ejecutivo Negro',
    description: 'Barra sólida negra con texto blanco de alto contraste',
    previewBg: '#09090B',
    previewTextColor: '#FFFFFF',
    previewBorderCss: 'none',
    header: {
      enabled: true,
      align: 'left',
      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      fontSizePt: 9.5,
      bold: true,
      italic: false,
      color: '#FFFFFF',
      fillColor: '#09090B',
      borderEnabled: false,
      bottomBorderOnly: false,
      cornerRadiusMm: 1.5,
      shadowEnabled: false,
    },
    footer: {
      enabled: true,
      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      fontSizePt: 8.5,
      bold: false,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: true,
      bottomBorderOnly: true,
      borderColor: '#000000',
    },
    pageNumberPosition: 'footer-right',
    pageNumberFormat: 'pagina-n-de-total',
  },
  {
    id: 'minimal-line',
    name: 'Minimalista Fino',
    description: 'Sin fondo ni bordes, ideal para documentos limpios',
    previewBg: 'transparent',
    previewTextColor: '#000000',
    previewBorderCss: 'none',
    header: {
      enabled: true,
      align: 'left',
      fontFamily: '"DM Sans", system-ui, sans-serif',
      fontSizePt: 8.5,
      bold: false,
      italic: false,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: false,
      bottomBorderOnly: false,
      cornerRadiusMm: 0,
      shadowEnabled: false,
    },
    footer: {
      enabled: true,
      fontFamily: '"DM Sans", system-ui, sans-serif',
      fontSizePt: 8.5,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: false,
    },
    pageNumberPosition: 'footer-center',
    pageNumberFormat: 'double-dash',
  },
  {
    id: 'accent-violet',
    name: 'Banda Acento',
    description: 'Franja suave con filete inferior destacado',
    previewBg: '#F5F3FF',
    previewTextColor: '#4C1D95',
    previewBorderCss: '1.5px solid #6D28D9',
    header: {
      enabled: true,
      align: 'left',
      fontFamily: '"Montserrat", sans-serif',
      fontSizePt: 9,
      bold: true,
      italic: false,
      color: '#4C1D95',
      fillColor: '#F5F3FF',
      borderEnabled: true,
      bottomBorderOnly: true,
      borderColor: '#6D28D9',
      cornerRadiusMm: 1,
      shadowEnabled: false,
    },
    footer: {
      enabled: true,
      fontFamily: '"Montserrat", sans-serif',
      fontSizePt: 8.5,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: false,
    },
    pageNumberPosition: 'footer-right',
    pageNumberFormat: 'pag-n-de-total',
  },
  {
    id: 'classic-roman',
    name: 'Clásico Académico',
    description: 'Tipografía Serif cursiva centrada con romanos',
    previewBg: 'transparent',
    previewTextColor: '#000000',
    previewBorderCss: '1px solid #18181B',
    header: {
      enabled: true,
      align: 'center',
      fontFamily: '"Playfair Display", Georgia, serif',
      fontSizePt: 9.5,
      bold: false,
      italic: true,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: true,
      bottomBorderOnly: true,
      borderColor: '#000000',
      cornerRadiusMm: 0,
      shadowEnabled: false,
    },
    footer: {
      enabled: true,
      fontFamily: '"Playfair Display", Georgia, serif',
      fontSizePt: 9,
      italic: true,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: false,
    },
    pageNumberPosition: 'footer-center',
    pageNumberFormat: 'roman-paren',
  },
  {
    id: 'modern-mono',
    name: 'Técnico Folio',
    description: 'Monospace preciso con borde neutro y código Folio 001',
    previewBg: '#F4F4F5',
    previewTextColor: '#000000',
    previewBorderCss: '1px solid #52525B',
    header: {
      enabled: true,
      align: 'left',
      fontFamily: '"JetBrains Mono", monospace',
      fontSizePt: 8.5,
      bold: true,
      italic: false,
      color: '#000000',
      fillColor: '#F4F4F5',
      borderEnabled: true,
      bottomBorderOnly: false,
      borderColor: '#000000',
      cornerRadiusMm: 1,
      shadowEnabled: false,
    },
    footer: {
      enabled: true,
      fontFamily: '"JetBrains Mono", monospace',
      fontSizePt: 8,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: false,
    },
    pageNumberPosition: 'header-right',
    pageNumberFormat: 'folio-n',
  },
  {
    id: 'framed-pill',
    name: 'Tarjeta Flotante',
    description: 'Marco redondeado con sombra suave alrededor del título',
    previewBg: '#FFFFFF',
    previewTextColor: '#000000',
    previewBorderCss: '1px solid #000000',
    header: {
      enabled: true,
      align: 'center',
      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      fontSizePt: 9,
      bold: true,
      italic: false,
      color: '#000000',
      fillColor: '#FFFFFF',
      borderEnabled: true,
      bottomBorderOnly: false,
      borderColor: '#000000',
      cornerRadiusMm: 2.5,
      shadowEnabled: true,
    },
    footer: {
      enabled: true,
      fontFamily: '"DM Sans", system-ui, sans-serif',
      fontSizePt: 8.5,
      color: '#000000',
      fillColor: '#FFFFFF',
      borderEnabled: true,
      bottomBorderOnly: false,
      borderColor: '#CBD5E1',
      cornerRadiusMm: 2.5,
      shadowEnabled: false,
    },
    pageNumberPosition: 'footer-right',
    pageNumberFormat: 'brackets',
  },
  {
    id: 'dual-corporate',
    name: 'Corporativo Formal',
    description: 'Encabezado en mayúsculas con separador sólido superior/inferior',
    previewBg: 'transparent',
    previewTextColor: '#000000',
    previewBorderCss: '2px solid #000000',
    header: {
      enabled: true,
      align: 'left',
      fontFamily: '"Montserrat", sans-serif',
      fontSizePt: 9.5,
      bold: true,
      italic: false,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: true,
      bottomBorderOnly: true,
      borderColor: '#000000',
      cornerRadiusMm: 0,
      shadowEnabled: false,
    },
    footer: {
      enabled: true,
      fontFamily: '"Montserrat", sans-serif',
      fontSizePt: 8.5,
      bold: true,
      color: '#000000',
      fillColor: 'transparent',
      borderEnabled: true,
      bottomBorderOnly: true,
      borderColor: '#000000',
    },
    pageNumberPosition: 'footer-right',
    pageNumberFormat: 'n-de-total',
  },
];

export function toRomanNumeral(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '';
  const numerals: Array<[number, string]> = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = Math.floor(num);
  let out = '';
  for (const [val, sym] of numerals) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export function toAlphaNumeral(num: number, upper = true): string {
  if (!Number.isFinite(num) || num <= 0) return '';
  let n = Math.floor(num);
  let res = '';
  while (n > 0) {
    n -= 1;
    res = String.fromCharCode((upper ? 65 : 97) + (n % 26)) + res;
    n = Math.floor(n / 26);
  }
  return res;
}

export function computeSequentialPageNumbers(
  pages: PageDocument[]
): Array<{ countedIndex: number | null; totalCounted: number }> {
  let counter = 0;
  const preliminary = pages.map((p) => {
    if (p.skipPageNumbering) return null;
    counter += 1;
    return counter;
  });
  const totalCounted = counter;
  return preliminary.map((countedIndex) => ({
    countedIndex,
    totalCounted,
  }));
}

export function formatPageNumber(
  countedIndex: number | null,
  totalCounted: number,
  format: PageNumberFormat,
  customOverride?: string
): string {
  if (customOverride && customOverride.trim().length > 0) {
    return customOverride.trim();
  }
  if (countedIndex === null || countedIndex <= 0) return '';
  const total = Math.max(countedIndex, totalCounted);
  const pad2 = (v: number) => String(v).padStart(2, '0');
  const pad3 = (v: number) => String(v).padStart(3, '0');

  switch (format) {
    case 'simple':
      return String(countedIndex);
    case 'zero-padded-2':
      return pad2(countedIndex);
    case 'zero-padded-3':
      return pad3(countedIndex);
    case 'page-of-total':
      return `${countedIndex} / ${total}`;
    case 'zero-of-total':
      return `${pad2(countedIndex)} / ${pad2(total)}`;
    case 'n-de-total':
      return `${countedIndex} de ${total}`;
    case 'pagina-n':
      return `Página ${countedIndex}`;
    case 'pagina-n-de-total':
      return `Página ${countedIndex} de ${total}`;
    case 'pag-n':
      return `Pág. ${countedIndex}`;
    case 'pag-n-de-total':
      return `Pág. ${countedIndex} de ${total}`;
    case 'p-n':
      return `P. ${countedIndex}`;
    case 'p-n-slash':
      return `P. ${countedIndex}/${total}`;
    case 'folio-n':
      return `Folio ${pad3(countedIndex)}`;
    case 'folio-total':
      return `Folio ${countedIndex} / ${total}`;
    case 'hoja-n':
      return `Hoja ${countedIndex}`;
    case 'hoja-n-de-total':
      return `Hoja ${countedIndex} de ${total}`;
    case 'dashed':
      return `- ${countedIndex} -`;
    case 'double-dash':
      return `— ${countedIndex} —`;
    case 'brackets':
      return `[ ${countedIndex} ]`;
    case 'parens':
      return `(${countedIndex})`;
    case 'parens-total':
      return `(${countedIndex}/${total})`;
    case 'braces':
      return `{ ${countedIndex} }`;
    case 'chevrons':
      return `« ${countedIndex} »`;
    case 'arrows':
      return `▸ ${countedIndex} ◂`;
    case 'bullets':
      return `• ${countedIndex} •`;
    case 'stars':
      return `✦ ${countedIndex} ✦`;
    case 'pipe-total':
      return `${countedIndex} | ${total}`;
    case 'dot-suffix':
      return `${countedIndex}.`;
    case 'hash-n':
      return `#${countedIndex}`;
    case 'ordinal-es':
      return `${countedIndex}.º`;
    case 'roman':
      return toRomanNumeral(countedIndex);
    case 'roman-lower':
      return toRomanNumeral(countedIndex).toLowerCase();
    case 'roman-of-total':
      return `${toRomanNumeral(countedIndex)} / ${toRomanNumeral(total)}`;
    case 'roman-paren':
      return `(${toRomanNumeral(countedIndex)})`;
    case 'alpha-upper':
      return toAlphaNumeral(countedIndex, true);
    case 'alpha-lower':
      return toAlphaNumeral(countedIndex, false);
    default:
      return `Página ${countedIndex}`;
  }
}

export interface ResolvedBandState {
  visible: boolean;
  leftText: string;
  centerText: string;
  rightText: string;
  style: HeaderFooterBandConfig;
}

export interface ResolvedPageHeaderFooter {
  anyVisible: boolean;
  header: ResolvedBandState;
  footer: ResolvedBandState;
  countedIndex: number | null;
  totalCounted: number;
  pageNumberText: string;
  pageNumberPosition: PageNumberPosition;
}

export function resolvePageHeaderFooter(
  project: PrintProject | undefined,
  page: PageDocument,
  pageIndex: number,
  allPagesOverride?: PageDocument[]
): ResolvedPageHeaderFooter {
  const settings = normalizeHeaderFooterSettings(project?.headerFooter);
  const pagesList =
    allPagesOverride && allPagesOverride.length > 0
      ? allPagesOverride
      : project?.pages && project.pages.length > 0
        ? project.pages
        : [page];

  const resolvedIdx = Math.max(
    0,
    pagesList.findIndex((p) => p.id === page.id) !== -1
      ? pagesList.findIndex((p) => p.id === page.id)
      : pageIndex
  );

  const seq = computeSequentialPageNumbers(pagesList);
  const numEntry = seq[resolvedIdx] ?? {
    countedIndex: page.skipPageNumbering ? null : resolvedIdx + 1,
    totalCounted: pagesList.filter((p) => !p.skipPageNumbering).length,
  };

  const pageNumberText = settings.showPageNumbers
    ? formatPageNumber(
        numEntry.countedIndex,
        numEntry.totalCounted,
        settings.pageNumberFormat,
        page.customPageNumberOverride
      )
    : '';

  const hasPerPageHeaderOverride = Boolean(
    page.uniqueHeader && page.customHeader !== undefined
  );
  const hasPerPageFooterOverride = Boolean(
    page.uniqueFooter && page.customFooter !== undefined
  );

  const globalActive = settings.enabled;
  const primaryInHeader = settings.pageNumberPosition.startsWith('header-');
  const secondaryAllowed = Boolean(
    settings.allowDualPageNumber &&
      settings.secondaryPageNumberPosition &&
      settings.secondaryPageNumberPosition !== settings.pageNumberPosition
  );
  const secondaryInHeader = Boolean(
    secondaryAllowed && settings.secondaryPageNumberPosition?.startsWith('header-')
  );
  const primaryInFooter = settings.pageNumberPosition.startsWith('footer-');
  const secondaryInFooter = Boolean(
    secondaryAllowed && settings.secondaryPageNumberPosition?.startsWith('footer-')
  );

  const headerActive =
    hasPerPageHeaderOverride ||
    (globalActive &&
      (settings.header.enabled ||
        (Boolean(pageNumberText) && (primaryInHeader || secondaryInHeader))));
  const footerActive =
    hasPerPageFooterOverride ||
    (globalActive &&
      (settings.footer.enabled ||
        (Boolean(pageNumberText) && (primaryInFooter || secondaryInFooter))));

  const isFirst = resolvedIdx === 0;
  const isEven = (resolvedIdx + 1) % 2 === 0;

  let baseHeaderText = settings.header.text;
  let baseFooterText = settings.footer.text;

  if (settings.differentFirstPage && isFirst) {
    if (settings.firstPageHeaderText !== undefined) {
      baseHeaderText = settings.firstPageHeaderText;
    }
    if (settings.firstPageFooterText !== undefined) {
      baseFooterText = settings.firstPageFooterText;
    }
  } else if (settings.differentOddEven && isEven) {
    if (settings.evenHeaderText !== undefined) {
      baseHeaderText = settings.evenHeaderText;
    }
    if (settings.evenFooterText !== undefined) {
      baseFooterText = settings.evenFooterText;
    }
  }

  const headerText = hasPerPageHeaderOverride
    ? page.customHeader ?? ''
    : baseHeaderText || (page.customHeader ?? '');
  const footerText = hasPerPageFooterOverride
    ? page.customFooter ?? ''
    : baseFooterText || (page.customFooter ?? '');

  const headerStyle: HeaderFooterBandConfig = {
    ...settings.header,
    ...(page.customHeaderStyle ?? {}),
  };
  const footerStyle: HeaderFooterBandConfig = {
    ...settings.footer,
    ...(page.customFooterStyle ?? {}),
  };

  const applyPosToSlots = (
    slots: { leftText: string; centerText: string; rightText: string },
    pos: PageNumberPosition,
    band: 'header' | 'footer'
  ) => {
    if (!pageNumberText) return;
    if (band === 'header') {
      if (pos === 'header-left') {
        slots.leftText = slots.leftText
          ? `${slots.leftText} · ${pageNumberText}`
          : pageNumberText;
      } else if (pos === 'header-center') {
        slots.centerText = slots.centerText
          ? `${slots.centerText} · ${pageNumberText}`
          : pageNumberText;
      } else if (pos === 'header-right') {
        slots.rightText = slots.rightText
          ? `${slots.rightText} · ${pageNumberText}`
          : pageNumberText;
      }
    } else {
      if (pos === 'footer-left') {
        slots.leftText = slots.leftText
          ? `${slots.leftText} · ${pageNumberText}`
          : pageNumberText;
      } else if (pos === 'footer-center') {
        slots.centerText = slots.centerText
          ? `${slots.centerText} · ${pageNumberText}`
          : pageNumberText;
      } else if (pos === 'footer-right') {
        slots.rightText = slots.rightText
          ? `${slots.rightText} · ${pageNumberText}`
          : pageNumberText;
      }
    }
  };

  const buildSlots = (
    text: string,
    align: 'left' | 'center' | 'right' | undefined,
    band: 'header' | 'footer'
  ): { leftText: string; centerText: string; rightText: string } => {
    const slots = { leftText: '', centerText: '', rightText: '' };
    const trimmed = text.trim();
    if (trimmed) {
      if (align === 'center') slots.centerText = trimmed;
      else if (align === 'right') slots.rightText = trimmed;
      else slots.leftText = trimmed;
    }
    applyPosToSlots(slots, settings.pageNumberPosition, band);
    if (secondaryAllowed && settings.secondaryPageNumberPosition) {
      applyPosToSlots(slots, settings.secondaryPageNumberPosition, band);
    }
    return slots;
  };

  const hSlots = buildSlots(headerText, headerStyle.align, 'header');
  const fSlots = buildSlots(footerText, footerStyle.align, 'footer');

  const headerShow =
    headerActive &&
    Boolean(
      hSlots.leftText ||
        hSlots.centerText ||
        hSlots.rightText ||
        headerStyle.borderEnabled ||
        (headerStyle.fillColor && headerStyle.fillColor !== 'transparent')
    );

  const footerShow =
    footerActive &&
    Boolean(
      fSlots.leftText ||
        fSlots.centerText ||
        fSlots.rightText ||
        footerStyle.borderEnabled ||
        (footerStyle.fillColor && footerStyle.fillColor !== 'transparent')
    );

  return {
    anyVisible: headerShow || footerShow,
    header: {
      visible: headerShow,
      ...hSlots,
      style: headerStyle,
    },
    footer: {
      visible: footerShow,
      ...fSlots,
      style: footerStyle,
    },
    countedIndex: numEntry.countedIndex,
    totalCounted: numEntry.totalCounted,
    pageNumberText,
    pageNumberPosition: settings.pageNumberPosition,
  };
}

export function getHeaderFooterBandRectMm(
  page: PageDocument,
  band: 'header' | 'footer'
): { xMm: number; yMm: number; widthMm: number; heightMm: number } {
  const leftMm = Math.max(4, page.marginsMm.left);
  const rightMm = Math.max(4, page.marginsMm.right);
  const widthMm = Math.max(20, page.widthMm - leftMm - rightMm);
  const topMm = Math.max(4, page.marginsMm.top);
  const bottomMm = Math.max(4, page.marginsMm.bottom);
  const heightMm = 9;
  if (band === 'header') {
    // Imported DOCX stores header distance from the physical top page edge,
    // not relative to the body top margin. Respect it to keep the header in
    // Word's separate header region and prevent overlap with body text.
    const requestedY = page.headerDistanceMm;
    const yMm = requestedY !== undefined
      ? Math.max(0, Math.min(page.heightMm - bottomMm - heightMm - 2, requestedY))
      : Math.min(page.heightMm - bottomMm - heightMm - 2, topMm + 0.5);
    return { xMm: leftMm, yMm: Math.max(4, yMm), widthMm, heightMm };
  }
  // Word's footer distance is measured from the physical bottom page edge.
  const requestedFooterDistance = page.footerDistanceMm;
  const yMm = requestedFooterDistance !== undefined
    ? page.heightMm - requestedFooterDistance - heightMm
    : Math.max(topMm + heightMm + 2, page.heightMm - bottomMm - heightMm - 0.5);
  return {
    xMm: leftMm,
    yMm: Math.max(topMm + heightMm + 2, Math.min(page.heightMm - heightMm - 4, yMm)),
    widthMm,
    heightMm,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function renderHeaderFooterBandToCanvas(
  bandState: ResolvedBandState,
  widthMm: number,
  heightMm: number,
  pxPerMm: number,
  bandSide: 'header' | 'footer' = 'header'
): HTMLCanvasElement | null {
  if (!bandState.visible) return null;
  const padMm = bandState.style.shadowEnabled ? 2.5 : 0.6;
  const wPx = Math.max(10, Math.round(widthMm * pxPerMm));
  const hPx = Math.max(8, Math.round(heightMm * pxPerMm));
  const padPx = Math.round(padMm * pxPerMm);

  const canvas = document.createElement('canvas');
  canvas.width = wPx + padPx * 2;
  canvas.height = hPx + padPx * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { style } = bandState;
  const radiusPx = (style.cornerRadiusMm ?? 0) * pxPerMm;
  const hasFill = Boolean(style.fillColor && style.fillColor !== 'transparent');

  ctx.save();
  if (style.shadowEnabled) {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 1.8 * pxPerMm;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0.7 * pxPerMm;
  }

  if (hasFill) {
    ctx.fillStyle = style.fillColor!;
    drawRoundedRectPath(ctx, padPx, padPx, wPx, hPx, radiusPx);
    ctx.fill();
    ctx.shadowColor = 'transparent';
  }

  if (style.borderEnabled) {
    ctx.strokeStyle = style.borderColor || '#000000';
    ctx.lineWidth = Math.max(1, 0.35 * pxPerMm);
    if (style.bottomBorderOnly) {
      const lineY = bandSide === 'footer' ? padPx : padPx + hPx;
      ctx.beginPath();
      ctx.moveTo(padPx, lineY);
      ctx.lineTo(padPx + wPx, lineY);
      ctx.stroke();
    } else {
      drawRoundedRectPath(ctx, padPx, padPx, wPx, hPx, radiusPx);
      ctx.stroke();
    }
  }
  ctx.restore();

  const fontSizePt = style.fontSizePt ?? 9;
  const fontSizePx = Math.max(6, (fontSizePt / 72) * 25.4 * pxPerMm);
  const weightStr = style.bold ? '700' : '500';
  const styleStr = style.italic ? 'italic ' : '';
  const familyStr = style.fontFamily || 'Arial, Helvetica, sans-serif';
  ctx.font = `${styleStr}${weightStr} ${fontSizePx}px ${familyStr}`;
  ctx.fillStyle = style.color || '#000000';
  ctx.textBaseline = 'middle';

  const textPadX = (hasFill || style.borderEnabled ? 2.5 : 0.4) * pxPerMm;
  const centerY = padPx + hPx / 2;

  if (bandState.leftText) {
    ctx.textAlign = 'left';
    ctx.fillText(bandState.leftText, padPx + textPadX, centerY, wPx - textPadX * 2);
  }
  if (bandState.centerText) {
    ctx.textAlign = 'center';
    ctx.fillText(bandState.centerText, padPx + wPx / 2, centerY, wPx - textPadX * 2);
  }
  if (bandState.rightText) {
    ctx.textAlign = 'right';
    ctx.fillText(bandState.rightText, padPx + wPx - textPadX, centerY, wPx - textPadX * 2);
  }

  return canvas;
}
