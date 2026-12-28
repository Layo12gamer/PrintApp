import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CopyPlus,
  Loader2,
  Maximize2,
  MousePointerClick,
  RotateCcw,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { getAssetObjectUrl } from '../lib/imageUtils';
import type { PageImageElement } from '../types/print';

interface RegionPct {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

interface ImageAiModifierModalProps {
  open: boolean;
  element: PageImageElement | null;
  accentColor: string;
  onClose: () => void;
  initialPrompt?: string;
  onApplyModified: (
    elementId: string,
    newDataUrl: string,
    mode: 'replace' | 'insert-copy'
  ) => Promise<void> | void;
}

const QUICK_PROMPTS = [
  'Cambia el texto a "Mi Casa es roja"',
  'Cambia el icono por una estrella azul minimalista',
  'Elimina el texto dentro de la zona seleccionada',
  'Mejora la nitidez e iluminación de esta zona',
];

async function blobUrlToDataUrl(url: string): Promise<{ dataUrl: string; mimeType: string }> {
  const resp = await fetch(url);
  const blob = await resp.blob();
  const mimeType = blob.type || 'image/png';
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(blob);
  });
  return { dataUrl, mimeType };
}

export const ImageAiModifierModal: React.FC<ImageAiModifierModalProps> = ({
  open,
  element,
  accentColor,
  onClose,
  onApplyModified,
  initialPrompt,
}) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [region, setRegion] = useState<RegionPct | null>(null);
  const [fullImageMode, setFullImageMode] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState<'after' | 'before'>('after');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ xPct: number; yPct: number } | null>(null);

  useEffect(() => {
    if (!open || !element) {
      setSourceUrl(null);
      setRegion(null);
      setResultUrl(null);
      setError(null);
      setPrompt(initialPrompt || '');
      setFullImageMode(false);
      return;
    }
    let mounted = true;
    void getAssetObjectUrl(element.assetId).then((url) => {
      if (mounted) setSourceUrl(url || null);
    });
    return () => {
      mounted = false;
    };
  }, [open, element, initialPrompt]);

  if (!open || !element) return null;

  const toPctPoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return { xPct: 0, yPct: 0 };
    const rect = el.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return { xPct, yPct };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (fullImageMode || resultUrl || busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toPctPoint(e);
    dragStartRef.current = pt;
    setRegion({ xPct: pt.xPct, yPct: pt.yPct, wPct: 0, hPct: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || fullImageMode || resultUrl) return;
    const pt = toPctPoint(e);
    const start = dragStartRef.current;
    setRegion({
      xPct: Math.min(start.xPct, pt.xPct),
      yPct: Math.min(start.yPct, pt.yPct),
      wPct: Math.abs(pt.xPct - start.xPct),
      hPct: Math.abs(pt.yPct - start.yPct),
    });
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    if (region && (region.wPct < 2 || region.hPct < 2)) {
      setRegion(null);
    }
  };

  const handleGenerate = async () => {
    if (!sourceUrl || !prompt.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { dataUrl, mimeType } = await blobUrlToDataUrl(sourceUrl);
      const resp = await fetch('/api/helper/image-modify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Image: dataUrl,
          mimeType,
          prompt: prompt.trim(),
          region: fullImageMode ? null : region,
        }),
      });
      const data = (await resp.json()) as { imageUrl?: string; error?: string };
      if (!resp.ok || !data.imageUrl) {
        throw new Error(data.error || 'No se pudo modificar la imagen con IA.');
      }
      setResultUrl(data.imageUrl);
      setShowCompare('after');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al comunicarse con el modificador de IA.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] rounded-2xl border border-[var(--layco-border)] layco-panel shadow-2xl flex flex-col overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--layco-border)] layco-header-grad flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Modificar imagen con IA · {element.name}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Selecciona una zona arrastrando sobre la imagen o aplica el cambio a toda la imagen
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="p-1.5 rounded-lg layco-neutral-btn cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 min-h-0">
          {/* Interactive image canvas */}
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFullImageMode(false);
                  }}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
                    !fullImageMode
                      ? 'layco-pill-active font-semibold'
                      : 'border-[var(--layco-border)] text-slate-600 dark:text-zinc-300'
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  <span>Selector de zona</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFullImageMode(true);
                    setRegion(null);
                  }}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
                    fullImageMode
                      ? 'layco-pill-active font-semibold'
                      : 'border-[var(--layco-border)] text-slate-600 dark:text-zinc-300'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Toda la imagen</span>
                </button>
                {region && !fullImageMode && !resultUrl && (
                  <button
                    type="button"
                    onClick={() => setRegion(null)}
                    className="h-7 px-2 rounded-lg text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Limpiar zona</span>
                  </button>
                )}
              </div>

              {resultUrl && (
                <div className="flex items-center gap-1 p-0.5 rounded-lg border border-[var(--layco-border)]">
                  <button
                    type="button"
                    onClick={() => setShowCompare('before')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                      showCompare === 'before' ? 'layco-accent-btn' : 'text-slate-500'
                    }`}
                  >
                    Original
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCompare('after')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                      showCompare === 'after' ? 'layco-accent-btn' : 'text-slate-500'
                    }`}
                  >
                    Resultado IA
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-[280px] rounded-xl border border-[var(--layco-border)] bg-slate-100/80 dark:bg-[#09090D] flex items-center justify-center p-3 overflow-hidden select-none">
              {!sourceUrl ? (
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              ) : (
                <div
                  ref={containerRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  className={`relative inline-block max-w-full max-h-[58vh] leading-none ${
                    !fullImageMode && !resultUrl ? 'cursor-crosshair' : ''
                  }`}
                >
                  <img
                    src={resultUrl && showCompare === 'after' ? resultUrl : sourceUrl}
                    alt={element.name}
                    draggable={false}
                    className="max-w-full max-h-[56vh] object-contain rounded-lg select-none"
                  />
                  {!fullImageMode && !resultUrl && region && (
                    <div
                      className="absolute border-2 rounded-md pointer-events-none shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]"
                      style={{
                        left: `${region.xPct}%`,
                        top: `${region.yPct}%`,
                        width: `${region.wPct}%`,
                        height: `${region.hPct}%`,
                        borderColor: accentColor,
                      }}
                    >
                      <span
                        className="absolute -top-5 left-0 px-1.5 py-0.5 rounded text-[9px] font-bold text-white whitespace-nowrap"
                        style={{ backgroundColor: accentColor }}
                      >
                        Zona IA ({Math.round(region.wPct)}% × {Math.round(region.hPct)}%)
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Prompt & Controls */}
          <div className="flex flex-col gap-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-zinc-100">
                ¿Qué quieres cambiar?
              </label>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder='Ej. Cambia el texto a "Mi Casa es roja" o reemplaza el icono por una estrella azul'
                className="w-full rounded-xl border border-[var(--layco-border)] bg-white dark:bg-[#12121A] px-3 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)] resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Ejemplos rápidos
              </span>
              <div className="flex flex-col gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setPrompt(q)}
                    className="text-left px-2.5 py-1.5 rounded-lg border border-[var(--layco-border)] bg-slate-50/70 dark:bg-[#14141C] hover:border-[var(--layco-accent)] text-[11px] text-slate-700 dark:text-zinc-200 cursor-pointer transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[11px] rounded-xl border border-[var(--layco-border)] bg-slate-50/60 dark:bg-[#12121A] px-3 py-2 text-slate-600 dark:text-zinc-300">
              {fullImageMode
                ? 'Modo: se editará toda la imagen respetando el estilo original.'
                : region
                  ? `Zona activa: X ${Math.round(region.xPct)}%, Y ${Math.round(region.yPct)}% (${Math.round(region.wPct)}% × ${Math.round(region.hPct)}%).`
                  : 'Arrastra sobre la imagen para marcar un texto, icono o zona exacta.'}
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-2.5">
                {error}
              </p>
            )}

            <div className="mt-auto space-y-2 pt-2">
              <button
                type="button"
                disabled={busy || !prompt.trim() || !sourceUrl}
                onClick={() => void handleGenerate()}
                className="w-full h-10 rounded-xl layco-accent-btn text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                <span>
                  {busy
                    ? 'Modificando zona con IA...'
                    : resultUrl
                      ? 'Volver a generar'
                      : 'Modificar con IA'}
                </span>
              </button>

              {resultUrl && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void onApplyModified(element.id, resultUrl, 'replace')}
                    className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Reemplazar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onApplyModified(element.id, resultUrl, 'insert-copy')}
                    className="h-9 rounded-xl layco-neutral-btn text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CopyPlus className="w-3.5 h-3.5" />
                    <span>Como copia</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
