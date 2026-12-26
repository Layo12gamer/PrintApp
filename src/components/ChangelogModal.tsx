import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowBigDown,
  ArrowBigUp,
  BookOpen,
  Calculator,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  Layers,
  LogIn,
  LogOut,
  Palette,
  Play,
  Printer,
  Quote,
  Search,
  Sparkles,
  Table2,
  User,
  X,
} from 'lucide-react';
import {
  CREATOR_PROFILE,
  LAYO_SOCIAL_POSTS,
  PHILOSOPHY_PILLARS,
  PRINT_APP_LINKS,
  UX_PILLARS,
  WIKI_MAJOR_ERAS,
  WIKI_MODULE_MATRIX,
  WIKI_RELEASES,
  getReleaseMajorEra,
  type WikiChangeCategory,
  type WikiDemoId,
  type WikiMajorEraId,
} from '../lib/changelogWikiData';
import {
  castChangelogVote,
  loadUserVotes,
  signInWithGoogle,
  signOutGoogle,
  subscribeChangelogVoteCounts,
  subscribeToAuth,
  type ChangelogVoteCounts,
  type VoteChoice,
} from '../lib/firebase';

interface ChangelogModalProps {
  onClose: () => void;
}

type CategoryFilter = 'all' | WikiChangeCategory;
type MainTab = 'app' | 'layo' | 'actualizaciones';

const LAYCO_LOGO_URL = '/assets/aistudio/laycologo_aec6c855.png';
const CREATOR_AVATAR_URL = '/assets/aistudio/image_852297c1.png';
const CREATOR_SERVICE_ART_URL = '/assets/aistudio/image_32c65b58.png';
const HERO_BANNER_URL = '/assets/aistudio/image_7d02018a.png';

const CATEGORY_LABELS: Record<WikiChangeCategory, string> = {
  added: 'Novedad',
  improved: 'Mejora',
  fixed: 'Corrección',
};

const CATEGORY_STYLES: Record<WikiChangeCategory, string> = {
  added: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  improved: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  fixed: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
};

function VoteRail({
  itemId,
  seedUpVotes,
  counts,
  userVote,
  busy,
  onVote,
  orientation = 'vertical',
}: {
  itemId: string;
  seedUpVotes: number;
  counts?: ChangelogVoteCounts;
  userVote: VoteChoice;
  busy: boolean;
  onVote: (itemId: string, vote: 1 | -1) => void;
  orientation?: 'vertical' | 'horizontal';
}) {
  const up = seedUpVotes + (counts?.upVotes ?? 0);
  const down = counts?.downVotes ?? 0;
  const score = up - down;

  return (
    <div
      className={
        orientation === 'vertical'
          ? 'flex flex-col items-center gap-0.5 pt-0.5 shrink-0 w-10 select-none'
          : 'inline-flex items-center gap-1 rounded-lg border border-[var(--layco-border)] bg-black/[0.03] dark:bg-white/[0.04] px-1.5 py-0.5 select-none'
      }
    >
      <button
        type="button"
        disabled={busy}
        onClick={() => onVote(itemId, 1)}
        title="Me gusta / Voto positivo"
        className={`p-1 rounded-lg transition cursor-pointer disabled:opacity-50 ${
          userVote === 1
            ? 'layco-accent-btn shadow-sm'
            : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
        }`}
      >
        <ArrowBigUp className={`w-4 h-4 ${userVote === 1 ? 'fill-current' : ''}`} />
      </button>
      <span
        className={`text-[11px] font-mono font-bold tabular-nums leading-none ${
          userVote === 1
            ? 'layco-accent-text'
            : userVote === -1
              ? 'text-rose-500 dark:text-rose-400'
              : 'text-slate-700 dark:text-zinc-200'
        }`}
      >
        {score}
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={() => onVote(itemId, -1)}
        title="Voto negativo"
        className={`p-1 rounded-lg transition cursor-pointer disabled:opacity-50 ${
          userVote === -1
            ? 'bg-rose-500/20 text-rose-500 dark:text-rose-400'
            : 'text-slate-500 dark:text-zinc-400 hover:text-rose-500 dark:hover:text-rose-300 hover:bg-black/5 dark:hover:bg-white/10'
        }`}
      >
        <ArrowBigDown className={`w-4 h-4 ${userVote === -1 ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}

function FeatureDemoStrip({
  type,
}: {
  type: 'print' | 'colors' | 'grid' | 'studio';
}) {
  if (type === 'print') {
    return (
      <div className="rounded-xl layco-card-grad border border-[var(--layco-border)] p-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-12 rounded-lg bg-white p-1.5 shadow-sm border border-slate-200/80 shrink-0 flex flex-col justify-between">
            <div
              className="h-1.5 w-6 rounded-xs"
              style={{ background: 'var(--layco-accent-bg, #6D28D9)' }}
            />
            <div className="h-5 w-full rounded-xs bg-slate-200" />
            <div className="h-1 w-4 rounded-xs bg-slate-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              Lienzo directo &amp; Impresión 1:1
            </p>
            <p className="text-[11px] text-slate-600 dark:text-zinc-400 truncate">
              Recorte directo en hoja · Texto fijo en su página · Papel Carta y A4 exactos
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
          <Printer className="w-3.5 h-3.5" />
          <span>1:1</span>
        </div>
      </div>
    );
  }

  if (type === 'colors') {
    const swatches = [
      'linear-gradient(135deg,#6D28D9,#EC4899)',
      'linear-gradient(135deg,#0EA5E9,#6366F1)',
      'linear-gradient(135deg,#10B981,#06B6D4)',
      'linear-gradient(135deg,#F59E0B,#EF4444)',
      'linear-gradient(135deg,#18181B,#4C1D95)',
    ];
    return (
      <div className="rounded-xl layco-card-grad border border-[var(--layco-border)] p-3.5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          {swatches.map((bg) => (
            <span
              key={bg}
              className="w-7 h-7 rounded-lg border border-black/10 dark:border-white/15 shadow-sm"
              style={{ background: bg }}
            />
          ))}
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">
            Obsidian, Diurno y botones propios
          </p>
          <p className="text-[11px] text-slate-600 dark:text-zinc-400">
            Tu tema personal transforma toda la aplicación
          </p>
        </div>
      </div>
    );
  }

  if (type === 'grid') {
    return (
      <div className="rounded-xl layco-card-grad border border-[var(--layco-border)] p-3.5 flex items-center justify-between gap-4">
        <div className="grid grid-cols-3 gap-1 w-20 shrink-0">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-4 rounded-[3px] border border-[var(--layco-border)]"
              style={{
                background:
                  i === 0
                    ? 'var(--layco-accent-bg, #6D28D9)'
                    : 'rgba(125,125,140,0.14)',
              }}
            />
          ))}
        </div>
        <div className="text-right min-w-0">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">
            Tarjetas CR80 &amp; Plantillas rápidas
          </p>
          <p className="text-[11px] text-slate-600 dark:text-zinc-400">
            Campos y fondo · Imagen sólida · Edición única o grupal
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl layco-card-grad border border-[var(--layco-border)] p-3.5 flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-200 font-medium">
        <Sparkles className="w-4 h-4 layco-accent-text shrink-0" />
        <span>Control · Automatización · Precisión · Libertad creativa</span>
      </div>
      <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">layCO</span>
    </div>
  );
}

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const DEMO_BUTTON_SWATCHES = [
  { name: 'Violeta', c1: '#6D28D9', c2: '#9333EA' },
  { name: 'Amarillo', c1: '#EAB308', c2: '#FACC15' },
  { name: 'Naranja', c1: '#EA580C', c2: '#F97316' },
  { name: 'Esmeralda', c1: '#059669', c2: '#10B981' },
  { name: 'Negro Puro', c1: '#0A0A0D', c2: '#27272A' },
];

const InteractiveWikiLab: React.FC<{
  activeDemo: WikiDemoId;
  onSelectDemo: (id: WikiDemoId) => void;
}> = ({ activeDemo, onSelectDemo }) => {
  // CV gender + Carta vs A4 demo state
  const [cvGender, setCvGender] = useState<'masculino' | 'femenino'>('masculino');
  // Print paper demo state
  const [paper, setPaper] = useState<'Carta' | 'A4' | 'Legal'>('Carta');
  const [orient, setOrient] = useState<'vertical' | 'horizontal'>('vertical');
  const [printColor, setPrintColor] = useState<'color' | 'bw'>('color');
  // Button color demo state
  const [btnIdx, setBtnIdx] = useState(0);
  const [btnGrad, setBtnGrad] = useState(true);
  // Pricing demo state
  const [pColor, setPColor] = useState<'color' | 'bw'>('color');
  const [pImages, setPImages] = useState(2);
  const [pEdits, setPEdits] = useState(1);
  const [pCopies, setPCopies] = useState(2);

  const selectedSwatch = DEMO_BUTTON_SWATCHES[btnIdx] ?? DEMO_BUTTON_SWATCHES[0];
  const avgLum = btnGrad
    ? (hexLuminance(selectedSwatch.c1) + hexLuminance(selectedSwatch.c2)) / 2
    : hexLuminance(selectedSwatch.c1);
  const btnText = avgLum > 0.45 ? '#09090B' : '#FFFFFF';
  const btnBg = btnGrad
    ? `linear-gradient(135deg, ${selectedSwatch.c1}, ${selectedSwatch.c2})`
    : selectedSwatch.c1;

  const baseUnit = pColor === 'color' ? 15 : 10;
  const pts = pImages + pEdits;
  const extraSteps = Math.floor(pts / 2) * 5;
  const perPage = baseUnit + extraSteps;
  const totalQuote = perPage * pCopies;

  const paperDims = {
    Carta: { w: 215.9, h: 279.4, label: '215.9 × 279.4 mm' },
    A4: { w: 210, h: 297, label: '210 × 297 mm' },
    Legal: { w: 215.9, h: 355.6, label: '215.9 × 355.6 mm' },
  }[paper];
  const sheetW = orient === 'vertical' ? paperDims.w : paperDims.h;
  const sheetH = orient === 'vertical' ? paperDims.h : paperDims.w;
  const scale = 88 / Math.max(sheetW, sheetH);

  const tabs: Array<{ id: WikiDemoId; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'cv-gender', label: 'CV Carta y género', icon: FileText },
    { id: 'print-paper', label: 'Papel e impresión', icon: Printer },
    { id: 'buttons', label: 'Color de botones', icon: Palette },
    { id: 'pricing', label: 'Calculadora rápida', icon: Calculator },
  ];

  return (
    <section className="rounded-2xl layco-card-grad border border-[var(--layco-border)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Play className="w-3.5 h-3.5 layco-accent-text" />
            Pruébalo aquí mismo
          </h3>
          <p className="text-[11.5px] text-slate-600 dark:text-zinc-400">
            Experimenta cómo se sienten las funciones principales sin salir de la wiki.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-[var(--layco-border)] flex-wrap">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeDemo === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectDemo(tab.id)}
                className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'layco-accent-btn shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* DEMO 1: CV Gender + Carta vs A4 */}
      {activeDemo === 'cv-gender' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-[var(--layco-border)] w-fit">
              <button
                type="button"
                onClick={() => setCvGender('masculino')}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  cvGender === 'masculino' ? 'layco-accent-btn' : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Masculino
              </button>
              <button
                type="button"
                onClick={() => setCvGender('femenino')}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  cvGender === 'femenino' ? 'layco-accent-btn' : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Femenino
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              Al alternar entre Masculino y Femenino se actualizan automáticamente estado civil, nacionalidad, profesión de ejemplo y etiquetas del formulario. Todos los CVs quedan fijados en tamaño <strong>Carta (215.9 × 279.4 mm)</strong>.
            </p>
            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              <span>Carta: 215.9 × 279.4 mm</span>
              <span aria-hidden="true">·</span>
              <span>A4: 210 × 297 mm</span>
            </div>
          </div>

          <div className="md:col-span-7 flex items-center justify-center gap-5 py-2">
            {/* Live mini Carta CV */}
            <div className="w-[152px] h-[196px] rounded-lg bg-white text-slate-900 shadow-md border border-slate-200 p-3 flex flex-col justify-between relative">
              <div>
                <div className="h-1.5 w-full rounded-xs bg-[#0D67AC] mb-2" />
                <div className="text-[11px] font-bold leading-tight text-slate-900">
                  {cvGender === 'masculino' ? 'Carlos Méndez' : 'Sofía Méndez'}
                </div>
                <div className="text-[9.5px] text-[#0D67AC] font-medium">
                  {cvGender === 'masculino' ? 'Diseñador y técnico' : 'Diseñadora y técnica'}
                </div>
                <div className="mt-2.5 space-y-1 text-[8.5px] text-slate-600">
                  <div>Estado civil: <strong>{cvGender === 'masculino' ? 'Soltero' : 'Soltera'}</strong></div>
                  <div>Nacionalidad: <strong>{cvGender === 'masculino' ? 'Dominicano' : 'Dominicana'}</strong></div>
                  <div>Objetivo: {cvGender === 'masculino' ? 'Comprometido con la calidad.' : 'Comprometida con la calidad.'}</div>
                </div>
              </div>
              <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[8px] font-mono text-slate-500">
                <span>Carta</span>
                <span>216×279 mm</span>
              </div>
            </div>

            {/* Subtle A4 outline comparison */}
            <div className="hidden sm:flex flex-col items-center gap-1.5">
              <div className="w-[116px] h-[164px] rounded-lg border-2 border-dashed border-slate-400/50 dark:border-zinc-500/50 flex items-center justify-center text-center px-2">
                <div className="text-[9.5px] text-slate-500 dark:text-zinc-400 leading-snug">
                  <div className="font-mono font-semibold">Antes: A4</div>
                  <div>Más alta y angosta</div>
                  <div className="mt-1 opacity-75">210 × 297 mm</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEMO 2: Print Paper & Orientation */}
      {activeDemo === 'print-paper' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
          <div className="md:col-span-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['Carta', 'A4', 'Legal'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPaper(p)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    paper === p ? 'layco-accent-btn' : 'layco-neutral-btn'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOrient((o) => (o === 'vertical' ? 'horizontal' : 'vertical'))}
                className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
              >
                Orientación: {orient === 'vertical' ? 'Vertical' : 'Horizontal'}
              </button>
              <button
                type="button"
                onClick={() => setPrintColor((c) => (c === 'color' ? 'bw' : 'color'))}
                className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
              >
                Tinta: {printColor === 'color' ? 'Color' : 'Blanco y negro'}
              </button>
            </div>
            <p className="text-[11.5px] font-mono text-slate-600 dark:text-zinc-300">
              @page seleccionado: <strong>{paper}</strong> · {paperDims.label} · {orient}
            </p>
          </div>
          <div className="md:col-span-6 flex items-center justify-center min-h-[120px]">
            <div
              className="rounded-md bg-white border border-slate-300 shadow-md p-2 flex flex-col justify-between transition-all duration-200"
              style={{
                width: `${Math.round(sheetW * scale)}px`,
                height: `${Math.round(sheetH * scale)}px`,
              }}
            >
              <div
                className="h-2 w-2/3 rounded-xs"
                style={{
                  background:
                    printColor === 'color' ? 'var(--layco-accent-bg, #6D28D9)' : '#3F3F46',
                }}
              />
              <div
                className="flex-1 my-1.5 rounded-xs"
                style={{
                  background:
                    printColor === 'color'
                      ? 'linear-gradient(135deg, rgba(14,165,233,0.35), rgba(168,85,247,0.35))'
                      : 'linear-gradient(135deg, #E4E4E7, #A1A1AA)',
                }}
              />
              <div className="h-1 w-1/2 rounded-xs bg-slate-300" />
            </div>
          </div>
        </div>
      )}

      {/* DEMO 3: Button Color & Auto Contrast */}
      {activeDemo === 'buttons' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
          <div className="md:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {DEMO_BUTTON_SWATCHES.map((sw, idx) => (
                <button
                  key={sw.name}
                  type="button"
                  onClick={() => setBtnIdx(idx)}
                  className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${
                    btnIdx === idx
                      ? 'border-[var(--layco-accent)] bg-black/[0.06] dark:bg-white/[0.1] text-slate-900 dark:text-white'
                      : 'border-[var(--layco-border)] text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{
                      background: btnGrad ? `linear-gradient(135deg, ${sw.c1}, ${sw.c2})` : sw.c1,
                    }}
                  />
                  <span>{sw.name}</span>
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={btnGrad}
                onChange={(e) => setBtnGrad(e.target.checked)}
                className="accent-[var(--layco-accent)]"
              />
              <span>Usar degradado en los botones</span>
            </label>
          </div>
          <div className="md:col-span-5 flex flex-col items-center justify-center gap-2.5 py-2">
            <button
              type="button"
              className="h-10 px-5 rounded-xl text-xs font-bold shadow-md transition-transform active:scale-95 cursor-pointer"
              style={{ background: btnBg, color: btnText }}
            >
              Botón principal de prueba
            </button>
            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              Texto automático: {btnText === '#09090B' ? 'Oscuro (alto contraste)' : 'Blanco nítido'}
            </span>
          </div>
        </div>
      )}

      {/* DEMO 4: Live Pricing Calculator */}
      {activeDemo === 'pricing' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-500 dark:text-zinc-400 block">Tipo</label>
              <button
                type="button"
                onClick={() => setPColor((c) => (c === 'color' ? 'bw' : 'color'))}
                className="w-full h-9 px-2.5 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
              >
                {pColor === 'color' ? 'Color (15)' : 'B/N (10)'}
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-500 dark:text-zinc-400 block">Imágenes</label>
              <input
                type="number"
                min={0}
                max={20}
                value={pImages}
                onChange={(e) => setPImages(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-9 px-2.5 rounded-lg border border-[var(--layco-border)] bg-white/80 dark:bg-black/25 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-500 dark:text-zinc-400 block">Ediciones</label>
              <input
                type="number"
                min={0}
                max={20}
                value={pEdits}
                onChange={(e) => setPEdits(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-9 px-2.5 rounded-lg border border-[var(--layco-border)] bg-white/80 dark:bg-black/25 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-500 dark:text-zinc-400 block">Copias</label>
              <input
                type="number"
                min={1}
                max={99}
                value={pCopies}
                onChange={(e) => setPCopies(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-9 px-2.5 rounded-lg border border-[var(--layco-border)] bg-white/80 dark:bg-black/25 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="md:col-span-4 rounded-xl border border-[var(--layco-accent-border)] bg-[var(--layco-accent-soft)] p-3.5 text-right">
            <div className="text-[11px] text-slate-600 dark:text-zinc-300">
              Estimado ({perPage} × {pCopies})
            </div>
            <div className="text-2xl font-mono font-extrabold layco-accent-text tabular-nums">
              ${totalQuote.toFixed(0)}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
              Base {baseUnit} + {extraSteps} por puntos (+5)
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const ChangelogModal: React.FC<ChangelogModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<MainTab>('actualizaciones');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [selectedEra, setSelectedEra] = useState<'all' | WikiMajorEraId>('7-8');
  const [selectedSubVersion, setSelectedSubVersion] = useState<string>('9.0.0');
  const [activeDemo, setActiveDemo] = useState<WikiDemoId>('cv-gender');
  const [showMatrix, setShowMatrix] = useState(false);
  const labRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [voteCounts, setVoteCounts] = useState<Record<string, ChangelogVoteCounts>>({});
  const [userVotes, setUserVotes] = useState<Record<string, VoteChoice>>({});
  const [votingItemId, setVotingItemId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    const unsubAuth = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        loadUserVotes(nextUser.uid)
          .then((loaded) => setUserVotes(loaded))
          .catch(() => {});
      } else {
        setUserVotes({});
      }
    });

    const unsubCounts = subscribeChangelogVoteCounts(
      (counts) => setVoteCounts(counts),
      () => {}
    );

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);

    return () => {
      unsubAuth();
      unsubCounts();
      window.removeEventListener('keydown', onEsc);
    };
  }, [onClose]);

  const showNotice = (text: string, tone: 'error' | 'info' = 'info') => {
    setStatusNotice({ text, tone });
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      showNotice('Sesión iniciada con Google. Ya puedes votar.', 'info');
    } catch {
      showNotice('No se pudo iniciar sesión con Google.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOutGoogle();
      showNotice('Sesión cerrada.', 'info');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVote = async (itemId: string, desiredVote: 1 | -1) => {
    if (!user) {
      showNotice('Inicia sesión con Google para guardar tu voto.', 'info');
      return;
    }
    setVotingItemId(itemId);
    try {
      const res = await castChangelogVote(itemId, desiredVote);
      setUserVotes((prev) => ({ ...prev, [itemId]: res.nextVote }));
      setVoteCounts((prev) => ({ ...prev, [itemId]: res.counts }));
    } catch {
      showNotice('No se pudo registrar tu voto en este momento.', 'error');
    } finally {
      setVotingItemId(null);
    }
  };

  const jumpToDemo = (demoId: WikiDemoId) => {
    setActiveDemo(demoId);
    setTimeout(() => {
      labRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  const availableSubVersions = useMemo(() => {
    if (selectedEra === 'all') return WIKI_RELEASES;
    return WIKI_RELEASES.filter((r) => getReleaseMajorEra(r.version) === selectedEra);
  }, [selectedEra]);

  const filteredEras = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WIKI_MAJOR_ERAS.filter((era) =>
      selectedEra === 'all' ? true : era.id === selectedEra
    )
      .map((era) => {
        const releases = WIKI_RELEASES.filter((rel) => {
          if (getReleaseMajorEra(rel.version) !== era.id) return false;
          if (!q && selectedSubVersion !== 'all' && rel.version !== selectedSubVersion) {
            return false;
          }
          return true;
        })
          .map((rel) => {
            const changes = rel.changes.filter((ch) => {
              if (categoryFilter !== 'all' && ch.category !== categoryFilter) {
                return false;
              }
              if (!q) return true;
              return (
                ch.title.toLowerCase().includes(q) ||
                ch.module.toLowerCase().includes(q) ||
                ch.impact.toLowerCase().includes(q) ||
                (ch.whyForYou ?? '').toLowerCase().includes(q) ||
                ch.mechanism.toLowerCase().includes(q)
              );
            });
            const matchesRelease =
              !q ||
              rel.version.toLowerCase().includes(q) ||
              rel.codename.toLowerCase().includes(q) ||
              rel.summary.toLowerCase().includes(q);
            return { ...rel, changes, keep: matchesRelease || changes.length > 0 };
          })
          .filter((r) => r.keep);
        return { ...era, releases };
      })
      .filter((e) => e.releases.length > 0);
  }, [searchQuery, categoryFilter, selectedEra, selectedSubVersion]);

  const totalKarma = useMemo(() => {
    return LAYO_SOCIAL_POSTS.reduce((acc, p) => {
      const c = voteCounts[p.id];
      return acc + p.seedUpVotes + (c?.upVotes ?? 0) - (c?.downVotes ?? 0);
    }, 0);
  }, [voteCounts]);

  return (
    <div
      data-no-context-menu="true"
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 layco-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl h-[92vh] rounded-2xl layco-modal-panel layco-panel border border-[var(--layco-border)] shadow-[0_32px_90px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden text-slate-900 dark:text-zinc-100">
        {/* Top Chrome Bar */}
        <div className="shrink-0 layco-header-grad border-b border-[var(--layco-border)] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={LAYCO_LOGO_URL}
              alt="layCO"
              className="w-7 h-7 rounded-lg object-contain bg-white p-0.5 border border-black/10 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  Print App · Información y Actualizaciones
                </h2>
                <span className="hidden sm:inline text-[11px] font-mono layco-accent-text font-semibold">
                  · v9.0.0
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-zinc-400 truncate">
                La aplicación, su creador y el registro cercano de cambios
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Primary 3-Section Switcher */}
            <div className="flex items-center p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-[var(--layco-border)]">
              <button
                type="button"
                onClick={() => setActiveTab('app')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'app'
                    ? 'layco-accent-btn shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>La App</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('layo')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'layo'
                    ? 'layco-accent-btn shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Sobre Layo</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('actualizaciones')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'actualizaciones'
                    ? 'layco-accent-btn shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Actualizaciones</span>
              </button>
            </div>

            {/* Google Account Auth */}
            {user ? (
              <div className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl layco-neutral-btn">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Cuenta Google'}
                    className="w-6 h-6 rounded-full object-cover border border-black/10 dark:border-white/15"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold layco-accent-btn"
                  >
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <span className="hidden md:inline text-[11px] font-medium max-w-[110px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleSignOut()}
                  title="Cerrar sesión"
                  className="p-1 rounded-lg opacity-75 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleSignIn()}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl layco-neutral-btn text-xs font-semibold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 layco-accent-text" />
                <span className="hidden sm:inline">Entrar con Google</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-xl layco-neutral-btn flex items-center justify-center cursor-pointer"
              title="Cerrar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Transient status notice */}
        {statusNotice && (
          <div
            className={`shrink-0 px-4 py-1.5 text-xs font-medium text-center border-b ${
              statusNotice.tone === 'error'
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-200'
                : 'layco-card-grad border-[var(--layco-border)] text-slate-800 dark:text-zinc-200'
            }`}
          >
            {statusNotice.text}
          </div>
        )}

        {/* Scrollable Content — inherits user's active theme & gradient! */}
        <div className="flex-1 overflow-y-auto layco-shell-bg">
          {/* Shared Seamless Hero Banner */}
          <div className="relative h-52 sm:h-60 md:h-64 w-full overflow-hidden">
            <img
              src={HERO_BANNER_URL}
              alt="Print App Banner"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
              style={{
                maskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.82) 58%, rgba(0,0,0,0) 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.82) 58%, rgba(0,0,0,0) 100%)',
              }}
            />
            {/* Multi-stop theme-aware scrim blend */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.34) 48%, rgba(0,0,0,0.12) 100%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at 18% 95%, var(--layco-accent-soft, rgba(109,40,217,0.32)) 0%, transparent 62%)',
              }}
            />

            <div className="relative z-10 h-full max-w-5xl mx-auto px-5 pb-6 flex flex-col justify-end">
              <div className="flex items-end justify-between gap-4 flex-wrap">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-wide text-white/90">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {activeTab === 'app'
                        ? 'Sobre Print App · Filosofía y propósito'
                        : activeTab === 'actualizaciones'
                          ? 'Registro cercano de versiones y mejoras'
                          : 'Espacio del creador · layCO'}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
                    {activeTab === 'layo'
                      ? `${CREATOR_PROFILE.name} · ${CREATOR_PROFILE.brand}`
                      : activeTab === 'app'
                        ? 'Print App · Estudio layCO'
                        : 'Actualizaciones · v9.0.0'}
                  </h1>
                  <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
                    {activeTab === 'layo'
                      ? CREATOR_PROFILE.role
                      : activeTab === 'app'
                        ? 'Todo lo necesario para diseñar, redactar, ajustar al milímetro e imprimir desde una sola aplicación.'
                        : 'Aquí te cuento qué cambié en cada versión y por qué pensé que te vendría bien.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={PRINT_APP_LINKS.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-black/45 hover:bg-black/65 border border-white/20 text-xs font-semibold text-white backdrop-blur-md transition whitespace-nowrap"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3 text-white/75" />
                  </a>
                  <a
                    href={PRINT_APP_LINKS.releases}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-accent-btn text-xs font-semibold shadow-md transition whitespace-nowrap"
                  >
                    <span>Releases escritorio</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* TAB 1: LA APP */}
          {activeTab === 'app' && (
            <div className="max-w-5xl mx-auto px-5 py-6 pb-12 space-y-6">
              {/* Origin Quote & Philosophy Strip */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
                <div className="lg:col-span-2 rounded-2xl layco-card-grad border border-[var(--layco-border)] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold layco-accent-text">
                    <Quote className="w-3.5 h-3.5" />
                    <span>Origen del proyecto</span>
                  </div>
                  <p className="text-base sm:text-lg font-medium text-slate-900 dark:text-white leading-relaxed">
                    «{CREATOR_PROFILE.quoteMain}»
                  </p>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                    Print App (layCO) evoluciona pensando en quien necesita resolver documentos, currículums, tarjetas e impresiones todos los días sin pelear con cinco programas distintos. Consulta las publicaciones de Windows en{' '}
                    <a
                      href={PRINT_APP_LINKS.releases}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline layco-accent-text hover:brightness-110"
                    >
                      GitHub Releases
                    </a>
                    .
                  </p>
                </div>

                {/* Blended layCO brand card */}
                <div className="rounded-2xl layco-card-grad border border-[var(--layco-border)] p-5 flex flex-col items-center justify-center text-center relative overflow-hidden">
                  <div
                    className="absolute inset-0 pointer-events-none opacity-60"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 35%, var(--layco-accent-soft, rgba(109,40,217,0.3)), transparent 70%)',
                    }}
                  />
                  <div className="relative z-10 flex flex-col items-center gap-3">
                    <div className="w-24 h-24 rounded-2xl bg-white p-2 shadow-lg border border-black/5 flex items-center justify-center">
                      <img
                        src={LAYCO_LOGO_URL}
                        alt="layCO Logo"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">Ecosistema layCO</p>
                      <p className="text-[11px] text-slate-600 dark:text-zinc-400 mt-0.5">
                        «{CREATOR_PROFILE.quoteIdeas}»
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Philosophy Pillars & 3 UX Pillars */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 layco-accent-text" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pilares de filosofía y experiencia de uso
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {PHILOSOPHY_PILLARS.map((pillar) => (
                    <div
                      key={pillar.title}
                      className="rounded-xl layco-card-grad border border-[var(--layco-border)] hover:border-[var(--layco-accent-border)] transition p-4 space-y-1.5"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{pillar.title}</p>
                      <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {UX_PILLARS.map((pillar) => (
                    <div
                      key={pillar.title}
                      className="rounded-xl layco-card-grad border border-[var(--layco-border)] p-4 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 layco-accent-text shrink-0" />
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{pillar.title}</p>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl layco-card-grad border border-[var(--layco-border)] p-5 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Explora el historial completo de mejoras
                  </p>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">
                    Versión actual: <strong className="text-slate-900 dark:text-white font-mono">v9.0.0</strong> · Todos tus proyectos se guardan localmente en tu equipo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('actualizaciones')}
                  className="h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  Ver Actualizaciones
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: ACTUALIZACIONES (Grouped by Major Version Eras + Interactive Lab) */}
          {activeTab === 'actualizaciones' && (
            <div className="max-w-5xl mx-auto px-5 py-6 pb-12 space-y-5">
              {/* Cascading Wiki Version Selector: Major Era -> Sub-version */}
              <div className="rounded-xl bg-white/80 dark:bg-[#111118] border border-[var(--layco-border)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    <BookOpen className="w-4 h-4 layco-accent-text" />
                    <span>Wiki de versiones</span>
                    <span className="text-slate-400 dark:text-zinc-600">/</span>
                    <span className="font-mono text-[11px] layco-accent-text">
                      {selectedEra === 'all'
                        ? 'Todas las ramas'
                        : WIKI_MAJOR_ERAS.find((e) => e.id === selectedEra)?.rangeLabel ?? selectedEra}
                    </span>
                    {selectedSubVersion !== 'all' && (
                      <>
                        <span className="text-slate-400 dark:text-zinc-600">/</span>
                        <span className="font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                          v{selectedSubVersion}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Elige una versión mayor y luego una sub-versión para leer su ficha
                  </span>
                </div>

                {/* Cascading Dropdown Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400 block">
                      1. Versión / Etapa mayor
                    </span>
                    <select
                      value={selectedEra}
                      onChange={(e) => {
                        const nextEra = e.target.value as 'all' | WikiMajorEraId;
                        setSelectedEra(nextEra);
                        const matching =
                          nextEra === 'all'
                            ? WIKI_RELEASES
                            : WIKI_RELEASES.filter((r) => getReleaseMajorEra(r.version) === nextEra);
                        setSelectedSubVersion(matching[0]?.version ?? 'all');
                        const eraObj = WIKI_MAJOR_ERAS.find((er) => er.id === nextEra);
                        if (eraObj?.demoId) setActiveDemo(eraObj.demoId);
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-[var(--layco-border)] bg-white dark:bg-[#171722] text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                    >
                      <option value="all">Todas las etapas ({WIKI_RELEASES.length} versiones)</option>
                      {WIKI_MAJOR_ERAS.map((era) => {
                        const count = WIKI_RELEASES.filter(
                          (r) => getReleaseMajorEra(r.version) === era.id
                        ).length;
                        return (
                          <option key={era.id} value={era.id}>
                            {era.rangeLabel} — {era.title} ({count})
                          </option>
                        );
                      })}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400 block">
                      2. Sub-versión / Publicación
                    </span>
                    <select
                      value={selectedSubVersion}
                      onChange={(e) => setSelectedSubVersion(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-[var(--layco-border)] bg-white dark:bg-[#171722] text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
                    >
                      <option value="all">
                        Ver todas las sub-versiones ({availableSubVersions.length})
                      </option>
                      {availableSubVersions.map((rel) => (
                        <option key={rel.version} value={rel.version}>
                          v{rel.version} · {rel.codename} ({rel.date})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Quick sub-version index chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[var(--layco-border)]">
                  <button
                    type="button"
                    onClick={() => setSelectedSubVersion('all')}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-medium transition cursor-pointer ${
                      selectedSubVersion === 'all'
                        ? 'layco-pill-active'
                        : 'text-slate-600 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 border border-[var(--layco-border)]'
                    }`}
                  >
                    Todas ({availableSubVersions.length})
                  </button>
                  {availableSubVersions.map((rel) => {
                    const active = selectedSubVersion === rel.version;
                    return (
                      <button
                        key={rel.version}
                        type="button"
                        onClick={() => setSelectedSubVersion(rel.version)}
                        className={`h-7 px-2.5 rounded-md font-mono text-[11px] transition cursor-pointer ${
                          active
                            ? 'layco-accent-btn font-semibold'
                            : 'text-slate-700 dark:text-zinc-300 border border-[var(--layco-border)] hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        v{rel.version}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="rounded-2xl layco-card-grad border border-[var(--layco-border)] p-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar novedades (ej. carta, botones, impresión, CV, Helper)..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/85 dark:bg-black/25 border border-[var(--layco-border)] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[var(--layco-accent)]"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'added', 'improved', 'fixed'] as CategoryFilter[]).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                          categoryFilter === cat
                            ? 'layco-pill-active'
                            : 'layco-neutral-btn'
                        }`}
                      >
                        {cat === 'all' ? 'Todo' : CATEGORY_LABELS[cat]}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => setShowMatrix((v) => !v)}
                    className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      showMatrix
                        ? 'layco-pill-active'
                        : 'layco-neutral-btn'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Comparativa</span>
                  </button>
                </div>
              </div>

              {/* Interactive Live Try-It Lab */}
              <div ref={labRef}>
                <InteractiveWikiLab activeDemo={activeDemo} onSelectDemo={setActiveDemo} />
              </div>

              {/* Major-Era Comparison Matrix */}
              {showMatrix && (
                <div className="rounded-2xl layco-card-grad border border-[var(--layco-border)] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--layco-border)]">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Comparativa por salto mayor de versión
                    </h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-black/[0.03] dark:bg-white/[0.04] text-slate-600 dark:text-zinc-400">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Área</th>
                          <th className="px-4 py-2.5 font-semibold font-mono whitespace-nowrap">3.0 → 4.0</th>
                          <th className="px-4 py-2.5 font-semibold font-mono whitespace-nowrap">4.0 → 5.0</th>
                          <th className="px-4 py-2.5 font-semibold font-mono whitespace-nowrap">5.0 → 6.0</th>
                          <th className="px-4 py-2.5 font-semibold font-mono whitespace-nowrap">6.0 → 7.0</th>
                          <th className="px-4 py-2.5 font-semibold font-mono whitespace-nowrap layco-accent-text">7.0 → 8.0</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--layco-border)]">
                        {WIKI_MODULE_MATRIX.map((row) => (
                          <tr key={row.module} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                            <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {row.module}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600 dark:text-zinc-400">{row.v34}</td>
                            <td className="px-4 py-2.5 text-slate-600 dark:text-zinc-400">{row.v45}</td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-zinc-300">{row.v56}</td>
                            <td className="px-4 py-2.5 text-slate-800 dark:text-zinc-200">{row.v67}</td>
                            <td className="px-4 py-2.5 text-slate-900 dark:text-white font-medium">{row.v78}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Grouped Major-Era Chapters containing all publications */}
              <div className="space-y-8">
                {filteredEras.map((era) => {
                  const totalChanges = era.releases.reduce((acc, r) => acc + r.changes.length, 0);
                  return (
                    <section key={era.id} className="space-y-4">
                      {/* Era Chapter Heading */}
                      <div className="flex flex-wrap items-end justify-between gap-3 pb-2 border-b border-[var(--layco-border)]">
                        <div className="space-y-1 max-w-3xl">
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                            <span className="font-mono font-bold layco-accent-text">{era.rangeLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{era.subtitle}</span>
                            <span aria-hidden="true">·</span>
                            <span>{era.releases.length} {era.releases.length === 1 ? 'publicación' : 'publicaciones'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{totalChanges} mejoras</span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                            {era.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                            {era.summary}
                          </p>
                        </div>
                        {era.demoId && (
                          <button
                            type="button"
                            onClick={() => jumpToDemo(era.demoId!)}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Play className="w-3 h-3 layco-accent-text" />
                            <span>Probar esta etapa</span>
                          </button>
                        )}
                      </div>

                      {/* All releases inside this major era */}
                      <div className="space-y-4">
                        {era.releases.map((rel) => {
                          const releaseVoteId = `release-${rel.version.replace(/[^a-zA-Z0-9.-]/g, '-')}`;
                          const baseVotes =
                            rel.version === '9.0.0'
                              ? 412
                              : rel.version === '8.10.2'
                                ? 364
                                : rel.version === '8.5.0'
                                  ? 312
                              : rel.version === '7.5.25'
                                ? 256
                                : rel.version === '7.5.20'
                                  ? 238
                                  : rel.version === '7.5.15'
                                    ? 214
                                    : rel.version === '7.0.0'
                                      ? 192
                                      : rel.version === '6.5.0'
                                        ? 168
                                        : 64;
                          return (
                            <article
                              key={rel.version}
                              className="rounded-xl bg-white/85 dark:bg-[#111118] border border-[var(--layco-border)] p-4 sm:p-5 flex gap-3.5 items-start"
                            >
                              {/* Reddit-style left vertical Vote Rail */}
                              <VoteRail
                                itemId={releaseVoteId}
                                seedUpVotes={baseVotes}
                                counts={voteCounts[releaseVoteId]}
                                userVote={userVotes[releaseVoteId] ?? 0}
                                busy={votingItemId === releaseVoteId}
                                onVote={(id, v) => void handleVote(id, v)}
                                orientation="vertical"
                              />

                              {/* Wiki Article Body */}
                              <div className="flex-1 min-w-0 space-y-3.5">
                                <header className="space-y-1.5 pb-3 border-b border-[var(--layco-border)]">
                                  <div className="flex items-center gap-2 flex-wrap text-xs">
                                    <span className="text-[10.5px] font-mono text-slate-400 dark:text-zinc-500">
                                      r/PrintApp · Wiki
                                    </span>
                                    <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">/</span>
                                    <span className="text-base font-mono font-bold text-slate-900 dark:text-white">
                                      v{rel.version}
                                    </span>
                                    <span className="font-semibold layco-accent-text">
                                      {rel.codename}
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
                                      {rel.date}
                                    </span>
                                    {rel.status === 'Actual' && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                        Actual
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-300 leading-relaxed">
                                    {rel.summary}
                                  </p>
                                </header>

                                {rel.creatorNote && (
                                  <blockquote className="rounded-lg border-l-2 border-[var(--layco-accent)] bg-[var(--layco-accent-soft)] px-3.5 py-2.5 text-xs text-slate-800 dark:text-zinc-100 leading-relaxed">
                                    <span className="text-[10.5px] font-semibold layco-accent-text block mb-0.5">
                                      Nota de Layo
                                    </span>
                                    “{rel.creatorNote}”
                                  </blockquote>
                                )}

                                {/* Wiki Structured Changes Table */}
                                {rel.changes.length > 0 && (
                                  <div className="overflow-x-auto rounded-lg border border-[var(--layco-border)]">
                                    <table className="w-full text-left text-xs">
                                      <thead className="bg-slate-50 dark:bg-[#171722] text-slate-600 dark:text-zinc-400 border-b border-[var(--layco-border)]">
                                        <tr>
                                          <th className="px-3 py-2 font-semibold w-24">Tipo</th>
                                          <th className="px-3 py-2 font-semibold w-32">Módulo</th>
                                          <th className="px-3 py-2 font-semibold">Detalle del cambio</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[var(--layco-border)]">
                                        {rel.changes.map((ch, idx) => (
                                          <tr
                                            key={`${rel.version}-${idx}`}
                                            className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                                          >
                                            <td className="px-3 py-2.5 align-top">
                                              <span
                                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold border ${CATEGORY_STYLES[ch.category]}`}
                                              >
                                                {CATEGORY_LABELS[ch.category]}
                                              </span>
                                            </td>
                                            <td className="px-3 py-2.5 align-top font-medium text-slate-700 dark:text-zinc-300">
                                              {ch.module}
                                            </td>
                                            <td className="px-3 py-2.5 align-top space-y-1">
                                              <div className="flex items-start justify-between gap-2">
                                                <span className="font-semibold text-slate-900 dark:text-white leading-snug">
                                                  {ch.title}
                                                </span>
                                                {ch.demoId && (
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpToDemo(ch.demoId!)}
                                                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold layco-accent-text hover:underline cursor-pointer shrink-0"
                                                  >
                                                    <Play className="w-2.5 h-2.5" />
                                                    <span>Probar</span>
                                                  </button>
                                                )}
                                              </div>
                                              <p className="text-[11.5px] text-slate-600 dark:text-zinc-300 leading-relaxed">
                                                {ch.impact}
                                              </p>
                                              {ch.whyForYou && (
                                                <p className="text-[11px] italic text-slate-500 dark:text-zinc-400">
                                                  «{ch.whyForYou}»
                                                </p>
                                              )}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
                {filteredEras.length === 0 && (
                  <div className="rounded-2xl layco-card-grad border border-[var(--layco-border)] p-8 text-center text-xs text-slate-500 dark:text-zinc-400">
                    No se encontraron resultados para «{searchQuery}».
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SOBRE LAYO (Reorganized, Fully Theme-Aware Personal Space & Feed) */}
          {activeTab === 'layo' && (
            <div className="max-w-5xl mx-auto px-5 py-6 pb-12 space-y-6">
              {/* Clean Welcome Strip inside Sobre Layo */}
              <div className="rounded-2xl layco-card-grad border border-[var(--layco-border)] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <p className="text-[11px] font-semibold layco-accent-text">
                    Hola, gracias por usar Print App
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Un espacio más personal sobre quién hace esta app y por qué
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                    Cada función que agrego nace de cosas reales que veo cuando la gente edita documentos, prepara currículums o imprime trabajos con prisa. Aquí comparto notas, avances y lo que voy aprendiendo en el camino.
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {totalKarma}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">Votos de la comunidad</p>
                  </div>
                  <div className="h-8 w-px bg-[var(--layco-border)]" />
                  <div className="text-right">
                    <p className="text-xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {LAYO_SOCIAL_POSTS.length}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">Publicaciones</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Sidebar: Organized Creator Profile Card */}
                <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-4">
                  <div className="rounded-2xl layco-card-grad border border-[var(--layco-border)] overflow-hidden">
                    {/* Blended Top Backdrop with Service Art */}
                    <div className="relative h-28 bg-black/[0.04] dark:bg-black/30 overflow-hidden">
                      <img
                        src={CREATOR_SERVICE_ART_URL}
                        alt="LAYO a tu servicio cuando quieras"
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
                        style={{
                          maskImage:
                            'linear-gradient(to bottom, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0) 100%)',
                          WebkitMaskImage:
                            'linear-gradient(to bottom, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0) 100%)',
                        }}
                      />
                    </div>

                    <div className="px-4 pb-5 -mt-10 relative z-10 space-y-4">
                      <div className="flex items-end justify-between gap-2">
                        <div className="w-20 h-20 rounded-2xl bg-white p-0.5 shadow-lg border border-[var(--layco-border)] overflow-hidden shrink-0">
                          <img
                            src={CREATOR_AVATAR_URL}
                            alt="layo avatar"
                            className="w-full h-full object-cover rounded-[14px]"
                          />
                        </div>
                        <span className="text-[11px] font-semibold layco-accent-text pb-1">
                          Fundador · {CREATOR_PROFILE.age} años
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {CREATOR_PROFILE.name}
                          </h3>
                          <span className="text-[11px] font-mono layco-accent-text">
                            · {CREATOR_PROFILE.brand}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                          {CREATOR_PROFILE.handle} · {CREATOR_PROFILE.redditHandle}
                        </p>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                        {CREATOR_PROFILE.bio}
                      </p>

                      {/* Organized Creator Quotes */}
                      <div className="space-y-2.5 pt-3 border-t border-[var(--layco-border)]">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                          Lo que me mueve
                        </p>
                        <p className="text-[11.5px] italic text-slate-700 dark:text-zinc-200 leading-relaxed">
                          «{CREATOR_PROFILE.quoteLearning}»
                        </p>
                        <p className="text-[11.5px] italic text-slate-600 dark:text-zinc-400 leading-relaxed">
                          «{CREATOR_PROFILE.quoteIdeas}»
                        </p>
                      </div>

                      {/* Direct Links */}
                      <div className="pt-2 flex flex-col gap-2">
                        <a
                          href={PRINT_APP_LINKS.repo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-9 rounded-xl layco-neutral-btn text-xs font-semibold flex items-center justify-center gap-2 transition"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>Repositorio GitHub</span>
                          <ExternalLink className="w-3 h-3 opacity-60" />
                        </a>
                        <a
                          href={PRINT_APP_LINKS.releases}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-9 rounded-xl layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 transition"
                        >
                          <span>Versiones de escritorio</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </aside>

                {/* Right Feed: Organized Upvotable Creator Posts */}
                <section className="lg:col-span-8 space-y-3.5">
                  {!user && (
                    <div className="rounded-xl layco-card-grad border border-[var(--layco-border)] px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-xs text-slate-700 dark:text-zinc-300">
                        Inicia sesión con tu cuenta de Google para votar por las publicaciones y mejoras que más te gustan.
                      </p>
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => void handleSignIn()}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Entrar con Google</span>
                      </button>
                    </div>
                  )}

                  {LAYO_SOCIAL_POSTS.map((post) => (
                    <article
                      key={post.id}
                      className="rounded-2xl layco-card-grad border border-[var(--layco-border)] hover:border-[var(--layco-accent-border)] transition p-4 sm:p-5 flex gap-3.5"
                    >
                      <VoteRail
                        itemId={post.id}
                        seedUpVotes={post.seedUpVotes}
                        counts={voteCounts[post.id]}
                        userVote={userVotes[post.id] ?? 0}
                        busy={votingItemId === post.id}
                        onVote={(id, v) => void handleVote(id, v)}
                        orientation="vertical"
                      />

                      <div className="flex-1 min-w-0 space-y-2.5">
                        {/* Author Header */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 min-w-0 text-xs">
                            <img
                              src={CREATOR_AVATAR_URL}
                              alt="layo"
                              className="w-6 h-6 rounded-full object-cover bg-white border border-black/10 dark:border-white/15 shrink-0"
                            />
                            <span className="font-bold text-slate-900 dark:text-white">
                              {CREATOR_PROFILE.name}
                            </span>
                            <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600">·</span>
                            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                              {post.date}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium layco-accent-text">
                            {post.tag}
                          </span>
                        </div>

                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                          {post.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
                          {post.body}
                        </p>

                        {post.quote && (
                          <blockquote className="rounded-xl bg-[var(--layco-accent-soft)] border border-[var(--layco-accent-border)] px-3.5 py-2.5 text-xs italic text-slate-800 dark:text-zinc-100">
                            «{post.quote}»
                          </blockquote>
                        )}

                        {post.hasServiceArt && (
                          <div className="relative rounded-2xl overflow-hidden bg-white p-2 border border-[var(--layco-border)]">
                            <img
                              src={CREATOR_SERVICE_ART_URL}
                              alt="LAYO a tu servicio cuando quieras"
                              className="w-full max-h-64 object-contain mx-auto"
                            />
                          </div>
                        )}

                        {post.hasLogo && (
                          <div className="rounded-2xl bg-black/[0.025] dark:bg-black/25 border border-[var(--layco-border)] p-4 flex items-center justify-between gap-4 flex-wrap">
                            <div className="flex items-center gap-3.5">
                              <div className="w-16 h-16 rounded-2xl bg-white p-1.5 shadow-md border border-black/5 shrink-0">
                                <img
                                  src={LAYCO_LOGO_URL}
                                  alt="layCO"
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">
                                  Print App · GitHub Oficial
                                </p>
                                <p className="text-xs text-slate-600 dark:text-zinc-400">
                                  Web y evolución de escritorio para Windows
                                </p>
                              </div>
                            </div>
                            {post.hasGitHubCta && (
                              <a
                                href={PRINT_APP_LINKS.releases}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-accent-btn text-xs font-semibold transition"
                              >
                                <span>Ir a Releases</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        )}

                        {post.demoType && <FeatureDemoStrip type={post.demoType} />}
                      </div>
                    </article>
                  ))}
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
