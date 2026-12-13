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
  Maximize2,
  Move,
  UploadCloud,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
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
  renderPageDocumentBodyToCanvas,
  renderRichHtmlToCanvas,
} from '../lib/richTextRenderer';
import {
  drawRoundedRectIndividual,
  drawShapePathOnCtx,
  drawVectorNodesPathOnCtx,
  normalizeCornerRadiiMm,
  resolveCanvasFill,
  VECTOR_ICONS,
} from '../lib/vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type DrawingTool,
  type FillStyle,
  type PageDocument,
  type PageDrawingElement,
  type PageElement,
  type PageIconElement,
  type PageImageElement,
  type PageShapeElement,
  type UnitType,
  type VectorPathNode,
} from '../types/print';
import type { ContextMenuKind } from './ContextMenu';
import {
  RichTextSurface,
  type ActiveTextFormatState,
  type CapturedInlineFormat,
  type RichTextCommandApi,
} from './RichTextSurface';
import { VectorPenOverlay } from './VectorPenOverlay';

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
  onDropFiles: (files: File[]) => void;
  onThumbnailGenerated: (pageId: string, dataUrl: string) => void;
  onOpenContextMenu: (
    clientX: number,
    clientY: number,
    kind: ContextMenuKind,
    element: PageElement | null
  ) => void;
  onSetTextEditingTarget: (target: 'none' | 'document' | string) => void;
  onChangeDocumentHtml: (html: string) => void;
  onChangeTextBoxHtml: (elementId: string, html: string) => void;
  onInsertTextBoxAt: (xMm: number, yMm: number) => void;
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
}

type TaggedFabricObject = FabricImage & {
  dataElementId?: string;
  dataLockAspectRatio?: boolean;
};

type TaggedGuideObject = FabricObject & {
  isPrintAppGuide?: boolean;
};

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

function renderShapeToCanvas(el: PageShapeElement): HTMLCanvasElement {
  const pxPerMm = Math.min(
    SCREEN_RENDER_PX_PER_MM,
    1200 / Math.max(1, el.widthMm, el.heightMm)
  );
  const wPx = Math.max(8, Math.round(el.widthMm * pxPerMm));
  const hPx = Math.max(8, Math.round(el.heightMm * pxPerMm));
  const strokePx = el.stroke.enabled ? el.stroke.widthMm * pxPerMm : 0;
  const pad = Math.ceil(strokePx / 2) + 2;

  const canvas = document.createElement('canvas');
  canvas.width = wPx + pad * 2;
  canvas.height = hPx + pad * 2;
  const ctx = canvas.getContext('2d')!;

  const cx = pad + wPx / 2;
  const cy = pad + hPx / 2;

  ctx.save();
  if (el.flipX || el.flipY) {
    ctx.translate(cx, cy);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.translate(-cx, -cy);
  }

  const fillVal = resolveCanvasFill(ctx, el.fill, pad, pad, wPx, hPx);
  ctx.strokeStyle = el.stroke.color;
  ctx.lineWidth = strokePx;
  ctx.lineCap = el.stroke.lineCap ?? 'round';
  ctx.lineJoin = 'round';
  if (el.stroke.style === 'dashed' || el.shapeType === 'dashed-line') {
    ctx.setLineDash([Math.max(4, strokePx * 3), Math.max(3, strokePx * 2)]);
  }

  drawShapePathOnCtx(ctx, el, cx, cy, wPx, hPx, pxPerMm);

  if (el.shapeType === 'line' || el.shapeType === 'dashed-line') {
    ctx.lineWidth = Math.max(2, strokePx || 1.2 * pxPerMm);
    ctx.strokeStyle = el.stroke.enabled ? el.stroke.color : el.fill.color;
    ctx.stroke();
    ctx.restore();
    return canvas;
  }

  if (fillVal) {
    ctx.fillStyle = fillVal;
    ctx.fill();
  }
  if (el.stroke.enabled && strokePx > 0) {
    ctx.stroke();
  }
  ctx.restore();

  return canvas;
}

async function renderIconToCanvas(el: PageIconElement): Promise<HTMLCanvasElement> {
  const pxPerMm = SCREEN_RENDER_PX_PER_MM;
  const wPx = Math.max(24, Math.round(el.widthMm * pxPerMm));
  const hPx = Math.max(24, Math.round(el.heightMm * pxPerMm));
  const canvas = document.createElement('canvas');
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  if (el.flipX || el.flipY) {
    ctx.translate(wPx / 2, hPx / 2);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.translate(-wPx / 2, -hPx / 2);
  }

  if (el.iconKind === 'svg') {
    const def = VECTOR_ICONS.find((i) => i.key === el.iconKey);
    const strokeHex = el.fill && el.fill.type === 'solid' ? el.fill.color : el.color;
    const paths = (def?.paths ?? [])
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${strokeHex}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`
      )
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def?.viewBox ?? '0 0 24 24'}" width="${wPx}" height="${hPx}">${paths}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, wPx, hPx);
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      img.src = url;
    });

    if (el.fill && (el.fill.type === 'linear' || el.fill.type === 'radial')) {
      const grad = resolveCanvasFill(ctx, el.fill, 0, 0, wPx, hPx);
      if (grad) {
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, wPx, hPx);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  } else {
    const fillVal = el.fill ? resolveCanvasFill(ctx, el.fill, 0, 0, wPx, hPx) : null;
    ctx.fillStyle = fillVal || el.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(Math.min(wPx, hPx) * 0.8)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.fillText(el.iconKey, wPx / 2, hPx / 2);
  }

  ctx.restore();
  return canvas;
}

function renderDrawingToCanvas(el: PageDrawingElement): HTMLCanvasElement {
  const pxPerMm = SCREEN_RENDER_PX_PER_MM;
  const wPx = Math.max(8, Math.round(el.widthMm * pxPerMm));
  const hPx = Math.max(8, Math.round(el.heightMm * pxPerMm));
  const pad = Math.ceil(el.strokeWidthMm * pxPerMm) + 2;

  const canvas = document.createElement('canvas');
  canvas.width = wPx + pad * 2;
  canvas.height = hPx + pad * 2;
  const ctx = canvas.getContext('2d')!;

  const cx = pad + wPx / 2;
  const cy = pad + hPx / 2;

  ctx.save();
  if (el.flipX || el.flipY) {
    ctx.translate(cx, cy);
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
    ctx.translate(-cx, -cy);
  }

  ctx.strokeStyle = el.strokeColor;
  ctx.lineWidth = Math.max(1, el.strokeWidthMm * pxPerMm);
  ctx.lineCap = el.lineCap ?? 'round';
  ctx.lineJoin = 'round';
  if (el.brushStyle === 'brush') ctx.globalAlpha = 0.85;

  if (el.vectorNodes && el.vectorNodes.length > 0) {
    drawVectorNodesPathOnCtx(
      ctx,
      el.vectorNodes,
      Boolean(el.closed),
      cx,
      cy,
      pxPerMm
    );
    const fillVal = el.fill ? resolveCanvasFill(ctx, el.fill, pad, pad, wPx, hPx) : null;
    if (fillVal) {
      ctx.fillStyle = fillVal;
      ctx.fill();
    }
    if (el.strokeWidthMm > 0) {
      ctx.stroke();
    }
  } else if (el.points.length > 0) {
    ctx.beginPath();
    el.points.forEach((pt, idx) => {
      const px = pad + (pt.xMm + el.widthMm / 2) * pxPerMm;
      const py = pad + (pt.yMm + el.heightMm / 2) * pxPerMm;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  ctx.restore();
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
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetWrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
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
    textEditingTarget,
    unit,
    zoom,
  });
  flagsRef.current = {
    snapToGuides,
    snapToGrid,
    gridSizeMm,
    drawingTool,
    textEditingTarget,
    unit,
    zoom,
  };

  const callbacksRef = useRef({
    onSelectElements,
    onUpdateElements,
    onDeleteElementById,
    onThumbnailGenerated,
    onSetTextEditingTarget,
    onInsertTextBoxAt,
    onZoomChange,
    onPickEyedropperColor,
    onBucketFillElement,
    onBucketFloodFillImage,
  });
  callbacksRef.current = {
    onSelectElements,
    onUpdateElements,
    onDeleteElementById,
    onThumbnailGenerated,
    onSetTextEditingTarget,
    onInsertTextBoxAt,
    onZoomChange,
    onPickEyedropperColor,
    onBucketFillElement,
    onBucketFloodFillImage,
  };

  const [isDragOver, setIsDragOver] = useState(false);
  const [wheelMode, setWheelMode] = useState<'zoom' | 'scroll'>('zoom');
  const [spacePressed, setSpacePressed] = useState(false);
  const [altPressed, setAltPressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [cursorMm, setCursorMm] = useState<{ xMm: number; yMm: number } | null>(null);
  const [transformHud, setTransformHud] = useState<{
    xPx: number;
    yPx: number;
    label: string;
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

  const generateThumbnail = (canvas: Canvas, pageId: string) => {
    const guides = canvas
      .getObjects()
      .filter((o) => (o as TaggedGuideObject).isPrintAppGuide);
    guides.forEach((g) => {
      g.visible = false;
    });
    const active = canvas.getActiveObject();
    if (active) canvas.discardActiveObject();
    canvas.renderAll();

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
      canvas.renderAll();
    }
  };

  // Initialize Fabric Canvas
  useEffect(() => {
    if (!canvasElRef.current) return;

    const sceneW = mmToScenePx(pageRef.current.widthMm);
    const sceneH = mmToScenePx(pageRef.current.heightMm);

    const canvas = new Canvas(canvasElRef.current, {
      width: sceneW * zoom,
      height: sceneH * zoom,
      backgroundColor: 'rgba(255,255,255,0)',
      preserveObjectStacking: true,
      selection: true,
      uniformScaling: true,
      snapAngle: 15,
      snapThreshold: 4,
    });

    canvas.setZoom(zoom);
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

        type SnapCandidate = { pos: number; color: string };
        const xTargets: SnapCandidate[] = [
          { pos: mmToScenePx(curPage.marginsMm.left), color: '#6D28D9' },
          { pos: pageWpx / 2, color: '#6D28D9' },
          { pos: mmToScenePx(curPage.widthMm - curPage.marginsMm.right), color: '#6D28D9' },
        ];
        const yTargets: SnapCandidate[] = [
          { pos: mmToScenePx(curPage.marginsMm.top), color: '#6D28D9' },
          { pos: pageHpx / 2, color: '#6D28D9' },
          { pos: mmToScenePx(curPage.heightMm - curPage.marginsMm.bottom), color: '#6D28D9' },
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
      setTransformHud({
        xPx: (finalBr.left + finalBr.width / 2) * z,
        yPx: Math.max(8, finalBr.top * z - 28),
        label: `X: ${xStr} · Y: ${yStr} ${curUnit}`,
      });
    };

    const handleScaling = (opt: { target?: FabricObject }) => {
      const target = opt.target;
      if (!target) return;
      const curUnit = flagsRef.current.unit;
      const z = flagsRef.current.zoom;
      const wMm = scenePxToMm(target.getScaledWidth());
      const hMm = scenePxToMm(target.getScaledHeight());
      const br = target.getBoundingRect();
      setTransformHud({
        xPx: (br.left + br.width / 2) * z,
        yPx: Math.max(8, br.top * z - 28),
        label: `${fromMm(wMm, curUnit)} × ${fromMm(hMm, curUnit)} ${curUnit}`,
      });
    };

    const handleRotating = (opt: { target?: FabricObject }) => {
      const target = opt.target;
      if (!target) return;
      const z = flagsRef.current.zoom;
      const br = target.getBoundingRect();
      const deg = ((((target.angle ?? 0) % 360) + 360) % 360).toFixed(1);
      setTransformHud({
        xPx: (br.left + br.width / 2) * z,
        yPx: Math.max(8, br.top * z - 28),
        label: `Rotación: ${deg}°`,
      });
    };

    const commitCanvasTransformsToState = (opt?: {
      target?: FabricObject;
      e?: MouseEvent | PointerEvent | TouchEvent;
    }) => {
      clearSnapLines();
      setTransformHud(null);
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

        updatedElements.push({
          ...prev,
          centerXMm: Number(scenePxToMm(decomposed.translateX).toFixed(2)),
          centerYMm: Number(scenePxToMm(decomposed.translateY).toFixed(2)),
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

      // Preserve any hidden elements (visible === false) that weren't rendered on canvas
      const hiddenElements = curPage.elements.filter((e) => e.visible === false);
      callbacksRef.current.onUpdateElements([
        ...finalElements,
        ...hiddenElements,
      ]);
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
          opacity: 1,
          visible: true,
          points: pts,
          strokeColor: (pathObj.stroke as string) || '#1E40AF',
          strokeWidthMm: Number(
            Math.max(0.3, scenePxToMm(pathObj.strokeWidth || 4)).toFixed(2)
          ),
          brushStyle:
            flagsRef.current.drawingTool === 'brush' ? 'brush' : 'pencil',
        };
        const curPage = pageRef.current;
        callbacksRef.current.onUpdateElements([...curPage.elements, newDrawing]);
      }
    };

    const handleMouseDown = (opt: {
      target?: FabricObject;
      e?: MouseEvent | PointerEvent | TouchEvent;
    }) => {
      const tool = flagsRef.current.drawingTool;

      if (tool === 'eyedropper' && opt.e) {
        const ev = opt.e as MouseEvent;
        const lowerEl = canvas.lowerCanvasEl;
        const rect = lowerEl.getBoundingClientRect();
        const dprX = lowerEl.width / Math.max(1, rect.width);
        const dprY = lowerEl.height / Math.max(1, rect.height);
        const px = Math.max(0, Math.min(lowerEl.width - 1, Math.round((ev.clientX - rect.left) * dprX)));
        const py = Math.max(0, Math.min(lowerEl.height - 1, Math.round((ev.clientY - rect.top) * dprY)));
        const ctx2d = lowerEl.getContext('2d');
        if (ctx2d) {
          const data = ctx2d.getImageData(px, py, 1, 1).data;
          if (data[3] > 20) {
            const hex = `#${[data[0], data[1], data[2]]
              .map((n) => n.toString(16).padStart(2, '0'))
              .join('')}`.toUpperCase();
            callbacksRef.current.onPickEyedropperColor(hex);
          } else {
            callbacksRef.current.onPickEyedropperColor('#FFFFFF');
          }
        }
        return;
      }

      if (tool === 'bucket' && opt.e) {
        const pt = canvas.getScenePoint(opt.e as MouseEvent);
        let tagged = opt.target as TaggedFabricObject | undefined;
        if (!tagged || !tagged.dataElementId) {
          const objs = (canvas.getObjects() as TaggedFabricObject[])
            .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide && o.dataElementId)
            .reverse();
          tagged = objs.find((o) => o.containsPoint(pt));
        }
        if (tagged?.dataElementId) {
          const found = pageRef.current.elements.find(
            (e) => e.id === tagged!.dataElementId
          );
          if (found) {
            if (isImageElement(found)) {
              const clickXMm = scenePxToMm(pt.x);
              const clickYMm = scenePxToMm(pt.y);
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
          }
        }
        return;
      }

      if (tool === 'eraser' && opt.target) {
        const tagged = opt.target as TaggedFabricObject;
        if (tagged.dataElementId) {
          callbacksRef.current.onDeleteElementById(tagged.dataElementId);
        }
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
      }
    };

    const handleDblClick = (opt: { target?: FabricObject }) => {
      if (flagsRef.current.drawingTool !== 'select') return;
      if (opt.target) {
        const tagged = opt.target as TaggedFabricObject;
        const found = pageRef.current.elements.find(
          (e) => e.id === tagged.dataElementId
        );
        if (found && isTextElement(found)) {
          callbacksRef.current.onSetTextEditingTarget(found.id);
        }
      } else if (pageRef.current.documentContent?.enabled) {
        callbacksRef.current.onSetTextEditingTarget('document');
      }
    };

    const handleMouseUp = () => {
      clearSnapLines();
      setTransformHud(null);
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
    canvas.on('mouse:up', handleMouseUp);
    canvas.on('mouse:dblclick', handleDblClick);

    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
  }, []);

  // Configure Drawing Mode, Eraser, Bucket, Eyedropper & Coherent Cursor System
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const toolCursor = getCanvasToolCursor(drawingTool, {
      spacePressed,
      isPanning,
      altPressed,
    });

    canvas.defaultCursor = toolCursor;
    canvas.freeDrawingCursor = toolCursor;

    if (drawingTool === 'pencil' || drawingTool === 'brush') {
      const brush = new PencilBrush(canvas);
      brush.color = drawingColor;
      brush.width = mmToScenePx(
        drawingTool === 'brush' ? drawingWidthMm * 2.2 : drawingWidthMm
      );
      canvas.freeDrawingBrush = brush;
      canvas.isDrawingMode = true;
      canvas.selection = false;
      canvas.skipTargetFind = false;
      canvas.hoverCursor = toolCursor;
    } else {
      canvas.isDrawingMode = false;
      canvas.selection = drawingTool === 'select' && !spacePressed;
      canvas.skipTargetFind =
        spacePressed ||
        drawingTool === 'pan' ||
        drawingTool === 'zoom' ||
        drawingTool === 'measure' ||
        drawingTool === 'text' ||
        drawingTool === 'pen';
      canvas.hoverCursor =
        drawingTool === 'select' && !spacePressed ? 'move' : toolCursor;
    }

    canvas.requestRenderAll();
  }, [
    drawingTool,
    drawingColor,
    drawingWidthMm,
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

  // Synchronize all elements into Fabric Canvas
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    let cancelled = false;
    isSyncingFromPropsRef.current = true;

    const syncObjects = async () => {
      try {
        const existingObjs = canvas
          .getObjects()
          .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide);
        if (existingObjs.length > 0) {
          canvas.remove(...existingObjs);
        }

        const loadedObjects: TaggedFabricObject[] = [];

        for (const el of page.elements) {
          if (el.visible === false) continue;

          const lockPos = Boolean(
            el.anchoring?.lockPosition || el.anchoring?.mode === 'page'
          );
          const lockSz = Boolean(
            el.anchoring?.lockSize || el.anchoring?.mode === 'page'
          );
          const lockRatio =
            'lockAspectRatio' in el ? Boolean(el.lockAspectRatio) : false;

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
              const origSize = fabObj.getOriginalSize();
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
          } else if (isShapeElement(el)) {
            if (editingVectorElementId === el.id) {
              continue;
            }
            const c = renderShapeToCanvas(el);
            fabObj = new FabricImage(c, {
              originX: 'center',
              originY: 'center',
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              angle: el.angle,
              opacity: el.opacity ?? 1,
              scaleX: (el.widthMm * SCENE_PX_PER_MM) / c.width,
              scaleY: (el.heightMm * SCENE_PX_PER_MM) / c.height,
            }) as TaggedFabricObject;
          } else if (isIconElement(el)) {
            const c = await renderIconToCanvas(el);
            if (cancelled) return;
            fabObj = new FabricImage(c, {
              originX: 'center',
              originY: 'center',
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              angle: el.angle,
              opacity: el.opacity ?? 1,
              scaleX: (el.widthMm * SCENE_PX_PER_MM) / c.width,
              scaleY: (el.heightMm * SCENE_PX_PER_MM) / c.height,
            }) as TaggedFabricObject;
          } else if (isDrawingElement(el)) {
            if (editingVectorElementId === el.id) {
              continue;
            }
            const c = renderDrawingToCanvas(el);
            fabObj = new FabricImage(c, {
              originX: 'center',
              originY: 'center',
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              angle: el.angle,
              opacity: el.opacity ?? 1,
              scaleX: (el.widthMm * SCENE_PX_PER_MM) / c.width,
              scaleY: (el.heightMm * SCENE_PX_PER_MM) / c.height,
            }) as TaggedFabricObject;
          } else if (isTextElement(el)) {
            if (textEditingTarget === el.id) {
              continue;
            }
            const c = renderRichHtmlToCanvas({
              html: el.html,
              widthMm: el.widthMm,
              heightMm: el.heightMm,
              pxPerMm: SCREEN_RENDER_PX_PER_MM,
              backgroundColor: el.backgroundColor,
              border: el.border,
              cornerRadiusMm: el.cornerRadiusMm ?? 0,
              cornerRadiiMm: el.cornerRadiiMm,
              paddingMm: el.paddingMm ?? 2,
              verticalAlign: el.verticalAlign ?? 'top',
            });
            fabObj = new FabricImage(c, {
              originX: 'center',
              originY: 'center',
              left: mmToScenePx(el.centerXMm),
              top: mmToScenePx(el.centerYMm),
              angle: el.angle,
              opacity: el.opacity ?? 1,
              scaleX: (el.widthMm * SCENE_PX_PER_MM) / c.width,
              scaleY: (el.heightMm * SCENE_PX_PER_MM) / c.height,
            }) as TaggedFabricObject;
          }

          if (!fabObj) continue;

          const fullyLocked = lockPos && lockSz;
          fabObj.set({
            cornerColor: fullyLocked ? '#F59E0B' : '#6D28D9',
            cornerStrokeColor: '#FFFFFF',
            cornerStyle: 'circle',
            cornerSize: 9,
            transparentCorners: false,
            borderColor: fullyLocked ? '#F59E0B' : '#6D28D9',
            borderDashArray: fullyLocked ? [5, 3] : undefined,
            borderScaleFactor: 1.5,
            padding: 0,
            hasControls: !fullyLocked,
            hoverCursor: fullyLocked ? 'not-allowed' : 'move',
            moveCursor: lockPos ? 'not-allowed' : 'move',
            lockUniScaling: lockRatio,
            lockMovementX: lockPos,
            lockMovementY: lockPos,
            lockScalingX: lockSz,
            lockScalingY: lockSz,
            lockRotation: fullyLocked,
          });

          // Apply angle-aware resize cursors & custom rotation cursor on controls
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
            mt: !lockRatio && !lockSz,
            mb: !lockRatio && !lockSz,
            ml: !lockRatio && !lockSz,
            mr: !lockRatio && !lockSz,
            tl: !lockSz,
            tr: !lockSz,
            bl: !lockSz,
            br: !lockSz,
            mtr: !fullyLocked,
          });

          fabObj.dataElementId = el.id;
          fabObj.dataLockAspectRatio = lockRatio;
          loadedObjects.push(fabObj);
        }

        if (cancelled) return;

        for (const obj of loadedObjects) {
          canvas.add(obj);
        }

        drawGuides(canvas, page, showMarginGuides, showGrid, gridSizeMm);

        const matchingObjs = loadedObjects.filter(
          (o) => o.dataElementId && selectedElementIds.includes(o.dataElementId)
        );
        if (matchingObjs.length === 1) {
          canvas.setActiveObject(matchingObjs[0]);
        } else if (matchingObjs.length > 1) {
          canvas.setActiveObject(new ActiveSelection(matchingObjs, { canvas }));
        } else {
          canvas.discardActiveObject();
        }

        canvas.requestRenderAll();
        generateThumbnail(canvas, page.id);
      } finally {
        if (!cancelled) {
          setTimeout(() => {
            isSyncingFromPropsRef.current = false;
          }, 0);
        }
      }
    };

    syncObjects();

    return () => {
      cancelled = true;
    };
  }, [
    page.id,
    page.elements,
    page.widthMm,
    page.heightMm,
    page.marginsMm,
    showMarginGuides,
    showGrid,
    gridSizeMm,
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

  // Wheel & Ctrl+Wheel Zoom
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || wheelMode === 'zoom') {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      const next = Math.max(0.2, Math.min(3.0, Number((zoom + delta).toFixed(2))));
      onZoomChange(next);
    }
  };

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
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent) => {
    const coords = getSheetCoordsMm(e.clientX, e.clientY);
    if (coords) setCursorMm(coords);

    if (panDragRef.current.active && viewportRef.current) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      viewportRef.current.scrollLeft = panDragRef.current.scrollLeft - dx;
      viewportRef.current.scrollTop = panDragRef.current.scrollTop - dy;
      updateRulerOffsets();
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
    panDragRef.current.active = false;
    setIsPanning(false);
    measureDragRef.current = false;
  };

  // Right-click Context Menu Handler (only inside canvas/sheet, never blocking normal UI inputs/text edit)
  const handleContextMenu = (e: React.MouseEvent) => {
    const targetDom = e.target as HTMLElement | null;
    if (
      targetDom &&
      (targetDom.tagName === 'INPUT' ||
        targetDom.tagName === 'TEXTAREA' ||
        targetDom.tagName === 'SELECT' ||
        targetDom.closest('[contenteditable="true"]'))
    ) {
      return;
    }

    e.preventDefault();
    const canvas = fabricRef.current;
    if (!canvas) {
      onOpenContextMenu(e.clientX, e.clientY, 'empty', null);
      return;
    }

    const pt = canvas.getScenePoint(e.nativeEvent);
    const objs = (canvas.getObjects() as TaggedFabricObject[])
      .filter((o) => !(o as TaggedGuideObject).isPrintAppGuide && o.dataElementId)
      .reverse();

    let hitEl: PageElement | null = null;
    for (const obj of objs) {
      if (obj.containsPoint(pt)) {
        const found = page.elements.find((el) => el.id === obj.dataElementId);
        if (found) {
          hitEl = found;
          break;
        }
      }
    }

    if (hitEl) {
      let effectiveSelectedIds = selectedElementIds;
      if (!selectedElementIds.includes(hitEl.id)) {
        if (hitEl.groupId) {
          effectiveSelectedIds = page.elements
            .filter((el) => el.groupId === hitEl!.groupId && el.visible !== false)
            .map((el) => el.id);
        } else {
          effectiveSelectedIds = [hitEl.id];
        }
        onSelectElements(effectiveSelectedIds);
      }

      if (effectiveSelectedIds.length > 1) {
        onOpenContextMenu(e.clientX, e.clientY, 'multi', hitEl);
        return;
      }

      const kind: ContextMenuKind = hitEl.templateGroupId
        ? 'grid'
        : isImageElement(hitEl)
          ? 'image'
          : isTextElement(hitEl)
            ? 'text'
            : 'shape';
      onOpenContextMenu(e.clientX, e.clientY, kind, hitEl);
      return;
    }

    if (selectedElementIds.length > 1) {
      const activeObj = canvas.getActiveObject();
      if (activeObj && activeObj.containsPoint(pt)) {
        onOpenContextMenu(e.clientX, e.clientY, 'multi', null);
        return;
      }
    }

    onOpenContextMenu(e.clientX, e.clientY, 'empty', null);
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
    <div className="flex-1 flex flex-col min-w-0 bg-[#F1EFF9] dark:bg-slate-950 relative overflow-hidden">
      {/* Top Horizontal Ruler */}
      {showRulers && (
        <div className="h-6 bg-[#F8F7FC] dark:bg-slate-900 border-b border-[#EDE9FE] dark:border-slate-800 flex shrink-0 select-none overflow-hidden">
          <div className="w-6 h-6 border-r border-[#EDE9FE] dark:border-slate-800 flex items-center justify-center text-[9px] font-mono text-slate-500 shrink-0">
            {unit}
          </div>
          <div className="relative flex-1 overflow-hidden">
            {xTicks.map((mm) => {
              const px = sheetOffset.left + mmToScenePx(mm) * zoom;
              return (
                <div
                  key={mm}
                  style={{ left: px }}
                  className="absolute top-0 bottom-0 border-l border-slate-300 dark:border-slate-700"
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
        {showRulers && (
          <div className="w-6 bg-slate-100 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 relative overflow-hidden shrink-0 select-none">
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
          onWheel={handleWheel}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handleViewportPointerMove}
          onPointerUp={handleViewportPointerUp}
          onPointerLeave={() => setCursorMm(null)}
          onContextMenu={handleContextMenu}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDragOver) setIsDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver(false);
            const files = Array.from(e.dataTransfer.files);
            if (files.length > 0) onDropFiles(files);
          }}
          style={{
            cursor: getCanvasToolCursor(drawingTool, {
              spacePressed,
              isPanning,
              altPressed,
            }),
          }}
          className="flex-1 overflow-auto flex items-start justify-center p-8 select-none"
        >
          <div
            ref={sheetWrapperRef}
            className={`relative bg-white my-auto transition-shadow duration-150 ${
              isDragOver
                ? 'ring-2 ring-[#2563EB] shadow-xl'
                : 'shadow-[0_6px_28px_rgba(15,23,42,0.14)] ring-1 ring-slate-300 dark:ring-slate-700'
            } ${spacePressed || drawingTool === 'pan' ? 'pointer-events-none' : ''}`}
            style={{
              width: sheetPxW,
              height: sheetPxH,
              cursor: getCanvasToolCursor(drawingTool, {
                spacePressed,
                isPanning,
                altPressed,
              }),
            }}
          >
            {/* Document Body Layer (behind Fabric when moving objects, above when writing) */}
            {page.documentContent?.enabled && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: textEditingTarget === 'document' ? 25 : 0,
                  pointerEvents:
                    textEditingTarget === 'document' ? 'auto' : 'none',
                }}
              >
                <RichTextSurface
                  ref={
                    textEditingTarget === 'document' ? richTextApiRef : undefined
                  }
                  html={page.documentContent.html}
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
                  spellCheck={spellCheckEnabled}
                  interactive={textEditingTarget === 'document'}
                  formatPainterArmed={formatPainterArmed}
                  onConsumeFormatPainter={onConsumeFormatPainter}
                  onChangeHtml={onChangeDocumentHtml}
                  onSelectionFormatChange={onSelectionFormatChange}
                  className={
                    textEditingTarget === 'document'
                      ? 'ring-1 ring-[#2563EB]/60 bg-white/10'
                      : ''
                  }
                />
              </div>
            )}

            {/* Fabric Interactive Objects Layer */}
            <div
              className="relative z-10"
              style={{
                pointerEvents:
                  textEditingTarget === 'document' ? 'none' : 'auto',
              }}
            >
              <canvas ref={canvasElRef} />
            </div>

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

            {/* Active Floating Text Box Inline Editor Overlay */}
            {(() => {
              const editingBox =
                textEditingTarget !== 'none' && textEditingTarget !== 'document'
                  ? page.elements.find(
                      (e) => e.id === textEditingTarget && isTextElement(e)
                    )
                  : undefined;
              if (!editingBox || !isTextElement(editingBox)) return null;
              return (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 30,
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
                    className="ring-2 ring-[#6D28D9] shadow-sm"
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
                    }}
                    className="h-6 px-2.5 rounded-lg bg-[#6D28D9] text-white text-[10px] font-medium shadow cursor-pointer"
                  >
                    Finalizar texto (Esc)
                  </button>
                </div>
              );
            })()}

            {page.elements.length === 0 &&
              !page.documentContent?.enabled &&
              drawingTool !== 'pen' &&
              !isDragOver && (
                <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center">
                  <div className="max-w-xs border border-dashed border-[#DDD6FE] rounded-2xl bg-[#FAF9FF]/90 px-6 py-7">
                    <UploadCloud className="w-8 h-8 text-[#7C3AED]/70 mx-auto mb-2.5" />
                    <p className="text-sm font-semibold text-slate-700">
                      Hoja lista para escribir, diseñar e imprimir
                    </p>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Arrastra imágenes, inserta un cuadro de texto o activa la escritura directa en hoja desde Inicio.
                    </p>
                  </div>
                </div>
              )}

            {transformHud && (
              <div
                style={{
                  left: Math.max(8, Math.min(sheetPxW - 140, transformHud.xPx - 56)),
                  top: transformHud.yPx,
                }}
                className="pointer-events-none absolute z-40 px-2 py-0.5 rounded bg-slate-900/90 text-white text-[10px] font-mono tabular-nums shadow-md whitespace-nowrap"
              >
                {transformHud.label}
              </div>
            )}

            {drawingTool === 'measure' && measureBox && (
              <div className="pointer-events-none absolute inset-0 z-35">
                <svg width={sheetPxW} height={sheetPxH} className="block">
                  <line
                    x1={mmToScenePx(measureBox.startXMm) * zoom}
                    y1={mmToScenePx(measureBox.startYMm) * zoom}
                    x2={mmToScenePx(measureBox.endXMm) * zoom}
                    y2={mmToScenePx(measureBox.endYMm) * zoom}
                    stroke="#1E40AF"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                  />
                  <circle
                    cx={mmToScenePx(measureBox.startXMm) * zoom}
                    cy={mmToScenePx(measureBox.startYMm) * zoom}
                    r="4"
                    fill="#1E40AF"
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
                            sheetPxW - 190,
                            mmToScenePx((measureBox.startXMm + measureBox.endXMm) / 2) * zoom - 70
                          )
                        ),
                        top: Math.max(
                          8,
                          mmToScenePx((measureBox.startYMm + measureBox.endYMm) / 2) * zoom - 30
                        ),
                      }}
                      className="absolute px-2.5 py-1 rounded-md bg-slate-900/95 text-white text-[10px] font-mono tabular-nums shadow-lg whitespace-nowrap"
                    >
                      D: {fromMm(dist, unit)} {unit} · ΔX: {fromMm(dx, unit)} · ΔY:{' '}
                      {fromMm(dy, unit)} · {angle.toFixed(1)}°
                    </div>
                  );
                })()}
              </div>
            )}

            {isDragOver && (
              <div className="pointer-events-none absolute inset-0 z-30 bg-[#2563EB]/10 border-2 border-dashed border-[#2563EB] flex items-center justify-center">
                <div className="bg-white border border-slate-200 px-4 py-2.5 rounded-lg shadow-sm">
                  <p className="text-sm font-medium text-[#1E40AF]">
                    Suelta las imágenes aquí
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Workspace Zoom & Navigation Status Bar */}
      <div className="h-8 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-300 shrink-0 select-none">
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
          <button
            type="button"
            onClick={() =>
              setWheelMode((m) => (m === 'zoom' ? 'scroll' : 'zoom'))
            }
            title="Alternar acción de la rueda del ratón (Ctrl+Rueda siempre hace zoom)"
            className="hidden sm:inline-flex items-center gap-1 h-6 px-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Move className="w-3 h-3" />
            <span>Rueda: {wheelMode === 'zoom' ? 'Zoom' : 'Desplazar'}</span>
          </button>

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
