import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Crop,
  Download,
  FilePlus2,
  FileText,
  FlipHorizontal2,
  FlipVertical2,
  Grid2x2,
  Group,
  ImagePlus,
  Layers,
  Lock,
  Maximize2,
  Move,
  Palette,
  PenTool,
  RefreshCw,
  RotateCw,
  Ruler,
  Scissors,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  Unlink,
} from 'lucide-react';
import type { PageDocument, PageElement } from '../types/print';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
} from '../types/print';

export type ContextMenuKind =
  | 'image'
  | 'text'
  | 'shape'
  | 'multi'
  | 'grid'
  | 'page'
  | 'empty';

export type ContextMenuAction =
  | 'cut'
  | 'copy'
  | 'duplicate'
  | 'paste'
  | 'selectAll'
  | 'group'
  | 'ungroup'
  | 'editText'
  | 'toggleDocumentBody'
  | 'crop'
  | 'replaceImage'
  | 'fitMargins'
  | 'fitPage'
  | 'openProperties'
  | 'openFormat'
  | 'openBorders'
  | 'flipH'
  | 'flipV'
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
  | 'insertTextBox';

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
  canPaste: boolean;
  showGrid: boolean;
  showRulers: boolean;
  showMarginGuides: boolean;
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
  canPaste,
  showGrid,
  showRulers,
  showMarginGuides,
  onAction,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ left: number; top: number }>({
    left: x,
    top: y,
  });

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
  }, [x, y, kind, targetElement?.id, selectedElements.length]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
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

    window.addEventListener('mousedown', handleOutside, true);
    window.addEventListener('keydown', handleEsc, true);
    window.addEventListener('blur', handleWindowChange);
    window.addEventListener('resize', handleWindowChange);
    return () => {
      window.removeEventListener('mousedown', handleOutside, true);
      window.removeEventListener('keydown', handleEsc, true);
      window.removeEventListener('blur', handleWindowChange);
      window.removeEventListener('resize', handleWindowChange);
    };
  }, [onClose]);

  const itemCls =
    'w-full px-3 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 hover:text-[#6D28D9] dark:hover:text-violet-300 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-colors';

  const labelLeftCls = 'inline-flex items-center gap-2 min-w-0 truncate';
  const kbdCls = 'text-[10px] font-mono text-slate-400 shrink-0';
  const divider = <div className="my-1 border-t border-slate-100 dark:border-slate-800" />;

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
    <div className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
      <span className="inline-flex items-center gap-1.5">
        <Layers className="w-3.5 h-3.5 text-slate-400" />
        <span>Capas</span>
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          title="Traer al frente"
          onClick={() => onAction('bringToFront')}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[10px] cursor-pointer"
        >
          Frente
        </button>
        <button
          type="button"
          title="Subir un nivel"
          onClick={() => onAction('bringForward')}
          className="p-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer"
        >
          <ArrowUp className="w-3 h-3" />
        </button>
        <button
          type="button"
          title="Bajar un nivel"
          onClick={() => onAction('sendBackward')}
          className="p-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer"
        >
          <ArrowDown className="w-3 h-3" />
        </button>
        <button
          type="button"
          title="Enviar al fondo"
          onClick={() => onAction('sendToBack')}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-[10px] cursor-pointer"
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
      case 'text':
        return activeSubject
          ? `Texto · ${activeSubject.name}`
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
        return `Lienzo · ${activePage.title}`;
    }
  })();

  return (
    <div
      ref={menuRef}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: coords.left, top: coords.top }}
      className="fixed z-50 w-64 max-h-[85vh] overflow-y-auto rounded-2xl border border-[#DDD6FE] dark:border-slate-700 bg-white/98 dark:bg-slate-900/98 backdrop-blur-sm shadow-2xl py-1.5 select-none"
    >
      <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#6D28D9] dark:text-violet-300 truncate border-b border-[#EDE9FE] dark:border-slate-800 mb-1">
        {headerTitle}
      </div>

      {/* CONTEXT: PAGE */}
      {kind === 'page' && (
        <>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('togglePagePrint')}
          >
            <span className={labelLeftCls}>
              {pageTarget.selectedForPrint ? (
                <CheckSquare className="w-3.5 h-3.5 text-[#1E40AF]" />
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
              <span>
                {pageTarget.documentContent?.enabled
                  ? 'Desactivar escritura en hoja'
                  : 'Activar escritura en hoja'}
              </span>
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
              <span>Añadir página nueva</span>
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
              <span>Papel y márgenes</span>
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
              <Group className="w-3.5 h-3.5 text-[#1E40AF]" />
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
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignStartHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Centrar horizontalmente"
                onClick={() => onAction('alignCenterH')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignCenterHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Alinear a la derecha"
                onClick={() => onAction('alignRight')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignEndHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Alinear arriba"
                onClick={() => onAction('alignTop')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignStartVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Centrar verticalmente"
                onClick={() => onAction('alignCenterV')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignCenterVertical className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Alinear abajo"
                onClick={() => onAction('alignBottom')}
                className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <AlignEndVertical className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onAction('distributeH')}
                className="h-6 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 text-[10px] font-medium cursor-pointer"
              >
                Distribuir H
              </button>
              <button
                type="button"
                onClick={() => onAction('distributeV')}
                className="h-6 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 text-[10px] font-medium cursor-pointer"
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
            {isTextElement(activeSubject) && (
              <>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('editText')}
                >
                  <span className={labelLeftCls}>
                    <Type className="w-3.5 h-3.5 text-[#1E40AF]" />
                    <span className="font-medium">Editar texto en sitio</span>
                  </span>
                  <span className={kbdCls}>Doble clic</span>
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

            {divider}

            {isImageElement(activeSubject) && (
              <>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('crop')}
                >
                  <span className={labelLeftCls}>
                    <Crop className="w-3.5 h-3.5 text-slate-500" />
                    <span>Recortar imagen</span>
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
                  onClick={() => onAction('fitMargins')}
                >
                  <span className={labelLeftCls}>
                    <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Ajustar a márgenes</span>
                  </span>
                </button>
              </>
            )}

            {hasGridContext && (
              <>
                {divider}
                <div className="px-3 py-0.5 text-[10px] font-semibold text-[#1E40AF] dark:text-blue-400">
                  Cuadrícula inteligente
                </div>
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('syncGridSizes')}
                >
                  <span className={labelLeftCls}>
                    <Grid2x2 className="w-3.5 h-3.5 text-[#1E40AF]" />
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
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => onAction('openTemplatesPanel')}
                >
                  <span className={labelLeftCls}>
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                    <span>Configurar cuadrícula</span>
                  </span>
                </button>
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

            <div className="px-3 py-1 flex items-center gap-1">
              <button
                type="button"
                onClick={() => onAction('flipH')}
                className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#6D28D9] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <FlipHorizontal2 className="w-3 h-3" />
                <span>Voltear H</span>
              </button>
              <button
                type="button"
                onClick={() => onAction('flipV')}
                className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#6D28D9] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <FlipVertical2 className="w-3 h-3" />
                <span>Voltear V</span>
              </button>
            </div>

            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('saveAsImage')}
            >
              <span className={labelLeftCls}>
                <Download className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>Guardar como imagen...</span>
              </span>
            </button>

            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('openProperties')}
            >
              <span className={labelLeftCls}>
                <Move className="w-3.5 h-3.5 text-slate-500" />
                <span>Tamaño y posición</span>
              </span>
            </button>
            <button
              type="button"
              className={itemCls}
              onClick={() => onAction('openFormat')}
            >
              <span className={labelLeftCls}>
                <Palette className="w-3.5 h-3.5 text-slate-500" />
                <span>
                  {isImageElement(activeSubject)
                    ? 'Ajustes y bordes'
                    : isShapeElement(activeSubject)
                      ? 'Relleno, borde y sombra'
                      : 'Estilo y apariencia'}
                </span>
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
                  {allLocked ? 'Desbloquear elemento' : 'Bloquear elemento'}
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

      {/* CONTEXT: DOCUMENT BODY OR EMPTY CANVAS */}
      {(kind === 'empty' || (kind === 'text' && !activeSubject)) && (
        <>
          <button
            type="button"
            disabled={!canPaste}
            className={itemCls}
            onClick={() => onAction('paste')}
          >
            <span className={labelLeftCls}>
              <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" />
              <span>Pegar aquí</span>
            </span>
            <span className={kbdCls}>Ctrl+V</span>
          </button>
          <button
            type="button"
            disabled={activePage.elements.length === 0}
            className={itemCls}
            onClick={() => onAction('selectAll')}
          >
            <span className={labelLeftCls}>
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span>Seleccionar todo</span>
            </span>
            <span className={kbdCls}>Ctrl+A</span>
          </button>
          {divider}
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
            onClick={() => onAction('toggleDocumentBody')}
          >
            <span className={labelLeftCls}>
              <FileText className="w-3.5 h-3.5 text-[#1E40AF]" />
              <span>
                {activePage.documentContent?.enabled
                  ? 'Alternar modo Objetos / Texto'
                  : 'Activar escritura directa en hoja'}
              </span>
            </span>
          </button>
          {divider}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('toggleGrid')}
          >
            <span className={labelLeftCls}>
              <Grid2x2 className="w-3.5 h-3.5 text-slate-500" />
              <span>{showGrid ? 'Ocultar cuadrícula' : 'Mostrar cuadrícula'}</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('toggleRulers')}
          >
            <span className={labelLeftCls}>
              <Ruler className="w-3.5 h-3.5 text-slate-500" />
              <span>{showRulers ? 'Ocultar reglas' : 'Mostrar reglas'}</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('toggleMarginGuides')}
          >
            <span className={labelLeftCls}>
              <Square className="w-3.5 h-3.5 text-slate-500" />
              <span>
                {showMarginGuides
                  ? 'Ocultar guías de margen'
                  : 'Mostrar guías de margen'}
              </span>
            </span>
          </button>
          {divider}
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('zoomFull')}
          >
            <span className={labelLeftCls}>
              <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Ajustar hoja a pantalla</span>
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => onAction('paperSettings')}
          >
            <span className={labelLeftCls}>
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Configurar papel y márgenes</span>
            </span>
          </button>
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
            onClick={() => onAction('addPage')}
          >
            <span className={labelLeftCls}>
              <FilePlus2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Añadir página nueva</span>
            </span>
          </button>
        </>
      )}
    </div>
  );
};
