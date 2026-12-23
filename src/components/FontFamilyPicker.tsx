import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Search, Sparkles } from 'lucide-react';
import { AVAILABLE_FONTS, type FontCategory } from '../lib/textStyles';

interface FontFamilyPickerProps {
  value: string;
  onChange: (fontFamily: string) => void;
  compact?: boolean;
  inlineOpen?: boolean;
}

const CATEGORY_TABS: Array<{ id: FontCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'signature', label: 'Firmas' },
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Impacto' },
];

export const FontFamilyPicker: React.FC<FontFamilyPickerProps> = ({
  value,
  onChange,
  compact = false,
  inlineOpen = false,
}) => {
  const [open, setOpen] = useState(inlineOpen);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FontCategory | 'all'>('all');

  const activeFont = useMemo(() => {
    const cleanVal = (value || '').toLowerCase().replace(/['"]/g, '');
    return (
      AVAILABLE_FONTS.find((f) => {
        const fv = f.value.toLowerCase().replace(/['"]/g, '');
        const firstToken = fv.split(',')[0].trim();
        return fv === cleanVal || (firstToken && cleanVal.includes(firstToken));
      }) ?? { label: value?.split(',')[0]?.replace(/['"]/g, '') || 'Arial', value }
    );
  }, [value]);

  const filteredFonts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AVAILABLE_FONTS.filter((f) => {
      if (category !== 'all' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.label.toLowerCase().includes(q) ||
        f.value.toLowerCase().includes(q) ||
        (f.category ?? '').includes(q)
      );
    });
  }, [query, category]);

  const listNode = (
    <div className="space-y-1.5">
      <div className="relative">
        <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar fuente o firma..."
          onMouseDown={(e) => e.stopPropagation()}
          className="w-full h-7 pl-7 pr-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--layco-accent)]"
        />
      </div>

      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
        {CATEGORY_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCategory(t.id);
            }}
            className={`px-2 py-0.5 rounded-md text-[9.5px] font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
              category === t.id
                ? 'layco-pill-active'
                : 'border-slate-200 dark:border-[#252531] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-h-52 overflow-y-auto space-y-0.5 pr-0.5">
        {filteredFonts.map((f) => {
          const isSelected = activeFont.value === f.value;
          return (
            <button
              key={f.label}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(f.value);
                if (!inlineOpen) setOpen(false);
              }}
              className={`w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                isSelected
                  ? 'layco-pill-active font-semibold'
                  : 'hover:bg-[#F5F3FF] dark:hover:bg-[#191922] text-slate-800 dark:text-slate-100'
              }`}
            >
              <div className="min-w-0 flex-1">
                <span
                  className="block truncate text-[13px] leading-tight"
                  style={{ fontFamily: f.value }}
                >
                  {f.sampleText || f.label}
                </span>
                <span className="block truncate text-[9.5px] text-slate-400 dark:text-zinc-500">
                  {f.label}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {f.category === 'signature' && (
                  <Sparkles className="w-3 h-3 layco-accent-text" />
                )}
                {isSelected && <Check className="w-3.5 h-3.5 layco-accent-text" />}
              </div>
            </button>
          );
        })}
        {filteredFonts.length === 0 && (
          <p className="py-3 text-center text-[10.5px] text-slate-400">
            Sin fuentes coincidentes.
          </p>
        )}
      </div>
    </div>
  );

  if (inlineOpen) {
    return listNode;
  }

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full ${
          compact ? 'h-6.5 px-1.5' : 'h-7.5 px-2'
        } rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] flex items-center justify-between gap-1.5 cursor-pointer hover:border-[var(--layco-accent)] transition-colors`}
      >
        <span
          className="truncate text-[12px] text-slate-900 dark:text-slate-100"
          style={{ fontFamily: activeFont.value }}
        >
          {activeFont.label}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="fixed sm:absolute top-8 right-0 left-auto w-[248px] z-50 p-2 rounded-xl border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] shadow-2xl">
          {listNode}
        </div>
      )}
    </div>
  );
};
