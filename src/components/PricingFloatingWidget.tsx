import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  ChevronDown,
  ChevronUp,
  GripHorizontal,
  Minus,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import {
  calculateDocumentPrice,
  formatMoney,
  normalizePricingConfig,
} from '../lib/pricingCalculator';
import { usePendulumPhysics } from '../lib/pendulumDrag';
import type { PageDocument, PricingCalculatorConfig } from '../types/print';

interface PricingFloatingWidgetProps {
  pages: PageDocument[];
  config?: Partial<PricingCalculatorConfig>;
  swayEnabled?: boolean;
  swayStrength?: number;
  onOpenSettings?: () => void;
}

const STORAGE_POS_KEY = 'layco_pricing_widget_pos_v1';
const STORAGE_COLLAPSED_KEY = 'layco_pricing_widget_collapsed_v1';

export const PricingFloatingWidget: React.FC<PricingFloatingWidgetProps> = ({
  pages,
  config,
  swayEnabled = true,
  swayStrength = 1,
  onOpenSettings,
}) => {
  const cfg = useMemo(() => normalizePricingConfig(config), [config]);
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const [hidden, setHidden] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [colorMode, setColorMode] = useState<'color' | 'grayscale'>('color');
  const [duplex, setDuplex] = useState<'single' | 'double'>('single');
  const [copies, setCopies] = useState(1);
  const [editsCount, setEditsCount] = useState(0);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_POS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { x: number; y: number };
        if (Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    if (typeof window !== 'undefined') {
      return {
        x: Math.max(16, window.innerWidth - 310),
        y: Math.max(76, window.innerHeight - 330),
      };
    }
    return { x: 24, y: 120 };
  });

  const { dragging, beginDrag, feedPointerMove, endDrag } = usePendulumPhysics({
    enabled: swayEnabled,
    strength: swayStrength,
    maxAngle: 20,
    sensitivity: 0.45,
  });

  const clampPos = (x: number, y: number) => {
    const w = widgetRef.current?.offsetWidth ?? (collapsed ? 170 : 256);
    const h = widgetRef.current?.offsetHeight ?? (collapsed ? 42 : 250);
    const maxX = Math.max(12, window.innerWidth - w - 12);
    const maxY = Math.max(56, window.innerHeight - h - 12);
    return {
      x: Math.max(12, Math.min(maxX, x)),
      y: Math.max(56, Math.min(maxY, y)),
    };
  };

  // Clamp position on window resize / collapse toggle
  useEffect(() => {
    const handleResize = () => setPos((prev) => clampPos(prev.x, prev.y));
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [collapsed, hidden]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COLLAPSED_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      if (!dragOffsetRef.current) return;
      const nextX = e.clientX - dragOffsetRef.current.dx;
      const nextY = e.clientY - dragOffsetRef.current.dy;
      const clamped = clampPos(nextX, nextY);
      setPos(clamped);
      feedPointerMove(e.clientX);
    };
    const onUp = () => {
      dragOffsetRef.current = null;
      endDrag();
      setPos((current) => {
        try {
          localStorage.setItem(STORAGE_POS_KEY, JSON.stringify(current));
        } catch {
          // ignore
        }
        return current;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragging, feedPointerMove, endDrag]);

  const quote = useMemo(
    () =>
      calculateDocumentPrice({
        pages,
        config: cfg,
        colorMode,
        copies,
        duplex,
        editsCount,
      }),
    [pages, cfg, colorMode, copies, duplex, editsCount]
  );

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, select')) return;
    e.preventDefault();
    const rect = widgetRef.current?.getBoundingClientRect();
    const grabX = rect ? e.clientX - rect.left : 120;
    const grabY = rect ? e.clientY - rect.top : 16;
    dragOffsetRef.current = { dx: grabX, dy: grabY };
    beginDrag(widgetRef.current, e.clientX, grabX);
  };

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        title="Mostrar calculadora de precio flotante"
        className="fixed bottom-4 right-4 z-[85] inline-flex items-center gap-2 h-9 px-3.5 rounded-full layco-panel border shadow-lg text-xs font-semibold layco-accent-text hover:scale-[1.03] transition-transform cursor-pointer"
      >
        <Calculator className="w-3.5 h-3.5" />
        <span className="font-mono tabular-nums">
          {formatMoney(quote.grandTotal, quote.currencySymbol)}
        </span>
      </button>
    );
  }

  return (
    <div
      ref={widgetRef}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        touchAction: 'none',
      }}
      className={`fixed z-[85] select-none layco-panel border rounded-2xl shadow-[0_18px_42px_-12px_rgba(0,0,0,0.45)] backdrop-blur-md transition-shadow ${
        dragging ? 'shadow-[0_26px_54px_-10px_rgba(0,0,0,0.58)] ring-2 ring-[var(--layco-accent-ring)]' : ''
      } ${collapsed ? 'w-auto' : 'w-64'}`}
    >
      {/* Draggable pendulum top grip bar */}
      <div
        onPointerDown={handleDragStart}
        className={`flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--layco-border)] ${
          collapsed ? 'border-b-0' : ''
        } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        title="Arrastra para mover donde te resulte cómodo"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />
          <Calculator className="w-3.5 h-3.5 layco-accent-text shrink-0" />
          {collapsed ? (
            <span className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
              {formatMoney(quote.grandTotal, quote.currencySymbol)}
            </span>
          ) : (
            <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
              Precio en vivo
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {!collapsed && onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              title="Configurar tarifas"
              className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--layco-accent)] cursor-pointer"
            >
              <Settings className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Expandir calculadora' : 'Minimizar calculadora'}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setHidden(true)}
            title="Ocultar mientras editas"
            className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-red-500/15 hover:text-red-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-3 space-y-2.5">
          {/* Live grand total */}
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                {quote.pageCount} {quote.pageCount === 1 ? 'pág.' : 'págs.'} · {quote.totalImages} img
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                {quote.totalPoints >= 0 ? `+${quote.totalPoints}` : quote.totalPoints} pt · {quote.dominantSizeLabel}
              </div>
            </div>
            <div className="text-xl font-bold font-mono tabular-nums layco-accent-text">
              {formatMoney(quote.grandTotal, quote.currencySymbol)}
            </div>
          </div>

          {/* Color / B&N + Duplex */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => setColorMode('color')}
              className={`h-7 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                colorMode === 'color' ? 'layco-pill-active' : 'layco-neutral-btn'
              }`}
            >
              Color
            </button>
            <button
              type="button"
              onClick={() => setColorMode('grayscale')}
              className={`h-7 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                colorMode === 'grayscale' ? 'layco-pill-active' : 'layco-neutral-btn'
              }`}
            >
              B/N
            </button>
            <button
              type="button"
              onClick={() => setDuplex((d) => (d === 'single' ? 'double' : 'single'))}
              className={`h-7 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                duplex === 'double' ? 'layco-pill-active' : 'layco-neutral-btn'
              }`}
              title="Impresión a doble cara"
            >
              2 caras
            </button>
          </div>

          {/* Compact steppers */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="flex items-center justify-between px-2 py-1 rounded-lg border border-[var(--layco-border)] bg-black/[0.02] dark:bg-white/[0.03]">
              <span className="text-[10px] text-slate-600 dark:text-zinc-300">Copias</span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setCopies((v) => Math.max(1, v - 1))}
                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <span className="w-5 text-center text-[10.5px] font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {copies}
                </span>
                <button
                  type="button"
                  onClick={() => setCopies((v) => Math.min(500, v + 1))}
                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between px-2 py-1 rounded-lg border border-[var(--layco-border)] bg-black/[0.02] dark:bg-white/[0.03]">
              <span className="text-[10px] text-slate-600 dark:text-zinc-300">Edits</span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setEditsCount((v) => Math.max(0, v - 1))}
                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <span className="w-5 text-center text-[10.5px] font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {editsCount}
                </span>
                <button
                  type="button"
                  onClick={() => setEditsCount((v) => Math.min(50, v + 1))}
                  className="w-5 h-5 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
          </div>

          {quote.summaryLines.length > 0 && (
            <div className="pt-2 border-t border-[var(--layco-border)] space-y-1 text-[10px]">
              {quote.summaryLines.slice(0, 4).map((line) => (
                <div
                  key={line.label}
                  className="flex items-center justify-between text-slate-600 dark:text-zinc-300"
                >
                  <span className="truncate">{line.label}</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {line.points >= 0 ? `+${line.points}` : line.points} pt
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
