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
  locked?: boolean;
  anchoring?: ElementAnchoring;
  shadow?: ShadowStyle;
  templateGroupId?: string;
  groupId?: string;
  cardMeta?: CardTemplateMeta;
  /** Stable cross-slide identity used by Morph transitions. */
  motionKey?: string;
  animations?: ElementAnimation[];
  visualEffects?: ElementVisualEffects;
  motionPath?: MotionPathDef;
  parallaxDepth?: number;
  textAnimation?: TextAnimationConfig;
  mask?: ElementMaskConfig;
  altText?: string;
  // v9.0.0 Expansion ecosystem (all optional & backwards-compatible)
  warp?: WarpStudioConfig;
  dataFlowBinding?: DataFlowBinding;
  dataMotion?: DataMotionBinding;
  layerSyncGroupId?: string;
  smartCallout?: SmartCalloutConfig;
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
  wrapMode?: ImageWrapMode;
}

export interface PageIconElement extends BasePageElement {
  kind: 'icon';
  iconKind: 'svg' | 'emoji' | 'symbol';
  iconKey: string;
  color: string;
  fill?: FillStyle;
  lockAspectRatio?: boolean;
  wrapMode?: ImageWrapMode;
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

export type ChartKind =
  | 'bar'
  | 'column'
  | 'line'
  | 'area'
  | 'pie'
  | 'donut'
  | 'scatter'
  | 'radar';

export interface ChartSeries {
  id: string;
  name: string;
  color: string;
  values: number[];
}

export interface PageChartElement extends BasePageElement {
  kind: 'chart';
  chartKind: ChartKind;
  title?: string;
  subtitle?: string;
  labels: string[];
  series: ChartSeries[];
  showLegend?: boolean;
  showGrid?: boolean;
  showValues?: boolean;
  backgroundColor?: string;
  borderColor?: string;
  cornerRadiusMm?: number;
  textColor?: string;
  accentColor?: string;
  animateProgress?: boolean;
  focusPoint?: FocusPointConfig;
  morphData?: MorphDataConfig;
}

export type InfographicKind =
  | 'process'
  | 'timeline'
  | 'pyramid'
  | 'comparison'
  | 'orgchart'
  | 'kpi-strip'
  | 'cycle'
  | 'funnel';

export interface InfographicItem {
  id: string;
  title: string;
  subtitle?: string;
  value?: string;
  color?: string;
  icon?: string;
}

export interface PageInfographicElement extends BasePageElement {
  kind: 'infographic';
  infographicKind: InfographicKind;
  title?: string;
  items: InfographicItem[];
  accentColor: string;
  secondaryColor?: string;
  textColor?: string;
  backgroundColor?: string;
  cornerRadiusMm?: number;
}

export interface PageVideoElement extends BasePageElement {
  kind: 'video';
  src?: string;
  assetId?: string;
  posterDataUrl?: string;
  title?: string;
  autoplay?: boolean;
  triggerMode?: 'auto' | 'click';
  loop?: boolean;
  muted?: boolean;
  volume?: number; // 0..1
  trimStartSec?: number;
  trimEndSec?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  durationSec?: number;
  cornerRadiusMm?: number;
  border?: StrokeStyle;
}

export interface PageAudioElement extends BasePageElement {
  kind: 'audio';
  src?: string;
  assetId?: string;
  title?: string;
  autoplay?: boolean;
  triggerMode?: 'auto' | 'click';
  loop?: boolean;
  muted?: boolean;
  volume?: number; // 0..1
  trimStartSec?: number;
  trimEndSec?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  durationSec?: number;
  accentColor?: string;
}

export type PageElement =
  | PageImageElement
  | PageShapeElement
  | PageIconElement
  | PageDrawingElement
  | PageTextElement
  | PageChartElement
  | PageInfographicElement
  | PageVideoElement
  | PageAudioElement;

// ── v9.0.0 Presentations, Transitions, Motion Graphics & Timeline Types ──────

export type ProjectType = 'document' | 'presentation' | 'screenplay';

export type SlideAspectRatio = '16:9' | '4:3' | '16:10' | 'custom';

export type SlideLayoutId =
  | 'title'
  | 'title-subtitle'
  | 'section-header'
  | 'two-column'
  | 'comparison'
  | 'title-content'
  | 'caption-media'
  | 'kpi-dashboard'
  | 'timeline'
  | 'blank'
  | 'quote'
  | 'big-number'
  | 'closing';

export type TransitionType =
  | 'none'
  | 'fade'
  | 'dissolve'
  | 'cut'
  | 'push'
  | 'slide'
  | 'cover'
  | 'uncover'
  | 'wipe'
  | 'zoom'
  | 'split'
  | 'blinds'
  | 'checkerboard'
  | 'circle'
  | 'diamond'
  | 'morph'
  | 'rotate'
  | 'cube'
  | 'perspective'
  | 'flip'
  | 'reveal'
  | 'blur'
  | 'mask';

export type TransitionDirection = 'left' | 'right' | 'up' | 'down' | 'in' | 'out';

export type EasingName =
  | 'linear'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'sineInOut'
  | 'quadOut'
  | 'cubicInOut'
  | 'quartOut'
  | 'quintOut'
  | 'expoOut'
  | 'circInOut'
  | 'backOut'
  | 'elasticOut'
  | 'bounceOut'
  | 'custom';

export interface EasingDef {
  name: EasingName;
  bezier?: [number, number, number, number];
}

export interface SlideTransition {
  type: TransitionType;
  durationMs: number;
  delayMs?: number;
  direction?: TransitionDirection;
  easing?: EasingDef;
  advanceAfterMs?: number;
  advanceOnClick?: boolean;
  soundCue?: 'none' | 'chime' | 'click' | 'whoosh';
}

export type AnimatableProperty =
  | 'x'
  | 'y'
  | 'width'
  | 'height'
  | 'scaleX'
  | 'scaleY'
  | 'rotation'
  | 'opacity'
  | 'blur'
  | 'glow'
  | 'fillColor'
  | 'progress';

export interface AnimationKeyframe {
  id: string;
  timeOffsetMs: number; // relative to animation start
  property: AnimatableProperty;
  value: number | string;
  easing?: EasingDef;
}

export type AnimationCategory = 'entrance' | 'emphasis' | 'exit' | 'motion' | 'keyframe';

export type AnimationEffectId =
  | 'fadeIn'
  | 'fadeOut'
  | 'slideInLeft'
  | 'slideInRight'
  | 'slideInUp'
  | 'slideInDown'
  | 'slideOutLeft'
  | 'slideOutRight'
  | 'slideOutUp'
  | 'slideOutDown'
  | 'zoomIn'
  | 'zoomOut'
  | 'pop'
  | 'bounce'
  | 'rotateIn'
  | 'flipIn'
  | 'blurIn'
  | 'elasticMove'
  | 'float'
  | 'pulse'
  | 'shake'
  | 'drift'
  | 'overshoot'
  | 'spring'
  | 'revealWipe'
  | 'lightSweep'
  | 'cinematicIn'
  | 'cinematicOut'
  | 'focus'
  | 'parallax'
  | 'customKeyframes';

export interface ElementAnimation {
  id: string;
  name?: string;
  category: AnimationCategory;
  effect: AnimationEffectId;
  startMs: number;
  durationMs: number;
  delayMs?: number;
  easing: EasingDef;
  trigger: 'onLoad' | 'onClick' | 'withPrevious' | 'afterPrevious';
  repeat?: number; // 0 = once, -1 = infinite
  yoyo?: boolean;
  direction?: TransitionDirection;
  intensity?: number; // 0.1..2
  keyframes?: AnimationKeyframe[];
}

export type MotionPathKind = 'linear' | 'curved' | 'arc' | 'circle' | 'ellipse' | 'custom';

export interface MotionPathPoint {
  xMm: number; // offset relative to element base center
  yMm: number;
  cx1Mm?: number;
  cy1Mm?: number;
  cx2Mm?: number;
  cy2Mm?: number;
}

export interface MotionPathDef {
  id: string;
  kind: MotionPathKind;
  points: MotionPathPoint[];
  startMs: number;
  durationMs: number;
  easing?: EasingDef;
  orientToPath?: boolean;
  loop?: boolean;
  closed?: boolean;
}

export interface MotionPreset {
  id: string;
  name: string;
  description: string;
  category: AnimationCategory;
  effect: AnimationEffectId;
  durationMs: number;
  easing: EasingDef;
  direction?: TransitionDirection;
  intensity?: number;
  keyframes?: Omit<AnimationKeyframe, 'id'>[];
  isCustom?: boolean;
}

export interface ElementVisualEffects {
  blurPx?: number;
  glowColor?: string;
  glowBlurPx?: number;
  brightness?: number;
  contrast?: number;
  saturate?: number;
  maskReveal?: 'none' | 'left' | 'right' | 'top' | 'bottom' | 'center' | 'circle';
  maskProgress?: number; // 0..1
  lightSweep?: boolean;
  lightSweepSpeedSec?: number;
  pulse?: boolean;
  shake?: boolean;
  particles?: 'none' | 'dust' | 'confetti' | 'sparks' | 'snow';
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay';
}

export interface ElementMaskConfig {
  shape: 'none' | 'rect' | 'rounded' | 'circle' | 'diamond' | 'ellipse' | 'polygon';
  insetPct?: number;
  radiusPct?: number;
}

export type TextAnimationUnit = 'block' | 'line' | 'word' | 'char';
export type TextAnimationStyle =
  | 'none'
  | 'typewriter'
  | 'fade'
  | 'slide'
  | 'reveal'
  | 'wave'
  | 'stagger'
  | 'scale'
  | 'rotate'
  | 'blur'
  | 'pop'
  | 'split'
  | 'bounce';

export interface TextAnimationConfig {
  enabled: boolean;
  unit: TextAnimationUnit;
  style: TextAnimationStyle;
  startMs: number;
  durationMs: number;
  staggerMs: number;
  easing?: EasingDef;
}

export interface TimelineMarker {
  id: string;
  timeMs: number;
  label: string;
  color?: string;
}

export interface SlideSection {
  id: string;
  name: string;
  collapsed?: boolean;
  color?: string;
}

export interface SlideThemePalette {
  id: string;
  name: string;
  background: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentAlt: string;
  displayFont: string;
  bodyFont: string;
  isDark?: boolean;
}

export interface MasterSlideDef {
  id: string;
  name: string;
  backgroundFill?: FillStyle;
  palette: SlideThemePalette;
  footerText?: string;
  showSlideNumber?: boolean;
  elements?: PageElement[];
}

export interface PresentationSettings {
  fps: 24 | 30 | 60;
  aspectRatio: SlideAspectRatio;
  themeId?: string;
  palette?: SlideThemePalette;
  masterSlides?: MasterSlideDef[];
  sections?: SlideSection[];
  customMotionPresets?: MotionPreset[];
  autoLoopShow?: boolean;
  showProgressBar?: boolean;
  defaultTransition?: SlideTransition;
  // v9.0.0 Expansion ecosystem stores
  ghostFrame?: GhostFrameConfig;
  dataFlow?: DataFlowStore;
  layerSyncGroups?: LayerSyncGroup[];
  scenes?: SceneFlowScene[];
  snapMotionPresets?: SnapMotionPreset[];
  customShortcuts?: Record<string, string>;
}

// ── v9.0.0 Expansion: GhostFrame, DataFlow, FocusPoint, MorphData & Ecosystem ──

export interface GhostFrameConfig {
  enabled: boolean;
  shortcut: string; // default 'Shift+O'
  prevCount: number; // 1..4
  nextCount: number; // 1..4
  opacity: number; // 0.08..0.65
  prevColor: string; // blueish default '#3B82F6'
  nextColor: string; // orangeish default '#F97316'
  distanceScale: number; // 0.5..2
  selectedOnly: boolean;
  showAllAnimated: boolean;
  showPrev: boolean;
  showNext: boolean;
  progressiveFalloff: boolean;
}

export type DataFlowValueFormat = 'number' | 'percent' | 'currency' | 'date' | 'text';
export type DataFlowScopeMode = 'global' | 'keep-last' | 'slide-override' | 'formula';

export interface DataFlowColumn {
  id: string;
  name: string;
  format: DataFlowValueFormat;
}

export interface DataFlowRow {
  id: string;
  label: string;
  cells: Record<string, number | string>;
  /** Optional per-slide overrides keyed by slideId -> columnId -> value */
  slideOverrides?: Record<string, Record<string, number | string>>;
}

export interface DataFlowDataset {
  id: string;
  name: string;
  columns: DataFlowColumn[];
  rows: DataFlowRow[];
  updatedAt: number;
  sourceName?: string;
}

export interface DataFlowHistoryEntry {
  at: number;
  value: number | string;
  slideId?: string;
  note?: string;
}

export interface DataFlowVariable {
  id: string;
  name: string; // identifier used in formulas e.g. Ingresos
  value: number | string;
  formula?: string; // e.g. '=SUM(Ventas.Q1)' or '=Ingresos-Gastos'
  scope: DataFlowScopeMode;
  format: DataFlowValueFormat;
  description?: string;
  slideOverrides?: Record<string, number | string>;
  history?: DataFlowHistoryEntry[];
  updatedAt: number;
}

export interface DataFlowStore {
  datasets: DataFlowDataset[];
  variables: DataFlowVariable[];
  autoUpdate: boolean;
}

export interface DataFlowBinding {
  enabled: boolean;
  datasetId?: string;
  variableId?: string;
  /** Maps chart series index/id to dataset columnId */
  columnIds?: string[];
  labelColumnId?: string;
  /** Optional template for text elements, e.g. 'Total: {{Ingresos}}' */
  textTemplate?: string;
  autoUpdate: boolean;
  lastSyncedAt?: number;
}

export interface FocusPointItem {
  categoryIndex: number;
  label?: string;
  intensity: number; // 0.2..2
  separationPx: number; // 0..28
  scale: number; // 1..1.28
  glow: boolean;
  outlineColor?: string;
  accentColor?: string;
  note?: string;
  showPercent?: boolean;
  revealOrder?: number; // 1..3 for progressive reveal
}

export interface FocusPointConfig {
  enabled: boolean;
  items: FocusPointItem[]; // max 3 simultaneous
  restOpacity: number; // 0.15..0.85
  progressiveReveal: boolean;
  durationMs: number;
  easing?: EasingDef;
}

export type MorphDataMode =
  | 'direct'
  | 'smooth'
  | 'shift'
  | 'transform'
  | 'cinematic'
  | 'custom';

export type MorphDataTrigger =
  | 'immediate'
  | 'onSlideEnter'
  | 'onAnimationStart'
  | 'onTrigger'
  | 'duringTransition'
  | 'timeline';

export interface MorphDataConfig {
  enabled: boolean;
  mode: MorphDataMode;
  trigger: MorphDataTrigger;
  durationMs: number;
  easing?: EasingDef;
  stableKey?: string;
  timelineAtMs?: number;
}

export interface WarpPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface WarpKeyframe {
  id: string;
  timeMs: number;
  points: WarpPoint[];
}

export interface WarpStudioConfig {
  enabled: boolean;
  gridCols: number; // >= 2 (e.g. 2, 3, 4)
  gridRows: number; // >= 2 (e.g. 2, 3, 4)
  points: WarpPoint[]; // length = gridCols * gridRows
  presetId?: string;
  keyframes?: WarpKeyframe[];
}

export type LayerSyncProperty =
  | 'text'
  | 'font'
  | 'colors'
  | 'position'
  | 'size'
  | 'opacity'
  | 'effects'
  | 'chartConfig'
  | 'dataFlow';

export interface LayerSyncMember {
  slideId: string;
  elementId: string;
}

export interface LayerSyncGroup {
  id: string;
  name: string;
  category: 'identidad' | 'encabezado' | 'logo' | 'indicador' | 'decorativo';
  properties: LayerSyncProperty[];
  masterSlideId: string;
  masterElementId: string;
  members: LayerSyncMember[];
}

export type DataMotionProperty =
  | 'translateX'
  | 'translateY'
  | 'scale'
  | 'opacity'
  | 'rotation'
  | 'color'
  | 'progress'
  | 'blur';

export type DataMotionConditionOp = '>' | '<' | '>=' | '<=' | '===' | 'change';

export interface DataMotionRule {
  id: string;
  op: DataMotionConditionOp;
  threshold: number | string;
  outputValue: number | string;
  label?: string;
}

export interface DataMotionBinding {
  enabled: boolean;
  variableId: string;
  property: DataMotionProperty;
  inputMin: number;
  inputMax: number;
  outputMin: number;
  outputMax: number;
  mode: 'continuous' | 'spring' | 'step' | 'conditional';
  durationMs: number;
  easing?: EasingDef;
  rules?: DataMotionRule[];
}

export interface SmartCalloutConfig {
  enabled: boolean;
  targetElementId: string;
  targetChartIndex?: number;
  variableId?: string;
  label: string;
  body?: string;
  connectorStyle: 'straight' | 'curved' | 'elbow';
  accentColor: string;
  showArrow: boolean;
  showDelta?: boolean;
  autoAvoid?: boolean;
  offsetXMm: number;
  offsetYMm: number;
}

export type SceneFlowCategory =
  | 'intro'
  | 'context'
  | 'problem'
  | 'development'
  | 'comparison'
  | 'conclusion';

export interface SceneFlowScene {
  id: string;
  name: string;
  category: SceneFlowCategory;
  slideIds: string[];
  color: string;
  sharedBackground?: string;
  transitionIn?: SlideTransition;
  collapsed?: boolean;
}

export interface SnapMotionPreset {
  id: string;
  name: string;
  category: 'entrada' | 'enfasis' | 'salida' | 'datos' | 'cinematico' | 'personalizado';
  description?: string;
  favorite?: boolean;
  animations: Omit<ElementAnimation, 'id'>[];
  durationMs: number;
  builtIn?: boolean;
}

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

export export interface HeaderFooterBandConfig {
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
  /** Word-compatible distance from the physical page edge to the header/footer baseline band. */
  headerDistanceMm?: number;
  footerDistanceMm?: number;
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
  // v9.0.0 presentation slide metadata (optional, backwards-compatible)
  hidden?: boolean;
  sectionId?: string;
  masterSlideId?: string;
  speakerNotes?: string;
  transition?: SlideTransition;
  layoutId?: SlideLayoutId;
  durationSec?: number;
  markers?: TimelineMarker[];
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

export type GeminiTtsVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export interface AiVoiceConfig {
  enabled: boolean;
  language: 'es' | 'en';
  gender: 'female' | 'male';
  rate: number;
  autoSpeak: boolean;
  listenContinuous: boolean;
  ttsEngine?: 'gemini' | 'browser';
  ttsVoiceName?: GeminiTtsVoiceName;
  ttsExpressive?: boolean;
}

export interface ProjectVersionSnapshot {
  id: string;
  label: string;
  createdAt: number;
  pages: PageDocument[];
  screenplay?: ScreenplayDocument;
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
  /** v9.0.0 project modality. Defaults to 'document' for all legacy projects. */
  projectType?: ProjectType;
  presentationSettings?: PresentationSettings;
  screenplay?: ScreenplayDocument;
}

// ── Screenplay Studio Types (Trelby-inspired Semantic Engine) ────────────────

export type ScreenplayElementType =
  | 'scene'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'shot'
  | 'act'
  | 'note';

export type ScreenplayPaperSize = 'Letter' | 'A4';

export type ScreenplayProfileId =
  | 'cine'
  | 'television'
  | 'cortometraje'
  | 'animacion'
  | 'documental'
  | 'videojuego'
  | 'publicidad'
  | 'personalizado';

export type ScreenplayViewMode = 'pages' | 'continuous' | 'draft' | 'fullscreen';

export interface ScreenplayBlock {
  id: string;
  type: ScreenplayElementType;
  text: string;
  sceneNumber?: string;
  bookmarked?: boolean;
  bookmarkLabel?: string;
  colorTag?: string;
  updatedAt?: number;
}

export interface ScreenplayCharacter {
  id: string;
  name: string;
  normalizedName: string;
  alias?: string;
  description?: string;
  notes?: string;
  locked?: boolean;
}

export interface ScreenplaySceneNote {
  sceneBlockId: string;
  note: string;
  status?: 'borrador' | 'revision' | 'aprobada';
}

export interface ScreenplayElementRule {
  label: string;
  shortLabel: string;
  shortcut: string;
  description: string;
  leftInch: number;
  rightInch: number;
  spaceBeforeLines: number;
  uppercase: boolean;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
}

export interface ScreenplayKeyboardFlowRule {
  enterNext: ScreenplayElementType;
  enterEmptyNext: ScreenplayElementType;
  tabNext: ScreenplayElementType;
}

export interface ScreenplayFormatSettings {
  profileId: ScreenplayProfileId;
  profileName: string;
  paperSize: ScreenplayPaperSize;
  marginsInch: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  fontFamily: string;
  fontSizePt: number;
  lineHeightPt: number;
  showSceneNumbers: boolean;
  sceneNumberPosition: 'both' | 'left' | 'right';
  showPageNumbers: boolean;
  firstPageNumbered: boolean;
  headerText: string;
  footerText: string;
  continuationLabel: string;
  moreLabel: string;
  enableDialogueContinuation: boolean;
  includeNotesInExport: boolean;
  smartAutoDetect: boolean;
  autoUppercase: boolean;
  autocompleteEnabled: boolean;
  autocompleteCharacters: boolean;
  autocompleteLocations: boolean;
  autocompleteTimes: boolean;
  autocompleteTransitions: boolean;
  keyboardFlow: Record<ScreenplayElementType, ScreenplayKeyboardFlowRule>;
  elements: Record<ScreenplayElementType, ScreenplayElementRule>;
}

export interface ScreenplayCoverPage {
  enabled: boolean;
  title: string;
  credit: string;
  author: string;
  source: string;
  draftDate: string;
  contact: string;
  copyright: string;
}

export interface ScreenplayDocument {
  blocks: ScreenplayBlock[];
  characters: ScreenplayCharacter[];
  sceneNotes: Record<string, ScreenplaySceneNote>;
  format: ScreenplayFormatSettings;
  coverPage: ScreenplayCoverPage;
  viewMode: ScreenplayViewMode;
  revisionsLabel?: string;
  watermarkText?: string;
  templateId?: string;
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

export type BaseThemeId =
  | 'diurno'
  | 'obsidian'
  | 'papel'
  | 'pizarra'
  | 'bosque'
  | 'medianoche';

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
  baseTheme?: BaseThemeId;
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
  /** Centralized Presentation Editor preferences (persisted locally in IndexedDB). */
  presentationPrefs?: PresentationEditorPrefs;
}

export interface PresentationEditorPrefs {
  // Interfaz
  uiDensity: 'comfortable' | 'compact';
  iconSize: 'normal' | 'compact';
  showSlidePanel: boolean;
  showInspector: boolean;
  // Navegación (wheelSlideNavEnabled MUST default to false)
  wheelSlideNavEnabled: boolean;
  wheelInvert: boolean;
  wheelSensitivity: number; // 0.5 .. 2
  ctrlWheelZoom: boolean;
  plainWheelZoom: boolean;
  middleMousePan: boolean;
  shortcuts: {
    prevSlide: string;
    nextSlide: string;
    firstSlide: string;
    lastSlide: string;
    zoomIn: string;
    zoomOut: string;
    zoomFit: string;
    panTool: string;
    ghostFrame: string;
  };
  // Edición
  showGrid: boolean;
  snapToGrid: boolean;
  gridSizeMm: number;
  smartGuides: boolean;
  keepAspectOnResize: boolean;
  // Animación (timelineVisible MUST default to false)
  timelineVisible: boolean;
  fps: 24 | 30 | 60;
  // Presentación
  showProgressBar: boolean;
  autoLoopShow: boolean;
  advanceOnClick: boolean;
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
  | 'helper'
  | 'archivo'
  | 'transiciones'
  | 'animaciones'
  | 'motion'
  | 'presentacion';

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

export function isChartElement(el: PageElement): el is PageChartElement {
  return el.kind === 'chart';
}

export function isInfographicElement(el: PageElement): el is PageInfographicElement {
  return el.kind === 'infographic';
}

export function isVideoElement(el: PageElement): el is PageVideoElement {
  return el.kind === 'video';
}

export function isAudioElement(el: PageElement): el is PageAudioElement {
  return el.kind === 'audio';
}

export function isPresentationProject(project?: PrintProject | null): boolean {
  return project?.projectType === 'presentation';
}

export function isScreenplayProject(project?: PrintProject | null): boolean {
  return project?.projectType === 'screenplay' || Boolean(project?.screenplay);
}
