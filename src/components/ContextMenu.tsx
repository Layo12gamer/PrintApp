import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  Bold,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Copy,
  CopyPlus,
  CreditCard,
  Crop,
  Download,
  FilePlus2,
  FileText,
  FlipHorizontal2,
  FlipVertical2,
  Grid2x2,
  Group,
  Highlighter,
  ImagePlus,
  Italic,
  Layers,
  Link2,
  Lock,
  Maximize2,
  MessageSquarePlus,
  Move,
  Palette,
  PenTool,
  Redo2,
  RefreshCw,
  RotateCw,
  Ruler,
  Scissors,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Square,
  Table2,
  Trash2,
  Type,
  Underline,
  Undo2,
  Ungroup,
  Unlock,
  Unlink,
} from 'lucide-react';
import type { ImageWrapMode, PageDocument, PageElement } from '../types/print';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
} from '../types/print';
import { findFontMeta } from '../lib/textStyles';
import { FontFamilyPicker } from './FontFamilyPicker';

export type ContextMenuKind =
  | 'image'
  | 'text'
  | 'text-selection'
  | 'shape'
  | 'multi'
  | 'grid'
  | 'page'
  | 'empty';

export type ContextMenuAction =
  | 'undo'
  | 'redo'
  | 'cut'
  | 'copy'
  | 'duplicate'
  | 'paste'
  | 'selectAll'
  | 'selectAllPage'
  | 'selectAllProject'
  | 'group'
  | 'ungroup'
  | 'editText'
  | 'insertText'
  | 'toggleDocumentBody'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'textColor'
  | 'highlightColor'
  | 'insertLink'
  | 'paragraphOptions'
  | 'crop'
  | 'replaceImage'
  | 'wrapInline'
  | 'wrapSquare'
  | 'wrapTight'
  | 'wrapTopBottom'
  | 'wrapBehind'
  | 'wrapInFront'
  | 'positionFixed'
  | 'positionMoveWithText'
  | 'fitMargins'
  | 'fitPage'
  | 'openProperties'
  | 'openFormat'
  | 'openBorders'
  | 'flipH'
  | 'flipV'
  | 'rotate90'
  | 'editVectorNodes'
  | 'saveAsImage'
  | 'toggleLock'
  | 'alignLeft'
  | 'alignCenterH'
  | 'alignRight'
  | 'alignTop'
  | 'alignCenterV'
  | 'alignBottom'
  | 'distributeH'
  | 'distributeV'
  | 'bringToFront'
  | 'bringForward'
  | 'sendBackward'
  | 'sendToBack'
  | 'syncGridSizes'
  | 'applyStyleToGrid'
  | 'fillGridCopies'
  | 'unlinkFromGrid'
  | 'openTemplatesPanel'
  | 'delete'
  | 'addPage'
  | 'duplicatePage'
  | 'movePageUp'
  | 'movePageDown'
  | 'togglePagePrint'
  | 'deletePage'
  | 'paperSettings'
  | 'toggleOrientation'
  | 'toggleGrid'
  | 'toggleRulers'
  | 'toggleMarginGuides'
  | 'zoomFull'
  | 'zoom100'
  | 'insertImage'
  | 'insertShape'
  | 'insertTextBox'
  | 'insertTable'
  | 'customizeUniqueHeader'
  | 'customizeUniqueFooter'
  | 'editCardSingle'
  | 'editCardAll'
  | 'leaveComment'
  | 'modifyImageAi'
  | 'viewImage';

export interface ContextMenuState {
  x: number;
  y: number;
  kind: ContextMenuKind;
  targetElement: PageElement | null;
  targetPage?: PageDocument | null;
}

interface ContextMenuProps {
  x: number;
  y: number;
  kind: ContextMenuKind;
  targetElement: PageElement | null;
  selectedElements: PageElement[];
  targetPage: PageDocument | null;
  activePage: PageDocument;
  totalPages: number;
  pageIndex?: number;
  canUndo?: boolean;
  canRedo?: boolean;
  canPaste: boolean;
  canCutOrCopy?: boolean;
  showGrid: boolean;
  showRulers: boolean;
  showMarginGuides: boolean;
  currentFontFamily?: string;
  onSelectFontFamily?: (fontFamily: string) => void;
  onAction: (action: ContextMenuAction) => void;
  onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  kind,
  targetElement,
  selectedElements,
  targetPage,
  activePage,
  totalPages,
  pageIndex = 0,
  canUndo = false,
  canRedo = false,
  canPaste,
  canCutOrCopy = false,
  currentFontFamily,
  onSelectFontFamily,
  onAction,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [fontSubmenuOpen, setFontSubmenuOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number }>({
    left: x,
    top: y,
  });

  useEffect(() => {
    setFontSubmenuOpen(false);
  }, [x, y, kind, targetElement?.id]);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 10;
    let nextLeft = x;
    let nextTop = y;
    if (x + rect.width + pad > window.innerWidth) {
      nextLeft = Math.max(pad, x - rect.width);
    }
    if (y + rect.height + pad > window.innerHeight) {
      nextTop = Math.max(pad, window.innerHeight - rect.height - pad);
    }
    setCoords({
      left: Math.max(pad, Math.min(nextLeft, window.innerWidth - rect.width - pad)),
      top: Math.max(pad, Math.min(nextTop, window.innerHeight - rect.height - pad)),
    });
  }, [x, y, kind, targetElement?.id, selectedElements.length, fontSubmenuOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        !(target instanceof Element && target.closest('[data-layco-font-submenu="true"]'))
      ) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const handleWindowChange = () => onClose();

    window.addEventListener('pointerdown', handleOutside, true);
    window.addEventListener('keydown', handleEsc, true);
    window.addEventListener('blur', handleWindowChange);
    window.addEventListener('resize', handleWindowChange);
    return () => {
      window.removeEventListener('pointerdown', handleOutside, true);
      window.removeEventListener('keydown', handleEsc, true);
      window.removeEventListener('blur', handleWindowChange);
      window.removeEventListener('resize', handleWindowChange);
    };
  }, [onClose]);

  const itemCls =
    'w-full px-3 py-1.5 text-left text-xs text-slate-700 dark:text-zinc-200 hover:bg-[#F5F3FF] dark:hover:bg-[#191922] hover:text-[var(--layco-accent)] dark:hover:text-[var(--layco-accent)] flex items-center justify-between gap-3 cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-colors';

  const labelLeftCls = 'inline-flex items-center gap-2 min-w-0 truncate';
  const kbdCls = 'text-[10px] font-mono text-slate-400 dark:text-zinc-500 shrink-0';
  const divider = <div className="my-1 border-t border-slate-100 dark:border-[#252531]" />;

  const activeSubject = targetElement ?? selectedElements[0] ?? null;
  const hasGroupMember =
    selectedElements.some((el) => Boolean(el.groupId)) ||
    Boolean(targetElement?.groupId);
  const allLocked =
    selectedElements.length > 0
      ? selectedElements.every(
          (el) => el.anchoring?.lockPosition || el.anchoring?.lockSize
        )
      : Boolean(
          targetElement?.anchoring?.lockPosition ||
            targetElement?.anchoring?.lockSize
        );
  const hasGridContext =
    kind === 'grid' ||
    Boolean(targetElement?.templateGroupId) ||
    Boolean(activePage.templateConfig && targetElement && isImageElement(targetElement));

  const renderLayerStrip = () => (
    <div className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-zinc-300">
      <span className="inline-flex items-center gap-1.5">
        <Layers className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
        <span>Organizar</span>
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          title="Traer al frente"
          onClick={() => onAction('bringToFront')}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#191922] hover:bg-[#EDE9FE] dark:hover:bg-[#252531] text-[10px] cursor-pointer"
        >
          Frente
        </button>
        <button
          type="button"
          title="Subir un nivel"
          onClick={() => onAction('bringForward')}
          className="p-1 rounded bg-slate-100 dark:bg-[#191922] hover:bg-[#EDE9FE] dark:hover:bg-[#252531] cursor-pointer"
        >
          <ArrowUp className="w-3 h-3" />
        </button>
        <button
          type="button"
          title="Bajar un nivel"
          onClick={() => onAction('sendBackward')}
          className="p-1 rounded bg-slate-100 dark:bg-[#191922] hover:bg-[#EDE9FE] dark:hover:bg-[#252531] cursor-pointer"
        >
          <ArrowDown className="w-3 h-3" />
        </button>
        <button
          type="button"
          title="Enviar al fondo"
          onClick={() => onAction('sendToBack')}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#191922] hover:bg-[#EDE9FE] dark:hover:bg-[#252531] text-[10px] cursor-pointer"
        >
          Fondo
        </button>
      </div>
    </div>
  );

  const pageTarget = targetPage ?? activePage;

  const headerTitle = (() => {
    switch (kind) {
      case 'multi':
        return `Selección múltiple (${selectedElements.length})`;
      case 'grid':
        return `Cuadrícula · ${activeSubject?.name ?? 'Plantilla'}`;
      case 'image':
        return `Imagen · ${activeSubject?.name ?? ''}`;
      case 'text-selection':
        return 'Texto seleccionado';
      case 'text':
        return activeSubject
          ? `Cuadro de texto · ${activeSubject.name}`
          : 'Documento de página';
      case 'shape':
        if (activeSubject && isIconElement(activeSubject)) {
          return `Icono · ${activeSubject.name}`;
        }
        if (activeSubject && isDrawingElement(activeSubject)) {
          return `Trazo · ${activeSubject.name}`;
        }
        return `Forma · ${activeSubject?.name ?? ''}`;
      case 'page':
        return `Página ${pageIndex + 1} · ${pageTarget.title}`;
      case 'empty':
      default:
        return `Página · ${activePage.title}`;
    }
  })();

  return (
    <div
      ref={menuRef}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: coords.left, top: coords.top }}
      className="fixed z-50 w-68 max-h-[86vh] overflow-y-auto rounded-2xl border border-[#DDD6FE]/90 dark:border-[#252531] bg-gradient-to-b from-white via-white to-[#FAF9FE] dark:from-[#0B0B0F] dark:via-[#0B0B0F] dark:to-[#07070A] backdrop-blur-md shadow-[0_18px_42px_-10px_rgba(0,0,0,0.55)] py-1.5 select-none"
    >
      <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wide layco-accent-text truncate bg-gradient-to-r from-[#F5F3FF]/80 via-transparent to-amber-50/40 dark:from-[#161621] dark:to-transparent mb-1">
        {headerTitle}
      </div>

      {/* CONTEXT: TEXT SELECTION */}
      {kind === 'text-selection' && (
        <>
          <button
            type="button"
            disabled={!canCutOrCopy}
            className={itemCls}
            onClick={() => onAction('cut')}
          >
            <span className={labelLeftCls}>
              <Scissors className="w-3.5 h-3.5 text-slate-500" />
              <span>Cortar</span>
            </span>
            <span className={kbdCls}>Ctrl+X</span>
          </button>
          <button
            type="button"
            disabled={!canCutOrCopy}
            className={itemCls}
            onClick={() => onAction('copy')}
          >
            <span className={labelLeftCls}>
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copiar</span>
            </span>
            <span className={kbdCls}>Ctrl+C</span>
          </button>
          <button
            type="button"
            disabled={!canPaste}
            className={itemCls}
            onClick={() => onAction('paste')}
          >
            <span className={labelLeftCls}>
              <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" />
              <span>Pegar</span>
            </span>
            <span className={kbdCls}>Ctrl+V</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('selectAllPage')}
          >
            <span className={labelLeftCls}>
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Seleccionar página actual</span>
            </span>
            <span className={kbdCls}>Ctrl+A</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('selectAllProject')}
          >
            <span className={labelLeftCls}>
              <Grid2x2 className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Seleccionar todo el proyecto</span>
            </span>
          </button>
          {divider}
          <div className="px-3 py-1 grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => onAction('bold')}
              className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:text-[#6D28D9] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Bold className="w-3 h-3" />
              <span>Negrita</span>
            </button>
            <button
              type="button"
              onClick={() => onAction('italic')}
              className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:text-[#6D28D9] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Italic className="w-3 h-3" />
              <span>Cursiva</span>
            </button>
            <button
              type="button"
              onClick={() => onAction('underline')}
              className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:text-[#6D28D9] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Underline className="w-3 h-3" />
              <span>Subray.</span>
            </button>
          </div>
          {onSelectFontFamily && (
            <button
              type="button"
              className={itemCls}
              onClick={() => setFontSubmenuOpen((v) => !v)}
            >
              <span className={labelLeftCls}>
                <Type className="w-3.5 h-3.5 layco-accent-text" />
                <span
                  className="font-medium truncate"
                  style={{ fontFamily: currentFontFamily || undefined }}
                >
                  Fuente · {findFontMeta(currentFontFamily || '')?.label ?? 'Arial'}
                </span>
              </span>
              {fontSubmenuOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
            </button>
          )}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('leaveComment')}
          >
            <span className={labelLeftCls}>
              <MessageSquarePlus className="w-3.5 h-3.5 layco-accent-text" />
              <span className="font-medium">Dejar comentario</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('textColor')}
          >
            <span className={labelLeftCls}>
              <Palette className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Color o degradado de texto</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('highlightColor')}
          >
            <span className={labelLeftCls}>
              <Highlighter className="w-3.5 h-3.5 text-amber-500" />
              <span>Resaltado</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('insertLink')}
          >
            <span className={labelLeftCls}>
              <Link2 className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Insertar enlace...</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('paragraphOptions')}
          >
            <span className={labelLeftCls}>
              <AlignLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>Opciones de párrafo</span>
            </span>
          </button>
        </>
      )}

      {/* CONTEXT: PAGE THUMBNAIL / PAGE */}
      {kind === 'page' && (
        <>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('togglePagePrint')}
          >
            <span className={labelLeftCls}>
              {pageTarget.selectedForPrint ? (
                <CheckSquare className="w-3.5 h-3.5 text-[#6D28D9]" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>
                {pageTarget.selectedForPrint
                  ? 'Excluir de impresión'
                  : 'Incluir en impresión'}
              </span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('toggleDocumentBody')}
          >
            <span className={labelLeftCls}>
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Escribir en página</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('customizeUniqueHeader')}
          >
            <span className={labelLeftCls}>
              <FileText className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Personalizar encabezado único</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('customizeUniqueFooter')}
          >
            <span className={labelLeftCls}>
              <FileText className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Personalizar pie único</span>
            </span>
          </button>
          {divider}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('addPage')}
          >
            <span className={labelLeftCls}>
              <FilePlus2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Insertar página nueva</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('duplicatePage')}
          >
            <span className={labelLeftCls}>
              <CopyPlus className="w-3.5 h-3.5 text-slate-500" />
              <span>Duplicar esta página</span>
            </span>
          </button>
          <button
            type="button"
            disabled={pageIndex <= 0}
            className={itemCls}
            onClick={() => onAction('movePageUp')}
          >
            <span className={labelLeftCls}>
              <ArrowUp className="w-3.5 h-3.5 text-slate-500" />
              <span>Mover página arriba</span>
            </span>
          </button>
          <button
            type="button"
            disabled={pageIndex >= totalPages - 1}
            className={itemCls}
            onClick={() => onAction('movePageDown')}
          >
            <span className={labelLeftCls}>
              <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
              <span>Mover página abajo</span>
            </span>
          </button>
          {divider}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('toggleOrientation')}
          >
            <span className={labelLeftCls}>
              <RotateCw className="w-3.5 h-3.5 text-slate-500" />
              <span>Cambiar orientación</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('paperSettings')}
          >
            <span className={labelLeftCls}>
              <Ruler className="w-3.5 h-3.5 text-slate-500" />
              <span>Opciones de página</span>
            </span>
          </button>
          {divider}
          <button
            type="button"
            disabled={totalPages <= 1}
            className={`${itemCls} text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30`}
            onClick={() => onAction('deletePage')}
          >
            <span className={labelLeftCls}>
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar página</span>
            </span>
          </button>
        </>
      )}

      {/* CONTEXT: MULTI SELECTION */}
      {kind === 'multi' && (
        <>
          <button type="button" className={itemCls} onClick={() => onAction('cut')}>
            <span className={labelLeftCls}>
              <Scissors className="w-3.5 h-3.5 text-slate-500" />
              <span>Cortar selección</span>
            </span>
            <span className={kbdCls}>Ctrl+X</span>
          </button>
          <button type="button" className={itemCls} onClick={() => onAction('copy')}>
            <span className={labelLeftCls}>
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copiar selección</span>
            </span>
            <span className={kbdCls}>Ctrl+C</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('duplicate')}
          >
            <span className={labelLeftCls}>
              <CopyPlus className="w-3.5 h-3.5 text-slate-500" />
              <span>Duplicar selección</span>
            </span>
            <span className={kbdCls}>Ctrl+D</span>
          </button>
          {divider}
          <button type="button" className={itemCls} onClick={() => onAction('group')}>
            <span className={labelLeftCls}>
              <Group className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Agrupar elementos</span>
            </span>
            <span className={kbdCls}>Ctrl+G</span>
          </button>
          {hasGroupMember && (
            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('ungroup')}
            >
              <span className={labelLeftCls}>
                <Ungroup className="w-3.5 h-3.5 text-slate-500" />
                <span>Desagrupar</span>
              </span>
              <span className={kbdCls}>Ctrl+Shift+G</span>
            </button>
          )}
          {divider}
          <div className="px-3 py-1.5 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Alineación rápida
            </span>
            <div className="grid grid-cols-6 gap-1">
              <button
                type="button"
                title="Alinear a la izquierda"
                onClick={() => onAction('alignLeft')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignStartHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Centrar horizontalmente"
                onClick={() => onAction('alignCenterH')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignCenterHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Alinear a la derecha"
                onClick={() => onAction('alignRight')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignEndHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Alinear arriba"
                onClick={() => onAction('alignTop')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignStartVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Centrar verticalmente"
                onClick={() => onAction('alignCenterV')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignCenterVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Alinear abajo"
                onClick={() => onAction('alignBottom')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignEndVertical className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onAction('distributeH')}
                className="h-6 rounded bg-slate-100 dark:bg-slate-800 hover:bg-[#F5F3FF] text-[10px] font-medium cursor-pointer"
              >
                Distribuir H
              </button>
              <button
                type="button"
                onClick={() => onAction('distributeV')}
                className="h-6 rounded bg-slate-100 dark:bg-slate-800 hover:bg-[#F5F3FF] text-[10px] font-medium cursor-pointer"
              >
                Distribuir V
              </button>
            </div>
          </div>
          {divider}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('toggleLock')}
          >
            <span className={labelLeftCls}>
              {allLocked ? (
                <Unlock className="w-3.5 h-3.5 text-amber-600" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>{allLocked ? 'Desbloquear todos' : 'Bloquear todos'}</span>
            </span>
          </button>
          {renderLayerStrip()}
          {divider}
          <button
            type="button"
            className={`${itemCls} text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30`}
            onClick={() => onAction('delete')}
          >
            <span className={labelLeftCls}>
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar selección</span>
            </span>
            <span className={kbdCls}>Supr</span>
          </button>
        </>
      )}

      {/* CONTEXT: SINGLE ELEMENT (IMAGE / TEXT / SHAPE / GRID) */}
      {(kind === 'image' ||
        kind === 'text' ||
        kind === 'shape' ||
        kind === 'grid') &&
        activeSubject && (
          <>
            {activeSubject.cardMeta && (
              <>
                <div className="px-3 py-0.5 text-[10px] font-semibold layco-accent-text">
                  Tarjeta / Credencial CR80
                </div>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('editCardSingle')}
                >
                  <span className={labelLeftCls}>
                    <CreditCard className="w-3.5 h-3.5 layco-accent-text" />
                    <span className="font-medium">Editar tarjeta (única)</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('editCardAll')}
                >
                  <span className={labelLeftCls}>
                    <Grid2x2 className="w-3.5 h-3.5 layco-accent-text" />
                    <span className="font-medium">Editar todas las tarjetas</span>
                  </span>
                </button>
                {divider}
              </>
            )}

            {isTextElement(activeSubject) && (
              <>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('editText')}
                >
                  <span className={labelLeftCls}>
                    <Type className="w-3.5 h-3.5 layco-accent-text" />
                    <span className="font-medium">Editar texto en sitio</span>
                  </span>
                  <span className={kbdCls}>Clic</span>
                </button>
                {onSelectFontFamily && (
                  <button
                    type="button"
                    className={itemCls}
                    onClick={() => setFontSubmenuOpen((v) => !v)}
                  >
                    <span className={labelLeftCls}>
                      <Type className="w-3.5 h-3.5 layco-accent-text" />
                      <span
                        className="truncate"
                        style={{ fontFamily: currentFontFamily || undefined }}
                      >
                        Fuente · {findFontMeta(currentFontFamily || '')?.label ?? 'Cambiar'}
                      </span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                )}
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('leaveComment')}
                >
                  <span className={labelLeftCls}>
                    <MessageSquarePlus className="w-3.5 h-3.5 layco-accent-text" />
                    <span className="font-medium">Dejar comentario</span>
                  </span>
                </button>
                {divider}
              </>
            )}

            <button type="button" className={itemCls} onClick={() => onAction('cut')}>
              <span className={labelLeftCls}>
                <Scissors className="w-3.5 h-3.5 text-slate-500" />
                <span>Cortar</span>
              </span>
              <span className={kbdCls}>Ctrl+X</span>
            </button>
            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('copy')}
            >
              <span className={labelLeftCls}>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copiar</span>
              </span>
              <span className={kbdCls}>Ctrl+C</span>
            </button>
            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('duplicate')}
            >
              <span className={labelLeftCls}>
                <CopyPlus className="w-3.5 h-3.5 text-slate-500" />
                <span>Duplicar</span>
              </span>
              <span className={kbdCls}>Ctrl+D</span>
            </button>

            {divider}

            {isImageElement(activeSubject) && (
              <>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('viewImage')}
                >
                  <span className={labelLeftCls}>
                    <Maximize2 className="w-3.5 h-3.5 layco-accent-text" />
                    <span className="font-semibold">Vista previa y herramientas...</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('modifyImageAi')}
                >
                  <span className={labelLeftCls}>
                    <Sparkles className="w-3.5 h-3.5 layco-accent-text" />
                    <span className="font-semibold layco-accent-text">Modificar con IA...</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('wrapInline')}
                >
                  <span className={labelLeftCls}>
                    <Type className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Anclar al texto</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('replaceImage')}
                >
                  <span className={labelLeftCls}>
                    <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                    <span>Reemplazar imagen</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('crop')}
                >
                  <span className={labelLeftCls}>
                    <Crop className="w-3.5 h-3.5 text-slate-500" />
                    <span>Recortar</span>
                  </span>
                </button>

                <div className="px-3 py-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                      Ajustar texto
                    </span>
                    <span className="text-[9px] text-slate-400">Diseño de imagen</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['inline', 'wrapInline', 'En línea'],
                        ['square', 'wrapSquare', 'Cuadrado'],
                        ['tight', 'wrapTight', 'Estrecho'],
                        ['top-bottom', 'wrapTopBottom', 'Arriba/abajo'],
                        ['behind', 'wrapBehind', 'Detrás'],
                        ['in-front', 'wrapInFront', 'Delante'],
                      ] as Array<[ImageWrapMode, ContextMenuAction, string]>
                    ).map(([mode, act, label]) => {
                      const active = (activeSubject.wrapMode ?? 'in-front') === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          title={label}
                          aria-pressed={active}
                          onClick={() => onAction(act)}
                          className={`min-h-[58px] rounded-lg border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                            active
                              ? 'border-[#7C3AED] bg-[#F5F3FF] text-[#6D28D9] dark:bg-[#211832] dark:text-violet-200 shadow-[inset_0_0_0_1px_rgba(124,58,237,.15)]'
                              : 'border-slate-200 dark:border-[#30303A] text-slate-600 dark:text-zinc-300 hover:bg-[#F8F7FC] dark:hover:bg-[#191922]'
                          }`}
                        >
                          <span className="relative w-9 h-7 flex items-center justify-center" aria-hidden="true">
                            <span className="absolute inset-x-0 top-[3px] h-px bg-current opacity-60" />
                            <span className="absolute inset-x-0 bottom-[3px] h-px bg-current opacity-60" />
                            <span className={`relative w-4 h-3 border-2 rounded-[2px] bg-white dark:bg-[#252531] ${
                              mode === 'inline' ? 'translate-y-1' :
                              mode === 'behind' ? 'z-0' :
                              mode === 'in-front' ? 'z-10 shadow-[2px_2px_0_currentColor]' : 'z-10'
                            }`} />
                            {mode === 'square' && <span className="absolute left-0 top-1/2 w-2 h-px bg-current" />}
                            {mode === 'tight' && <span className="absolute left-0 right-0 top-0 bottom-0 border-y border-dotted border-current opacity-60" />}
                            {mode === 'top-bottom' && <span className="absolute left-0 right-0 top-1/2 border-t border-dashed border-current opacity-70" />}
                          </span>
                          <span className="text-[9px] leading-none font-medium">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="pt-0.5">
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 block mb-1">
                      Posición
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onAction('positionFixed')}
                      className={`h-6 rounded border text-[9.5px] font-medium cursor-pointer ${
                        (activeSubject.anchorMode ?? 'fixed-page') === 'fixed-page'
                          ? 'layco-pill-active'
                          : 'border-slate-200 dark:border-[#252531]'
                      }`}
                    >
                      Fijo en página
                    </button>
                    <button
                      type="button"
                      onClick={() => onAction('positionMoveWithText')}
                      className={`h-6 rounded border text-[9.5px] font-medium cursor-pointer ${
                        activeSubject.anchorMode === 'move-with-text'
                          ? 'layco-pill-active'
                          : 'border-slate-200 dark:border-[#252531]'
                      }`}
                    >
                      Mover con texto
                    </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('fitMargins')}
                >
                  <span className={labelLeftCls}>
                    <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Ajustar a márgenes</span>
                  </span>
                </button>
              </>
            )}

            {(isShapeElement(activeSubject) || isIconElement(activeSubject)) && (
              <div className="px-3 py-1.5 space-y-1.5 border-b border-slate-100 dark:border-[#1E1E28]">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 block">
                  Plasmar en el texto
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['square', 'wrapSquare', 'Cuadrado'],
                      ['tight', 'wrapTight', 'Estrecho'],
                      ['top-bottom', 'wrapTopBottom', 'Arriba/abajo'],
                      ['behind', 'wrapBehind', 'Detrás'],
                      ['in-front', 'wrapInFront', 'Delante'],
                    ] as Array<[ImageWrapMode, ContextMenuAction, string]>
                  ).map(([mode, act, label]) => {
                    const active = (activeSubject.wrapMode ?? 'in-front') === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onAction(act)}
                        className={`h-6 px-1 rounded border text-[9.5px] font-medium truncate cursor-pointer ${
                          active
                            ? 'layco-pill-active'
                            : 'border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(isShapeElement(activeSubject) || isDrawingElement(activeSubject)) && (
              <>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('openFormat')}
                >
                  <span className={labelLeftCls}>
                    <Palette className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Relleno, contorno y opacidad</span>
                  </span>
                </button>
              </>
            )}

            {hasGridContext && (
              <>
                {divider}
                <div className="px-3 py-0.5 text-[10px] font-semibold text-[#6D28D9] dark:text-violet-300">
                  Cuadrícula inteligente
                </div>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('syncGridSizes')}
                >
                  <span className={labelLeftCls}>
                    <Grid2x2 className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>Sincronizar tamaños</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('applyStyleToGrid')}
                >
                  <span className={labelLeftCls}>
                    <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                    <span>Aplicar estilo a cuadrícula</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('fillGridCopies')}
                >
                  <span className={labelLeftCls}>
                    <CopyPlus className="w-3.5 h-3.5 text-slate-500" />
                    <span>Rellenar hoja con copias</span>
                  </span>
                </button>
                {activeSubject.templateGroupId && (
                  <button
                    type="button"
                    className={itemCls}
                    onClick={() => onAction('unlinkFromGrid')}
                  >
                    <span className={labelLeftCls}>
                      <Unlink className="w-3.5 h-3.5 text-slate-500" />
                      <span>Desvincular de cuadrícula</span>
                    </span>
                  </button>
                )}
              </>
            )}

            {divider}

            {((isDrawingElement(activeSubject) &&
              activeSubject.vectorNodes &&
              activeSubject.vectorNodes.length > 0) ||
              (isShapeElement(activeSubject) &&
                activeSubject.shapeType === 'custom-path')) && (
              <button
                type="button"
                className={itemCls}
                onClick={() => onAction('editVectorNodes')}
              >
                <span className={labelLeftCls}>
                  <PenTool className="w-3.5 h-3.5 text-[#6D28D9]" />
                  <span className="font-medium">Editar nodos vectoriales</span>
                </span>
              </button>
            )}

            <div className="px-3 py-1 grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => onAction('flipH')}
                className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:text-[#6D28D9] text-[10px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <FlipHorizontal2 className="w-3 h-3" />
                <span>Volt. H</span>
              </button>
              <button
                type="button"
                onClick={() => onAction('flipV')}
                className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:text-[#6D28D9] text-[10px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <FlipVertical2 className="w-3 h-3" />
                <span>Volt. V</span>
              </button>
              <button
                type="button"
                onClick={() => onAction('rotate90')}
                className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:text-[#6D28D9] text-[10px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>90°</span>
              </button>
            </div>

            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('saveAsImage')}
            >
              <span className={labelLeftCls}>
                <Download className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>Guardar como PNG...</span>
              </span>
            </button>

            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('openProperties')}
            >
              <span className={labelLeftCls}>
                <Move className="w-3.5 h-3.5 text-slate-500" />
                <span>Propiedades</span>
              </span>
            </button>

            {divider}

            {activeSubject.groupId && (
              <button
                type="button"
                className={itemCls}
                onClick={() => onAction('ungroup')}
              >
                <span className={labelLeftCls}>
                  <Ungroup className="w-3.5 h-3.5 text-slate-500" />
                  <span>Desagrupar</span>
                </span>
                <span className={kbdCls}>Ctrl+Shift+G</span>
              </button>
            )}

            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('toggleLock')}
            >
              <span className={labelLeftCls}>
                {allLocked ? (
                  <Unlock className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>
                  {allLocked ? 'Desbloquear' : 'Bloquear'}
                </span>
              </span>
            </button>

            {renderLayerStrip()}

            {divider}

            <button
              type="button"
              className={`${itemCls} text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30`}
              onClick={() => onAction('delete')}
            >
              <span className={labelLeftCls}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </span>
              <span className={kbdCls}>Supr</span>
            </button>
          </>
        )}

      {/* CONTEXT: EMPTY PAGE / DOCUMENT AREA */}
      {(kind === 'empty' || (kind === 'text' && !activeSubject)) && (
        <>
          {kind === 'text' && !activeSubject && onSelectFontFamily && (
            <>
              <button
                type="button"
                className={itemCls}
                onClick={() => setFontSubmenuOpen((v) => !v)}
              >
                <span className={labelLeftCls}>
                  <Type className="w-3.5 h-3.5 layco-accent-text" />
                  <span
                    className="font-medium truncate"
                    style={{ fontFamily: currentFontFamily || undefined }}
                  >
                    Fuente · {findFontMeta(currentFontFamily || '')?.label ?? 'Arial'}
                  </span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
              <button
                type="button"
                className={itemCls}
                onClick={() => onAction('leaveComment')}
              >
                <span className={labelLeftCls}>
                  <MessageSquarePlus className="w-3.5 h-3.5 layco-accent-text" />
                  <span className="font-medium">Dejar comentario</span>
                </span>
              </button>
              {divider}
            </>
          )}
          <button
            type="button"
            disabled={!canUndo}
            className={itemCls}
            onClick={() => onAction('undo')}
          >
            <span className={labelLeftCls}>
              <Undo2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Deshacer</span>
            </span>
            <span className={kbdCls}>Ctrl+Z</span>
          </button>
          <button
            type="button"
            disabled={!canRedo}
            className={itemCls}
            onClick={() => onAction('redo')}
          >
            <span className={labelLeftCls}>
              <Redo2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Rehacer</span>
            </span>
            <span className={kbdCls}>Ctrl+Y</span>
          </button>
          {divider}
          <button
            type="button"
            disabled={!canCutOrCopy}
            className={itemCls}
            onClick={() => onAction('cut')}
          >
            <span className={labelLeftCls}>
              <Scissors className="w-3.5 h-3.5 text-slate-500" />
              <span>Cortar</span>
            </span>
            <span className={kbdCls}>Ctrl+X</span>
          </button>
          <button
            type="button"
            disabled={!canCutOrCopy}
            className={itemCls}
            onClick={() => onAction('copy')}
          >
            <span className={labelLeftCls}>
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copiar</span>
            </span>
            <span className={kbdCls}>Ctrl+C</span>
          </button>
          <button
            type="button"
            disabled={!canPaste}
            className={itemCls}
            onClick={() => onAction('paste')}
          >
            <span className={labelLeftCls}>
              <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" />
              <span>Pegar</span>
            </span>
            <span className={kbdCls}>Ctrl+V</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('selectAllPage')}
          >
            <span className={labelLeftCls}>
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Seleccionar página actual</span>
            </span>
            <span className={kbdCls}>Ctrl+A</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('selectAllProject')}
          >
            <span className={labelLeftCls}>
              <Grid2x2 className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Seleccionar todo el proyecto</span>
            </span>
          </button>
          {divider}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('insertText')}
          >
            <span className={labelLeftCls}>
              <FileText className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Insertar texto</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('insertTextBox')}
          >
            <span className={labelLeftCls}>
              <Type className="w-3.5 h-3.5 text-slate-500" />
              <span>Insertar cuadro de texto</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('insertImage')}
          >
            <span className={labelLeftCls}>
              <ImagePlus className="w-3.5 h-3.5 text-slate-500" />
              <span>Insertar imagen</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('insertShape')}
          >
            <span className={labelLeftCls}>
              <Shapes className="w-3.5 h-3.5 text-slate-500" />
              <span>Insertar forma</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('insertTable')}
          >
            <span className={labelLeftCls}>
              <Table2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Insertar tabla</span>
            </span>
          </button>
          {divider}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('addPage')}
          >
            <span className={labelLeftCls}>
              <FilePlus2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Insertar página</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('paperSettings')}
          >
            <span className={labelLeftCls}>
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Opciones de página</span>
            </span>
          </button>
        </>
      )}
      {fontSubmenuOpen && onSelectFontFamily && (
        <div
          data-layco-font-submenu="true"
          onMouseDown={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            left:
              coords.left + 280 + 272 < window.innerWidth
                ? coords.left + 280
                : Math.max(8, coords.left - 276),
            top: Math.max(10, Math.min(coords.top, window.innerHeight - 360)),
          }}
          className="fixed z-[55] w-[268px] max-h-[348px] overflow-y-auto rounded-2xl border border-[#DDD6FE]/90 dark:border-[#252531] bg-white/95 dark:bg-[#0B0B0F]/95 backdrop-blur-md shadow-[0_18px_42px_-10px_rgba(0,0,0,0.58)] p-2.5"
        >
          <div className="text-[10px] font-bold uppercase tracking-wide layco-accent-text mb-1.5 px-1 flex items-center justify-between">
            <span>Cambiar fuente (vista previa)</span>
            <button
              type="button"
              onClick={() => setFontSubmenuOpen(false)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
          <FontFamilyPicker
            value={currentFontFamily || 'Arial, Helvetica, sans-serif'}
            inlineOpen
            compact
            onChange={(fam) => {
              onSelectFontFamily(fam);
              onClose();
            }}
          />
        </div>
      )}
    </div>
  );
};
