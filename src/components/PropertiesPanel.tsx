import React, { useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  ChevronDown,
  ChevronUp,
  CopyPlus,
  Crop,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Italic,
  Lock,
  PenTool,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Underline,
  Ungroup,
  Unlock,
  X,
} from 'lucide-react';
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
import { AVAILABLE_FONTS, FONT_SIZES_PT } from '../lib/textStyles';
import {
  isLineLikeShape,
  normalizeCornerRadiiMm,
} from '../lib/vectorLibrary';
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
  type ImageAnchorMode,
  type ImageWrapMode,
  type MarginsMm,
  type PageDocument,
  type PageElement,
  type PaperOrientation,
  type PaperPresetId,
  type UnitType,
} from '../types/print';
import { ColorWheelPicker } from './ColorWheelPicker';
import type { AlignAction } from './EditorToolbar';
import type {
  ActiveTextFormatState,
  RichTextCommandApi,
} from './RichTextSurface';

interface PropertiesPanelProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  page: PageDocument;
  unit: UnitType;
  settings: AppSettings;
  selectedElements: PageElement[];
  textEditingTarget: 'none' | 'document' | string;
  activeTextFormat: ActiveTextFormatState;
  onRichTextCommand: (fn: (api: RichTextCommandApi) => void) => void;
  onToggleDocumentBodyMode: () => void;
  onChangeUnit: (unit: UnitType) => void;
  onUpdateSelectedElement: (
    elementId: string,
    updater: (el: PageElement) => PageElement
  ) => void;
  onOpenCropModal: () => void;
  onSmartFitSelected: (
    mode:
      | 'fitPage'
      | 'fitMargins'
      | 'center'
      | 'fillMarginsCrop'
      | 'restoreOriginal'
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
  onMoveElementLayer?: (
    elementId: string,
    dir: 'up' | 'down' | 'front' | 'back'
  ) => void;
  onAlignSelected?: (action: AlignAction) => void;
  onDistributeSelected?: (axis: 'horizontal' | 'vertical') => void;
  onGroupSelected?: () => void;
  onUngroupSelected?: () => void;
  onDuplicateSelected?: () => void;
  onDeleteSelected?: () => void;
  onChangeImageWrapMode?: (elementId: string, mode: ImageWrapMode) => void;
}

const SectionBlock: React.FC<{
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#EDE9FE] dark:border-slate-800 pb-3 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full py-1.5 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
      >
        <span>{title}</span>
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        )}
      </button>
      {open && <div className="pt-2 space-y-2.5">{children}</div>}
    </div>
  );
};

const PropRow: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
      {label}
    </span>
    <div className="w-[144px] flex items-center justify-end gap-1">
      {children}
    </div>
  </div>
);

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  collapsed,
  onToggleCollapse,
  page,
  unit,
  settings,
  selectedElements,
  textEditingTarget,
  activeTextFormat,
  onRichTextCommand,
  onToggleDocumentBodyMode,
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
  onMoveElementLayer,
  onAlignSelected,
  onDistributeSelected,
  onGroupSelected,
  onUngroupSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onChangeImageWrapMode,
}) => {
  const [applyPaperToAll, setApplyPaperToAll] = useState(false);
  const [lockCornersUniform, setLockCornersUniform] = useState(true);

  if (collapsed) {
    return (
      <aside className="w-10 bg-white dark:bg-slate-900 border-l border-[#EDE9FE] dark:border-slate-800 flex flex-col items-center py-2.5 gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Mostrar propiedades"
          className="p-1.5 rounded-lg text-[#6D28D9] hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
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

  const isTextContext =
    textEditingTarget !== 'none' || Boolean(primaryText);
  const isEditingInlineText = textEditingTarget !== 'none';

  const ensureTextEditable = (cb: () => void) => {
    if (textEditingTarget !== 'none') {
      cb();
      return;
    }
    if (primaryText && onEditTextBox) {
      onEditTextBox(primaryText.id);
      setTimeout(cb, 60);
      return;
    }
    onToggleDocumentBodyMode();
    setTimeout(cb, 60);
  };

  const updateDimension = (axis: 'width' | 'height', displayVal: number) => {
    if (!primary) return;
    const newMm = Math.max(1, toMm(displayVal, unit));
    onUpdateSelectedElement(primary.id, (el) => {
      const lock = 'lockAspectRatio' in el ? Boolean(el.lockAspectRatio) : false;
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

  const contextSubtitle = isTextContext
    ? primaryText && !isEditingInlineText
      ? 'Cuadro de texto'
      : 'Edición de texto'
    : selectedElements.length > 1
      ? `${selectedElements.length} elementos`
      : primaryImage
        ? 'Imagen seleccionada'
        : primaryShape
          ? 'Forma seleccionada'
          : primaryIcon
            ? 'Icono seleccionado'
            : primaryDrawing
              ? 'Trazo / vector'
              : 'Página activa';

  const adj = primaryImage?.adjustments ?? DEFAULT_IMAGE_ADJUSTMENTS;

  return (
    <aside className="w-[276px] bg-white dark:bg-slate-900 border-l border-[#EDE9FE] dark:border-slate-800 flex flex-col shrink-0 h-full select-none">
      {/* Contextual Header */}
      <div className="h-11 px-3.5 border-b border-[#EDE9FE] dark:border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-[#6D28D9] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
              Propiedades
            </h2>
            <p className="text-[10px] text-[#6D28D9] dark:text-violet-300 truncate leading-tight">
              {contextSubtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Ocultar propiedades"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Contextual Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 text-xs">
        {/* ==================== 1. TEXT CONTEXT ==================== */}
        {isTextContext && (
          <>
            {primaryText && !isEditingInlineText && (
              <button
                type="button"
                onClick={() => onEditTextBox?.(primaryText.id)}
                className="w-full h-8 px-3 rounded-xl layco-accent-btn font-semibold cursor-pointer"
              >
                Editar texto en el lienzo
              </button>
            )}

            <SectionBlock title="Tipografía">
              <PropRow label="Familia">
                <select
                  value={activeTextFormat.fontFamily}
                  onChange={(e) => {
                    const fam = e.target.value;
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setFontFamily(fam))
                    );
                  }}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                >
                  {AVAILABLE_FONTS.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </PropRow>

              <PropRow label="Tamaño">
                <select
                  value={activeTextFormat.fontSizePt}
                  onChange={(e) => {
                    const pt = Number(e.target.value) || 12;
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setFontSizePt(pt))
                    );
                  }}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-mono tabular-nums"
                >
                  {FONT_SIZES_PT.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt} pt
                    </option>
                  ))}
                </select>
              </PropRow>

              <PropRow label="Estilo">
                <div className="grid grid-cols-3 gap-1 w-full">
                  <button
                    type="button"
                    title="Negrita"
                    onClick={() =>
                      ensureTextEditable(() =>
                        onRichTextCommand((api) => api.toggleBold())
                      )
                    }
                    className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                      activeTextFormat.bold
                        ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9]'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                    }`}
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Cursiva"
                    onClick={() =>
                      ensureTextEditable(() =>
                        onRichTextCommand((api) => api.toggleItalic())
                      )
                    }
                    className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                      activeTextFormat.italic
                        ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9]'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                    }`}
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Subrayado"
                    onClick={() =>
                      ensureTextEditable(() =>
                        onRichTextCommand((api) => api.toggleUnderline())
                      )
                    }
                    className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                      activeTextFormat.underline
                        ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9]'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                    }`}
                  >
                    <Underline className="w-3.5 h-3.5" />
                  </button>
                </div>
              </PropRow>

              <PropRow label="Color de texto">
                <input
                  type="color"
                  value={activeTextFormat.color || '#1E293B'}
                  onChange={(e) => {
                    const hex = e.target.value;
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setTextColor(hex))
                    );
                  }}
                  className="w-full h-7 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </PropRow>

              <PropRow label="Resaltado">
                <div className="flex items-center gap-1 w-full">
                  <input
                    type="color"
                    value={
                      activeTextFormat.highlightColor &&
                      activeTextFormat.highlightColor !== 'transparent'
                        ? activeTextFormat.highlightColor
                        : '#EDE9FE'
                    }
                    onChange={(e) => {
                      const hex = e.target.value;
                      ensureTextEditable(() =>
                        onRichTextCommand((api) => api.setHighlightColor(hex))
                      );
                    }}
                    className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                  />
                  <button
                    type="button"
                    title="Quitar resaltado"
                    onClick={() =>
                      ensureTextEditable(() =>
                        onRichTextCommand((api) => api.setHighlightColor(null))
                      )
                    }
                    className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] hover:bg-slate-50 cursor-pointer"
                  >
                    Sin
                  </button>
                </div>
              </PropRow>
            </SectionBlock>

            <SectionBlock title="Color y relleno">
              {primaryText ? (
                <>
                  <PropRow label="Color de fondo">
                    <div className="flex items-center gap-1 w-full">
                      <input
                        type="color"
                        value={
                          primaryText.backgroundColor &&
                          primaryText.backgroundColor !== 'transparent'
                            ? primaryText.backgroundColor
                            : '#F5F3FF'
                        }
                        onChange={(e) => {
                          const hex = e.target.value;
                          onUpdateSelectedElement(primaryText.id, (el) =>
                            isTextElement(el) ? { ...el, backgroundColor: hex } : el
                          );
                        }}
                        className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSelectedElement(primaryText.id, (el) =>
                            isTextElement(el)
                              ? { ...el, backgroundColor: 'transparent' }
                              : el
                          )
                        }
                        className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] cursor-pointer"
                      >
                        Sin
                      </button>
                    </div>
                  </PropRow>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-600 dark:text-slate-400">
                        Opacidad
                      </span>
                      <span className="font-mono tabular-nums">
                        {Math.round((primaryText.opacity ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={Math.round((primaryText.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        onUpdateSelectedElement(primaryText.id, (el) => ({
                          ...el,
                          opacity: Number(e.target.value) / 100,
                        }))
                      }
                      className="w-full accent-[#6D28D9] cursor-pointer"
                    />
                  </div>
                </>
              ) : (
                <PropRow label="Fondo párrafo">
                  <div className="flex items-center gap-1 w-full">
                    <input
                      type="color"
                      value={
                        activeTextFormat.paragraphBgColor &&
                        activeTextFormat.paragraphBgColor !== 'transparent'
                          ? activeTextFormat.paragraphBgColor
                          : '#F5F3FF'
                      }
                      onChange={(e) => {
                        const hex = e.target.value;
                        onRichTextCommand((api) => api.setParagraphBackground(hex));
                      }}
                      className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onRichTextCommand((api) => api.setParagraphBackground(null))
                      }
                      className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] cursor-pointer"
                    >
                      Sin
                    </button>
                  </div>
                </PropRow>
              )}
            </SectionBlock>

            <SectionBlock title="Espaciado">
              <PropRow label="Interlineado">
                <select
                  value={activeTextFormat.lineHeight}
                  onChange={(e) => {
                    const lh = parseFloat(e.target.value) || 1.35;
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setLineHeight(lh))
                    );
                  }}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px]"
                >
                  {[1.0, 1.15, 1.35, 1.5, 1.75, 2.0].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </PropRow>

              <PropRow label="Espacio párrafo">
                <input
                  type="number"
                  min="0"
                  max="36"
                  step="2"
                  value={activeTextFormat.spaceAfterPt}
                  onChange={(e) => {
                    const after = Math.max(0, parseFloat(e.target.value) || 0);
                    ensureTextEditable(() =>
                      onRichTextCommand((api) =>
                        api.setParagraphSpacing(
                          activeTextFormat.spaceBeforePt,
                          after
                        )
                      )
                    );
                  }}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px] tabular-nums"
                />
              </PropRow>

              <PropRow label="Alineación">
                <div className="grid grid-cols-4 gap-1 w-full">
                  {(
                    [
                      ['left', AlignLeft, 'Izquierda'],
                      ['center', AlignCenter, 'Centro'],
                      ['right', AlignRight, 'Derecha'],
                      ['justify', AlignJustify, 'Justificado'],
                    ] as const
                  ).map(([align, Icon, title]) => (
                    <button
                      key={align}
                      type="button"
                      title={title}
                      onClick={() =>
                        ensureTextEditable(() =>
                          onRichTextCommand((api) => api.setAlign(align))
                        )
                      }
                      className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                        activeTextFormat.align === align
                          ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9]'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              </PropRow>
            </SectionBlock>

            <SectionBlock title="Efectos">
              <PropRow label="Sombra de texto">
                <button
                  type="button"
                  onClick={() =>
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.toggleTextShadow())
                    )
                  }
                  className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                    activeTextFormat.hasTextShadow
                      ? 'bg-[#6D28D9]'
                      : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                      activeTextFormat.hasTextShadow ? 'translate-x-4' : ''
                    }`}
                  />
                </button>
              </PropRow>

              <PropRow label="Contorno texto">
                <button
                  type="button"
                  onClick={() =>
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.toggleTextOutline())
                    )
                  }
                  className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                    activeTextFormat.hasTextOutline
                      ? 'bg-[#6D28D9]'
                      : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                      activeTextFormat.hasTextOutline ? 'translate-x-4' : ''
                    }`}
                  />
                </button>
              </PropRow>

              <PropRow label="Espaciado letras">
                <input
                  type="number"
                  min="-2"
                  max="12"
                  step="0.5"
                  value={activeTextFormat.letterSpacingPt}
                  onChange={(e) => {
                    const pt = parseFloat(e.target.value) || 0;
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setLetterSpacingPt(pt))
                    );
                  }}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px] tabular-nums"
                />
              </PropRow>

              {/* Live Specimen Preview Box (matching reference Aa) */}
              <div className="mt-2 h-11 rounded-xl border border-[#E9D5FF] dark:border-violet-800 bg-linear-to-r from-[#F5F3FF] via-white to-[#F5F3FF] dark:from-slate-800 dark:to-slate-900 flex items-center justify-center overflow-hidden">
                <span
                  style={{
                    fontFamily: activeTextFormat.fontFamily,
                    color: activeTextFormat.color || '#1E293B',
                    fontWeight: activeTextFormat.bold ? 700 : 500,
                    fontStyle: activeTextFormat.italic ? 'italic' : 'normal',
                    textDecoration: activeTextFormat.underline
                      ? 'underline'
                      : 'none',
                    letterSpacing: `${activeTextFormat.letterSpacingPt}pt`,
                    textShadow: activeTextFormat.hasTextShadow
                      ? '0 2px 6px rgba(109, 40, 217, 0.45)'
                      : 'none',
                  }}
                  className="text-lg"
                >
                  Aa
                </span>
              </div>
            </SectionBlock>

            {primaryText && (
              <SectionBlock title="Caja y posición" defaultOpen={false}>
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="text-[10px] text-slate-500">
                      Ancho ({unit})
                    </span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      value={fromMm(primaryText.widthMm, unit)}
                      onChange={(e) =>
                        updateDimension('width', parseFloat(e.target.value) || 10)
                      }
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500">
                      Alto ({unit})
                    </span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      value={fromMm(primaryText.heightMm, unit)}
                      onChange={(e) =>
                        updateDimension('height', parseFloat(e.target.value) || 10)
                      }
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                    />
                  </label>
                </div>
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CopyPlus className="w-3 h-3" />
                    <span>Duplicar</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    className="flex-1 h-7 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </SectionBlock>
            )}
          </>
        )}

        {/* ==================== 2. IMAGE CONTEXT ==================== */}
        {!isTextContext && primaryImage && (
          <>
            <SectionBlock title="Dimensiones y recorte">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  {primaryImage.naturalWidthPx}×{primaryImage.naturalHeightPx} px ·{' '}
                  {detectOrientationLabel(
                    primaryImage.widthMm,
                    primaryImage.heightMm
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedElement(primaryImage.id, (el) =>
                      isImageElement(el)
                        ? { ...el, lockAspectRatio: !el.lockAspectRatio }
                        : el
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] cursor-pointer ${
                    primaryImage.lockAspectRatio
                      ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]'
                      : 'border-slate-200 text-slate-500'
                  }`}
                >
                  {primaryImage.lockAspectRatio ? (
                    <Lock className="w-2.5 h-2.5" />
                  ) : (
                    <Unlock className="w-2.5 h-2.5" />
                  )}
                  <span>{primaryImage.lockAspectRatio ? 'Proporción' : 'Libre'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="text-[10px] text-slate-500">Ancho ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    value={fromMm(primaryImage.widthMm, unit)}
                    onChange={(e) =>
                      updateDimension('width', parseFloat(e.target.value) || 1)
                    }
                    className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                  />
                </label>
                <label>
                  <span className="text-[10px] text-slate-500">Alto ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    value={fromMm(primaryImage.heightMm, unit)}
                    onChange={(e) =>
                      updateDimension('height', parseFloat(e.target.value) || 1)
                    }
                    className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={onOpenCropModal}
                className="w-full h-8 px-3 rounded-xl layco-accent-btn font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Recortar imagen</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSmartFitSelected('fitMargins')}
                  className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] text-[11px] cursor-pointer"
                >
                  A márgenes
                </button>
                <button
                  type="button"
                  onClick={() => onSmartFitSelected('fitPage')}
                  className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] text-[11px] cursor-pointer"
                >
                  A página
                </button>
                <button
                  type="button"
                  onClick={() => onSmartFitSelected('center')}
                  className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] text-[11px] cursor-pointer"
                >
                  Centrar
                </button>
                <button
                  type="button"
                  onClick={() => onSmartFitSelected('restoreOriginal')}
                  className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] text-[11px] cursor-pointer"
                >
                  Restaurar
                </button>
              </div>
            </SectionBlock>

            <SectionBlock title="Ajuste de texto y anclaje">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['inline', 'En línea'],
                    ['square', 'Cuadrado'],
                    ['tight', 'Estrecho'],
                    ['top-bottom', 'Arriba/abajo'],
                    ['behind', 'Detrás'],
                    ['in-front', 'Delante'],
                  ] as Array<[ImageWrapMode, string]>
                ).map(([mode, label]) => {
                  const active = (primaryImage.wrapMode ?? 'in-front') === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        if (onChangeImageWrapMode) {
                          onChangeImageWrapMode(primaryImage.id, mode);
                        } else {
                          onUpdateSelectedElement(primaryImage.id, (el) =>
                            isImageElement(el) ? { ...el, wrapMode: mode } : el
                          );
                        }
                      }}
                      className={`h-7 px-1 rounded-lg border text-[10px] font-medium truncate cursor-pointer transition-colors ${
                        active
                          ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9] dark:bg-violet-950/60 dark:text-violet-200'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <PropRow label="Anclaje">
                <select
                  value={primaryImage.anchorMode ?? 'fixed'}
                  onChange={(e) => {
                    const anchorMode = e.target.value as ImageAnchorMode;
                    if (anchorMode === 'inline' && onChangeImageWrapMode) {
                      onChangeImageWrapMode(primaryImage.id, 'inline');
                      return;
                    }
                    onUpdateSelectedElement(primaryImage.id, (el) =>
                      isImageElement(el) ? { ...el, anchorMode } : el
                    );
                  }}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                >
                  <option value="fixed">Fijo en página</option>
                  <option value="move-with-text">Mover con texto</option>
                  <option value="inline">En línea con texto</option>
                </select>
              </PropRow>

              <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(primaryImage.anchoring?.lockPosition)}
                  onChange={(e) =>
                    onUpdateSelectedElement(primaryImage.id, (el) => ({
                      ...el,
                      anchoring: {
                        mode: e.target.checked ? 'position' : 'free',
                        lockPosition: e.target.checked,
                        lockSize: Boolean(el.anchoring?.lockSize),
                      },
                    }))
                  }
                />
                <span>Bloquear posición en página</span>
              </label>
            </SectionBlock>

            <SectionBlock title="Posición y rotación">
              <div className="grid grid-cols-3 gap-1.5">
                <label>
                  <span className="text-[10px] text-slate-500">X ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    value={fromMm(
                      primaryImage.centerXMm - primaryImage.widthMm / 2,
                      unit
                    )}
                    onChange={(e) =>
                      updatePosition('x', parseFloat(e.target.value) || 0)
                    }
                    className="mt-0.5 w-full h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                  />
                </label>
                <label>
                  <span className="text-[10px] text-slate-500">Y ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'cm' ? '0.1' : '1'}
                    value={fromMm(
                      primaryImage.centerYMm - primaryImage.heightMm / 2,
                      unit
                    )}
                    onChange={(e) =>
                      updatePosition('y', parseFloat(e.target.value) || 0)
                    }
                    className="mt-0.5 w-full h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                  />
                </label>
                <label>
                  <span className="text-[10px] text-slate-500">Rot. °</span>
                  <input
                    type="number"
                    value={Math.round(primaryImage.angle)}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      onUpdateSelectedElement(primaryImage.id, (el) => ({
                        ...el,
                        angle: ((val % 360) + 360) % 360,
                      }));
                    }}
                    className="mt-0.5 w-full h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                  />
                </label>
              </div>

              {onFlipSelected && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onFlipSelected('x')}
                    className={`h-7 rounded-lg border text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer ${
                      primaryImage.flipX
                        ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#6D28D9]'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5" />
                    <span>Voltear H</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onFlipSelected('y')}
                    className={`h-7 rounded-lg border text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer ${
                      primaryImage.flipY
                        ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#6D28D9]'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <FlipVertical2 className="w-3.5 h-3.5" />
                    <span>Voltear V</span>
                  </button>
                </div>
              )}

              {onAlignSelected && (
                <div className="grid grid-cols-6 gap-1">
                  {(
                    [
                      ['left', AlignStartVertical, 'Izquierda'],
                      ['centerH', AlignCenterVertical, 'Centro H'],
                      ['right', AlignEndVertical, 'Derecha'],
                      ['top', AlignStartHorizontal, 'Arriba'],
                      ['centerV', AlignCenterHorizontal, 'Centro V'],
                      ['bottom', AlignEndHorizontal, 'Abajo'],
                    ] as const
                  ).map(([act, Icon, title]) => (
                    <button
                      key={act}
                      type="button"
                      title={title}
                      onClick={() => onAlignSelected(act)}
                      className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] flex items-center justify-center cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              )}
            </SectionBlock>

            <SectionBlock title="Transparencia, bordes y sombras">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-600 dark:text-slate-400">
                    Transparencia / Opacidad
                  </span>
                  <span className="font-mono tabular-nums">
                    {Math.round((primaryImage.opacity ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={Math.round((primaryImage.opacity ?? 1) * 100)}
                  onChange={(e) =>
                    onUpdateSelectedElement(primaryImage.id, (el) => ({
                      ...el,
                      opacity: Number(e.target.value) / 100,
                    }))
                  }
                  className="w-full accent-[#6D28D9] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(primaryImage.border?.enabled)}
                    onChange={(e) =>
                      onUpdateSelectedElement(primaryImage.id, (el) =>
                        isImageElement(el)
                          ? {
                              ...el,
                              border: {
                                enabled: e.target.checked,
                                color: el.border?.color ?? '#1E293B',
                                widthMm: el.border?.widthMm ?? 0.8,
                                style: el.border?.style ?? 'solid',
                              },
                            }
                          : el
                      )
                    }
                  />
                  <span>Borde</span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(primaryImage.shadow?.enabled)}
                    onChange={(e) =>
                      onUpdateSelectedElement(primaryImage.id, (el) => ({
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
                  <span>Sombra</span>
                </label>
              </div>

              {primaryImage.border?.enabled && (
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="color"
                    value={primaryImage.border.color}
                    onChange={(e) =>
                      onUpdateSelectedElement(primaryImage.id, (el) =>
                        isImageElement(el)
                          ? {
                              ...el,
                              border: { ...el.border!, color: e.target.value },
                            }
                          : el
                      )
                    }
                    className="w-full h-7 rounded-lg border border-slate-200 cursor-pointer"
                  />
                  <input
                    type="number"
                    min="0.2"
                    max="15"
                    step="0.2"
                    value={primaryImage.border.widthMm}
                    onChange={(e) =>
                      onUpdateSelectedElement(primaryImage.id, (el) =>
                        isImageElement(el)
                          ? {
                              ...el,
                              border: {
                                ...el.border!,
                                widthMm: Math.max(
                                  0.2,
                                  parseFloat(e.target.value) || 0.5
                                ),
                              },
                            }
                          : el
                      )
                    }
                    className="w-full h-7 px-1.5 rounded-lg border border-slate-200 font-mono text-[11px]"
                  />
                  <select
                    value={primaryImage.border.style}
                    onChange={(e) =>
                      onUpdateSelectedElement(primaryImage.id, (el) =>
                        isImageElement(el)
                          ? {
                              ...el,
                              border: {
                                ...el.border!,
                                style: e.target.value as 'solid' | 'dashed',
                              },
                            }
                          : el
                      )
                    }
                    className="w-full h-7 px-1 rounded-lg border border-slate-200 text-[10px]"
                  >
                    <option value="solid">Sólido</option>
                    <option value="dashed">Guiones</option>
                  </select>
                </div>
              )}

              {/* Corners */}
              {(() => {
                const radii = normalizeCornerRadiiMm(
                  primaryImage,
                  primaryImage.widthMm,
                  primaryImage.heightMm
                );
                const maxC = Math.max(
                  5,
                  Math.round(
                    Math.min(primaryImage.widthMm, primaryImage.heightMm) / 2
                  )
                );
                const applyRadii = (next: CornerRadiiMm) => {
                  const avg = Number(
                    ((next.tl + next.tr + next.br + next.bl) / 4).toFixed(1)
                  );
                  onUpdateSelectedElement(primaryImage.id, (el) => ({
                    ...el,
                    cornerRadiiMm: next,
                    cornerRadiusMm: avg,
                  }));
                };
                return (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-500">
                        Esquinas redondeadas ({Math.round(radii.tl)} mm)
                      </span>
                      <button
                        type="button"
                        onClick={() => setLockCornersUniform((v) => !v)}
                        className="text-[10px] text-[#6D28D9] cursor-pointer"
                      >
                        {lockCornersUniform ? 'Uniforme' : 'Individual'}
                      </button>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={maxC}
                      value={Math.round(radii.tl)}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        applyRadii({ tl: r, tr: r, br: r, bl: r });
                      }}
                      className="w-full accent-[#6D28D9] cursor-pointer"
                    />
                    {!lockCornersUniform && (
                      <div className="grid grid-cols-4 gap-1">
                        {(['tl', 'tr', 'bl', 'br'] as const).map((k) => (
                          <input
                            key={k}
                            type="number"
                            min="0"
                            max={maxC}
                            value={Math.round(radii[k])}
                            onChange={(e) =>
                              applyRadii({
                                ...radii,
                                [k]: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-6 px-1 rounded border border-slate-200 font-mono text-[10px]"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </SectionBlock>

            <SectionBlock title="Ajustes de imagen" defaultOpen={false}>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedElement(primaryImage.id, (el) =>
                      isImageElement(el)
                        ? { ...el, adjustments: { ...DEFAULT_IMAGE_ADJUSTMENTS } }
                        : el
                    )
                  }
                  className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-[#6D28D9] cursor-pointer"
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
                  <div className="flex justify-between text-[10px] text-slate-500">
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
              <div className="grid grid-cols-2 gap-1.5 pt-1">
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
                  <span>Grises</span>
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
                  <span>Blanco/Negro</span>
                </label>
              </div>
              {page.templateConfig && (
                <button
                  type="button"
                  onClick={onApplyImageStyleToTemplate}
                  className="w-full h-7 rounded-lg border border-[#DDD6FE] text-[#6D28D9] hover:bg-[#F5F3FF] text-[11px] cursor-pointer"
                >
                  Aplicar estilo a plantilla
                </button>
              )}
            </SectionBlock>
          </>
        )}

        {/* ==================== 3. SHAPE / ICON / DRAWING CONTEXT ==================== */}
        {!isTextContext &&
          primary &&
          (primaryShape || primaryIcon || primaryDrawing) && (
            <>
              <SectionBlock title="Relleno y contorno">
                {primaryShape && !isLineLikeShape(primaryShape.shapeType) && (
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
                  )}

                {(primaryIcon || primaryDrawing) && (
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
                )}

                {primaryShape && !isLineLikeShape(primaryShape.shapeType) && (
                  <div className="space-y-1.5 pb-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block shadow-xs" title="Control amarillo de redondeo estilo Word" />
                        <span>Redondeo de esquinas</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#6D28D9]">
                        {primaryShape.cornerRadiusMm ?? 0} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="30"
                      step="1"
                      value={primaryShape.cornerRadiusMm ?? 0}
                      onChange={(e) =>
                        onUpdateSelectedElement(primaryShape.id, (el) =>
                          isShapeElement(el)
                            ? {
                                ...el,
                                cornerRadiusMm: parseFloat(e.target.value) || 0,
                              }
                            : el
                        )
                      }
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                )}

                {primaryShape && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={primaryShape.stroke.enabled}
                        onChange={(e) =>
                          onUpdateSelectedElement(primaryShape.id, (el) =>
                            isShapeElement(el)
                              ? {
                                  ...el,
                                  stroke: {
                                    ...el.stroke,
                                    enabled: e.target.checked,
                                  },
                                }
                              : el
                          )
                        }
                      />
                      <span>Contorno habilitado</span>
                    </label>
                    {primaryShape.stroke.enabled && (
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="color"
                          value={primaryShape.stroke.color}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryShape.id, (el) =>
                              isShapeElement(el)
                                ? {
                                    ...el,
                                    stroke: { ...el.stroke, color: e.target.value },
                                  }
                                : el
                            )
                          }
                          className="w-full h-7 rounded-lg border border-slate-200 cursor-pointer"
                        />
                        <input
                          type="number"
                          min="0.2"
                          max="20"
                          step="0.2"
                          value={primaryShape.stroke.widthMm}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryShape.id, (el) =>
                              isShapeElement(el)
                                ? {
                                    ...el,
                                    stroke: {
                                      ...el.stroke,
                                      widthMm: Math.max(
                                        0.2,
                                        parseFloat(e.target.value) || 0.5
                                      ),
                                    },
                                  }
                                : el
                            )
                          }
                          className="w-full h-7 px-1.5 rounded-lg border border-slate-200 font-mono text-[11px]"
                        />
                          <select
                          value={primaryShape.stroke.style}
                          onChange={(e) =>
                            onUpdateSelectedElement(primaryShape.id, (el) =>
                              isShapeElement(el)
                                ? {
                                    ...el,
                                    stroke: {
                                      ...el.stroke,
                                      style: e.target.value as 'solid' | 'dashed' | 'dotted',
                                    },
                                  }
                                : el
                            )
                          }
                          className="w-full h-7 px-1 rounded-lg border border-slate-200 text-[10px]"
                        >
                          <option value="solid">Sólido</option>
                          <option value="dashed">Guiones</option>
                          <option value="dotted">Puntos</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {primaryDrawing && (
                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label>
                      <span className="text-[10px] text-slate-500">Grosor (mm)</span>
                      <input
                        type="number"
                        min="0.2"
                        max="20"
                        step="0.2"
                        value={primaryDrawing.strokeWidthMm}
                        onChange={(e) =>
                          onUpdateSelectedElement(primaryDrawing.id, (el) =>
                            isDrawingElement(el)
                              ? {
                                  ...el,
                                  strokeWidthMm: Math.max(
                                    0.2,
                                    parseFloat(e.target.value) || 0.8
                                  ),
                                }
                              : el
                          )
                        }
                        className="mt-0.5 w-full h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-[11px]"
                      />
                    </label>
                    <label>
                      <span className="text-[10px] text-slate-500">Estilo línea</span>
                      <select
                        value={primaryDrawing.strokeStyle ?? 'solid'}
                        onChange={(e) =>
                          onUpdateSelectedElement(primaryDrawing.id, (el) =>
                            isDrawingElement(el)
                              ? {
                                  ...el,
                                  strokeStyle: e.target.value as
                                    | 'solid'
                                    | 'dashed'
                                    | 'dotted',
                                }
                              : el
                          )
                        }
                        className="mt-0.5 w-full h-7 px-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
                      >
                        <option value="solid">Sólida</option>
                        <option value="dashed">Discontinua</option>
                        <option value="dotted">Punteada</option>
                      </select>
                    </label>
                  </div>
                )}

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-600 dark:text-slate-400">
                      Opacidad
                    </span>
                    <span className="font-mono tabular-nums">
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
              </SectionBlock>

              <SectionBlock title="Dimensiones y rotación">
                {'lockAspectRatio' in primary && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSelectedElement(primary.id, (el) =>
                          'lockAspectRatio' in el
                            ? { ...el, lockAspectRatio: !el.lockAspectRatio }
                            : el
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] cursor-pointer ${
                        primary.lockAspectRatio
                          ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]'
                          : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      {primary.lockAspectRatio ? (
                        <Lock className="w-2.5 h-2.5" />
                      ) : (
                        <Unlock className="w-2.5 h-2.5" />
                      )}
                      <span>
                        {primary.lockAspectRatio ? 'Proporción fija' : 'Libre'}
                      </span>
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-1.5">
                  <label>
                    <span className="text-[10px] text-slate-500">Ancho</span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      value={fromMm(primary.widthMm, unit)}
                      onChange={(e) =>
                        updateDimension('width', parseFloat(e.target.value) || 1)
                      }
                      className="mt-0.5 w-full h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500">Alto</span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      value={fromMm(primary.heightMm, unit)}
                      onChange={(e) =>
                        updateDimension('height', parseFloat(e.target.value) || 1)
                      }
                      className="mt-0.5 w-full h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500">Rot. °</span>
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
                      className="mt-0.5 w-full h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                    />
                  </label>
                </div>

                {onEditVectorNodes &&
                  ((primaryDrawing?.vectorNodes &&
                    primaryDrawing.vectorNodes.length > 0) ||
                    primaryShape?.shapeType === 'custom-path') && (
                    <button
                      type="button"
                      onClick={() => onEditVectorNodes(primary.id)}
                      className="w-full h-8 rounded-xl layco-accent-btn text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <span>Editar nodos vectoriales</span>
                    </button>
                  )}
              </SectionBlock>

              <SectionBlock title="Efectos y posición" defaultOpen={false}>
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
                  <span>Sombra suave</span>
                </label>

                <select
                  value={primary.anchoring?.mode ?? 'free'}
                  onChange={(e) => {
                    const mode = e.target.value as AnchorMode;
                    onUpdateSelectedElement(primary.id, (el) => ({
                      ...el,
                      anchoring: {
                        mode,
                        lockPosition: mode === 'page' || mode === 'position',
                        lockSize: mode === 'page',
                      },
                    }));
                  }}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                >
                  <option value="free">Mover libremente</option>
                  <option value="position">Fijar posición</option>
                  <option value="page">Bloquear en hoja</option>
                </select>

                {onMoveElementLayer && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onMoveElementLayer(primary.id, 'front')}
                      className="h-7 rounded-lg border border-slate-200 hover:bg-[#F5F3FF] inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
                    >
                      <ArrowUpToLine className="w-3 h-3" />
                      <span>Al frente</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveElementLayer(primary.id, 'back')}
                      className="h-7 rounded-lg border border-slate-200 hover:bg-[#F5F3FF] inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
                    >
                      <ArrowDownToLine className="w-3 h-3" />
                      <span>Atrás</span>
                    </button>
                  </div>
                )}

                {onSaveElementAsImage && (
                  <button
                    type="button"
                    onClick={() => onSaveElementAsImage(primary)}
                    className="w-full h-7 rounded-lg border border-[#DDD6FE] text-[#6D28D9] hover:bg-[#F5F3FF] text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Guardar como PNG</span>
                  </button>
                )}
              </SectionBlock>
            </>
          )}

        {/* ==================== 4. MULTI-SELECTION ==================== */}
        {!isTextContext && selectedElements.length > 1 && (
          <SectionBlock title={`Selección múltiple (${selectedElements.length})`}>
            {onAlignSelected && (
              <div className="grid grid-cols-6 gap-1">
                {(
                  [
                    ['left', AlignStartVertical, 'Izquierda'],
                    ['centerH', AlignCenterVertical, 'Centro H'],
                    ['right', AlignEndVertical, 'Derecha'],
                    ['top', AlignStartHorizontal, 'Arriba'],
                    ['centerV', AlignCenterHorizontal, 'Centro V'],
                    ['bottom', AlignEndHorizontal, 'Abajo'],
                  ] as const
                ).map(([act, Icon, title]) => (
                  <button
                    key={act}
                    type="button"
                    title={title}
                    onClick={() => onAlignSelected(act)}
                    className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] flex items-center justify-center cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            )}

            {selectedElements.length >= 3 && onDistributeSelected && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onDistributeSelected('horizontal')}
                  className="h-7 rounded-lg border border-slate-200 hover:bg-[#F5F3FF] text-[11px] cursor-pointer"
                >
                  Distribuir H
                </button>
                <button
                  type="button"
                  onClick={() => onDistributeSelected('vertical')}
                  className="h-7 rounded-lg border border-slate-200 hover:bg-[#F5F3FF] text-[11px] cursor-pointer"
                >
                  Distribuir V
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {onGroupSelected && (
                <button
                  type="button"
                  onClick={onGroupSelected}
                  className="h-7 rounded-lg layco-accent-btn inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
                >
                  <Group className="w-3.5 h-3.5" />
                  <span>Agrupar</span>
                </button>
              )}
              {onUngroupSelected && (
                <button
                  type="button"
                  onClick={onUngroupSelected}
                  className="h-7 rounded-lg border border-slate-200 hover:bg-[#F5F3FF] inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
                >
                  <Ungroup className="w-3.5 h-3.5" />
                  <span>Desagrupar</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={onDuplicateSelected}
                className="h-7 rounded-lg border border-slate-200 hover:bg-[#F5F3FF] inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
              >
                <CopyPlus className="w-3 h-3" />
                <span>Duplicar</span>
              </button>
              <button
                type="button"
                onClick={onDeleteSelected}
                className="h-7 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Eliminar</span>
              </button>
            </div>
          </SectionBlock>
        )}

        {/* ==================== 5. PAGE / DOCUMENT DEFAULT CONTEXT ==================== */}
        {!isTextContext && selectedElements.length === 0 && (
          <>
            <SectionBlock title="Documento y página actual">
              <PropRow label="Título">
                <input
                  type="text"
                  value={page.title}
                  onChange={(e) => onUpdatePageSettings({ title: e.target.value })}
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                />
              </PropRow>

              <PropRow label="Formato">
                <select
                  value={page.paperPreset}
                  onChange={(e) =>
                    handlePaperPresetChange(e.target.value as PaperPresetId)
                  }
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                >
                  {PAPER_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </PropRow>

              <PropRow label="Orientación">
                <div className="grid grid-cols-2 gap-1 w-full">
                  <button
                    type="button"
                    onClick={() => handleOrientationChange('vertical')}
                    className={`h-7 rounded-lg border text-[11px] cursor-pointer ${
                      page.orientation === 'vertical'
                        ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9] font-semibold'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Vertical
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOrientationChange('horizontal')}
                    className={`h-7 rounded-lg border text-[11px] cursor-pointer ${
                      page.orientation === 'horizontal'
                        ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9] font-semibold'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Horizontal
                  </button>
                </div>
              </PropRow>

              <PropRow label="Unidad">
                <div className="grid grid-cols-2 gap-1 w-full">
                  {(['mm', 'cm'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => onChangeUnit(u)}
                      className={`h-7 rounded-lg border text-[11px] uppercase cursor-pointer ${
                        unit === u
                          ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9] font-semibold'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </PropRow>
            </SectionBlock>

            <SectionBlock title={`Márgenes (${unit})`}>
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
                    <span className="text-[10px] text-slate-500">{label}</span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      min="0"
                      value={fromMm(page.marginsMm[key], unit)}
                      onChange={(e) => {
                        const mmVal = Math.max(
                          0,
                          toMm(parseFloat(e.target.value) || 0, unit)
                        );
                        onUpdatePageSettings(
                          {
                            marginsMm: {
                              ...page.marginsMm,
                              [key]: Number(mmVal.toFixed(1)),
                            },
                          },
                          applyPaperToAll
                        );
                      }}
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono tabular-nums"
                    />
                  </label>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyPaperToAll}
                    onChange={(e) => setApplyPaperToAll(e.target.checked)}
                  />
                  <span>Todas las hojas</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePageSettings(
                      { marginsMm: createUniformMargins(10) },
                      applyPaperToAll
                    )
                  }
                  className="text-[11px] text-[#6D28D9] hover:underline cursor-pointer"
                >
                  Estándar 10 mm
                </button>
              </div>
            </SectionBlock>

            <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
              Selecciona texto, una imagen o un elemento en la hoja para ver sus propiedades contextuales aquí.
            </p>
          </>
        )}
      </div>
    </aside>
  );
};
