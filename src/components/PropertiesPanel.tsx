import React, { useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CopyPlus,
  Crop,
  Download,
  Eye,
  EyeOff,
  FileText,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Layers,
  Lock,
  Palette,
  PenTool,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import type { AlignAction } from './EditorToolbar';
import {
  DEFAULT_IMAGE_ADJUSTMENTS,
  detectOrientationLabel,
} from '../lib/imageUtils';
import {
  createUniformMargins,
  fromMm,
  PAPER_PRESETS,
  toMm,
} from '../lib/paperFormats';
import { normalizeCornerRadiiMm } from '../lib/vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type AnchorMode,
  type AppSettings,
  type CornerRadiiMm,
  type CustomColorPalette,
  type FillStyle,
  type MarginsMm,
  type PageDocument,
  type PageElement,
  type PaperOrientation,
  type PaperPresetId,
  type RightInspectorTab,
  type UnitType,
} from '../types/print';
import { ColorWheelPicker } from './ColorWheelPicker';

export type { RightInspectorTab };

interface PropertiesPanelProps {
  collapsed: boolean;
  activeTab: RightInspectorTab;
  onChangeTab: (tab: RightInspectorTab) => void;
  onToggleCollapse: () => void;
  page: PageDocument;
  unit: UnitType;
  settings: AppSettings;
  selectedElements: PageElement[];
  onChangeUnit: (unit: UnitType) => void;
  onUpdateSelectedElement: (
    elementId: string,
    updater: (el: PageElement) => PageElement
  ) => void;
  onOpenCropModal: () => void;
  onSmartFitSelected: (
    mode: 'fitPage' | 'fitMargins' | 'center' | 'fillMarginsCrop' | 'restoreOriginal'
  ) => void;
  onApplyImageStyleToTemplate: () => void;
  onUpdatePageSettings: (
    patch: Partial<
      Pick<
        PageDocument,
        | 'title'
        | 'paperPreset'
        | 'orientation'
        | 'widthMm'
        | 'heightMm'
        | 'marginsMm'
        | 'spacingMm'
      >
    >,
    applyToAllPages?: boolean
  ) => void;
  onRecordRecentColor: (hex: string) => void;
  onAddFavoriteColor: (hex: string) => void;
  onSaveCustomPalettes?: (palettes: CustomColorPalette[]) => void;
  onActivateEyedropper?: () => void;
  onEditTextBox?: (elementId: string) => void;
  onEditVectorNodes?: (elementId: string) => void;
  onFlipSelected?: (axis: 'x' | 'y') => void;
  onSaveElementAsImage?: (el: PageElement) => void;
  onSelectElements?: (ids: string[]) => void;
  onMoveElementLayer?: (
    elementId: string,
    dir: 'up' | 'down' | 'front' | 'back'
  ) => void;
  onToggleElementVisible?: (elementId: string) => void;
  onToggleElementLocked?: (elementId: string) => void;
  onDeleteElementById?: (elementId: string) => void;
  onAlignSelected?: (action: AlignAction) => void;
  onDistributeSelected?: (axis: 'horizontal' | 'vertical') => void;
  onGroupSelected?: () => void;
  onUngroupSelected?: () => void;
  onToggleLockAllSelected?: () => void;
  onDuplicateSelected?: () => void;
  onDeleteSelected?: () => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  collapsed,
  activeTab,
  onChangeTab,
  onToggleCollapse,
  page,
  unit,
  settings,
  selectedElements,
  onChangeUnit,
  onUpdateSelectedElement,
  onOpenCropModal,
  onSmartFitSelected,
  onApplyImageStyleToTemplate,
  onUpdatePageSettings,
  onRecordRecentColor,
  onAddFavoriteColor,
  onSaveCustomPalettes,
  onActivateEyedropper,
  onEditTextBox,
  onEditVectorNodes,
  onFlipSelected,
  onSaveElementAsImage,
  onSelectElements,
  onMoveElementLayer,
  onToggleElementVisible,
  onToggleElementLocked,
  onDeleteElementById,
  onAlignSelected,
  onDistributeSelected,
  onGroupSelected,
  onUngroupSelected,
  onToggleLockAllSelected,
  onDuplicateSelected,
  onDeleteSelected,
}) => {
  const [applyPaperToAll, setApplyPaperToAll] = useState(false);
  const [lockCornersUniform, setLockCornersUniform] = useState(true);

  if (collapsed) {
    return (
      <aside className="w-10 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col items-center py-2 gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expandir panel de propiedades"
          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </aside>
    );
  }

  const primary = selectedElements.length === 1 ? selectedElements[0] : null;
  const primaryImage = primary && isImageElement(primary) ? primary : null;
  const primaryShape = primary && isShapeElement(primary) ? primary : null;
  const primaryIcon = primary && isIconElement(primary) ? primary : null;
  const primaryDrawing = primary && isDrawingElement(primary) ? primary : null;
  const primaryText = primary && isTextElement(primary) ? primary : null;

  const updateDimension = (axis: 'width' | 'height', displayVal: number) => {
    if (!primary) return;
    const newMm = Math.max(1, toMm(displayVal, unit));
    onUpdateSelectedElement(primary.id, (el) => {
      const lock =
        'lockAspectRatio' in el ? Boolean(el.lockAspectRatio) : false;
      if (lock) {
        const ratio = el.widthMm / Math.max(0.1, el.heightMm);
        if (axis === 'width') {
          return {
            ...el,
            widthMm: Number(newMm.toFixed(2)),
            heightMm: Number((newMm / ratio).toFixed(2)),
          };
        }
        return {
          ...el,
          heightMm: Number(newMm.toFixed(2)),
          widthMm: Number((newMm * ratio).toFixed(2)),
        };
      }
      return axis === 'width'
        ? { ...el, widthMm: Number(newMm.toFixed(2)) }
        : { ...el, heightMm: Number(newMm.toFixed(2)) };
    });
  };

  const updatePosition = (axis: 'x' | 'y', displayTopLeftVal: number) => {
    if (!primary) return;
    const mmVal = toMm(displayTopLeftVal, unit);
    onUpdateSelectedElement(primary.id, (el) =>
      axis === 'x'
        ? { ...el, centerXMm: Number((mmVal + el.widthMm / 2).toFixed(2)) }
        : { ...el, centerYMm: Number((mmVal + el.heightMm / 2).toFixed(2)) }
    );
  };

  const handlePaperPresetChange = (preset: PaperPresetId) => {
    const def = PAPER_PRESETS.find((p) => p.id === preset);
    if (!def) return;
    if (preset === 'Personalizado') {
      onUpdatePageSettings({ paperPreset: preset }, applyPaperToAll);
      return;
    }
    const shortSide = Math.min(def.baseWidthMm, def.baseHeightMm);
    const longSide = Math.max(def.baseWidthMm, def.baseHeightMm);
    const widthMm = page.orientation === 'horizontal' ? longSide : shortSide;
    const heightMm = page.orientation === 'horizontal' ? shortSide : longSide;
    onUpdatePageSettings(
      { paperPreset: preset, widthMm, heightMm },
      applyPaperToAll
    );
  };

  const handleOrientationChange = (orientation: PaperOrientation) => {
    if (orientation === page.orientation) return;
    const shortSide = Math.min(page.widthMm, page.heightMm);
    const longSide = Math.max(page.widthMm, page.heightMm);
    onUpdatePageSettings(
      {
        orientation,
        widthMm: orientation === 'horizontal' ? longSide : shortSide,
        heightMm: orientation === 'horizontal' ? shortSide : longSide,
      },
      applyPaperToAll
    );
  };

  const handleDimensionChange = (axis: 'width' | 'height', displayValue: number) => {
    const mmVal = Math.max(20, Math.min(2000, toMm(displayValue, unit)));
    const nextW = axis === 'width' ? mmVal : page.widthMm;
    const nextH = axis === 'height' ? mmVal : page.heightMm;
    onUpdatePageSettings(
      {
        paperPreset: 'Personalizado',
        widthMm: Number(nextW.toFixed(1)),
        heightMm: Number(nextH.toFixed(1)),
        orientation: nextW > nextH ? 'horizontal' : 'vertical',
      },
      applyPaperToAll
    );
  };

  const handleMarginChange = (key: keyof MarginsMm, displayValue: number) => {
    const mmVal = Math.max(0, Math.min(100, toMm(displayValue, unit)));
    onUpdatePageSettings(
      {
        marginsMm: {
          ...page.marginsMm,
          [key]: Number(mmVal.toFixed(1)),
        },
      },
      applyPaperToAll
    );
  };

  const adj = primaryImage?.adjustments ?? DEFAULT_IMAGE_ADJUSTMENTS;

  return (
    <aside className="w-80 bg-white dark:bg-slate-900 border-l border-[#EDE9FE] dark:border-slate-800 flex flex-col shrink-0">
      {/* Header Tabs + Collapse */}
      <div className="p-2 border-b border-[#EDE9FE] dark:border-slate-800 flex items-center gap-1.5">
        <div className="flex-1 grid grid-cols-4 gap-0.5 p-1 bg-[#F5F3FF] dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeTab('properties')}
            className={`flex items-center justify-center gap-1 py-1 px-1 text-[10.5px] font-semibold rounded-lg cursor-pointer transition-colors ${
              activeTab === 'properties'
                ? 'bg-white dark:bg-slate-700 text-[#6D28D9] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#6D28D9]'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            <span className="truncate">Prop.</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('format')}
            className={`flex items-center justify-center gap-1 py-1 px-1 text-[10.5px] font-semibold rounded-lg cursor-pointer transition-colors ${
              activeTab === 'format'
                ? 'bg-white dark:bg-slate-700 text-[#6D28D9] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#6D28D9]'
            }`}
          >
            <Palette className="w-3 h-3 shrink-0" />
            <span className="truncate">Estilo</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('layers')}
            className={`flex items-center justify-center gap-1 py-1 px-1 text-[10.5px] font-semibold rounded-lg cursor-pointer transition-colors ${
              activeTab === 'layers'
                ? 'bg-white dark:bg-slate-700 text-[#6D28D9] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#6D28D9]'
            }`}
          >
            <Layers className="w-3 h-3 shrink-0" />
            <span className="truncate">Capas</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('paper')}
            className={`flex items-center justify-center gap-1 py-1 px-1 text-[10.5px] font-semibold rounded-lg cursor-pointer transition-colors ${
              activeTab === 'paper'
                ? 'bg-white dark:bg-slate-700 text-[#6D28D9] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#6D28D9]'
            }`}
          >
            <FileText className="w-3 h-3 shrink-0" />
            <span className="truncate">Hoja</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          title="Contraer panel derecho"
          className="p-1.5 rounded-lg text-slate-400 hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-slate-800 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Unit Switcher Strip */}
      <div className="px-4 py-1.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs bg-slate-50/70 dark:bg-slate-950/50">
        <span className="text-slate-600 dark:text-slate-400 text-[11px] font-medium">
          Unidad física
        </span>
        <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
          {(['mm', 'cm'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => onChangeUnit(u)}
              className={`px-2.5 py-0.5 text-[11px] font-mono font-medium cursor-pointer ${
                unit === u
                  ? 'layco-accent-btn'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {activeTab === 'properties' && (
          <>
            {selectedElements.length === 0 && (
              <div className="text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center leading-relaxed">
                Selecciona una imagen, forma, icono o trazo en la hoja para ver sus dimensiones exactas, anclaje y ajustes.
              </div>
            )}

            {selectedElements.length > 1 && (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 bg-slate-50 dark:bg-slate-800/50">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {selectedElements.length} elementos seleccionados
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {selectedElements.some((el) => Boolean(el.groupId))
                      ? 'Incluye elementos agrupados (Shift+clic para editar individualmente).'
                      : 'Alinea, distribuye o agrupa los elementos seleccionados.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onGroupSelected}
                    className="h-8 px-2.5 rounded-md layco-accent-btn text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Group className="w-3.5 h-3.5" />
                    <span>Agrupar</span>
                  </button>
                  <button
                    type="button"
                    disabled={!selectedElements.some((el) => Boolean(el.groupId))}
                    onClick={onUngroupSelected}
                    className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <Ungroup className="w-3.5 h-3.5" />
                    <span>Desagrupar</span>
                  </button>
                </div>

                {onAlignSelected && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                      Alineación en grupo
                    </span>
                    <div className="grid grid-cols-6 gap-1">
                      <button
                        type="button"
                        title="Alinear izquierda"
                        onClick={() => onAlignSelected('left')}
                        className="h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <AlignStartHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Centrar horizontalmente"
                        onClick={() => onAlignSelected('centerH')}
                        className="h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <AlignCenterHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Alinear derecha"
                        onClick={() => onAlignSelected('right')}
                        className="h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <AlignEndHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Alinear arriba"
                        onClick={() => onAlignSelected('top')}
                        className="h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <AlignStartVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Centrar verticalmente"
                        onClick={() => onAlignSelected('centerV')}
                        className="h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <AlignCenterVertical className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Alinear abajo"
                        onClick={() => onAlignSelected('bottom')}
                        className="h-8 rounded border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                      >
                        <AlignEndVertical className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {onDistributeSelected && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onDistributeSelected('horizontal')}
                          className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                        >
                          Distribuir H
                        </button>
                        <button
                          type="button"
                          onClick={() => onDistributeSelected('vertical')}
                          className="h-7 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                        >
                          Distribuir V
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSmartFitSelected('center')}
                    className="w-full h-8 px-3 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left font-medium cursor-pointer"
                  >
                    Centrar todos en la hoja
                  </button>
                  {onToggleLockAllSelected && (
                    <button
                      type="button"
                      onClick={onToggleLockAllSelected}
                      className="w-full h-8 px-3 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      <span>Bloquear / Desbloquear todos</span>
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-1.5">
                    {onDuplicateSelected && (
                      <button
                        type="button"
                        onClick={onDuplicateSelected}
                        className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CopyPlus className="w-3.5 h-3.5" />
                        <span>Duplicar</span>
                      </button>
                    )}
                    {onDeleteSelected && (
                      <button
                        type="button"
                        onClick={onDeleteSelected}
                        className="h-8 px-2.5 rounded-md border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {primary && (
              <div className="space-y-4">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    {primary.name}
                  </p>
                  {primaryImage && (
                    <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      {primaryImage.naturalWidthPx} × {primaryImage.naturalHeightPx} px ·{' '}
                      {detectOrientationLabel(
                        primaryImage.naturalWidthPx,
                        primaryImage.naturalHeightPx
                      )}
                      {primaryImage.crop ? ' · Con recorte' : ' · Original intacto'}
                    </p>
                  )}
                </div>

                {/* Size */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Dimensiones ({unit})
                    </span>
                    {'lockAspectRatio' in primary && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSelectedElement(primary.id, (el) => ({
                            ...el,
                            lockAspectRatio: !(
                              'lockAspectRatio' in el && el.lockAspectRatio
                            ),
                          }))
                        }
                        className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border cursor-pointer ${
                          primary.lockAspectRatio
                            ? 'border-blue-200 bg-blue-50 dark:bg-blue-950/40 text-[#1E40AF] dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        {primary.lockAspectRatio ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Proporción</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3" />
                            <span>Libre</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label>
                      <span className="text-[11px] text-slate-500">Anchura</span>
                      <input
                        type="number"
                        step={unit === 'cm' ? '0.1' : '1'}
                        min="0.2"
                        value={fromMm(primary.widthMm, unit)}
                        onChange={(e) =>
                          updateDimension('width', parseFloat(e.target.value) || 1)
                        }
                        className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                      />
                    </label>
                    <label>
                      <span className="text-[11px] text-slate-500">Altura</span>
                      <input
                        type="number"
                        step={unit === 'cm' ? '0.1' : '1'}
                        min="0.2"
                        value={fromMm(primary.heightMm, unit)}
                        onChange={(e) =>
                          updateDimension('height', parseFloat(e.target.value) || 1)
                        }
                        className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                      />
                    </label>
                  </div>
                </div>

                {/* Position & Rotation */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                    Posición ({unit}) y rotación
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <label>
                      <span className="text-[11px] text-slate-500">X</span>
                      <input
                        type="number"
                        step={unit === 'cm' ? '0.1' : '1'}
                        value={fromMm(
                          primary.centerXMm - primary.widthMm / 2,
                          unit
                        )}
                        onChange={(e) =>
                          updatePosition('x', parseFloat(e.target.value) || 0)
                        }
                        className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                      />
                    </label>
                    <label>
                      <span className="text-[11px] text-slate-500">Y</span>
                      <input
                        type="number"
                        step={unit === 'cm' ? '0.1' : '1'}
                        value={fromMm(
                          primary.centerYMm - primary.heightMm / 2,
                          unit
                        )}
                        onChange={(e) =>
                          updatePosition('y', parseFloat(e.target.value) || 0)
                        }
                        className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                      />
                    </label>
                    <label>
                      <span className="text-[11px] text-slate-500">Rot. °</span>
                      <input
                        type="number"
                        value={Math.round(primary.angle)}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          onUpdateSelectedElement(primary.id, (el) => ({
                            ...el,
                            angle: ((val % 360) + 360) % 360,
                          }));
                        }}
                        className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                      />
                    </label>
                  </div>

                  {/* Flip H / V & Export PNG & Vector Edit */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {onFlipSelected && (
                      <>
                        <button
                          type="button"
                          onClick={() => onFlipSelected('x')}
                          className={`h-7 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                            primary.flipX
                              ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#6D28D9]'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]/60 dark:hover:bg-slate-800'
                          }`}
                        >
                          <FlipHorizontal2 className="w-3.5 h-3.5" />
                          <span>Voltear H</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onFlipSelected('y')}
                          className={`h-7 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                            primary.flipY
                              ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#6D28D9]'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]/60 dark:hover:bg-slate-800'
                          }`}
                        >
                          <FlipVertical2 className="w-3.5 h-3.5" />
                          <span>Voltear V</span>
                        </button>
                      </>
                    )}
                  </div>

                  {onEditVectorNodes &&
                    ((primaryDrawing?.vectorNodes && primaryDrawing.vectorNodes.length > 0) ||
                      primaryShape?.shapeType === 'custom-path') && (
                      <button
                        type="button"
                        onClick={() => onEditVectorNodes(primary.id)}
                        className="w-full h-8 px-3 rounded-lg layco-accent-btn text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Editar nodos vectoriales</span>
                      </button>
                    )}

                  {onSaveElementAsImage && (
                    <button
                      type="button"
                      onClick={() => onSaveElementAsImage(primary)}
                      className="w-full h-7 px-2.5 rounded-lg border border-[#DDD6FE] dark:border-slate-700 text-[#6D28D9] dark:text-violet-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Guardar elemento como PNG</span>
                    </button>
                  )}
                </div>

                {/* Anchoring (Word-style) */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                    Anclaje y bloqueo
                  </span>
                  <select
                    value={primary.anchoring?.mode ?? 'free'}
                    onChange={(e) => {
                      const mode = e.target.value as AnchorMode;
                      onUpdateSelectedElement(primary.id, (el) => ({
                        ...el,
                        anchoring: {
                          mode,
                          lockPosition:
                            mode === 'page' || mode === 'position'
                              ? true
                              : el.anchoring?.lockPosition ?? false,
                          lockSize:
                            mode === 'page'
                              ? true
                              : el.anchoring?.lockSize ?? false,
                        },
                      }));
                    }}
                    className="w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="free">Mover libremente</option>
                    <option value="position">Fijar a una posición</option>
                    <option value="page">Fijar a la página (bloqueo total)</option>
                  </select>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(primary.anchoring?.lockPosition)}
                        onChange={(e) =>
                          onUpdateSelectedElement(primary.id, (el) => ({
                            ...el,
                            anchoring: {
                              mode: el.anchoring?.mode ?? 'free',
                              lockPosition: e.target.checked,
                              lockSize: el.anchoring?.lockSize ?? false,
                            },
                          }))
                        }
                      />
                      <span>Bloquear posición</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(primary.anchoring?.lockSize)}
                        onChange={(e) =>
                          onUpdateSelectedElement(primary.id, (el) => ({
                            ...el,
                            anchoring: {
                              mode: el.anchoring?.mode ?? 'free',
                              lockPosition: el.anchoring?.lockPosition ?? false,
                              lockSize: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>Bloquear tamaño</span>
                    </label>
                  </div>
                </div>

                {/* Text Box Quick Properties */}
                {primaryText && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                      Cuadro de texto
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTextBox?.(primaryText.id)}
                      className="w-full h-8 px-3 rounded-md layco-accent-btn font-medium cursor-pointer"
                    >
                      Editar contenido de texto
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <label>
                        <span className="text-[11px] text-slate-500">Alineación V.</span>
                        <select
                          value={primaryText.verticalAlign ?? 'top'}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryText.id, (el) =>
                              isTextElement(el)
                                ? {
                                    ...el,
                                    verticalAlign: e.target.value as
                                      | 'top'
                                      | 'middle'
                                      | 'bottom',
                                  }
                                : el
                            )
                          }
                          className="mt-1 w-full h-8 px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                        >
                          <option value="top">Superior</option>
                          <option value="middle">Centrado</option>
                          <option value="bottom">Inferior</option>
                        </select>
                      </label>
                      <label>
                        <span className="text-[11px] text-slate-500">Margen int. mm</span>
                        <input
                          type="number"
                          min="0"
                          max="25"
                          step="0.5"
                          value={primaryText.paddingMm ?? 2}
                          onChange={(e) => {
                            const paddingMm = Math.max(
                              0,
                              parseFloat(e.target.value) || 0
                            );
                            onUpdateSelectedElement(primaryText.id, (el) =>
                              isTextElement(el) ? { ...el, paddingMm } : el
                            );
                          }}
                          className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* Image Quick Crop & Smart Fit */}
                {primaryImage && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                      Recorte y ajuste inteligente
                    </span>
                    <button
                      type="button"
                      onClick={onOpenCropModal}
                      className="w-full h-8 px-3 rounded-md layco-accent-btn font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      <span>Abrir editor de recorte</span>
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSmartFitSelected('fitMargins')}
                        className="h-8 px-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                      >
                        Ajustar a márgenes
                      </button>
                      <button
                        type="button"
                        onClick={() => onSmartFitSelected('fitPage')}
                        className="h-8 px-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                      >
                        Ajustar a página
                      </button>
                      <button
                        type="button"
                        onClick={() => onSmartFitSelected('center')}
                        className="h-8 px-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                      >
                        Centrar
                      </button>
                      <button
                        type="button"
                        onClick={() => onSmartFitSelected('restoreOriginal')}
                        className="h-8 px-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                      >
                        Restaurar orig.
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* TAB 2: FORMAT (BORDERS, ROUNDING, OPACITY, COLOR WHEEL, IMAGE ADJUSTMENTS) */}
        {activeTab === 'format' && (
          <>
            {!primary ? (
              <div className="text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center">
                Selecciona un elemento para editar bordes, redondeado, transparencia, colores o filtros de imagen.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Transparency */}
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Transparencia / Opacidad
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {Math.round((primary.opacity ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={Math.round((primary.opacity ?? 1) * 100)}
                    onChange={(e) =>
                      onUpdateSelectedElement(primary.id, (el) => ({
                        ...el,
                        opacity: Number(e.target.value) / 100,
                      }))
                    }
                    className="w-full accent-[#6D28D9] cursor-pointer"
                  />
                </div>

                {/* Shape Fill Color Wheel */}
                {primaryShape &&
                  primaryShape.shapeType !== 'line' &&
                  primaryShape.shapeType !== 'dashed-line' && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        Relleno (sólido o degradado)
                      </span>
                      <ColorWheelPicker
                        value={primaryShape.fill}
                        allowNone={true}
                        allowGradient={true}
                        recentColors={settings.recentColors}
                        favoriteColors={settings.favoriteColors}
                        customPalettes={settings.customPalettes}
                        onRecordRecentColor={onRecordRecentColor}
                        onAddFavoriteColor={onAddFavoriteColor}
                        onSaveCustomPalettes={onSaveCustomPalettes}
                        onActivateEyedropper={onActivateEyedropper}
                        onChange={(fill: FillStyle) =>
                          onUpdateSelectedElement(primaryShape.id, (el) =>
                            isShapeElement(el) ? { ...el, fill } : el
                          )
                        }
                      />
                    </div>
                  )}

                {/* Icon / Drawing Color Wheel & Vector Stroke Controls */}
                {(primaryIcon || primaryDrawing) && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                      {primaryIcon
                        ? 'Color o degradado del icono'
                        : 'Trazo del dibujo / vector'}
                    </span>
                    <ColorWheelPicker
                      value={
                        primaryIcon
                          ? primaryIcon.fill ?? {
                              type: 'solid',
                              color: primaryIcon.color,
                              opacity: primary.opacity ?? 1,
                            }
                          : {
                              type: 'solid',
                              color: primaryDrawing?.strokeColor || '#6D28D9',
                              opacity: primary.opacity ?? 1,
                            }
                      }
                      allowNone={false}
                      allowGradient={Boolean(primaryIcon)}
                      recentColors={settings.recentColors}
                      favoriteColors={settings.favoriteColors}
                      customPalettes={settings.customPalettes}
                      onRecordRecentColor={onRecordRecentColor}
                      onAddFavoriteColor={onAddFavoriteColor}
                      onSaveCustomPalettes={onSaveCustomPalettes}
                      onActivateEyedropper={onActivateEyedropper}
                      onChange={(fill) =>
                        onUpdateSelectedElement(primary.id, (el) => {
                          if (isIconElement(el)) {
                            return {
                              ...el,
                              color: fill.color,
                              fill,
                              opacity: fill.opacity ?? 1,
                            };
                          }
                          if (isDrawingElement(el)) {
                            return {
                              ...el,
                              strokeColor: fill.color,
                              opacity: fill.opacity ?? 1,
                            };
                          }
                          return el;
                        })
                      }
                    />

                    {primaryDrawing && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <label>
                            <span className="text-[10px] text-slate-500">
                              Grosor (mm)
                            </span>
                            <input
                              type="number"
                              min="0.2"
                              max="20"
                              step="0.2"
                              value={primaryDrawing.strokeWidthMm}
                              onChange={(e) => {
                                const w = Math.max(
                                  0.2,
                                  parseFloat(e.target.value) || 1
                                );
                                onUpdateSelectedElement(primaryDrawing.id, (el) =>
                                  isDrawingElement(el)
                                    ? { ...el, strokeWidthMm: w }
                                    : el
                                );
                              }}
                              className="mt-1 w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                            />
                          </label>
                          <label>
                            <span className="text-[10px] text-slate-500">
                              Extremos
                            </span>
                            <select
                              value={primaryDrawing.lineCap ?? 'round'}
                              onChange={(e) => {
                                const lineCap = e.target.value as
                                  | 'butt'
                                  | 'round'
                                  | 'square';
                                onUpdateSelectedElement(primaryDrawing.id, (el) =>
                                  isDrawingElement(el) ? { ...el, lineCap } : el
                                );
                              }}
                              className="mt-1 w-full h-8 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                            >
                              <option value="round">Redondo</option>
                              <option value="butt">Plano</option>
                              <option value="square">Cuadrado</option>
                            </select>
                          </label>
                        </div>

                        {primaryDrawing.closed && (
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                              Relleno de trazado cerrado
                            </span>
                            <ColorWheelPicker
                              value={
                                primaryDrawing.fill ?? {
                                  type: 'none',
                                  color: '#EDE9FE',
                                  opacity: 1,
                                }
                              }
                              allowNone={true}
                              allowGradient={true}
                              recentColors={settings.recentColors}
                              favoriteColors={settings.favoriteColors}
                              customPalettes={settings.customPalettes}
                              onRecordRecentColor={onRecordRecentColor}
                              onAddFavoriteColor={onAddFavoriteColor}
                              onSaveCustomPalettes={onSaveCustomPalettes}
                              onActivateEyedropper={onActivateEyedropper}
                              onChange={(fill) =>
                                onUpdateSelectedElement(primaryDrawing.id, (el) =>
                                  isDrawingElement(el) ? { ...el, fill } : el
                                )
                              }
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Text Box Background Fill */}
                {primaryText && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Fondo del cuadro de texto
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(
                            primaryText.backgroundColor &&
                              primaryText.backgroundColor !== 'transparent'
                          )}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryText.id, (el) =>
                              isTextElement(el)
                                ? {
                                    ...el,
                                    backgroundColor: e.target.checked
                                      ? '#F5F3FF'
                                      : 'transparent',
                                  }
                                : el
                            )
                          }
                        />
                        <span>Relleno</span>
                      </label>
                    </div>
                    {primaryText.backgroundColor &&
                      primaryText.backgroundColor !== 'transparent' && (
                        <input
                          type="color"
                          value={primaryText.backgroundColor}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryText.id, (el) =>
                              isTextElement(el)
                                ? { ...el, backgroundColor: e.target.value }
                                : el
                            )
                          }
                          className="w-full h-8 rounded-lg border border-slate-200 cursor-pointer"
                        />
                      )}
                  </div>
                )}

                {/* Borders & Rounded Corners (Image, Shape, or Text Box) */}
                {(primaryImage || primaryShape || primaryText) && (() => {
                  const supportsCorners =
                    Boolean(primaryImage) ||
                    Boolean(primaryText) ||
                    primaryShape?.shapeType === 'rect' ||
                    primaryShape?.shapeType === 'rounded-rect' ||
                    primaryShape?.shapeType === 'square' ||
                    primaryShape?.shapeType === 'speech-bubble';
                  const currentRadii: CornerRadiiMm = normalizeCornerRadiiMm(
                    primaryImage || primaryText || primaryShape || {},
                    primary.widthMm,
                    primary.heightMm
                  );
                  const maxCornerMm = Math.max(
                    0,
                    Math.round(Math.min(primary.widthMm, primary.heightMm) / 2)
                  );
                  const applyCornerRadii = (next: CornerRadiiMm) => {
                    const avg = Number(
                      ((next.tl + next.tr + next.br + next.bl) / 4).toFixed(1)
                    );
                    onUpdateSelectedElement(primary.id, (el) => ({
                      ...el,
                      cornerRadiiMm: next,
                      cornerRadiusMm: avg,
                    }));
                  };

                  return (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Borde y esquinas
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(
                            primaryImage
                              ? primaryImage.border?.enabled
                              : primaryText
                                ? primaryText.border?.enabled
                                : primaryShape?.stroke.enabled
                          )}
                          onChange={(e) => {
                            const enabled = e.target.checked;
                            onUpdateSelectedElement(primary.id, (el) => {
                              if (isImageElement(el) || isTextElement(el)) {
                                return {
                                  ...el,
                                  border: {
                                    enabled,
                                    color: el.border?.color ?? '#1E293B',
                                    widthMm: el.border?.widthMm ?? 0.6,
                                    style: el.border?.style ?? 'solid',
                                  },
                                };
                              }
                              if (isShapeElement(el)) {
                                return {
                                  ...el,
                                  stroke: { ...el.stroke, enabled },
                                };
                              }
                              return el;
                            });
                          }}
                        />
                        <span>Contorno</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <label>
                        <span className="text-[10px] text-slate-500">Color</span>
                        <input
                          type="color"
                          value={
                            primaryImage
                              ? primaryImage.border?.color ?? '#1E293B'
                              : primaryText
                                ? primaryText.border?.color ?? '#1E293B'
                                : primaryShape?.stroke.color ?? '#1E293B'
                          }
                          onChange={(e) => {
                            const color = e.target.value;
                            onUpdateSelectedElement(primary.id, (el) => {
                              if (isImageElement(el) || isTextElement(el)) {
                                return {
                                  ...el,
                                  border: {
                                    enabled: true,
                                    color,
                                    widthMm: el.border?.widthMm ?? 0.6,
                                    style: el.border?.style ?? 'solid',
                                  },
                                };
                              }
                              if (isShapeElement(el)) {
                                return { ...el, stroke: { ...el.stroke, color } };
                              }
                              return el;
                            });
                          }}
                          className="mt-1 w-full h-8 rounded border border-slate-200 cursor-pointer"
                        />
                      </label>
                      <label>
                        <span className="text-[10px] text-slate-500">Grosor mm</span>
                        <input
                          type="number"
                          min="0.2"
                          max="20"
                          step="0.2"
                          value={
                            primaryImage
                              ? primaryImage.border?.widthMm ?? 1
                              : primaryText
                                ? primaryText.border?.widthMm ?? 0.6
                                : primaryShape?.stroke.widthMm ?? 1
                          }
                          onChange={(e) => {
                            const widthMm = Math.max(
                              0.2,
                              parseFloat(e.target.value) || 1
                            );
                            onUpdateSelectedElement(primary.id, (el) => {
                              if (isImageElement(el) || isTextElement(el)) {
                                return {
                                  ...el,
                                  border: {
                                    enabled: true,
                                    color: el.border?.color ?? '#1E293B',
                                    widthMm,
                                    style: el.border?.style ?? 'solid',
                                  },
                                };
                              }
                              if (isShapeElement(el)) {
                                return {
                                  ...el,
                                  stroke: { ...el.stroke, widthMm },
                                };
                              }
                              return el;
                            });
                          }}
                          className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                        />
                      </label>
                      <label>
                        <span className="text-[10px] text-slate-500">Estilo</span>
                        <select
                          value={
                            primaryImage
                              ? primaryImage.border?.style ?? 'solid'
                              : primaryText
                                ? primaryText.border?.style ?? 'solid'
                                : primaryShape?.stroke.style ?? 'solid'
                          }
                          onChange={(e) => {
                            const style = e.target.value as 'solid' | 'dashed';
                            onUpdateSelectedElement(primary.id, (el) => {
                              if (isImageElement(el) || isTextElement(el)) {
                                return {
                                  ...el,
                                  border: {
                                    enabled: true,
                                    color: el.border?.color ?? '#1E293B',
                                    widthMm: el.border?.widthMm ?? 0.6,
                                    style,
                                  },
                                };
                              }
                              if (isShapeElement(el)) {
                                return {
                                  ...el,
                                  stroke: { ...el.stroke, style },
                                };
                              }
                              return el;
                            });
                          }}
                          className="mt-1 w-full h-8 px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                        >
                          <option value="solid">Sólido</option>
                          <option value="dashed">Discontinuo</option>
                        </select>
                      </label>
                    </div>

                    {primaryShape && (
                      <label className="block">
                        <span className="text-[10px] text-slate-500">
                          Extremos de línea
                        </span>
                        <select
                          value={primaryShape.stroke.lineCap ?? 'round'}
                          onChange={(e) => {
                            const lineCap = e.target.value as
                              | 'butt'
                              | 'round'
                              | 'square';
                            onUpdateSelectedElement(primaryShape.id, (el) =>
                              isShapeElement(el)
                                ? { ...el, stroke: { ...el.stroke, lineCap } }
                                : el
                            );
                          }}
                          className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                        >
                          <option value="round">Redondo</option>
                          <option value="butt">Plano</option>
                          <option value="square">Cuadrado</option>
                        </select>
                      </label>
                    )}

                    {/* Per-corner Radius Editor */}
                    {supportsCorners && (
                      <div className="space-y-2 rounded-xl border border-[#EDE9FE] dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-950/50 p-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                            Esquinas (mm)
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setLockCornersUniform((v) => !v)}
                              title="Vincular o editar esquinas independientes"
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                                lockCornersUniform
                                  ? 'bg-[#EDE9FE] text-[#6D28D9]'
                                  : 'bg-white border border-slate-200 text-slate-500'
                              }`}
                            >
                              {lockCornersUniform ? (
                                <Lock className="w-2.5 h-2.5" />
                              ) : (
                                <Unlock className="w-2.5 h-2.5" />
                              )}
                              <span>{lockCornersUniform ? 'Uniforme' : 'Individual'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                applyCornerRadii({ tl: 0, tr: 0, br: 0, bl: 0 })
                              }
                              className="text-[10px] text-slate-500 hover:text-[#6D28D9] px-1 cursor-pointer"
                            >
                              0
                            </button>
                          </div>
                        </div>

                        <input
                          type="range"
                          min="0"
                          max={Math.max(10, maxCornerMm)}
                          step="1"
                          value={Math.round(currentRadii.tl)}
                          onChange={(e) => {
                            const r = Number(e.target.value);
                            applyCornerRadii({ tl: r, tr: r, br: r, bl: r });
                          }}
                          className="w-full accent-[#6D28D9] cursor-pointer"
                        />

                        <div className="grid grid-cols-4 gap-1.5">
                          {(
                            [
                              ['tl', 'Sup I'],
                              ['tr', 'Sup D'],
                              ['bl', 'Inf I'],
                              ['br', 'Inf D'],
                            ] as const
                          ).map(([corner, label]) => (
                            <label key={corner}>
                              <span className="text-[9px] text-slate-500 block">
                                {label}
                              </span>
                              <input
                                type="number"
                                min="0"
                                max={Math.max(10, maxCornerMm)}
                                step="1"
                                value={Math.round(currentRadii[corner])}
                                onChange={(e) => {
                                  const v = Math.max(
                                    0,
                                    Math.min(
                                      maxCornerMm,
                                      parseFloat(e.target.value) || 0
                                    )
                                  );
                                  if (lockCornersUniform) {
                                    applyCornerRadii({ tl: v, tr: v, br: v, bl: v });
                                  } else {
                                    applyCornerRadii({
                                      ...currentRadii,
                                      [corner]: v,
                                    });
                                  }
                                }}
                                className="mt-0.5 w-full h-7 px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px]"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Optional Shadow */}
                    <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(primary.shadow?.enabled)}
                        onChange={(e) =>
                          onUpdateSelectedElement(primary.id, (el) => ({
                            ...el,
                            shadow: {
                              enabled: e.target.checked,
                              blurMm: el.shadow?.blurMm ?? 3,
                              offsetXMm: el.shadow?.offsetXMm ?? 1.5,
                              offsetYMm: el.shadow?.offsetYMm ?? 1.5,
                              color: el.shadow?.color ?? 'rgba(15,23,42,0.28)',
                            },
                          }))
                        }
                      />
                      <span>Sombra suave opcional</span>
                    </label>

                    {primaryImage && (
                      <button
                        type="button"
                        onClick={onApplyImageStyleToTemplate}
                        className="w-full h-8 px-3 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 font-medium cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Aplicar estilo a toda la plantilla</span>
                      </button>
                    )}
                  </div>
                  );
                })()}

                {/* Visual Adjustments for Images */}
                {primaryImage && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Ajustes visuales de imagen
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSelectedElement(primaryImage.id, (el) =>
                            isImageElement(el)
                              ? { ...el, adjustments: { ...DEFAULT_IMAGE_ADJUSTMENTS } }
                              : el
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restablecer</span>
                      </button>
                    </div>

                    {(
                      [
                        ['brightness', 'Brillo'],
                        ['contrast', 'Contraste'],
                        ['saturation', 'Saturación'],
                        ['temperature', 'Temperatura'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="block">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>{label}</span>
                          <span className="font-mono tabular-nums">{adj[key]}</span>
                        </div>
                        <input
                          type="range"
                          min="-80"
                          max="80"
                          value={adj[key]}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onUpdateSelectedElement(primaryImage.id, (el) =>
                              isImageElement(el)
                                ? {
                                    ...el,
                                    adjustments: {
                                      ...(el.adjustments ?? DEFAULT_IMAGE_ADJUSTMENTS),
                                      [key]: val,
                                    },
                                  }
                                : el
                            );
                          }}
                          className="w-full accent-[#6D28D9] cursor-pointer"
                        />
                      </label>
                    ))}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={adj.grayscale}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryImage.id, (el) =>
                              isImageElement(el)
                                ? {
                                    ...el,
                                    adjustments: {
                                      ...(el.adjustments ?? DEFAULT_IMAGE_ADJUSTMENTS),
                                      grayscale: e.target.checked,
                                    },
                                  }
                                : el
                            )
                          }
                        />
                        <span>Escala de grises</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={adj.blackAndWhite}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryImage.id, (el) =>
                              isImageElement(el)
                                ? {
                                    ...el,
                                    adjustments: {
                                      ...(el.adjustments ?? DEFAULT_IMAGE_ADJUSTMENTS),
                                      blackAndWhite: e.target.checked,
                                    },
                                  }
                                : el
                            )
                          }
                        />
                        <span>Blanco y negro</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* TAB 3: LAYERS */}
        {activeTab === 'layers' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Capas de la página ({page.elements.length})
              </span>
            </div>

            {page.elements.length === 0 ? (
              <div className="text-slate-500 border border-dashed border-[#DDD6FE] dark:border-slate-700 rounded-xl p-4 text-center">
                Esta página no tiene capas todavía. Inserta una imagen, texto, forma o trazo.
              </div>
            ) : (
              <div className="space-y-1.5">
                {[...page.elements].reverse().map((el) => {
                  const isSel = selectedElements.some((s) => s.id === el.id);
                  const isVisible = el.visible !== false;
                  const isLocked = Boolean(el.anchoring?.lockPosition);
                  return (
                    <div
                      key={el.id}
                      onClick={() => onSelectElements?.([el.id])}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors cursor-pointer ${
                        isSel
                          ? 'border-[#6D28D9] bg-[#F5F3FF] dark:bg-violet-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-[#FAF9FE] dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {el.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {isImageElement(el)
                            ? 'Imagen'
                            : isTextElement(el)
                              ? 'Texto'
                              : isShapeElement(el)
                                ? 'Forma'
                                : isIconElement(el)
                                  ? 'Icono'
                                  : 'Trazo'}
                        </p>
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleElementVisible?.(el.id)}
                          title={isVisible ? 'Ocultar capa' : 'Mostrar capa'}
                          className="p-1 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                        >
                          {isVisible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleElementLocked?.(el.id)}
                          title={isLocked ? 'Desbloquear' : 'Bloquear'}
                          className={`p-1 rounded hover:bg-white dark:hover:bg-slate-700 cursor-pointer ${
                            isLocked ? 'text-[#6D28D9]' : 'text-slate-500'
                          }`}
                        >
                          {isLocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveElementLayer?.(el.id, 'up')}
                          title="Subir capa"
                          className="p-1 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveElementLayer?.(el.id, 'down')}
                          title="Bajar capa"
                          className="p-1 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteElementById?.(el.id)}
                          title="Eliminar capa"
                          className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PAPER & MARGINS */}
        {activeTab === 'paper' && (
          <div className="space-y-4">
            <label className="block">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Nombre de página
              </span>
              <input
                type="text"
                value={page.title}
                onChange={(e) => onUpdatePageSettings({ title: e.target.value })}
                className="mt-1 w-full h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </label>

            <label className="block">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Formato de papel
              </span>
              <select
                value={page.paperPreset}
                onChange={(e) =>
                  handlePaperPresetChange(e.target.value as PaperPresetId)
                }
                className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {PAPER_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.description}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleOrientationChange('vertical')}
                className={`h-8 rounded border font-medium cursor-pointer ${
                  page.orientation === 'vertical'
                    ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40 text-[#1E40AF] dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Vertical
              </button>
              <button
                type="button"
                onClick={() => handleOrientationChange('horizontal')}
                className={`h-8 rounded border font-medium cursor-pointer ${
                  page.orientation === 'horizontal'
                    ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40 text-[#1E40AF] dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Horizontal
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="text-[11px] text-slate-500">Ancho ({unit})</span>
                <input
                  type="number"
                  step={unit === 'cm' ? '0.1' : '1'}
                  value={fromMm(page.widthMm, unit)}
                  onChange={(e) =>
                    handleDimensionChange('width', parseFloat(e.target.value) || 100)
                  }
                  className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </label>
              <label>
                <span className="text-[11px] text-slate-500">Alto ({unit})</span>
                <input
                  type="number"
                  step={unit === 'cm' ? '0.1' : '1'}
                  value={fromMm(page.heightMm, unit)}
                  onChange={(e) =>
                    handleDimensionChange('height', parseFloat(e.target.value) || 100)
                  }
                  className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Márgenes ({unit})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePageSettings(
                      { marginsMm: createUniformMargins(10) },
                      applyPaperToAll
                    )
                  }
                  className="text-[11px] layco-accent-text hover:underline cursor-pointer"
                >
                  Estándar 10 mm
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['top', 'Superior'],
                    ['bottom', 'Inferior'],
                    ['left', 'Izquierdo'],
                    ['right', 'Derecho'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    <span className="text-[11px] text-slate-500">{label}</span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      min="0"
                      value={fromMm(page.marginsMm[key], unit)}
                      onChange={(e) =>
                        handleMarginChange(key, parseFloat(e.target.value) || 0)
                      }
                      className="mt-1 w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                    />
                  </label>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={applyPaperToAll}
                onChange={(e) => setApplyPaperToAll(e.target.checked)}
              />
              <span>Aplicar configuración a todas las páginas</span>
            </label>
          </div>
        )}
      </div>
    </aside>
  );
};
