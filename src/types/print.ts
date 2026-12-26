export type UnitType = 'mm' | 'cm';

export type PaperPresetId =
  | 'A4'
  | 'Carta'
  | 'Oficio'
  | 'Legal'
  | 'A3'
  | 'Personalizado';

export type PaperOrientation = 'vertical' | 'horizontal';

export interface MarginsMm {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ImageCropRect {
  xPx: number;
  yPx: number;
  widthPx: number;
  heightPx: number;
}

export interface ImageAsset {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  widthPx: number;
  heightPx: number;
  blob: Blob;
  createdAt: number;
  contentHash?: string;
  /** 'global' appears across every project; 'document' is scoped to projectId. */
  scope?: 'document' | 'global';
  projectId?: string;
}

export interface CornerRadiiMm {
  tl: number;
  tr: number;
  br: number;
  bl: number;
}

export interface GradientStop {
  offset: number; // 0 .. 1
  color: string;
}

export interface FillStyle {
  type: 'none' | 'solid' | 'linear' | 'radial';
  color: string;
  secondaryColor?: string;
  stops?: GradientStop[];
  angle?: number;
  radialCenterX?: number; // 0 .. 1
  radialCenterY?: number; // 0 .. 1
  radialRadius?: number; // 0.1 .. 1.5
  opacity?: number;
}

export interface StrokeStyle {
  enabled: boolean;
  color: string;
  widthMm: number;
  style: 'solid' | 'dashed' | 'dotted';
  lineCap?: 'butt' | 'round' | 'square';
}

export interface ShadowStyle {
  enabled: boolean;
  blurMm: number;
  offsetXMm: number;
  offsetYMm: number;
  color: string;
}

export interface ImageVisualAdjustments {
  brightness: number; // -100 .. 100
  contrast: number; // -100 .. 100
  saturation: number; // -100 .. 100
  temperature: number; // -100 .. 100
  grayscale: boolean;
  blackAndWhite: boolean;
}

export type AnchorMode = 'free' | 'page' | 'position';

export interface ElementAnchoring {
  mode: AnchorMode;
  lockPosition: boolean;
  lockSize: boolean;
}

export interface VectorPathNode {
  xMm: number; // relative to element center
  yMm: number; // relative to element center
  inXMm?: number; // incoming Bézier handle relative to element center
  inYMm?: number;
  outXMm?: number; // outgoing Bézier handle relative to element center
  outYMm?: number;
}

export interface TextTemplateField {
  key: string;
  label: string;
  value: string;
  fontFamily: string;
  fontSizePt: number;
  color: string;
  bold?: boolean;
  italic?: boolean;
}

export interface TextTemplateMeta {
  presetId: string;
  title: string;
  fields: TextTemplateField[];
}

export interface CardShapeObjectConfig {
  id: string;
  shapeType: ShapeKind;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  fill: FillStyle;
  stroke: StrokeStyle;
}

export interface CardTemplateMeta {
  cardId: string;
  mode: 'solid' | 'structured';
  assetId?: string;
  photoAssetId?: string;
  nombre: string;
  cargo: string;
  folio: string;
  empresa: string;
  background: FillStyle;
  cornerRadiusMm: number;
  borderColor: string;
  textColor: string;
  accentColor: string;
  showCropMarks: boolean;
  shapes?: CardShapeObjectConfig[];
}

export interface BasePageElement {
  id: string;
  name: string;
  centerXMm: number;
  centerYMm: number;
  widthMm: number;
  heightMm: number;
  angle: number;
  opacity: number;
  flipX?: boolean;
  flipY?: boolean;
  visible?: boolean;
  anchoring?: ElementAnchoring;
  shadow?: ShadowStyle;
  templateGroupId?: string;
  groupId?: string;
  cardMeta?: CardTemplateMeta;
}

export type ImageWrapMode =
  | 'inline'
  | 'square'
  | 'tight'
  | 'top-bottom'
  | 'behind'
  | 'in-front';

export type ImageAnchorMode = 'inline' | 'move-with-text' | 'fixed-page';

export interface PageImageElement extends BasePageElement {
  kind?: 'image';
  assetId: string;
  naturalWidthPx: number;
  naturalHeightPx: number;
  lockAspectRatio: boolean;
  crop?: ImageCropRect;
  border?: StrokeStyle;
  cornerRadiusMm?: number;
  cornerRadiiMm?: CornerRadiiMm;
  adjustments?: ImageVisualAdjustments;
  wrapMode?: ImageWrapMode;
  anchorMode?: ImageAnchorMode;
  anchorParagraphIndex?: number;
}

export type ShapeCategory =
  | 'basicas'
  | 'lineas'
  | 'diagramas'
  | 'decorativas'
  | 'marcos'
  | 'cuadros';

export type ShapeKind =
  | 'rect'
  | 'rounded-rect'
  | 'square'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'polygon'
  | 'octagon'
  | 'star'
  | 'burst-12'
  | 'arrow'
  | 'arrow-double'
  | 'parallelogram'
  | 'trapezoid'
  | 'crescent'
  | 'ring-donut'
  | 'divider-ornament'
  | 'line'
  | 'dashed-line'
  | 'arrow-line'
  | 'double-line'
  | 'connector'
  | 'brace-left'
  | 'bracket-left'
  | 'flow-process'
  | 'flow-decision'
  | 'flow-document'
  | 'group-box'
  | 'speech-bubble'
  | 'thought-bubble'
  | 'banner'
  | 'tag-label'
  | 'shield'
  | 'seal'
  | 'ribbon'
  | 'card-frame'
  | 'callout-pill'
  | 'cylinder'
  | 'cross-plus'
  | 'heart-shape'
  | 'marco-clasico'
  | 'marco-doble'
  | 'marco-esquinas'
  | 'marco-polaroid'
  | 'marco-sello'
  | 'marco-arco'
  | 'marco-punteado'
  | 'marco-moderno'
  | 'marco-circular'
  | 'cuadro-rect'
  | 'cuadro-redondeado'
  | 'cuadro-circulo'
  | 'cuadro-arco'
  | 'cuadro-rombo'
  | 'cuadro-hexagono'
  | 'cuadro-octagono'
  | 'cuadro-estrella'
  | 'cuadro-burst'
  | 'cuadro-corazon'
  | 'cuadro-escudo'
  | 'cuadro-banderin'
  | 'cuadro-nube'
  | 'cuadro-polaroid'
  | 'borde-esquinas-doble'
  | 'borde-editorial'
  | 'borde-tech'
  | 'borde-organico'
  | 'ticket-corte'
  | 'insignia-heraldica'
  | 'custom-path';

export interface ShapeImageFill {
  assetId: string;
  fit: 'cover' | 'contain';
  offsetX: number; // -1 to 1 normalized pan
  offsetY: number; // -1 to 1 normalized pan
  zoom: number; // 0.5 to 3
  rotationDeg?: number;
  flipX?: boolean;
  flipY?: boolean;
}

export type ConnectorMode = 'selection' | 'fill' | 'empty';

export interface PageShapeElement extends BasePageElement {
  kind: 'shape';
  shapeType: ShapeKind;
  fill: FillStyle;
  stroke: StrokeStyle;
  cornerRadiusMm?: number;
  cornerRadiiMm?: CornerRadiiMm;
  lockAspectRatio?: boolean;
  customNodes?: VectorPathNode[];
  closed?: boolean;
  imageFill?: ShapeImageFill;
}

export interface PageIconElement extends BasePageElement {
  kind: 'icon';
  iconKind: 'svg' | 'emoji' | 'symbol';
  iconKey: string;
  color: string;
  fill?: FillStyle;
  lockAspectRatio?: boolean;
}

export interface PageDrawingElement extends BasePageElement {
  kind: 'drawing';
  points: Array<{ xMm: number; yMm: number }>;
  vectorNodes?: VectorPathNode[];
  closed?: boolean;
  fill?: FillStyle;
  strokeColor: string;
  strokeWidthMm: number;
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  lineCap?: 'butt' | 'round' | 'square';
  brushStyle: 'pencil' | 'brush' | 'pen';
}

export interface PageTextElement extends BasePageElement {
  kind: 'text';
  html: string;
  backgroundColor?: string;
  border?: StrokeStyle;
  cornerRadiusMm?: number;
  cornerRadiiMm?: CornerRadiiMm;
  paddingMm?: number;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  lockAspectRatio?: boolean;
  textTemplateMeta?: TextTemplateMeta;
}

export type PageElement =
  | PageImageElement
  | PageShapeElement
  | PageIconElement
  | PageDrawingElement
  | PageTextElement;

export interface SavedCustomAsset {
  id: string;
  name: string;
  category: 'shape' | 'drawing';
  element: PageShapeElement | PageDrawingElement;
  previewSvgPath?: string;
  previewViewBox?: string;
  createdAt: number;
  updatedAt: number;
  scope?: 'document' | 'global';
  projectId?: string;
}

export type SmartTemplatePresetId =
  | '1'
  | '2'
  | '4'
  | '6'
  | '9'
  | '12'
  | 'id-photo'
  | 'labels'
  | 'stickers'
  | 'multi-copy'
  | 'custom';

export interface SmartTemplateConfig {
  presetId: SmartTemplatePresetId;
  name: string;
  columns: number;
  rows: number;
  spacingMm: number;
  fillCrop: boolean;
  autoRotateToMatchCell: boolean;
  distribution: 'horizontal' | 'vertical';
  alignment: 'left' | 'center' | 'right';
  groupSyncEnabled: boolean;
  fixedCellWidthMm?: number;
  fixedCellHeightMm?: number;
}

export interface SavedTemplate {
  id: string;
  name: string;
  description: string;
  category: 'fotos' | 'etiquetas' | 'documentos' | 'personalizada';
  kind?: 'grid' | 'project';
  config: SmartTemplateConfig;
  paperPreset?: PaperPresetId;
  orientation?: PaperOrientation;
  marginsMm?: MarginsMm;
  unit?: UnitType;
  headerFooter?: HeaderFooterSettings;
  projectPages?: PageDocument[];
  thumbnailDataUrl?: string;
  createdAt: number;
  isBuiltIn?: boolean;
}

export type TextAlignType = 'left' | 'center' | 'right' | 'justify';

export type BuiltInStyleTag =
  | 'normal'
  | 'title'
  | 'subtitle'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'quote'
  | 'highlight';

export interface TextStyleDefinition {
  id: string;
  name: string;
  tag: BuiltInStyleTag | 'custom';
  fontFamily: string;
  fontSizePt: number;
  color: string;
  backgroundColor?: string;
  borderLeftColor?: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: TextAlignType;
  lineHeight: number;
  spaceBeforePt: number;
  spaceAfterPt: number;
  isBuiltIn?: boolean;
}

export type PageNumberFormat =
  | 'simple'
  | 'zero-padded-2'
  | 'zero-padded-3'
  | 'page-of-total'
  | 'zero-of-total'
  | 'n-de-total'
  | 'pagina-n'
  | 'pagina-n-de-total'
  | 'pag-n'
  | 'pag-n-de-total'
  | 'p-n'
  | 'p-n-slash'
  | 'folio-n'
  | 'folio-total'
  | 'hoja-n'
  | 'hoja-n-de-total'
  | 'dashed'
  | 'double-dash'
  | 'brackets'
  | 'parens'
  | 'parens-total'
  | 'braces'
  | 'chevrons'
  | 'arrows'
  | 'bullets'
  | 'stars'
  | 'pipe-total'
  | 'dot-suffix'
  | 'hash-n'
  | 'ordinal-es'
  | 'roman'
  | 'roman-lower'
  | 'roman-of-total'
  | 'roman-paren'
  | 'alpha-upper'
  | 'alpha-lower';

export type PageNumberPosition =
  | 'header-left'
  | 'header-center'
  | 'header-right'
  | 'footer-left'
  | 'footer-center'
  | 'footer-right';

export interface HeaderFooterBandConfig {
  enabled: boolean;
  text: string;
  align?: 'left' | 'center' | 'right';
  fontFamily?: string;
  fontSizePt?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  fillColor?: string;
  borderEnabled?: boolean;
  bottomBorderOnly?: boolean;
  borderColor?: string;
  cornerRadiusMm?: number;
  shadowEnabled?: boolean;
}

export interface HeaderFooterSettings {
  enabled: boolean;
  headerPresetId?: string;
  header: HeaderFooterBandConfig;
  footer: HeaderFooterBandConfig;
  showPageNumbers: boolean;
  pageNumberPosition: PageNumberPosition;
  allowDualPageNumber?: boolean;
  secondaryPageNumberPosition?: PageNumberPosition;
  pageNumberFormat: PageNumberFormat;
  differentFirstPage?: boolean;
  firstPageHeaderText?: string;
  firstPageFooterText?: string;
  differentOddEven?: boolean;
  evenHeaderText?: string;
  evenFooterText?: string;
}

export interface LabelTemplateDesign {
  title: string;
  subtitle?: string;
  details?: string;
  assetId?: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  borderColor: string;
  fontFamily: string;
  align: TextAlignType;
  cornerRadiusMm: number;
  logoPosition: 'left' | 'top' | 'none';
  templateGroupId?: string;
}

export interface PageDocumentBody {
  enabled: boolean;
  html: string;
}

export interface PageDocument {
  id: string;
  title: string;
  selectedForPrint: boolean;
  paperPreset: PaperPresetId;
  orientation: PaperOrientation;
  widthMm: number;
  heightMm: number;
  marginsMm: MarginsMm;
  spacingMm: number;
  elements: PageElement[];
  documentContent?: PageDocumentBody;
  templateConfig?: SmartTemplateConfig;
  thumbnailDataUrl?: string;
  importNotes?: string[];
  uniqueHeader?: boolean;
  customHeader?: string;
  customHeaderStyle?: Partial<HeaderFooterBandConfig>;
  uniqueFooter?: boolean;
  customFooter?: string;
  customFooterStyle?: Partial<HeaderFooterBandConfig>;
  skipPageNumbering?: boolean;
  customPageNumberOverride?: string;
  labelDesign?: LabelTemplateDesign;
  backgroundFill?: FillStyle;
  comments?: DocumentComment[];
}

export type DocumentCommentKind =
  | 'note'
  | 'source'
  | 'suggestion'
  | 'opinion'
  | 'praise'
  | 'revision'
  | 'applied-edit';

export interface DocumentCommentMessage {
  id: string;
  author: 'user' | 'ai';
  authorName: string;
  text: string;
  createdAt: number;
  actionTag?: string;
}

export interface DocumentComment {
  id: string;
  pageId: string;
  elementId?: string;
  quote: string;
  kind: DocumentCommentKind;
  author: 'user' | 'ai';
  actionLabel?: string;
  text: string;
  messages: DocumentCommentMessage[];
  color?: string;
  resolved?: boolean;
  /** Normalized vertical position (0..1) on the page for quick floating bubble placement. */
  anchorYR?: number;
  createdAt: number;
  updatedAt: number;
}

export interface AiPermissionsConfig {
  readDocumentText: boolean;
  capturePageSnapshots: boolean;
  leaveProactiveComments: boolean;
  autoApplyEdits: boolean;
  proactiveChat: boolean;
  autoSpeakVoice: boolean;
  allowWebSearch: boolean;
  allowImageModify: boolean;
}

export interface AiVoiceConfig {
  enabled: boolean;
  language: 'es' | 'en';
  gender: 'female' | 'male';
  rate: number;
  autoSpeak: boolean;
  listenContinuous: boolean;
}

export interface ProjectVersionSnapshot {
  id: string;
  label: string;
  createdAt: number;
  pages: PageDocument[];
}

export interface PrintProject {
  id: string;
  name: string;
  clientName?: string;
  notes?: string;
  unit: UnitType;
  pages: PageDocument[];
  activePageId: string;
  headerFooter?: HeaderFooterSettings;
  /** Present only for CVs created/updated inside Print App's guided questionnaire wizard. */
  cvQuestionnaireData?: {
    templateId: string;
    accentColor: string;
    data: {
      fullName: string;
      roleTitle: string;
      address: string;
      phone: string;
      email: string;
      photoAssetId?: string;
      objective: string;
      birthDate: string;
      birthPlace: string;
      documentId: string;
      nationality: string;
      maritalStatus: string;
      education: Array<{ label: string; value: string }>;
      experience: Array<{ label: string; value: string }>;
      skills: string;
      languages: string;
      references: Array<{ label: string; value: string }>;
    };
  };
  createdAt: number;
  updatedAt: number;
  lastAutoSavedAt?: number;
  aiCompanionNotes?: string[];
  aiSummaryCache?: {
    summary: string;
    keyPoints: string[];
    updatedAt: number;
  };
}

export type PrintJobStatus =
  | 'Preparado'
  | 'En espera'
  | 'Enviado'
  | 'Interrumpido'
  | 'Completado';

export interface PrintJobPageRecord {
  pageNumber: number;
  pageId: string;
  pageTitle: string;
  sentToPrinter: boolean;
  confirmedPrinted: boolean;
}

export interface PrintJob {
  id: string;
  projectId: string;
  projectName: string;
  createdAt: number;
  updatedAt: number;
  copies: number;
  paperSummary: string;
  orientation: PaperOrientation;
  marginsMm: MarginsMm;
  status: PrintJobStatus;
  pages: PrintJobPageRecord[];
  notes?: string;
}

export interface CustomColorPalette {
  id: string;
  name: string;
  colors: string[];
}

export type CursorSize = 'compact' | 'normal' | 'large';
export type CursorVisualStyle = 'print-app' | 'classic' | 'minimal';
export type CursorContrast = 'standard' | 'high';

export interface CursorConfig {
  size: CursorSize;
  sizePx?: number;
  style: CursorVisualStyle;
  contrast: CursorContrast;
  showInteractionIndicators: boolean;
}

export type BackgroundGradientPreset =
  | 'obsidian-purple'
  | 'midnight-indigo'
  | 'deep-cyan'
  | 'graphite-neutral'
  | 'emerald-night'
  | 'follow-accent'
  | 'custom';

export interface AppSettings {
  id: 'default';
  defaultUnit: UnitType;
  defaultPaperPreset: PaperPresetId;
  defaultOrientation: PaperOrientation;
  defaultMarginMm: number;
  defaultSpacingMm: number;
  snapToGuides: boolean;
  showMarginGuides: boolean;
  showRulers: boolean;
  showGrid: boolean;
  gridSizeMm: number;
  snapToGrid: boolean;
  themeMode: 'light' | 'dark';
  accentType: 'solid' | 'gradient';
  accentColor: string;
  accentGradientTo: string;
  buttonColorMode?: 'follow-accent' | 'custom';
  buttonColorType?: 'solid' | 'gradient';
  buttonColor?: string;
  buttonColorTo?: string;
  bgGradientPreset?: BackgroundGradientPreset;
  bgGradientFrom?: string;
  bgGradientTo?: string;
  bgGradientIntensity?: number;
  recentColors: string[];
  favoriteColors: string[];
  customPalettes?: CustomColorPalette[];
  bucketTolerance?: number;
  quickActions: string[];
  spellCheckEnabled?: boolean;
  customTextStyles?: TextStyleDefinition[];
  cursorConfig?: CursorConfig;
  eraserSizeMm?: number;
  dragDropWobbleEnabled?: boolean;
  dragDropWobbleStrength?: number;
  smoothTransitionsEnabled?: boolean;
  boingDropEnabled?: boolean;
  mouseSwayEnabled?: boolean;
  uiDensity?: 'comfortable' | 'compact';
  uiCornerStyle?: 'rounded' | 'sharp';
  autoCheckUpdates?: boolean;
  autoDownloadUpdates?: boolean;
  cvRepoEnabled?: boolean;
  cvRepoFolderPath?: string;
  cvRepoAutoSave?: boolean;
  cvRepoSavePdf?: boolean;
  cvRepoSaveBackup?: boolean;
  cvRepoNamePattern?: 'nombre' | 'cv-nombre' | 'cv-nombre-fecha';
  pricingCalculatorEnabled?: boolean;
  pricingConfig?: PricingCalculatorConfig;
  aiPermissions?: AiPermissionsConfig;
  aiVoice?: AiVoiceConfig;
  aiCompanionMemory?: string[];
}

export interface PricingCalculatorConfig {
  currencySymbol: string;
  baseColorPrice: number;
  baseBwPrice: number;
  pricePerStep: number;
  pointsPerStep: number;
  minPagePrice: number;
  sizeSmallPoints: number;
  sizeMediumPoints: number;
  sizeLargePoints: number;
  pointsPerImage: number;
  mediumColorComplexityPoints: number;
  highColorComplexityPoints: number;
  pointsPerEdit: number;
  duplexDiscountPoints: number;
  scannerPrice?: number;
}

export type GridPresetId = '2' | '4' | '6' | '9' | '12' | 'custom';

export interface GridConfig {
  preset: GridPresetId;
  columns: number;
  rows: number;
  spacingMm: number;
  fillCrop: boolean;
  autoRotateToMatchCell: boolean;
}

export type AppView = 'projects' | 'editor' | 'print' | 'queue' | 'settings';

export type RibbonCategory =
  | 'inicio'
  | 'insertar'
  | 'diseno'
  | 'revisar'
  | 'vista'
  | 'complementos'
  | 'helper';

export type LeftPanelTab =
  | 'select'
  | 'text'
  | 'images'
  | 'elements'
  | 'draw'
  | 'layers'
  | 'addons'
  | 'ai';

export type PrintScopeMode = 'all' | 'current' | 'range' | 'selection';
export type PrintMarginPreset = 'original' | 'normal' | 'narrow' | 'wide';

export type PrintPaperFormat = 'Original' | 'Carta' | 'A4' | 'Oficio' | 'Legal' | 'A3';

export interface PrintCenterConfig {
  printerName: string;
  copies: number;
  collate: boolean;
  scope: PrintScopeMode;
  pageRange: string;
  duplex: 'single' | 'double';
  orientation: PaperOrientation;
  paperFormat: PrintPaperFormat;
  marginPreset: PrintMarginPreset;
  pagesPerSheet: 1 | 2 | 4;
  quality: 'draft' | 'normal' | 'high';
  colorMode: 'color' | 'grayscale';
}

export type RightInspectorTab = 'properties' | 'format' | 'layers' | 'paper';

export type DrawingTool =
  | 'select'
  | 'text'
  | 'pen'
  | 'connector'
  | 'selection-brush'
  | 'pencil'
  | 'brush'
  | 'eraser'
  | 'bucket'
  | 'eyedropper'
  | 'pan'
  | 'zoom'
  | 'measure';

export interface DocumentHeadingItem {
  id: string;
  pageId: string;
  pageIndex: number;
  level: 1 | 2 | 3;
  text: string;
  source: 'document' | 'textbox';
  elementId?: string;
}

export function isImageElement(el: PageElement): el is PageImageElement {
  return !el.kind || el.kind === 'image';
}

export function isShapeElement(el: PageElement): el is PageShapeElement {
  return el.kind === 'shape';
}

export function isIconElement(el: PageElement): el is PageIconElement {
  return el.kind === 'icon';
}

export function isDrawingElement(el: PageElement): el is PageDrawingElement {
  return el.kind === 'drawing';
}

export function isTextElement(el: PageElement): el is PageTextElement {
  return el.kind === 'text';
}
