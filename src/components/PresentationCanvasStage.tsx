import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Database,
  Ghost,
  Hand,
  Lasso,
  Lock,
  Maximize2,
  MousePointer2,
  PaintBucket,
  PenTool,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getImageAsset } from '../lib/db';
import {
  getPreviousSlideIds,
  resolveDataFlowForSlide,
} from '../lib/dataFlowEngine';
import {
  DEFAULT_GHOST_FRAME_CONFIG,
  evaluateDataMotion,
  evaluateGhostFrames,
} from '../lib/motionEcosystemEngine';
import {
  createAnimationFromPreset,
  evaluateElementAtTime,
} from '../lib/motionEngine';
import {
  extractTextStyle,
  replacePlainTextPreservingStyle,
} from '../lib/presentationTextHelpers';
import {
  isChartElement,
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type FocusPointItem,
  type GhostFrameConfig,
  type MotionPreset,
  type PageDocument,
  type PageDrawingElement,
  type PageElement,
  type PageImageElement,
  type PresentationEditorPrefs,
  type PrintProject,
  type VectorPathNode,
} from '../types/print';
import { SmartCalloutLayer } from './EcosystemRenderers';
import {
  buildPageBackgroundCss,
  CANONICAL_PT_TO_PX,
  CANONICAL_PX_PER_MM,
  SlideElementVisual,
} from './SlideElementVisual';
import {
  PresentationObjectInspector,
  type PreviewControllerState,
} from './PresentationObjectInspector';
import type { PresentationTool } from './PresentationRibbon';

interface PresentationCanvasStageProps {
  project: PrintProject;
  slide: PageDocument;
  prefs: PresentationEditorPrefs;
  selectedElementId: string | null;
  playbackTimeMs: number | null;
  activeTool: PresentationTool;
  bucketColor: string;
  previewPreset: MotionPreset | null;
  previewState: PreviewControllerState;
  onStartPreview: (scope: 'element' | 'slide', targetId?: string) => void;
  onTogglePausePreview: () => void;
  onStopPreview: () => void;
  onRestartPreview: () => void;
  onToggleLoopPreview: () => void;
  onChangePreviewSpeed: (speed: number) => void;
  onSeekPreview: (ms: number) => void;
  onChangeTool: (tool: PresentationTool) => void;
  onUpdatePrefs: (patch: Partial<PresentationEditorPrefs>) => void;
  onSelectElement: (id: string | null) => void;
  onUpdateSlide: (patch: Partial<PageDocument>) => void;
  onUpdateElement: (id: string, patch: Partial<PageElement>) => void;
  onUpdateElementsBatch?: (updates: Array<{ id: string; patch: Partial<PageElement> }>) => void;
  onDuplicateElements?: (ids: string[]) => void;
  onDeleteElements: (ids: string[]) => void;
  onInsertElementAt?: (el: PageElement) => void;
  onNavigateSlideDelta?: (delta: number) => void;
  onToggleGhostFrame: () => void;
  onOpenGhostFrameSettings: () => void;
  onOpenDataFlow: (tab?: 'variables' | 'tables' | 'lab') => void;
  onOpenWarpStudio: (img: PageImageElement) => void;
  onOpenLayerSync: () => void;
  onOpenSnapMotion: () => void;
  onOpenTransitionsGallery: () => void;
  onOpenAnimationsGallery: () => void;
  onOpenTimeline?: () => void;
  onToast?: (msg: string) => void;
}

interface SmartGuide {
  axis: 'x' | 'y';
  posMm: number;
}



function pointInPolygon(px: number, py: number, poly: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 0.0001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function elementIntersectsLasso(el: PageElement, polyMm: Array<{ x: number; y: number }>): boolean {
  if (polyMm.length < 3) return false;
  const cx = el.centerXMm;
  const cy = el.centerYMm;
  const hw = el.widthMm / 2;
  const hh = el.heightMm / 2;
  const samplePts = [
    [cx, cy],
    [cx - hw, cy - hh],
    [cx + hw, cy - hh],
    [cx - hw, cy + hh],
    [cx + hw, cy + hh],
  ];
  if (samplePts.some(([x, y]) => pointInPolygon(x, y, polyMm))) return true;
  return polyMm.some((p) => p.x >= cx - hw && p.x <= cx + hw && p.y >= cy - hh && p.y <= cy + hh);
}

export const PresentationCanvasStage: React.FC<PresentationCanvasStageProps> = ({
  project,
  slide,
  prefs,
  selectedElementId,
  playbackTimeMs,
  activeTool,
  bucketColor,
  previewPreset,
  previewState,
  onStartPreview,
  onTogglePausePreview,
  onStopPreview,
  onRestartPreview,
  onToggleLoopPreview,
  onChangePreviewSpeed,
  onSeekPreview,
  onChangeTool,
  onUpdatePrefs,
  onSelectElement,
  onUpdateSlide,
  onUpdateElement,
  onUpdateElementsBatch,
  onDuplicateElements,
  onDeleteElements,
  onInsertElementAt,
  onNavigateSlideDelta,
  onToggleGhostFrame,
  onOpenGhostFrameSettings,
  onOpenDataFlow,
  onOpenWarpStudio,
  onOpenLayerSync,
  onOpenSnapMotion,
  onOpenTransitionsGallery,
  onOpenAnimationsGallery,
  onOpenTimeline,
  onToast,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wheelAccumRef = useRef(0);

  const [notesOpen, setNotesOpen] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'props' | 'anim' | 'layers'>('props');
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [zoomInput, setZoomInput] = useState<string>('100');
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [guides, setGuides] = useState<SmartGuide[]>([]);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [lassoMode, setLassoMode] = useState<'replace' | 'add' | 'subtract'>('replace');
  const [lassoPts, setLassoPts] = useState<Array<{ x: number; y: number }> | null>(null);
  const [marqueeRect, setMarqueeRect] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [penDraft, setPenDraft] = useState<Array<{ xMm: number; yMm: number; inX?: number; inY?: number; outX?: number; outY?: number }>>([]);
  const [penDraggingIdx, setPenDraggingIdx] = useState<number | null>(null);
  const [panState, setPanState] = useState<{
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);

  const [chartCtxMenu, setChartCtxMenu] = useState<{
    x: number;
    y: number;
    chartId: string;
    categoryIndex: number;
    label: string;
  } | null>(null);

  const [drag, setDrag] = useState<{
    mode: 'move' | 'resize' | 'rotate';
    primaryId: string;
    corner?: 'nw' | 'ne' | 'sw' | 'se';
    startX: number;
    startY: number;
    origCenterX: number;
    origCenterY: number;
    origW: number;
    origH: number;
    origAngle: number;
    items: Array<{ id: string; x: number; y: number; w: number; h: number }>;
  } | null>(null);

  const BASE_W = Math.max(1, Math.round(slide.widthMm * CANONICAL_PX_PER_MM));
  const BASE_H = Math.max(1, Math.round(slide.heightMm * CANONICAL_PX_PER_MM));
  const pxPerMm = CANONICAL_PX_PER_MM;
  const effectiveZoom = zoomPct / 100;

  // Keep selectedElementId synced inside multiSelectedIds
  useEffect(() => {
    if (!selectedElementId) {
      setMultiSelectedIds([]);
    } else if (!multiSelectedIds.includes(selectedElementId)) {
      setMultiSelectedIds([selectedElementId]);
    }
  }, [selectedElementId]);

  // Load real IndexedDB image blobs so images & shape imageFills render identically to export
  useEffect(() => {
    let active = true;
    const urlsCreated: string[] = [];
    const loadAssets = async () => {
      const needed = new Set<string>();
      for (const el of slide.elements) {
        if (isImageElement(el) && el.assetId) needed.add(el.assetId);
        if (isShapeElement(el) && el.imageFill?.assetId) needed.add(el.imageFill.assetId);
      }
      if (needed.size === 0) {
        setAssetUrls({});
        return;
      }
      const next: Record<string, string> = {};
      for (const id of needed) {
        try {
          const asset = await getImageAsset(id);
          if (asset?.blob && active) {
            const url = URL.createObjectURL(asset.blob);
            urlsCreated.push(url);
            next[id] = url;
          }
        } catch {
          // ignore missing asset
        }
      }
      if (active) setAssetUrls(next);
    };
    void loadAssets();
    return () => {
      active = false;
      urlsCreated.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [slide.elements]);

  // Fit-to-viewport zoom calculation
  const fitZoom = useCallback((mode: 'fit' | 'width' | 'height' = 'fit') => {
    const vp = viewportRef.current;
    if (!vp) return;
    const availW = Math.max(200, vp.clientWidth - 64);
    const availH = Math.max(160, vp.clientHeight - 64);
    const rw = availW / BASE_W;
    const rh = availH / BASE_H;
    const next = mode === 'width' ? rw : mode === 'height' ? rh : Math.min(rw, rh);
    const pct = Math.max(25, Math.min(300, Math.round(next * 100)));
    setZoomPct(pct);
    setZoomInput(String(pct));
  }, [BASE_W, BASE_H]);

  useEffect(() => {
    setEditingTextId(null);
    const id = window.setTimeout(() => fitZoom('fit'), 40);
    return () => window.clearTimeout(id);
  }, [slide.id, prefs.showSlidePanel, prefs.showInspector, fitZoom]);

  // Spacebar temporary pan tool
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target as HTMLElement)?.isContentEditable)) {
        setSpaceHeld(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Resolve DataFlow + GhostFrame snapshots
  const prevSlideIds = useMemo(() => getPreviousSlideIds(project, slide.id), [project, slide.id]);
  const resolvedDataFlow = useMemo(
    () => resolveDataFlowForSlide(project.presentationSettings?.dataFlow, slide.id, prevSlideIds),
    [project.presentationSettings?.dataFlow, slide.id, prevSlideIds]
  );

  const ghostConfig: GhostFrameConfig = useMemo(
    () => ({ ...DEFAULT_GHOST_FRAME_CONFIG, ...(project.presentationSettings?.ghostFrame ?? {}) }),
    [project.presentationSettings?.ghostFrame]
  );

  const ghostSnapshots = useMemo(
    () => evaluateGhostFrames(slide, selectedElementId, playbackTimeMs, ghostConfig),
    [slide, selectedElementId, playbackTimeMs, ghostConfig]
  );

  const selectedEl = useMemo(
    () => slide.elements.find((e) => e.id === selectedElementId) ?? null,
    [slide.elements, selectedElementId]
  );

  const isPanningMode = activeTool === 'hand' || spaceHeld;

  const clientToSlideMm = useCallback(
    (clientX: number, clientY: number): { xMm: number; yMm: number } => {
      if (!stageRef.current) return { xMm: 0, yMm: 0 };
      const rect = stageRef.current.getBoundingClientRect();
      return {
        xMm: Math.max(0, Math.min(slide.widthMm, (clientX - rect.left) / (pxPerMm * effectiveZoom))),
        yMm: Math.max(0, Math.min(slide.heightMm, (clientY - rect.top) / (pxPerMm * effectiveZoom))),
      };
    },
    [slide.widthMm, slide.heightMm, pxPerMm, effectiveZoom]
  );

  const commitPenPath = useCallback(
    (closed = false) => {
      if (penDraft.length < 2) {
        setPenDraft([]);
        return;
      }
      const xs = penDraft.map((p) => p.xMm);
      const ys = penDraft.map((p) => p.yMm);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const widthMm = Math.max(6, maxX - minX);
      const heightMm = Math.max(6, maxY - minY);
      const cxMm = minX + widthMm / 2;
      const cyMm = minY + heightMm / 2;

      const vectorNodes: VectorPathNode[] = penDraft.map((p) => ({
        xMm: Number((p.xMm - cxMm).toFixed(2)),
        yMm: Number((p.yMm - cyMm).toFixed(2)),
        inXMm: p.inX !== undefined ? Number((p.inX - cxMm).toFixed(2)) : undefined,
        inYMm: p.inY !== undefined ? Number((p.inY - cyMm).toFixed(2)) : undefined,
        outXMm: p.outX !== undefined ? Number((p.outX - cxMm).toFixed(2)) : undefined,
        outYMm: p.outY !== undefined ? Number((p.outY - cyMm).toFixed(2)) : undefined,
      }));
      const newEl: PageDrawingElement = {
        id: crypto.randomUUID(),
        kind: 'drawing',
        name: closed ? 'Forma Bézier' : 'Trazado vectorial',
        centerXMm: cxMm,
        centerYMm: cyMm,
        widthMm,
        heightMm,
        angle: 0,
        opacity: 1,
        visible: true,
        points: penDraft.map((p) => ({ xMm: Number((p.xMm - cxMm).toFixed(2)), yMm: Number((p.yMm - cyMm).toFixed(2)) })),
        vectorNodes,
        closed,
        fill: closed ? { type: 'solid', color: bucketColor } : { type: 'none', color: 'transparent' },
        strokeColor: '#0F172A',
        strokeWidthMm: 0.9,
        brushStyle: 'pen',
      };
      onInsertElementAt?.(newEl);
      onSelectElement(newEl.id);
      setPenDraft([]);
      onToast?.(closed ? 'Trazado cerrado creado.' : 'Trazado vectorial creado.');
    },
    [penDraft, bucketColor, onInsertElementAt, onSelectElement, onToast]
  );

  // Commit / Cancel Pen with Enter / Escape
  useEffect(() => {
    if (activeTool !== 'pen' || penDraft.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitPenPath(false);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setPenDraft([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTool, penDraft.length, commitPenPath]);

  const applyBucketFillToElement = (el: PageElement) => {
    if (el.locked) {
      onToast?.('Este objeto está bloqueado.');
      return;
    }
    const targetIds = multiSelectedIds.includes(el.id) && multiSelectedIds.length > 1 ? multiSelectedIds : [el.id];
    const updates: Array<{ id: string; patch: Partial<PageElement> }> = [];
    let skipped = 0;
    for (const id of targetIds) {
      const target = slide.elements.find((x) => x.id === id);
      if (!target) continue;
      if (isShapeElement(target)) {
        updates.push({ id, patch: { fill: { ...target.fill, type: 'solid', color: bucketColor } } });
      } else if (isDrawingElement(target)) {
        if (target.closed) {
          updates.push({ id, patch: { fill: { type: 'solid', color: bucketColor } } });
        } else {
          updates.push({ id, patch: { strokeColor: bucketColor } });
        }
      } else if (isTextElement(target)) {
        updates.push({ id, patch: { backgroundColor: bucketColor } });
      } else if (isIconElement(target)) {
        updates.push({ id, patch: { color: bucketColor, fill: { type: 'solid', color: bucketColor } } });
      } else {
        skipped++;
      }
    }
    if (updates.length > 0) {
      if (onUpdateElementsBatch && updates.length > 1) onUpdateElementsBatch(updates);
      else updates.forEach((u) => onUpdateElement(u.id, u.patch));
      onToast?.(`Relleno aplicado a ${updates.length} objeto(s).`);
    } else if (skipped > 0) {
      onToast?.('Este tipo de objeto no admite relleno directo con la cubeta.');
    }
  };

  const snapMm = (val: number) => {
    if (!prefs.snapToGrid || prefs.gridSizeMm <= 0) return Math.round(val * 2) / 2;
    return Math.round(val / prefs.gridSizeMm) * prefs.gridSizeMm;
  };

  // Safe wheel handler (STRICTLY respects prefs.wheelSlideNavEnabled === false by default!)
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const wantsZoom = (prefs.ctrlWheelZoom && (e.ctrlKey || e.metaKey)) || prefs.plainWheelZoom;
    if (wantsZoom) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 8 : -8;
      const next = Math.max(25, Math.min(350, zoomPct + delta));
      setZoomPct(next);
      setZoomInput(String(next));
      return;
    }

    if (prefs.wheelSlideNavEnabled && onNavigateSlideDelta) {
      e.preventDefault();
      wheelAccumRef.current += e.deltaY * prefs.wheelSensitivity;
      if (Math.abs(wheelAccumRef.current) >= 90) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        onNavigateSlideDelta(prefs.wheelInvert ? -dir : dir);
        wheelAccumRef.current = 0;
      }
    }
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setChartCtxMenu(null);
    const middlePan = prefs.middleMousePan && e.button === 1;
    if ((isPanningMode && e.button === 0) || middlePan) {
      const vp = viewportRef.current;
      if (!vp) return;
      e.preventDefault();
      setPanState({
        startX: e.clientX,
        startY: e.clientY,
        scrollLeft: vp.scrollLeft,
        scrollTop: vp.scrollTop,
      });
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPanningMode || e.button !== 0) return;
    setChartCtxMenu(null);

    if (activeTool === 'zoom') {
      const delta = e.altKey ? -25 : 25;
      const next = Math.max(25, Math.min(350, zoomPct + delta));
      setZoomPct(next);
      setZoomInput(String(next));
      return;
    }

    const pt = clientToSlideMm(e.clientX, e.clientY);

    if (activeTool === 'text') {
      const palInk = project.presentationSettings?.palette?.ink || '#0F172A';
      const palBodyFont =
        project.presentationSettings?.palette?.bodyFont ||
        "'DM Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif";
      const newId = crypto.randomUUID();
      onInsertElementAt?.({
        id: newId,
        kind: 'text',
        name: 'Cuadro de texto',
        centerXMm: Math.min(slide.widthMm - 60, Math.max(60, pt.xMm)),
        centerYMm: Math.min(slide.heightMm - 15, Math.max(15, pt.yMm)),
        widthMm: 120,
        heightMm: 24,
        angle: 0,
        opacity: 1,
        visible: true,
        paddingMm: 1,
        html: `<p style="margin:0;font-family:${palBodyFont.replace(/"/g, "'")};font-size:15pt;color:${palInk};">Escribe tu texto aquí</p>`,
      });
      onSelectElement(newId);
      setEditingTextId(newId);
      onChangeTool('select');
      return;
    }

    if (activeTool === 'bucket' && e.target === e.currentTarget) {
      onUpdateSlide({ backgroundFill: { type: 'solid', color: bucketColor } });
      onToast?.('Fondo de diapositiva actualizado.');
      return;
    }

    if (activeTool === 'pen') {
      e.stopPropagation();
      // Close path if clicking near first node
      if (penDraft.length >= 3) {
        const first = penDraft[0];
        if (Math.hypot(pt.xMm - first.xMm, pt.yMm - first.yMm) < 5) {
          commitPenPath(true);
          return;
        }
      }
      const nextIdx = penDraft.length;
      setPenDraft((prev) => [...prev, { xMm: pt.xMm, yMm: pt.yMm }]);
      setPenDraggingIdx(nextIdx);
      return;
    }

    if (activeTool === 'lasso') {
      e.stopPropagation();
      setLassoPts([{ x: pt.xMm, y: pt.yMm }]);
      return;
    }

    if (activeTool === 'select' && e.target === e.currentTarget) {
      setEditingTextId(null);
      setMarqueeRect({ x1: pt.xMm, y1: pt.yMm, x2: pt.xMm, y2: pt.yMm });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (panState && viewportRef.current) {
      viewportRef.current.scrollLeft = panState.scrollLeft - (e.clientX - panState.startX);
      viewportRef.current.scrollTop = panState.scrollTop - (e.clientY - panState.startY);
      return;
    }
    if (lassoPts) {
      const pt = clientToSlideMm(e.clientX, e.clientY);
      setLassoPts((prev) => (prev ? [...prev, { x: pt.xMm, y: pt.yMm }] : null));
      return;
    }
    if (marqueeRect) {
      const pt = clientToSlideMm(e.clientX, e.clientY);
      setMarqueeRect((prev) => (prev ? { ...prev, x2: pt.xMm, y2: pt.yMm } : null));
      return;
    }
    if (penDraggingIdx !== null && activeTool === 'pen') {
      const pt = clientToSlideMm(e.clientX, e.clientY);
      setPenDraft((prev) =>
        prev.map((node, i) => {
          if (i !== penDraggingIdx) return node;
          const dx = pt.xMm - node.xMm;
          const dy = pt.yMm - node.yMm;
          return { ...node, outX: node.xMm + dx, outY: node.yMm + dy, inX: node.xMm - dx, inY: node.yMm - dy };
        })
      );
      return;
    }
    if (!drag || !stageRef.current) return;
    const dxMm = (e.clientX - drag.startX) / (pxPerMm * effectiveZoom);
    const dyMm = (e.clientY - drag.startY) / (pxPerMm * effectiveZoom);

    if (drag.mode === 'move') {
      let adjDx = dxMm;
      let adjDy = dyMm;
      const nextGuides: SmartGuide[] = [];

      if (prefs.smartGuides) {
        const candX = drag.origCenterX + dxMm;
        const candY = drag.origCenterY + dyMm;
        const slideCx = slide.widthMm / 2;
        const slideCy = slide.heightMm / 2;
        const tol = 2.5;
        if (Math.abs(candX - slideCx) < tol) {
          adjDx = slideCx - drag.origCenterX;
          nextGuides.push({ axis: 'x', posMm: slideCx });
        }
        if (Math.abs(candY - slideCy) < tol) {
          adjDy = slideCy - drag.origCenterY;
          nextGuides.push({ axis: 'y', posMm: slideCy });
        }
        for (const other of slide.elements) {
          if (drag.items.some((it) => it.id === other.id) || other.visible === false) continue;
          if (Math.abs(candX - other.centerXMm) < tol) {
            adjDx = other.centerXMm - drag.origCenterX;
            nextGuides.push({ axis: 'x', posMm: other.centerXMm });
          }
          if (Math.abs(candY - other.centerYMm) < tol) {
            adjDy = other.centerYMm - drag.origCenterY;
            nextGuides.push({ axis: 'y', posMm: other.centerYMm });
          }
        }
      }
      setGuides(nextGuides);

      const updates = drag.items.map((it) => ({
        id: it.id,
        patch: {
          centerXMm: snapMm(it.x + adjDx),
          centerYMm: snapMm(it.y + adjDy),
        } as Partial<PageElement>,
      }));
      if (onUpdateElementsBatch && updates.length > 1) {
        onUpdateElementsBatch(updates);
      } else {
        updates.forEach((u) => onUpdateElement(u.id, u.patch));
      }
    } else if (drag.mode === 'resize') {
      const signX = drag.corner === 'nw' || drag.corner === 'sw' ? -1 : 1;
      const signY = drag.corner === 'nw' || drag.corner === 'ne' ? -1 : 1;
      let nextW = Math.max(10, snapMm(drag.origW + dxMm * signX));
      let nextH = Math.max(8, snapMm(drag.origH + dyMm * signY));
      if (e.shiftKey || prefs.keepAspectOnResize) {
        const ratio = drag.origW / Math.max(1, drag.origH);
        nextH = Math.max(8, Math.round((nextW / ratio) * 2) / 2);
      }
      const shiftCx = ((nextW - drag.origW) / 2) * signX;
      const shiftCy = ((nextH - drag.origH) / 2) * signY;
      onUpdateElement(drag.primaryId, {
        widthMm: nextW,
        heightMm: nextH,
        centerXMm: Math.round((drag.origCenterX + shiftCx) * 2) / 2,
        centerYMm: Math.round((drag.origCenterY + shiftCy) * 2) / 2,
      });
    } else if (drag.mode === 'rotate') {
      const rect = stageRef.current.getBoundingClientRect();
      const cx = rect.left + drag.origCenterX * pxPerMm * effectiveZoom;
      const cy = rect.top + drag.origCenterY * pxPerMm * effectiveZoom;
      const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
      let deg = Math.round((rad * 180) / Math.PI + 90);
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      onUpdateElement(drag.primaryId, { angle: deg });
    }
  };

  const handlePointerUp = () => {
    if (panState) setPanState(null);
    if (penDraggingIdx !== null) setPenDraggingIdx(null);
    if (lassoPts) {
      if (lassoPts.length >= 3) {
        const matched = new Set(
          slide.elements
            .filter((el) => el.visible !== false && elementIntersectsLasso(el, lassoPts))
            .map((el) => el.id)
        );
        // Include full groups if any member matches
        for (const el of slide.elements) {
          if (el.groupId && matched.has(el.id)) {
            slide.elements.filter((m) => m.groupId === el.groupId).forEach((m) => matched.add(m.id));
          }
        }
        let nextIds: string[];
        if (lassoMode === 'add') nextIds = Array.from(new Set([...multiSelectedIds, ...matched]));
        else if (lassoMode === 'subtract') nextIds = multiSelectedIds.filter((id) => !matched.has(id));
        else nextIds = Array.from(matched);
        setMultiSelectedIds(nextIds);
        onSelectElement(nextIds[0] ?? null);
        if (matched.size > 0) onToast?.(`Lazo: ${nextIds.length} objeto(s) seleccionado(s).`);
      }
      setLassoPts(null);
    }
    if (marqueeRect) {
      const minX = Math.min(marqueeRect.x1, marqueeRect.x2);
      const maxX = Math.max(marqueeRect.x1, marqueeRect.x2);
      const minY = Math.min(marqueeRect.y1, marqueeRect.y2);
      const maxY = Math.max(marqueeRect.y1, marqueeRect.y2);
      if (maxX - minX > 3 || maxY - minY > 3) {
        const hits = slide.elements
          .filter((el) => {
            if (el.visible === false) return false;
            const ex1 = el.centerXMm - el.widthMm / 2;
            const ex2 = el.centerXMm + el.widthMm / 2;
            const ey1 = el.centerYMm - el.heightMm / 2;
            const ey2 = el.centerYMm + el.heightMm / 2;
            return ex1 <= maxX && ex2 >= minX && ey1 <= maxY && ey2 >= minY;
          })
          .map((el) => el.id);
        setMultiSelectedIds(hits);
        onSelectElement(hits[0] ?? null);
      } else {
        setMultiSelectedIds([]);
        onSelectElement(null);
      }
      setMarqueeRect(null);
    }
    if (drag) {
      setDrag(null);
      setGuides([]);
    }
  };

  const alignSelected = (mode: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => {
    if (multiSelectedIds.length === 0) return;
    const targets = slide.elements.filter((e) => multiSelectedIds.includes(e.id));
    const updates = targets.map((el) => {
      const patch: Partial<PageElement> = {};
      if (mode === 'left') patch.centerXMm = el.widthMm / 2 + 12;
      if (mode === 'centerX') patch.centerXMm = slide.widthMm / 2;
      if (mode === 'right') patch.centerXMm = slide.widthMm - el.widthMm / 2 - 12;
      if (mode === 'top') patch.centerYMm = el.heightMm / 2 + 12;
      if (mode === 'centerY') patch.centerYMm = slide.heightMm / 2;
      if (mode === 'bottom') patch.centerYMm = slide.heightMm - el.heightMm / 2 - 12;
      return { id: el.id, patch };
    });
    if (onUpdateElementsBatch) onUpdateElementsBatch(updates);
    else updates.forEach((u) => onUpdateElement(u.id, u.patch));
  };

  const groupSelected = () => {
    if (multiSelectedIds.length < 2) return;
    const gid = `grp-${crypto.randomUUID().slice(0, 8)}`;
    const updates = multiSelectedIds.map((id) => ({ id, patch: { groupId: gid } }));
    if (onUpdateElementsBatch) onUpdateElementsBatch(updates);
    else updates.forEach((u) => onUpdateElement(u.id, u.patch));
    onToast?.(`Agrupados ${multiSelectedIds.length} objetos.`);
  };

  const ungroupSelected = () => {
    if (!selectedEl?.groupId) return;
    const members = slide.elements.filter((e) => e.groupId === selectedEl.groupId);
    const updates = members.map((m) => ({ id: m.id, patch: { groupId: undefined } }));
    if (onUpdateElementsBatch) onUpdateElementsBatch(updates);
    else updates.forEach((u) => onUpdateElement(u.id, u.patch));
    onToast?.('Elementos desagrupados.');
  };

  const toggleFocusPointCategory = (chartId: string, categoryIndex: number, label: string) => {
    const chart = slide.elements.find((e) => e.id === chartId);
    if (!chart || !isChartElement(chart)) return;
    const current: FocusPointItem[] = chart.focusPoint?.items ?? [];
    const exists = current.some((it) => it.categoryIndex === categoryIndex);
    let nextItems: FocusPointItem[];
    if (exists) {
      nextItems = current.filter((it) => it.categoryIndex !== categoryIndex);
    } else {
      if (current.length >= 3) {
        onToast?.('FocusPoint permite hasta 3 categorías simultáneas por gráfico.');
        return;
      }
      nextItems = [
        ...current,
        {
          categoryIndex,
          label,
          intensity: 1,
          separationPx: 14,
          scale: 1.07,
          glow: true,
          showPercent: true,
          revealOrder: current.length + 1,
        },
      ];
    }
    onUpdateElement(chartId, {
      focusPoint: {
        enabled: nextItems.length > 0,
        items: nextItems,
        restOpacity: chart.focusPoint?.restOpacity ?? 0.35,
        progressiveReveal: chart.focusPoint?.progressiveReveal ?? false,
        durationMs: chart.focusPoint?.durationMs ?? 420,
      },
    });
    setChartCtxMenu(null);
  };

  const gridBgStyle = prefs.showGrid
    ? {
        backgroundImage:
          'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
        backgroundSize: `${prefs.gridSizeMm * pxPerMm}px ${prefs.gridSizeMm * pxPerMm}px`,
      }
    : undefined;

  return (
    <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden relative">
      {/* Center Slide Viewer + Bottom Zoom/Pan Bar + Optional Notes */}
      <div
        className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-200/70 dark:bg-[#08080D]"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          ref={viewportRef}
          onWheel={handleWheel}
          onPointerDown={handleViewportPointerDown}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isPanningMode) {
              onSelectElement(null);
              setMultiSelectedIds([]);
              setEditingTextId(null);
              setChartCtxMenu(null);
            }
          }}
          className={`flex-1 overflow-auto relative flex ${isPanningMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
        >
          <div className="m-auto p-8 shrink-0">
            <div
              style={{
                width: Math.round(BASE_W * effectiveZoom),
                height: Math.round(BASE_H * effectiveZoom),
                position: 'relative',
              }}
            >
              <div
                ref={stageRef}
                className="relative text-slate-900 shadow-2xl border border-slate-300/80 dark:border-[#2B2A3C] overflow-hidden origin-top-left"
                onPointerDown={handleStagePointerDown}
                style={{
                  width: BASE_W,
                  height: BASE_H,
                  transform: `scale(${effectiveZoom})`,
                  background: buildPageBackgroundCss(slide.backgroundFill),
                  cursor:
                    isPanningMode
                      ? 'grab'
                      : activeTool === 'pen' || activeTool === 'lasso'
                        ? 'crosshair'
                        : activeTool === 'text'
                          ? 'text'
                          : activeTool === 'zoom'
                            ? 'zoom-in'
                            : activeTool === 'bucket'
                              ? 'cell'
                              : 'default',
                  ...gridBgStyle,
                }}
              >
                {/* GhostFrame (Onion Skin) Non-Selectable Silhouettes */}
                {ghostSnapshots.map((gs) => {
                  const gLeft = (gs.element.centerXMm - gs.element.widthMm / 2 + gs.txMm) * pxPerMm;
                  const gTop = (gs.element.centerYMm - gs.element.heightMm / 2 + gs.tyMm) * pxPerMm;
                  return (
                    <div
                      key={gs.id}
                      aria-hidden="true"
                      className="absolute pointer-events-none select-none rounded-md border-2 border-dashed"
                      style={{
                        left: gLeft,
                        top: gTop,
                        width: gs.element.widthMm * pxPerMm,
                        height: gs.element.heightMm * pxPerMm,
                        borderColor: gs.color,
                        backgroundColor: `${gs.color}22`,
                        opacity: gs.opacity,
                        transform: `rotate(${(gs.element.angle ?? 0) + gs.rotationDeg}deg) scale(${gs.scaleX}, ${gs.scaleY})`,
                        zIndex: 5,
                      }}
                    />
                  );
                })}

                {/* Smart Alignment Guides */}
                {guides.map((g, idx) =>
                  g.axis === 'x' ? (
                    <div
                      key={idx}
                      className="absolute top-0 bottom-0 w-[1px] bg-blue-500/85 pointer-events-none z-40"
                      style={{ left: g.posMm * pxPerMm }}
                    />
                  ) : (
                    <div
                      key={idx}
                      className="absolute left-0 right-0 h-[1px] bg-blue-500/85 pointer-events-none z-40"
                      style={{ top: g.posMm * pxPerMm }}
                    />
                  )
                )}

                {/* Unified Faithful Elements Rendering (Static by default in Edit mode!) */}
                {slide.elements.map((el) => {
                  if (el.visible === false) return null;

                  // Strict Edit vs Preview separation:
                  // - While editing text inline OR outside active preview/timeline scrub, keep element static & visible!
                  let effectiveTimeMs: number | null = null;
                  let evalEl = el;
                  if (editingTextId === el.id) {
                    effectiveTimeMs = null;
                  } else if (previewState.active) {
                    if (previewState.scope === 'slide') {
                      effectiveTimeMs = previewState.timeMs;
                    } else if (
                      (previewState.scope === 'element' || previewState.scope === 'preset') &&
                      el.id === previewState.targetElementId
                    ) {
                      effectiveTimeMs = previewState.timeMs;
                      if (previewState.scope === 'preset' && previewPreset) {
                        evalEl = {
                          ...el,
                          animations: [createAnimationFromPreset(previewPreset, 0)],
                        };
                      }
                    }
                  } else if (prefs.timelineVisible && playbackTimeMs != null) {
                    effectiveTimeMs = playbackTimeMs;
                  }

                  const anim = evaluateElementAtTime(evalEl, effectiveTimeMs);
                  const dm = evaluateDataMotion(el.dataMotion, resolvedDataFlow);
                  const isSelected = multiSelectedIds.includes(el.id) || el.id === selectedElementId;
                  const left = (el.centerXMm - el.widthMm / 2 + anim.txMm + dm.txMm) * pxPerMm;
                  const top = (el.centerYMm - el.heightMm / 2 + anim.tyMm + dm.tyMm) * pxPerMm;
                  const width = el.widthMm * pxPerMm;
                  const height = el.heightMm * pxPerMm;
                  const totalAngle = (el.angle ?? 0) + anim.rotationDeg + dm.rotationDeg;
                  const totalOpacity =
                    effectiveTimeMs != null
                      ? anim.opacity
                      : dm.opacity !== undefined
                        ? dm.opacity
                        : el.opacity ?? 1;

                  const totalBlur = anim.blurPx + (dm.blurPx ?? 0);
                  const extraFilter =
                    [
                      totalBlur > 0.1 ? `blur(${totalBlur.toFixed(1)}px)` : '',
                      el.visualEffects?.blurPx && el.visualEffects.blurPx > 0
                        ? `blur(${el.visualEffects.blurPx}px)`
                        : '',
                      anim.glowPx > 0.5 && el.visualEffects?.glowColor
                        ? `drop-shadow(0 0 ${anim.glowPx.toFixed(1)}px ${el.visualEffects.glowColor})`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ') || undefined;

                  return (
                    <div
                      key={el.id}
                      onPointerDown={(e) => {
                        if (isPanningMode || editingTextId === el.id || e.button === 1) return;
                        if (activeTool === 'text') {
                          if (isTextElement(el) && !el.locked) {
                            e.stopPropagation();
                            onSelectElement(el.id);
                            setMultiSelectedIds([el.id]);
                            setEditingTextId(el.id);
                            onChangeTool('select');
                          }
                          return;
                        }
                        if (
                          activeTool === 'lasso' ||
                          activeTool === 'pen' ||
                          activeTool === 'zoom'
                        ) {
                          return;
                        }
                        e.stopPropagation();
                        setChartCtxMenu(null);
                        if (activeTool === 'bucket') {
                          applyBucketFillToElement(el);
                          return;
                        }
                        let nextMulti = multiSelectedIds;
                        if (e.shiftKey || e.ctrlKey || e.metaKey) {
                          nextMulti = multiSelectedIds.includes(el.id)
                            ? multiSelectedIds.filter((id) => id !== el.id)
                            : [...multiSelectedIds, el.id];
                          setMultiSelectedIds(nextMulti);
                          onSelectElement(el.id);
                        } else if (el.groupId) {
                          nextMulti = slide.elements
                            .filter((cand) => cand.groupId === el.groupId)
                            .map((cand) => cand.id);
                          setMultiSelectedIds(nextMulti);
                          onSelectElement(el.id);
                        } else if (!multiSelectedIds.includes(el.id)) {
                          nextMulti = [el.id];
                          setMultiSelectedIds(nextMulti);
                          onSelectElement(el.id);
                        }
                        if (el.locked) return;
                        const movingIds = nextMulti.includes(el.id) ? nextMulti : [el.id];
                        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                        setDrag({
                          mode: 'move',
                          primaryId: el.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origCenterX: el.centerXMm,
                          origCenterY: el.centerYMm,
                          origW: el.widthMm,
                          origH: el.heightMm,
                          origAngle: el.angle ?? 0,
                          items: slide.elements
                            .filter((cand) => movingIds.includes(cand.id) && !cand.locked)
                            .map((cand) => ({
                              id: cand.id,
                              x: cand.centerXMm,
                              y: cand.centerYMm,
                              w: cand.widthMm,
                              h: cand.heightMm,
                            })),
                        });
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (isTextElement(el) && !el.locked) {
                          setEditingTextId(el.id);
                        } else if (isImageElement(el) && !el.locked) {
                          onOpenWarpStudio(el);
                        }
                      }}
                      className={`absolute select-none ${
                        isSelected
                          ? 'ring-2 ring-blue-500 ring-offset-0 z-20'
                          : 'hover:ring-1 hover:ring-blue-400/60'
                      }`}
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform: `rotate(${totalAngle}deg) scale(${anim.scaleX * dm.scale}, ${anim.scaleY * dm.scale})`,
                        opacity: totalOpacity,
                        clipPath: anim.clipPath,
                        filter: extraFilter,
                        mixBlendMode:
                          el.visualEffects?.blendMode && el.visualEffects.blendMode !== 'normal'
                            ? el.visualEffects.blendMode
                            : undefined,
                        cursor: isPanningMode
                          ? 'grab'
                          : editingTextId === el.id
                            ? 'text'
                            : el.locked
                              ? 'not-allowed'
                              : 'move',
                      }}
                    >
                      {isTextElement(el) && editingTextId === el.id ? (
                        (() => {
                          const textMeta = extractTextStyle(el.html);
                          const decorations = [
                            textMeta.underline ? 'underline' : '',
                            textMeta.strikethrough ? 'line-through' : '',
                          ]
                            .filter(Boolean)
                            .join(' ');
                          return (
                            <textarea
                              autoFocus
                              value={textMeta.plainText}
                              onBlur={() => setEditingTextId(null)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  e.stopPropagation();
                                  setEditingTextId(null);
                                }
                              }}
                              onChange={(e) => {
                                onUpdateElement(el.id, {
                                  html: replacePlainTextPreservingStyle(el.html, e.target.value),
                                });
                              }}
                              style={{
                                padding: `${(el.paddingMm ?? 2) * pxPerMm}px`,
                                fontFamily: textMeta.fontFamily,
                                fontSize: `${textMeta.fontSizePt * CANONICAL_PT_TO_PX}px`,
                                fontWeight: textMeta.fontWeight,
                                fontStyle: textMeta.italic ? 'italic' : 'normal',
                                textDecoration: decorations || undefined,
                                textAlign: textMeta.textAlign,
                                lineHeight: textMeta.lineHeight,
                                letterSpacing: textMeta.letterSpacingPx
                                  ? `${textMeta.letterSpacingPx}px`
                                  : undefined,
                                direction: textMeta.direction,
                                color: textMeta.color,
                                backgroundColor:
                                  el.backgroundColor && el.backgroundColor !== 'transparent'
                                    ? el.backgroundColor
                                    : 'transparent',
                              }}
                              className="w-full h-full border border-blue-500 rounded resize-none focus:outline-none"
                            />
                          );
                        })()
                      ) : (
                        <div className={`w-full h-full ${isChartElement(el) ? '' : 'pointer-events-none'}`}>
                          <SlideElementVisual
                            element={el}
                            project={project}
                            pageId={slide.id}
                            pxPerMm={pxPerMm}
                            ptToPx={CANONICAL_PT_TO_PX}
                            assetUrls={assetUrls}
                            resolvedDataFlow={resolvedDataFlow}
                            playbackTimeMs={effectiveTimeMs}
                            animProgress={anim.progress}
                            progressOverride={dm.progressOverride}
                            onChartSegmentContextMenu={
                              isChartElement(el)
                                ? (categoryIndex, label, e) => {
                                    setChartCtxMenu({
                                      x: e.clientX,
                                      y: e.clientY,
                                      chartId: el.id,
                                      categoryIndex,
                                      label,
                                    });
                                  }
                                : undefined
                            }
                          />
                        </div>
                      )}

                      {/* Lock indicator */}
                      {el.locked && isSelected && (
                        <span className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-sm">
                          <Lock className="w-3 h-3" strokeWidth={2} />
                        </span>
                      )}

                      {/* 4 Corner Resize Handles + Rotation Handle */}
                      {isSelected && el.id === selectedElementId && !el.locked && editingTextId !== el.id && (
                        <>
                          {/* Rotation handle */}
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                              setDrag({
                                mode: 'rotate',
                                primaryId: el.id,
                                startX: e.clientX,
                                startY: e.clientY,
                                origCenterX: el.centerXMm,
                                origCenterY: el.centerYMm,
                                origW: el.widthMm,
                                origH: el.heightMm,
                                origAngle: el.angle ?? 0,
                                items: [],
                              });
                            }}
                            title="Rotar objeto (Mantén Shift para pasos de 15°)"
                            className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border border-blue-600 shadow-sm flex items-center justify-center text-blue-600 cursor-grab active:cursor-grabbing"
                          >
                            <RotateCw className="w-2.5 h-2.5" strokeWidth={2} />
                          </div>
                          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-[1px] h-2.5 bg-blue-500 pointer-events-none" />

                          {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                            <div
                              key={corner}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                                setDrag({
                                  mode: 'resize',
                                  primaryId: el.id,
                                  corner,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origCenterX: el.centerXMm,
                                  origCenterY: el.centerYMm,
                                  origW: el.widthMm,
                                  origH: el.heightMm,
                                  origAngle: el.angle ?? 0,
                                  items: [],
                                });
                              }}
                              className={`absolute w-3 h-3 rounded-full bg-white border-2 border-blue-600 shadow-xs ${
                                corner === 'nw'
                                  ? '-left-1.5 -top-1.5 cursor-nwse-resize'
                                  : corner === 'ne'
                                    ? '-right-1.5 -top-1.5 cursor-nesw-resize'
                                    : corner === 'sw'
                                      ? '-left-1.5 -bottom-1.5 cursor-nesw-resize'
                                      : '-right-1.5 -bottom-1.5 cursor-nwse-resize'
                              }`}
                            />
                          ))}
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Dynamic SmartCallout Overlay */}
                <SmartCalloutLayer
                  slide={slide}
                  pxPerMm={pxPerMm}
                  resolvedDataFlow={resolvedDataFlow}
                />

                {/* Marquee Rectangular Selection Overlay */}
                {marqueeRect && (
                  <div
                    className="absolute pointer-events-none z-50 border border-blue-600 bg-blue-500/12"
                    style={{
                      left: Math.min(marqueeRect.x1, marqueeRect.x2) * pxPerMm,
                      top: Math.min(marqueeRect.y1, marqueeRect.y2) * pxPerMm,
                      width: Math.abs(marqueeRect.x2 - marqueeRect.x1) * pxPerMm,
                      height: Math.abs(marqueeRect.y2 - marqueeRect.y1) * pxPerMm,
                    }}
                  />
                )}

                {/* Freehand Lasso Selection Overlay */}
                {lassoPts && lassoPts.length > 1 && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none z-50">
                    <polygon
                      points={lassoPts.map((p) => `${p.x * pxPerMm},${p.y * pxPerMm}`).join(' ')}
                      fill="rgba(37, 99, 235, 0.12)"
                      stroke="#2563EB"
                      strokeWidth="1.75"
                      strokeDasharray="5 4"
                    />
                  </svg>
                )}

                {/* Vector Pen Draft Overlay */}
                {activeTool === 'pen' && penDraft.length > 0 && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none z-50">
                    <path
                      d={penDraft
                        .map((p, i) => {
                          const x = p.xMm * pxPerMm;
                          const y = p.yMm * pxPerMm;
                          if (i === 0) return `M ${x} ${y}`;
                          const prev = penDraft[i - 1];
                          const c1x = (prev.outX ?? prev.xMm) * pxPerMm;
                          const c1y = (prev.outY ?? prev.yMm) * pxPerMm;
                          const c2x = (p.inX ?? p.xMm) * pxPerMm;
                          const c2y = (p.inY ?? p.yMm) * pxPerMm;
                          return `C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x} ${y}`;
                        })
                        .join(' ')}
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="2"
                    />
                    {penDraft.map((p, i) => (
                      <g key={i}>
                        {p.inX !== undefined && (
                          <line x1={p.xMm * pxPerMm} y1={p.yMm * pxPerMm} x2={p.inX * pxPerMm} y2={(p.inY ?? p.yMm) * pxPerMm} stroke="#3B82F6" strokeWidth="1" />
                        )}
                        {p.outX !== undefined && (
                          <line x1={p.xMm * pxPerMm} y1={p.yMm * pxPerMm} x2={p.outX * pxPerMm} y2={(p.outY ?? p.yMm) * pxPerMm} stroke="#3B82F6" strokeWidth="1" />
                        )}
                        <circle
                          cx={p.xMm * pxPerMm}
                          cy={p.yMm * pxPerMm}
                          r={i === 0 ? 5 : 4}
                          fill={i === 0 ? '#2563EB' : '#FFFFFF'}
                          stroke="#2563EB"
                          strokeWidth="2"
                        />
                      </g>
                    ))}
                  </svg>
                )}
              </div>
            </div>
          </div>

          {/* Floating Contextual Mini-Bar for Lasso & Pen Tools */}
          {activeTool === 'lasso' && (
            <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-40 rounded-full bg-white dark:bg-[#141520] border border-slate-200 dark:border-[#2B2D40] shadow-lg px-2 py-1 flex items-center gap-1 text-[11px]">
              <Lasso className="w-3.5 h-3.5 text-blue-600 ml-1" strokeWidth={1.75} />
              {([
                ['replace', 'Reemplazar'],
                ['add', 'Añadir'],
                ['subtract', 'Restar'],
              ] as const).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLassoMode(m)}
                  className={`px-2 py-0.5 rounded-full font-medium cursor-pointer ${
                    lassoMode === m ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <button type="button" onClick={() => onChangeTool('select')} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer" title="Volver a Selección">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTool === 'pen' && (
            <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-40 rounded-full bg-white dark:bg-[#141520] border border-slate-200 dark:border-[#2B2D40] shadow-lg px-3 py-1 flex items-center gap-2 text-[11px]">
              <PenTool className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span className="text-slate-600 dark:text-zinc-300">
                {penDraft.length === 0 ? 'Clic para añadir nodos (arrastra para curvas Bézier)' : `${penDraft.length} nodo(s)`}
              </span>
              {penDraft.length >= 2 && (
                <>
                  <button type="button" onClick={() => commitPenPath(false)} className="px-2 py-0.5 rounded-full bg-blue-600 text-white font-semibold cursor-pointer inline-flex items-center gap-1">
                    <Check className="w-3 h-3" /> Terminar
                  </button>
                  {penDraft.length >= 3 && (
                    <button type="button" onClick={() => commitPenPath(true)} className="px-2 py-0.5 rounded-full border border-blue-500 text-blue-600 font-semibold cursor-pointer">
                      Cerrar forma
                    </button>
                  )}
                </>
              )}
              <button type="button" onClick={() => { setPenDraft([]); onChangeTool('select'); }} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTool === 'bucket' && (
            <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-40 rounded-full bg-white dark:bg-[#141520] border border-slate-200 dark:border-[#2B2D40] shadow-lg px-3 py-1 flex items-center gap-2 text-[11px]">
              <PaintBucket className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
              <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: bucketColor }} />
              <span className="text-slate-600 dark:text-zinc-300">Clic en forma, trazado, texto o fondo para rellenar</span>
              <button type="button" onClick={() => onChangeTool('select')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Clean Bottom Zoom, Pan & GhostFrame Status Bar */}
        <div className="h-8 px-3 border-t border-slate-200 dark:border-[#222130] bg-white dark:bg-[#0D0D14] flex items-center justify-between gap-2 text-[11px] shrink-0 select-none">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setNotesOpen((v) => !v)}
              className={`h-6 px-2 rounded inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-[#191A26] cursor-pointer ${
                notesOpen ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-slate-500 dark:text-zinc-400'
              }`}
            >
              <span>Notas</span>
              {notesOpen ? <ChevronDown className="w-3 h-3" strokeWidth={1.75} /> : <ChevronUp className="w-3 h-3" strokeWidth={1.75} />}
            </button>
            <span className="text-slate-300 dark:text-zinc-700">|</span>
            <button
              type="button"
              onClick={() => onChangeTool(activeTool === 'hand' ? 'select' : 'hand')}
              title="Alternar entre Selección y Mano"
              className={`h-6 px-2 rounded inline-flex items-center gap-1 cursor-pointer ${
                activeTool === 'hand'
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#191A26]'
              }`}
            >
              {activeTool === 'hand' ? <Hand className="w-3 h-3" strokeWidth={1.75} /> : <MousePointer2 className="w-3 h-3" strokeWidth={1.75} />}
              <span>{activeTool === 'hand' ? 'Mano' : activeTool === 'lasso' ? 'Lazo' : activeTool === 'pen' ? 'Pluma' : activeTool === 'bucket' ? 'Cubeta' : 'Selección'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleGhostFrame}
              onContextMenu={(e) => {
                e.preventDefault();
                onOpenGhostFrameSettings();
              }}
              title={`GhostFrame (${ghostConfig.shortcut}) · Clic derecho para ajustar`}
              className={`h-6 px-2 rounded inline-flex items-center gap-1 cursor-pointer ${
                ghostConfig.enabled
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-[#191A26]'
              }`}
            >
              <Ghost className="w-3 h-3" strokeWidth={1.75} />
              <span>GhostFrame</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fitZoom('width')}
              title="Ajustar ancho"
              className="hidden md:inline-flex h-6 px-1.5 items-center rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-[#191A26] cursor-pointer"
            >
              Ancho
            </button>
            <button
              type="button"
              onClick={() => fitZoom('fit')}
              title="Ajustar diapositiva al espacio disponible"
              className="h-6 px-1.5 inline-flex items-center gap-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-[#191A26] cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" strokeWidth={1.75} />
              <span className="hidden sm:inline">Ajustar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const n = Math.max(25, zoomPct - 15);
                setZoomPct(n);
                setZoomInput(String(n));
              }}
              title="Alejar zoom"
              className="w-6 h-6 rounded flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#191A26] cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
            <input
              type="text"
              value={zoomInput}
              onChange={(e) => setZoomInput(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={() => {
                const n = Math.max(25, Math.min(350, Number(zoomInput) || 100));
                setZoomPct(n);
                setZoomInput(String(n));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const n = Math.max(25, Math.min(350, Number(zoomInput) || 100));
                  setZoomPct(n);
                  setZoomInput(String(n));
                }
              }}
              aria-label="Porcentaje de zoom"
              className="w-11 h-5 text-center rounded border border-slate-200 dark:border-[#2C2E42] bg-slate-50 dark:bg-[#151621] font-mono tabular-nums text-[10.5px]"
            />
            <span className="text-slate-400 text-[10px]">%</span>
            <button
              type="button"
              onClick={() => {
                const n = Math.min(350, zoomPct + 15);
                setZoomPct(n);
                setZoomInput(String(n));
              }}
              title="Acercar zoom"
              className="w-6 h-6 rounded flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#191A26] cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoomPct(100);
                setZoomInput('100');
              }}
              className="h-6 px-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-[#191A26] font-mono text-[10px] cursor-pointer"
              title="Zoom 100%"
            >
              100%
            </button>
          </div>
        </div>

        {/* Collapsible Speaker Notes Drawer */}
        {notesOpen && (
          <div className="shrink-0 border-t border-slate-200 dark:border-[#222130] bg-white dark:bg-[#0D0D14] px-3 py-2">
            <textarea
              rows={2}
              value={slide.speakerNotes ?? ''}
              onChange={(e) => onUpdateSlide({ speakerNotes: e.target.value })}
              placeholder={`Notas del orador para «${slide.title}»...`}
              className="w-full text-xs bg-transparent text-slate-800 dark:text-zinc-200 focus:outline-none resize-none"
            />
          </div>
        )}
      </div>

      {/* Separated 3-Tab Contextual Inspector: Propiedades | Animación | Capas */}
      {prefs.showInspector && (
        <PresentationObjectInspector
          project={project}
          slide={slide}
          prefs={prefs}
          selectedEl={selectedEl}
          multiSelectedIds={multiSelectedIds}
          resolvedDataFlow={resolvedDataFlow}
          inspectorTab={inspectorTab}
          onChangeInspectorTab={setInspectorTab}
          previewState={previewState}
          onStartPreview={onStartPreview}
          onTogglePausePreview={onTogglePausePreview}
          onStopPreview={onStopPreview}
          onRestartPreview={onRestartPreview}
          onToggleLoopPreview={onToggleLoopPreview}
          onChangePreviewSpeed={onChangePreviewSpeed}
          onSeekPreview={onSeekPreview}
          onSelectElement={(id) => {
            onSelectElement(id);
            setMultiSelectedIds(id ? [id] : []);
          }}
          onUpdateSlide={onUpdateSlide}
          onUpdateElement={onUpdateElement}
          onUpdatePrefs={onUpdatePrefs}
          onDuplicateElements={onDuplicateElements}
          onDeleteElements={onDeleteElements}
          onAlignSelected={alignSelected}
          onGroupSelected={groupSelected}
          onUngroupSelected={ungroupSelected}
          onMoveLayer={(id, dir) => {
            const idx = slide.elements.findIndex((x) => x.id === id);
            if (idx < 0) return;
            const target = dir === 'up' ? idx + 1 : idx - 1;
            if (target < 0 || target >= slide.elements.length) return;
            const next = [...slide.elements];
            const [item] = next.splice(idx, 1);
            next.splice(target, 0, item);
            onUpdateSlide({ elements: next });
          }}
          onToggleFocusPointCategory={toggleFocusPointCategory}
          onOpenDataFlow={onOpenDataFlow}
          onOpenWarpStudio={onOpenWarpStudio}
          onOpenLayerSync={onOpenLayerSync}
          onOpenSnapMotion={onOpenSnapMotion}
          onOpenTransitionsGallery={onOpenTransitionsGallery}
          onOpenAnimationsGallery={onOpenAnimationsGallery}
          onOpenTimeline={onOpenTimeline}
          onCloseInspector={() => onUpdatePrefs({ showInspector: false })}
          onToast={onToast}
        />
      )}

      {/* Right-click FocusPoint Context Menu on Chart Segments */}
      {chartCtxMenu && (
        <div
          className="fixed z-[95] min-w-[210px] rounded-xl bg-white dark:bg-[#13141E] border border-slate-200 dark:border-[#2B2D40] shadow-2xl p-1 text-xs"
          style={{ left: chartCtxMenu.x, top: chartCtxMenu.y }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() =>
              toggleFocusPointCategory(
                chartCtxMenu.chartId,
                chartCtxMenu.categoryIndex,
                chartCtxMenu.label
              )
            }
            className="w-full px-3 py-2 rounded-lg text-left flex items-center gap-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-800 dark:text-zinc-100 cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5 text-blue-600" strokeWidth={1.75} />
            <span>Concentrar (FocusPoint): <strong>{chartCtxMenu.label}</strong></span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenDataFlow('tables');
              setChartCtxMenu(null);
            }}
            className="w-full px-3 py-2 rounded-lg text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-[#1D1E2E] text-slate-700 dark:text-zinc-200 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Editar datos en DataFlow</span>
          </button>
        </div>
      )}
    </div>
  );
};
