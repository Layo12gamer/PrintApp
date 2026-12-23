import React, { useCallback, useMemo, useState } from 'react';
import { Calculator, Minus, Plus, Settings, X } from 'lucide-react';
import {
  calculatePrintPrice,
  formatMoney,
  normalizePricingConfig,
  type PricingColorComplexity,
  type PricingSizeTier,
} from '../lib/pricingCalculator';
import type { PricingCalculatorConfig } from '../types/print';

interface PricingCalculatorModalProps {
  config?: Partial<PricingCalculatorConfig>;
  onClose: () => void;
  onOpenSettings?: () => void;
}

export const PricingCalculatorModal: React.FC<PricingCalculatorModalProps> = ({
  config,
  onClose,
  onOpenSettings,
}) => {
  const cfg = useMemo(() => normalizePricingConfig(config), [config]);
  const [colorMode, setColorMode] = useState<'color' | 'grayscale'>('color');
  const [sizeTier, setSizeTier] = useState<PricingSizeTier>('small');
  const [colorComplexity, setColorComplexity] =
    useState<PricingColorComplexity>('low');
  const [imageCount, setImageCount] = useState(0);
  const [editsCount, setEditsCount] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [copies, setCopies] = useState(1);
  const [duplex, setDuplex] = useState<'single' | 'double'>('single');
  const [isClosing, setIsClosing] = useState(false);

  const requestClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => onClose(), 190);
  }, [isClosing, onClose]);

  const result = useMemo(
    () =>
      calculatePrintPrice({
        config: cfg,
        colorMode,
        copies,
        duplex,
        pageCount,
        sizeTier,
        imageCount,
        colorComplexity,
        editsCount,
      }),
    [cfg, colorMode, copies, duplex, pageCount, sizeTier, imageCount, colorComplexity, editsCount]
  );

  const stepper = (
    label: string,
    value: number,
    min: number,
    max: number,
    onChange: (next: number) => void,
    hint?: string
  ) => (
    <div className="layco-card-grad border rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-800 dark:text-[#EAE4FA]">
          {label}
        </div>
        {hint && (
          <div className="text-[10.5px] text-slate-500 dark:text-[#9D8FC2] truncate">
            {hint}
          </div>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          className="w-7 h-7 rounded-lg layco-neutral-btn flex items-center justify-center cursor-pointer"
        >
          <Minus className="w-3 h-3" />
        </button>
        <span className="w-8 text-center font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          className="w-7 h-7 rounded-lg layco-neutral-btn flex items-center justify-center cursor-pointer"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-[130] bg-black/72 backdrop-blur-sm flex items-center justify-center p-4 ${
        isClosing ? 'layco-modal-backdrop-out' : 'layco-modal-backdrop'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        className={`w-full max-w-3xl max-h-[90vh] flex flex-col layco-panel border rounded-2xl shadow-2xl overflow-hidden ${
          isClosing ? 'layco-modal-panel-out' : 'layco-modal-panel'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="layco-header-grad border-b px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl layco-accent-btn flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Calculadora de precios de impresión
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">
                Base: {formatMoney(cfg.baseColorPrice, cfg.currencySymbol)} color ·{' '}
                {formatMoney(cfg.baseBwPrice, cfg.currencySymbol)} B/N · +{formatMoney(cfg.pricePerStep, cfg.currencySymbol)} cada {cfg.pointsPerStep} pt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  requestClose();
                  window.setTimeout(() => onOpenSettings(), 195);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-[11px] font-semibold cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                Tarifas
              </button>
            )}
            <button
              type="button"
              onClick={requestClose}
              className="w-8 h-8 rounded-xl layco-neutral-btn flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid md:grid-cols-12 gap-5">
          {/* Controls */}
          <div className="md:col-span-7 space-y-3.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setColorMode('color')}
                className={`p-3 rounded-xl text-left cursor-pointer ${
                  colorMode === 'color' ? 'layco-pill-active' : 'layco-neutral-btn'
                }`}
              >
                <div className="text-xs font-bold">Color</div>
                <div className="text-[11px] font-mono opacity-80">
                  {formatMoney(cfg.baseColorPrice, cfg.currencySymbol)} / pág.
                </div>
              </button>
              <button
                type="button"
                onClick={() => setColorMode('grayscale')}
                className={`p-3 rounded-xl text-left cursor-pointer ${
                  colorMode === 'grayscale' ? 'layco-pill-active' : 'layco-neutral-btn'
                }`}
              >
                <div className="text-xs font-bold">Blanco y negro</div>
                <div className="text-[11px] font-mono opacity-80">
                  {formatMoney(cfg.baseBwPrice, cfg.currencySymbol)} / pág.
                </div>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#A598C7]">
                Tamaño de hoja
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'small', label: 'Normal', sub: 'Carta / A4', pts: cfg.sizeSmallPoints },
                    { id: 'medium', label: 'Mediano', sub: 'Oficio / Legal', pts: cfg.sizeMediumPoints },
                    { id: 'large', label: 'Grande', sub: 'A3 / Mayor', pts: cfg.sizeLargePoints },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSizeTier(opt.id)}
                    className={`p-2.5 rounded-xl text-left cursor-pointer ${
                      sizeTier === opt.id ? 'layco-pill-active' : 'layco-neutral-btn'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] opacity-75">
                      {opt.sub} · {opt.pts >= 0 ? `+${opt.pts}` : opt.pts} pt
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {colorMode === 'color' && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#A598C7]">
                  Complejidad de color
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'low', label: 'Baja', pts: 0 },
                      { id: 'medium', label: 'Media', pts: cfg.mediumColorComplexityPoints },
                      { id: 'high', label: 'Alta', pts: cfg.highColorComplexityPoints },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setColorComplexity(opt.id)}
                      className={`p-2.5 rounded-xl text-center cursor-pointer ${
                        colorComplexity === opt.id ? 'layco-pill-active' : 'layco-neutral-btn'
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.label}</div>
                      <div className="text-[10px] font-mono opacity-75">
                        {opt.pts >= 0 ? `+${opt.pts}` : opt.pts} pt
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-2.5">
              {stepper('Imágenes', imageCount, 0, 50, setImageCount, `${cfg.pointsPerImage} pt c/u`)}
              {stepper('Ediciones', editsCount, 0, 50, setEditsCount, `${cfg.pointsPerEdit} pt c/u`)}
              {stepper('Páginas', pageCount, 1, 500, setPageCount)}
              {stepper('Copias', copies, 1, 500, setCopies)}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDuplex('single')}
                className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  duplex === 'single' ? 'layco-pill-active' : 'layco-neutral-btn'
                }`}
              >
                Una cara
              </button>
              <button
                type="button"
                onClick={() => setDuplex('double')}
                className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  duplex === 'double' ? 'layco-pill-active' : 'layco-neutral-btn'
                }`}
              >
                Doble cara ({cfg.duplexDiscountPoints >= 0 ? `+${cfg.duplexDiscountPoints}` : cfg.duplexDiscountPoints} pt)
              </button>
            </div>
          </div>

          {/* Summary Card */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="layco-card-grad border rounded-2xl p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider layco-accent-text">
                  Desglose por página
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-700 dark:text-[#E5DCFA]">
                    <span>Base ({colorMode === 'grayscale' ? 'B/N' : 'Color'})</span>
                    <span className="font-mono font-semibold">
                      {formatMoney(result.basePerPage, cfg.currencySymbol)}
                    </span>
                  </div>
                  {result.lines.map((line) => (
                    <div
                      key={line.label}
                      className="flex items-center justify-between text-slate-600 dark:text-[#B9ADD6]"
                    >
                      <span>{line.label}</span>
                      <span className="font-mono font-semibold">
                        {line.points >= 0 ? `+${line.points}` : line.points} pt
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[var(--layco-border)] flex items-center justify-between font-semibold text-slate-800 dark:text-white">
                    <span>Total de puntos</span>
                    <span className="font-mono">
                      {result.totalPoints >= 0 ? `+${result.totalPoints}` : result.totalPoints} pt ({result.adjustmentPerPage >= 0 ? '+' : ''}
                      {formatMoney(result.adjustmentPerPage, cfg.currencySymbol)})
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-white">
                    <span>Precio por página</span>
                    <span className="font-mono layco-accent-text">
                      {formatMoney(result.pricePerPage, cfg.currencySymbol)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--layco-border)] space-y-1">
                <div className="text-[11px] text-slate-500 dark:text-[#A598C7]">
                  Total a cobrar ({pageCount} pág. × {copies} {copies === 1 ? 'copia' : 'copias'})
                </div>
                <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(result.grandTotal, cfg.currencySymbol)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
