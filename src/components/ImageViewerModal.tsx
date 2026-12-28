import React, { useEffect, useState } from 'react';
import { Eye, Minus, Plus, RotateCcw, RotateCw, SlidersHorizontal, Sparkles, X, FlipHorizontal2, FlipVertical2 } from 'lucide-react';
import { getAssetObjectUrl } from '../lib/imageUtils';
import type { ImageVisualAdjustments, PageImageElement } from '../types/print';

interface ImageViewerModalProps {
  element: PageImageElement | null;
  onClose: () => void;
  onApplyAdjustments: (elementId: string, adjustments: ImageVisualAdjustments) => void;
  onEditWithAi: (element: PageImageElement) => void;
}
const DEFAULT_ADJUSTMENTS: ImageVisualAdjustments = { brightness: 0, contrast: 0, saturation: 0, temperature: 0, grayscale: false, blackAndWhite: false };

export const ImageViewerModal: React.FC<ImageViewerModalProps> = ({ element, onClose, onApplyAdjustments, onEditWithAi }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [tiltX, setTiltX] = useState(0);
  const [tiltY, setTiltY] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [adjustments, setAdjustments] = useState<ImageVisualAdjustments>(DEFAULT_ADJUSTMENTS);

  useEffect(() => {
    let active = true;
    setSrc(null); setZoom(1); setRotation(0); setTiltX(0); setTiltY(0); setFlipX(false); setFlipY(false);
    setAdjustments(element?.adjustments ?? DEFAULT_ADJUSTMENTS);
    if (element) void getAssetObjectUrl(element.assetId).then((url) => { if (active) setSrc(url || null); });
    return () => { active = false; };
  }, [element?.id, element?.assetId]);

  if (!element) return null;
  const filter = [
    `brightness(${100 + adjustments.brightness}%)`,
    `contrast(${100 + adjustments.contrast}%)`,
    `saturate(${adjustments.grayscale ? 0 : 100 + adjustments.saturation}%)`,
    adjustments.blackAndWhite ? 'grayscale(1) contrast(1.2)' : '',
    adjustments.temperature > 0 ? `sepia(${Math.min(.45, adjustments.temperature / 220)})` : adjustments.temperature < 0 ? `hue-rotate(${adjustments.temperature * .22}deg)` : '',
  ].filter(Boolean).join(' ');
  const reset = () => { setZoom(1); setRotation(0); setTiltX(0); setTiltY(0); setFlipX(false); setFlipY(false); setAdjustments(DEFAULT_ADJUSTMENTS); };
  const slider = (label: string, key: 'brightness' | 'contrast' | 'saturation' | 'temperature') => (
    <label className="block space-y-1.5" key={key}>
      <span className="flex justify-between text-xs text-slate-600 dark:text-zinc-300">{label}<span className="font-mono">{adjustments[key]}</span></span>
      <input type="range" min={-100} max={100} value={adjustments[key]} onChange={(e) => setAdjustments((v) => ({ ...v, [key]: Number(e.target.value) }))} className="w-full accent-violet-600"/>
    </label>
  );

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 md:p-6">
      <section className="w-full max-w-[1500px] h-[min(92vh,980px)] bg-white dark:bg-[#101015] border border-slate-200 dark:border-[#30303a] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        <header className="h-14 shrink-0 px-4 border-b border-slate-200 dark:border-[#30303a] flex items-center justify-between gap-3">
          <div className="min-w-0"><h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">{element.name || 'Vista de imagen'}</h2><p className="text-[10px] text-slate-500">Vista ampliada · lupa · perspectiva 3D · ajustes</p></div>
          <div className="flex items-center gap-1">
            <button type="button" title="Alejar" onClick={() => setZoom((v) => Math.max(.2, Number((v - .1).toFixed(2))))} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#252530]"><Minus className="w-4 h-4"/></button>
            <span className="w-12 text-center text-xs font-mono text-slate-500">{Math.round(zoom * 100)}%</span>
            <button type="button" title="Acercar" onClick={() => setZoom((v) => Math.min(5, Number((v + .1).toFixed(2))))} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#252530]"><Plus className="w-4 h-4"/></button>
            <button type="button" title="Restablecer vista" onClick={reset} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#252530]"><RotateCcw className="w-4 h-4"/></button>
            <button type="button" title="Cerrar" onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#252530]"><X className="w-4 h-4"/></button>
          </div>
        </header>
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px]">
          <main
            onWheel={(e) => {
              if (!e.ctrlKey && !e.metaKey) return;
              e.preventDefault();
              setZoom((v) => Math.max(0.2, Math.min(5, Number((v + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2)))));
            }}
            className="min-h-[320px] overflow-auto bg-[#17171d] relative flex items-center justify-center p-8"
            title="Usa Ctrl + rueda del ratón para ampliar o reducir"
          >
            {!src ? <div className="text-sm text-zinc-400">Cargando imagen...</div> : (
              <div className="relative flex items-center justify-center min-w-full min-h-full" style={{ perspective: '1100px' }}>
                <img src={src} alt={element.name} draggable={false} className="max-w-none max-h-none select-none shadow-2xl" style={{
                  width: `min(72vw, 900px, ${Math.max(220, element.naturalWidthPx)}px)`, maxHeight: '72vh', objectFit: 'contain', filter,
                  transform: `scale(${zoom}) rotate(${rotation}deg) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scaleX(${flipX ? -1 : 1}) scaleY(${flipY ? -1 : 1})`,
                  transformStyle: 'preserve-3d', transition: 'transform 120ms ease, filter 120ms ease',
                }}/>
              </div>
            )}
            <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-xl bg-black/55 border border-white/10 p-1.5 text-white">
              <button type="button" title="Rotar izquierda" onClick={() => setRotation((v) => v - 90)} className="p-2 rounded-lg hover:bg-white/15"><RotateCcw className="w-4 h-4"/></button>
              <button type="button" title="Rotar derecha" onClick={() => setRotation((v) => v + 90)} className="p-2 rounded-lg hover:bg-white/15"><RotateCw className="w-4 h-4"/></button>
              <button type="button" title="Voltear horizontal" onClick={() => setFlipX((v) => !v)} className="p-2 rounded-lg hover:bg-white/15"><FlipHorizontal2 className="w-4 h-4"/></button>
              <button type="button" title="Voltear vertical" onClick={() => setFlipY((v) => !v)} className="p-2 rounded-lg hover:bg-white/15"><FlipVertical2 className="w-4 h-4"/></button>
              <span className="mx-1 h-5 w-px bg-white/20"/>
              <button type="button" title="Inclinar perspectiva izquierda" onClick={() => setTiltY((v) => Math.max(-45, v - 5))} className="px-2 py-1 text-[10px] rounded-lg hover:bg-white/15">3D ◀</button>
              <button type="button" title="Inclinar perspectiva derecha" onClick={() => setTiltY((v) => Math.min(45, v + 5))} className="px-2 py-1 text-[10px] rounded-lg hover:bg-white/15">▶</button>
              <button type="button" title="Inclinar vertical" onClick={() => setTiltX((v) => Math.max(-35, Math.min(35, v + 5)))} className="px-2 py-1 text-[10px] rounded-lg hover:bg-white/15">↕</button>
              <Eye className="w-4 h-4 mx-1 opacity-70"/>
            </div>
          </main>
          <aside className="border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-[#30303a] overflow-y-auto p-4 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-zinc-100"><SlidersHorizontal className="w-4 h-4"/> Ajustes de imagen</div>
            {slider('Brillo', 'brightness')}{slider('Contraste', 'contrast')}{slider('Saturación', 'saturation')}{slider('Temperatura', 'temperature')}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300"><input type="checkbox" checked={adjustments.grayscale} onChange={(e) => setAdjustments((v) => ({ ...v, grayscale: e.target.checked }))}/> Blanco y negro</label>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300"><input type="checkbox" checked={adjustments.blackAndWhite} onChange={(e) => setAdjustments((v) => ({ ...v, blackAndWhite: e.target.checked }))}/> Alto contraste monocromo</label>
            </div>
            <div className="pt-3 border-t border-slate-200 dark:border-[#30303a] space-y-2">
              <button type="button" onClick={() => onApplyAdjustments(element.id, adjustments)} className="w-full h-9 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold">Aplicar ajustes a la imagen</button>
              <button type="button" onClick={() => onEditWithAi(element)} className="w-full h-9 rounded-lg border border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/30 text-xs font-semibold flex items-center justify-center gap-2"><Sparkles className="w-4 h-4"/> Quitar fondo / editar con IA</button>
              <p className="text-[10px] leading-relaxed text-slate-500">El zoom, giro y perspectiva solo cambian la vista. Los ajustes se aplican al elemento. Para quitar el fondo se abre el editor IA, donde puedes solicitar que conserve el sujeto y elimine el fondo.</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};
