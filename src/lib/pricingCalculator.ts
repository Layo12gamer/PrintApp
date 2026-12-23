import {
  isDrawingElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type PageDocument,
  type PricingCalculatorConfig,
} from '../types/print';

export type PricingSizeTier = 'small' | 'medium' | 'large';
export type PricingColorComplexity = 'low' | 'medium' | 'high';

export const CURRENCY_PRESETS = ['RD$', '$', 'MX$', 'US$', '€', 'COP$', 'S/'] as const;

export const DEFAULT_PRICING_CONFIG: PricingCalculatorConfig = {
  currencySymbol: 'RD$',
  baseColorPrice: 15,
  baseBwPrice: 10,
  pricePerStep: 5,
  pointsPerStep: 1,
  minPagePrice: 5,
  sizeSmallPoints: 0,
  sizeMediumPoints: 1,
  sizeLargePoints: 2,
  pointsPerImage: 1,
  mediumColorComplexityPoints: 0,
  highColorComplexityPoints: 1,
  pointsPerEdit: 1,
  duplexDiscountPoints: 0,
  scannerPrice: 20,
};

export function normalizePricingConfig(
  raw?: Partial<PricingCalculatorConfig> | null
): PricingCalculatorConfig {
  const num = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return {
    currencySymbol:
      typeof raw?.currencySymbol === 'string' && raw.currencySymbol.trim()
        ? raw.currencySymbol.trim()
        : DEFAULT_PRICING_CONFIG.currencySymbol,
    baseColorPrice: Math.max(0, num(raw?.baseColorPrice, DEFAULT_PRICING_CONFIG.baseColorPrice)),
    baseBwPrice: Math.max(0, num(raw?.baseBwPrice, DEFAULT_PRICING_CONFIG.baseBwPrice)),
    pricePerStep: Math.max(0, num(raw?.pricePerStep, DEFAULT_PRICING_CONFIG.pricePerStep)),
    pointsPerStep: Math.max(0.25, num(raw?.pointsPerStep, DEFAULT_PRICING_CONFIG.pointsPerStep)),
    minPagePrice: Math.max(0, num(raw?.minPagePrice, DEFAULT_PRICING_CONFIG.minPagePrice)),
    sizeSmallPoints: num(raw?.sizeSmallPoints, DEFAULT_PRICING_CONFIG.sizeSmallPoints),
    sizeMediumPoints: num(raw?.sizeMediumPoints, DEFAULT_PRICING_CONFIG.sizeMediumPoints),
    sizeLargePoints: num(raw?.sizeLargePoints, DEFAULT_PRICING_CONFIG.sizeLargePoints),
    pointsPerImage: num(raw?.pointsPerImage, DEFAULT_PRICING_CONFIG.pointsPerImage),
    mediumColorComplexityPoints: num(
      raw?.mediumColorComplexityPoints,
      DEFAULT_PRICING_CONFIG.mediumColorComplexityPoints
    ),
    highColorComplexityPoints: num(
      raw?.highColorComplexityPoints,
      DEFAULT_PRICING_CONFIG.highColorComplexityPoints
    ),
    pointsPerEdit: num(raw?.pointsPerEdit, DEFAULT_PRICING_CONFIG.pointsPerEdit),
    duplexDiscountPoints: num(
      raw?.duplexDiscountPoints,
      DEFAULT_PRICING_CONFIG.duplexDiscountPoints
    ),
    scannerPrice: Math.max(0, num(raw?.scannerPrice, DEFAULT_PRICING_CONFIG.scannerPrice ?? 20)),
  };
}

export function formatMoney(amount: number, currencySymbol: string): string {
  const rounded = Math.round(amount * 100) / 100;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return `${currencySymbol} ${text}`;
}

export function resolveSizeTier(widthMm: number, heightMm: number): PricingSizeTier {
  const maxDim = Math.max(widthMm, heightMm);
  const minDim = Math.min(widthMm, heightMm);
  if (maxDim >= 380 || minDim >= 260) return 'large'; // A3 / Tabloid / Poster
  if (maxDim >= 315) return 'medium'; // Oficio / Legal
  return 'small'; // Carta / A4 / Half
}

export interface PagePricingAnalysis {
  imageCount: number;
  sizeTier: PricingSizeTier;
  colorComplexity: PricingColorComplexity;
  sizeLabel: string;
}

export function analyzePageForPricing(page: PageDocument): PagePricingAnalysis {
  let imageCount = 0;
  let coloredElements = 0;
  let hasGradientOrHeavyBg = false;

  if (page.backgroundFill?.type === 'linear' || page.backgroundFill?.type === 'radial') {
    hasGradientOrHeavyBg = true;
  } else if (
    page.backgroundFill?.type === 'solid' &&
    page.backgroundFill.color &&
    !['#ffffff', '#fff', 'white', 'transparent'].includes(
      page.backgroundFill.color.trim().toLowerCase()
    )
  ) {
    hasGradientOrHeavyBg = true;
  }

  for (const el of page.elements) {
    if (isImageElement(el)) {
      imageCount += 1;
    } else if (isShapeElement(el)) {
      if (el.fill?.type === 'linear' || el.fill?.type === 'radial') {
        hasGradientOrHeavyBg = true;
      } else if (el.fill?.color && el.fill.color !== '#ffffff' && el.fill.color !== 'transparent') {
        coloredElements += 1;
      }
      if (el.imageFill?.assetId) {
        imageCount += 1;
        hasGradientOrHeavyBg = true;
      }
    } else if (isDrawingElement(el)) {
      coloredElements += 1;
    } else if (isTextElement(el)) {
      if (el.html.includes('data-text-gradient')) hasGradientOrHeavyBg = true;
    }
  }

  const colorComplexity: PricingColorComplexity =
    hasGradientOrHeavyBg || imageCount >= 3 || coloredElements >= 6
      ? 'high'
      : imageCount >= 1 || coloredElements >= 2
        ? 'medium'
        : 'low';

  const sizeTier = resolveSizeTier(page.widthMm, page.heightMm);
  const sizeLabel =
    sizeTier === 'large'
      ? 'Grande (A3 / Mayor)'
      : sizeTier === 'medium'
        ? 'Mediano (Oficio / Legal)'
        : 'Normal (Carta / A4)';

  return { imageCount, sizeTier, colorComplexity, sizeLabel };
}

export interface PricingBreakdownLine {
  label: string;
  points: number;
  note?: string;
}

export interface CalculatePrintPriceInput {
  config?: Partial<PricingCalculatorConfig> | null;
  colorMode: 'color' | 'grayscale';
  copies: number;
  duplex: 'single' | 'double';
  pageCount: number;
  sizeTier: PricingSizeTier;
  imageCount: number;
  colorComplexity: PricingColorComplexity;
  editsCount: number;
}

export interface CalculatePrintPriceResult {
  currencySymbol: string;
  basePerPage: number;
  totalPoints: number;
  pointSteps: number;
  adjustmentPerPage: number;
  pricePerPage: number;
  pageCount: number;
  copies: number;
  totalPerCopy: number;
  grandTotal: number;
  lines: PricingBreakdownLine[];
}

export function calculatePrintPrice(
  input: CalculatePrintPriceInput
): CalculatePrintPriceResult {
  const cfg = normalizePricingConfig(input.config);
  const basePerPage = input.colorMode === 'grayscale' ? cfg.baseBwPrice : cfg.baseColorPrice;
  const pageCount = Math.max(1, Math.round(input.pageCount || 1));
  const copies = Math.max(1, Math.round(input.copies || 1));

  const sizePoints =
    input.sizeTier === 'large'
      ? cfg.sizeLargePoints
      : input.sizeTier === 'medium'
        ? cfg.sizeMediumPoints
        : cfg.sizeSmallPoints;

  const safeImages = Math.max(0, Math.round(input.imageCount || 0));
  const imagePoints = safeImages * cfg.pointsPerImage;

  const complexityPoints =
    input.colorMode === 'grayscale'
      ? 0
      : input.colorComplexity === 'high'
        ? cfg.highColorComplexityPoints
        : input.colorComplexity === 'medium'
          ? cfg.mediumColorComplexityPoints
          : 0;

  const safeEdits = Math.max(0, Math.round(input.editsCount || 0));
  const editPoints = safeEdits * cfg.pointsPerEdit;

  const duplexPoints = input.duplex === 'double' ? cfg.duplexDiscountPoints : 0;

  const lines: PricingBreakdownLine[] = [];
  if (sizePoints !== 0) {
    lines.push({
      label:
        input.sizeTier === 'large'
          ? 'Tamaño grande (A3 / Mayor)'
          : input.sizeTier === 'medium'
            ? 'Tamaño mediano (Oficio / Legal)'
            : 'Tamaño normal (Carta / A4)',
      points: sizePoints,
    });
  }
  if (safeImages > 0 && imagePoints !== 0) {
    lines.push({
      label: `Imágenes (${safeImages})`,
      points: imagePoints,
      note: `${cfg.pointsPerImage} pt c/u`,
    });
  }
  if (complexityPoints !== 0) {
    lines.push({
      label:
        input.colorComplexity === 'high'
          ? 'Complejidad de color alta'
          : 'Complejidad de color media',
      points: complexityPoints,
    });
  }
  if (safeEdits > 0 && editPoints !== 0) {
    lines.push({
      label: `Ediciones / ajustes (${safeEdits})`,
      points: editPoints,
      note: `${cfg.pointsPerEdit} pt c/u`,
    });
  }
  if (duplexPoints !== 0) {
    lines.push({
      label: 'Impresión a doble cara',
      points: duplexPoints,
    });
  }

  const totalPoints =
    sizePoints + imagePoints + complexityPoints + editPoints + duplexPoints;
  const pointSteps = Math.trunc(totalPoints / cfg.pointsPerStep);
  const adjustmentPerPage = pointSteps * cfg.pricePerStep;
  const rawPricePerPage = basePerPage + adjustmentPerPage;
  const pricePerPage = Math.max(cfg.minPagePrice, rawPricePerPage);
  const totalPerCopy = pricePerPage * pageCount;
  const grandTotal = totalPerCopy * copies;

  return {
    currencySymbol: cfg.currencySymbol,
    basePerPage,
    totalPoints,
    pointSteps,
    adjustmentPerPage,
    pricePerPage,
    pageCount,
    copies,
    totalPerCopy,
    grandTotal,
    lines,
  };
}

export interface DocumentPricingResult {
  currencySymbol: string;
  pageCount: number;
  copies: number;
  totalImages: number;
  totalPoints: number;
  totalBasePerCopy: number;
  totalAdjustmentPerCopy: number;
  totalPerCopy: number;
  grandTotal: number;
  avgPricePerPage: number;
  dominantSizeLabel: string;
  pageBreakdown: Array<{
    pageNumber: number;
    sizeLabel: string;
    imageCount: number;
    colorComplexity: PricingColorComplexity;
    totalPoints: number;
    pricePerPage: number;
  }>;
  summaryLines: PricingBreakdownLine[];
}

/**
 * Accurate full-document pricing: analyzes every page individually
 * (paper size, image count, color complexity) and sums them cleanly.
 */
export function calculateDocumentPrice(params: {
  pages: PageDocument[];
  config?: Partial<PricingCalculatorConfig> | null;
  colorMode: 'color' | 'grayscale';
  copies: number;
  duplex: 'single' | 'double';
  editsCount: number;
  complexityOverride?: PricingColorComplexity | 'auto';
}): DocumentPricingResult {
  const cfg = normalizePricingConfig(params.config);
  const copies = Math.max(1, Math.round(params.copies || 1));
  const safePages = params.pages.length > 0 ? params.pages : [];

  let totalImages = 0;
  let totalPoints = 0;
  let totalBasePerCopy = 0;
  let totalAdjustmentPerCopy = 0;
  let totalPerCopy = 0;
  let largeCount = 0;
  let mediumCount = 0;
  let sizePtsSum = 0;
  let imagePtsSum = 0;
  let complexityPtsSum = 0;
  let duplexPtsSum = 0;

  const pageBreakdown: DocumentPricingResult['pageBreakdown'] = [];

  for (let i = 0; i < safePages.length; i++) {
    const analysis = analyzePageForPricing(safePages[i]);
    const complexity =
      params.complexityOverride && params.complexityOverride !== 'auto'
        ? params.complexityOverride
        : analysis.colorComplexity;

    // Charge edits once across the job (applied on first page calc, then tracked separately)
    const perPageCalc = calculatePrintPrice({
      config: cfg,
      colorMode: params.colorMode,
      copies: 1,
      duplex: params.duplex,
      pageCount: 1,
      sizeTier: analysis.sizeTier,
      imageCount: analysis.imageCount,
      colorComplexity: complexity,
      editsCount: 0,
    });

    if (analysis.sizeTier === 'large') largeCount += 1;
    else if (analysis.sizeTier === 'medium') mediumCount += 1;

    totalImages += analysis.imageCount;
    totalBasePerCopy += perPageCalc.basePerPage;
    totalAdjustmentPerCopy += perPageCalc.adjustmentPerPage;
    totalPerCopy += perPageCalc.pricePerPage;
    totalPoints += perPageCalc.totalPoints;

    sizePtsSum +=
      analysis.sizeTier === 'large'
        ? cfg.sizeLargePoints
        : analysis.sizeTier === 'medium'
          ? cfg.sizeMediumPoints
          : cfg.sizeSmallPoints;
    imagePtsSum += analysis.imageCount * cfg.pointsPerImage;
    complexityPtsSum +=
      params.colorMode === 'grayscale'
        ? 0
        : complexity === 'high'
          ? cfg.highColorComplexityPoints
          : complexity === 'medium'
            ? cfg.mediumColorComplexityPoints
            : 0;
    duplexPtsSum += params.duplex === 'double' ? cfg.duplexDiscountPoints : 0;

    pageBreakdown.push({
      pageNumber: i + 1,
      sizeLabel: analysis.sizeLabel,
      imageCount: analysis.imageCount,
      colorComplexity: complexity,
      totalPoints: perPageCalc.totalPoints,
      pricePerPage: perPageCalc.pricePerPage,
    });
  }

  // Edits are job-level manual work (counted once per copy batch / base work)
  const safeEdits = Math.max(0, Math.round(params.editsCount || 0));
  const editPoints = safeEdits * cfg.pointsPerEdit;
  const editSteps = Math.trunc(editPoints / cfg.pointsPerStep);
  const editCost = editSteps * cfg.pricePerStep;

  totalPoints += editPoints;
  totalAdjustmentPerCopy += editCost;
  totalPerCopy = Math.max(safePages.length > 0 ? cfg.minPagePrice : 0, totalPerCopy + editCost);
  const grandTotal = totalPerCopy * copies;
  const avgPricePerPage = safePages.length > 0 ? totalPerCopy / safePages.length : 0;

  const summaryLines: PricingBreakdownLine[] = [];
  if (sizePtsSum !== 0) {
    summaryLines.push({ label: 'Tamaño de hojas', points: sizePtsSum });
  }
  if (totalImages > 0 && imagePtsSum !== 0) {
    summaryLines.push({ label: `Imágenes (${totalImages})`, points: imagePtsSum });
  }
  if (complexityPtsSum !== 0) {
    summaryLines.push({ label: 'Complejidad de color', points: complexityPtsSum });
  }
  if (safeEdits > 0 && editPoints !== 0) {
    summaryLines.push({ label: `Ediciones (${safeEdits})`, points: editPoints });
  }
  if (duplexPtsSum !== 0) {
    summaryLines.push({ label: 'Doble cara', points: duplexPtsSum });
  }

  const dominantSizeLabel =
    largeCount > 0
      ? 'Grande'
      : mediumCount > 0
        ? 'Oficio/Mediano'
        : 'Normal';

  return {
    currencySymbol: cfg.currencySymbol,
    pageCount: safePages.length,
    copies,
    totalImages,
    totalPoints,
    totalBasePerCopy,
    totalAdjustmentPerCopy,
    totalPerCopy,
    grandTotal,
    avgPricePerPage,
    dominantSizeLabel,
    pageBreakdown,
    summaryLines,
  };
}

