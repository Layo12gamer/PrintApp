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

export type ShapeCategory = 'basicas' | 'lineas' | 'diagramas' | 'decorativas';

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
  | 'arrow'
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
  | 'custom-path';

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
  config: SmartTemplateConfig;
  paperPreset?: PaperPresetId;
  orientation?: PaperOrientation;
  marginsMm?: MarginsMm;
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
  uniqueFooter?: boolean;
  customFooter?: string;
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
  createdAt: number;
  updatedAt: number;
  lastAutoSavedAt?: number;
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
  recentColors: string[];
  favoriteColors: string[];
  customPalettes?: CustomColorPalette[];
  bucketTolerance?: number;
  quickActions: string[];
  spellCheckEnabled?: boolean;
  customTextStyles?: TextStyleDefinition[];
  cursorConfig?: CursorConfig;
  eraserSizeMm?: number;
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

export interface PrintCenterConfig {
  printerName: string;
  copies: number;
  collate: boolean;
  scope: PrintScopeMode;
  pageRange: string;
  duplex: 'single' | 'double';
  orientation: PaperOrientation;
  paperFormat: 'Carta' | 'A4' | 'Oficio' | 'Legal';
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
