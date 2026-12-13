import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ClipboardPaste,
  Copy,
  CopyPlus,
  ImagePlus,
  Magnet,
  Maximize2,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export type AlignAction =
  | 'left'
  | 'centerH'
  | 'right'
  | 'top'
  | 'centerV'
  | 'bottom'
  | 'centerPage';

interface EditorToolbarProps {
  hasSelection: boolean;
  canPaste: boolean;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  showMarginGuides: boolean;
  snapToGuides: boolean;
  onImportClick: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRotate: (deltaDeg: number) => void;
  onAlign: (action: AlignAction) => void;
  onZoomChange: (zoom: number) => void;
  onZoomFit: () => void;
  onToggleMarginGuides: () => void;
  onToggleSnap: () => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  hasSelection,
  canPaste,
  canUndo,
  canRedo,
  zoom,
  showMarginGuides,
  snapToGuides,
  onImportClick,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onRotate,
  onAlign,
  onZoomChange,
  onZoomFit,
  onToggleMarginGuides,
  onToggleSnap,
}) => {
  const iconBtn =
    'inline-flex items-center justify-center h-8 w-8 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 disabled:pointer-events-none transition-colors shrink-0';

  return (
    <div className="h-12 bg-white border-b border-slate-200 px-3 flex items-center justify-between gap-2 overflow-x-auto shrink-0">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onImportClick}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#1E40AF] text-white text-xs font-medium hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>Importar imágenes</span>
        </button>

        <div className="h-5 w-px bg-slate-200 mx-1 shrink-0" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
          className={iconBtn}
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Rehacer (Ctrl+Y)"
          aria-label="Rehacer"
          className={iconBtn}
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="h-5 w-px bg-slate-200 mx-1 shrink-0" />

        <button
          type="button"
          onClick={onCopy}
          disabled={!hasSelection}
          title="Copiar (Ctrl+C)"
          aria-label="Copiar"
          className={iconBtn}
        >
          <Copy className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onPaste}
          disabled={!canPaste}
          title="Pegar (Ctrl+V)"
          aria-label="Pegar"
          className={iconBtn}
        >
          <ClipboardPaste className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          disabled={!hasSelection}
          title="Duplicar (Ctrl+D)"
          aria-label="Duplicar"
          className={iconBtn}
        >
          <CopyPlus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={!hasSelection}
          title="Eliminar (Supr)"
          aria-label="Eliminar"
          className={`${iconBtn} hover:text-red-600 hover:bg-red-50`}
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <div className="h-5 w-px bg-slate-200 mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => onRotate(-90)}
          disabled={!hasSelection}
          title="Rotar 90° a la izquierda"
          aria-label="Rotar 90° izquierda"
          className={iconBtn}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onRotate(90)}
          disabled={!hasSelection}
          title="Rotar 90° a la derecha"
          aria-label="Rotar 90° derecha"
          className={iconBtn}
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <div className="h-5 w-px bg-slate-200 mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => onAlign('left')}
          disabled={!hasSelection}
          title="Alinear a la izquierda del área imprimible"
          aria-label="Alinear izquierda"
          className={iconBtn}
        >
          <AlignStartVertical className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('centerH')}
          disabled={!hasSelection}
          title="Centrar horizontalmente"
          aria-label="Centrar horizontal"
          className={iconBtn}
        >
          <AlignCenterVertical className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('right')}
          disabled={!hasSelection}
          title="Alinear a la derecha del área imprimible"
          aria-label="Alinear derecha"
          className={iconBtn}
        >
          <AlignEndVertical className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('top')}
          disabled={!hasSelection}
          title="Alinear arriba"
          aria-label="Alinear arriba"
          className={iconBtn}
        >
          <AlignStartHorizontal className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('centerV')}
          disabled={!hasSelection}
          title="Centrar verticalmente"
          aria-label="Centrar vertical"
          className={iconBtn}
        >
          <AlignCenterHorizontal className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onAlign('bottom')}
          disabled={!hasSelection}
          title="Alinear abajo"
          aria-label="Alinear abajo"
          className={iconBtn}
        >
          <AlignEndHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Right Workspace View Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleMarginGuides}
          title="Mostrar u ocultar guías de margen"
          className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showMarginGuides
              ? 'bg-blue-50 text-[#1E40AF] border border-blue-200'
              : 'text-slate-600 hover:bg-slate-100 border border-transparent'
          }`}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>Márgenes</span>
        </button>

        <button
          type="button"
          onClick={onToggleSnap}
          title="Ajuste magnético al centro de la hoja"
          className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            snapToGuides
              ? 'bg-blue-50 text-[#1E40AF] border border-blue-200'
              : 'text-slate-600 hover:bg-slate-100 border border-transparent'
          }`}
        >
          <Magnet className="w-3.5 h-3.5" />
          <span>Imán</span>
        </button>

        <div className="h-5 w-px bg-slate-200 mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => onZoomChange(Math.max(0.25, Number((zoom - 0.1).toFixed(2))))}
          title="Alejar"
          aria-label="Alejar"
          className={iconBtn}
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="w-12 text-center text-xs font-mono tabular-nums text-slate-700 select-none">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => onZoomChange(Math.min(2.0, Number((zoom + 0.1).toFixed(2))))}
          title="Acercar"
          aria-label="Acercar"
          className={iconBtn}
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onZoomFit}
          title="Ajustar hoja al área visible"
          className="inline-flex items-center gap-1 h-8 px-2 rounded-md text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Ajustar</span>
        </button>
      </div>
    </div>
  );
};
