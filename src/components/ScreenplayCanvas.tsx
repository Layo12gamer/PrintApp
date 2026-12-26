import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Minimize2,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ScreenplayBlock,
  ScreenplayDocument,
  ScreenplayElementType,
} from '../types/print';
import {
  cycleElementTypeOnTab,
  detectBlockTypeOnInput,
  getNextElementTypeOnEnter,
  getScreenplayAutocompleteSuggestions,
  normalizeCharacterKey,
  SCREENPLAY_ELEMENT_ORDER,
} from '../lib/screenplayEngine';
import {
  getScreenplayPaperDimensions,
  type PaginatedScreenplayResult,
} from '../lib/screenplayPagination';

interface ScreenplayCanvasProps {
  doc: ScreenplayDocument;
  projectName: string;
  paginated: PaginatedScreenplayResult;
  activeBlockId: string | null;
  zoom: number;
  highlightedCharacterName?: string | null;
  focusRequestCounter: number;
  onFocusBlock: (blockId: string) => void;
  onUpdateBlockText: (blockId: string, text: string, autoDetectedType?: ScreenplayElementType) => void;
  onChangeBlockType: (blockId: string, type: ScreenplayElementType) => void;
  onInsertBlockAfter: (
    afterBlockId: string,
    type: ScreenplayElementType,
    initialText?: string
  ) => string;
  onSplitBlock: (
    blockId: string,
    beforeText: string,
    afterText: string,
    nextType: ScreenplayElementType
  ) => string;
  onDeleteBlock: (blockId: string) => string | null;
  onPrevScene: () => void;
  onNextScene: () => void;
  onExitFullscreen: () => void;
  onOpenCoverEditor: () => void;
}

const PX_PER_INCH = 96;

export const ScreenplayCanvas: React.FC<ScreenplayCanvasProps> = ({
  doc,
  projectName,
  paginated,
  activeBlockId,
  zoom,
  highlightedCharacterName,
  focusRequestCounter,
  onFocusBlock,
  onUpdateBlockText,
  onChangeBlockType,
  onInsertBlockAfter,
  onSplitBlock,
  onDeleteBlock,
  onPrevScene,
  onNextScene,
  onExitFullscreen,
  onOpenCoverEditor,
}) => {
  const textareaRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map());
  const blockContainerRefs = useRef<Map<string, HTMLElement>>(new Map());
  const pendingSelectionRef = useRef<{ blockId: string; start: number; end: number } | null>(null);
  const [acIndex, setAcIndex] = useState(0);
  const [acDismissedForBlock, setAcDismissedForBlock] = useState<string | null>(null);

  const blockMap = useMemo(
    () => new Map(doc.blocks.map((b, i) => [b.id, { block: b, index: i }])),
    [doc.blocks]
  );

  const activeBlock = activeBlockId ? blockMap.get(activeBlockId)?.block ?? null : null;

  const suggestions = useMemo(() => {
    if (!activeBlock || acDismissedForBlock === activeBlock.id) return [];
    return getScreenplayAutocompleteSuggestions(doc, activeBlock.type, activeBlock.text);
  }, [doc, activeBlock, acDismissedForBlock]);

  useEffect(() => {
    setAcIndex(0);
  }, [activeBlockId, suggestions.length]);

  // Auto-resize textareas whenever content, viewMode, or zoom changes
  useLayoutEffect(() => {
    textareaRefs.current.forEach((el) => {
      el.style.height = '0px';
      el.style.height = `${Math.max(el.scrollHeight, 18)}px`;
    });
  }, [doc.blocks, doc.viewMode, doc.format, zoom, activeBlockId]);

  // Preserve caret across dynamic repagination or block creation
  useLayoutEffect(() => {
    const pending = pendingSelectionRef.current;
    if (!pending) return;
    const el = textareaRefs.current.get(pending.blockId);
    if (el) {
      el.focus({ preventScroll: false });
      try {
        el.setSelectionRange(pending.start, pending.end);
      } catch {
        // ignore selection range failure
      }
      pendingSelectionRef.current = null;
    }
  });

  // Scroll & focus when user clicks a scene/issue/search jump target
  useEffect(() => {
    if (!activeBlockId || focusRequestCounter === 0) return;
    const target =
      textareaRefs.current.get(activeBlockId) ?? blockContainerRefs.current.get(activeBlockId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (target instanceof HTMLTextAreaElement) {
        target.focus({ preventScroll: true });
      }
    }
  }, [activeBlockId, focusRequestCounter]);

  const paper = getScreenplayPaperDimensions(doc.format.paperSize);
  const pageWidthPx = paper.widthInch * PX_PER_INCH;
  const pageHeightPx = paper.heightInch * PX_PER_INCH;
  const fontSizePx = (doc.format.fontSizePt || 12) * (96 / 72);
  const lineHeightPx = (doc.format.lineHeightPt || 12) * (96 / 72);

  const highlightCharKey = highlightedCharacterName
    ? normalizeCharacterKey(highlightedCharacterName)
    : '';

  const applySuggestion = (block: ScreenplayBlock, value: string) => {
    onUpdateBlockText(block.id, value);
    setAcDismissedForBlock(block.id);
    pendingSelectionRef.current = {
      blockId: block.id,
      start: value.length,
      end: value.length,
    };
  };

  const handleBlockKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    block: ScreenplayBlock,
    blockIndex: number
  ) => {
    // Alt+ArrowUp / Alt+ArrowDown -> Jump scenes
    if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      onPrevScene();
      return;
    }
    if (e.altKey && e.key === 'ArrowDown') {
      e.preventDefault();
      onNextScene();
      return;
    }

    // Ctrl+1..9 -> Instant element type switch
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && /^[1-9]$/.test(e.key)) {
      e.preventDefault();
      const targetType = SCREENPLAY_ELEMENT_ORDER[Number(e.key) - 1];
      if (targetType) {
        onChangeBlockType(block.id, targetType);
      }
      return;
    }

    // Escape closes autocomplete or exits fullscreen
    if (e.key === 'Escape') {
      if (suggestions.length > 0) {
        e.preventDefault();
        setAcDismissedForBlock(block.id);
        return;
      }
      if (doc.viewMode === 'fullscreen') {
        e.preventDefault();
        onExitFullscreen();
      }
      return;
    }

    // Autocomplete keyboard navigation
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setAcIndex((prev) => (prev + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setAcIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
        const chosen = suggestions[acIndex];
        if (chosen && chosen.value.trim() !== block.text.trim().toUpperCase()) {
          e.preventDefault();
          applySuggestion(block, chosen.value);
          return;
        }
      }
    }

    // Tab / Shift+Tab cycles semantic element type
    if (e.key === 'Tab') {
      e.preventDefault();
      const nextType = cycleElementTypeOnTab(block.type, doc.format, e.shiftKey);
      onChangeBlockType(block.id, nextType);
      return;
    }

    // Typing '(' on empty dialogue or empty action right after character turns it into parenthetical
    const prevBlock = doc.blocks[blockIndex - 1];
    if (
      e.key === '(' &&
      block.text.trim() === '' &&
      (block.type === 'dialogue' ||
        (block.type === 'action' && prevBlock?.type === 'character'))
    ) {
      e.preventDefault();
      onChangeBlockType(block.id, 'parenthetical');
      onUpdateBlockText(block.id, '()');
      pendingSelectionRef.current = { blockId: block.id, start: 1, end: 1 };
      return;
    }

    // Enter -> Trelby semantic block flow
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const ta = e.currentTarget;
      const selStart = ta.selectionStart ?? block.text.length;
      const selEnd = ta.selectionEnd ?? block.text.length;
      const isEmpty = block.text.trim().length === 0;

      if (isEmpty) {
        const emptyTarget = getNextElementTypeOnEnter(block.type, true, doc.format);
        if (emptyTarget !== block.type) {
          onChangeBlockType(block.id, emptyTarget);
          return;
        }
      }

      const nextType = getNextElementTypeOnEnter(block.type, false, doc.format);
      if (selStart < block.text.length) {
        const before = block.text.slice(0, selStart);
        const after = block.text.slice(selEnd);
        const newId = onSplitBlock(block.id, before, after, nextType);
        pendingSelectionRef.current = { blockId: newId, start: 0, end: 0 };
      } else {
        const newId = onInsertBlockAfter(block.id, nextType, '');
        pendingSelectionRef.current = { blockId: newId, start: 0, end: 0 };
      }
      setAcDismissedForBlock(null);
      return;
    }

    // Backspace on empty block deletes block and jumps to previous
    if (e.key === 'Backspace' && block.text.length === 0 && doc.blocks.length > 1) {
      e.preventDefault();
      const focusPrevId = onDeleteBlock(block.id);
      if (focusPrevId) {
        const prevB = doc.blocks.find((b) => b.id === focusPrevId);
        const len = prevB?.text.length ?? 0;
        pendingSelectionRef.current = { blockId: focusPrevId, start: len, end: len };
      }
      return;
    }

    // Up / Down arrows at boundaries jump cleanly between blocks
    if (e.key === 'ArrowUp' && !e.shiftKey) {
      const ta = e.currentTarget;
      if ((ta.selectionStart ?? 0) === 0 && blockIndex > 0) {
        e.preventDefault();
        const prevB = doc.blocks[blockIndex - 1];
        onFocusBlock(prevB.id);
        pendingSelectionRef.current = {
          blockId: prevB.id,
          start: prevB.text.length,
          end: prevB.text.length,
        };
      }
    } else if (e.key === 'ArrowDown' && !e.shiftKey) {
      const ta = e.currentTarget;
      if (
        (ta.selectionEnd ?? 0) === block.text.length &&
        blockIndex < doc.blocks.length - 1
      ) {
        e.preventDefault();
        const nextB = doc.blocks[blockIndex + 1];
        onFocusBlock(nextB.id);
        pendingSelectionRef.current = { blockId: nextB.id, start: 0, end: 0 };
      }
    }
  };

  const handleBlockChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
    block: ScreenplayBlock,
    blockIndex: number
  ) => {
    const raw = e.target.value;
    pendingSelectionRef.current = {
      blockId: block.id,
      start: e.target.selectionStart ?? raw.length,
      end: e.target.selectionEnd ?? raw.length,
    };
    setAcDismissedForBlock(null);

    let detected: ScreenplayElementType | undefined;
    if (doc.format.smartAutoDetect) {
      const prevType = doc.blocks[blockIndex - 1]?.type;
      const auto = detectBlockTypeOnInput(raw, block.type, prevType);
      if (auto) detected = auto;
    }
    const effectiveType = detected ?? block.type;
    const rule = doc.format.elements[effectiveType];
    const finalText =
      doc.format.autoUppercase && rule.uppercase ? raw.toUpperCase() : raw;
    onUpdateBlockText(block.id, finalText, detected);
  };

  const renderBlockTextarea = (
    block: ScreenplayBlock,
    blockIndex: number,
    options?: {
      marginTopPx?: number;
      paddingLeftPx?: number;
      paddingRightPx?: number;
      showGutterBadge?: boolean;
      sceneNumberOverride?: string;
    }
  ) => {
    const rule = doc.format.elements[block.type];
    const isActive = activeBlockId === block.id;
    const isCharHighlight =
      Boolean(highlightCharKey) &&
      block.type === 'character' &&
      normalizeCharacterKey(block.text) === highlightCharKey;

    return (
      <div
        key={block.id}
        ref={(el) => {
          if (el) blockContainerRefs.current.set(block.id, el);
          else blockContainerRefs.current.delete(block.id);
        }}
        style={{
          marginTop: `${options?.marginTopPx ?? 0}px`,
          paddingLeft: `${options?.paddingLeftPx ?? 0}px`,
          paddingRight: `${options?.paddingRightPx ?? 0}px`,
        }}
        className={`relative group transition-colors ${
          block.type === 'note'
            ? 'bg-amber-50/90 border border-amber-200 rounded px-2 py-1'
            : ''
        } ${isCharHighlight ? 'bg-amber-100/70 rounded' : ''} ${
          isActive ? 'ring-1 ring-amber-400/50 rounded-xs bg-amber-50/20' : ''
        }`}
      >
        {/* Left & Right Scene Numbers on Scene Heading */}
        {block.type === 'scene' &&
          doc.format.showSceneNumbers &&
          (options?.sceneNumberOverride || block.sceneNumber) && (
            <>
              {(doc.format.sceneNumberPosition === 'left' ||
                doc.format.sceneNumberPosition === 'both') && (
                <span
                  style={{
                    left: `${0.75 * PX_PER_INCH}px`,
                    fontFamily: doc.format.fontFamily,
                    fontSize: `${fontSizePx}px`,
                    lineHeight: `${lineHeightPx}px`,
                  }}
                  className="absolute top-0 font-bold text-slate-700 select-none pointer-events-none tabular-nums"
                >
                  {options?.sceneNumberOverride || block.sceneNumber}
                </span>
              )}
              {(doc.format.sceneNumberPosition === 'right' ||
                doc.format.sceneNumberPosition === 'both') && (
                <span
                  style={{
                    right: `${0.75 * PX_PER_INCH}px`,
                    fontFamily: doc.format.fontFamily,
                    fontSize: `${fontSizePx}px`,
                    lineHeight: `${lineHeightPx}px`,
                  }}
                  className="absolute top-0 font-bold text-slate-700 select-none pointer-events-none tabular-nums"
                >
                  {options?.sceneNumberOverride || block.sceneNumber}
                </span>
              )}
            </>
          )}

        {block.bookmarked && (
          <span
            title={block.bookmarkLabel || 'Marcador'}
            className="absolute left-3 top-0.5 text-amber-500 pointer-events-none"
          >
            <Bookmark className="w-3 h-3 fill-amber-500" />
          </span>
        )}

        {options?.showGutterBadge && (
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 block mb-0.5 select-none">
            {rule.shortLabel}
            {block.type === 'scene' && block.sceneNumber ? ` #${block.sceneNumber}` : ''}
          </span>
        )}

        <textarea
          ref={(el) => {
            if (el) textareaRefs.current.set(block.id, el);
            else textareaRefs.current.delete(block.id);
          }}
          rows={1}
          value={block.text}
          placeholder={
            isActive || doc.blocks.length <= 2 ? rule.description : undefined
          }
          onFocus={() => {
            onFocusBlock(block.id);
            setAcDismissedForBlock(null);
          }}
          onChange={(e) => handleBlockChange(e, block, blockIndex)}
          onKeyDown={(e) => handleBlockKeyDown(e, block, blockIndex)}
          style={{
            fontFamily: doc.format.fontFamily,
            fontSize: `${fontSizePx}px`,
            lineHeight: `${lineHeightPx}px`,
            fontWeight: rule.bold ? 700 : 400,
            fontStyle: rule.italic ? 'italic' : 'normal',
            textAlign: rule.align,
            textTransform:
              doc.format.autoUppercase && rule.uppercase ? 'uppercase' : 'none',
          }}
          className="w-full resize-none overflow-hidden bg-transparent text-slate-950 placeholder:text-slate-300 focus:outline-none block p-0 m-0 border-0"
        />

        {/* Inline Non-Intrusive Autocomplete Popover */}
        {isActive && suggestions.length > 0 && (
          <div
            data-no-context-menu="true"
            className="absolute left-0 top-full mt-1 z-30 w-72 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden"
          >
            {suggestions.map((sug, i) => (
              <button
                key={`${sug.category}-${sug.value}`}
                type="button"
                onMouseDown={(ev) => {
                  ev.preventDefault();
                  applySuggestion(block, sug.value);
                }}
                className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                  i === acIndex
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-semibold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate font-mono">{sug.label}</span>
                <span className="text-[10px] text-slate-400 shrink-0">{sug.category}</span>
              </button>
            ))}
            <div className="px-2.5 py-1 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 flex justify-between">
              <span>Enter/Tab aceptar</span>
              <span>Esc cerrar</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCoverSheet = () => {
    if (!doc.coverPage.enabled) return null;
    return (
      <div
        onDoubleClick={onOpenCoverEditor}
        style={{
          width: `${pageWidthPx}px`,
          minHeight: `${pageHeightPx * 0.72}px`,
          fontFamily: doc.format.fontFamily,
          fontSize: `${fontSizePx}px`,
        }}
        title="Doble clic para editar la portada"
        className="bg-white text-slate-950 shadow-md border border-slate-200/90 mx-auto mb-6 relative flex flex-col justify-between p-[1in] cursor-pointer hover:border-amber-400 transition-colors"
      >
        <div className="text-[10px] text-slate-400 text-right font-sans">
          Portada del guion (doble clic para editar)
        </div>
        <div className="text-center space-y-4 my-auto py-16">
          <p className="font-bold text-base uppercase tracking-wide">
            {doc.coverPage.title || projectName}
          </p>
          {doc.coverPage.credit && <p>{doc.coverPage.credit}</p>}
          {doc.coverPage.author && <p className="font-semibold">{doc.coverPage.author}</p>}
          {doc.coverPage.source && (
            <p className="text-slate-600 pt-2">{doc.coverPage.source}</p>
          )}
        </div>
        <div className="space-y-1 text-[11pt] text-slate-700">
          {doc.coverPage.draftDate && <p>{doc.coverPage.draftDate}</p>}
          {doc.coverPage.contact && <p>{doc.coverPage.contact}</p>}
          {doc.coverPage.copyright && <p>{doc.coverPage.copyright}</p>}
        </div>
      </div>
    );
  };

  const isPaged = doc.viewMode === 'pages';
  const isDraft = doc.viewMode === 'draft';
  const isFullscreen = doc.viewMode === 'fullscreen';

  return (
    <main
      className={`flex-1 min-h-0 overflow-auto relative ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 text-slate-100'
          : 'bg-slate-200/75 dark:bg-[#0D0E14]'
      }`}
    >
      {/* Fullscreen floating bar */}
      {isFullscreen && (
        <div className="sticky top-0 z-40 h-11 px-4 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            {SCREENPLAY_ELEMENT_ORDER.slice(0, 7).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => activeBlock && onChangeBlockType(activeBlock.id, type)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  activeBlock?.type === type
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {doc.format.elements[type].shortLabel}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-400 tabular-nums">
              {paginated.totalPages} pág.
            </span>
            <button
              type="button"
              onClick={onExitFullscreen}
              className="inline-flex items-center gap-1.5 h-7 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Salir (Esc)</span>
            </button>
          </div>
        </div>
      )}

      {/* Zoom wrapper */}
      <div
        className="py-7 px-4 min-h-full flex flex-col items-center"
        style={{
          zoom: isPaged ? zoom : 1,
        }}
      >
        {isPaged ? (
          <>
            {renderCoverSheet()}
            {paginated.pages.map((page) => (
              <section
                key={`sp-page-${page.pageNumber}`}
                style={{
                  width: `${pageWidthPx}px`,
                  minHeight: `${pageHeightPx}px`,
                  paddingTop: `${doc.format.marginsInch.top * PX_PER_INCH}px`,
                  paddingBottom: `${doc.format.marginsInch.bottom * PX_PER_INCH}px`,
                }}
                className="bg-white text-slate-950 shadow-md border border-slate-200/90 mx-auto mb-6 relative"
              >
                {/* Watermark */}
                {doc.watermarkText?.trim() && (
                  <div
                    style={{ fontFamily: doc.format.fontFamily }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
                  >
                    <span className="text-5xl font-bold uppercase tracking-widest text-slate-300/35 -rotate-35">
                      {doc.watermarkText}
                    </span>
                  </div>
                )}

                {/* Running Header & Page Number */}
                {doc.format.headerText && (
                  <div
                    style={{
                      top: `${0.48 * PX_PER_INCH}px`,
                      left: `${doc.format.marginsInch.left * PX_PER_INCH}px`,
                      fontFamily: doc.format.fontFamily,
                    }}
                    className="absolute text-[10pt] text-slate-400 select-none pointer-events-none"
                  >
                    {doc.format.headerText}
                  </div>
                )}
                {doc.format.showPageNumbers &&
                  (page.pageNumber > 1 || doc.format.firstPageNumbered) && (
                    <div
                      style={{
                        top: `${0.48 * PX_PER_INCH}px`,
                        right: `${1.0 * PX_PER_INCH}px`,
                        fontFamily: doc.format.fontFamily,
                        fontSize: `${fontSizePx}px`,
                      }}
                      className="absolute text-slate-700 select-none pointer-events-none tabular-nums"
                    >
                      {page.pageNumber}.
                    </div>
                  )}

                {/* Page Slices */}
                <div className="relative z-10">
                  {page.slices.map((slice) => {
                    if (slice.isMoreMarker || slice.isContinuationHeader) {
                      return (
                        <div
                          key={slice.id}
                          style={{
                            marginTop: `${slice.spaceBeforeLines * lineHeightPx}px`,
                            paddingLeft: `${slice.leftInch * PX_PER_INCH}px`,
                            paddingRight: `${slice.rightInch * PX_PER_INCH}px`,
                            fontFamily: doc.format.fontFamily,
                            fontSize: `${fontSizePx}px`,
                            lineHeight: `${lineHeightPx}px`,
                          }}
                          className="text-slate-500 select-none pointer-events-none"
                        >
                          {slice.lines.join(' ')}
                        </div>
                      );
                    }

                    // Split continuation tail of a long dialogue block
                    if (slice.isContinuedSplit) {
                      return (
                        <div
                          key={slice.id}
                          onClick={() => {
                            onFocusBlock(slice.blockId);
                            pendingSelectionRef.current = {
                              blockId: slice.blockId,
                              start: slice.rawText.length,
                              end: slice.rawText.length,
                            };
                          }}
                          style={{
                            paddingLeft: `${slice.leftInch * PX_PER_INCH}px`,
                            paddingRight: `${slice.rightInch * PX_PER_INCH}px`,
                            fontFamily: doc.format.fontFamily,
                            fontSize: `${fontSizePx}px`,
                            lineHeight: `${lineHeightPx}px`,
                          }}
                          className="text-slate-900 cursor-text"
                        >
                          {slice.lines.map((line, i) => (
                            <div key={i}>{line || '\u00A0'}</div>
                          ))}
                        </div>
                      );
                    }

                    const entry = blockMap.get(slice.blockId);
                    if (!entry) return null;
                    return renderBlockTextarea(entry.block, entry.index, {
                      marginTopPx: slice.spaceBeforeLines * lineHeightPx,
                      paddingLeftPx: slice.leftInch * PX_PER_INCH,
                      paddingRightPx: slice.rightInch * PX_PER_INCH,
                      sceneNumberOverride: slice.sceneNumber,
                    });
                  })}
                </div>

                {/* Running Footer */}
                {doc.format.footerText && (
                  <div
                    style={{
                      bottom: `${0.42 * PX_PER_INCH}px`,
                      left: `${doc.format.marginsInch.left * PX_PER_INCH}px`,
                      fontFamily: doc.format.fontFamily,
                    }}
                    className="absolute text-[10pt] text-slate-400 select-none pointer-events-none"
                  >
                    {doc.format.footerText}
                  </div>
                )}
              </section>
            ))}
          </>
        ) : (
          /* Continuous, Draft, or Fullscreen Stream View */
          <section
            style={{
              width: isDraft ? '760px' : `${pageWidthPx}px`,
            }}
            className={`mx-auto rounded-xl border shadow-md py-8 relative ${
              isFullscreen
                ? 'bg-white text-slate-950 border-slate-700'
                : 'bg-white text-slate-950 border-slate-200 dark:border-slate-700'
            }`}
          >
            {doc.blocks.map((block, idx) => {
              const rule = doc.format.elements[block.type];
              const leftPx = isDraft ? 36 : rule.leftInch * PX_PER_INCH;
              const rightPx = isDraft ? 36 : rule.rightInch * PX_PER_INCH;
              return renderBlockTextarea(block, idx, {
                marginTopPx: idx === 0 ? 0 : rule.spaceBeforeLines * lineHeightPx,
                paddingLeftPx: leftPx,
                paddingRightPx: rightPx,
                showGutterBadge: isDraft,
              });
            })}
          </section>
        )}

        {/* Quick Append Controls at end of script */}
        <div className="mt-2 mb-12 flex items-center gap-2 flex-wrap justify-center">
          {(
            [
              { type: 'scene', label: '+ Nueva escena' },
              { type: 'action', label: '+ Acción' },
              { type: 'character', label: '+ Personaje' },
              { type: 'transition', label: '+ Transición' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.type}
              type="button"
              onClick={() => {
                const last = doc.blocks[doc.blocks.length - 1];
                if (!last) return;
                const newId = onInsertBlockAfter(
                  last.id,
                  btn.type,
                  btn.type === 'scene' ? 'INT. ' : ''
                );
                pendingSelectionRef.current = {
                  blockId: newId,
                  start: btn.type === 'scene' ? 5 : 0,
                  end: btn.type === 'scene' ? 5 : 0,
                };
              }}
              className="inline-flex items-center gap-1 h-7 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:border-amber-500 cursor-pointer"
            >
              <Plus className="w-3 h-3 text-amber-600" />
              <span>{btn.label.replace('+ ', '')}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Floating Keyboard Status Strip */}
      <div className="sticky bottom-3 mx-auto w-fit max-w-[95%] px-3 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300 backdrop-blur-xs">
        <span className="font-semibold text-amber-700 dark:text-amber-300">
          {activeBlock ? doc.format.elements[activeBlock.type].label : 'Guion'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="hidden sm:inline">Tab: cambiar elemento</span>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">Enter: siguiente bloque</span>
        <span aria-hidden="true" className="hidden md:inline">·</span>
        <span className="hidden md:inline">Ctrl+1..9: formato rápido</span>
        <div className="flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={onPrevScene}
            title="Escena anterior (Alt+Arriba)"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onNextScene}
            title="Siguiente escena (Alt+Abajo)"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          {activeBlock && doc.blocks.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteBlock(activeBlock.id)}
              title="Eliminar bloque actual"
              className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-red-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </main>
  );
};
