import React, { useEffect, useRef, useState } from 'react';
import {
  ActiveSelection,
  Canvas,
  FabricImage,
  FabricObject,
  Line,
  Path,
  PencilBrush,
  Point,
  Rect,
  util,
} from 'fabric';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  FastForward,
  Lasso,
  Maximize2,
  MessageSquarePlus,
  MousePointer2,
  Move,
  PaintBucket,
  PanelLeftOpen,
  PenTool,
  Pipette,
  Plus,
  RotateCcw,
  Scissors,
  Send,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { HelperPendingEdit } from '../lib/helperTypes';
import type { ActiveStudioDrag } from '../lib/studioDrag';
import {
  CURSOR_URI,
  getCanvasToolCursor,
  getFabricResizeCursor,
} from '../lib/cursors';
import {
  buildCssFilterString,
  getAssetObjectUrl,
  hasNonDefaultAdjustments,
} from '../lib/imageUtils';
import {
  fromMm,
  mmToScenePx,
  SCENE_PX_PER_MM,
  scenePxToMm,
} from '../lib/paperFormats';
import {
  extractWrapObstaclesForPage,
  renderPageDocumentBodyToCanvas,
  renderRichHtmlToCanvas,
} from '../lib/richTextRenderer';
import {
  drawRoundedRectIndividual,
  drawVectorNodesPathOnCtx,
  isCuadroShape,
  isLineLikeShape,
  isMarcoShape,
  normalizeCornerRadiiMm,
  renderCompleteShapeOnCtx,
  resolveCanvasFill,
  VECTOR_ICONS,
} from '../lib/vectorLibrary';
import {
  getHeaderFooterBandRectMm,
  resolvePageHeaderFooter,
} from '../lib/headerFooterUtils';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type ConnectorMode,
  type DrawingTool,
  type FillStyle,
  type ImageCropRect,
  type LeftPanelTab,
  type PageDocument,
  type PageDrawingElement,
  type PageElement,
  type PageIconElement,
  type PageImageElement,
  type PageShapeElement,
  type PageTextElement,
  type PrintProject,
  type ShapeKind,
  type UnitType,
  type VectorPathNode,
} from '../types/print';
import type { ContextMenuKind } from './ContextMenu';
import { PageSheetRenderer } from './PageSheetRenderer';
import {
  RichTextSurface,
  type ActiveTextFormatState,
  type CapturedInlineFormat,
  type RichTextCommandApi,
} from './RichTextSurface';
import { VectorPenOverlay } from './VectorPenOverlay';
import { DocumentCommentsOverlay } from './DocumentCommentsOverlay';

interface EditorCanvasProps {
  page: PageDocument;
  pageNumber: number;
  totalPages: number;
  unit: UnitType;
  zoom: number;
  selectedElementIds: string[];
  showRulers: boolean;
  showGrid: boolean;
  gridSizeMm: number;
  snapToGrid: boolean;
  showMarginGuides: boolean;
  snapToGuides: boolean;
  drawingTool: DrawingTool;
  drawingColor: string;
  drawingWidthMm: number;
  drawingOpacity?: number;
  drawingStrokeStyle?: 'solid' | 'dashed' | 'dotted';
  eraserSizeMm?: number;
  pendingShapeToDraw?: ShapeKind | null;
  activeFill: FillStyle;
  editingVectorElementId: string | null;
  spellCheckEnabled: boolean;
  textEditingTarget: 'none' | 'document' | string;
  formatPainterArmed: CapturedInlineFormat | null;
  wordCountText?: string;
  richTextApiRef: React.MutableRefObject<RichTextCommandApi | null>;
  onZoomChange: (zoom: number) => void;
  onSelectElements: (ids: string[]) => void;
  onUpdateElements: (elements: PageElement[]) => void;
  onDeleteElementById: (id: string) => void;
  onDropFiles: (
    files: File[],
    dropTarget?: { xMm: number; yMm: number; pageId: string }
  ) => void;
  onThumbnailGenerated: (pageId: string, dataUrl: string) => void;
  onOpenContextMenu: (
    clientX: number,
    clientY: number,
    kind: ContextMenuKind,
    element: PageElement | null,
    targetPage?: PageDocument | null
  ) => void;
  onSetTextEditingTarget: (target: 'none' | 'document' | string) => void;
  onChangeDocumentHtml: (html: string) => void;
  onChangeTextBoxHtml: (elementId: string, html: string) => void;
  onInsertTextBoxAt: (xMm: number, yMm: number) => void;
  onFinishDrawShape?: (
    shapeType: ShapeKind,
    bounds: {
      centerXMm: number;
      centerYMm: number;
      widthMm: number;
      heightMm: number;
    }
  ) => void;
  onCancelPendingShape?: () => void;
  onDocumentOverflow?: (overflowHtml: string) => void;
  onDocumentPageBreak?: (trailingHtml: string) => void;
  onDocumentMergePrevious?: () => void;
  onPasteImageBlob?: (blob: Blob) => void;
  onConsumeFormatPainter: () => void;
  onSelectionFormatChange: (state: ActiveTextFormatState) => void;
  onPickEyedropperColor: (hex: string) => void;
  onBucketFillElement: (elementId: string) => void;
  onBucketFloodFillImage: (elementId: string, normX: number, normY: number) => void;
  onCreateVectorPath: (
    nodes: VectorPathNode[],
    closed: boolean,
    bounds: {
      centerXMm: number;
      centerYMm: number;
      widthMm: number;
      heightMm: number;
    }
  ) => void;
  onUpdateVectorElement: (
    elementId: string,
    nextNodes: VectorPathNode[],
    nextClosed: boolean,
    bounds: {
      centerXMm: number;
      centerYMm: number;
      widthMm: number;
      heightMm: number;
    }
  ) => void;
  onConvertDrawingToShape: (elementId: string) => void;
  onExitVectorEditing: () => void;
  zoomCommandRef?: React.MutableRefObject<
    ((mode: 'fit' | 'full' | 'width' | 'center') => void) | null
  >;
  project?: PrintProject;
  allPages?: PageDocument[];
  viewLayout?: 'single' | 'double' | 'continuous';
  onSelectPage?: (pageId: string) => void;
  onAddPage?: () => void;
  onSyncTemplateGroupSize?: (
    groupId: string,
    widthScaleRatio: number,
    heightScaleRatio: number
  ) => void;
  accentColor?: string;
  helperPendingEdit?: HelperPendingEdit | null;
  helperBusy?: boolean;
  onHelperAccelerate?: () => void;
  onHelperFinalize?: () => void;
  onHelperDiscard?: () => void;
  onHelperRequestChanges?: (refinementNote: string) => Promise<void> | void;
  onOpenReviewModal?: () => void;
  connectorMode?: ConnectorMode;
  activeSelectionPolygonMm?: Array<{ xMm: number; yMm: number }> | null;
  onCompleteConnector?: (
    pointsMm: Array<{ xMm: number; yMm: number }>,
    closed: boolean,
    mode: ConnectorMode
  ) => void;
  onCompleteSelectionBrush?: (pointsMm: Array<{ xMm: number; yMm: number }>) => void;
  onClearSelectionPolygon?: () => void;
  onSelectionPolygonAction?: (action: 'move-select' | 'cut-image' | 'fill') => void;
  croppingElementId?: string | null;
  onFinishOnSheetCrop?: (elementId: string, crop: ImageCropRect | undefined) => void;
  onCancelOnSheetCrop?: () => void;
  dragDropWobbleEnabled?: boolean;
  dragDropWobbleStrength?: number;
  boingDropEnabled?: boolean;
  activeStudioDrag?: ActiveStudioDrag | null;
  boingDropTrigger?: { nonce: number; elementIds: string[] } | null;
  leftRailCollapsed?: boolean;
  onReopenLeftTools?: () => void;
  onDropStudioPayload?: (
    payload: Record<string, unknown>,
    xMm: number,
    yMm: number,
    pageId: string
  ) => void;
  leftTab?: LeftPanelTab;
  onSelectDrawingTool?: (tool: DrawingTool) => void;
  onBucketFillPageBackground?: () => void;
  activeCommentId?: string | null;
  onSelectCommentId?: (id: string | null) => void;
  onReplyComment?: (commentId: string, text: string) => void;
  onAskAiCommentOpinion?: (commentId: string, prompt?: string) => Promise<void> | void;
  onToggleCommentResolved?: (commentId: string) => void;
  onDeleteComment?: (commentId: string) => void;
  commentBusyId?: string | null;
}

function buildPageBackgroundCss(fill?: FillStyle): string {
  if (!fill || fill.type === 'none') return '#FFFFFF';
  if (fill.type === 'solid') return fill.color || '#FFFFFF';
  const c1 = fill.color || '#FFFFFF';
  const c2 = fill.secondaryColor || c1;
  if (fill.type === 'radial') {
    const cx = Math.round((fill.radialCenterX ?? 0.5) * 100);
    const cy = Math.round((fill.radialCenterY ?? 0.5) * 100);
    if (fill.stops && fill.stops.length >= 2) {
      const stopStr = fill.stops
        .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
        .join(', ');
      return `radial-gradient(circle at ${cx}% ${cy}%, ${stopStr})`;
    }
    return `radial-gradient(circle at ${cx}% ${cy}%, ${c1}, ${c2})`;
  }
  const angle = fill.angle ?? 135;
  if (fill.stops && fill.stops.length >= 2) {
    const stopStr = fill.stops
      .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
      .join(', ');
    return `linear-gradient(${angle}deg, ${stopStr})`;
  }
  return `linear-gradient(${angle}deg, ${c1}, ${c2})`;
}

function isPointInPolygonMm(
  pt: { xMm: number; yMm: number },
  poly: Array<{ xMm: number; yMm: number }>
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].xMm;
    const yi = poly[i].yMm;
    const xj = poly[j].xMm;
    const yj = poly[j].yMm;
    const intersect =
      yi > pt.yMm !== yj > pt.yMm &&
      pt.xMm < ((xj - xi) * (pt.yMm - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

type TaggedFabricObject = (FabricImage | FabricObject) & {
  dataElementId?: string;
  dataLockAspectRatio?: boolean;
};

type TaggedGuideObject = FabricObject & {
  isPrintAppGuide?: boolean;
};

class LiveVectorShapeObject extends FabricObject {
  shapeEl: PageShapeElement;
  getLoadedImage?: (assetId: string) => HTMLImageElement | null;
  dataElementId?: string;
  dataLockAspectRatio?: boolean;

  constructor(
    el: PageShapeElement,
    options: Record<string, unknown> = {},
    getLoadedImage?: (assetId: string) => HTMLImageElement | null
  ) {
    super(options);
    this.shapeEl = el;
    this.getLoadedImage = getLoadedImage;
  }

  _render(ctx: CanvasRenderingContext2D) {
    const sx = Math.abs(this.scaleX || 1);
    const sy = Math.abs(this.scaleY || 1);
    const flipX = (this.scaleX || 1) < 0 !== Boolean(this.shapeEl.flipX);
    const flipY = (this.scaleY || 1) < 0 !== Boolean(this.shapeEl.flipY);
    const wPx = Math.max(4, (this.width || 1) * sx);
    const hPx = Math.max(4, (this.height || 1) * sy);

    ctx.save();
    // Unscale context so vector geometry renders 1:1 crisp without pixel stretching
    ctx.scale(1 / sx, 1 / sy);

    if (flipX || flipY) {
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    }

    const loadedImg = this.shapeEl.imageFill?.assetId
      ? this.getLoadedImage?.(this.shapeEl.imageFill.assetId) ?? null
      : null;

    renderCompleteShapeOnCtx(
      ctx,
      this.shapeEl,
      0,
      0,
      wPx,
      hPx,
      SCENE_PX_PER_MM,
      loadedImg
    );
    ctx.restore();
  }
}

class LiveVectorIconObject extends FabricObject {
  iconEl: PageIconElement;
  parsedPaths: Path2D[] = [];
  vbW = 24;
  vbH = 24;
  vbX = 0;
  vbY = 0;
  dataElementId?: string;
  dataLockAspectRatio?: boolean;

  constructor(el: PageIconElement, options: Record<string, unknown> = {}) {
    super(options);
    this.iconEl = el;
    if (el.iconKind === 'svg') {
      const def = VECTOR_ICONS.find((i) => i.key === el.iconKey);
      const vb = (def?.viewBox || '0 0 24 24').trim().split(/\s+/).map(Number);
      if (vb.length === 4 && vb.every((n) => Number.isFinite(n))) {
        this.vbX = vb[0];
        this.vbY = vb[1];
        this.vbW = Math.max(1, vb[2]);
        this.vbH = Math.max(1, vb[3]);
      }
      this.parsedPaths = (def?.paths ?? []).map((d) => new Path2D(d));
    }
  }

  _render(ctx: CanvasRenderingContext2D) {
    const sx = Math.abs(this.scaleX || 1);
    const sy = Math.abs(this.scaleY || 1);
    const flipX = (this.scaleX || 1) < 0 !== Boolean(this.iconEl.flipX);
    const flipY = (this.scaleY || 1) < 0 !== Boolean(this.iconEl.flipY);
    const wPx = Math.max(6, (this.width || 1) * sx);
    const hPx = Math.max(6, (this.height || 1) * sy);

    ctx.save();
    ctx.scale(1 / sx, 1 / sy);
    if (flipX || flipY) {
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    }

    if (this.iconEl.iconKind === 'svg' && this.parsedPaths.length > 0) {
      const strokeVal = this.iconEl.fill
        ? resolveCanvasFill(ctx, this.iconEl.fill, -wPx / 2, -hPx / 2, wPx, hPx) ||
          this.iconEl.color
        : this.iconEl.color;

      const scaleX = wPx / this.vbW;
      const scaleY = hPx / this.vbH;
      const uniformStrokePx = Math.max(1.2, Math.min(scaleX, scaleY) * 2);

      ctx.strokeStyle = strokeVal || '#6D28D9';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.save();
      ctx.translate(-wPx / 2, -hPx / 2);
      ctx.scale(scaleX, scaleY);
      ctx.translate(-this.vbX, -this.vbY);
      // Compensate lineWidth against anisotropic scale so strokes never look smeared
      const avgSvgScale = Math.max(0.01, Math.hypot(scaleX, scaleY) / Math.SQRT2);
      ctx.lineWidth = uniformStrokePx / avgSvgScale;
      for (const p2d of this.parsedPaths) {
        ctx.stroke(p2d);
      }
      ctx.restore();
    } else {
      const fillVal = this.iconEl.fill
        ? resolveCanvasFill(ctx, this.iconEl.fill, -wPx / 2, -hPx / 2, wPx, hPx)
        : null;
      ctx.fillStyle = fillVal || this.iconEl.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.round(Math.min(wPx, hPx) * 0.8)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.fillText(this.iconEl.iconKey, 0, 0);
    }

    ctx.restore();
  }
}

class LiveVectorDrawingObject extends FabricObject {
  drawingEl: PageDrawingElement;
  dataElementId?: string;
  dataLockAspectRatio?: boolean;

  constructor(el: PageDrawingElement, options: Record<string, unknown> = {}) {
    super(options);
    this.drawingEl = el;
  }

  _render(ctx: CanvasRenderingContext2D) {
    const sx = Math.abs(this.scaleX || 1);
    const sy = Math.abs(this.scaleY || 1);
    const flipX = (this.scaleX || 1) < 0 !== Boolean(this.drawingEl.flipX);
    const flipY = (this.scaleY || 1) < 0 !== Boolean(this.drawingEl.flipY);
    const wPx = Math.max(4, (this.width || 1) * sx);
    const hPx = Math.max(4, (this.height || 1) * sy);
    const pxPerMmX = wPx / Math.max(0.1, this.drawingEl.widthMm);
    const pxPerMmY = hPx / Math.max(0.1, this.drawingEl.heightMm);

    ctx.save();
    ctx.scale(1 / sx, 1 / sy);
    if (flipX || flipY) {
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    }

    const swPx = Math.max(1, this.drawingEl.strokeWidthMm * SCENE_PX_PER_MM);
    ctx.strokeStyle = this.drawingEl.strokeColor;
    ctx.lineWidth = swPx;
    ctx.lineCap = this.drawingEl.lineCap ?? 'round';
    ctx.lineJoin = 'round';
    if (this.drawingEl.strokeStyle === 'dashed') {
      ctx.setLineDash([Math.max(4, swPx * 3), Math.max(3, swPx * 2)]);
    } else if (this.drawingEl.strokeStyle === 'dotted') {
      ctx.setLineDash([Math.max(1, swPx * 0.4), Math.max(3, swPx * 2.2)]);
    }
    if (this.drawingEl.brushStyle === 'brush') ctx.globalAlpha *= 0.85;

    if (this.drawingEl.vectorNodes && this.drawingEl.vectorNodes.length > 0) {
      drawVectorNodesPathOnCtx(
        ctx,
        this.drawingEl.vectorNodes,
        Boolean(this.drawingEl.closed),
        0,
        0,
        pxPerMmX,
        pxPerMmY
      );
      const fillVal = this.drawingEl.fill
        ? resolveCanvasFill(ctx, this.drawingEl.fill, -wPx / 2, -hPx / 2, wPx, hPx)
        : null;
      if (fillVal) {
        ctx.fillStyle = fillVal;
        ctx.fill();
      }
      if (this.drawingEl.strokeWidthMm > 0) {
        ctx.stroke();
      }
    } else if (this.drawingEl.points.length > 0) {
      ctx.beginPath();
      this.drawingEl.points.forEach((pt, idx) => {
        const px = pt.xMm * pxPerMmX;
        const py = pt.yMm * pxPerMmY;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    ctx.restore();
  }
}

class LiveVectorTextBoxObject extends FabricObject {
  textEl: PageTextElement;
  cachedKey = '';
  cachedCanvas: HTMLCanvasElement | null = null;
  dataElementId?: string;
  dataLockAspectRatio?: boolean;

  constructor(el: PageTextElement, options: Record<string, unknown> = {}) {
    super(options);
    this.textEl = el;
  }

  _render(ctx: CanvasRenderingContext2D) {
    const sx = Math.abs(this.scaleX || 1);
    const sy = Math.abs(this.scaleY || 1);
    const wPx = Math.max(8, (this.width || 1) * sx);
    const hPx = Math.max(8, (this.height || 1) * sy);
    const qW = Math.max(8, Math.round(wPx / 2) * 2);
    const qH = Math.max(8, Math.round(hPx / 2) * 2);
    const key = `${qW}x${qH}`;

    if (!this.cachedCanvas || this.cachedKey !== key) {
      this.cachedKey = key;
      this.cachedCanvas = renderRichHtmlToCanvas({
        html: this.textEl.html,
        widthMm: qW / SCENE_PX_PER_MM,
        heightMm: qH / SCENE_PX_PER_MM,
        pxPerMm: Math.max(SCENE_PX_PER_MM, SCREEN_RENDER_PX_PER_MM / 1.5),
        backgroundColor: this.textEl.backgroundColor,
        border: this.textEl.border,
        cornerRadiusMm: this.textEl.cornerRadiusMm ?? 0,
        cornerRadiiMm: this.textEl.cornerRadiiMm,
        paddingMm: this.textEl.paddingMm ?? 2,
        verticalAlign: this.textEl.verticalAlign ?? 'top',
      });
    }

    ctx.save();
    ctx.scale(1 / sx, 1 / sy);
    ctx.drawImage(this.cachedCanvas, -wPx / 2, -hPx / 2, wPx, hPx);
    ctx.restore();
  }
}

const SCREEN_RENDER_PX_PER_MM = 8;

async function renderStyledImageElementToCanvas(
  el: PageImageElement,
  url: string
): Promise<HTMLCanvasElement> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo cargar imagen.'));
    image.src = url;
  });

  const pxPerMm = Math.min(
    SCREEN_RENDER_PX_PER_MM,
    1400 / Math.max(1, el.widthMm, el.heightMm)
  );
  const wPx = Math.max(8, Math.round(el.widthMm * pxPerMm));
  const hPx = Math.max(8, Math.round(el.heightMm * pxPerMm));

  const canvas = document.createElement('canvas');
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext('2d')!;

  const sx = el.crop ? el.crop.xPx : 0;
  const sy = el.crop ? el.crop.yPx : 0;
  const sw = el.crop ? el.crop.widthPx : img.naturalWidth;
  const sh = el.crop ? el.crop.heightPx : img.naturalHeight;
  const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
  const radiiPx = {
    tl: radiiMm.tl * pxPerMm,
    tr: radiiMm.tr * pxPerMm,
    br: radiiMm.br * pxPerMm,
    bl: radiiMm.bl * pxPerMm,
  };

  ctx.save();
  drawRoundedRectIndividual(ctx, 0, 0, wPx, hPx, radiiPx);
  ctx.clip();
  if (el.flipX || el.flipY) {
    ctx.translate(wPx / 2, hPx / 2);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.translate(-wPx / 2, -hPx / 2);
  }
  ctx.filter = buildCssFilterString(el.adjustments);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, wPx, hPx);
  ctx.restore();

  if (el.border?.enabled && el.border.widthMm > 0) {
    const bw = Math.max(1, el.border.widthMm * pxPerMm);
    ctx.save();
    ctx.strokeStyle = el.border.color;
    ctx.lineWidth = bw;
    if (el.border.style === 'dashed') {
      ctx.setLineDash([bw * 3, bw * 2]);
    }
    drawRoundedRectIndividual(ctx, bw / 2, bw / 2, wPx - bw, hPx - bw, radiiPx);
    ctx.stroke();
    ctx.restore();
  }

  return canvas;
}

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  page,
  pageNumber,
  totalPages,
  unit,
  zoom,
  selectedElementIds,
  showRulers,
  showGrid,
  gridSizeMm,
  snapToGrid,
  showMarginGuides,
  snapToGuides,
  drawingTool,
  drawingColor,
  drawingWidthMm,
  drawingOpacity = 1,
  drawingStrokeStyle = 'solid',
  eraserSizeMm = 6,
  pendingShapeToDraw = null,
  activeFill,
  editingVectorElementId,
  spellCheckEnabled,
  textEditingTarget,
  formatPainterArmed,
  wordCountText,
  richTextApiRef,
  onZoomChange,
  onSelectElements,
  onUpdateElements,
  onDeleteElementById,
  onDropFiles,
  onThumbnailGenerated,
  onOpenContextMenu,
  onSetTextEditingTarget,
  onChangeDocumentHtml,
  onChangeTextBoxHtml,
  onInsertTextBoxAt,
  onFinishDrawShape,
  onCancelPendingShape,
  onDocumentOverflow,
  onDocumentPageBreak,
  onDocumentMergePrevious,
  onPasteImageBlob,
  onConsumeFormatPainter,
  onSelectionFormatChange,
  onPickEyedropperColor,
  onBucketFillElement,
  onBucketFloodFillImage,
  onCreateVectorPath,
  onUpdateVectorElement,
  onConvertDrawingToShape,
  onExitVectorEditing,
  zoomCommandRef,
  project,
  allPages,
  viewLayout,
  onSelectPage,
  onAddPage,
  onSyncTemplateGroupSize,
  accentColor = '#6D28D9',
  helperPendingEdit = null,
  helperBusy = false,
  onHelperAccelerate,
  onHelperFinalize,
  onHelperDiscard,
  onHelperRequestChanges,
  onOpenReviewModal,
  connectorMode = 'selection',
  activeSelectionPolygonMm = null,
  onCompleteConnector,
  onCompleteSelectionBrush,
  onClearSelectionPolygon,
  onSelectionPolygonAction,
  croppingElementId = null,
  onFinishOnSheetCrop,
  onCancelOnSheetCrop,
  dragDropWobbleEnabled = true,
  dragDropWobbleStrength = 1,
  boingDropEnabled = true,
  activeStudioDrag = null,
  boingDropTrigger = null,
  leftRailCollapsed = false,
  onReopenLeftTools,
  onDropStudioPayload,
  leftTab,
  onSelectDrawingTool,
  onBucketFillPageBackground,
  activeCommentId = null,
  onSelectCommentId,
  onReplyComment,
  onAskAiCommentOpinion,
  onToggleCommentResolved,
  onDeleteComment,
  commentBusyId = null,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetWrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const isSyncingFromPropsRef = useRef(false);
  const isShiftHeldRef = useRef(false);

  const pageRef = useRef(page);
  pageRef.current = page;

  const flagsRef = useRef({
    snapToGuides,
    snapToGrid,
    gridSizeMm,
    drawingTool,
    drawingOpacity,
    drawingStrokeStyle,
    eraserSizeMm,
    pendingShapeToDraw,
    textEditingTarget,
    unit,
    zoom,
    activeSelectionPolygonMm,
    accentColor,
    croppingElementId,
  });
  flagsRef.current = {
    snapToGuides,
    snapToGrid,
    gridSizeMm,
    drawingTool,
    drawingOpacity,
    drawingStrokeStyle,
    eraserSizeMm,
    pendingShapeToDraw,
    textEditingTarget,
    unit,
    zoom,
    activeSelectionPolygonMm,
    accentColor,
    croppingElementId,
  };

  const callbacksRef = useRef({
    onSelectElements,
    onUpdateElements,
    onDeleteElementById,
    onThumbnailGenerated,
    onSetTextEditingTarget,
    onInsertTextBoxAt,
    onFinishDrawShape,
    onCancelPendingShape,
    onZoomChange,
    onPickEyedropperColor,
    onBucketFillElement,
    onBucketFloodFillImage,
    onSelectionPolygonAction,
    onSyncTemplateGroupSize,
    onDropStudioPayload,
    onBucketFillPageBackground,
  });
  callbacksRef.current = {
    onSelectElements,
    onUpdateElements,
    onDeleteElementById,
    onThumbnailGenerated,
    onSetTextEditingTarget,
    onInsertTextBoxAt,
    onFinishDrawShape,
    onCancelPendingShape,
    onZoomChange,
    onPickEyedropperColor,
    onBucketFillElement,
    onBucketFloodFillImage,
    onSelectionPolygonAction,
    onSyncTemplateGroupSize,
    onDropStudioPayload,
    onBucketFillPageBackground,
  };

  const lastSyncedPageIdRef = useRef<string | null>(null);
  const lastElementSignaturesRef = useRef<Map<string, string>>(new Map());
  const thumbTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (thumbTimerRef.current !== null) {
        window.clearTimeout(thumbTimerRef.current);
      }
    };
  }, []);

  const [isDragOver, setIsDragOver] = useState(false);
  const [hoveredDropCuadro, setHoveredDropCuadro] = useState<{
    pageId: string;
    element: PageShapeElement;
  } | null>(null);
  const [onSheetCropState, setOnSheetCropState] = useState<ImageCropRect | null>(null);
  const shapeImageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const boingAnimRef = useRef<{
    rafId: number | null;
    restore: (() => void) | null;
  }>({ rafId: null, restore: null });
  const pendingBoingNonceRef = useRef<number>(0);
  const cropDragRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';
    startX: number;
    startY: number;
    startRect: ImageCropRect;
  } | null>(null);
  const transformHudRef = useRef<HTMLDivElement | null>(null);
  const dragDepthRef = useRef<number>(0);
  const [cornerDragInfo, setCornerDragInfo] = useState<{
    elementId: string;
    radiusMm: number;
  } | null>(null);

  useEffect(() => {
    setOnSheetCropState(null);
    cropDragRef.current = null;
  }, [croppingElementId]);

  useEffect(() => {
    const onCropKey = (e: KeyboardEvent) => {
      if (!croppingElementId) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setOnSheetCropState(null);
        onCancelOnSheetCrop?.();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const cropEl = pageRef.current.elements.find(
          (el) => el.id === croppingElementId && isImageElement(el)
        ) as PageImageElement | undefined;
        if (cropEl) {
          const finalCrop = onSheetCropState || cropEl.crop;
          const isFull =
            finalCrop &&
            finalCrop.xPx === 0 &&
            finalCrop.yPx === 0 &&
            finalCrop.widthPx === cropEl.naturalWidthPx &&
            finalCrop.heightPx === cropEl.naturalHeightPx;
          onFinishOnSheetCrop?.(cropEl.id, isFull ? undefined : finalCrop);
          setOnSheetCropState(null);
        }
      }
    };
    window.addEventListener('keydown', onCropKey);
    return () => window.removeEventListener('keydown', onCropKey);
  }, [croppingElementId, onSheetCropState, onCancelOnSheetCrop, onFinishOnSheetCrop]);

  useEffect(() => {
    const handleDragClean = () => {
      dragDepthRef.current = 0;
      setIsDragOver(false);
      setHoveredDropCuadro(null);
    };
    window.addEventListener('dragend', handleDragClean);
    window.addEventListener('drop', handleDragClean);
    window.addEventListener('blur', handleDragClean);
    return () => {
      window.removeEventListener('dragend', handleDragClean);
      window.removeEventListener('drop', handleDragClean);
      window.removeEventListener('blur', handleDragClean);
    };
  }, []);
  const exactZoomRef = useRef<number>(zoom);
  useEffect(() => {
    if (Math.abs(exactZoomRef.current - zoom) >= 0.015) {
      exactZoomRef.current = zoom;
    }
  }, [zoom]);
  const [spacePressed, setSpacePressed] = useState(false);
  const [altPressed, setAltPressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [cursorMm, setCursorMm] = useState<{ xMm: number; yMm: number } | null>(null);
  const [eyedropperSample, setEyedropperSample] = useState<{
    xPx: number;
    yPx: number;
    hex: string;
  } | null>(null);
  const [shapeDraftBox, setShapeDraftBox] = useState<{
    active: boolean;
    startXMm: number;
    startYMm: number;
    endXMm: number;
    endYMm: number;
  } | null>(null);
  const shapeDragRef = useRef(false);
  const eraserSweepRef = useRef(false);
  const blankClickStartRef = useRef<{
    clientX: number;
    clientY: number;
    hadTarget: boolean;
  } | null>(null);
  const pendingDocumentFocusRef = useRef<{
    clientX: number;
    clientY: number;
  } | null>(null);
  const [measureBox, setMeasureBox] = useState<{
    active: boolean;
    startXMm: number;
    startYMm: number;
    endXMm: number;
    endYMm: number;
  } | null>(null);

  const panDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });
  const measureDragRef = useRef(false);
  const [sheetOffset, setSheetOffset] = useState({ left: 32, top: 32 });
  const [helperBubbleOpen, setHelperBubbleOpen] = useState(false);
  const [helperBubbleInput, setHelperBubbleInput] = useState('');

  // Connector & Selection Brush interactive states
  const [connectorDraftPts, setConnectorDraftPts] = useState<Array<{ xMm: number; yMm: number }>>([]);
  const [connectorCursorMm, setConnectorCursorMm] = useState<{ xMm: number; yMm: number } | null>(null);
  const [connectorHoverStart, setConnectorHoverStart] = useState(false);
  const [brushDraftPts, setBrushDraftPts] = useState<Array<{ xMm: number; yMm: number }>>([]);
  const brushDraggingRef = useRef(false);

  useEffect(() => {
    setHelperBubbleOpen(false);
    setHelperBubbleInput('');
  }, [helperPendingEdit?.id]);

  useEffect(() => {
    if (textEditingTarget === 'document' && pendingDocumentFocusRef.current) {
      const pt = pendingDocumentFocusRef.current;
      pendingDocumentFocusRef.current = null;
      const raf = requestAnimationFrame(() => {
        richTextApiRef.current?.focusAtClientPoint(pt.clientX, pt.clientY);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [textEditingTarget]);

  useEffect(() => {
    if (drawingTool !== 'connector') {
      setConnectorDraftPts([]);
      setConnectorCursorMm(null);
      setConnectorHoverStart(false);
    }
    if (drawingTool !== 'selection-brush') {
      setBrushDraftPts([]);
      brushDraggingRef.current = false;
    }
  }, [drawingTool, page.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (drawingTool === 'connector') {
        if (e.key === 'Enter' && connectorDraftPts.length >= 2) {
          e.preventDefault();
          const pts = connectorDraftPts;
          setConnectorDraftPts([]);
          setConnectorCursorMm(null);
          setConnectorHoverStart(false);
          onCompleteConnector?.(pts, connectorMode === 'selection', connectorMode);
        } else if (e.key === 'Escape') {
          setConnectorDraftPts([]);
          setConnectorCursorMm(null);
          setConnectorHoverStart(false);
        }
      } else if (e.key === 'Escape' && activeSelectionPolygonMm) {
        onClearSelectionPolygon?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    drawingTool,
    connectorDraftPts,
    connectorMode,
    activeSelectionPolygonMm,
    onCompleteConnector,
    onClearSelectionPolygon,
  ]);

  // Track Shift, Alt & Space keys for group override, zoom-out & canvas panning
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') isShiftHeldRef.current = true;
      if (e.key === 'Alt') setAltPressed(true);
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        e.code === 'Space' &&
        tag !== 'INPUT' &&
        tag !== 'TEXTAREA' &&
        tag !== 'SELECT' &&
        !target?.isContentEditable
      ) {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') isShiftHeldRef.current = false;
      if (e.key === 'Alt') setAltPressed(false);
      if (e.code === 'Space') {
        setSpacePressed(false);
        setIsPanning(false);
        panDragRef.current.active = false;
      }
    };
    const onWindowBlur = () => {
      isShiftHeldRef.current = false;
      setAltPressed(false);
      setSpacePressed(false);
      setIsPanning(false);
      panDragRef.current.active = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, []);

  // Measure sheet offset inside viewport for accurate rulers
  const updateRulerOffsets = () => {
    const vp = viewportRef.current;
    const sh = sheetWrapperRef.current;
    if (!vp || !sh) return;
    setSheetOffset({
      left: sh.offsetLeft - vp.scrollLeft,
      top: sh.offsetTop - vp.scrollTop,
    });
  };

  useEffect(() => {
    updateRulerOffsets();
  }, [zoom, page.widthMm, page.heightMm, showRulers]);

  // Expose zoom presets to RibbonToolbar
  useEffect(() => {
    if (!zoomCommandRef) return;
    zoomCommandRef.current = (mode) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const sceneW = mmToScenePx(pageRef.current.widthMm);
      const sceneH = mmToScenePx(pageRef.current.heightMm);
      const availW = Math.max(200, vp.clientWidth - 72);
      const availH = Math.max(200, vp.clientHeight - 72);

      if (mode === 'fit' || mode === 'full') {
        const nextZ = Math.min(availW / sceneW, availH / sceneH);
        onZoomChange(Number(Math.max(0.2, Math.min(2.5, nextZ)).toFixed(2)));
      } else if (mode === 'width') {
        const nextZ = availW / sceneW;
        onZoomChange(Number(Math.max(0.2, Math.min(2.5, nextZ)).toFixed(2)));
      }

      requestAnimationFrame(() => {
        if (!viewportRef.current || !sheetWrapperRef.current) return;
        const v = viewportRef.current;
        const s = sheetWrapperRef.current;
        v.scrollLeft = Math.max(0, s.offsetLeft - (v.clientWidth - s.clientWidth) / 2);
        v.scrollTop = Math.max(0, s.offsetTop - (v.clientHeight - s.clientHeight) / 2);
        updateRulerOffsets();
      });
    };
  }, [zoomCommandRef, onZoomChange]);

  // Draw visual grid and margin guide overlays
  const drawGuides = (
    canvas: Canvas,
    currentPage: PageDocument,
    marginsVisible: boolean,
    gridVisible: boolean,
    gridMm: number
  ) => {
    const existingGuides = canvas
      .getObjects()
      .filter((o) => (o as TaggedGuideObject).isPrintAppGuide);
    if (existingGuides.length > 0) {
      canvas.remove(...existingGuides);
    }

    const invZoom = 1 / Math.max(0.25, zoom);

    if (gridVisible && gridMm >= 2) {
      const stepPx = mmToScenePx(gridMm);
      const wPx = mmToScenePx(currentPage.widthMm);
      const hPx = mmToScenePx(currentPage.heightMm);

      for (let x = stepPx; x < wPx; x += stepPx) {
        const line = new Line([x, 0, x, hPx], {
          stroke: 'rgba(100, 116, 139, 0.22)',
          strokeWidth: 0.8 * invZoom,
          selectable: false,
          evented: false,
          excludeFromExport: true,
        }) as TaggedGuideObject;
        line.isPrintAppGuide = true;
        canvas.add(line);
        canvas.sendObjectToBack(line);
      }
      for (let y = stepPx; y < hPx; y += stepPx) {
        const line = new Line([0, y, wPx, y], {
          stroke: 'rgba(100, 116, 139, 0.22)',
          strokeWidth: 0.8 * invZoom,
          selectable: false,
          evented: false,
          excludeFromExport: true,
        }) as TaggedGuideObject;
        line.isPrintAppGuide = true;
        canvas.add(line);
        canvas.sendObjectToBack(line);
      }
    }

    if (marginsVisible) {
      const leftPx = mmToScenePx(currentPage.marginsMm.left);
      const topPx = mmToScenePx(currentPage.marginsMm.top);
      const widthPx = Math.max(
        1,
        mmToScenePx(
          currentPage.widthMm -
            currentPage.marginsMm.left -
            currentPage.marginsMm.right
        )
      );
      const heightPx = Math.max(
        1,
        mmToScenePx(
          currentPage.heightMm -
            currentPage.marginsMm.top -
            currentPage.marginsMm.bottom
        )
      );

      const marginGuide = new Rect({
        left: leftPx,
        top: topPx,
        width: widthPx,
        height: heightPx,
        originX: 'left',
        originY: 'top',
        fill: 'transparent',
        stroke: 'rgba(109, 40, 217, 0.40)',
        strokeWidth: 1 * invZoom,
        strokeDashArray: [6 * invZoom, 4 * invZoom],
        selectable: false,
        evented: false,
        excludeFromExport: true,
      }) as TaggedGuideObject;
      marginGuide.isPrintAppGuide = true;
      canvas.add(marginGuide);
      canvas.sendObjectToBack(marginGuide);
    }
  };

  const runGenerateThumbnail = (canvas: Canvas, pageId: string) => {
    const guides = canvas
      .getObjects()
      .filter((o) => (o as TaggedGuideObject).isPrintAppGuide);
    guides.forEach((g) => {
      g.visible = false;
    });
    const active = canvas.getActiveObject();
    if (active) canvas.discardActiveObject();

    const targetMultiplier = 180 / Math.max(1, canvas.getWidth());
    try {
      const dataUrl = canvas.toDataURL({
        format: 'png',
        multiplier: Math.min(0.4, Math.max(0.12, targetMultiplier)),
      });
      const curPage = pageRef.current;
      if (curPage.documentContent?.enabled && curPage.documentContent.html.trim()) {
        const docCanvas = renderPageDocumentBodyToCanvas(curPage, 1.2);
        if (docCanvas) {
          const thumbW = Math.max(40, Math.round(curPage.widthMm * 1.2));
          const thumbH = Math.max(40, Math.round(curPage.heightMm * 1.2));
          const composite = document.createElement('canvas');
          composite.width = thumbW;
          composite.height = thumbH;
          const ctx = composite.getContext('2d')!;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, thumbW, thumbH);
          ctx.drawImage(
            docCanvas,
            curPage.marginsMm.left * 1.2,
            curPage.marginsMm.top * 1.2
          );
          const overlayImg = new Image();
          overlayImg.onload = () => {
            ctx.drawImage(overlayImg, 0, 0, thumbW, thumbH);
            callbacksRef.current.onThumbnailGenerated(
              pageId,
              composite.toDataURL('image/png')
            );
          };
          overlayImg.src = dataUrl;
          return;
        }
      }
      callbacksRef.current.onThumbnailGenerated(pageId, dataUrl);
    } catch {
      // Ignore
    } finally {
      guides.forEach((g) => {
        g.visible = true;
      });
      if (active) canvas.setActiveObject(active);
      canvas.requestRenderAll();
    }
  };

  const generateThumbnail = (canvas: Canvas, pageId: string) => {
    if (thumbTimerRef.current !== null) {
      window.clearTimeout(thumbTimerRef.current);
    }
    thumbTimerRef.current = window.setTimeout(() => {
      thumbTimerRef.current = null;
      const curCanvas = fabricRef.current;
      if (!curCanvas || pageRef.current.id !== pageId) return;
      runGenerateThumbnail(curCanvas, pageId);
    }, 450);
  };

  // Initialize Fabric Canvas
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    container.innerHTML = '';
    const canvasEl = document.createElement('canvas');
    container.appendChild(canvasEl);

    const sceneW = mmToScenePx(pageRef.current.widthMm);
    const sceneH = mmToScenePx(pageRef.current.heightMm);

    const canvas = new Canvas(canvasEl, {
      width: Math.round(sceneW * flagsRef.current.zoom),
      height: Math.round(sceneH * flagsRef.current.zoom),
      backgroundColor: 'rgba(255,255,255,0)',
      preserveObjectStacking: true,
      controlsAboveOverlay: true,
      targetFindTolerance: 6,
      selection: true,
      uniformScaling: true,
      snapAngle: 15,
      snapThreshold: 4,
      stopContextMenu: false,
      fireRightClick: true,
    });

    // Helper to test whether an element is a hollow unfilled frame (Marco or transparent box)
    const isHollowFrameElement = (
      el: PageElement | undefined,
      scenePt: Point
    ): boolean => {
      if (!el || !isShapeElement(el)) return false;
      if (isLineLikeShape(el.shapeType)) return false;
      const isTransparentFill = !el.imageFill && el.fill.type === 'none';
      if (!isTransparentFill && !isMarcoShape(el.shapeType)) return false;
      if (isCuadroShape(el.shapeType) && el.imageFill) return false;
      // Check if pointer is inside the hollow interior (> 4.5mm away from border)
      const xMm = scenePxToMm(scenePt.x);
      const yMm = scenePxToMm(scenePt.y);
      const rad = ((-el.angle || 0) * Math.PI) / 180;
      const dx = xMm - el.centerXMm;
      const dy = yMm - el.centerYMm;
      const lx = Math.abs(dx * Math.cos(rad) - dy * Math.sin(rad));
      const ly = Math.abs(dx * Math.sin(rad) + dy * Math.cos(rad));
      const borderBandMm = 4.5;
      return (
        lx < Math.max(0, el.widthMm / 2 - borderBandMm) &&
        ly < Math.max(0, el.heightMm / 2 - borderBandMm)
      );
    };

    // Prioritize resize/rotate controls and selected images so selection never jumps behind
    const origFindTarget = canvas.findTarget.bind(canvas);
    canvas.findTarget = (ev) => {
      const base = origFindTarget(ev);
      if (canvas.skipTargetFind) return base;

      const activeObj = canvas.getActiveObject() as TaggedFabricObject | undefined;
      const pointer = canvas.getScenePoint(ev);
      const vpPt = canvas.getViewportPoint(ev);
      const isTouch = 'touches' in ev;
      const hasShift = 'shiftKey' in ev && Boolean(ev.shiftKey);
      const hasAlt = 'altKey' in ev && Boolean(ev.altKey);

      if (activeObj && activeObj.findControl(vpPt, isTouch)) {
        return {
          ...base,
          target: activeObj,
        };
      }

      if (
        activeObj &&
        !hasShift &&
        !hasAlt &&
        activeObj.containsPoint(pointer)
      ) {
        const hitTag = base.target as TaggedFabricObject | undefined;
        const allObjs = canvas.getObjects();
        const activeIdx = allObjs.indexOf(activeObj);
        const hitIdx = hitTag ? allObjs.indexOf(hitTag) : -1;
        // Prioritize active selection (single element OR active group) unless a strictly frontmost solid object is hit
        if (activeObj.type === 'activeSelection') {
          if (!hitTag || hitIdx <= activeIdx) {
            return { ...base, target: activeObj };
          }
        } else if (activeObj.dataElementId) {
          const curEl = pageRef.current.elements.find(
            (x) => x.id === activeObj.dataElementId
          );
          const hitEl = hitTag?.dataElementId
            ? pageRef.current.elements.find((x) => x.id === hitTag.dataElementId)
            : undefined;
          const isBehindBg = Boolean(curEl && isImageElement(curEl) && curEl.wrapMode === 'behind');
          const hitIsBehindOrHollow =
            !hitTag ||
            hitIdx <= activeIdx ||
            isHollowFrameElement(hitEl, pointer);
          if (!isBehindBg || hitIsBehindOrHollow) {
            return {
              ...base,
              target: activeObj,
            };
          }
        }
      }

      // If base.target hit the empty interior of a hollow frame/Marco over a solid element beneath it, prefer the underlying solid element (e.g. image)
      const baseTag = base.target as TaggedFabricObject | undefined;
      if (baseTag?.dataElementId) {
        const baseEl = pageRef.current.elements.find(
          (x) => x.id === baseTag.dataElementId
        );
        if (isHollowFrameElement(baseEl, pointer)) {
          const objs = (canvas.getObjects() as TaggedFabricObject[])
            .filter(
              (o) =>
                !(o as TaggedGuideObject).isPrintAppGuide &&
                Boolean(o.dataElementId) &&
                o !== baseTag
            )
            .reverse();
          const underlying = objs.find((o) => {
            if (!o.containsPoint(pointer)) return false;
            const uEl = pageRef.current.elements.find(
              (x) => x.id === o.dataElementId
            );
            return Boolean(uEl && !isHollowFrameElement(uEl, pointer));
          });
          if (underlying) {
            return {
              ...base,
              target: underlying,
            };
          }
        }
      }

      return base;
    };

    canvas.setZoom(flagsRef.current.zoom);
    fabricRef.current = canvas;

    const syncSelectionToReact = () => {
      if (isSyncingFromPropsRef.current) return;
      const activeObjects = canvas.getActiveObjects() as TaggedFabricObject[];
      let ids = activeObjects
        .map((o) => o.dataElementId)
        .filter((id): id is string => Boolean(id));

      // Auto-expand manual group selection when Shift is not held
      if (!isShiftHeldRef.current && ids.length === 1) {
        const clickedEl = pageRef.current.elements.find((el) => el.id === ids[0]);
        if (clickedEl?.groupId) {
          const siblingIds = pageRef.current.elements
            .filter((el) => el.groupId === clickedEl.groupId && el.visible !== false)
            .map((el) => el.id);
          if (siblingIds.length > 1) {
            ids = siblingIds;
            const groupObjs = (canvas.getObjects() as TaggedFabricObject[]).filter(
              (o) => o.dataElementId && siblingIds.includes(o.dataElementId)
            );
            if (groupObjs.length > 1) {
              isSyncingFromPropsRef.current = true;
              try {
                canvas.setActiveObject(new ActiveSelection(groupObjs, { canvas }));
                canvas.requestRenderAll();
              } finally {
                setTimeout(() => {
                  isSyncingFromPropsRef.current = false;
                }, 0);
              }
            }
          }
        }
      }

      callbacksRef.current.onSelectElements(ids);
    };

    const activeSnapLines: Array<Line & { isPrintAppGuide?: boolean }> = [];

    const clearSnapLines = () => {
      if (transformHudRef.current) {
        transformHudRef.current.style.display = 'none';
      }
      if (activeSnapLines.length > 0) {
        canvas.remove(...activeSnapLines);
        activeSnapLines.length = 0;
      }
    };

    const addSnapLine = (
      coords: [number, number, number, number],
      color: string
    ) => {
      const invZoom = 1 / Math.max(0.25, flagsRef.current.zoom);
      const line = new Line(coords, {
        stroke: color,
        strokeWidth: 1.1 * invZoom,
        strokeDashArray: [4 * invZoom, 3 * invZoom],
        selectable: false,
        evented: false,
        excludeFromExport: true,
      }) as Line & { isPrintAppGuide?: boolean };
      line.isPrintAppGuide = true;
      activeSnapLines.push(line);
      canvas.add(line);
    };

    const handleMoving = (opt: { target?: FabricObject }) => {
      const target = opt.target;
      if (!target) return;
      clearSnapLines();

      const curPage = pageRef.current;
      const curUnit = flagsRef.current.unit;
      const z = flagsRef.current.zoom;
      const pageWpx = mmToScenePx(curPage.widthMm);
      const pageHpx = mmToScenePx(curPage.heightMm);

      // Grid snapping
      if (flagsRef.current.snapToGrid && flagsRef.current.gridSizeMm >= 2) {
        const stepPx = mmToScenePx(flagsRef.current.gridSizeMm);
        const center = target.getCenterPoint();
        const snappedX = Math.round(center.x / stepPx) * stepPx;
        const snappedY = Math.round(center.y / stepPx) * stepPx;
        target.setPositionByOrigin(new Point(snappedX, snappedY), 'center', 'center');
      }

      // Smart Guides (page center, margins & sibling elements' edges/centers)
      if (flagsRef.current.snapToGuides) {
        const threshold = 5.5;
        const br = target.getBoundingRect();
        const objLeft = br.left;
        const objCenterX = br.left + br.width / 2;
        const objRight = br.left + br.width;
        const objTop = br.top;
        const objCenterY = br.top + br.height / 2;
        const objBottom = br.top + br.height;

        const guideAccent = flagsRef.current.accentColor || '#6D28D9';
        type SnapCandidate = { pos: number; color: string };
        const xTargets: SnapCandidate[] = [
          { pos: mmToScenePx(curPage.marginsMm.left), color: guideAccent },
          { pos: pageWpx / 2, color: guideAccent },
          { pos: mmToScenePx(curPage.widthMm - curPage.marginsMm.right), color: guideAccent },
        ];
        const yTargets: SnapCandidate[] = [
          { pos: mmToScenePx(curPage.marginsMm.top), color: guideAccent },
          { pos: pageHpx / 2, color: guideAccent },
          { pos: mmToScenePx(curPage.heightMm - curPage.marginsMm.bottom), color: guideAccent },
        ];

        const activeIds = new Set(
          (canvas.getActiveObjects() as TaggedFabricObject[])
            .map((o) => o.dataElementId)
            .filter((id): id is string => Boolean(id))
        );

        for (const obj of canvas.getObjects() as TaggedFabricObject[]) {
          if ((obj as TaggedGuideObject).isPrintAppGuide || !obj.dataElementId) continue;
          if (activeIds.has(obj.dataElementId)) continue;
          const obr = obj.getBoundingRect();
          xTargets.push(
            { pos: obr.left, color: '#EC4899' },
            { pos: obr.left + obr.width / 2, color: '#EC4899' },
            { pos: obr.left + obr.width, color: '#EC4899' }
          );
          yTargets.push(
            { pos: obr.top, color: '#EC4899' },
            { pos: obr.top + obr.height / 2, color: '#EC4899' },
            { pos: obr.top + obr.height, color: '#EC4899' }
          );
        }

        let bestDx = 0;
        let bestXDist = threshold;
        let bestXLine: SnapCandidate | null = null;
        for (const cand of xTargets) {
          for (const edge of [objLeft, objCenterX, objRight]) {
            const dist = Math.abs(edge - cand.pos);
            if (dist < bestXDist) {
              bestXDist = dist;
              bestDx = cand.pos - edge;
              bestXLine = cand;
            }
          }
        }

        let bestDy = 0;
        let bestYDist = threshold;
        let bestYLine: SnapCandidate | null = null;
        for (const cand of yTargets) {
          for (const edge of [objTop, objCenterY, objBottom]) {
            const dist = Math.abs(edge - cand.pos);
            if (dist < bestYDist) {
              bestYDist = dist;
              bestDy = cand.pos - edge;
              bestYLine = cand;
            }
          }
        }

        if (bestXLine) {
          target.set('left', (target.left ?? 0) + bestDx);
          target.setCoords();
          addSnapLine([bestXLine.pos, 0, bestXLine.pos, pageHpx], bestXLine.color);
        }
        if (bestYLine) {
          target.set('top', (target.top ?? 0) + bestDy);
          target.setCoords();
          addSnapLine([0, bestYLine.pos, pageWpx, bestYLine.pos], bestYLine.color);
        }
      }

      const finalBr = target.getBoundingRect();
      const xStr = fromMm(scenePxToMm(finalBr.left), curUnit);
      const yStr = fromMm(scenePxToMm(finalBr.top), curUnit);
      if (transformHudRef.current) {
        const hud = transformHudRef.current;
        hud.style.display = 'block';
        hud.style.left = `${(finalBr.left + finalBr.width / 2) * z}px`;
        hud.style.top = `${Math.max(8, finalBr.top * z - 28)}px`;
        hud.textContent = `X: ${xStr} · Y: ${yStr} ${curUnit}`;
      }
    };

    const handleScaling = (opt: { target?: FabricObject }) => {
      const target = opt.target;
      if (!target) return;
      const curUnit = flagsRef.current.unit;
      const z = flagsRef.current.zoom;
      const wMm = scenePxToMm(target.getScaledWidth());
      const hMm = scenePxToMm(target.getScaledHeight());
      const br = target.getBoundingRect();
      if (transformHudRef.current) {
        const hud = transformHudRef.current;
        hud.style.display = 'block';
        hud.style.left = `${(br.left + br.width / 2) * z}px`;
        hud.style.top = `${Math.max(8, br.top * z - 28)}px`;
        hud.textContent = `${fromMm(wMm, curUnit)} × ${fromMm(hMm, curUnit)} ${curUnit}`;
      }
    };

    const handleRotating = (opt: { target?: FabricObject }) => {
      const target = opt.target;
      if (!target) return;
      const z = flagsRef.current.zoom;
      const br = target.getBoundingRect();
      const deg = ((((target.angle ?? 0) % 360) + 360) % 360).toFixed(1);
      if (transformHudRef.current) {
        const hud = transformHudRef.current;
        hud.style.display = 'block';
        hud.style.left = `${(br.left + br.width / 2) * z}px`;
        hud.style.top = `${Math.max(8, br.top * z - 28)}px`;
        hud.textContent = `Rotación: ${deg}°`;
      }
    };

    const commitCanvasTransformsToState = (opt?: {
      target?: FabricObject;
      e?: MouseEvent | PointerEvent | TouchEvent;
    }) => {
      clearSnapLines();
      if (transformHudRef.current) {
        transformHudRef.current.style.display = 'none';
      }
      if (isSyncingFromPropsRef.current) return;

      const curPage = pageRef.current;
      const elementMap = new Map(curPage.elements.map((e) => [e.id, e]));

      // Detect if a single template-grouped object was resized without Shift held
      const modifiedObj = opt?.target as TaggedFabricObject | undefined;
      const shiftHeld =
        Boolean(opt?.e && 'shiftKey' in opt.e && opt.e.shiftKey) ||
        isShiftHeldRef.current;

      let resizedGroupId: string | undefined;
      let widthScaleRatio = 1;
      let heightScaleRatio = 1;

      const updatedElements: PageElement[] = [];
      const objects = canvas.getObjects() as TaggedFabricObject[];

      for (const obj of objects) {
        if ((obj as TaggedGuideObject).isPrintAppGuide || !obj.dataElementId) {
          continue;
        }
        const prev = elementMap.get(obj.dataElementId);
        if (!prev) continue;

        const matrix = obj.calcTransformMatrix();
        const decomposed = util.qrDecompose(matrix);
        const wPx = Math.abs((obj.width ?? 1) * decomposed.scaleX);
        const hPx = Math.abs((obj.height ?? 1) * decomposed.scaleY);

        const nextW = Number(Math.max(2, scenePxToMm(wPx)).toFixed(2));
        const nextH = Number(Math.max(2, scenePxToMm(hPx)).toFixed(2));

        if (
          modifiedObj &&
          modifiedObj.dataElementId === prev.id &&
          prev.templateGroupId &&
          curPage.templateConfig?.groupSyncEnabled !== false &&
          !shiftHeld &&
          (Math.abs(nextW - prev.widthMm) > 0.35 ||
            Math.abs(nextH - prev.heightMm) > 0.35)
        ) {
          resizedGroupId = prev.templateGroupId;
          widthScaleRatio = nextW / Math.max(1, prev.widthMm);
          heightScaleRatio = nextH / Math.max(1, prev.heightMm);
        }

        const rawCx = Number(scenePxToMm(decomposed.translateX).toFixed(2));
        const rawCy = Number(scenePxToMm(decomposed.translateY).toFixed(2));
        const isText = isTextElement(prev);
        const deltaMove = Math.hypot(rawCx - prev.centerXMm, rawCy - prev.centerYMm);
        // Avoid accidental position jitter on text boxes during double-click or selection clicks
        const centerXMm = isText && deltaMove < 1.2 ? prev.centerXMm : rawCx;
        const centerYMm = isText && deltaMove < 1.2 ? prev.centerYMm : rawCy;

        updatedElements.push({
          ...prev,
          centerXMm,
          centerYMm,
          widthMm: nextW,
          heightMm: nextH,
          angle: Number((((decomposed.angle % 360) + 360) % 360).toFixed(1)),
        });
      }

      // Group resize sync across sibling template elements
      const finalElements = resizedGroupId
        ? updatedElements.map((el) => {
            if (
              el.templateGroupId === resizedGroupId &&
              el.id !== modifiedObj?.dataElementId &&
              !el.anchoring?.lockSize
            ) {
              return {
                ...el,
                widthMm: Number(Math.max(2, el.widthMm * widthScaleRatio).toFixed(2)),
                heightMm: Number(Math.max(2, el.heightMm * heightScaleRatio).toFixed(2)),
              };
            }
            return el;
          })
        : updatedElements;

      if (resizedGroupId) {
        callbacksRef.current.onSyncTemplateGroupSize?.(
          resizedGroupId,
          widthScaleRatio,
          heightScaleRatio
        );
      }

      // Preserve any hidden elements (visible === false) that weren't rendered on canvas
      const hiddenElements = curPage.elements.filter((e) => e.visible === false);
      const nextList = [...finalElements, ...hiddenElements];

      const hasTransformDelta =
        nextList.length !== curPage.elements.length ||
        nextList.some((nextEl) => {
          const prevEl = elementMap.get(nextEl.id);
          if (!prevEl) return true;
          return (
            Math.abs(nextEl.centerXMm - prevEl.centerXMm) > 0.005 ||
            Math.abs(nextEl.centerYMm - prevEl.centerYMm) > 0.005 ||
            Math.abs(nextEl.widthMm - prevEl.widthMm) > 0.005 ||
            Math.abs(nextEl.heightMm - prevEl.heightMm) > 0.005 ||
            Math.abs((nextEl.angle ?? 0) - (prevEl.angle ?? 0)) > 0.05
          );
        });

      if (hasTransformDelta) {
        callbacksRef.current.onUpdateElements(nextList);
      }
      generateThumbnail(canvas, curPage.id);
    };

    const handlePathCreated = (opt: { path: Path }) => {
      const pathObj = opt.path;
      const br = pathObj.getBoundingRect();
      const rawCmds = pathObj.path ?? [];
      const cxScene = br.left + br.width / 2;
      const cyScene = br.top + br.height / 2;

      const pts: Array<{ xMm: number; yMm: number }> = [];
      for (const cmd of rawCmds) {
        const type = cmd[0];
        if (type === 'M' || type === 'L') {
          pts.push({
            xMm: Number(scenePxToMm((cmd[1] as number) - cxScene).toFixed(2)),
            yMm: Number(scenePxToMm((cmd[2] as number) - cyScene).toFixed(2)),
          });
        } else if (type === 'Q') {
          pts.push({
            xMm: Number(scenePxToMm((cmd[3] as number) - cxScene).toFixed(2)),
            yMm: Number(scenePxToMm((cmd[4] as number) - cyScene).toFixed(2)),
          });
        }
      }

      canvas.remove(pathObj);

      if (pts.length > 0) {
        const newDrawing: PageDrawingElement = {
          kind: 'drawing',
          id: crypto.randomUUID(),
          name:
            flagsRef.current.drawingTool === 'brush'
              ? 'Trazo de pincel'
              : 'Trazo de lápiz',
          centerXMm: Number(scenePxToMm(cxScene).toFixed(2)),
          centerYMm: Number(scenePxToMm(cyScene).toFixed(2)),
          widthMm: Number(Math.max(2, scenePxToMm(br.width)).toFixed(2)),
          heightMm: Number(Math.max(2, scenePxToMm(br.height)).toFixed(2)),
          angle: 0,
          opacity: Math.max(0.05, Math.min(1, flagsRef.current.drawingOpacity ?? 1)),
          visible: true,
          points: pts,
          strokeColor: (pathObj.stroke as string) || '#1E40AF',
          strokeWidthMm: Number(
            Math.max(0.3, scenePxToMm(pathObj.strokeWidth || 4)).toFixed(2)
          ),
          strokeStyle: flagsRef.current.drawingStrokeStyle ?? 'solid',
          brushStyle:
            flagsRef.current.drawingTool === 'brush' ? 'brush' : 'pencil',
        };
        const curPage = pageRef.current;
        callbacksRef.current.onUpdateElements([...curPage.elements, newDrawing]);
      }
    };

    const sampleHexAtClientPoint = (clientX: number, clientY: number): string => {
      const lowerEl = canvas.lowerCanvasEl;
      const rect = lowerEl.getBoundingClientRect();
      const dprX = lowerEl.width / Math.max(1, rect.width);
      const dprY = lowerEl.height / Math.max(1, rect.height);
      const px = Math.max(0, Math.min(lowerEl.width - 1, Math.round((clientX - rect.left) * dprX)));
      const py = Math.max(0, Math.min(lowerEl.height - 1, Math.round((clientY - rect.top) * dprY)));
      const ctx2d = lowerEl.getContext('2d');
      if (ctx2d) {
        const data = ctx2d.getImageData(px, py, 1, 1).data;
        if (data[3] > 20) {
          return `#${[data[0], data[1], data[2]]
            .map((n) => n.toString(16).padStart(2, '0'))
            .join('')}`.toUpperCase();
        }
      }
      // Fallback: inspect underlying text/page DOM color
      const hitDom = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      if (hitDom && hitDom.closest('.layco-richtext-content')) {
        const cs = window.getComputedStyle(hitDom);
        const rgbMatch = cs.color.match(/\d+/g);
        if (rgbMatch && rgbMatch.length >= 3 && hitDom.textContent?.trim()) {
          return `#${[rgbMatch[0], rgbMatch[1], rgbMatch[2]]
            .map((n) => Number(n).toString(16).padStart(2, '0'))
            .join('')}`.toUpperCase();
        }
      }
      return '#FFFFFF';
    };

    const eraseAtScenePoint = (pt: Point) => {
      const radiusMm = Math.max(1.5, (flagsRef.current.eraserSizeMm ?? 6) / 2);
      const xMm = scenePxToMm(pt.x);
      const yMm = scenePxToMm(pt.y);
      const curPage = pageRef.current;
      let changed = false;

      const nextElements: PageElement[] = [];
      for (const el of curPage.elements) {
        if (el.visible === false || el.anchoring?.lockPosition) {
          nextElements.push(el);
          continue;
        }
        if (isDrawingElement(el) && el.points.length > 0) {
          const remaining = el.points.filter((p) => {
            const px = el.centerXMm + p.xMm;
            const py = el.centerYMm + p.yMm;
            return Math.hypot(px - xMm, py - yMm) > radiusMm;
          });
          if (remaining.length === 0) {
            changed = true;
            continue;
          }
          if (remaining.length < el.points.length) {
            changed = true;
            if (remaining.length < 2) continue;
            nextElements.push({ ...el, points: remaining });
            continue;
          }
          nextElements.push(el);
        } else {
          const hw = el.widthMm / 2 + radiusMm;
          const hh = el.heightMm / 2 + radiusMm;
          if (
            Math.abs(xMm - el.centerXMm) <= hw &&
            Math.abs(yMm - el.centerYMm) <= hh
          ) {
            changed = true;
            continue;
          }
          nextElements.push(el);
        }
      }

      if (changed) {
        callbacksRef.current.onUpdateElements(nextElements);
      }
    };

    const handleMouseDown = (opt: {
      target?: FabricObject;
      e?: MouseEvent | PointerEvent | TouchEvent;
    }) => {
      const tool = flagsRef.current.drawingTool;

      if (tool === 'eyedropper' && opt.e) {
        const ev = opt.e as MouseEvent;
        if (ev.button !== 0) return;
        const hex = sampleHexAtClientPoint(ev.clientX, ev.clientY);
        setEyedropperSample(null);
        callbacksRef.current.onPickEyedropperColor(hex);
        return;
      }

      if (tool === 'bucket' && opt.e) {
        const pt = canvas.getScenePoint(opt.e as MouseEvent);
        const clickMm = { xMm: scenePxToMm(pt.x), yMm: scenePxToMm(pt.y) };
        const activePoly = flagsRef.current.activeSelectionPolygonMm;
        if (
          activePoly &&
          activePoly.length >= 3 &&
          isPointInPolygonMm(clickMm, activePoly)
        ) {
          callbacksRef.current.onSelectionPolygonAction?.('fill');
          return;
        }
        let tagged = opt.target as TaggedFabricObject | undefined;
        if (!tagged || !tagged.dataElementId) {
          const objs = (canvas.getObjects() as TaggedFabricObject[])
            .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide && o.dataElementId)
            .reverse();
          tagged = objs.find((o) => o.containsPoint(pt));
        }
        let found: PageElement | null = tagged?.dataElementId
          ? pageRef.current.elements.find((e) => e.id === tagged!.dataElementId) ?? null
          : null;
        if (!found) {
          found = hitTestElementsInMm(
            pageRef.current.elements,
            clickMm.xMm,
            clickMm.yMm,
            8
          );
        }
        if (found) {
          if (isImageElement(found)) {
            const clickXMm = clickMm.xMm;
            const clickYMm = clickMm.yMm;
            const dx = clickXMm - found.centerXMm;
            const dy = clickYMm - found.centerYMm;
            const rad = (-(found.angle || 0) * Math.PI) / 180;
            const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
            const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
            const fx = found.flipX ? -rx : rx;
            const fy = found.flipY ? -ry : ry;
            const u = Math.max(0, Math.min(1, fx / Math.max(0.1, found.widthMm) + 0.5));
            const v = Math.max(0, Math.min(1, fy / Math.max(0.1, found.heightMm) + 0.5));
            callbacksRef.current.onBucketFloodFillImage(found.id, u, v);
          } else {
            callbacksRef.current.onBucketFillElement(found.id);
          }
          return;
        }
        if (
          clickMm.xMm >= 0 &&
          clickMm.xMm <= pageRef.current.widthMm &&
          clickMm.yMm >= 0 &&
          clickMm.yMm <= pageRef.current.heightMm
        ) {
          callbacksRef.current.onBucketFillPageBackground?.();
        }
        return;
      }

      if (tool === 'eraser' && opt.e) {
        eraserSweepRef.current = true;
        const pt = canvas.getScenePoint(opt.e as MouseEvent);
        eraseAtScenePoint(pt);
        return;
      }

      if (tool === 'text' && opt.e) {
        const pt = canvas.getScenePoint(opt.e as MouseEvent);
        callbacksRef.current.onInsertTextBoxAt(
          Number(scenePxToMm(pt.x).toFixed(2)),
          Number(scenePxToMm(pt.y).toFixed(2))
        );
        return;
      }

      if (tool === 'zoom' && opt.e) {
        const ev = opt.e as MouseEvent;
        if (ev.button !== 0) return;
        const step = ev.altKey ? -0.2 : 0.2;
        const nextZ = Math.max(
          0.2,
          Math.min(3.0, Number((flagsRef.current.zoom + step).toFixed(2)))
        );
        callbacksRef.current.onZoomChange(nextZ);
        return;
      }

      if (
        tool === 'select' &&
        !flagsRef.current.pendingShapeToDraw &&
        opt.e &&
        'clientX' in opt.e
      ) {
        const ev = opt.e as MouseEvent;
        if (ev.button === 0) {
          blankClickStartRef.current = {
            clientX: ev.clientX,
            clientY: ev.clientY,
            hadTarget: Boolean(opt.target),
          };
        }
      }
    };

    const handleDblClick = (opt: {
      target?: FabricObject;
      e?: MouseEvent | PointerEvent | TouchEvent;
    }) => {
      if (flagsRef.current.drawingTool !== 'select') return;
      let hitTarget = opt.target as TaggedFabricObject | undefined;
      if (!hitTarget && opt.e) {
        const pt = canvas.getScenePoint(opt.e as MouseEvent);
        const objs = (canvas.getObjects() as TaggedFabricObject[])
          .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide && o.dataElementId)
          .reverse();
        hitTarget = objs.find((o) => o.containsPoint(pt));
      }
      if (hitTarget?.dataElementId) {
        const found = pageRef.current.elements.find(
          (e) => e.id === hitTarget!.dataElementId
        );
        if (found && isTextElement(found)) {
          callbacksRef.current.onSelectElements([found.id]);
          callbacksRef.current.onSetTextEditingTarget(found.id);
        }
      }
    };

    const handleMouseMove = (opt: { e?: MouseEvent | PointerEvent | TouchEvent }) => {
      if (flagsRef.current.drawingTool === 'eyedropper' && opt.e && 'clientX' in opt.e) {
        const ev = opt.e as MouseEvent;
        const hex = sampleHexAtClientPoint(ev.clientX, ev.clientY);
        setEyedropperSample({ xPx: ev.clientX, yPx: ev.clientY, hex });
      } else if (eyedropperSample !== null) {
        setEyedropperSample(null);
      }

      if (flagsRef.current.drawingTool === 'eraser' && eraserSweepRef.current && opt.e) {
        const pt = canvas.getScenePoint(opt.e as MouseEvent);
        eraseAtScenePoint(pt);
      }
    };

    const handleMouseUp = (opt: { e?: MouseEvent | PointerEvent | TouchEvent }) => {
      clearSnapLines();
      if (transformHudRef.current) {
        transformHudRef.current.style.display = 'none';
      }
      eraserSweepRef.current = false;

      if (blankClickStartRef.current && opt.e && 'clientX' in opt.e) {
        const start = blankClickStartRef.current;
        blankClickStartRef.current = null;
        const ev = opt.e as MouseEvent;
        const moved = Math.hypot(ev.clientX - start.clientX, ev.clientY - start.clientY);
        if (
          !start.hadTarget &&
          moved < 4 &&
          flagsRef.current.drawingTool === 'select' &&
          !flagsRef.current.pendingShapeToDraw
        ) {
          callbacksRef.current.onSelectElements([]);
          const sheetRect = sheetWrapperRef.current?.getBoundingClientRect();
          const insideSheet = Boolean(
            sheetRect &&
              ev.clientX >= sheetRect.left &&
              ev.clientX <= sheetRect.right &&
              ev.clientY >= sheetRect.top &&
              ev.clientY <= sheetRect.bottom
          );
          const docEnabled = pageRef.current.documentContent?.enabled ?? true;
          if (insideSheet && docEnabled) {
            const pt = canvas.getScenePoint(ev);
            const hitAny = (canvas.getObjects() as TaggedFabricObject[])
              .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide && o.dataElementId)
              .some((o) => o.containsPoint(pt));
            if (!hitAny) {
              pendingDocumentFocusRef.current = {
                clientX: ev.clientX,
                clientY: ev.clientY,
              };
              callbacksRef.current.onSetTextEditingTarget('document');
              return;
            }
          }
          callbacksRef.current.onSetTextEditingTarget('none');
        }
      }
    };

    canvas.on('selection:created', syncSelectionToReact);
    canvas.on('selection:updated', syncSelectionToReact);
    canvas.on('selection:cleared', syncSelectionToReact);
    canvas.on('object:moving', handleMoving);
    canvas.on('object:scaling', handleScaling);
    canvas.on('object:rotating', handleRotating);
    canvas.on('object:modified', commitCanvasTransformsToState);
    canvas.on('path:created', handlePathCreated);
    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:up', handleMouseUp);
    canvas.on('mouse:dblclick', handleDblClick);

    return () => {
      try {
        canvas.dispose();
      } catch {
        // ignore
      }
      fabricRef.current = null;
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [page.id]);

  // Configure Drawing Mode, Eraser, Bucket, Eyedropper, Pending Shape & Coherent Cursor System
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const toolCursor = getCanvasToolCursor(drawingTool, {
      spacePressed,
      isPanning,
      altPressed,
      eraserSizeMm,
      zoom,
      hasPendingShape: Boolean(pendingShapeToDraw),
    });

    canvas.defaultCursor = toolCursor;
    canvas.freeDrawingCursor = toolCursor;

    if (drawingTool === 'pencil' || drawingTool === 'brush') {
      const brush = new PencilBrush(canvas);
      brush.color = drawingColor;
      const baseW = mmToScenePx(
        drawingTool === 'brush' ? drawingWidthMm * 2.2 : drawingWidthMm
      );
      brush.width = baseW;
      if (drawingStrokeStyle === 'dashed') {
        brush.strokeDashArray = [Math.max(4, baseW * 3), Math.max(3, baseW * 2)];
      } else if (drawingStrokeStyle === 'dotted') {
        brush.strokeDashArray = [Math.max(1, baseW * 0.4), Math.max(3, baseW * 2.2)];
      } else {
        brush.strokeDashArray = null;
      }
      canvas.freeDrawingBrush = brush;
      canvas.isDrawingMode = true;
      canvas.selection = false;
      canvas.skipTargetFind = false;
      canvas.hoverCursor = toolCursor;
    } else {
      canvas.isDrawingMode = false;
      canvas.selection =
        drawingTool === 'select' && !spacePressed && !pendingShapeToDraw;
      // CRITICAL: Eyedropper, bucket & pending shape creation NEVER select objects!
      canvas.skipTargetFind =
        Boolean(pendingShapeToDraw) ||
        spacePressed ||
        drawingTool === 'eyedropper' ||
        drawingTool === 'bucket' ||
        drawingTool === 'eraser' ||
        drawingTool === 'pan' ||
        drawingTool === 'zoom' ||
        drawingTool === 'measure' ||
        drawingTool === 'text' ||
        drawingTool === 'pen' ||
        drawingTool === 'connector' ||
        drawingTool === 'selection-brush';
      canvas.hoverCursor =
        drawingTool === 'select' && !spacePressed && !pendingShapeToDraw
          ? CURSOR_URI.move
          : toolCursor;
    }

    if (drawingTool !== 'eyedropper') {
      setEyedropperSample(null);
    }

    canvas.requestRenderAll();
  }, [
    drawingTool,
    drawingColor,
    drawingWidthMm,
    drawingStrokeStyle,
    eraserSizeMm,
    zoom,
    pendingShapeToDraw,
    spacePressed,
    isPanning,
    altPressed,
  ]);

  // Update dimensions, zoom & guide overlays
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const sceneW = mmToScenePx(page.widthMm);
    const sceneH = mmToScenePx(page.heightMm);
    canvas.setDimensions({
      width: Math.round(sceneW * zoom),
      height: Math.round(sceneH * zoom),
    });
    canvas.setZoom(zoom);
    drawGuides(canvas, page, showMarginGuides, showGrid, gridSizeMm);
    canvas.requestRenderAll();
  }, [
    page.widthMm,
    page.heightMm,
    page.marginsMm,
    zoom,
    showMarginGuides,
    showGrid,
    gridSizeMm,
  ]);

  // Incrementally synchronize elements into Fabric Canvas without tearing down untouched objects (eliminates flicker)
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    let cancelled = false;
    isSyncingFromPropsRef.current = true;

    const applyCommonFabricProps = (
      fabObj: TaggedFabricObject,
      el: PageElement
    ) => {
      const lockPos = Boolean(
        el.anchoring?.lockPosition || el.anchoring?.mode === 'page'
      );
      const lockSz = Boolean(
        el.anchoring?.lockSize || el.anchoring?.mode === 'page'
      );
      const lockRatio =
        'lockAspectRatio' in el ? Boolean(el.lockAspectRatio) : false;
      const fullyLocked = lockPos && lockSz;
      const customAccent = flagsRef.current.accentColor || '#6D28D9';

      fabObj.set({
        cornerColor: fullyLocked ? '#F59E0B' : customAccent,
        cornerStrokeColor: '#FFFFFF',
        cornerStyle: 'circle',
        cornerSize: 11,
        touchCornerSize: 22,
        transparentCorners: false,
        borderColor: fullyLocked ? '#F59E0B' : customAccent,
        borderDashArray: fullyLocked ? [5, 3] : undefined,
        borderScaleFactor: 1.8,
        padding: 0,
        hasControls: !fullyLocked,
        hoverCursor: fullyLocked ? CURSOR_URI['not-allowed'] : CURSOR_URI.move,
        moveCursor: lockPos ? CURSOR_URI['not-allowed'] : CURSOR_URI.move,
        lockUniScaling: lockRatio,
        lockMovementX: lockPos,
        lockMovementY: lockPos,
        lockScalingX: lockSz,
        lockScalingY: lockSz,
        lockRotation: fullyLocked,
      });

      const cornerNames = ['mt', 'mb', 'ml', 'mr', 'tl', 'tr', 'bl', 'br'] as const;
      for (const cName of cornerNames) {
        const ctrl = fabObj.controls[cName];
        if (ctrl) {
          ctrl.cursorStyleHandler = (_ev, _ctrl, fabricObj) =>
            getFabricResizeCursor(cName, fabricObj.angle ?? 0);
        }
      }
      if (fabObj.controls.mtr) {
        fabObj.controls.mtr.cursorStyleHandler = () => CURSOR_URI.rotate;
      }

      fabObj.setControlsVisibility({
        mt: !lockSz,
        mb: !lockSz,
        ml: !lockSz,
        mr: !lockSz,
        tl: !lockSz,
        tr: !lockSz,
        bl: !lockSz,
        br: !lockSz,
        mtr: !fullyLocked,
      });

      fabObj.dataElementId = el.id;
      fabObj.dataLockAspectRatio = lockRatio;
    };

    const getImageVisualSig = (el: PageImageElement): string =>
      JSON.stringify({
        assetId: el.assetId,
        adj: el.adjustments,
        border: el.border,
        cr: el.cornerRadiusMm,
        crr: el.cornerRadiiMm,
        fx: el.flipX,
        fy: el.flipY,
        crop: el.crop,
      });

    const syncObjects = async () => {
      try {
        const samePage = lastSyncedPageIdRef.current === page.id;
        if (!samePage) {
          const allNonGuides = canvas
            .getObjects()
            .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide);
          if (allNonGuides.length > 0) {
            canvas.remove(...allNonGuides);
          }
          lastElementSignaturesRef.current.clear();
          lastSyncedPageIdRef.current = page.id;
        }

        const existingMap = new Map<string, TaggedFabricObject>();
        for (const obj of canvas.getObjects()) {
          const tagged = obj as TaggedFabricObject;
          if ((tagged as TaggedGuideObject).isPrintAppGuide) continue;
          if (tagged.dataElementId) {
            existingMap.set(tagged.dataElementId, tagged);
          }
        }

        const visibleElements = page.elements.filter((el) => {
          if (el.visible === false) return false;
          if ((isShapeElement(el) || isDrawingElement(el)) && editingVectorElementId === el.id) {
            return false;
          }
          if (isTextElement(el) && textEditingTarget === el.id) {
            return false;
          }
          return true;
        });

        const desiredIds = new Set(visibleElements.map((e) => e.id));
        const toRemove: TaggedFabricObject[] = [];
        for (const [id, obj] of existingMap.entries()) {
          if (!desiredIds.has(id)) {
            toRemove.push(obj);
            existingMap.delete(id);
            lastElementSignaturesRef.current.delete(id);
          }
        }

        // Pre-build any brand-new or structurally replaced objects before mutating the visible canvas
        const prepared: Array<{
          el: PageElement;
          obj: TaggedFabricObject;
          isNew: boolean;
          replaces?: TaggedFabricObject;
        }> = [];
        let needsRender = toRemove.length > 0;

        for (const el of visibleElements) {
          const fullSig = JSON.stringify(el);
          const prevSig = lastElementSignaturesRef.current.get(el.id);
          const existing = existingMap.get(el.id);

          // Fast path: untouched element on same page — keep object alive in place!
          if (existing && prevSig === fullSig) {
            prepared.push({ el, obj: existing, isNew: false });
            continue;
          }

          // In-place live update path for vector shapes, icons, drawings, and textboxes
          if (existing && isShapeElement(el) && existing instanceof LiveVectorShapeObject) {
            const imgAssetId = el.imageFill?.assetId;
            if (imgAssetId && !shapeImageCacheRef.current.has(imgAssetId)) {
              void getAssetObjectUrl(imgAssetId).then((url) => {
                if (!url) return;
                const im = new Image();
                im.onload = () => {
                  shapeImageCacheRef.current.set(imgAssetId, im);
                  fabricRef.current?.requestRenderAll();
                };
                im.src = url;
              });
            }
            existing.shapeEl = el;
            existing.set({
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              width: el.widthMm * SCENE_PX_PER_MM,
              height: el.heightMm * SCENE_PX_PER_MM,
              scaleX: 1,
              scaleY: 1,
              angle: el.angle,
              opacity: el.opacity ?? 1,
              dirty: true,
            });
            existing.setCoords();
            applyCommonFabricProps(existing, el);
            lastElementSignaturesRef.current.set(el.id, fullSig);
            prepared.push({ el, obj: existing, isNew: false });
            needsRender = true;
            continue;
          }

          if (existing && isIconElement(el) && existing instanceof LiveVectorIconObject) {
            existing.iconEl = el;
            existing.set({
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              width: el.widthMm * SCENE_PX_PER_MM,
              height: el.heightMm * SCENE_PX_PER_MM,
              scaleX: 1,
              scaleY: 1,
              angle: el.angle,
              opacity: el.opacity ?? 1,
              dirty: true,
            });
            existing.setCoords();
            applyCommonFabricProps(existing, el);
            lastElementSignaturesRef.current.set(el.id, fullSig);
            prepared.push({ el, obj: existing, isNew: false });
            needsRender = true;
            continue;
          }

          if (existing && isDrawingElement(el) && existing instanceof LiveVectorDrawingObject) {
            existing.drawingEl = el;
            existing.set({
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              width: el.widthMm * SCENE_PX_PER_MM,
              height: el.heightMm * SCENE_PX_PER_MM,
              scaleX: 1,
              scaleY: 1,
              angle: el.angle,
              opacity: el.opacity ?? 1,
              dirty: true,
            });
            existing.setCoords();
            applyCommonFabricProps(existing, el);
            lastElementSignaturesRef.current.set(el.id, fullSig);
            prepared.push({ el, obj: existing, isNew: false });
            needsRender = true;
            continue;
          }

          if (existing && isTextElement(el) && existing instanceof LiveVectorTextBoxObject) {
            existing.textEl = el;
            existing.set({
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              width: el.widthMm * SCENE_PX_PER_MM,
              height: el.heightMm * SCENE_PX_PER_MM,
              scaleX: 1,
              scaleY: 1,
              angle: el.angle,
              opacity: el.opacity ?? 1,
              dirty: true,
            });
            existing.setCoords();
            applyCommonFabricProps(existing, el);
            lastElementSignaturesRef.current.set(el.id, fullSig);
            prepared.push({ el, obj: existing, isNew: false });
            needsRender = true;
            continue;
          }

          // In-place geometry update path for images whose bitmap/filters did not change
          if (existing && isImageElement(el) && existing instanceof FabricImage) {
            const nextImgKey = getImageVisualSig(el);
            const prevImgKey = (existing as TaggedFabricObject & { _laycoImgKey?: string })._laycoImgKey;
            if (prevImgKey && prevImgKey === nextImgKey) {
              const baseW = existing.width || el.naturalWidthPx || 1;
              const baseH = existing.height || el.naturalHeightPx || 1;
              existing.set({
                left: mmToScenePx(el.centerXMm),
                top: mmToScenePx(el.centerYMm),
                scaleX: (el.widthMm * SCENE_PX_PER_MM) / baseW,
                scaleY: (el.heightMm * SCENE_PX_PER_MM) / baseH,
                angle: el.angle,
                opacity: el.opacity ?? 1,
              });
              existing.setCoords();
              applyCommonFabricProps(existing, el);
              lastElementSignaturesRef.current.set(el.id, fullSig);
              prepared.push({ el, obj: existing, isNew: false });
              needsRender = true;
              continue;
            }
          }

          // Full creation for new element or image with changed bitmap/filters/crop
          let fabObj: TaggedFabricObject | null = null;
          if (isImageElement(el)) {
            const url = await getAssetObjectUrl(el.assetId);
            if (cancelled || !url) continue;

            const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
            const hasAnyRadius =
              radii.tl > 0 || radii.tr > 0 || radii.br > 0 || radii.bl > 0;
            const needsCanvasFilter =
              hasNonDefaultAdjustments(el.adjustments) ||
              Boolean(el.border?.enabled) ||
              hasAnyRadius ||
              Boolean(el.flipX) ||
              Boolean(el.flipY);

            if (needsCanvasFilter) {
              const offCanvas = await renderStyledImageElementToCanvas(el, url);
              if (cancelled) return;
              fabObj = new FabricImage(offCanvas, {
                originX: 'center',
                originY: 'center',
                left: mmToScenePx(el.centerXMm),
                top: mmToScenePx(el.centerYMm),
                angle: el.angle,
                opacity: el.opacity ?? 1,
                scaleX: (el.widthMm * SCENE_PX_PER_MM) / offCanvas.width,
                scaleY: (el.heightMm * SCENE_PX_PER_MM) / offCanvas.height,
              }) as TaggedFabricObject;
            } else {
              fabObj = (await FabricImage.fromURL(
                url,
                {},
                {
                  originX: 'center',
                  originY: 'center',
                  left: mmToScenePx(el.centerXMm),
                  top: mmToScenePx(el.centerYMm),
                  angle: el.angle,
                  opacity: el.opacity ?? 1,
                }
              )) as TaggedFabricObject;
              if (cancelled) return;
              const origSize = (fabObj as FabricImage).getOriginalSize();
              if (el.crop) {
                fabObj.set({
                  cropX: el.crop.xPx,
                  cropY: el.crop.yPx,
                  width: el.crop.widthPx,
                  height: el.crop.heightPx,
                });
              } else {
                fabObj.set({
                  cropX: 0,
                  cropY: 0,
                  width: origSize.width || el.naturalWidthPx,
                  height: origSize.height || el.naturalHeightPx,
                });
              }
              const baseW = fabObj.width || el.naturalWidthPx || 1;
              const baseH = fabObj.height || el.naturalHeightPx || 1;
              fabObj.set({
                scaleX: (el.widthMm * SCENE_PX_PER_MM) / baseW,
                scaleY: (el.heightMm * SCENE_PX_PER_MM) / baseH,
              });
            }
            (fabObj as TaggedFabricObject & { _laycoImgKey?: string })._laycoImgKey =
              getImageVisualSig(el);
          } else if (isShapeElement(el)) {
            const imgAssetId = el.imageFill?.assetId;
            if (imgAssetId && !shapeImageCacheRef.current.has(imgAssetId)) {
              void getAssetObjectUrl(imgAssetId).then((url) => {
                if (!url) return;
                const im = new Image();
                im.onload = () => {
                  shapeImageCacheRef.current.set(imgAssetId, im);
                  fabricRef.current?.requestRenderAll();
                };
                im.src = url;
              });
            }
            fabObj = new LiveVectorShapeObject(
              el,
              {
                originX: 'center',
                originY: 'center',
                left: mmToScenePx(el.centerXMm),
                top: mmToScenePx(el.centerYMm),
                width: el.widthMm * SCENE_PX_PER_MM,
                height: el.heightMm * SCENE_PX_PER_MM,
                angle: el.angle,
                opacity: el.opacity ?? 1,
              },
              (id) => shapeImageCacheRef.current.get(id) ?? null
            ) as TaggedFabricObject;
          } else if (isIconElement(el)) {
            fabObj = new LiveVectorIconObject(el, {
              originX: 'center',
              originY: 'center',
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              width: el.widthMm * SCENE_PX_PER_MM,
              height: el.heightMm * SCENE_PX_PER_MM,
              angle: el.angle,
              opacity: el.opacity ?? 1,
            }) as TaggedFabricObject;
          } else if (isDrawingElement(el)) {
            fabObj = new LiveVectorDrawingObject(el, {
              originX: 'center',
              originY: 'center',
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              width: el.widthMm * SCENE_PX_PER_MM,
              height: el.heightMm * SCENE_PX_PER_MM,
              angle: el.angle,
              opacity: el.opacity ?? 1,
            }) as TaggedFabricObject;
          } else if (isTextElement(el)) {
            fabObj = new LiveVectorTextBoxObject(el, {
              originX: 'center',
              originY: 'center',
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              width: el.widthMm * SCENE_PX_PER_MM,
              height: el.heightMm * SCENE_PX_PER_MM,
              angle: el.angle,
              opacity: el.opacity ?? 1,
            }) as TaggedFabricObject;
          }

          if (!fabObj) continue;
          applyCommonFabricProps(fabObj, el);
          lastElementSignaturesRef.current.set(el.id, fullSig);
          prepared.push({ el, obj: fabObj, isNew: true, replaces: existing });
          needsRender = true;
        }

        if (cancelled) return;

        // Apply removes and adds atomically in one synchronous tick (zero blank frame)
        if (toRemove.length > 0) {
          canvas.remove(...toRemove);
        }
        for (const item of prepared) {
          if (item.replaces) {
            canvas.remove(item.replaces);
          }
          if (item.isNew) {
            canvas.add(item.obj);
          }
        }

        // Preserve exact element stacking order above guides
        const guideCount = canvas
          .getObjects()
          .filter((o) => (o as TaggedGuideObject).isPrintAppGuide).length;
        let orderChanged = false;
        prepared.forEach((item, idx) => {
          const desiredIndex = guideCount + idx;
          const curIndex = canvas.getObjects().indexOf(item.obj);
          if (curIndex !== -1 && curIndex !== desiredIndex) {
            canvas.moveObjectTo(item.obj, desiredIndex);
            orderChanged = true;
          }
        });
        if (orderChanged) needsRender = true;

        // Sync active selection only when needed (avoid flashing handles!)
        const currentActiveIds = (canvas.getActiveObjects() as TaggedFabricObject[])
          .map((o) => o.dataElementId)
          .filter((id): id is string => Boolean(id));
        const matchingObjs = prepared
          .map((p) => p.obj)
          .filter(
            (o) => o.dataElementId && selectedElementIds.includes(o.dataElementId)
          );
        const selectionAlreadyMatches =
          currentActiveIds.length === matchingObjs.length &&
          matchingObjs.every((m) =>
            m.dataElementId ? currentActiveIds.includes(m.dataElementId) : false
          ) &&
          prepared.every((p) => !p.replaces);

        if (!selectionAlreadyMatches) {
          if (matchingObjs.length === 1) {
            canvas.setActiveObject(matchingObjs[0]);
          } else if (matchingObjs.length > 1) {
            canvas.setActiveObject(new ActiveSelection(matchingObjs, { canvas }));
          } else {
            canvas.discardActiveObject();
          }
          needsRender = true;
        }

        if (needsRender) {
          canvas.requestRenderAll();
          generateThumbnail(canvas, page.id);
        }
      } finally {
        if (!cancelled) {
          setTimeout(() => {
            isSyncingFromPropsRef.current = false;
          }, 0);
        }
      }
    };

    void syncObjects();

    return () => {
      cancelled = true;
    };
  }, [
    page.id,
    page.elements,
    page.widthMm,
    page.heightMm,
    textEditingTarget,
    editingVectorElementId,
  ]);

  // Sync external selection changes
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas || isSyncingFromPropsRef.current) return;

    const currentActiveIds = (canvas.getActiveObjects() as TaggedFabricObject[])
      .map((o) => o.dataElementId)
      .filter((id): id is string => Boolean(id));

    const sameSelection =
      currentActiveIds.length === selectedElementIds.length &&
      currentActiveIds.every((id) => selectedElementIds.includes(id));

    if (sameSelection) return;

    isSyncingFromPropsRef.current = true;
    try {
      const objs = (canvas.getObjects() as TaggedFabricObject[]).filter(
        (o) => o.dataElementId && selectedElementIds.includes(o.dataElementId)
      );
      if (objs.length === 0) canvas.discardActiveObject();
      else if (objs.length === 1) canvas.setActiveObject(objs[0]);
      else canvas.setActiveObject(new ActiveSelection(objs, { canvas }));
      canvas.requestRenderAll();
    } finally {
      setTimeout(() => {
        isSyncingFromPropsRef.current = false;
      }, 0);
    }
  }, [selectedElementIds]);

  // Object-level elastic Boing drop animation (smooth scale bounce on newly dropped items, not the sheet)
  useEffect(() => {
    if (!boingDropTrigger || !boingDropTrigger.nonce) return;
    if (boingDropTrigger.nonce === pendingBoingNonceRef.current) return;
    pendingBoingNonceRef.current = boingDropTrigger.nonce;
    if (!boingDropEnabled || !dragDropWobbleEnabled) return;

    const targetIds = new Set(boingDropTrigger.elementIds);
    if (targetIds.size === 0) return;

    // Cancel any previous boing animation cleanly
    if (boingAnimRef.current.rafId !== null) {
      cancelAnimationFrame(boingAnimRef.current.rafId);
      boingAnimRef.current.rafId = null;
    }
    if (boingAnimRef.current.restore) {
      boingAnimRef.current.restore();
      boingAnimRef.current.restore = null;
    }

    let cancelled = false;
    let pollCount = 0;

    const runSpring = (targets: TaggedFabricObject[]) => {
      const canvas = fabricRef.current;
      if (!canvas || cancelled || targets.length === 0) return;

      const strength = Math.max(0.4, Math.min(1.8, dragDropWobbleStrength ?? 1));
      const baselines = targets.map((obj) => ({
        obj,
        scaleX: obj.scaleX ?? 1,
        scaleY: obj.scaleY ?? 1,
        angle: obj.angle ?? 0,
      }));

      const restoreAll = () => {
        for (const b of baselines) {
          b.obj.set({
            scaleX: b.scaleX,
            scaleY: b.scaleY,
            angle: b.angle,
          });
          b.obj.setCoords();
        }
        fabricRef.current?.requestRenderAll();
      };

      boingAnimRef.current.restore = restoreAll;

      const startAt = performance.now();
      const durationMs = 470;

      const tick = (now: number) => {
        if (cancelled) return;
        const c = fabricRef.current;
        if (!c) return;
        const elapsed = now - startAt;
        const t = Math.min(1, elapsed / durationMs);

        if (t >= 1) {
          restoreAll();
          boingAnimRef.current.rafId = null;
          boingAnimRef.current.restore = null;
          return;
        }

        const env = Math.pow(1 - t, 1.8);
        const wave = Math.sin(t * Math.PI * 3.15);
        const sxMult = 1 + 0.14 * strength * wave * env;
        const syMult = 1 - 0.1 * strength * wave * env;
        const tilt = 3.0 * strength * Math.sin(t * Math.PI * 2.4) * env;

        for (const b of baselines) {
          b.obj.set({
            scaleX: b.scaleX * sxMult,
            scaleY: b.scaleY * syMult,
            angle: b.angle + tilt,
          });
        }
        c.requestRenderAll();
        boingAnimRef.current.rafId = requestAnimationFrame(tick);
      };

      boingAnimRef.current.rafId = requestAnimationFrame(tick);
    };

    const tryFindAndRun = () => {
      if (cancelled) return;
      const canvas = fabricRef.current;
      if (!canvas) return;
      const matched = (canvas.getObjects() as TaggedFabricObject[]).filter(
        (o) => o.dataElementId && targetIds.has(o.dataElementId)
      );
      if (matched.length > 0) {
        runSpring(matched);
        return;
      }
      if (pollCount < 18) {
        pollCount += 1;
        boingAnimRef.current.rafId = requestAnimationFrame(tryFindAndRun);
      }
    };

    boingAnimRef.current.rafId = requestAnimationFrame(tryFindAndRun);

    return () => {
      cancelled = true;
      if (boingAnimRef.current.rafId !== null) {
        cancelAnimationFrame(boingAnimRef.current.rafId);
        boingAnimRef.current.rafId = null;
      }
      if (boingAnimRef.current.restore) {
        boingAnimRef.current.restore();
        boingAnimRef.current.restore = null;
      }
    };
  }, [
    boingDropTrigger?.nonce,
    boingDropTrigger?.elementIds,
    boingDropEnabled,
    dragDropWobbleEnabled,
    dragDropWobbleStrength,
    page.elements,
  ]);

  // Vertical-only mouse wheel scroll + Ctrl+Wheel / Touchpad Pinch-to-Zoom (non-passive)
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    let gestureBaseZoom = exactZoomRef.current;

    const applyZoomDelta = (nextExact: number, clientX?: number, clientY?: number) => {
      const clampedExact = Math.max(0.2, Math.min(3.0, nextExact));
      const prevRounded = flagsRef.current.zoom;
      const nextRounded = Number(clampedExact.toFixed(2));
      exactZoomRef.current = clampedExact;

      if (nextRounded !== prevRounded) {
        // Keep pointer anchor position stable when zooming
        if (clientX !== undefined && clientY !== undefined && prevRounded > 0) {
          const rect = vp.getBoundingClientRect();
          const offsetX = clientX - rect.left + vp.scrollLeft;
          const offsetY = clientY - rect.top + vp.scrollTop;
          const ratio = nextRounded / prevRounded;
          requestAnimationFrame(() => {
            vp.scrollLeft = Math.max(0, offsetX * ratio - (clientX - rect.left));
            vp.scrollTop = Math.max(0, offsetY * ratio - (clientY - rect.top));
            updateRulerOffsets();
          });
        }
        callbacksRef.current.onZoomChange(nextRounded);
      }
    };

    const onNativeWheel = (e: WheelEvent) => {
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= vp.clientHeight;

      // Touchpad pinch-to-zoom (browser sets ctrlKey=true) OR Ctrl/Cmd + Mouse Wheel
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        if (dy === 0) return;

        // Smooth proportional step for both continuous touchpad pinch & discrete wheel ticks
        const scaleFactor = Math.exp(-dy * 0.0022);
        const nextExact = exactZoomRef.current * scaleFactor;
        applyZoomDelta(nextExact, e.clientX, e.clientY);
        return;
      }

      // Regular mouse wheel / touchpad two-finger scroll: STRICTLY vertical only
      e.preventDefault();
      if (dy !== 0) {
        vp.scrollTop += dy;
      }
    };

    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gestureBaseZoom = exactZoomRef.current;
    };

    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const ge = e as Event & { scale?: number; clientX?: number; clientY?: number };
      if (typeof ge.scale === 'number') {
        applyZoomDelta(gestureBaseZoom * ge.scale, ge.clientX, ge.clientY);
      }
    };

    vp.addEventListener('wheel', onNativeWheel, { passive: false });
    vp.addEventListener('gesturestart', onGestureStart, { passive: false });
    vp.addEventListener('gesturechange', onGestureChange, { passive: false });

    return () => {
      vp.removeEventListener('wheel', onNativeWheel);
      vp.removeEventListener('gesturestart', onGestureStart);
      vp.removeEventListener('gesturechange', onGestureChange);
    };
  }, []);

  // Spacebar / Middle-Mouse / Pan-Tool Dragging + Measure Tool
  const getSheetCoordsMm = (clientX: number, clientY: number) => {
    const sh = sheetWrapperRef.current;
    if (!sh) return null;
    const rect = sh.getBoundingClientRect();
    const xMm = scenePxToMm((clientX - rect.left) / Math.max(0.1, zoom));
    const yMm = scenePxToMm((clientY - rect.top) / Math.max(0.1, zoom));
    return {
      xMm: Number(Math.max(0, Math.min(page.widthMm, xMm)).toFixed(1)),
      yMm: Number(Math.max(0, Math.min(page.heightMm, yMm)).toFixed(1)),
    };
  };

  const handleViewportPointerDown = (e: React.PointerEvent) => {
    const wantsPan = spacePressed || drawingTool === 'pan' || e.button === 1;
    if (wantsPan && viewportRef.current) {
      e.preventDefault();
      e.stopPropagation();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setIsPanning(true);
      panDragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        scrollLeft: viewportRef.current.scrollLeft,
        scrollTop: viewportRef.current.scrollTop,
      };
      return;
    }

    if (pendingShapeToDraw && e.button === 0) {
      const coords = getSheetCoordsMm(e.clientX, e.clientY);
      if (coords) {
        e.preventDefault();
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        shapeDragRef.current = true;
        setShapeDraftBox({
          active: true,
          startXMm: coords.xMm,
          startYMm: coords.yMm,
          endXMm: coords.xMm,
          endYMm: coords.yMm,
        });
      }
      return;
    }

    if (drawingTool === 'measure' && e.button === 0) {
      const coords = getSheetCoordsMm(e.clientX, e.clientY);
      if (coords) {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        measureDragRef.current = true;
        setMeasureBox({
          active: true,
          startXMm: coords.xMm,
          startYMm: coords.yMm,
          endXMm: coords.xMm,
          endYMm: coords.yMm,
        });
      }
      return;
    }

    if (
      e.button === 0 &&
      !(e.target as HTMLElement).closest('[data-page-sheet="true"]')
    ) {
      onSelectElements([]);
      if (textEditingTarget !== 'none') {
        onSetTextEditingTarget('none');
      }
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent) => {
    const coords = getSheetCoordsMm(e.clientX, e.clientY);
    if (coords) setCursorMm(coords);

    if (cropDragRef.current && croppingElementId) {
      const drag = cropDragRef.current;
      const cropEl = pageRef.current.elements.find(
        (el) => el.id === croppingElementId && isImageElement(el)
      ) as PageImageElement | undefined;
      if (cropEl) {
        const scale = SCENE_PX_PER_MM * zoom;
        const boxWidthPx = cropEl.widthMm * scale;
        const boxHeightPx = cropEl.heightMm * scale;
        const pxScaleX = cropEl.naturalWidthPx / Math.max(1, boxWidthPx);
        const pxScaleY = cropEl.naturalHeightPx / Math.max(1, boxHeightPx);
        const dxPx = (e.clientX - drag.startX) * pxScaleX;
        const dyPx = (e.clientY - drag.startY) * pxScaleY;
        const s = drag.startRect;
        const natW = cropEl.naturalWidthPx;
        const natH = cropEl.naturalHeightPx;
        const minSz = 20;

        if (drag.mode === 'move') {
          const nx = Math.max(0, Math.min(natW - s.widthPx, s.xPx + dxPx));
          const ny = Math.max(0, Math.min(natH - s.heightPx, s.yPx + dyPx));
          setOnSheetCropState({
            ...s,
            xPx: Math.round(nx),
            yPx: Math.round(ny),
          });
          return;
        }

        let left = s.xPx;
        let top = s.yPx;
        let right = s.xPx + s.widthPx;
        let bottom = s.yPx + s.heightPx;

        if (drag.mode.includes('w')) left = Math.max(0, Math.min(right - minSz, s.xPx + dxPx));
        if (drag.mode.includes('e')) right = Math.min(natW, Math.max(left + minSz, s.xPx + s.widthPx + dxPx));
        if (drag.mode.includes('n')) top = Math.max(0, Math.min(bottom - minSz, s.yPx + dyPx));
        if (drag.mode.includes('s')) bottom = Math.min(natH, Math.max(top + minSz, s.yPx + s.heightPx + dyPx));

        setOnSheetCropState({
          xPx: Math.round(left),
          yPx: Math.round(top),
          widthPx: Math.max(minSz, Math.round(right - left)),
          heightPx: Math.max(minSz, Math.round(bottom - top)),
        });
        return;
      }
    }

    if (panDragRef.current.active && viewportRef.current) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      viewportRef.current.scrollLeft = panDragRef.current.scrollLeft - dx;
      viewportRef.current.scrollTop = panDragRef.current.scrollTop - dy;
      updateRulerOffsets();
      return;
    }

    if (shapeDragRef.current && coords) {
      setShapeDraftBox((prev) => {
        if (!prev) return null;
        let nextEndX = coords.xMm;
        let nextEndY = coords.yMm;
        if (isShiftHeldRef.current) {
          const dx = coords.xMm - prev.startXMm;
          const dy = coords.yMm - prev.startYMm;
          const side = Math.max(Math.abs(dx), Math.abs(dy));
          nextEndX = prev.startXMm + Math.sign(dx || 1) * side;
          nextEndY = prev.startYMm + Math.sign(dy || 1) * side;
        }
        return { ...prev, endXMm: nextEndX, endYMm: nextEndY };
      });
      return;
    }

    if (measureDragRef.current && coords) {
      setMeasureBox((prev) =>
        prev
          ? {
              ...prev,
              endXMm: coords.xMm,
              endYMm: coords.yMm,
            }
          : null
      );
    }
  };

  const handleViewportPointerUp = () => {
    cropDragRef.current = null;
    panDragRef.current.active = false;
    setIsPanning(false);
    measureDragRef.current = false;

    if (shapeDragRef.current && shapeDraftBox && pendingShapeToDraw) {
      shapeDragRef.current = false;
      const x1 = Math.min(shapeDraftBox.startXMm, shapeDraftBox.endXMm);
      const y1 = Math.min(shapeDraftBox.startYMm, shapeDraftBox.endYMm);
      const wRaw = Math.abs(shapeDraftBox.endXMm - shapeDraftBox.startXMm);
      const hRaw = Math.abs(shapeDraftBox.endYMm - shapeDraftBox.startYMm);
      const isLine = isLineLikeShape(pendingShapeToDraw);

      const finalW = wRaw >= 3 ? wRaw : isLine ? 60 : 40;
      const finalH = hRaw >= 3 ? hRaw : isLine ? 6 : 28;
      const centerXMm = wRaw >= 3 ? x1 + finalW / 2 : shapeDraftBox.startXMm;
      const centerYMm = hRaw >= 3 ? y1 + finalH / 2 : shapeDraftBox.startYMm;

      const kind = pendingShapeToDraw;
      setShapeDraftBox(null);
      onFinishDrawShape?.(kind, {
        centerXMm: Number(centerXMm.toFixed(2)),
        centerYMm: Number(centerYMm.toFixed(2)),
        widthMm: Number(finalW.toFixed(2)),
        heightMm: Number(finalH.toFixed(2)),
      });
    }
  };

  const hitTestElementsInMm = (
    elements: PageElement[],
    xMm: number,
    yMm: number,
    lineToleranceMm = 1.2
  ): PageElement | null => {
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      if (el.visible === false) continue;
      const dx = xMm - el.centerXMm;
      const dy = yMm - el.centerYMm;
      const rad = ((-el.angle || 0) * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const pad =
        isShapeElement(el) && isLineLikeShape(el.shapeType)
          ? Math.max(4, lineToleranceMm)
          : 1.5;
      if (
        Math.abs(lx) <= el.widthMm / 2 + pad &&
        Math.abs(ly) <= el.heightMm / 2 + pad
      ) {
        return el;
      }
    }
    return null;
  };

  const findHitElementAtPoint = (
    clientX: number,
    clientY: number,
    targetPg: PageDocument = page
  ): PageElement | null => {
    const canvas = fabricRef.current;
    if (canvas && targetPg.id === page.id) {
      const pt = canvas.getScenePoint({
        clientX,
        clientY,
      } as unknown as MouseEvent);
      if (Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        const objs = (canvas.getObjects() as TaggedFabricObject[])
          .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide && o.dataElementId)
          .reverse();

        for (const obj of objs) {
          if (obj.containsPoint(pt)) {
            const found = page.elements.find((el) => el.id === obj.dataElementId);
            if (found) return found;
          }
        }
      }
    }

    // Geometric mm fallback (covers behind/locked elements, editing mode, or inactive pages)
    const sheetEl = sheetWrapperRef.current;
    if (sheetEl && targetPg.id === page.id) {
      const rect = sheetEl.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        const scale = SCENE_PX_PER_MM * zoom;
        const xMm = (clientX - rect.left) / scale;
        const yMm = (clientY - rect.top) / scale;
        return hitTestElementsInMm(targetPg.elements, xMm, yMm);
      }
    }
    return null;
  };

  // Right-click Context Menu Handler (reacts across all canvas cases, excluding UI menus/controls)
  const handleContextMenu = (
    e: React.MouseEvent,
    targetPageOverride?: PageDocument | null
  ) => {
    const targetDom = e.target as HTMLElement | null;
    if (targetDom) {
      const inEditable = Boolean(targetDom.closest('[contenteditable="true"]'));
      if (
        !inEditable &&
        targetDom.closest(
          'button, input, textarea, select, a, [role="menu"], [data-no-context-menu]'
        )
      ) {
        return;
      }
    }

    e.preventDefault();
    e.stopPropagation();

    // Inactive page clicked in Double / Continuous view
    if (targetPageOverride && targetPageOverride.id !== page.id) {
      const sheetRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const scale = SCENE_PX_PER_MM * zoom;
      const xMm = (e.clientX - sheetRect.left) / scale;
      const yMm = (e.clientY - sheetRect.top) / scale;
      const hitInactive = hitTestElementsInMm(targetPageOverride.elements, xMm, yMm);
      if (hitInactive) {
        onSelectPage?.(targetPageOverride.id);
        onSelectElements([hitInactive.id]);
        const kind: ContextMenuKind = hitInactive.templateGroupId
          ? 'grid'
          : isImageElement(hitInactive)
            ? 'image'
            : isTextElement(hitInactive)
              ? 'text'
              : 'shape';
        onOpenContextMenu(e.clientX, e.clientY, kind, hitInactive, targetPageOverride);
        return;
      }
      onOpenContextMenu(e.clientX, e.clientY, 'page', null, targetPageOverride);
      return;
    }

    // Active text selection inside RichTextSurface takes priority
    if (
      textEditingTarget !== 'none' &&
      targetDom?.closest('[contenteditable="true"]')
    ) {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        const editingBox =
          textEditingTarget !== 'document'
            ? page.elements.find((el) => el.id === textEditingTarget) ?? null
            : null;
        onOpenContextMenu(e.clientX, e.clientY, 'text-selection', editingBox, page);
        return;
      }
    }

    const canvas = fabricRef.current;
    if (!canvas) {
      onOpenContextMenu(e.clientX, e.clientY, 'empty', null, page);
      return;
    }

    const pt = canvas.getScenePoint(e.nativeEvent);
    const ptMm = {
      xMm: scenePxToMm(pt.x),
      yMm: scenePxToMm(pt.y),
    };

    // 1. Foreground or background element under pointer
    const hitEl = findHitElementAtPoint(e.clientX, e.clientY);
    if (hitEl) {
      if (textEditingTarget === 'document') {
        onSetTextEditingTarget('none');
      }
      let effectiveSelectedIds = selectedElementIds;
      if (!selectedElementIds.includes(hitEl.id)) {
        if (hitEl.groupId) {
          effectiveSelectedIds = page.elements
            .filter((el) => el.groupId === hitEl.groupId && el.visible !== false)
            .map((el) => el.id);
        } else {
          effectiveSelectedIds = [hitEl.id];
        }
        onSelectElements(effectiveSelectedIds);
      }

      if (effectiveSelectedIds.length > 1) {
        onOpenContextMenu(e.clientX, e.clientY, 'multi', hitEl, page);
        return;
      }

      const kind: ContextMenuKind = hitEl.templateGroupId
        ? 'grid'
        : isImageElement(hitEl)
          ? 'image'
          : isTextElement(hitEl)
            ? 'text'
            : 'shape';
      onOpenContextMenu(e.clientX, e.clientY, kind, hitEl, page);
      return;
    }

    // 2. Header or Footer region
    const inHeader =
      ptMm.xMm >= 0 &&
      ptMm.xMm <= page.widthMm &&
      ptMm.yMm >= 0 &&
      ptMm.yMm <= Math.max(14, page.marginsMm.top);
    const inFooter =
      ptMm.xMm >= 0 &&
      ptMm.xMm <= page.widthMm &&
      ptMm.yMm >= page.heightMm - Math.max(14, page.marginsMm.bottom) &&
      ptMm.yMm <= page.heightMm;

    if (inHeader || inFooter) {
      onOpenContextMenu(e.clientX, e.clientY, 'page', null, page);
      return;
    }

    if (selectedElementIds.length > 1) {
      const activeObj = canvas.getActiveObject();
      if (activeObj && activeObj.containsPoint(pt)) {
        onOpenContextMenu(e.clientX, e.clientY, 'multi', null, page);
        return;
      }
    }

    onOpenContextMenu(e.clientX, e.clientY, 'empty', null, page);
  };

  // Rulers tick calculations
  const stepMm = unit === 'cm' ? 10 : zoom < 0.45 ? 20 : 10;
  const xTicks: number[] = [];
  for (let m = 0; m <= page.widthMm; m += stepMm) xTicks.push(m);
  const yTicks: number[] = [];
  for (let m = 0; m <= page.heightMm; m += stepMm) yTicks.push(m);

  const sheetPxW = Math.round(mmToScenePx(page.widthMm) * zoom);
  const sheetPxH = Math.round(mmToScenePx(page.heightMm) * zoom);

  const editingVectorElement = editingVectorElementId
    ? (page.elements.find(
        (e) =>
          e.id === editingVectorElementId &&
          (isDrawingElement(e) || isShapeElement(e))
      ) as PageDrawingElement | PageShapeElement | undefined) ?? null
    : null;

  return (
    <div
      onContextMenu={(e) => handleContextMenu(e)}
      className="flex-1 flex flex-col min-w-0 bg-gradient-to-br from-[#F3F1FA] via-[#EFECF8] to-[#F7F5FC] dark:from-[#050507] dark:via-[#07070A] dark:to-[#09090D] relative overflow-hidden"
    >
      {/* Top Horizontal Ruler */}
      {showRulers && (
        <div
          data-no-context-menu="true"
          className="h-6 bg-gradient-to-r from-[#F9F8FE] via-[#F6F4FD] to-[#FAF8FF] dark:from-[#0B0B0F] dark:via-[#0B0B0F] dark:to-[#0E0E14] border-b border-[#EDE9FE]/80 dark:border-[#252531] flex shrink-0 select-none overflow-hidden"
        >
          <div className="w-6 h-6 border-r border-[#EDE9FE]/80 dark:border-[#252531] flex items-center justify-center text-[9px] font-mono text-slate-500 shrink-0">
            {unit}
          </div>
          <div className="relative flex-1 overflow-hidden">
            {xTicks.map((mm) => {
              const px = sheetOffset.left + mmToScenePx(mm) * zoom;
              return (
                <div
                  key={mm}
                  style={{ left: px }}
                  className="absolute top-0 bottom-0 border-l border-slate-300 dark:border-[#2A2A38]"
                >
                  <span className="pl-1 text-[9px] font-mono tabular-nums text-slate-500 leading-none">
                    {fromMm(mm, unit)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Middle Area: Vertical Ruler + Scrollable Canvas */}
      <div className="flex-1 flex min-h-0 relative">
        {leftRailCollapsed && onReopenLeftTools && (
          <button
            type="button"
            data-no-context-menu="true"
            onPointerDown={(ev) => ev.stopPropagation()}
            onClick={onReopenLeftTools}
            title="Mostrar barra de herramientas lateral"
            style={{ left: showRulers ? 34 : 12 }}
            className="absolute top-3 z-[65] h-9 px-3 rounded-xl layco-neutral-btn shadow-lg flex items-center gap-2 text-xs font-semibold cursor-pointer transition-all duration-300 hover:scale-[1.03]"
          >
            <PanelLeftOpen className="w-4 h-4 layco-accent-text" />
            <span>Herramientas</span>
          </button>
        )}
        {(leftTab === 'draw' ||
          (drawingTool !== 'select' && drawingTool !== 'pan' && !pendingShapeToDraw)) && (
          <div
            data-no-context-menu="true"
            onPointerDown={(ev) => ev.stopPropagation()}
            className="absolute top-2.5 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-white/95 dark:bg-[#0B0B0F]/95 border border-[#DDD6FE] dark:border-[#252531] shadow-2xl backdrop-blur-md text-[11px] whitespace-nowrap"
          >
            <span
              className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 shrink-0 mr-0.5"
              title={`Color activo: ${activeFill.type === 'none' ? 'Sin relleno' : activeFill.color}`}
              style={{
                background:
                  activeFill.type === 'none'
                    ? 'repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%) 50% / 8px 8px'
                    : activeFill.type === 'linear'
                      ? `linear-gradient(${activeFill.angle ?? 90}deg, ${activeFill.color}, ${activeFill.secondaryColor || activeFill.color})`
                      : activeFill.color,
              }}
            />
            {(
              [
                ['bucket', 'Cubeta', PaintBucket],
                ['select', 'Seleccionar', MousePointer2],
                ['pen', 'Pluma', PenTool],
                ['selection-brush', 'Lazo', Lasso],
                ['eyedropper', 'Gotero', Pipette],
                ['eraser', 'Borrador', Eraser],
              ] as const
            ).map(([tId, tLabel, Icon]) => {
              const active = drawingTool === tId;
              return (
                <button
                  key={tId}
                  type="button"
                  onClick={() => onSelectDrawingTool?.(tId)}
                  title={
                    active && tId !== 'select'
                      ? `${tLabel} activa · Clic otra vez para volver a Seleccionar`
                      : tLabel
                  }
                  className={`h-7 px-2.5 rounded-xl flex items-center gap-1.5 font-medium transition-colors cursor-pointer ${
                    active
                      ? 'layco-pill-active font-semibold ring-1 ring-[var(--layco-accent)]'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tLabel}</span>
                </button>
              );
            })}
          </div>
        )}
        {showRulers && (
          <div
            data-no-context-menu="true"
            className="w-6 bg-gradient-to-b from-[#F9F8FE] via-[#F4F2FB] to-[#F9F7FD] dark:from-[#0B0B0F] dark:via-[#0B0B0F] dark:to-[#0E0E14] border-r border-[#EDE9FE]/80 dark:border-[#252531] relative overflow-hidden shrink-0 select-none"
          >
            {yTicks.map((mm) => {
              const py = sheetOffset.top + mmToScenePx(mm) * zoom;
              return (
                <div
                  key={mm}
                  style={{ top: py }}
                  className="absolute left-0 right-0 border-t border-slate-300 dark:border-slate-700"
                >
                  <span className="block pl-0.5 pt-0.5 text-[8px] font-mono tabular-nums text-slate-500 leading-none">
                    {fromMm(mm, unit)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Scrollable Viewport */}
        <div
          ref={viewportRef}
          onScroll={updateRulerOffsets}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handleViewportPointerMove}
          onPointerUp={handleViewportPointerUp}
          onPointerLeave={() => setCursorMm(null)}
          onContextMenu={handleContextMenu}
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragDepthRef.current += 1;
            if (!isDragOver) setIsDragOver(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDragOver) setIsDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
            if (dragDepthRef.current === 0) setIsDragOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragDepthRef.current = 0;
            setIsDragOver(false);
            const files = Array.from(e.dataTransfer.files);
            if (files.length > 0) onDropFiles(files);
          }}
          style={{
            cursor: getCanvasToolCursor(drawingTool, {
              spacePressed,
              isPanning,
              altPressed,
              eraserSizeMm,
              zoom,
              hasPendingShape: Boolean(pendingShapeToDraw),
            }),
          }}
          className="flex-1 overflow-auto flex items-start justify-center p-6 select-none bg-transparent"
        >
          <div
            className={`py-4 w-full ${
              viewLayout === 'single'
                ? 'flex flex-col items-center gap-6'
                : viewLayout === 'double'
                  ? 'flex flex-row flex-wrap items-start justify-center gap-7 max-w-[1400px]'
                  : 'flex flex-row flex-wrap items-start justify-center gap-6'
            }`}
          >
            {(() => {
              const pagesToRender =
                viewLayout === 'single'
                  ? [page]
                  : allPages && allPages.length > 0
                    ? allPages
                    : [page];
              const totalCount = allPages?.length || 1;

              return (
                <>
                  {pagesToRender.map((p, idx) => {
                    const isActive = p.id === page.id;
                    const pWidthPx = Math.round(p.widthMm * SCENE_PX_PER_MM * zoom);
                    const pHeightPx = Math.round(p.heightMm * SCENE_PX_PER_MM * zoom);
                    const actualIdx = allPages
                      ? allPages.findIndex((ap) => ap.id === p.id)
                      : idx;
                    const displayIdx = actualIdx >= 0 ? actualIdx + 1 : idx + 1;

                  return (
                    <div key={p.id} className="flex flex-col items-center group">
                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-2.5">
                        <span>
                          Página {displayIdx} de {totalCount} · {p.title}
                        </span>
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => onSelectPage?.(p.id)}
                            className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-800 border border-[#DDD6FE] dark:border-slate-700 text-[#6D28D9] dark:text-violet-300 text-[10px] font-medium hover:bg-[#F5F3FF] cursor-pointer"
                          >
                            Activar hoja
                          </button>
                        )}
                        {viewLayout === 'single' && allPages && allPages.length > 1 && (
                          <div className="inline-flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              disabled={actualIdx <= 0}
                              onClick={() => {
                                if (actualIdx > 0 && allPages[actualIdx - 1]) {
                                  onSelectPage?.(allPages[actualIdx - 1].id);
                                }
                              }}
                              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed text-slate-600 dark:text-slate-300"
                              title="Página anterior"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={actualIdx >= allPages.length - 1}
                              onClick={() => {
                                if (actualIdx < allPages.length - 1 && allPages[actualIdx + 1]) {
                                  onSelectPage?.(allPages[actualIdx + 1].id);
                                }
                              }}
                              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed text-slate-600 dark:text-slate-300"
                              title="Página siguiente"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <div
                        ref={isActive ? sheetWrapperRef : undefined}
                        data-page-sheet="true"
                        data-page-id={p.id}
                        onClick={(e) => {
                          if (!isActive) {
                            onSelectPage?.(p.id);
                          } else if (textEditingTarget === 'document') {
                            const targetEl = e.target as HTMLElement;
                            if (!targetEl.closest('.layco-richtext-content')) {
                              richTextApiRef.current?.focusAtClientPoint(e.clientX, e.clientY);
                            }
                          }
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (e.dataTransfer.types.includes('application/x-printapp-drag')) {
                            e.dataTransfer.dropEffect = 'copy';
                          }
                          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                          const scale = SCENE_PX_PER_MM * zoom;
                          const xMm = (e.clientX - rect.left) / scale;
                          const yMm = (e.clientY - rect.top) / scale;
                          const hitCuadro = [...p.elements]
                            .reverse()
                            .find((el): el is PageShapeElement => {
                              if (el.visible === false || !isShapeElement(el)) return false;
                              if (!isCuadroShape(el.shapeType) && !el.imageFill) return false;
                              const rad = (-(el.angle || 0) * Math.PI) / 180;
                              const dx = xMm - el.centerXMm;
                              const dy = yMm - el.centerYMm;
                              const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
                              const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
                              return Math.abs(lx) <= el.widthMm / 2 && Math.abs(ly) <= el.heightMm / 2;
                            });
                          if (hitCuadro) {
                            if (hoveredDropCuadro?.element.id !== hitCuadro.id || hoveredDropCuadro?.pageId !== p.id) {
                              setHoveredDropCuadro({ pageId: p.id, element: hitCuadro });
                            }
                          } else if (hoveredDropCuadro) {
                            setHoveredDropCuadro(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          dragDepthRef.current = 0;
                          setIsDragOver(false);
                          setHoveredDropCuadro(null);

                          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                          const scale = SCENE_PX_PER_MM * zoom;
                          const xMm = Number(Math.max(0, Math.min(p.widthMm, (e.clientX - rect.left) / scale)).toFixed(2));
                          const yMm = Number(Math.max(0, Math.min(p.heightMm, (e.clientY - rect.top) / scale)).toFixed(2));

                          const customPayloadStr = e.dataTransfer.getData('application/x-printapp-drag');
                          if (customPayloadStr) {
                            try {
                              const payload = JSON.parse(customPayloadStr);
                              callbacksRef.current.onDropStudioPayload?.(payload, xMm, yMm, p.id);
                              return;
                            } catch {
                              // Fall through to files
                            }
                          }

                          const files = Array.from(e.dataTransfer.files);
                          if (files.length > 0) {
                            onDropFiles(files, { xMm, yMm, pageId: p.id });
                          }
                        }}
                        onMouseDownCapture={(e) => {
                          if (!isActive || e.button !== 0) return;
                          if (drawingTool !== 'select' || pendingShapeToDraw) return;
                          const canvas = fabricRef.current;
                          if (!canvas) return;

                          // 1. NEVER hijack selection when clicking active resize / rotation handles!
                          const activeObj = canvas.getActiveObject() as TaggedFabricObject | undefined;
                          const vpPt = canvas.getViewportPoint(e.nativeEvent);
                          if (activeObj && activeObj.findControl(vpPt, false)) {
                            return;
                          }

                          const pt = canvas.getScenePoint(e.nativeEvent);
                          const xMm = scenePxToMm(pt.x);
                          const yMm = scenePxToMm(pt.y);

                          const isHollowAtPoint = (el: PageElement): boolean => {
                            if (!isShapeElement(el) || isLineLikeShape(el.shapeType)) return false;
                            const isEmpty = !el.imageFill && el.fill.type === 'none';
                            if (!isEmpty && !isMarcoShape(el.shapeType)) return false;
                            if (isCuadroShape(el.shapeType) && el.imageFill) return false;
                            const rad = ((-el.angle || 0) * Math.PI) / 180;
                            const dx = xMm - el.centerXMm;
                            const dy = yMm - el.centerYMm;
                            const lx = Math.abs(dx * Math.cos(rad) - dy * Math.sin(rad));
                            const ly = Math.abs(dx * Math.sin(rad) + dy * Math.cos(rad));
                            return (
                              lx < Math.max(0, el.widthMm / 2 - 4.5) &&
                              ly < Math.max(0, el.heightMm / 2 - 4.5)
                            );
                          };

                          // 2. Prioritize the currently selected element OR group when clicking inside its bounds
                          if (
                            !e.shiftKey &&
                            !e.altKey &&
                            activeObj &&
                            activeObj.containsPoint(pt)
                          ) {
                            if (activeObj.type === 'activeSelection') {
                              return;
                            }
                            if (activeObj.dataElementId) {
                              const activeEl = page.elements.find(
                                (x) => x.id === activeObj.dataElementId
                              );
                              if (
                                activeEl &&
                                !(isImageElement(activeEl) && activeEl.wrapMode === 'behind')
                              ) {
                                return;
                              }
                            }
                          }

                          const fgObjs = (canvas.getObjects() as TaggedFabricObject[])
                            .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide && o.dataElementId)
                            .reverse();

                          // Prefer solid non-'behind' foreground elements first, skipping hollow interiors
                          let hitObj = fgObjs.find((o) => {
                            if (!o.containsPoint(pt)) return false;
                            const el = page.elements.find((x) => x.id === o.dataElementId);
                            if (!el) return false;
                            if (isImageElement(el) && el.wrapMode === 'behind') return false;
                            if (isHollowAtPoint(el)) return false;
                            return true;
                          });

                          // Fallback: allow selecting 'behind' images (if already selected or empty space) or hollow frames
                          if (!hitObj) {
                            hitObj = fgObjs.find((o) => {
                              if (!o.containsPoint(pt)) return false;
                              const el = page.elements.find((x) => x.id === o.dataElementId);
                              if (!el) return false;
                              if (isImageElement(el) && el.wrapMode === 'behind') {
                                return (
                                  selectedElementIds.includes(el.id) ||
                                  textEditingTarget !== 'document'
                                );
                              }
                              return !isHollowAtPoint(el);
                            });
                          }

                          if (hitObj && hitObj.dataElementId) {
                            if (textEditingTarget === 'document') {
                              onSetTextEditingTarget('none');
                            }
                            if (!selectedElementIds.includes(hitObj.dataElementId)) {
                              onSelectElements([hitObj.dataElementId]);
                            }
                          }
                        }}
                        onContextMenu={(e) => handleContextMenu(e, p)}
                        className={`relative transition-shadow duration-200 ${
                          activeStudioDrag?.sheetHit?.pageId === p.id
                            ? 'ring-2 ring-[var(--layco-accent)] shadow-[0_14px_40px_rgba(109,40,217,0.28)]'
                            : isActive
                              ? isDragOver
                                ? 'ring-2 ring-[#6D28D9] shadow-xl'
                                : 'shadow-[0_10px_32px_rgba(109,40,217,0.16)] ring-2 ring-[#7C3AED]/85'
                              : 'shadow-[0_6px_24px_rgba(15,23,42,0.08)] ring-1 ring-slate-200 dark:ring-slate-700 opacity-95 hover:opacity-100 hover:ring-[#A78BFA] cursor-pointer'
                        } ${isActive && (spacePressed || drawingTool === 'pan') ? 'pointer-events-none' : ''}`}
                        style={{
                          width: pWidthPx,
                          height: pHeightPx,
                          background: buildPageBackgroundCss(p.backgroundFill),
                          cursor: isActive
                            ? getCanvasToolCursor(drawingTool, {
                                spacePressed,
                                isPanning,
                                altPressed,
                                eraserSizeMm,
                                zoom,
                                hasPendingShape: Boolean(pendingShapeToDraw),
                              })
                            : undefined,
                        }}
                      >
                        {isActive ? (
                          <>
                            {/* Live Header & Footer Preview / Right-click layer */}
                            {(() => {
                              const resolvedHf = resolvePageHeaderFooter(
                                project,
                                page,
                                pageNumber - 1,
                                allPages
                              );
                              const renderBand = (
                                bandKey: 'header' | 'footer',
                                bandState: typeof resolvedHf.header
                              ) => {
                                if (!bandState.visible) return null;
                                const rect = getHeaderFooterBandRectMm(page, bandKey);
                                const { style } = bandState;
                                const hasFill = Boolean(
                                  style.fillColor && style.fillColor !== 'transparent'
                                );
                                return (
                                  <div
                                    key={bandKey}
                                    onContextMenu={(ev) => {
                                      ev.preventDefault();
                                      ev.stopPropagation();
                                      onOpenContextMenu(ev.clientX, ev.clientY, 'page', null);
                                    }}
                                      className="absolute z-[16] flex items-center justify-between gap-2 select-none px-1.5 cursor-context-menu"
                                      style={{
                                        left: `${(rect.xMm / page.widthMm) * 100}%`,
                                        top: `${(rect.yMm / page.heightMm) * 100}%`,
                                        width: `${(rect.widthMm / page.widthMm) * 100}%`,
                                        height: `${(rect.heightMm / page.heightMm) * 100}%`,
                                        color: style.color || '#000000',
                                        fontFamily: style.fontFamily || 'Arial, Helvetica, sans-serif',
                                        fontWeight: style.bold ? 700 : 500,
                                        fontStyle: style.italic ? 'italic' : 'normal',
                                        fontSize: `${Math.max(4, (style.fontSizePt ?? 9) * ((SCENE_PX_PER_MM * 25.4 * zoom) / 72))}px`,
                                        backgroundColor: hasFill ? style.fillColor : 'transparent',
                                        border:
                                          style.borderEnabled && !style.bottomBorderOnly
                                            ? `${Math.max(1, 0.35 * SCENE_PX_PER_MM * zoom)}px solid ${style.borderColor || '#000000'}`
                                            : undefined,
                                        borderBottom:
                                          style.borderEnabled && style.bottomBorderOnly && bandKey === 'header'
                                            ? `${Math.max(1, 0.35 * SCENE_PX_PER_MM * zoom)}px solid ${style.borderColor || '#000000'}`
                                            : undefined,
                                        borderTop:
                                          style.borderEnabled && style.bottomBorderOnly && bandKey === 'footer'
                                            ? `${Math.max(1, 0.35 * SCENE_PX_PER_MM * zoom)}px solid ${style.borderColor || '#000000'}`
                                            : undefined,
                                        borderRadius: style.cornerRadiusMm
                                          ? `${style.cornerRadiusMm * SCENE_PX_PER_MM * zoom}px`
                                          : undefined,
                                        boxShadow: style.shadowEnabled
                                          ? `0 ${0.7 * SCENE_PX_PER_MM * zoom}px ${1.8 * SCENE_PX_PER_MM * zoom}px rgba(15,23,42,0.16)`
                                          : undefined,
                                      }}
                                    title="Clic derecho para opciones de encabezado y pie"
                                  >
                                    <span className="truncate flex-1 text-left">{bandState.leftText}</span>
                                    {bandState.centerText && (
                                      <span className="truncate flex-1 text-center">{bandState.centerText}</span>
                                    )}
                                    <span className="truncate flex-1 text-right">{bandState.rightText}</span>
                                  </div>
                                );
                              };
                              return (
                                <>
                                  {renderBand('header', resolvedHf.header)}
                                  {renderBand('footer', resolvedHf.footer)}
                                </>
                              );
                            })()}

                            {/* Document Body Layer */}
                            {(page.documentContent?.enabled ?? true) && (
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  zIndex: textEditingTarget === 'document' ? 14 : 5,
                                  pointerEvents:
                                    textEditingTarget === 'document' ? 'auto' : 'none',
                                }}
                              >
                                <RichTextSurface
                                  ref={
                                    textEditingTarget === 'document' ? richTextApiRef : undefined
                                  }
                                  html={page.documentContent?.html ?? '<p><br></p>'}
                                  widthMm={Math.max(
                                    10,
                                    page.widthMm - page.marginsMm.left - page.marginsMm.right
                                  )}
                                  heightMm={Math.max(
                                    10,
                                    page.heightMm - page.marginsMm.top - page.marginsMm.bottom
                                  )}
                                  zoom={zoom}
                                  leftMm={page.marginsMm.left}
                                  topMm={page.marginsMm.top}
                                  defaultFontSizePt={11}
                                  spellCheck={spellCheckEnabled}
                                  interactive={textEditingTarget === 'document' && drawingTool === 'select'}
                                  wrapObstacles={extractWrapObstaclesForPage(page)}
                                  autoPaginateOverflow={true}
                                  formatPainterArmed={formatPainterArmed}
                                  onConsumeFormatPainter={onConsumeFormatPainter}
                                  onChangeHtml={onChangeDocumentHtml}
                                  onSelectionFormatChange={onSelectionFormatChange}
                                  onOverflowContent={onDocumentOverflow}
                                  onRequestPageBreak={onDocumentPageBreak}
                                  onRequestMergePreviousPage={onDocumentMergePrevious}
                                  onPasteImageBlob={onPasteImageBlob}
                                  onContextMenuRequested={(ev, hasSel) => {
                                    if (hasSel) {
                                      onOpenContextMenu(
                                        ev.clientX,
                                        ev.clientY,
                                        'text-selection',
                                        null,
                                        page
                                      );
                                      return;
                                    }
                                    const hit = findHitElementAtPoint(ev.clientX, ev.clientY);
                                    if (hit) {
                                      onSetTextEditingTarget('none');
                                      let nextIds = selectedElementIds;
                                      if (!selectedElementIds.includes(hit.id)) {
                                        nextIds = hit.groupId
                                          ? page.elements
                                              .filter((x) => x.groupId === hit.groupId && x.visible !== false)
                                              .map((x) => x.id)
                                          : [hit.id];
                                        onSelectElements(nextIds);
                                      }
                                      const kind: ContextMenuKind =
                                        nextIds.length > 1
                                          ? 'multi'
                                          : hit.templateGroupId
                                            ? 'grid'
                                            : isImageElement(hit)
                                              ? 'image'
                                              : isTextElement(hit)
                                                ? 'text'
                                                : 'shape';
                                      onOpenContextMenu(ev.clientX, ev.clientY, kind, hit, page);
                                    } else {
                                      const ptMm = getSheetCoordsMm(ev.clientX, ev.clientY);
                                      const inBand =
                                        ptMm &&
                                        (ptMm.yMm <= Math.max(14, page.marginsMm.top) ||
                                          ptMm.yMm >=
                                            page.heightMm - Math.max(14, page.marginsMm.bottom));
                                      onOpenContextMenu(
                                        ev.clientX,
                                        ev.clientY,
                                        inBand ? 'page' : 'empty',
                                        null,
                                        page
                                      );
                                    }
                                  }}
                                  className={
                                    textEditingTarget === 'document' && showMarginGuides
                                      ? 'ring-1 ring-[var(--layco-accent,#6D28D9)]/35 bg-transparent'
                                      : 'bg-transparent'
                                  }
                                />
                              </div>
                            )}

                            {/* Fabric Interactive Objects Layer */}
                            <div
                              ref={canvasContainerRef}
                              className="relative z-10"
                              style={{
                                pointerEvents:
                                  textEditingTarget === 'document' && drawingTool === 'select'
                                    ? 'none'
                                    : 'auto',
                              }}
                            />

                            {/* Vector Pen Creation & Bézier Node Editing Overlay */}
                            <VectorPenOverlay
                              active={drawingTool === 'pen' || Boolean(editingVectorElement)}
                              mode={editingVectorElement ? 'edit' : 'create'}
                              pageWidthMm={page.widthMm}
                              pageHeightMm={page.heightMm}
                              zoom={zoom}
                              strokeColor={
                                activeFill.type === 'none'
                                  ? drawingColor
                                  : activeFill.color || drawingColor
                              }
                              strokeWidthMm={drawingWidthMm}
                              editingElement={editingVectorElement}
                              onCreateVectorPath={onCreateVectorPath}
                              onUpdateVectorElement={onUpdateVectorElement}
                              onConvertToShape={onConvertDrawingToShape}
                              onExit={onExitVectorEditing}
                            />

                            {/* Straight Connectors Tool Overlay (Selection / Fill / Empty) */}
                            {drawingTool === 'connector' && (
                              <div
                                style={{ position: 'absolute', inset: 0, zIndex: 29 }}
                                className="pointer-events-auto"
                              >
                                <div
                                  onPointerDown={(ev) => ev.stopPropagation()}
                                  className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-[#DDD6FE] dark:border-slate-700 shadow-lg text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap"
                                >
                                  <span className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                                    Conector ·{' '}
                                    {connectorMode === 'selection'
                                      ? 'Selección'
                                      : connectorMode === 'fill'
                                        ? 'Relleno'
                                        : 'Vacío'}
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    {connectorDraftPts.length === 0
                                      ? 'Clic para unir puntos rectos (Shift 45°)'
                                      : `${connectorDraftPts.length} puntos`}
                                  </span>
                                  {connectorDraftPts.length >= 3 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const pts = connectorDraftPts;
                                        setConnectorDraftPts([]);
                                        setConnectorCursorMm(null);
                                        setConnectorHoverStart(false);
                                        onCompleteConnector?.(pts, true, connectorMode);
                                      }}
                                      className="h-6 px-2 rounded-lg bg-[#6D28D9] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Cerrar</span>
                                    </button>
                                  )}
                                  {connectorDraftPts.length >= 2 && connectorMode !== 'selection' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const pts = connectorDraftPts;
                                        setConnectorDraftPts([]);
                                        setConnectorCursorMm(null);
                                        setConnectorHoverStart(false);
                                        onCompleteConnector?.(pts, false, connectorMode);
                                      }}
                                      className="h-6 px-2 rounded-lg bg-[#EDE9FE] text-[#6D28D9] text-[11px] font-medium cursor-pointer"
                                    >
                                      Finalizar
                                    </button>
                                  )}
                                  {connectorDraftPts.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => setConnectorDraftPts((prev) => prev.slice(0, -1))}
                                      className="h-6 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-50 cursor-pointer"
                                    >
                                      Deshacer
                                    </button>
                                  )}
                                </div>
                                <svg
                                  width={pWidthPx}
                                  height={pHeightPx}
                                  className="block w-full h-full"
                                  style={{ cursor: CURSOR_URI.crosshair }}
                                  onPointerDown={(ev) => {
                                    if (ev.button !== 0) return;
                                    ev.stopPropagation();
                                    const scale = SCENE_PX_PER_MM * zoom;
                                    const rect = ev.currentTarget.getBoundingClientRect();
                                    let xMm = Math.max(0, Math.min(page.widthMm, (ev.clientX - rect.left) / scale));
                                    let yMm = Math.max(0, Math.min(page.heightMm, (ev.clientY - rect.top) / scale));
                                    if (connectorDraftPts.length >= 3) {
                                      const f = connectorDraftPts[0];
                                      if (Math.hypot((xMm - f.xMm) * scale, (yMm - f.yMm) * scale) <= 12) {
                                        const pts = connectorDraftPts;
                                        setConnectorDraftPts([]);
                                        setConnectorCursorMm(null);
                                        setConnectorHoverStart(false);
                                        onCompleteConnector?.(pts, true, connectorMode);
                                        return;
                                      }
                                    }
                                    if (ev.shiftKey && connectorDraftPts.length > 0) {
                                      const last = connectorDraftPts[connectorDraftPts.length - 1];
                                      const dx = xMm - last.xMm;
                                      const dy = yMm - last.yMm;
                                      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
                                      const len = Math.hypot(dx, dy);
                                      xMm = last.xMm + Math.cos(angle) * len;
                                      yMm = last.yMm + Math.sin(angle) * len;
                                    }
                                    setConnectorDraftPts((prev) => [
                                      ...prev,
                                      { xMm: Number(xMm.toFixed(2)), yMm: Number(yMm.toFixed(2)) },
                                    ]);
                                  }}
                                  onPointerMove={(ev) => {
                                    const scale = SCENE_PX_PER_MM * zoom;
                                    const rect = ev.currentTarget.getBoundingClientRect();
                                    let xMm = Math.max(0, Math.min(page.widthMm, (ev.clientX - rect.left) / scale));
                                    let yMm = Math.max(0, Math.min(page.heightMm, (ev.clientY - rect.top) / scale));
                                    if (connectorDraftPts.length >= 3) {
                                      const f = connectorDraftPts[0];
                                      setConnectorHoverStart(
                                        Math.hypot((xMm - f.xMm) * scale, (yMm - f.yMm) * scale) <= 12
                                      );
                                    } else {
                                      setConnectorHoverStart(false);
                                    }
                                    if (ev.shiftKey && connectorDraftPts.length > 0) {
                                      const last = connectorDraftPts[connectorDraftPts.length - 1];
                                      const dx = xMm - last.xMm;
                                      const dy = yMm - last.yMm;
                                      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
                                      const len = Math.hypot(dx, dy);
                                      xMm = last.xMm + Math.cos(angle) * len;
                                      yMm = last.yMm + Math.sin(angle) * len;
                                    }
                                    setConnectorCursorMm({ xMm, yMm });
                                  }}
                                  onDoubleClick={(ev) => {
                                    ev.stopPropagation();
                                    if (connectorDraftPts.length >= 2) {
                                      const pts = connectorDraftPts;
                                      setConnectorDraftPts([]);
                                      setConnectorCursorMm(null);
                                      setConnectorHoverStart(false);
                                      onCompleteConnector?.(pts, connectorMode === 'selection', connectorMode);
                                    }
                                  }}
                                >
                                  {connectorDraftPts.length >= 1 && (() => {
                                    const scale = SCENE_PX_PER_MM * zoom;
                                    const previewPts = connectorCursorMm
                                      ? [...connectorDraftPts, connectorHoverStart ? connectorDraftPts[0] : connectorCursorMm]
                                      : connectorDraftPts;
                                    const ptsAttr = previewPts
                                      .map((pt) => `${(pt.xMm * scale).toFixed(1)},${(pt.yMm * scale).toFixed(1)}`)
                                      .join(' ');
                                    return (
                                      <>
                                        {connectorMode === 'fill' && connectorDraftPts.length >= 3 && (
                                          <polygon
                                            points={connectorDraftPts
                                              .map((pt) => `${(pt.xMm * scale).toFixed(1)},${(pt.yMm * scale).toFixed(1)}`)
                                              .join(' ')}
                                            fill={activeFill.type === 'none' ? 'rgba(109, 40, 217, 0.22)' : activeFill.color}
                                            fillOpacity={0.35}
                                          />
                                        )}
                                        <polyline
                                          points={ptsAttr}
                                          fill="none"
                                          stroke={connectorMode === 'selection' ? '#0F172A' : drawingColor}
                                          strokeWidth={connectorMode === 'selection' ? 2 : Math.max(1.5, drawingWidthMm * scale)}
                                          strokeDasharray={connectorMode === 'selection' ? '5 4' : undefined}
                                          strokeLinejoin="round"
                                        />
                                        {connectorDraftPts.map((pt, idx) => (
                                          <circle
                                            key={idx}
                                            cx={pt.xMm * scale}
                                            cy={pt.yMm * scale}
                                            r={idx === 0 && connectorHoverStart ? 6 : 4}
                                            fill={idx === 0 && connectorHoverStart ? '#6D28D9' : '#FFFFFF'}
                                            stroke="#6D28D9"
                                            strokeWidth={2}
                                          />
                                        ))}
                                      </>
                                    );
                                  })()}
                                </svg>
                              </div>
                            )}

                            {/* Freehand Selection Brush Overlay */}
                            {drawingTool === 'selection-brush' && (
                              <div
                                style={{ position: 'absolute', inset: 0, zIndex: 29 }}
                                className="pointer-events-auto"
                              >
                                <div
                                  data-no-context-menu="true"
                                  onPointerDown={(ev) => ev.stopPropagation()}
                                  className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-[#DDD6FE] dark:border-slate-700 shadow-lg text-[11px] text-slate-700 dark:text-slate-200 whitespace-nowrap"
                                >
                                  <span className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                                    Lazo
                                  </span>
                                  <span className="text-slate-400">
                                    Traza libremente alrededor de formas o imágenes
                                  </span>
                                </div>
                                <svg
                                  width={pWidthPx}
                                  height={pHeightPx}
                                  className="block w-full h-full"
                                  style={{ cursor: CURSOR_URI.lasso }}
                                  onPointerDown={(ev) => {
                                    if (ev.button !== 0) return;
                                    ev.stopPropagation();
                                    ev.currentTarget.setPointerCapture(ev.pointerId);
                                    const scale = SCENE_PX_PER_MM * zoom;
                                    const rect = ev.currentTarget.getBoundingClientRect();
                                    const xMm = Math.max(0, Math.min(page.widthMm, (ev.clientX - rect.left) / scale));
                                    const yMm = Math.max(0, Math.min(page.heightMm, (ev.clientY - rect.top) / scale));
                                    brushDraggingRef.current = true;
                                    setBrushDraftPts([{ xMm, yMm }]);
                                  }}
                                  onPointerMove={(ev) => {
                                    if (!brushDraggingRef.current) return;
                                    const scale = SCENE_PX_PER_MM * zoom;
                                    const rect = ev.currentTarget.getBoundingClientRect();
                                    const xMm = Math.max(0, Math.min(page.widthMm, (ev.clientX - rect.left) / scale));
                                    const yMm = Math.max(0, Math.min(page.heightMm, (ev.clientY - rect.top) / scale));
                                    setBrushDraftPts((prev) => {
                                      const last = prev[prev.length - 1];
                                      if (last && Math.hypot(xMm - last.xMm, yMm - last.yMm) < 1.4) {
                                        return prev;
                                      }
                                      return [...prev, { xMm, yMm }];
                                    });
                                  }}
                                  onPointerUp={() => {
                                    if (!brushDraggingRef.current) return;
                                    brushDraggingRef.current = false;
                                    const pts = brushDraftPts;
                                    setBrushDraftPts([]);
                                    if (pts.length >= 3) {
                                      onCompleteSelectionBrush?.(pts);
                                    }
                                  }}
                                >
                                  {brushDraftPts.length >= 2 && (
                                    <polygon
                                      points={brushDraftPts
                                        .map((pt) => {
                                          const s = SCENE_PX_PER_MM * zoom;
                                          return `${(pt.xMm * s).toFixed(1)},${(pt.yMm * s).toFixed(1)}`;
                                        })
                                        .join(' ')}
                                      fill="rgba(109, 40, 217, 0.14)"
                                      stroke="#6D28D9"
                                      strokeWidth={2}
                                      strokeDasharray="5 3"
                                      strokeLinejoin="round"
                                    />
                                  )}
                                </svg>
                              </div>
                            )}

                            {/* Active Selection Polygon Overlay & Quick Actions */}
                            {activeSelectionPolygonMm && activeSelectionPolygonMm.length >= 3 && (() => {
                              const scale = SCENE_PX_PER_MM * zoom;
                              let minX = Infinity;
                              let maxX = -Infinity;
                              let minY = Infinity;
                              let maxY = -Infinity;
                              for (const pt of activeSelectionPolygonMm) {
                                if (pt.xMm < minX) minX = pt.xMm;
                                if (pt.xMm > maxX) maxX = pt.xMm;
                                if (pt.yMm < minY) minY = pt.yMm;
                                if (pt.yMm > maxY) maxY = pt.yMm;
                              }
                              const polyStr = activeSelectionPolygonMm
                                .map((pt) => `${(pt.xMm * scale).toFixed(1)},${(pt.yMm * scale).toFixed(1)}`)
                                .join(' ');
                              const barLeft = Math.max(8, Math.min(pWidthPx - 290, minX * scale));
                              const barTop = Math.min(
                                Math.max(8, pHeightPx - 42),
                                maxY * scale + 8
                              );

                              return (
                                <div className="pointer-events-none absolute inset-0 z-35">
                                  <svg width={pWidthPx} height={pHeightPx} className="block">
                                    <polygon
                                      points={polyStr}
                                      fill="rgba(109, 40, 217, 0.10)"
                                      stroke="#FFFFFF"
                                      strokeWidth={3}
                                    />
                                    <polygon
                                      points={polyStr}
                                      fill="none"
                                      stroke="#6D28D9"
                                      strokeWidth={1.8}
                                      strokeDasharray="6 4"
                                    />
                                  </svg>
                                  <div
                                    data-no-context-menu="true"
                                    onPointerDown={(ev) => ev.stopPropagation()}
                                    onClick={(ev) => ev.stopPropagation()}
                                    style={{ left: barLeft, top: barTop }}
                                    className="pointer-events-auto absolute flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-[#DDD6FE] dark:border-slate-700 shadow-xl text-[11px] whitespace-nowrap"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => onSelectionPolygonAction?.('move-select')}
                                      className="h-6 px-2 rounded-lg bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-200 font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#DDD6FE]"
                                      title="Seleccionar y mover los objetos dentro del trazo"
                                    >
                                      <Move className="w-3 h-3" />
                                      <span>Mover</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onSelectionPolygonAction?.('cut-image')}
                                      className="h-6 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium inline-flex items-center gap-1 cursor-pointer"
                                      title="Recortar la zona seleccionada de la imagen en PNG transparente"
                                    >
                                      <Scissors className="w-3 h-3" />
                                      <span>Cortar imagen</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onSelectionPolygonAction?.('fill')}
                                      className="h-6 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium inline-flex items-center gap-1 cursor-pointer"
                                      title="Rellenar esta selección poligonal con el color activo"
                                    >
                                      <PaintBucket className="w-3 h-3" />
                                      <span>Rellenar</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onClearSelectionPolygon?.()}
                                      className="h-6 w-6 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                                      title="Limpiar selección"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Helper AI Pulsing Accent Outline & Floating Action Controls */}
                            {helperPendingEdit &&
                              helperPendingEdit.pageId === p.id && (() => {
                                const b = helperPendingEdit.highlightBoundsMm;
                                const boxLeftPx = Math.max(2, mmToScenePx(b.leftMm) * zoom);
                                const boxTopPx = Math.max(2, mmToScenePx(b.topMm) * zoom);
                                const boxWidthPx = Math.max(
                                  48,
                                  Math.min(pWidthPx - boxLeftPx - 2, mmToScenePx(b.widthMm) * zoom)
                                );
                                const boxHeightPx = Math.max(
                                  28,
                                  Math.min(pHeightPx - boxTopPx - 2, mmToScenePx(b.heightMm) * zoom)
                                );
                                const controlsTopPx = Math.min(
                                  Math.max(8, pHeightPx - 44),
                                  boxTopPx + boxHeightPx + 8
                                );
                                const controlsLeftPx = Math.max(
                                  6,
                                  Math.min(pWidthPx - 360, boxLeftPx)
                                );

                                return (
                                  <div
                                    className="pointer-events-none absolute inset-0 z-40"
                                    style={
                                      {
                                        '--helper-accent': accentColor || '#6D28D9',
                                      } as React.CSSProperties
                                    }
                                  >
                                    {/* Refined Multi-Layer Animated Region Contour */}
                                    <div
                                      className="helper-accent-pulse absolute rounded-xl border-[1.5px]"
                                      style={{
                                        left: boxLeftPx,
                                        top: boxTopPx,
                                        width: boxWidthPx,
                                        height: boxHeightPx,
                                        borderColor: accentColor || '#6D28D9',
                                      }}
                                    >
                                      {/* Crisp corner reticle ticks */}
                                      <span
                                        className="absolute -top-0.5 -left-0.5 w-3 h-3 rounded-tl-xl border-t-2 border-l-2"
                                        style={{ borderColor: accentColor || '#6D28D9' }}
                                      />
                                      <span
                                        className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-tr-xl border-t-2 border-r-2"
                                        style={{ borderColor: accentColor || '#6D28D9' }}
                                      />
                                      <span
                                        className="absolute -bottom-0.5 -left-0.5 w-3 h-3 rounded-bl-xl border-b-2 border-l-2"
                                        style={{ borderColor: accentColor || '#6D28D9' }}
                                      />
                                      <span
                                        className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-br-xl border-b-2 border-r-2"
                                        style={{ borderColor: accentColor || '#6D28D9' }}
                                      />
                                      <span
                                        className="helper-accent-badge absolute -top-6 left-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold text-white shadow-md whitespace-nowrap"
                                      >
                                        <Sparkles className={`w-2.5 h-2.5 ${helperPendingEdit.isAnimating ? 'animate-spin' : ''}`} />
                                        <span>
                                          {helperPendingEdit.isAnimating
                                            ? 'Helper editando hoja...'
                                            : 'Helper · Revisar cambio'}
                                        </span>
                                      </span>
                                    </div>

                                    {/* Floating Controls Directly Below Modified Area */}
                                    <div
                                      data-no-context-menu="true"
                                      onMouseDown={(ev) => ev.stopPropagation()}
                                      onClick={(ev) => ev.stopPropagation()}
                                      style={{
                                        left: controlsLeftPx,
                                        top: controlsTopPx,
                                      }}
                                      className="pointer-events-auto absolute z-50 flex flex-col items-start gap-2"
                                    >
                                      <div className="flex flex-wrap items-center gap-1.5 px-2 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-xl backdrop-blur-xs">
                                        {helperPendingEdit.isAnimating && (
                                          <button
                                            type="button"
                                            disabled={helperBusy}
                                            onClick={() => onHelperAccelerate?.()}
                                            className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
                                          >
                                            <FastForward className="w-3 h-3" />
                                            <span>Acelerar</span>
                                          </button>
                                        )}

                                        <button
                                          type="button"
                                          disabled={helperBusy}
                                          onClick={() => onHelperFinalize?.()}
                                          className="h-7 px-2.5 rounded-lg text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-xs disabled:opacity-50"
                                          style={{ backgroundColor: accentColor || '#6D28D9' }}
                                        >
                                          <Check className="w-3 h-3" />
                                          <span>Aceptar</span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={helperBusy}
                                          onClick={() => setHelperBubbleOpen((prev) => !prev)}
                                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                                            helperBubbleOpen
                                              ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-violet-950/50 text-[#6D28D9] dark:text-violet-300'
                                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                                          }`}
                                        >
                                          <MessageSquarePlus className="w-3 h-3" />
                                          <span>Re-editar</span>
                                        </button>

                                        {onOpenReviewModal && (
                                          <button
                                            type="button"
                                            disabled={helperBusy}
                                            onClick={() => onOpenReviewModal()}
                                            className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
                                            title="Ver contexto y comparación completa"
                                          >
                                            <Eye className="w-3 h-3" />
                                            <span>Contexto</span>
                                          </button>
                                        )}

                                        <button
                                          type="button"
                                          disabled={helperBusy}
                                          onClick={() => onHelperDiscard?.()}
                                          title="Cancelar edición de Helper"
                                          className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
                                        >
                                          <X className="w-3 h-3" />
                                          <span>Cancelar</span>
                                        </button>
                                      </div>

                                      {helperBubbleOpen && (
                                        <form
                                          onSubmit={(ev) => {
                                            ev.preventDefault();
                                            const note = helperBubbleInput.trim();
                                            if (!note || helperBusy) return;
                                            setHelperBubbleOpen(false);
                                            setHelperBubbleInput('');
                                            void onHelperRequestChanges?.(note);
                                          }}
                                          className="w-72 sm:w-80 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#DDD6FE] dark:border-slate-700 shadow-2xl space-y-2"
                                        >
                                          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                            <span>Ajustar desde versión inicial y plan actual</span>
                                            <button
                                              type="button"
                                              onClick={() => setHelperBubbleOpen(false)}
                                              className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </div>
                                          <div className="flex items-end gap-1.5">
                                            <textarea
                                              rows={2}
                                              autoFocus
                                              value={helperBubbleInput}
                                              onChange={(ev) => setHelperBubbleInput(ev.target.value)}
                                              onKeyDown={(ev) => {
                                                if (ev.key === 'Enter' && !ev.shiftKey) {
                                                  ev.preventDefault();
                                                  const note = helperBubbleInput.trim();
                                                  if (!note || helperBusy) return;
                                                  setHelperBubbleOpen(false);
                                                  setHelperBubbleInput('');
                                                  void onHelperRequestChanges?.(note);
                                                }
                                              }}
                                              placeholder="Ej. Hazlo más breve y resalta los precios en azul..."
                                              className="flex-1 resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-white focus:outline-none focus:border-[#6D28D9]"
                                            />
                                            <button
                                              type="submit"
                                              disabled={helperBusy || !helperBubbleInput.trim()}
                                              className="h-8 w-8 rounded-lg text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
                                              style={{ backgroundColor: accentColor || '#6D28D9' }}
                                              title="Enviar ajuste"
                                            >
                                              <Send className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </form>
                                      )}
                                    </div>
                                  </div>
                                );
                              })()}

                            {/* RichTextSurface Overlay positioned directly relative to sheetWrapperRef */}
                            {(() => {
                              const editingBox =
                                textEditingTarget !== 'none' && textEditingTarget !== 'document'
                                  ? page.elements.find(
                                      (el) => el.id === textEditingTarget && isTextElement(el)
                                    )
                                  : undefined;
                              if (!editingBox || !isTextElement(editingBox)) return null;
                              return (
                                <div
                                  style={{
                                    position: 'absolute',
                                    inset: 0,
                                    zIndex: 35,
                                    pointerEvents: 'none',
                                  }}
                                >
                                  <RichTextSurface
                                    ref={richTextApiRef}
                                    html={editingBox.html}
                                    widthMm={editingBox.widthMm}
                                    heightMm={editingBox.heightMm}
                                    zoom={zoom}
                                    leftMm={editingBox.centerXMm - editingBox.widthMm / 2}
                                    topMm={editingBox.centerYMm - editingBox.heightMm / 2}
                                    angle={editingBox.angle}
                                    paddingMm={editingBox.paddingMm ?? 2}
                                    verticalAlign={editingBox.verticalAlign ?? 'top'}
                                    backgroundColor={editingBox.backgroundColor || 'transparent'}
                                    border={editingBox.border}
                                    cornerRadiusMm={editingBox.cornerRadiusMm ?? 0}
                                    cornerRadiiMm={editingBox.cornerRadiiMm}
                                    spellCheck={spellCheckEnabled}
                                    interactive={true}
                                    formatPainterArmed={formatPainterArmed}
                                    onConsumeFormatPainter={onConsumeFormatPainter}
                                    onChangeHtml={(nextHtml) =>
                                      onChangeTextBoxHtml(editingBox.id, nextHtml)
                                    }
                                    onSelectionFormatChange={onSelectionFormatChange}
                                    onContextMenuRequested={(ev, hasSel) => {
                                      onOpenContextMenu(
                                        ev.clientX,
                                        ev.clientY,
                                        hasSel ? 'text-selection' : 'text',
                                        editingBox,
                                        page
                                      );
                                    }}
                                    className="ring-2 ring-[var(--layco-accent,#6D28D9)] shadow-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => onSetTextEditingTarget('none')}
                                    style={{
                                      position: 'absolute',
                                      left:
                                        (editingBox.centerXMm - editingBox.widthMm / 2) *
                                        SCENE_PX_PER_MM *
                                        zoom,
                                      top: Math.max(
                                        4,
                                        (editingBox.centerYMm - editingBox.heightMm / 2) *
                                          SCENE_PX_PER_MM *
                                          zoom -
                                          26
                                      ),
                                      pointerEvents: 'auto',
                                      backgroundColor: accentColor || '#6D28D9',
                                    }}
                                    className="h-6 px-2.5 rounded-lg text-white text-[10px] font-medium shadow cursor-pointer transition hover:brightness-110"
                                  >
                                    Finalizar texto (Esc)
                                  </button>
                                </div>
                              );
                            })()}

                            {/* Direct On-Sheet Crop Overlay */}
                            {croppingElementId && (() => {
                              const cropEl = page.elements.find(
                                (el) => el.id === croppingElementId && isImageElement(el)
                              ) as PageImageElement | undefined;
                              if (!cropEl) return null;

                              const scale = SCENE_PX_PER_MM * zoom;
                              const boxWidthPx = cropEl.widthMm * scale;
                              const boxHeightPx = cropEl.heightMm * scale;
                              const boxLeftPx = (cropEl.centerXMm - cropEl.widthMm / 2) * scale;
                              const boxTopPx = (cropEl.centerYMm - cropEl.heightMm / 2) * scale;

                              const activeCrop: ImageCropRect = onSheetCropState || cropEl.crop || {
                                xPx: 0,
                                yPx: 0,
                                widthPx: cropEl.naturalWidthPx,
                                heightPx: cropEl.naturalHeightPx,
                              };

                              const natW = Math.max(1, cropEl.naturalWidthPx);
                              const natH = Math.max(1, cropEl.naturalHeightPx);

                              const rectLeftPx = (activeCrop.xPx / natW) * boxWidthPx;
                              const rectTopPx = (activeCrop.yPx / natH) * boxHeightPx;
                              const rectWidthPx = (activeCrop.widthPx / natW) * boxWidthPx;
                              const rectHeightPx = (activeCrop.heightPx / natH) * boxHeightPx;

                              const handleMouseDownMode = (mode: 'nw' | 'ne' | 'se' | 'sw' | 'n' | 's' | 'e' | 'w' | 'move') => (e: React.MouseEvent) => {
                                e.stopPropagation();
                                e.preventDefault();
                                cropDragRef.current = {
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  startRect: { ...activeCrop },
                                  mode,
                                };
                              };

                              return (
                                <div
                                  style={{
                                    position: 'absolute',
                                    left: boxLeftPx,
                                    top: boxTopPx,
                                    width: boxWidthPx,
                                    height: boxHeightPx,
                                    transform: `rotate(${cropEl.angle}deg)`,
                                    transformOrigin: 'center center',
                                    zIndex: 50,
                                  }}
                                  className="select-none"
                                >
                                  {/* Dimmed background of image outside crop rect */}
                                  <div className="absolute inset-0 bg-black/60 pointer-events-none" />

                                  {/* Clear highlighted crop rectangle with rule of thirds */}
                                  <div
                                    style={{
                                      position: 'absolute',
                                      left: rectLeftPx,
                                      top: rectTopPx,
                                      width: rectWidthPx,
                                      height: rectHeightPx,
                                    }}
                                    className="border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(0,0,0,0.8)] cursor-move"
                                    onMouseDown={handleMouseDownMode('move')}
                                  >
                                    {/* 3x3 Grid overlay */}
                                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30">
                                      <div className="border-r border-b border-white" />
                                      <div className="border-r border-b border-white" />
                                      <div className="border-b border-white" />
                                      <div className="border-r border-b border-white" />
                                      <div className="border-r border-b border-white" />
                                      <div className="border-b border-white" />
                                      <div className="border-r border-white" />
                                      <div className="border-r border-white" />
                                      <div />
                                    </div>

                                    {/* 8 Resizing handles */}
                                    <div
                                      onMouseDown={handleMouseDownMode('nw')}
                                      className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-nwse-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                    <div
                                      onMouseDown={handleMouseDownMode('n')}
                                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-ns-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                    <div
                                      onMouseDown={handleMouseDownMode('ne')}
                                      className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-nesw-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                    <div
                                      onMouseDown={handleMouseDownMode('e')}
                                      className="absolute top-1/2 -translate-y-1/2 -right-1.5 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-ew-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                    <div
                                      onMouseDown={handleMouseDownMode('se')}
                                      className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-nwse-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                    <div
                                      onMouseDown={handleMouseDownMode('s')}
                                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-ns-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                    <div
                                      onMouseDown={handleMouseDownMode('sw')}
                                      className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-nesw-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                    <div
                                      onMouseDown={handleMouseDownMode('w')}
                                      className="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3.5 h-3.5 bg-white border border-black/80 rounded-xs cursor-ew-resize shadow-sm hover:scale-125 transition-transform"
                                    />
                                  </div>

                                  {/* Floating action bar below crop target */}
                                  <div
                                    data-no-context-menu="true"
                                    style={{
                                      position: 'absolute',
                                      left: '50%',
                                      transform: 'translateX(-50%)',
                                      bottom: -46,
                                    }}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0B0B0F]/95 border border-[#252531] text-white shadow-2xl backdrop-blur-md pointer-events-auto z-50 text-xs whitespace-nowrap"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOnSheetCropState({
                                          xPx: 0,
                                          yPx: 0,
                                          widthPx: cropEl.naturalWidthPx,
                                          heightPx: cropEl.naturalHeightPx,
                                        });
                                      }}
                                      className="px-2 py-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer font-medium"
                                    >
                                      Restablecer
                                    </button>
                                    <span className="w-px h-3.5 bg-white/20" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOnSheetCropState(null);
                                        onCancelOnSheetCrop?.();
                                      }}
                                      className="px-2 py-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer font-medium"
                                    >
                                      Cancelar (Esc)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const finalCrop = onSheetCropState || cropEl.crop;
                                        const isFull =
                                          finalCrop &&
                                          finalCrop.xPx === 0 &&
                                          finalCrop.yPx === 0 &&
                                          finalCrop.widthPx === cropEl.naturalWidthPx &&
                                          finalCrop.heightPx === cropEl.naturalHeightPx;
                                        onFinishOnSheetCrop?.(cropEl.id, isFull ? undefined : finalCrop);
                                        setOnSheetCropState(null);
                                      }}
                                      style={{ backgroundColor: accentColor || '#6D28D9' }}
                                      className="px-3 py-1 rounded-md text-white font-semibold hover:brightness-110 transition cursor-pointer shadow-sm"
                                    >
                                      Aplicar recorte (Enter)
                                    </button>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Interactive Draw-to-Create Shape Preview on Active Sheet */}
                            {pendingShapeToDraw && shapeDraftBox && shapeDraftBox.active && (
                              <div className="pointer-events-none absolute inset-0 z-35">
                                {(() => {
                                  const x1 = Math.min(shapeDraftBox.startXMm, shapeDraftBox.endXMm);
                                  const y1 = Math.min(shapeDraftBox.startYMm, shapeDraftBox.endYMm);
                                  const wMm = Math.max(1, Math.abs(shapeDraftBox.endXMm - shapeDraftBox.startXMm));
                                  const hMm = Math.max(1, Math.abs(shapeDraftBox.endYMm - shapeDraftBox.startYMm));
                                  return (
                                    <div
                                      style={{
                                        left: mmToScenePx(x1) * zoom,
                                        top: mmToScenePx(y1) * zoom,
                                        width: mmToScenePx(wMm) * zoom,
                                        height: mmToScenePx(hMm) * zoom,
                                        borderColor: accentColor || '#6D28D9',
                                        backgroundColor: `${accentColor || '#6D28D9'}15`,
                                      }}
                                      className="absolute border-2 border-dashed rounded-xs"
                                    >
                                      <div className="absolute -top-6 left-0 px-1.5 py-0.5 rounded bg-[#0B0B0F] border border-[#252531] text-white text-[10px] font-mono tabular-nums whitespace-nowrap">
                                        {fromMm(wMm, unit)} × {fromMm(hMm, unit)} {unit}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            )}

                            {/* Measure Tool Line & HUD */}
                            {drawingTool === 'measure' && measureBox && (
                              <div className="pointer-events-none absolute inset-0 z-35">
                                <svg width={pWidthPx} height={pHeightPx} className="block">
                                  <line
                                    x1={mmToScenePx(measureBox.startXMm) * zoom}
                                    y1={mmToScenePx(measureBox.startYMm) * zoom}
                                    x2={mmToScenePx(measureBox.endXMm) * zoom}
                                    y2={mmToScenePx(measureBox.endYMm) * zoom}
                                    stroke={accentColor || '#6D28D9'}
                                    strokeWidth="2"
                                    strokeDasharray="5 3"
                                  />
                                  <circle
                                    cx={mmToScenePx(measureBox.startXMm) * zoom}
                                    cy={mmToScenePx(measureBox.startYMm) * zoom}
                                    r="4"
                                    fill={accentColor || '#6D28D9'}
                                    stroke="#FFFFFF"
                                    strokeWidth="1.5"
                                  />
                                  <circle
                                    cx={mmToScenePx(measureBox.endXMm) * zoom}
                                    cy={mmToScenePx(measureBox.endYMm) * zoom}
                                    r="4"
                                    fill="#EC4899"
                                    stroke="#FFFFFF"
                                    strokeWidth="1.5"
                                  />
                                </svg>
                                {(() => {
                                  const dx = Math.abs(measureBox.endXMm - measureBox.startXMm);
                                  const dy = Math.abs(measureBox.endYMm - measureBox.startYMm);
                                  const dist = Math.hypot(dx, dy);
                                  const angle =
                                    (Math.atan2(
                                      measureBox.endYMm - measureBox.startYMm,
                                      measureBox.endXMm - measureBox.startXMm
                                    ) *
                                      180) /
                                    Math.PI;
                                  return (
                                    <div
                                      style={{
                                        left: Math.max(
                                          8,
                                          Math.min(
                                            pWidthPx - 190,
                                            mmToScenePx((measureBox.startXMm + measureBox.endXMm) / 2) * zoom - 70
                                          )
                                        ),
                                        top: Math.max(
                                          8,
                                          mmToScenePx((measureBox.startYMm + measureBox.endYMm) / 2) * zoom - 30
                                        ),
                                      }}
                                      className="absolute px-2.5 py-1 rounded-md bg-[#0B0B0F]/95 border border-[#252531] text-white text-[10px] font-mono tabular-nums shadow-lg whitespace-nowrap"
                                    >
                                      D: {fromMm(dist, unit)} {unit} · ΔX: {fromMm(dx, unit)} · ΔY:{' '}
                                      {fromMm(dy, unit)} · {angle.toFixed(1)}°
                                    </div>
                                  );
                                })()}
                              </div>
                            )}

                            {/* Direct DOM Transform HUD to eliminate re-render jitter */}
                            <div
                              ref={transformHudRef}
                              style={{ display: 'none' }}
                              className="pointer-events-none absolute z-40 px-2 py-0.5 rounded bg-[#0B0B0F]/95 border border-[#252531] text-white text-[10px] font-mono tabular-nums shadow-md whitespace-nowrap"
                            />

                            {/* Cuadro Drop Target Ring (both OS drag & Studio pointer drag) */}
                            {(() => {
                              const activeDropCuadro =
                                activeStudioDrag?.sheetHit?.pageId === p.id &&
                                activeStudioDrag.sheetHit.matchedCuadro
                                  ? activeStudioDrag.sheetHit.matchedCuadro
                                  : hoveredDropCuadro?.pageId === p.id
                                    ? hoveredDropCuadro.element
                                    : null;
                              if (!activeDropCuadro) return null;
                              const scale = SCENE_PX_PER_MM * zoom;
                              return (
                                <div
                                  style={{
                                    left: (activeDropCuadro.centerXMm - activeDropCuadro.widthMm / 2) * scale,
                                    top: (activeDropCuadro.centerYMm - activeDropCuadro.heightMm / 2) * scale,
                                    width: activeDropCuadro.widthMm * scale,
                                    height: activeDropCuadro.heightMm * scale,
                                    transform: `rotate(${activeDropCuadro.angle || 0}deg)`,
                                    borderColor: accentColor || '#6D28D9',
                                    backgroundColor: `${accentColor || '#6D28D9'}1A`,
                                  }}
                                  className="pointer-events-none absolute z-40 border-2 border-dashed rounded-md flex items-center justify-center shadow-lg transition-all duration-150"
                                >
                                  <span
                                    style={{ backgroundColor: accentColor || '#6D28D9' }}
                                    className="px-2 py-0.5 rounded-full text-white text-[10px] font-semibold shadow-sm whitespace-nowrap"
                                  >
                                    Soltar imagen aquí
                                  </span>
                                </div>
                              );
                            })()}

                            {/* Drag & Drop OS File Indicator (non-blocking perimeter glow) */}
                            {isDragOver && (
                              <div
                                style={{ borderColor: accentColor || '#6D28D9' }}
                                className="pointer-events-none absolute inset-0 z-40 bg-[#6D28D9]/5 border-2 border-dashed flex items-start justify-center pt-3"
                              >
                                <div
                                  style={{ backgroundColor: accentColor || '#6D28D9' }}
                                  className="px-3.5 py-1.5 rounded-full shadow-lg text-white text-xs font-semibold"
                                >
                                  Suelta archivos en la hoja
                                </div>
                              </div>
                            )}

                            {/* Corner Rounding Dark Bar Handle for selected shapes */}
                            {selectedElementIds.length === 1 &&
                              drawingTool === 'select' &&
                              !croppingElementId &&
                              (() => {
                                const selEl = page.elements.find(
                                  (el) => el.id === selectedElementIds[0]
                                );
                                if (
                                  !selEl ||
                                  !isShapeElement(selEl) ||
                                  selEl.anchoring?.lockPosition ||
                                  selEl.anchoring?.lockSize
                                ) {
                                  return null;
                                }
                                const roundable = new Set<ShapeKind>([
                                  'rect',
                                  'rounded-rect',
                                  'square',
                                  'card-frame',
                                  'callout-pill',
                                  'marco-clasico',
                                  'marco-doble',
                                  'marco-punteado',
                                  'marco-moderno',
                                  'borde-esquinas-doble',
                                  'borde-editorial',
                                  'cuadro-rect',
                                  'cuadro-redondeado',
                                ]);
                                if (!roundable.has(selEl.shapeType)) return null;
                                const scale = SCENE_PX_PER_MM * zoom;
                                const leftPx = (selEl.centerXMm - selEl.widthMm / 2) * scale;
                                const topPx = (selEl.centerYMm - selEl.heightMm / 2) * scale;
                                const widthPx = selEl.widthMm * scale;
                                const maxRadiusMm = Math.max(
                                  1,
                                  Math.min(selEl.widthMm, selEl.heightMm) / 2
                                );
                                const currentRadius = selEl.cornerRadiusMm ?? 0;
                                const ratio = Math.max(0, Math.min(1, currentRadius / maxRadiusMm));
                                const trackW = Math.max(42, Math.min(widthPx - 20, 88));
                                const trackLeft = leftPx + Math.max(8, (widthPx - trackW) / 2);
                                const trackTop = Math.max(6, topPx - 22);
                                return (
                                  <div
                                    data-no-context-menu="true"
                                    style={{
                                      left: trackLeft,
                                      top: trackTop,
                                      width: trackW,
                                    }}
                                    title="Arrastra de lado a lado para redondear esquinas"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const startX = e.clientX;
                                      const startR = currentRadius;
                                      const onMove = (ev: MouseEvent) => {
                                        const dx = ev.clientX - startX;
                                        const nextR = Math.max(
                                          0,
                                          Math.min(
                                            maxRadiusMm,
                                            Number((startR + (dx / trackW) * maxRadiusMm).toFixed(1))
                                          )
                                        );
                                        setCornerDragInfo({ elementId: selEl.id, radiusMm: nextR });
                                        onUpdateElements(
                                          pageRef.current.elements.map((item) =>
                                            item.id === selEl.id && isShapeElement(item)
                                              ? {
                                                  ...item,
                                                  cornerRadiusMm: nextR,
                                                  cornerRadiiMm: undefined,
                                                }
                                              : item
                                          )
                                        );
                                      };
                                      const onUp = () => {
                                        setCornerDragInfo(null);
                                        window.removeEventListener('mousemove', onMove);
                                        window.removeEventListener('mouseup', onUp);
                                      };
                                      window.addEventListener('mousemove', onMove);
                                      window.addEventListener('mouseup', onUp);
                                    }}
                                    className="absolute z-40 h-4 flex items-center cursor-ew-resize group select-none"
                                  >
                                    <div className="w-full h-1.5 rounded-full bg-slate-900/25 dark:bg-white/25 relative border border-slate-900/30 shadow-xs">
                                      <div
                                        style={{ width: `${ratio * 100}%` }}
                                        className="h-full rounded-full bg-[#1E1B2E] dark:bg-slate-200"
                                      />
                                      <span
                                        style={{ left: `calc(${ratio * 100}% - 10px)` }}
                                        className="absolute top-1/2 -translate-y-1/2 w-5 h-2.5 rounded-full bg-[#1E1B2E] dark:bg-slate-100 border border-white dark:border-slate-900 shadow-md transition-transform group-hover:scale-110"
                                      />
                                    </div>
                                    {cornerDragInfo?.elementId === selEl.id && (
                                      <span className="absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0B0B0F] text-white text-[9.5px] font-mono tabular-nums whitespace-nowrap shadow">
                                        Radio: {cornerDragInfo.radiusMm.toFixed(1)} mm
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}

                            {/* Floating Document Comment Bubbles on Page Margin */}
                            {(page.comments?.length ?? 0) > 0 && (
                              <DocumentCommentsOverlay
                                comments={page.comments ?? []}
                                activeCommentId={activeCommentId ?? null}
                                accentColor={accentColor || '#6D28D9'}
                                onSelectComment={(id) => onSelectCommentId?.(id)}
                                onReplyComment={(cid, text) => onReplyComment?.(cid, text)}
                                onAskAiOpinion={(cid) => onAskAiCommentOpinion?.(cid)}
                                onToggleResolved={(cid) => onToggleCommentResolved?.(cid)}
                                onDeleteComment={(cid) => onDeleteComment?.(cid)}
                              />
                            )}
                          </>
                        ) : (
                          <PageSheetRenderer
                            page={p}
                            widthPx={pWidthPx}
                            heightPx={pHeightPx}
                            showMarginGuides={showMarginGuides}
                            className="absolute inset-0"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}

                {onAddPage && (
                  <div className="flex items-center justify-center pt-2 pb-12 w-full">
                    <button
                      type="button"
                      onClick={onAddPage}
                      className="h-9 px-4 rounded-xl border border-dashed border-[#A78BFA] bg-white/90 dark:bg-slate-900/90 hover:bg-[#F5F3FF] dark:hover:bg-violet-950/40 text-[#6D28D9] dark:text-violet-300 text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Añadir nueva página</span>
                    </button>
                  </div>
                )}
              </>
            );
          })()}
            {/* Eyedropper Floating Color Loupe with Rounded Swatch */}
            {drawingTool === 'eyedropper' && eyedropperSample && (
              <div
                style={{
                  position: 'fixed',
                  left: eyedropperSample.xPx + 18,
                  top: eyedropperSample.yPx - 44,
                }}
                className="pointer-events-none z-[130] flex items-center gap-2.5 p-2 pr-3 rounded-2xl bg-[#0B0B0F]/95 text-white shadow-2xl border border-[#252531] backdrop-blur-md"
              >
                <div
                  className="w-8 h-8 rounded-xl border-2 border-white shadow-inner shrink-0"
                  style={{ backgroundColor: eyedropperSample.hex }}
                />
                <div className="flex flex-col leading-tight">
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 font-sans">
                    Muestra
                  </span>
                  <span className="text-xs font-bold font-mono tabular-nums">
                    {eyedropperSample.hex}
                  </span>
                </div>
              </div>
            )}

            {pendingShapeToDraw && (
              <div
                data-no-context-menu="true"
                className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B0B0F]/95 border border-[#252531] text-white text-xs shadow-xl backdrop-blur-md"
              >
                <span>
                  Arrastra en la hoja para dibujar la forma (Shift = 1:1)
                </span>
                <button
                  type="button"
                  onClick={() => onCancelPendingShape?.()}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-slate-200 hover:text-white transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Workspace Zoom & Navigation Status Bar */}
      <div
        data-no-context-menu="true"
        className="h-8 bg-gradient-to-r from-white via-[#FAF8FF] to-white dark:from-[#0B0B0F] dark:via-[#0E0E14] dark:to-[#0B0B0F] border-t border-[#EDE9FE]/80 dark:border-[#252531] px-3 flex items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-300 shrink-0 select-none"
      >
        <div className="flex items-center gap-2.5 font-mono tabular-nums truncate">
          <span>
            Página {pageNumber} de {totalPages}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span>
            {page.paperPreset} ({fromMm(page.widthMm, unit)} ×{' '}
            {fromMm(page.heightMm, unit)} {unit})
          </span>
          {cursorMm && (
            <>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-slate-500 dark:text-slate-400">
                X: {fromMm(cursorMm.xMm, unit)} · Y: {fromMm(cursorMm.yMm, unit)} {unit}
              </span>
            </>
          )}
          {wordCountText && (
            <>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="font-sans text-slate-700 dark:text-slate-200">
                {wordCountText}
              </span>
            </>
          )}
          {page.documentContent?.enabled && (
            <>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <button
                type="button"
                onClick={() =>
                  onSetTextEditingTarget(
                    textEditingTarget === 'document' ? 'none' : 'document'
                  )
                }
                className={`font-sans h-5 px-2 rounded text-[10px] font-medium cursor-pointer ${
                  textEditingTarget === 'document'
                    ? 'layco-accent-btn'
                    : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {textEditingTarget === 'document'
                  ? 'Modo: Escribiendo documento (clic para Objetos)'
                  : 'Modo: Objetos (clic para Escribir)'}
              </button>
            </>
          )}
          {page.templateConfig && (
            <>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="font-sans text-[#1E40AF] dark:text-blue-400">
                {page.templateConfig.name}
                {page.templateConfig.groupSyncEnabled
                  ? ' (Edición grupal activa · Shift edita 1)'
                  : ''}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            title="Rueda del ratón: desplazamiento vertical · Ctrl+Rueda o pellizco en touchpad: zoom"
            className="hidden sm:inline-flex items-center h-6 px-2 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400"
          >
            Rueda: Vertical · Ctrl+Rueda / Touchpad: Zoom
          </span>

          <button
            type="button"
            onClick={() => zoomCommandRef?.current?.('full')}
            className="hidden md:inline-flex h-6 px-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800 items-center cursor-pointer"
          >
            Página completa
          </button>
          <button
            type="button"
            onClick={() => zoomCommandRef?.current?.('width')}
            className="hidden md:inline-flex h-6 px-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800 items-center cursor-pointer"
          >
            Ancho
          </button>
          <button
            type="button"
            onClick={() => zoomCommandRef?.current?.('center')}
            title="Centrar hoja"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              onZoomChange(Math.max(0.2, Number((zoom - 0.1).toFixed(2))))
            }
            title="Alejar"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min="20"
            max="300"
            step="5"
            value={Math.round(zoom * 100)}
            onChange={(e) => onZoomChange(Number(e.target.value) / 100)}
            className="w-24 accent-[#1E40AF] cursor-pointer"
          />
          <button
            type="button"
            onClick={() =>
              onZoomChange(Math.min(3.0, Number((zoom + 0.1).toFixed(2))))
            }
            title="Acercar"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span className="w-10 text-right font-mono tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};
