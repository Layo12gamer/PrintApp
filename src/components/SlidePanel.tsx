import React, { useState } from 'react';
import {
  ChevronLeft,
  ClipboardPaste,
  Copy,
  Eye,
  EyeOff,
  FolderPlus,
  LayoutGrid,
  LayoutTemplate,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  PageDocument,
  PrintProject,
  SlideLayoutId,
  SlideSection,
} from '../types/print';
import { PageSheetRenderer } from './PageSheetRenderer';

interface SlidePanelProps {
  project: PrintProject;
  activeSlideId: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onSelectSlide: (id: string) => void;
  onAddSlide: (layoutId?: SlideLayoutId) => void;
  onDuplicateSlide: (id: string) => void;
  onDeleteSlides: (ids: string[]) => void;
  onReorderSlides: (movingIds: string[], targetIndex: number) => void;
  onToggleHideSlide: (id: string) => void;
  onAddSection: (name: string) => void;
  onToggleSection: (sectionId: string) => void;
  onAssignSlideLayout?: (slideId: string, layoutId: SlideLayoutId) => void;
  onCopySlides?: (ids: string[]) => void;
  onPasteSlides?: () => void;
  hasCopiedSlides?: boolean;
  onOpenTransitionPanel?: () => void;
}

const LAYOUT_OPTIONS: Array<{ id: SlideLayoutId; label: string }> = [
  { id: 'title', label: 'Portada' },
  { id: 'title-content', label: 'Título y contenido' },
  { id: 'two-column', label: 'Dos columnas' },
  { id: 'kpi-dashboard', label: 'Panel KPI' },
  { id: 'timeline', label: 'Línea de tiempo' },
  { id: 'quote', label: 'Cita destacada' },
  { id: 'blank', label: 'En blanco' },
];

export const SlidePanel: React.FC<SlidePanelProps> = ({
  project,
  activeSlideId,
  collapsed = false,
  onToggleCollapse,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlides,
  onReorderSlides,
  onToggleHideSlide,
  onAddSection,
  onToggleSection,
  onCopySlides,
  onPasteSlides,
  hasCopiedSlides = false,
  onOpenTransitionPanel,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([activeSlideId]);
  const [draggingIds, setDraggingIds] = useState<string[]>([]);
  const [dropBeforeIdx, setDropBeforeIdx] = useState<number | null>(null);
  const [sorterOpen, setSorterOpen] = useState(false);
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);
  const sections: SlideSection[] = project.presentationSettings?.sections ?? [];

  if (collapsed) return null;

  const isSelected = (id: string) => id === activeSlideId || selectedIds.includes(id);

  const handleCardClick = (slide: PageDocument, idx: number, e: React.MouseEvent) => {
    if (e.shiftKey && selectedIds.length > 0) {
      const lastId = selectedIds[selectedIds.length - 1];
      const lastIdx = project.pages.findIndex((p) => p.id === lastId);
      if (lastIdx >= 0) {
        const start = Math.min(lastIdx, idx);
        const end = Math.max(lastIdx, idx);
        setSelectedIds(project.pages.slice(start, end + 1).map((p) => p.id));
        onSelectSlide(slide.id);
        return;
      }
    }
    if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) =>
        prev.includes(slide.id)
          ? prev.length > 1
            ? prev.filter((id) => id !== slide.id)
            : prev
          : [...prev, slide.id]
      );
      onSelectSlide(slide.id);
      return;
    }
    setSelectedIds([slide.id]);
    onSelectSlide(slide.id);
  };

  const renderSlideCard = (slide: PageDocument, idx: number, compact = false) => {
    const active = slide.id === activeSlideId;
    const multiSel = isSelected(slide.id);
    const tr = slide.transition;
    const hasAnim = slide.elements.some((e) => (e.animations?.length ?? 0) > 0);
    const thumbW = compact ? 220 : 184;
    const thumbH = Math.round(thumbW * (slide.heightMm / Math.max(1, slide.widthMm)));
    const showLineBefore = dropBeforeIdx === idx && draggingIds.length > 0;
    const showLineAfter =
      dropBeforeIdx === idx + 1 && idx === project.pages.length - 1 && draggingIds.length > 0;

    return (
      <div key={slide.id} className="relative">
        {showLineBefore && !compact && (
          <div className="h-[3px] mx-1 mb-1 rounded-full bg-blue-600 shadow-xs" />
        )}
        <div
          draggable
          onDragStart={(e) => {
            const moving = selectedIds.includes(slide.id) ? selectedIds : [slide.id];
            setDraggingIds(moving);
            e.dataTransfer.effectAllowed = 'move';
            try {
              e.dataTransfer.setData('text/plain', moving.join(','));
            } catch {
              // ignore
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            const rect = e.currentTarget.getBoundingClientRect();
            const isAfter = e.clientY > rect.top + rect.height / 2;
            setDropBeforeIdx(isAfter ? idx + 1 : idx);
          }}
          onDragEnd={() => {
            setDraggingIds([]);
            setDropBeforeIdx(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (draggingIds.length > 0 && dropBeforeIdx !== null) {
              onReorderSlides(draggingIds, dropBeforeIdx);
            }
            setDraggingIds([]);
            setDropBeforeIdx(null);
          }}
          onClick={(e) => handleCardClick(slide, idx, e)}
          className={`group relative rounded-xl p-1.5 border transition-all cursor-pointer ${
            active
              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500/40'
              : multiSel
                ? 'border-blue-400 bg-blue-50/30 dark:bg-blue-950/15'
                : 'border-slate-200 dark:border-[#262535] bg-white dark:bg-[#13131A] hover:border-blue-400/70'
          } ${slide.hidden ? 'opacity-50' : ''} ${draggingIds.includes(slide.id) ? 'opacity-40 scale-[0.98]' : ''}`}
        >
          <div className="flex items-start gap-2">
            <div className="flex flex-col items-center pt-1 w-5 shrink-0 gap-1">
              <span
                className={`text-[10px] font-bold tabular-nums ${
                  active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'
                }`}
              >
                {idx + 1}
              </span>
              {tr && tr.type !== 'none' && (
                <button
                  type="button"
                  title={`Transición: ${tr.type}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSlide(slide.id);
                    onOpenTransitionPanel?.();
                  }}
                  className="text-amber-500 hover:scale-110 transition-transform cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                </button>
              )}
            </div>
            <div className="flex-1 min-w-0 rounded-md overflow-hidden border border-slate-200/80 dark:border-[#2A293A] bg-white flex items-center justify-center relative">
              <PageSheetRenderer
                project={project}
                page={slide}
                widthPx={thumbW}
                heightPx={thumbH}
                showMarginGuides={false}
                isFinalStatic
              />
              {slide.hidden && (
                <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center text-[10px] font-semibold text-white">
                  Oculta
                </div>
              )}
              {hasAnim && (
                <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-slate-900/75 text-[9px] text-white font-medium">
                  Anim
                </span>
              )}
            </div>
          </div>

          {/* Hover quick actions */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 flex items-center gap-0.5 bg-white/95 dark:bg-[#191923]/95 border border-slate-200 dark:border-[#2E2D3F] rounded-md p-0.5 shadow-sm transition-opacity">
            <button
              type="button"
              title="Duplicar diapositiva"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicateSlide(slide.id);
              }}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#252534] text-slate-600 dark:text-zinc-300 cursor-pointer"
            >
              <Copy className="w-3 h-3" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              title={slide.hidden ? 'Mostrar diapositiva' : 'Ocultar diapositiva'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleHideSlide(slide.id);
              }}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#252534] text-slate-600 dark:text-zinc-300 cursor-pointer"
            >
              {slide.hidden ? <Eye className="w-3 h-3" strokeWidth={1.75} /> : <EyeOff className="w-3 h-3" strokeWidth={1.75} />}
            </button>
            {project.pages.length > 1 && (
              <button
                type="button"
                title={selectedIds.length > 1 && selectedIds.includes(slide.id) ? `Eliminar ${selectedIds.length} diapositivas` : 'Eliminar diapositiva'}
                onClick={(e) => {
                  e.stopPropagation();
                  const ids = selectedIds.includes(slide.id) ? selectedIds : [slide.id];
                  onDeleteSlides(ids);
                  setSelectedIds([]);
                }}
                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
        {showLineAfter && !compact && (
          <div className="h-[3px] mx-1 mt-1 rounded-full bg-blue-600 shadow-xs" />
        )}
      </div>
    );
  };

  return (
    <>
      <aside className="w-[238px] shrink-0 h-full border-r border-slate-200 dark:border-[#232232] bg-slate-50/85 dark:bg-[#0B0B10] flex flex-col">
        {/* Header toolbar */}
        <div className="px-2.5 py-2 border-b border-slate-200 dark:border-[#232232] flex items-center justify-between gap-1 shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-200 tabular-nums truncate">
              Diapositivas ({project.pages.length})
            </span>
            {selectedIds.length > 1 && (
              <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400">
                · {selectedIds.length} sel.
              </span>
            )}
          </div>
          <div className="flex items-center gap-0.5 relative">
            <button
              type="button"
              title="Nueva diapositiva"
              onClick={() => onAddSlide('title-content')}
              className="p-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              title="Elegir diseño de diapositiva"
              onClick={() => setLayoutMenuOpen((v) => !v)}
              className="p-1.5 rounded-md hover:bg-slate-200/70 dark:hover:bg-[#1B1B26] text-slate-600 dark:text-zinc-300 cursor-pointer"
            >
              <LayoutTemplate className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              title="Añadir sección"
              onClick={() => onAddSection(`Sección ${sections.length + 1}`)}
              className="p-1.5 rounded-md hover:bg-slate-200/70 dark:hover:bg-[#1B1B26] text-slate-600 dark:text-zinc-300 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              title="Clasificador en cuadrícula"
              onClick={() => setSorterOpen(true)}
              className="p-1.5 rounded-md hover:bg-slate-200/70 dark:hover:bg-[#1B1B26] text-slate-600 dark:text-zinc-300 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
            {onToggleCollapse && (
              <button
                type="button"
                title="Ocultar panel de diapositivas"
                onClick={onToggleCollapse}
                className="p-1.5 rounded-md hover:bg-slate-200/70 dark:hover:bg-[#1B1B26] text-slate-500 dark:text-zinc-400 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}

            {layoutMenuOpen && (
              <div className="absolute right-0 top-9 z-40 w-44 rounded-xl border border-slate-200 dark:border-[#2B2A3C] bg-white dark:bg-[#14141C] shadow-xl p-1">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setLayoutMenuOpen(false);
                      onAddSlide(opt.id);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#20202C] cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Multi-select / Clipboard subtle bar */}
        {(onCopySlides || onPasteSlides) && (selectedIds.length > 1 || hasCopiedSlides) && (
          <div className="px-2.5 py-1.5 border-b border-slate-200/80 dark:border-[#1F1E2E] flex items-center justify-between gap-1 text-[10.5px] bg-white/70 dark:bg-[#101018]">
            {onCopySlides && (
              <button
                type="button"
                onClick={() => onCopySlides(selectedIds.length > 0 ? selectedIds : [activeSlideId])}
                className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-300 hover:text-blue-600 cursor-pointer"
              >
                <Copy className="w-3 h-3" strokeWidth={1.75} />
                Copiar ({selectedIds.length || 1})
              </button>
            )}
            {onPasteSlides && hasCopiedSlides && (
              <button
                type="button"
                onClick={onPasteSlides}
                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold cursor-pointer"
              >
                <ClipboardPaste className="w-3 h-3" strokeWidth={1.75} />
                Pegar
              </button>
            )}
          </div>
        )}

        {/* Scrollable filmstrip */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {sections.map((sec) => {
            const secSlides = project.pages
              .map((p, idx) => ({ p, idx }))
              .filter((x) => x.p.sectionId === sec.id);
            return (
              <div key={sec.id} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => onToggleSection(sec.id)}
                  className="w-full flex items-center justify-between px-1.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:bg-slate-200/60 dark:hover:bg-[#1A1A25] cursor-pointer"
                >
                  <span className="truncate">{sec.name}</span>
                  <span>{sec.collapsed ? '+' : '−'}</span>
                </button>
                {!sec.collapsed && secSlides.map((x) => renderSlideCard(x.p, x.idx))}
              </div>
            );
          })}

          {project.pages
            .map((p, idx) => ({ p, idx }))
            .filter((x) => !x.p.sectionId || !sections.some((s) => s.id === x.p.sectionId))
            .map((x) => renderSlideCard(x.p, x.idx))}
        </div>
      </aside>

      {/* Grid Slide Sorter Modal */}
      {sorterOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSorterOpen(false);
          }}
        >
          <div className="w-full max-w-5xl max-h-[85vh] rounded-2xl bg-white dark:bg-[#0E0E14] border border-slate-200 dark:border-[#2A283A] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-[#252436] flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Clasificador de diapositivas (arrastra para reordenar)
              </h3>
              <button
                type="button"
                onClick={() => setSorterOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1B1B26] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {project.pages.map((slide, idx) => renderSlideCard(slide, idx, true))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
