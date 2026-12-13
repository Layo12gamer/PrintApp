import React, { useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  CopyPlus,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import type { PageDocument, UnitType } from '../types/print';
import { fromMm } from '../lib/paperFormats';

interface PageStripProps {
  pages: PageDocument[];
  activePageId: string;
  unit: UnitType;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onMovePage: (pageId: string, direction: 'up' | 'down') => void;
  onTogglePagePrint: (pageId: string) => void;
}

export const PageStrip: React.FC<PageStripProps> = ({
  pages,
  activePageId,
  unit,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onTogglePagePrint,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <aside className="w-52 bg-white border-r border-slate-200 flex flex-col shrink-0 select-none">
      <div className="px-3 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold text-slate-900">Páginas</h2>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {pages.filter((p) => p.selectedForPrint).length} de {pages.length} para imprimir
          </p>
        </div>
        <button
          type="button"
          onClick={onAddPage}
          title="Añadir nueva página"
          className="inline-flex items-center gap-1 h-7 px-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nueva</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;
          const isPortrait = page.heightMm >= page.widthMm;

          return (
            <div
              key={page.id}
              onClick={() => onSelectPage(page.id)}
              className={`group rounded-lg border p-2 cursor-pointer transition-colors ${
                isActive
                  ? 'border-[#2563EB] bg-blue-50/40'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              {/* Thumbnail */}
              <div className="w-full h-28 bg-slate-100 rounded border border-slate-200/80 flex items-center justify-center overflow-hidden mb-2 p-1.5">
                {page.thumbnailDataUrl ? (
                  <img
                    src={page.thumbnailDataUrl}
                    alt={page.title}
                    className="max-h-full max-w-full object-contain bg-white shadow-sm border border-slate-200"
                  />
                ) : (
                  <div
                    className="bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[10px] text-slate-400"
                    style={{
                      width: isPortrait ? '56px' : '82px',
                      height: isPortrait ? '82px' : '56px',
                    }}
                  >
                    {page.elements.length === 0
                      ? 'Vacía'
                      : `${page.elements.length} img`}
                  </div>
                )}
              </div>

              {/* Page Meta & Controls */}
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePagePrint(page.id);
                  }}
                  title={
                    page.selectedForPrint
                      ? 'Incluida al imprimir (clic para excluir)'
                      : 'Excluida al imprimir (clic para incluir)'
                  }
                  className="inline-flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                >
                  {page.selectedForPrint ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="text-xs font-medium text-slate-800 truncate">
                    {index + 1}. {page.title}
                  </span>
                </button>
              </div>

              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                <span>
                  {page.paperPreset} · {fromMm(page.widthMm, unit)}×
                  {fromMm(page.heightMm, unit)}
                </span>
              </div>

              {/* Reorder / Duplicate / Delete Row */}
              <div
                className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => onMovePage(page.id, 'up')}
                    title="Mover página arriba"
                    aria-label="Mover arriba"
                    className="p-1 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === pages.length - 1}
                    onClick={() => onMovePage(page.id, 'down')}
                    title="Mover página abajo"
                    aria-label="Mover abajo"
                    className="p-1 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onDuplicatePage(page.id)}
                    title="Duplicar página"
                    aria-label="Duplicar página"
                    className="p-1 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  >
                    <CopyPlus className="w-3.5 h-3.5" />
                  </button>
                  {pages.length > 1 &&
                    (confirmDeleteId === page.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePage(page.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-medium cursor-pointer"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(page.id)}
                        title="Eliminar página"
                        aria-label="Eliminar página"
                        className="p-1 rounded text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
