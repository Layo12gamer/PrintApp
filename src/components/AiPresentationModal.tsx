import React, { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { SLIDE_16_9_MM, SLIDE_THEME_PALETTES } from '../lib/motionEngine';
import type { PageDocument, PageElement, SlideThemePalette } from '../types/print';

interface AiPresentationModalProps {
  onGenerated: (title: string, slides: PageDocument[], palette: SlideThemePalette) => void;
  onClose: () => void;
}

export const AiPresentationModal: React.FC<AiPresentationModalProps> = ({
  onGenerated,
  onClose,
}) => {
  const [prompt, setPrompt] = useState('');
  const [slideCount, setSlideCount] = useState(6);
  const [styleHint, setStyleHint] = useState('editorial');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/helper/presentation-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), slideCount, styleHint }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'No se pudo generar la presentación.');
      }

      const pal =
        SLIDE_THEME_PALETTES.find((p) => p.id === data.paletteId) ??
        SLIDE_THEME_PALETTES[0];
      const W = SLIDE_16_9_MM.widthMm;
      const H = SLIDE_16_9_MM.heightMm;

      const slides: PageDocument[] = (data.slides as Array<Record<string, any>>).map((s, idx) => {
        const els: PageElement[] = [
          {
            id: crypto.randomUUID(),
            motionKey: 'accent-bar',
            kind: 'shape',
            name: 'Acento',
            shapeType: 'rect',
            centerXMm: 36,
            centerYMm: s.layout === 'title' ? 54 : 20,
            widthMm: 24,
            heightMm: 2.8,
            angle: 0,
            opacity: 1,
            visible: true,
            fill: { type: 'solid', color: pal.accent },
            stroke: { enabled: false, color: pal.accent, widthMm: 0, style: 'solid' },
          },
          {
            id: crypto.randomUUID(),
            motionKey: 'hero-title',
            kind: 'text',
            name: 'Título',
            centerXMm: 169,
            centerYMm: s.layout === 'title' ? 84 : 38,
            widthMm: 290,
            heightMm: s.layout === 'title' ? 42 : 22,
            angle: 0,
            opacity: 1,
            visible: true,
            paddingMm: 0,
            html: `<p style="margin:0;font-family:${pal.displayFont};font-size:${s.layout === 'title' ? 38 : 26}pt;font-weight:800;color:${pal.ink};">${String(s.title || `Diapositiva ${idx + 1}`)}</p>`,
            animations: [{ id: `a-${idx}`, category: 'entrance', effect: 'slideInUp', startMs: 120, durationMs: 600, easing: { name: 'expoOut' }, trigger: 'withPrevious' }],
          },
        ];

        if (s.subtitle) {
          els.push({
            id: crypto.randomUUID(),
            motionKey: 'hero-sub',
            kind: 'text',
            name: 'Subtítulo',
            centerXMm: 169,
            centerYMm: s.layout === 'title' ? 118 : 54,
            widthMm: 280,
            heightMm: 18,
            angle: 0,
            opacity: 1,
            visible: true,
            paddingMm: 0,
            html: `<p style="margin:0;font-family:${pal.bodyFont};font-size:14pt;color:${pal.muted};">${String(s.subtitle)}</p>`,
          });
        }

        if (s.layout === 'kpi' && Array.isArray(s.kpis) && s.kpis.length > 0) {
          const items = s.kpis.slice(0, 3);
          const cw = (W - 48 - 16) / items.length;
          items.forEach((k: any, ki: number) => {
            const x = 24 + ki * (cw + 8);
            els.push({
              id: crypto.randomUUID(),
              kind: 'shape',
              name: `Tarjeta KPI ${ki + 1}`,
              shapeType: 'rounded-rect',
              centerXMm: x + cw / 2,
              centerYMm: 112,
              widthMm: cw,
              heightMm: 78,
              angle: 0,
              opacity: 1,
              visible: true,
              cornerRadiusMm: 3,
              fill: { type: 'solid', color: pal.surface },
              stroke: { enabled: true, color: pal.isDark ? '#2A3346' : '#E2E8F0', widthMm: 0.35, style: 'solid' },
            });
            els.push({
              id: crypto.randomUUID(),
              kind: 'text',
              name: `Valor KPI ${ki + 1}`,
              centerXMm: x + cw / 2,
              centerYMm: 112,
              widthMm: cw - 16,
              heightMm: 56,
              angle: 0,
              opacity: 1,
              visible: true,
              paddingMm: 0,
              verticalAlign: 'middle',
              html: `<p style="margin:0;font-family:${pal.displayFont};font-size:30pt;font-weight:800;color:${pal.accent};">${String(k.value || '')}</p><p style="margin:4px 0 0 0;font-family:${pal.bodyFont};font-size:12pt;font-weight:700;color:${pal.ink};">${String(k.label || '')}</p><p style="margin:2px 0 0 0;font-family:${pal.bodyFont};font-size:10pt;color:${pal.muted};">${String(k.detail || '')}</p>`,
            });
          });
        } else if (s.layout === 'chart' && s.chart && Array.isArray(s.chart.values)) {
          els.push({
            id: crypto.randomUUID(),
            kind: 'chart',
            name: String(s.chart.title || 'Gráfico'),
            centerXMm: 169,
            centerYMm: 116,
            widthMm: 280,
            heightMm: 102,
            angle: 0,
            opacity: 1,
            visible: true,
            chartKind: s.chart.kind || 'column',
            title: String(s.chart.title || 'Datos'),
            labels: Array.isArray(s.chart.labels) ? s.chart.labels.map(String) : ['A', 'B', 'C'],
            series: [{ id: 's1', name: 'Resultados', color: pal.accent, values: s.chart.values.map(Number) }],
            showGrid: true,
            showValues: true,
            backgroundColor: pal.surface,
            borderColor: pal.isDark ? '#2A3346' : '#E2E8F0',
            textColor: pal.ink,
            accentColor: pal.accent,
            animateProgress: true,
            animations: [{ id: `ac-${idx}`, category: 'entrance', effect: 'fadeIn', startMs: 220, durationMs: 750, easing: { name: 'expoOut' }, trigger: 'withPrevious' }],
          });
        } else if (Array.isArray(s.bullets) && s.bullets.length > 0 && s.layout !== 'title') {
          els.push({
            id: crypto.randomUUID(),
            kind: 'text',
            name: 'Contenido',
            centerXMm: 169,
            centerYMm: 114,
            widthMm: 286,
            heightMm: 86,
            angle: 0,
            opacity: 1,
            visible: true,
            paddingMm: 0,
            html: s.bullets
              .map((b: string) => `<p style="margin:0 0 12px 0;font-family:${pal.bodyFont};font-size:15pt;color:${pal.ink};line-height:1.4;"><span style="color:${pal.accent};font-weight:800;margin-right:8px;">•</span>${String(b)}</p>`)
              .join(''),
            animations: [{ id: `ab-${idx}`, category: 'entrance', effect: 'slideInLeft', startMs: 240, durationMs: 600, easing: { name: 'expoOut' }, trigger: 'withPrevious' }],
          });
        }

        return {
          id: crypto.randomUUID(),
          title: String(s.title || `Diapositiva ${idx + 1}`),
          selectedForPrint: true,
          paperPreset: 'Personalizado',
          orientation: 'horizontal',
          widthMm: W,
          heightMm: H,
          marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
          spacingMm: 4,
          backgroundFill: { type: 'solid', color: pal.background },
          elements: els,
          transition: { type: s.transition || 'morph', durationMs: 650, easing: { name: 'expoOut' }, advanceOnClick: true },
          speakerNotes: String(s.speakerNotes || ''),
          durationSec: 5,
        };
      });

      onGenerated(String(data.title || 'Presentación IA'), slides, pal);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generando la presentación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D0D14] border border-slate-200 dark:border-[#2A293B] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Crear presentación con IA</h3>
          </div>
          <button type="button" disabled={loading} onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#1A1A26] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <textarea
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ej: Crea una presentación ejecutiva de 6 diapositivas sobre energías renovables en Latinoamérica con KPIs, gráfico comparativo y tono moderno..."
          className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#2A293B] bg-slate-50 dark:bg-[#14141D] text-xs focus:outline-none focus:border-blue-500 resize-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">Número de diapositivas</label>
            <input
              type="number"
              min={3}
              max={12}
              value={slideCount}
              onChange={(e) => setSlideCount(Number(e.target.value))}
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2A293B] bg-slate-50 dark:bg-[#14141D] text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">Estilo visual</label>
            <select
              value={styleHint}
              onChange={(e) => setStyleHint(e.target.value)}
              className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-[#2A293B] bg-slate-50 dark:bg-[#14141D] text-xs"
            >
              <option value="editorial">Editorial elegante</option>
              <option value="minimalista">Suizo minimalista</option>
              <option value="oscuro">Cine oscuro</option>
              <option value="tecnologico">Tecnológico moderno</option>
              <option value="calido">Estudio creativo cálido</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading || !prompt.trim()}
          onClick={handleGenerate}
          className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{loading ? 'Generando diapositivas...' : 'Generar presentación editable'}</span>
        </button>
      </div>
    </div>
  );
};
