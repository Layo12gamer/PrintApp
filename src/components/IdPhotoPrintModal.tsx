import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CreditCard,
  Loader2,
  Printer,
  RotateCcw,
  RotateCw,
  SunMedium,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { createDefaultPage } from '../lib/paperFormats';
import { saveImageAsset } from '../lib/db';
import type {
  PageDocument,
  PageElement,
  PageImageElement,
  PageShapeElement,
  PageTextElement,
  PaperPresetId,
} from '../types/print';
import { PageSheetRenderer } from './PageSheetRenderer';

interface IdSideState {
  file: File | null;
  dataUrl: string | null;
  naturalW: number;
  naturalH: number;
  zoom: number;
  offsetX: number; // -1..1 relative pan
  offsetY: number; // -1..1 relative pan
  rotationDeg: number; // 0, 90, 180, 270
  brightness: number; // 50..150
  contrast: number; // 50..150
}

const EMPTY_SIDE: IdSideState = {
  file: null,
  dataUrl: null,
  naturalW: 0,
  naturalH: 0,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  rotationDeg: 0,
  brightness: 100,
  contrast: 100,
};

const ID_RATIO = 85.6 / 53.98; // Standard CR80 ID-1 ratio (~1.5858)
const BASE_ID_W_MM = 85.6;
const BASE_ID_H_MM = 53.98;

async function renderCroppedIdSideToDataUrl(
  side: IdSideState,
  targetW = 1011, // ~300 DPI for 85.6mm
  targetH = 638
): Promise<{ dataUrl: string; blob: Blob; widthPx: number; heightPx: number }> {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);

  if (side.dataUrl) {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = side.dataUrl!;
    });
    const rotRad = (side.rotationDeg * Math.PI) / 180;
    const isRotated90 = Math.abs(side.rotationDeg % 180) === 90;
    const srcW = isRotated90 ? img.naturalHeight : img.naturalWidth;
    const srcH = isRotated90 ? img.naturalWidth : img.naturalHeight;

    // Cover-fit into target frame, then apply user zoom & pan
    const baseScale = Math.max(targetW / srcW, targetH / srcH);
    const drawScale = baseScale * side.zoom;

    ctx.save();
    ctx.filter = `brightness(${side.brightness}%) contrast(${side.contrast}%)`;
    ctx.translate(
      targetW / 2 + side.offsetX * targetW * 0.45,
      targetH / 2 + side.offsetY * targetH * 0.45
    );
    ctx.rotate(rotRad);
    ctx.drawImage(
      img,
      (-img.naturalWidth * drawScale) / 2,
      (-img.naturalHeight * drawScale) / 2,
      img.naturalWidth * drawScale,
      img.naturalHeight * drawScale
    );
    ctx.restore();
  }

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('No se pudo generar la imagen recortada.'))),
      'image/png'
    );
  });
  return { dataUrl, blob, widthPx: targetW, heightPx: targetH };
}

interface CropEditorPanelProps {
  title: string;
  subtitle: string;
  side: IdSideState;
  onChange: (next: IdSideState) => void;
}

const CropEditorPanel: React.FC<CropEditorPanelProps> = ({
  title,
  subtitle,
  side,
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const draggingRef = useRef<{ startX: number; startY: number; origOx: number; origOy: number } | null>(
    null
  );
  const frameRef = useRef<HTMLDivElement | null>(null);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        onChange({
          ...EMPTY_SIDE,
          file,
          dataUrl: url,
          naturalW: img.naturalWidth,
          naturalH: img.naturalHeight,
        });
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid lg:grid-cols-[1fr_290px] gap-5 items-start">
      {/* Crop Frame */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs text-slate-600 dark:text-zinc-400">{subtitle}</p>
        </div>

        <div
          ref={frameRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f && f.type.startsWith('image/')) handleFile(f);
          }}
          onPointerDown={(e) => {
            if (!side.dataUrl) return;
            draggingRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              origOx: side.offsetX,
              origOy: side.offsetY,
            };
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const drag = draggingRef.current;
            const rect = frameRef.current?.getBoundingClientRect();
            if (!drag || !rect) return;
            const dx = (e.clientX - drag.startX) / (rect.width * 0.45);
            const dy = (e.clientY - drag.startY) / (rect.height * 0.45);
            onChange({
              ...side,
              offsetX: Math.max(-1.4, Math.min(1.4, drag.origOx + dx)),
              offsetY: Math.max(-1.4, Math.min(1.4, drag.origOy + dy)),
            });
          }}
          onPointerUp={() => {
            draggingRef.current = null;
          }}
          style={{ aspectRatio: `${ID_RATIO}` }}
          className="relative w-full max-w-xl mx-auto rounded-2xl border-2 border-dashed border-[var(--layco-accent-border)] bg-slate-100 dark:bg-[#0D0D14] overflow-hidden flex items-center justify-center select-none touch-none"
        >
          {side.dataUrl ? (
            <>
              <img
                src={side.dataUrl}
                alt={title}
                draggable={false}
                className="w-full h-full object-cover pointer-events-none"
                style={{
                  transform: `translate(${side.offsetX * 45}%, ${side.offsetY * 45}%) scale(${side.zoom}) rotate(${side.rotationDeg}deg)`,
                  filter: `brightness(${side.brightness}%) contrast(${side.contrast}%)`,
                }}
              />
              {/* Subtle rule-of-thirds crop guide */}
              <div className="pointer-events-none absolute inset-0 border-2 border-white/80 rounded-2xl" />
              <div className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-white/35" />
              <div className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-white/35" />
              <div className="pointer-events-none absolute inset-y-0 left-1/3 border-l border-white/35" />
              <div className="pointer-events-none absolute inset-y-0 left-2/3 border-l border-white/35" />
            </>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex flex-col items-center gap-2.5 p-6 text-center cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl layco-accent-btn flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 dark:text-white">
                Haz clic o arrastra la imagen aquí
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                JPG, PNG o WEBP · Se recorta en proporción exacta 85.6 × 53.98 mm
              </span>
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />
      </div>

      {/* Controls */}
      <aside className="layco-card-grad border rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {side.dataUrl ? 'Cambiar foto' : 'Subir foto'}
          </button>
          {side.dataUrl && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...side,
                  zoom: 1,
                  offsetX: 0,
                  offsetY: 0,
                  rotationDeg: 0,
                  brightness: 100,
                  contrast: 100,
                })
              }
              className="px-3 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
              title="Restablecer encuadre"
            >
              Centrar
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-zinc-300">
              <ZoomIn className="w-3.5 h-3.5 layco-accent-text" /> Zoom
            </span>
            <span className="font-mono text-[11px]">{Math.round(side.zoom * 100)}%</span>
          </div>
          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            disabled={!side.dataUrl}
            value={side.zoom}
            onChange={(e) => onChange({ ...side, zoom: parseFloat(e.target.value) })}
            className="w-full cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            Rotación
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!side.dataUrl}
              onClick={() =>
                onChange({ ...side, rotationDeg: (side.rotationDeg + 270) % 360 })
              }
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" /> -90°
            </button>
            <button
              type="button"
              disabled={!side.dataUrl}
              onClick={() =>
                onChange({ ...side, rotationDeg: (side.rotationDeg + 90) % 360 })
              }
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer disabled:opacity-40"
            >
              <RotateCw className="w-3.5 h-3.5" /> +90°
            </button>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[var(--layco-border)]">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-zinc-300">
                <SunMedium className="w-3.5 h-3.5 layco-accent-text" /> Brillo
              </span>
              <span className="font-mono text-[11px]">{side.brightness}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={145}
              value={side.brightness}
              disabled={!side.dataUrl}
              onChange={(e) =>
                onChange({ ...side, brightness: parseInt(e.target.value, 10) })
              }
              className="w-full cursor-pointer"
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-zinc-300">
                Contraste
              </span>
              <span className="font-mono text-[11px]">{side.contrast}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={160}
              value={side.contrast}
              disabled={!side.dataUrl}
              onChange={(e) =>
                onChange({ ...side, contrast: parseInt(e.target.value, 10) })
              }
              className="w-full cursor-pointer"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
          Arrastra la imagen directamente dentro del recuadro para acomodarla al ras de los bordes.
        </p>
      </aside>
    </div>
  );
};

interface IdPhotoPrintModalProps {
  onCancel: () => void;
  onConfirm: (projectName: string, pages: PageDocument[]) => void;
}

export const IdPhotoPrintModal: React.FC<IdPhotoPrintModalProps> = ({
  onCancel,
  onConfirm,
}) => {
  const [isClosing, setIsClosing] = useState(false);
  const requestCancel = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => onCancel(), 190);
  };
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [front, setFront] = useState<IdSideState>(EMPTY_SIDE);
  const [back, setBack] = useState<IdSideState>(EMPTY_SIDE);
  const [paperPreset, setPaperPreset] = useState<PaperPresetId>('A4');
  const [scalePercent, setScalePercent] = useState<number>(100);
  const [layout, setLayout] = useState<'vertical' | 'side-by-side'>('vertical');
  const [pairs, setPairs] = useState<1 | 2 | 4>(1);
  const [showCutLines, setShowCutLines] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [busy, setBusy] = useState(false);

  const [frontPreviewUrl, setFrontPreviewUrl] = useState<string | null>(null);
  const [backPreviewUrl, setBackPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 3) return;
    let active = true;
    void (async () => {
      if (front.dataUrl) {
        const res = await renderCroppedIdSideToDataUrl(front, 640, 404);
        if (active) setFrontPreviewUrl(res.dataUrl);
      } else {
        setFrontPreviewUrl(null);
      }
      if (back.dataUrl) {
        const res = await renderCroppedIdSideToDataUrl(back, 640, 404);
        if (active) setBackPreviewUrl(res.dataUrl);
      } else {
        setBackPreviewUrl(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [step, front, back]);

  const cardWMm = Number(((BASE_ID_W_MM * scalePercent) / 100).toFixed(2));
  const cardHMm = Number(((BASE_ID_H_MM * scalePercent) / 100).toFixed(2));

  const buildSheet = (frontAssetId?: string, backAssetId?: string): PageDocument => {
    const page = createDefaultPage(1, {
      preset: paperPreset,
      orientation: 'vertical',
      marginMm: 12,
      spacingMm: 6,
    });
    page.title = 'Foto de Identidad (Frente y Reverso)';
    const w = page.widthMm;
    const h = page.heightMm;
    const elements: PageElement[] = [];

    const gapX = 10;
    const gapY = 12;
    const pairCount = layout === 'side-by-side' && cardWMm * 2 + gapX > w - 16 ? 1 : pairs;

    const addSideElement = (
      sideKey: 'front' | 'back',
      cx: number,
      cy: number,
      assetId?: string
    ) => {
      const label = sideKey === 'front' ? 'FRENTE' : 'REVERSO';
      if (showCutLines) {
        elements.push({
          id: crypto.randomUUID(),
          kind: 'shape',
          name: `Guía corte ${label}`,
          shapeType: 'rounded-rect',
          centerXMm: cx,
          centerYMm: cy,
          widthMm: Number((cardWMm + 2).toFixed(2)),
          heightMm: Number((cardHMm + 2).toFixed(2)),
          cornerRadiusMm: 3,
          angle: 0,
          opacity: 1,
          visible: true,
          fill: { type: 'none', color: 'transparent' },
          stroke: {
            enabled: true,
            color: '#94A3B8',
            widthMm: 0.3,
            style: 'dashed',
            lineCap: 'round',
          },
        } as PageShapeElement);
      }

      if (assetId) {
        elements.push({
          id: crypto.randomUUID(),
          kind: 'image',
          name: `Identificación ${label}`,
          assetId,
          centerXMm: cx,
          centerYMm: cy,
          widthMm: cardWMm,
          heightMm: cardHMm,
          angle: 0,
          opacity: 1,
          visible: true,
          naturalWidthPx: 1011,
          naturalHeightPx: 638,
          lockAspectRatio: true,
          cornerRadiusMm: 2.5,
          wrapMode: 'in-front',
          anchorMode: 'fixed-page',
        } as PageImageElement);
      } else {
        elements.push({
          id: crypto.randomUUID(),
          kind: 'shape',
          name: `Espacio ${label}`,
          shapeType: 'rounded-rect',
          centerXMm: cx,
          centerYMm: cy,
          widthMm: cardWMm,
          heightMm: cardHMm,
          cornerRadiusMm: 2.5,
          angle: 0,
          opacity: 1,
          visible: true,
          fill: { type: 'solid', color: '#F1F5F9' },
          stroke: { enabled: true, color: '#64748B', widthMm: 0.4, style: 'dashed' },
        } as PageShapeElement);
      }

      if (showLabels) {
        elements.push({
          id: crypto.randomUUID(),
          kind: 'text',
          name: `Etiqueta ${label}`,
          centerXMm: cx,
          centerYMm: cy - cardHMm / 2 - 4,
          widthMm: cardWMm,
          heightMm: 6,
          angle: 0,
          opacity: 1,
          visible: true,
          paddingMm: 0.5,
          verticalAlign: 'middle',
          html: `<p style="text-align:center"><span style="color:#475569;font-size:8pt;font-weight:700;letter-spacing:1px">${label} (${cardWMm.toFixed(1)} × ${cardHMm.toFixed(1)} mm)</span></p>`,
        } as PageTextElement);
      }
    };

    if (layout === 'side-by-side') {
      const effectiveW = cardWMm * 2 + gapX;
      const startX = (w - effectiveW) / 2 + cardWMm / 2;
      const totalH = pairCount * cardHMm + (pairCount - 1) * gapY;
      const startY = Math.max(cardHMm / 2 + 12, (h - totalH) / 2 + cardHMm / 2);
      for (let i = 0; i < pairCount; i++) {
        const y = startY + i * (cardHMm + gapY);
        if (y + cardHMm / 2 > h - 8) break;
        addSideElement('front', startX, y, frontAssetId);
        addSideElement('back', startX + cardWMm + gapX, y, backAssetId);
      }
    } else {
      const totalItems = pairCount * 2;
      const totalH = totalItems * cardHMm + (totalItems - 1) * gapY;
      const cols = totalH > h - 22 && cardWMm * 2 + gapX <= w - 16 ? 2 : 1;
      const rowsPerCol = Math.ceil(pairCount / cols);
      const colSpanW = cols === 2 ? cardWMm * 2 + gapX : cardWMm;
      const startX = (w - colSpanW) / 2 + cardWMm / 2;
      const colH = rowsPerCol * (cardHMm * 2 + gapY) - gapY;
      const startY = Math.max(cardHMm / 2 + 12, (h - colH) / 2 + cardHMm / 2);

      for (let i = 0; i < pairCount; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = startX + col * (cardWMm + gapX);
        const yFront = startY + row * (cardHMm * 2 + gapY * 2);
        const yBack = yFront + cardHMm + gapY;
        if (yBack + cardHMm / 2 > h - 6) break;
        addSideElement('front', cx, yFront, frontAssetId);
        addSideElement('back', cx, yBack, backAssetId);
      }
    }

    page.elements = elements;
    return page;
  };

  const previewPage = useMemo(
    () =>
      buildSheet(
        frontPreviewUrl ? 'preview-front' : undefined,
        backPreviewUrl ? 'preview-back' : undefined
      ),
    [
      paperPreset,
      scalePercent,
      layout,
      pairs,
      showCutLines,
      showLabels,
      frontPreviewUrl,
      backPreviewUrl,
    ]
  );

  const previewAssets = useMemo(() => {
    const map: Record<string, string> = {};
    if (frontPreviewUrl) map['preview-front'] = frontPreviewUrl;
    if (backPreviewUrl) map['preview-back'] = backPreviewUrl;
    return map;
  }, [frontPreviewUrl, backPreviewUrl]);

  const handleConfirm = async () => {
    try {
      setBusy(true);
      let frontAssetId: string | undefined;
      let backAssetId: string | undefined;

      if (front.dataUrl) {
        const renderedFront = await renderCroppedIdSideToDataUrl(front);
        const frontId = crypto.randomUUID();
        await saveImageAsset({
          id: frontId,
          name: 'ID Frente recortado.png',
          mimeType: 'image/png',
          widthPx: renderedFront.widthPx,
          heightPx: renderedFront.heightPx,
          sizeBytes: renderedFront.blob.size || 0,
          blob: renderedFront.blob,
          createdAt: Date.now(),
        });
        frontAssetId = frontId;
      }

      if (back.dataUrl) {
        const renderedBack = await renderCroppedIdSideToDataUrl(back);
        const backId = crypto.randomUUID();
        await saveImageAsset({
          id: backId,
          name: 'ID Reverso recortado.png',
          mimeType: 'image/png',
          widthPx: renderedBack.widthPx,
          heightPx: renderedBack.heightPx,
          sizeBytes: renderedBack.blob.size || 0,
          blob: renderedBack.blob,
          createdAt: Date.now(),
        });
        backAssetId = backId;
      }

      const sheet = buildSheet(frontAssetId, backAssetId);
      onConfirm('Foto de Identidad (Frente y Reverso)', [sheet]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[130] bg-black/72 backdrop-blur-sm flex items-center justify-center p-4 ${
        isClosing ? 'layco-modal-backdrop-out' : 'layco-modal-backdrop'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) requestCancel();
      }}
    >
      <div
        className={`w-full max-w-5xl max-h-[92vh] flex flex-col layco-panel border rounded-2xl shadow-2xl overflow-hidden ${
          isClosing ? 'layco-modal-panel-out' : 'layco-modal-panel'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="layco-header-grad border-b px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl layco-accent-btn flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Foto de Identidad · Frente y Reverso
              </h2>
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Recorta y acomoda ambas caras al mismo tamaño físico exacto listas para imprimir.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={requestCancel}
            className="w-8 h-8 rounded-xl layco-neutral-btn flex items-center justify-center cursor-pointer"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-6 py-2.5 border-b border-[var(--layco-border)] flex flex-wrap items-center gap-2 shrink-0">
          {(
            [
              { n: 1, label: '1. Frente' },
              { n: 2, label: '2. Reverso' },
              { n: 3, label: '3. Tamaño y Hoja' },
            ] as const
          ).map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                step === s.n ? 'layco-pill-active' : 'layco-neutral-btn'
              }`}
            >
              {s.label}
            </button>
          ))}
          <span className="ml-auto font-mono text-[11px] px-2.5 py-1 rounded-lg layco-neutral-btn">
            {cardWMm.toFixed(1)} × {cardHMm.toFixed(1)} mm (ambas caras)
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 && (
            <CropEditorPanel
              title="Paso 1: Sube el FRENTE de la identificación"
              subtitle="Encuadra la parte delantera dentro del marco. Puedes arrastrar, hacer zoom, rotar y ajustar brillo/contraste."
              side={front}
              onChange={setFront}
            />
          )}

          {step === 2 && (
            <CropEditorPanel
              title="Paso 2: Sube el REVERSO de la identificación"
              subtitle="Encuadra la parte trasera. Se imprimirá con el mismo tamaño exacto que el frente."
              side={back}
              onChange={setBack}
            />
          )}

          {step === 3 && (
            <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
              <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-200/60 dark:bg-[#06060A] border border-[var(--layco-border)]">
                <div className="shadow-xl border border-slate-300 dark:border-[#2C2C3E] bg-white overflow-hidden">
                  <PageSheetRenderer
                    page={previewPage}
                    widthPx={290}
                    heightPx={Math.round(
                      (290 * previewPage.heightMm) / Math.max(1, previewPage.widthMm)
                    )}
                    assetUrlsOverride={previewAssets}
                    showMarginGuides={false}
                  />
                </div>
              </div>

              <aside className="layco-card-grad border rounded-2xl p-4 space-y-4">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Tamaño de hoja
                  </span>
                  <select
                    value={paperPreset}
                    onChange={(e) => setPaperPreset(e.target.value as PaperPresetId)}
                    className="w-full h-9 px-3 rounded-xl layco-neutral-btn text-xs font-medium"
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="Carta">Carta (215.9 × 279.4 mm)</option>
                  </select>
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">
                      Tamaño de impresión (igual para ambas)
                    </span>
                    <span className="font-mono text-[11px]">{scalePercent}%</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[100, 125, 150].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setScalePercent(pct)}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          scalePercent === pct ? 'layco-pill-active' : 'layco-neutral-btn'
                        }`}
                      >
                        {pct === 100 ? '100% Real' : `${pct}%`}
                      </button>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={200}
                    step={5}
                    value={scalePercent}
                    onChange={(e) => setScalePercent(parseInt(e.target.value, 10))}
                    className="w-full cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Disposición en la hoja
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLayout('vertical')}
                      className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                        layout === 'vertical' ? 'layco-pill-active' : 'layco-neutral-btn'
                      }`}
                    >
                      Vertical
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayout('side-by-side')}
                      className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                        layout === 'side-by-side' ? 'layco-pill-active' : 'layco-neutral-btn'
                      }`}
                    >
                      Lado a lado
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Copias por hoja
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([1, 2, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setPairs(cnt)}
                        className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          pairs === cnt ? 'layco-pill-active' : 'layco-neutral-btn'
                        }`}
                      >
                        {cnt} {cnt === 1 ? 'par' : 'pares'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--layco-border)]">
                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Guías de corte punteadas</span>
                    <input
                      type="checkbox"
                      checked={showCutLines}
                      onChange={(e) => setShowCutLines(e.target.checked)}
                      className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Mostrar etiquetas Frente/Reverso</span>
                    <input
                      type="checkbox"
                      checked={showLabels}
                      onChange={(e) => setShowLabels(e.target.checked)}
                      className="w-4 h-4 accent-[var(--layco-accent)] cursor-pointer"
                    />
                  </label>
                </div>
              </aside>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="layco-header-grad border-t px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={step === 1 ? requestCancel : () => setStep((s) => (s - 1) as 1 | 2 | 3)}
            className="px-4 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
          >
            {step === 1 ? 'Cancelar' : 'Anterior'}
          </button>

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {step === 1 ? 'Continuar al Reverso' : 'Elegir tamaño e imprimir'}
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Printer className="w-4 h-4" />
                )}
                Crear hoja lista para imprimir
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
