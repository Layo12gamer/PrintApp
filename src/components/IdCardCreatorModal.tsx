import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CreditCard,
  Image as ImageIcon,
  Layers,
  Move,
  Palette,
  Plus,
  RotateCcw,
  Shapes,
  Trash2,
  Type,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getImageAsset, saveImageAsset } from '../lib/db';
import {
  drawRoundedRectIndividual,
  drawShapePathOnCtx,
  isLineLikeShape,
  resolveCanvasFill,
} from '../lib/vectorLibrary';
import type {
  CardShapeObjectConfig,
  CardTemplateMeta,
  FillStyle,
  PageShapeElement,
  ShapeKind,
} from '../types/print';
import { ColorWheelPicker, fillStyleToCss } from './ColorWheelPicker';

export const CR80_WIDTH_MM = 85.6;
export const CR80_HEIGHT_MM = 53.98;
const CARD_RENDER_PX_PER_MM = 12;

export interface IdCardModalFinishResult {
  frontAssetId: string;
  backAssetId?: string;
  cardName: string;
  includeCropMarks: boolean;
  cardMeta: CardTemplateMeta;
  editScope: 'create' | 'single' | 'all';
}

interface IdCardCreatorModalProps {
  isOpen: boolean;
  mode?: 'create' | 'edit-single' | 'edit-all';
  initialMeta?: CardTemplateMeta | null;
  initialCardName?: string;
  accentColor?: string;
  onClose: () => void;
  onFinish: (result: IdCardModalFinishResult) => void;
}

interface SideCropState {
  file: File | null;
  assetId: string | null;
  previewUrl: string | null;
  naturalWidth: number;
  naturalHeight: number;
  zoom: number;
  panX: number;
  panY: number;
}

const INITIAL_SIDE: SideCropState = {
  file: null,
  assetId: null,
  previewUrl: null,
  naturalWidth: 0,
  naturalHeight: 0,
  zoom: 1,
  panX: 0,
  panY: 0,
};

const CARD_SHAPE_OPTIONS: Array<{ type: ShapeKind; label: string }> = [
  { type: 'rounded-rect', label: 'Franja / Caja' },
  { type: 'circle', label: 'Círculo' },
  { type: 'line', label: 'Línea' },
  { type: 'banner', label: 'Bandera' },
  { type: 'tag-label', label: 'Etiqueta' },
  { type: 'shield', label: 'Escudo' },
  { type: 'star', label: 'Estrella' },
  { type: 'ribbon', label: 'Cinta' },
];

const DEFAULT_BACKGROUND: FillStyle = {
  type: 'linear',
  angle: 135,
  color: '#0F172A',
  secondaryColor: '#6D28D9',
  stops: [
    { offset: 0, color: '#09090D' },
    { offset: 1, color: '#4C1D95' },
  ],
  opacity: 1,
};

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar imagen'));
    img.src = src;
  });
}

async function renderCardToCanvas(
  meta: CardTemplateMeta,
  opts: {
    solidFrontUrl?: string | null;
    solidZoom?: number;
    solidPanX?: number;
    solidPanY?: number;
    bgImageUrl?: string | null;
    photoUrl?: string | null;
    pxPerMm?: number;
  }
): Promise<HTMLCanvasElement> {
  const pxPerMm = opts.pxPerMm ?? CARD_RENDER_PX_PER_MM;
  const wPx = Math.round(CR80_WIDTH_MM * pxPerMm);
  const hPx = Math.round(CR80_HEIGHT_MM * pxPerMm);

  const canvas = document.createElement('canvas');
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext('2d')!;

  const rPx = Math.max(0, Math.min(24 * pxPerMm, (meta.cornerRadiusMm || 0) * pxPerMm));

  ctx.save();
  drawRoundedRectIndividual(ctx, 0, 0, wPx, hPx, rPx);
  ctx.clip();

  if (meta.mode === 'solid') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, wPx, hPx);
    if (opts.solidFrontUrl) {
      try {
        const img = await loadHtmlImage(opts.solidFrontUrl);
        const z = opts.solidZoom ?? 1;
        const panScale = wPx / 440;
        const baseScale = Math.max(wPx / Math.max(1, img.naturalWidth), hPx / Math.max(1, img.naturalHeight));
        const dw = img.naturalWidth * baseScale * z;
        const dh = img.naturalHeight * baseScale * z;
        const dx = (wPx - dw) / 2 + (opts.solidPanX ?? 0) * panScale;
        const dy = (hPx - dh) / 2 + (opts.solidPanY ?? 0) * panScale;
        ctx.drawImage(img, dx, dy, dw, dh);
      } catch {
        // fallback solid background already painted
      }
    }
    if (meta.borderColor) {
      ctx.strokeStyle = meta.borderColor;
      ctx.lineWidth = Math.max(2, 0.35 * pxPerMm);
      drawRoundedRectIndividual(ctx, 0.5, 0.5, wPx - 1, hPx - 1, rPx);
      ctx.stroke();
    }
    ctx.restore();
    return canvas;
  }

  // Structured Card Mode:
  const bgFill = resolveCanvasFill(ctx, meta.background, 0, 0, wPx, hPx);
  if (bgFill) {
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, wPx, hPx);
  } else {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, wPx, hPx);
  }

  if (opts.bgImageUrl) {
    try {
      const bgImg = await loadHtmlImage(opts.bgImageUrl);
      const scale = Math.max(wPx / Math.max(1, bgImg.naturalWidth), hPx / Math.max(1, bgImg.naturalHeight));
      const dw = bgImg.naturalWidth * scale;
      const dh = bgImg.naturalHeight * scale;
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.drawImage(bgImg, (wPx - dw) / 2, (hPx - dh) / 2, dw, dh);
      ctx.restore();
    } catch {
      // ignore missing bg image
    }
  }

  // Vector drawing shapes inside card
  for (const sh of meta.shapes ?? []) {
    const cx = sh.xMm * pxPerMm;
    const cy = sh.yMm * pxPerMm;
    const sw = Math.max(2, sh.widthMm * pxPerMm);
    const shPx = Math.max(2, sh.heightMm * pxPerMm);
    const fakeEl: PageShapeElement = {
      kind: 'shape',
      id: sh.id,
      name: sh.shapeType,
      centerXMm: sh.xMm,
      centerYMm: sh.yMm,
      widthMm: sh.widthMm,
      heightMm: sh.heightMm,
      angle: 0,
      opacity: sh.fill.opacity ?? 1,
      shapeType: sh.shapeType,
      fill: sh.fill,
      stroke: sh.stroke,
      cornerRadiusMm: 2,
    };

    ctx.save();
    ctx.globalAlpha = sh.fill.opacity ?? 1;
    drawShapePathOnCtx(ctx, fakeEl, cx, cy, sw, shPx, pxPerMm);
    if (isLineLikeShape(sh.shapeType)) {
      ctx.strokeStyle = sh.stroke.enabled ? sh.stroke.color : sh.fill.color;
      ctx.lineWidth = Math.max(2, (sh.stroke.widthMm || 0.7) * pxPerMm);
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      const sFill = resolveCanvasFill(
        ctx,
        sh.fill,
        cx - sw / 2,
        cy - shPx / 2,
        sw,
        shPx
      );
      if (sFill) {
        ctx.fillStyle = sFill;
        ctx.fill();
      }
      if (sh.stroke.enabled && sh.stroke.widthMm > 0) {
        ctx.strokeStyle = sh.stroke.color;
        ctx.lineWidth = Math.max(1, sh.stroke.widthMm * pxPerMm);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Accent header strip if no custom shapes occupy top edge
  if ((meta.shapes?.length ?? 0) === 0) {
    ctx.fillStyle = meta.accentColor || '#6D28D9';
    ctx.fillRect(0, 0, wPx, 3.2 * pxPerMm);
  }

  const textCol = meta.textColor || '#FFFFFF';
  const accentCol = meta.accentColor || '#A78BFA';

  // Holder Photo slot (if provided or placeholder frame)
  const photoX = 6.2 * pxPerMm;
  const photoY = 14.5 * pxPerMm;
  const photoW = 23 * pxPerMm;
  const photoH = 29 * pxPerMm;

  ctx.save();
  drawRoundedRectIndividual(ctx, photoX, photoY, photoW, photoH, 2.5 * pxPerMm);
  ctx.clip();
  if (opts.photoUrl) {
    try {
      const pImg = await loadHtmlImage(opts.photoUrl);
      const scale = Math.max(photoW / Math.max(1, pImg.naturalWidth), photoH / Math.max(1, pImg.naturalHeight));
      const dw = pImg.naturalWidth * scale;
      const dh = pImg.naturalHeight * scale;
      ctx.drawImage(pImg, photoX + (photoW - dw) / 2, photoY + (photoH - dh) / 2, dw, dh);
    } catch {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(photoX, photoY, photoW, photoH);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1.5, 0.3 * pxPerMm);
    drawRoundedRectIndividual(ctx, photoX, photoY, photoW, photoH, 2.5 * pxPerMm);
    ctx.stroke();
  }
  ctx.restore();

  // Photo border ring
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = Math.max(1.5, 0.38 * pxPerMm);
  drawRoundedRectIndividual(ctx, photoX, photoY, photoW, photoH, 2.5 * pxPerMm);
  ctx.stroke();

  // Typography
  const textX = 33.5 * pxPerMm;
  const maxTextW = wPx - textX - 5 * pxPerMm;

  ctx.textBaseline = 'top';
  ctx.fillStyle = accentCol;
  ctx.font = `700 ${Math.round(3.1 * pxPerMm)}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText((meta.empresa || 'ORGANIZACIÓN').toUpperCase(), textX, 6.2 * pxPerMm, maxTextW);

  ctx.fillStyle = textCol;
  ctx.font = `800 ${Math.round(5.0 * pxPerMm)}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(meta.nombre || 'Nombre completo', textX, 17.5 * pxPerMm, maxTextW);

  ctx.globalAlpha = 0.86;
  ctx.font = `600 ${Math.round(3.5 * pxPerMm)}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(meta.cargo || 'Cargo / Puesto', textX, 25.0 * pxPerMm, maxTextW);
  ctx.globalAlpha = 1;

  // Separator line
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = Math.max(1.5, 0.35 * pxPerMm);
  ctx.beginPath();
  ctx.moveTo(textX, 33.2 * pxPerMm);
  ctx.lineTo(textX + 26 * pxPerMm, 33.2 * pxPerMm);
  ctx.stroke();

  ctx.fillStyle = textCol;
  ctx.globalAlpha = 0.78;
  ctx.font = `600 ${Math.round(2.9 * pxPerMm)}px monospace`;
  ctx.fillText(`FOLIO: ${meta.folio || 'ID-001'}`, textX, 36.2 * pxPerMm, maxTextW);
  ctx.globalAlpha = 1;

  // Outer frame border
  if (meta.borderColor) {
    ctx.strokeStyle = meta.borderColor;
    ctx.lineWidth = Math.max(2, 0.45 * pxPerMm);
    drawRoundedRectIndividual(ctx, 1, 1, wPx - 2, hPx - 2, rPx);
    ctx.stroke();
  }

  ctx.restore();
  return canvas;
}

export const IdCardCreatorModal: React.FC<IdCardCreatorModalProps> = ({
  isOpen,
  mode = 'create',
  initialMeta,
  initialCardName,
  accentColor = '#6D28D9',
  onClose,
  onFinish,
}) => {
  const [designMode, setDesignMode] = useState<'solid' | 'structured'>(
    initialMeta?.mode ?? 'structured'
  );
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [front, setFront] = useState<SideCropState>(INITIAL_SIDE);
  const [back, setBack] = useState<SideCropState>(INITIAL_SIDE);
  const [cardName, setCardName] = useState(
    initialCardName || 'Credencial de Identificación'
  );
  const [includeCropMarks, setIncludeCropMarks] = useState(
    initialMeta?.showCropMarks ?? true
  );

  // Structured fields
  const [nombre, setNombre] = useState(initialMeta?.nombre ?? 'Nombre Completo');
  const [cargo, setCargo] = useState(initialMeta?.cargo ?? 'Diseño & Producción');
  const [folio, setFolio] = useState(initialMeta?.folio ?? 'ID-2026-001');
  const [empresa, setEmpresa] = useState(initialMeta?.empresa ?? 'layCO Studio');
  const [background, setBackground] = useState<FillStyle>(
    initialMeta?.background ?? DEFAULT_BACKGROUND
  );
  const [cornerRadiusMm, setCornerRadiusMm] = useState<number>(
    initialMeta?.cornerRadiusMm ?? 3.2
  );
  const [borderColor, setBorderColor] = useState(
    initialMeta?.borderColor ?? '#A78BFA'
  );
  const [textColor, setTextColor] = useState(initialMeta?.textColor ?? '#FFFFFF');
  const [cardAccentColor, setCardAccentColor] = useState(
    initialMeta?.accentColor ?? accentColor
  );
  const [bgAssetId, setBgAssetId] = useState<string | undefined>(initialMeta?.assetId);
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null);
  const [photoAssetId, setPhotoAssetId] = useState<string | undefined>(
    initialMeta?.photoAssetId
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [shapes, setShapes] = useState<CardShapeObjectConfig[]>(
    initialMeta?.shapes ?? []
  );
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'campos' | 'fondo' | 'dibujo'>('campos');
  const [saving, setSaving] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Drag pan refs for solid image mode
  const isDraggingRef = useRef(false);
  const startPointerRef = useRef({ x: 0, y: 0 });
  const startPanRef = useRef({ x: 0, y: 0 });

  // Reset / hydrate when opening
  useEffect(() => {
    if (!isOpen) return;
    setDesignMode(initialMeta?.mode ?? 'structured');
    setCardName(initialCardName || 'Credencial de Identificación');
    setIncludeCropMarks(initialMeta?.showCropMarks ?? true);
    setNombre(initialMeta?.nombre ?? 'Nombre Completo');
    setCargo(initialMeta?.cargo ?? 'Diseño & Producción');
    setFolio(initialMeta?.folio ?? 'ID-2026-001');
    setEmpresa(initialMeta?.empresa ?? 'layCO Studio');
    setBackground(initialMeta?.background ?? DEFAULT_BACKGROUND);
    setCornerRadiusMm(initialMeta?.cornerRadiusMm ?? 3.2);
    setBorderColor(initialMeta?.borderColor ?? '#A78BFA');
    setTextColor(initialMeta?.textColor ?? '#FFFFFF');
    setCardAccentColor(initialMeta?.accentColor ?? accentColor);
    setBgAssetId(initialMeta?.assetId);
    setPhotoAssetId(initialMeta?.photoAssetId);
    setShapes(initialMeta?.shapes ?? []);
    setSelectedShapeId(null);

    if (initialMeta?.mode === 'solid' && initialMeta.assetId) {
      void getImageAsset(initialMeta.assetId).then((asset) => {
        if (!asset) return;
        const url = URL.createObjectURL(asset.blob);
        setFront({
          file: null,
          assetId: asset.id,
          previewUrl: url,
          naturalWidth: asset.widthPx,
          naturalHeight: asset.heightPx,
          zoom: 1,
          panX: 0,
          panY: 0,
        });
      });
    } else {
      setFront(INITIAL_SIDE);
    }
    setBack(INITIAL_SIDE);

    if (initialMeta?.assetId && initialMeta.mode === 'structured') {
      void getImageAsset(initialMeta.assetId).then((asset) => {
        if (asset) setBgImageUrl(URL.createObjectURL(asset.blob));
      });
    } else {
      setBgImageUrl(null);
    }
    if (initialMeta?.photoAssetId) {
      void getImageAsset(initialMeta.photoAssetId).then((asset) => {
        if (asset) setPhotoUrl(URL.createObjectURL(asset.blob));
      });
    } else {
      setPhotoUrl(null);
    }
  }, [isOpen, initialMeta, initialCardName, accentColor]);

  const currentMeta: CardTemplateMeta = useMemo(
    () => ({
      cardId: initialMeta?.cardId || crypto.randomUUID(),
      mode: designMode,
      assetId: designMode === 'solid' ? front.assetId || bgAssetId : bgAssetId,
      photoAssetId,
      nombre,
      cargo,
      folio,
      empresa,
      background,
      cornerRadiusMm,
      borderColor,
      textColor,
      accentColor: cardAccentColor,
      showCropMarks: includeCropMarks,
      shapes,
    }),
    [
      initialMeta?.cardId,
      designMode,
      front.assetId,
      bgAssetId,
      photoAssetId,
      nombre,
      cargo,
      folio,
      empresa,
      background,
      cornerRadiusMm,
      borderColor,
      textColor,
      cardAccentColor,
      includeCropMarks,
      shapes,
    ]
  );

  // Live preview render for structured mode
  useEffect(() => {
    if (!isOpen || designMode !== 'structured') return;
    let cancelled = false;
    void renderCardToCanvas(currentMeta, {
      bgImageUrl,
      photoUrl,
      pxPerMm: 8,
    }).then((rendered) => {
      if (cancelled || !previewCanvasRef.current) return;
      const target = previewCanvasRef.current;
      target.width = rendered.width;
      target.height = rendered.height;
      const tCtx = target.getContext('2d');
      tCtx?.clearRect(0, 0, target.width, target.height);
      tCtx?.drawImage(rendered, 0, 0);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, designMode, currentMeta, bgImageUrl, photoUrl]);

  if (!isOpen) return null;

  const currentSide = activeSide === 'front' ? front : back;
  const setCurrentSide = (updater: (s: SideCropState) => SideCropState) => {
    if (activeSide === 'front') setFront(updater);
    else setBack(updater);
  };

  const handleSolidSideFile = async (file: File) => {
    const localUrl = URL.createObjectURL(file);
    const img = await loadHtmlImage(localUrl);
    const assetId = crypto.randomUUID();
    await saveImageAsset({
      id: assetId,
      name: `${activeSide === 'front' ? 'Frente' : 'Reverso'} - ${file.name}`,
      blob: file,
      widthPx: img.naturalWidth || 856,
      heightPx: img.naturalHeight || 540,
      mimeType: file.type || 'image/png',
      sizeBytes: file.size,
      createdAt: Date.now(),
    });
    setCurrentSide((s) => ({
      ...s,
      file,
      assetId,
      previewUrl: localUrl,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      zoom: 1,
      panX: 0,
      panY: 0,
    }));
  };

  const handleUploadCardAsset = async (
    file: File,
    kind: 'background' | 'photo'
  ) => {
    const url = URL.createObjectURL(file);
    const img = await loadHtmlImage(url);
    const id = crypto.randomUUID();
    await saveImageAsset({
      id,
      name: `${kind === 'photo' ? 'Foto' : 'Fondo'} Tarjeta - ${file.name}`,
      blob: file,
      widthPx: img.naturalWidth || 800,
      heightPx: img.naturalHeight || 600,
      mimeType: file.type || 'image/png',
      sizeBytes: file.size,
      createdAt: Date.now(),
    });
    if (kind === 'photo') {
      setPhotoAssetId(id);
      setPhotoUrl(url);
    } else {
      setBgAssetId(id);
      setBgImageUrl(url);
    }
  };

  const handleAddCardShape = (shapeType: ShapeKind) => {
    const isLine = isLineLikeShape(shapeType);
    const newShape: CardShapeObjectConfig = {
      id: crypto.randomUUID(),
      shapeType,
      xMm: 42.8,
      yMm: isLine ? 44 : 27,
      widthMm: isLine ? 48 : 22,
      heightMm: isLine ? 2.5 : 14,
      fill: {
        type: 'solid',
        color: cardAccentColor || '#6D28D9',
        opacity: 0.85,
      },
      stroke: {
        enabled: isLine,
        color: '#FFFFFF',
        widthMm: 0.6,
        style: 'solid',
      },
    };
    setShapes((prev) => [...prev, newShape]);
    setSelectedShapeId(newShape.id);
  };

  const selectedShape = shapes.find((s) => s.id === selectedShapeId) ?? null;

  const updateSelectedShape = (patch: Partial<CardShapeObjectConfig>) => {
    if (!selectedShapeId) return;
    setShapes((prev) =>
      prev.map((s) => (s.id === selectedShapeId ? { ...s, ...patch } : s))
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!currentSide.previewUrl) return;
    isDraggingRef.current = true;
    startPointerRef.current = { x: e.clientX, y: e.clientY };
    startPanRef.current = { x: currentSide.panX, y: currentSide.panY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - startPointerRef.current.x;
    const dy = e.clientY - startPointerRef.current.y;
    setCurrentSide((s) => ({
      ...s,
      panX: startPanRef.current.x + dx,
      panY: startPanRef.current.y + dy,
    }));
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleGenerate = async () => {
    if (designMode === 'solid' && !front.assetId) return;
    setSaving(true);
    try {
      const renderedCanvas = await renderCardToCanvas(currentMeta, {
        solidFrontUrl: front.previewUrl,
        solidZoom: front.zoom,
        solidPanX: front.panX,
        solidPanY: front.panY,
        bgImageUrl,
        photoUrl,
        pxPerMm: CARD_RENDER_PX_PER_MM,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        renderedCanvas.toBlob((b) => resolve(b), 'image/png', 1)
      );
      if (!blob) return;

      const finalAssetId = crypto.randomUUID();
      await saveImageAsset({
        id: finalAssetId,
        name: `${cardName} (CR80)`,
        blob,
        widthPx: renderedCanvas.width,
        heightPx: renderedCanvas.height,
        mimeType: 'image/png',
        sizeBytes: blob.size,
        createdAt: Date.now(),
      });

      const editScope =
        mode === 'edit-single'
          ? 'single'
          : mode === 'edit-all'
            ? 'all'
            : 'create';

      onFinish({
        frontAssetId: finalAssetId,
        backAssetId: designMode === 'solid' ? back.assetId || undefined : undefined,
        cardName: cardName.trim() || 'Credencial CR80',
        includeCropMarks,
        cardMeta: currentMeta,
        editScope,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const titleLabel =
    mode === 'edit-single'
      ? 'Editar tarjeta (única)'
      : mode === 'edit-all'
        ? 'Editar todas las tarjetas'
        : 'Estudio de Tarjetas & Credenciales CR80';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#0B0B0F] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#252531] w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-3.5 border-b border-slate-100 dark:border-[#252531] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl layco-accent-btn flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {titleLabel}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                ISO/IEC 7810 ID-1 (85.6 × 53.98 mm) · Campos editables, fondos degradados o imagen sólida
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-[#121218] border border-slate-200 dark:border-[#252531]">
              <button
                type="button"
                onClick={() => setDesignMode('structured')}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  designMode === 'structured'
                    ? 'layco-pill-active'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Campos y fondo
              </button>
              <button
                type="button"
                onClick={() => setDesignMode('solid')}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                  designMode === 'solid'
                    ? 'layco-pill-active'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Imagen sólida
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#191922] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {designMode === 'solid' ? (
          <>
            <div className="px-6 pt-3 flex items-center justify-between gap-4 border-b border-slate-100 dark:border-[#252531]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSide('front')}
                  className={`px-4 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                    activeSide === 'front'
                      ? 'border-[var(--layco-accent)] layco-accent-text'
                      : 'border-transparent text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  1. Frente (Frontal) {(front.file || front.previewUrl) && '✓'}
                </button>
                {mode === 'create' && (
                  <button
                    type="button"
                    onClick={() => setActiveSide('back')}
                    className={`px-4 py-2 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                      activeSide === 'back'
                        ? 'border-[var(--layco-accent)] layco-accent-text'
                        : 'border-transparent text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    2. Reverso (Opcional) {back.file && '✓'}
                  </button>
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300 cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={includeCropMarks}
                  onChange={(e) => setIncludeCropMarks(e.target.checked)}
                />
                <span>Guías de corte perimetrales</span>
              </label>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center space-y-4 bg-slate-50/50 dark:bg-[#08080C]">
              <div
                className="relative w-full max-w-[440px] aspect-[856/540] bg-slate-100 dark:bg-[#121218] border-2 border-slate-300 dark:border-[#252531] overflow-hidden shadow-inner select-none flex items-center justify-center"
                style={{ borderRadius: `${cornerRadiusMm * 3}px` }}
              >
                {currentSide.previewUrl ? (
                  <div
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="w-full h-full relative cursor-grab active:cursor-grabbing overflow-hidden flex items-center justify-center"
                  >
                    <img
                      src={currentSide.previewUrl}
                      alt={`${activeSide} preview`}
                      draggable={false}
                      className="max-w-none transition-transform duration-75 select-none"
                      style={{
                        transform: `translate(${currentSide.panX}px, ${currentSide.panY}px) scale(${currentSide.zoom})`,
                      }}
                    />
                    <div className="pointer-events-none absolute top-2 left-3 flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/75 text-[10px] text-white">
                      <Move className="w-3 h-3" />
                      <span>Arrastra para encuadrar imagen sólida</span>
                    </div>
                  </div>
                ) : (
                  <label className="w-full h-full flex flex-col items-center justify-center gap-2 cursor-pointer p-6 hover:bg-slate-200/50 dark:hover:bg-[#191922] transition-colors">
                    <Upload className="w-8 h-8 layco-accent-text" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                      Subir imagen sólida para la tarjeta
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      Sin textos ni adornos adicionales encima
                    </p>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleSolidSideFile(f);
                      }}
                    />
                  </label>
                )}
              </div>

              {currentSide.previewUrl && (
                <div className="flex items-center gap-4 bg-white dark:bg-[#121218] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#252531]">
                  <div className="flex items-center gap-2">
                    <ZoomOut className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.05"
                      value={currentSide.zoom}
                      onChange={(e) =>
                        setCurrentSide((s) => ({ ...s, zoom: parseFloat(e.target.value) || 1 }))
                      }
                      className="w-32 cursor-pointer"
                    />
                    <ZoomIn className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono text-xs w-10 text-right dark:text-zinc-200">
                      {Math.round(currentSide.zoom * 100)}%
                    </span>
                  </div>
                  <div className="h-4 w-px bg-slate-300 dark:bg-[#252531]" />
                  <button
                    type="button"
                    onClick={() => setCurrentSide((s) => ({ ...s, zoom: 1, panX: 0, panY: 0 }))}
                    className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-zinc-300 hover:text-[var(--layco-accent)] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restablecer</span>
                  </button>
                  <label className="inline-flex items-center gap-1 text-xs layco-accent-text hover:underline cursor-pointer">
                    <span>Cambiar imagen</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleSolidSideFile(f);
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Structured Fields + Background + Shapes Editor */
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
            {/* Live Card Canvas Preview */}
            <div className="flex-1 p-6 bg-slate-100/70 dark:bg-[#060609] flex flex-col items-center justify-center gap-4 overflow-y-auto">
              <div className="relative p-4 rounded-2xl border border-slate-200/80 dark:border-[#252531] bg-white/60 dark:bg-[#0E0E13] shadow-inner">
                <canvas
                  ref={previewCanvasRef}
                  className="w-full max-w-[440px] aspect-[856/540] rounded-xl shadow-2xl block"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-zinc-400">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCropMarks}
                    onChange={(e) => setIncludeCropMarks(e.target.checked)}
                  />
                  <span>Guías de corte perimetrales</span>
                </label>
                <span>·</span>
                <label className="inline-flex items-center gap-2">
                  <span>Radio esquina:</span>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    step="0.5"
                    value={cornerRadiusMm}
                    onChange={(e) => setCornerRadiusMm(Number(e.target.value))}
                    className="w-20 cursor-pointer"
                  />
                  <span className="font-mono">{cornerRadiusMm} mm</span>
                </label>
              </div>
            </div>

            {/* Right Controls Tabs */}
            <div className="w-full lg:w-[390px] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] flex flex-col min-h-0 shrink-0">
              <div className="grid grid-cols-3 p-1.5 gap-1 border-b border-slate-100 dark:border-[#252531] bg-slate-50 dark:bg-[#09090D]">
                {[
                  { id: 'campos', label: 'Campos & Foto', icon: Type },
                  { id: 'fondo', label: 'Fondo & Color', icon: Palette },
                  { id: 'dibujo', label: `Objetos (${shapes.length})`, icon: Shapes },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = inspectorTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInspectorTab(t.id as typeof inspectorTab)}
                      className={`h-8 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'layco-pill-active'
                          : 'text-slate-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-[#14141B]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {inspectorTab === 'campos' && (
                  <div className="space-y-3">
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                        Empresa / Encabezado
                      </span>
                      <input
                        type="text"
                        value={empresa}
                        onChange={(e) => setEmpresa(e.target.value)}
                        className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                        Nombre completo
                      </span>
                      <input
                        type="text"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                          Cargo / Puesto
                        </span>
                        <input
                          type="text"
                          value={cargo}
                          onChange={(e) => setCargo(e.target.value)}
                          className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                          Folio / ID
                        </span>
                        <input
                          type="text"
                          value={folio}
                          onChange={(e) => setFolio(e.target.value)}
                          className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs font-mono text-slate-900 dark:text-white"
                        />
                      </label>
                    </div>

                    <div className="p-3 rounded-xl border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-12 rounded-lg border border-slate-300 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] overflow-hidden flex items-center justify-center shrink-0">
                          {photoUrl ? (
                            <img src={photoUrl} alt="Foto" className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-white">
                            Fotografía del titular
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                            Se recorta automático en el marco
                          </p>
                        </div>
                      </div>
                      <label className="px-2.5 py-1.5 rounded-lg layco-accent-btn text-[11px] font-semibold cursor-pointer shrink-0">
                        <span>{photoUrl ? 'Cambiar' : 'Subir'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadCardAsset(f, 'photo');
                          }}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <label className="block">
                        <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                          Texto
                        </span>
                        <input
                          type="color"
                          value={textColor}
                          onChange={(e) => setTextColor(e.target.value)}
                          className="mt-1 w-full h-8 rounded-lg border border-slate-200 dark:border-[#252531] bg-transparent cursor-pointer"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                          Acento
                        </span>
                        <input
                          type="color"
                          value={cardAccentColor}
                          onChange={(e) => setCardAccentColor(e.target.value)}
                          className="mt-1 w-full h-8 rounded-lg border border-slate-200 dark:border-[#252531] bg-transparent cursor-pointer"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                          Borde
                        </span>
                        <input
                          type="color"
                          value={borderColor}
                          onChange={(e) => setBorderColor(e.target.value)}
                          className="mt-1 w-full h-8 rounded-lg border border-slate-200 dark:border-[#252531] bg-transparent cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {inspectorTab === 'fondo' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218]">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-6 h-6 rounded-md border border-slate-300 dark:border-[#252531]"
                          style={{ background: fillStyleToCss(background) }}
                        />
                        <span className="text-xs font-semibold text-slate-800 dark:text-white">
                          Imagen de fondo opcional
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {bgImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setBgAssetId(undefined);
                              setBgImageUrl(null);
                            }}
                            className="px-2 py-1 rounded-lg text-[10px] text-red-500 hover:bg-red-500/10 cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                        <label className="px-2.5 py-1 rounded-lg layco-accent-btn text-[11px] font-semibold cursor-pointer">
                          <span>{bgImageUrl ? 'Cambiar' : 'Subir'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadCardAsset(f, 'background');
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <ColorWheelPicker
                      value={background}
                      allowNone={false}
                      allowGradient={true}
                      onChange={setBackground}
                    />
                  </div>
                )}

                {inspectorTab === 'dibujo' && (
                  <div className="space-y-3">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-200 block mb-1.5">
                        Añadir objeto de dibujo vectorial
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {CARD_SHAPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.type}
                            type="button"
                            onClick={() => handleAddCardShape(opt.type)}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] hover:border-[var(--layco-accent)] text-[10px] font-medium text-slate-700 dark:text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-2.5 h-2.5 shrink-0 layco-accent-text" />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {shapes.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-[#252531] text-center text-[11px] text-slate-500 dark:text-zinc-400">
                        Añade franjas, escudos, etiquetas o líneas para decorar esta credencial.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Capas dentro de la tarjeta
                        </span>
                        {shapes.map((sh, i) => {
                          const active = sh.id === selectedShapeId;
                          return (
                            <div
                              key={sh.id}
                              onClick={() => setSelectedShapeId(sh.id)}
                              className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer text-xs ${
                                active
                                  ? 'layco-pill-active'
                                  : 'border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-slate-700 dark:text-zinc-200'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <Layers className="w-3 h-3 shrink-0" />
                                <span>
                                  #{i + 1} · {sh.shapeType}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShapes((prev) => prev.filter((x) => x.id !== sh.id));
                                  if (selectedShapeId === sh.id) setSelectedShapeId(null);
                                }}
                                className="p-1 rounded hover:bg-red-500/15 text-red-500 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {selectedShape && (
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                          <span>Ajustar objeto seleccionado</span>
                          <span className="font-mono text-[10px] opacity-75">
                            {selectedShape.shapeType}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <label>
                            <span className="text-slate-500 dark:text-zinc-400">Pos X (mm)</span>
                            <input
                              type="number"
                              step="1"
                              min="0"
                              max={CR80_WIDTH_MM}
                              value={selectedShape.xMm}
                              onChange={(e) =>
                                updateSelectedShape({ xMm: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full h-7 px-2 rounded border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] font-mono text-slate-900 dark:text-white"
                            />
                          </label>
                          <label>
                            <span className="text-slate-500 dark:text-zinc-400">Pos Y (mm)</span>
                            <input
                              type="number"
                              step="1"
                              min="0"
                              max={CR80_HEIGHT_MM}
                              value={selectedShape.yMm}
                              onChange={(e) =>
                                updateSelectedShape({ yMm: Number(e.target.value) || 0 })
                              }
                              className="mt-0.5 w-full h-7 px-2 rounded border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] font-mono text-slate-900 dark:text-white"
                            />
                          </label>
                          <label>
                            <span className="text-slate-500 dark:text-zinc-400">Ancho (mm)</span>
                            <input
                              type="number"
                              step="1"
                              min="2"
                              max={CR80_WIDTH_MM * 1.5}
                              value={selectedShape.widthMm}
                              onChange={(e) =>
                                updateSelectedShape({
                                  widthMm: Math.max(2, Number(e.target.value) || 2),
                                })
                              }
                              className="mt-0.5 w-full h-7 px-2 rounded border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] font-mono text-slate-900 dark:text-white"
                            />
                          </label>
                          <label>
                            <span className="text-slate-500 dark:text-zinc-400">Alto (mm)</span>
                            <input
                              type="number"
                              step="0.5"
                              min="1"
                              max={CR80_HEIGHT_MM * 1.5}
                              value={selectedShape.heightMm}
                              onChange={(e) =>
                                updateSelectedShape({
                                  heightMm: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="mt-0.5 w-full h-7 px-2 rounded border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] font-mono text-slate-900 dark:text-white"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="block">
                            <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                              Color relleno
                            </span>
                            <input
                              type="color"
                              value={selectedShape.fill.color}
                              onChange={(e) =>
                                updateSelectedShape({
                                  fill: { ...selectedShape.fill, type: 'solid', color: e.target.value },
                                })
                              }
                              className="mt-0.5 w-full h-7 rounded border border-slate-200 dark:border-[#252531] bg-transparent cursor-pointer"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                              Opacidad ({Math.round((selectedShape.fill.opacity ?? 1) * 100)}%)
                            </span>
                            <input
                              type="range"
                              min="10"
                              max="100"
                              value={Math.round((selectedShape.fill.opacity ?? 1) * 100)}
                              onChange={(e) =>
                                updateSelectedShape({
                                  fill: {
                                    ...selectedShape.fill,
                                    opacity: Number(e.target.value) / 100,
                                  },
                                })
                              }
                              className="mt-2 w-full cursor-pointer"
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-[#252531] bg-slate-50 dark:bg-[#09090D] flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={cardName}
            onChange={(e) => setCardName(e.target.value)}
            placeholder="Nombre de la credencial..."
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-xs text-slate-900 dark:text-white w-64"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#252531] text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#191922] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving || (designMode === 'solid' && !front.assetId)}
              onClick={() => void handleGenerate()}
              className="px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              <span>
                {saving
                  ? 'Procesando...'
                  : mode === 'edit-single'
                    ? 'Guardar en esta tarjeta'
                    : mode === 'edit-all'
                      ? 'Aplicar a todas las tarjetas'
                      : 'Insertar credencial CR80'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
