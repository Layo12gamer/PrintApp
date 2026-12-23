import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  FileText,
  Info,
  Layers,
  Loader2,
  Square,
  X,
} from 'lucide-react';
import type { ParsedImportDocument } from '../lib/documentImporter';

export type ImportInsertionMode = 'append' | 'after-current' | 'prepend';

interface ImportPageSelectorModalProps {
  isOpen: boolean;
  isLoading?: boolean;
  loadingFileName?: string;
  parsedDocument: ParsedImportDocument | null;
  currentPageNumber?: number;
  onCancel: () => void;
  onConfirmImport: (
    selectedPageNumbers: number[],
    insertionMode: ImportInsertionMode
  ) => void;
}

function parsePageRangeInput(raw: string, maxPage: number): number[] {
  const result = new Set<number>();
  const parts = raw.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const rangeMatch = trimmed.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, Math.min(maxPage, parseInt(rangeMatch[1], 10)));
      const end = Math.max(1, Math.min(maxPage, parseInt(rangeMatch[2], 10)));
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let i = lo; i <= hi; i++) result.add(i);
    } else if (/^\d+$/.test(trimmed)) {
      const n = parseInt(trimmed, 10);
      if (n >= 1 && n <= maxPage) result.add(n);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export const ImportPageSelectorModal: React.FC<ImportPageSelectorModalProps> = ({
  isOpen,
  isLoading = false,
  loadingFileName,
  parsedDocument,
  currentPageNumber = 1,
  onCancel,
  onConfirmImport,
}) => {
  const [importMode, setImportMode] = useState<'all' | 'custom'>('all');
  const [selectedSet, setSelectedSet] = useState<Set<number>>(new Set());
  const [rangeInput, setRangeInput] = useState('');
  const [insertionMode, setInsertionMode] =
    useState<ImportInsertionMode>('append');
  const [lastClickedPage, setLastClickedPage] = useState<number | null>(null);

  useEffect(() => {
    if (parsedDocument) {
      const allNums = parsedDocument.pages.map((p) => p.pageNumber);
      setSelectedSet(new Set(allNums));
      setImportMode(allNums.length > 1 ? 'custom' : 'all');
      setRangeInput(
        allNums.length > 1 ? `1-${allNums.length}` : String(allNums[0] ?? 1)
      );
      setLastClickedPage(null);
    }
  }, [parsedDocument]);

  const orderedSelected = useMemo(() => {
    if (!parsedDocument) return [];
    if (importMode === 'all') {
      return parsedDocument.pages.map((p) => p.pageNumber);
    }
    return parsedDocument.pages
      .map((p) => p.pageNumber)
      .filter((num) => selectedSet.has(num));
  }, [parsedDocument, importMode, selectedSet]);

  if (!isOpen) return null;

  const togglePage = (pageNum: number, shiftKey: boolean) => {
    setImportMode('custom');
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastClickedPage !== null) {
        const lo = Math.min(lastClickedPage, pageNum);
        const hi = Math.max(lastClickedPage, pageNum);
        for (let i = lo; i <= hi; i++) next.add(i);
      } else if (next.has(pageNum)) {
        next.delete(pageNum);
      } else {
        next.add(pageNum);
      }
      return next;
    });
    setLastClickedPage(pageNum);
  };

  const handleSelectAll = () => {
    if (!parsedDocument) return;
    setSelectedSet(new Set(parsedDocument.pages.map((p) => p.pageNumber)));
  };

  const handleDeselectAll = () => {
    setImportMode('custom');
    setSelectedSet(new Set());
  };

  const handleApplyRange = () => {
    if (!parsedDocument) return;
    const nums = parsePageRangeInput(rangeInput, parsedDocument.totalPages);
    setImportMode('custom');
    setSelectedSet(new Set(nums));
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLoading) onCancel();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col layco-panel border rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between gap-4 layco-header-grad">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl layco-accent-btn flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                Importar documento al proyecto
              </h2>
              <p className="text-xs text-slate-600 dark:text-zinc-400 truncate">
                {parsedDocument
                  ? `${parsedDocument.fileName} · ${parsedDocument.fileKind.toUpperCase()} · ${parsedDocument.totalPages} ${parsedDocument.totalPages === 1 ? 'página' : 'páginas'}`
                  : loadingFileName || 'Analizando documento...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="w-8 h-8 rounded-xl layco-neutral-btn flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading || !parsedDocument ? (
          <div className="flex-1 py-20 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Extrayendo páginas, texto y gráficos de {loadingFileName || 'documento'}...
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Generando miniaturas reales y preparando las capas editables del documento.
            </p>
          </div>
        ) : (
          <>
            {/* Mode & Range Controls */}
            <div className="px-6 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setImportMode('all');
                    handleSelectAll();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    importMode === 'all'
                      ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-200 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Importar documento completo
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('custom')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    importMode === 'custom'
                      ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-200 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Seleccionar páginas
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-violet-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-violet-600" />
                  Seleccionar todas
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                  Deseleccionar todas
                </button>

                <div className="flex items-center gap-1.5 ml-1">
                  <input
                    type="text"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyRange();
                    }}
                    placeholder="ej. 1, 3-5"
                    className="w-28 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={handleApplyRange}
                    className="h-8 px-2.5 rounded-lg border border-violet-200 dark:border-violet-800 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 whitespace-nowrap shrink-0"
                  >
                    Aplicar rango
                  </button>
                </div>
              </div>
            </div>

            {parsedDocument.globalNotes.length > 0 && (
              <div className="mx-6 mt-3 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <div>{parsedDocument.globalNotes.join(' ')}</div>
              </div>
            )}

            {/* Visual Page Thumbnail Grid */}
            <div className="flex-1 overflow-y-auto p-6 layco-shell-bg">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {parsedDocument.pages.map((page) => {
                  const isChecked =
                    importMode === 'all' || selectedSet.has(page.pageNumber);
                  const textCount = page.elements.filter((e) => e.kind === 'text').length;
                  const imgCount = page.elements.filter((e) => e.kind === 'image').length;
                  const ratio =
                    Math.max(40, page.widthMm) / Math.max(40, page.heightMm);
                  return (
                    <button
                      key={page.pageNumber}
                      type="button"
                      onClick={(e) => togglePage(page.pageNumber, e.shiftKey)}
                      className={`group relative flex flex-col rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        isChecked
                          ? 'layco-card-grad border-[var(--layco-accent)] ring-2 ring-[var(--layco-accent-ring)] shadow-sm'
                          : 'layco-card-grad opacity-65 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-zinc-100 tabular-nums">
                          Página {page.pageNumber}
                        </span>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                            isChecked
                              ? 'border-transparent layco-accent-btn'
                              : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-[#14141F]'
                          }`}
                        >
                          {isChecked && (
                            <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M2.5 6L5 8.5L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                      </div>

                      <div className="w-full h-36 rounded-lg overflow-hidden border border-slate-200 dark:border-[#2C2C3E] bg-slate-100 dark:bg-[#0D0D14] flex items-center justify-center p-1.5">
                        <div
                          className="h-full max-w-full bg-white shadow-xs overflow-hidden flex items-center justify-center"
                          style={{ aspectRatio: `${ratio}` }}
                        >
                          <img
                            src={page.previewDataUrl}
                            alt={`Página ${page.pageNumber}`}
                            className="w-full h-full object-contain"
                            draggable={false}
                          />
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[10.5px] text-slate-600 dark:text-zinc-400 tabular-nums">
                        <span className="font-semibold">{page.paperPreset}</span>
                        <span>
                          {Math.round(page.widthMm)}×{Math.round(page.heightMm)} mm
                        </span>
                      </div>

                      {(textCount > 0 || imgCount > 0) && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {textCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#1A1A28] text-[9.5px] font-medium text-slate-600 dark:text-zinc-300">
                              {textCount} texto{textCount === 1 ? '' : 's'}
                            </span>
                          )}
                          {imgCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#1A1A28] text-[9.5px] font-medium text-slate-600 dark:text-zinc-300">
                              {imgCount} img
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t layco-header-grad flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                  {orderedSelected.length} de {parsedDocument.totalPages}{' '}
                  {orderedSelected.length === 1 ? 'página seleccionada' : 'páginas seleccionadas'}
                  {orderedSelected.length > 0 && (
                    <span className="ml-2 text-slate-400 font-normal">
                      · Orden original conservado
                    </span>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Layers className="w-3.5 h-3.5 text-violet-600" />
                  <span>Insertar:</span>
                  <select
                    value={insertionMode}
                    onChange={(e) =>
                      setInsertionMode(e.target.value as ImportInsertionMode)
                    }
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
                  >
                    <option value="append">Al final del documento</option>
                    <option value="after-current">
                      Después de la página actual ({currentPageNumber})
                    </option>
                    <option value="prepend">Al principio del documento</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={orderedSelected.length === 0}
                  onClick={() =>
                    onConfirmImport(orderedSelected, insertionMode)
                  }
                  className="px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  Importar {orderedSelected.length}{' '}
                  {orderedSelected.length === 1 ? 'página' : 'páginas'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
