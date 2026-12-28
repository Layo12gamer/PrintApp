import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  PanelRightClose,
  PanelRightOpen,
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
  getAssetObjectUrl,
} from '../lib/imageUtils';
import {
  createUniformMargins,
  fromMm,
  PAPER_PRESETS,
  toMm,
} from '../lib/paperFormats';
import {
  HEADER_STYLE_PRESETS,
  normalizeHeaderFooterSettings,
  PAGE_NUMBER_FORMAT_OPTIONS,
} from '../lib/headerFooterUtils';
import { FONT_SIZES_PT } from '../lib/textStyles';
import { buildHtmlFromTextTemplateMeta } from '../lib/textTemplates';
import {
  isCuadroShape,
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
  type HeaderFooterSettings,
  type ImageAnchorMode,
  type ImageAsset,
  type ImageWrapMode,
  type PageDocument,
  type PageElement,
  type PageNumberFormat,
  type PageNumberPosition,
  type PageShapeElement,
  type PageTextElement,
  type PaperOrientation,
  type PaperPresetId,
  type ShapeImageFill,
  type TextTemplateField,
  type UnitType,
} from '../types/print';
import {
  ColorWheelPicker,
  fillStyleToCss,
  parseCssToFillStyle,
} from './ColorWheelPicker';
import type { AlignAction } from './EditorToolbar';
import { FontFamilyPicker } from './FontFamilyPicker';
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
  projectHeaderFooter?: HeaderFooterSettings;
  onUpdateProjectHeaderFooter?: (hf: HeaderFooterSettings) => void;
  onUpdatePageDocument?: (patch: Partial<PageDocument>) => void;
  onOpenLabelEditor?: () => void;
  onRecordRecentColor: (hex: string) => void;
  onAddFavoriteColor: (hex: string) => void;
  onSaveCustomPalettes?: (palettes: CustomColorPalette[]) => void;
  onActivateEyedropper?: () => void;
  onEditTextBox?: (elementId: string, selectAll?: boolean) => void;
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
  assets?: ImageAsset[];
  onImportCuadroImageFile?: (shapeId: string, file: File) => void | Promise<void>;
}

const ColorField: React.FC<{
  value: string;
  onChange: (cssColor: string) => void;
  onClear?: () => void;
  clearLabel?: string;
  allowGradient?: boolean;
  recentColors?: string[];
  favoriteColors?: string[];
  customPalettes?: CustomColorPalette[];
  onRecordRecentColor?: (hex: string) => void;
  onAddFavoriteColor?: (hex: string) => void;
  onSaveCustomPalettes?: (palettes: CustomColorPalette[]) => void;
  onActivateEyedropper?: () => void;
}> = ({
  value,
  onChange,
  onClear,
  clearLabel = 'Sin',
  allowGradient = false,
  recentColors,
  favoriteColors,
  customPalettes,
  onRecordRecentColor,
  onAddFavoriteColor,
  onSaveCustomPalettes,
  onActivateEyedropper,
}) => {
  const [open, setOpen] = useState(false);
  const isNone = !value || value === 'transparent';
  const isGrad = !isNone && value.includes('gradient(');
  const displayCss = isNone ? '#000000' : value;
  const parsedFill = useMemo(
    () =>
      isNone
        ? ({ type: 'none', color: '#000000' } as FillStyle)
        : parseCssToFillStyle(displayCss),
    [isNone, displayCss]
  );

  return (
    <div className="relative w-full">
      <div className="flex items-center gap-1.5 w-full">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((prev) => !prev)}
          className="flex-1 h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] flex items-center gap-2 cursor-pointer hover:border-[var(--layco-accent)] transition-colors shadow-2xs"
        >
          <span
            className="w-4 h-4 rounded-sm border border-slate-300 dark:border-[#2E2E3D] shrink-0"
            style={{
              backgroundColor: isNone || isGrad ? 'transparent' : displayCss,
              backgroundImage: isNone
                ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)'
                : isGrad
                  ? displayCss
                  : undefined,
              backgroundSize: isNone ? '6px 6px' : undefined,
            }}
          />
          <span className="font-mono text-[11px] text-slate-700 dark:text-slate-200 truncate uppercase">
            {isNone ? 'Ninguno' : isGrad ? 'Degradado' : displayCss}
          </span>
        </button>

        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] text-[10px] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#191922] cursor-pointer"
          >
            {clearLabel}
          </button>
        )}
      </div>

      {open && (
        <div className="fixed sm:absolute top-8 right-0 left-auto w-[252px] z-50 p-2.5 rounded-xl border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] shadow-2xl space-y-2">
          <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-[#252531]">
            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-200">
              {allowGradient ? 'Color, degradado y gotero' : 'Selector de color en vivo'}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#191922] text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <ColorWheelPicker
            value={parsedFill}
            allowGradient={allowGradient}
            recentColors={recentColors}
            favoriteColors={favoriteColors}
            customPalettes={customPalettes}
            onChange={(next) => {
              if (next.type === 'none') {
                if (onClear) onClear();
                else onChange('transparent');
              } else if (next.type === 'linear' || next.type === 'radial') {
                onChange(fillStyleToCss(next));
              } else {
                onChange(next.color);
              }
            }}
            onRecordRecentColor={onRecordRecentColor}
            onAddFavoriteColor={onAddFavoriteColor}
            onSaveCustomPalettes={onSaveCustomPalettes}
            onActivateEyedropper={onActivateEyedropper}
            allowNone={Boolean(onClear)}
          />
        </div>
      )}
    </div>
  );
};

const SectionBlock: React.FC<{
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#EDE9FE] dark:border-[#252531] pb-3 last:border-b-0">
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
  projectHeaderFooter,
  onUpdateProjectHeaderFooter,
  onUpdatePageDocument,
  onOpenLabelEditor,
  assets = [],
  onImportCuadroImageFile,
}) => {
  const [applyPaperToAll, setApplyPaperToAll] = useState(false);
  const [lockCornersUniform, setLockCornersUniform] = useState(true);
  const [templatePanelTab, setTemplatePanelTab] = useState<'template' | 'normal'>('template');
  const [hfNumQuery, setHfNumQuery] = useState('');
  const [cuadroAssetPickerOpen, setCuadroAssetPickerOpen] = useState(false);
  const [cuadroThumbUrls, setCuadroThumbUrls] = useState<Record<string, string>>({});
  const cuadroFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!cuadroAssetPickerOpen || assets.length === 0) return;
    let active = true;
    const loadThumbs = async () => {
      const entries = await Promise.all(
        assets.slice(0, 24).map(async (asset) => {
          const url = await getAssetObjectUrl(asset.id);
          return [asset.id, url ?? ''] as const;
        })
      );
      if (!active) return;
      const map: Record<string, string> = {};
      for (const [id, url] of entries) {
        if (url) map[id] = url;
      }
      setCuadroThumbUrls(map);
    };
    loadThumbs();
    return () => {
      active = false;
    };
  }, [cuadroAssetPickerOpen, assets]);

  const primary = selectedElements.length === 1 ? selectedElements[0] : null;
  const primaryImage = primary && isImageElement(primary) ? primary : null;
  const primaryShape = primary && isShapeElement(primary) ? primary : null;
  const primaryIcon = primary && isIconElement(primary) ? primary : null;
  const primaryDrawing = primary && isDrawingElement(primary) ? primary : null;
  const primaryText = primary && isTextElement(primary) ? primary : null;
  const templateTargetText: PageTextElement | null =
    primaryText?.textTemplateMeta
      ? primaryText
      : primary?.groupId
        ? (page.elements.find(
            (el): el is PageTextElement =>
              isTextElement(el) &&
              el.groupId === primary.groupId &&
              Boolean(el.textTemplateMeta)
          ) ?? null)
        : null;

  const templateSiblingShapes: PageShapeElement[] = useMemo(() => {
    if (!templateTargetText?.groupId) return [];
    return page.elements.filter(
      (el): el is PageShapeElement =>
        isShapeElement(el) && el.groupId === templateTargetText.groupId
    );
  }, [page.elements, templateTargetText?.groupId]);

  useEffect(() => {
    setTemplatePanelTab('template');
  }, [templateTargetText?.id]);

  const isTextContext =
    textEditingTarget !== 'none' || Boolean(primaryText);
  const isEditingInlineText = textEditingTarget !== 'none';
  const showTemplateTab =
    Boolean(templateTargetText?.textTemplateMeta) && templatePanelTab === 'template';

  const ensureTextEditable = (cb: () => void, selectAllIfInactive = true) => {
    if (textEditingTarget !== 'none') {
      cb();
      return;
    }
    if (primaryText && onEditTextBox) {
      onEditTextBox(primaryText.id, selectAllIfInactive);
      setTimeout(cb, 75);
      return;
    }
    onToggleDocumentBodyMode();
    setTimeout(cb, 75);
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

  const updateTemplateField = (
    targetEl: PageTextElement,
    fieldKey: string,
    patch: Partial<TextTemplateField>
  ) => {
    onUpdateSelectedElement(targetEl.id, (el) => {
      if (!isTextElement(el) || !el.textTemplateMeta) return el;
      const nextFields = el.textTemplateMeta.fields.map((f) =>
        f.key === fieldKey ? { ...f, ...patch } : f
      );
      const nextMeta = { ...el.textTemplateMeta, fields: nextFields };
      return {
        ...el,
        textTemplateMeta: nextMeta,
        html: buildHtmlFromTextTemplateMeta(nextMeta),
      };
    });
  };

  return (
    <aside
      style={{ width: collapsed ? 46 : 276 }}
      className="relative layco-panel border-l border-[var(--layco-border)] h-full shrink-0 select-none overflow-hidden transition-[width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      {/* Collapsed slim bar with visible vertical Re-open button */}
      <div
        className={`absolute inset-y-0 right-0 w-[46px] flex flex-col items-center py-2.5 px-1.5 gap-2.5 z-10 transition-[opacity,transform] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          collapsed
            ? 'opacity-100 translate-x-0 pointer-events-auto'
            : 'opacity-0 translate-x-3 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Abrir panel de Propiedades"
          className="w-full py-2.5 px-1 rounded-xl layco-neutral-btn shadow-sm flex flex-col items-center justify-center gap-2 cursor-pointer"
        >
          <PanelRightOpen className="w-4 h-4 layco-accent-text shrink-0" />
          <span className="[writing-mode:vertical-rl] rotate-180 text-[10px] font-semibold tracking-wide">
            Propiedades
          </span>
        </button>
        <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 mt-auto mb-1" />
      </div>

      {/* Expanded properties drawer sliding smoothly */}
      <div
        className={`w-[276px] h-full flex flex-col transition-[opacity,transform] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          collapsed
            ? 'opacity-0 translate-x-6 pointer-events-none'
            : 'opacity-100 translate-x-0'
        }`}
      >
        {/* Contextual Header */}
        <div className="h-11 px-3.5 border-b border-[var(--layco-border)] layco-header-grad flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 layco-accent-text shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                Propiedades
              </h2>
              <p className="text-[10px] layco-accent-text truncate leading-tight">
                {contextSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Ocultar propiedades"
            className="h-7 px-2 rounded-lg text-[11px] font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-[var(--layco-accent-soft)] flex items-center gap-1 cursor-pointer transition-colors"
          >
            <PanelRightClose className="w-3.5 h-3.5" />
            <span>Ocultar</span>
          </button>
        </div>

        {/* Contextual Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 text-xs">
        {/* Split Header Tabs when editing a composite text template (e.g. Signature, Letterhead, Stamp) */}
        {templateTargetText?.textTemplateMeta && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F5F3FF] dark:bg-[#121218] border border-[#EDE9FE] dark:border-[#252531]">
            <button
              type="button"
              onClick={() => setTemplatePanelTab('template')}
              className={`h-7 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                templatePanelTab === 'template'
                  ? 'bg-white dark:bg-[#1F1F2B] layco-accent-text shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              Plantilla
            </button>
            <button
              type="button"
              onClick={() => setTemplatePanelTab('normal')}
              className={`h-7 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                templatePanelTab === 'normal'
                  ? 'bg-white dark:bg-[#1F1F2B] layco-accent-text shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              Normal
            </button>
          </div>
        )}

        {/* PLANTILLA TAB: Structured Fields + Sibling Vector Line/Shape Controls */}
        {showTemplateTab && templateTargetText?.textTemplateMeta && (
          <>
            <SectionBlock title={templateTargetText.textTemplateMeta.title}>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                Llena cada campo automáticamente sin desalinear la plantilla ni mover su línea vectorizada.
              </p>
              <div className="space-y-2.5">
                {templateTargetText.textTemplateMeta.fields.map((field) => (
                  <div
                    key={field.key}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-[#252531] bg-slate-50/70 dark:bg-[#121218] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-100">
                        {field.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Negrita"
                          onClick={() =>
                            updateTemplateField(templateTargetText, field.key, {
                              bold: !field.bold,
                            })
                          }
                          className={`w-5.5 h-5.5 rounded border flex items-center justify-center cursor-pointer ${
                            field.bold
                              ? 'layco-pill-active'
                              : 'border-slate-200 dark:border-[#252531] text-slate-500'
                          }`}
                        >
                          <Bold className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Cursiva"
                          onClick={() =>
                            updateTemplateField(templateTargetText, field.key, {
                              italic: !field.italic,
                            })
                          }
                          className={`w-5.5 h-5.5 rounded border flex items-center justify-center cursor-pointer ${
                            field.italic
                              ? 'layco-pill-active'
                              : 'border-slate-200 dark:border-[#252531] text-slate-500'
                          }`}
                        >
                          <Italic className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) =>
                        updateTemplateField(templateTargetText, field.key, {
                          value: e.target.value,
                        })
                      }
                      className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-[11px] text-slate-900 dark:text-slate-100"
                    />

                    <div className="grid grid-cols-3 gap-1.5 items-center">
                      <div className="col-span-2">
                        <FontFamilyPicker
                          value={field.fontFamily}
                          compact
                          onChange={(fam) =>
                            updateTemplateField(templateTargetText, field.key, {
                              fontFamily: fam,
                            })
                          }
                        />
                      </div>
                      <input
                        type="number"
                        min="6"
                        max="72"
                        step="0.5"
                        value={field.fontSizePt}
                        onChange={(e) =>
                          updateTemplateField(templateTargetText, field.key, {
                            fontSizePt: Math.max(6, parseFloat(e.target.value) || 10),
                          })
                        }
                        className="h-6.5 px-1.5 rounded-md border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] text-[10px] font-mono tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <ColorField
                      value={field.color || '#000000'}
                      allowGradient={true}
                      recentColors={settings.recentColors}
                      favoriteColors={settings.favoriteColors}
                      customPalettes={settings.customPalettes}
                      onChange={(cssColor) =>
                        updateTemplateField(templateTargetText, field.key, {
                          color: cssColor,
                        })
                      }
                      onRecordRecentColor={onRecordRecentColor}
                      onAddFavoriteColor={onAddFavoriteColor}
                      onSaveCustomPalettes={onSaveCustomPalettes}
                      onActivateEyedropper={onActivateEyedropper}
                    />
                  </div>
                ))}
              </div>
            </SectionBlock>

            {templateSiblingShapes.length > 0 && (
              <SectionBlock title="Línea o barra separadora del bloque">
                {templateSiblingShapes.map((shp) => (
                  <div
                    key={shp.id}
                    className="p-2 rounded-xl border border-slate-200 dark:border-[#252531] bg-slate-50/70 dark:bg-[#121218] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
                        {shp.name}
                      </span>
                      <label className="inline-flex items-center gap-1 text-[10px] text-slate-500 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={shp.visible !== false}
                          onChange={(e) =>
                            onUpdateSelectedElement(shp.id, (el) => ({
                              ...el,
                              visible: e.target.checked,
                            }))
                          }
                        />
                        <span>Visible</span>
                      </label>
                    </div>
                    <PropRow label="Color">
                      <ColorField
                        value={
                          isLineLikeShape(shp.shapeType)
                            ? shp.stroke?.color || '#000000'
                            : shp.fill?.color || '#000000'
                        }
                        recentColors={settings.recentColors}
                        favoriteColors={settings.favoriteColors}
                        customPalettes={settings.customPalettes}
                        onChange={(hex) =>
                          onUpdateSelectedElement(shp.id, (el) =>
                            isShapeElement(el)
                              ? isLineLikeShape(el.shapeType)
                                ? { ...el, stroke: { ...el.stroke, color: hex } }
                                : { ...el, fill: { ...el.fill, type: 'solid' as const, color: hex } }
                              : el
                          )
                        }
                        onRecordRecentColor={onRecordRecentColor}
                        onAddFavoriteColor={onAddFavoriteColor}
                        onSaveCustomPalettes={onSaveCustomPalettes}
                        onActivateEyedropper={onActivateEyedropper}
                      />
                    </PropRow>
                    {isLineLikeShape(shp.shapeType) && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <label>
                          <span className="text-[9.5px] text-slate-500">Largo (mm)</span>
                          <input
                            type="number"
                            min="10"
                            max="260"
                            step="2"
                            value={Math.round(shp.widthMm)}
                            onChange={(e) =>
                              onUpdateSelectedElement(shp.id, (el) => ({
                                ...el,
                                widthMm: Math.max(10, parseFloat(e.target.value) || 60),
                              }))
                            }
                            className="mt-0.5 w-full h-6.5 px-1.5 rounded-md border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] font-mono text-[10px]"
                          />
                        </label>
                        <label>
                          <span className="text-[9.5px] text-slate-500">Grosor (mm)</span>
                          <input
                            type="number"
                            min="0.2"
                            max="6"
                            step="0.1"
                            value={shp.stroke.widthMm}
                            onChange={(e) =>
                              onUpdateSelectedElement(shp.id, (el) =>
                                isShapeElement(el)
                                  ? {
                                      ...el,
                                      stroke: {
                                        ...el.stroke,
                                        enabled: true,
                                        widthMm: Math.max(0.2, parseFloat(e.target.value) || 0.5),
                                      },
                                    }
                                  : el
                              )
                            }
                            className="mt-0.5 w-full h-6.5 px-1.5 rounded-md border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#0B0B0F] font-mono text-[10px]"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                ))}
              </SectionBlock>
            )}
          </>
        )}

        {/* ==================== 1. TEXT CONTEXT ==================== */}
        {!showTemplateTab && isTextContext && (
          <>
            {primaryText && !isEditingInlineText && (
              <button
                type="button"
                onClick={() => onEditTextBox?.(primaryText.id, false)}
                className="w-full h-8 px-3 rounded-xl layco-accent-btn font-semibold cursor-pointer"
              >
                Editar texto en el lienzo
              </button>
            )}

            <SectionBlock title="Tipografía">
              <PropRow label="Familia">
                <FontFamilyPicker
                  value={activeTextFormat.fontFamily}
                  onChange={(fam) =>
                    ensureTextEditable(
                      () => onRichTextCommand((api) => api.setFontFamily(fam)),
                      true
                    )
                  }
                />
              </PropRow>

              <PropRow label="Tamaño">
                <div className="flex items-center gap-1 w-full">
                  <button
                    type="button"
                    title="Disminuir tamaño de fuente"
                    aria-label="Disminuir tamaño de fuente"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      ensureTextEditable(() =>
                        onRichTextCommand((api) =>
                          api.setFontSizePt(Math.max(6, Number((activeTextFormat.fontSizePt - 1).toFixed(1))))
                        )
                      )
                    }
                    className="h-7 w-7 shrink-0 rounded-md border border-slate-200 dark:border-[#252531] text-[12px] font-semibold hover:bg-slate-50 dark:hover:bg-[#191922]"
                  >
                    A−
                  </button>
                  <select
                    value={activeTextFormat.fontSizePt}
                    onMouseDown={(e) => e.preventDefault()}
                    onChange={(e) => {
                      const pt = Number(e.target.value) || 12;
                      ensureTextEditable(
                        () => onRichTextCommand((api) => api.setFontSizePt(pt)),
                        true
                      );
                    }}
                    className="min-w-0 flex-1 h-7 px-1.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px] font-mono tabular-nums"
                  >
                    {!FONT_SIZES_PT.includes(activeTextFormat.fontSizePt) && (
                      <option value={activeTextFormat.fontSizePt}>
                        {activeTextFormat.fontSizePt} pt
                      </option>
                    )}
                    {FONT_SIZES_PT.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt} pt
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    title="Aumentar tamaño de fuente"
                    aria-label="Aumentar tamaño de fuente"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      ensureTextEditable(() =>
                        onRichTextCommand((api) =>
                          api.setFontSizePt(Math.min(144, Number((activeTextFormat.fontSizePt + 1).toFixed(1))))
                        )
                      )
                    }
                    className="h-7 w-7 shrink-0 rounded-md border border-slate-200 dark:border-[#252531] text-[12px] font-semibold hover:bg-slate-50 dark:hover:bg-[#191922]"
                  >
                    A+
                  </button>
                </div>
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
                        ? 'layco-pill-active'
                        : 'border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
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
                        ? 'layco-pill-active'
                        : 'border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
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
                        ? 'layco-pill-active'
                        : 'border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
                    }`}
                  >
                    <Underline className="w-3.5 h-3.5" />
                  </button>
                </div>
              </PropRow>

              <PropRow label="Color de texto">
                <ColorField
                  value={activeTextFormat.color || '#000000'}
                  allowGradient={true}
                  recentColors={settings.recentColors}
                  favoriteColors={settings.favoriteColors}
                  customPalettes={settings.customPalettes}
                  onChange={(hex) => {
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setTextColor(hex))
                    );
                  }}
                  onRecordRecentColor={onRecordRecentColor}
                  onAddFavoriteColor={onAddFavoriteColor}
                  onSaveCustomPalettes={onSaveCustomPalettes}
                  onActivateEyedropper={onActivateEyedropper}
                />
              </PropRow>

              <PropRow label="Resaltado de texto">
                <ColorField
                  value={activeTextFormat.highlightColor || 'transparent'}
                  recentColors={settings.recentColors}
                  favoriteColors={settings.favoriteColors}
                  customPalettes={settings.customPalettes}
                  onChange={(hex) => {
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setHighlightColor(hex))
                    );
                  }}
                  onClear={() => {
                    ensureTextEditable(() =>
                      onRichTextCommand((api) => api.setHighlightColor(null))
                    );
                  }}
                  onRecordRecentColor={onRecordRecentColor}
                  onAddFavoriteColor={onAddFavoriteColor}
                  onSaveCustomPalettes={onSaveCustomPalettes}
                  onActivateEyedropper={onActivateEyedropper}
                />
              </PropRow>
            </SectionBlock>

            <SectionBlock title="Fondos">
              {primaryText ? (
                <>
                  <PropRow label="Color de fondo">
                    <ColorField
                      value={primaryText.backgroundColor || 'transparent'}
                      allowGradient={true}
                      recentColors={settings.recentColors}
                      favoriteColors={settings.favoriteColors}
                      customPalettes={settings.customPalettes}
                      onChange={(hex) => {
                        onUpdateSelectedElement(primaryText.id, (el) =>
                          isTextElement(el) ? { ...el, backgroundColor: hex } : el
                        );
                      }}
                      onClear={() => {
                        onUpdateSelectedElement(primaryText.id, (el) =>
                          isTextElement(el)
                            ? { ...el, backgroundColor: 'transparent' }
                            : el
                        );
                      }}
                      onRecordRecentColor={onRecordRecentColor}
                      onAddFavoriteColor={onAddFavoriteColor}
                      onSaveCustomPalettes={onSaveCustomPalettes}
                      onActivateEyedropper={onActivateEyedropper}
                    />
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
                      className="w-full accent-[var(--layco-accent)] cursor-pointer"
                    />
                  </div>
                </>
              ) : (
                <PropRow label="Fondo del párrafo">
                  <ColorField
                    value={activeTextFormat.paragraphBgColor || 'transparent'}
                    onChange={(hex) => {
                      onRichTextCommand((api) => api.setParagraphBackground(hex));
                    }}
                    onClear={() => {
                      onRichTextCommand((api) => api.setParagraphBackground(null));
                    }}
                    onRecordRecentColor={onRecordRecentColor}
                    onAddFavoriteColor={onAddFavoriteColor}
                    onActivateEyedropper={onActivateEyedropper}
                  />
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
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] font-mono text-[11px]"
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
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] font-mono text-[11px] tabular-nums"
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
                          ? 'layco-pill-active'
                          : 'border-slate-200 dark:border-[#252531] hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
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
                      ? 'bg-[var(--layco-accent)]'
                      : 'bg-slate-200 dark:bg-[#252531]'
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
                      ? 'bg-[var(--layco-accent)]'
                      : 'bg-slate-200 dark:bg-[#252531]'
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
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] font-mono text-[11px] tabular-nums"
                />
              </PropRow>

              {/* Live Specimen Preview Box (matching reference Aa) */}
              <div className="mt-2 h-11 rounded-xl border border-[#E9D5FF] dark:border-[#252531] bg-linear-to-r from-[#F5F3FF] via-white to-[#F5F3FF] dark:from-[#121218] dark:to-[#0B0B0F] flex items-center justify-center overflow-hidden">
                <span
                  style={{
                    fontFamily: activeTextFormat.fontFamily,
                    ...(activeTextFormat.color?.includes('gradient(')
                      ? {
                          backgroundImage: activeTextFormat.color,
                          WebkitBackgroundClip: 'text',
                          backgroundClip: 'text',
                          color: 'transparent',
                        }
                      : { color: activeTextFormat.color || '#000000' }),
                    fontWeight: activeTextFormat.bold ? 700 : 500,
                    fontStyle: activeTextFormat.italic ? 'italic' : 'normal',
                    textDecoration: activeTextFormat.underline
                      ? 'underline'
                      : 'none',
                    letterSpacing: `${activeTextFormat.letterSpacingPt}pt`,
                    textShadow: activeTextFormat.hasTextShadow
                      ? '0 2px 6px var(--layco-accent-glow)'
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
                      className="mt-0.5 w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] dark:bg-[#121218] dark:text-slate-100 font-mono tabular-nums"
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
        {!showTemplateTab && !isTextContext && primaryImage && (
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
                      ? 'layco-pill-active'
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
                          ? 'layco-pill-active dark:bg-[var(--layco-accent-soft)] dark:text-white'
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
                  className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] dark:bg-[#121218] text-[11px]"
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
                        ? 'layco-pill-active'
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
                        ? 'border-[#6D28D9] bg-[#F5F3FF] layco-accent-text'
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
                <div className="grid grid-cols-3 gap-1.5 items-center">
                  <div className="col-span-1">
                    <ColorField
                      value={primaryImage.border.color}
                      onChange={(hex) =>
                        onUpdateSelectedElement(primaryImage.id, (el) =>
                          isImageElement(el)
                            ? {
                                ...el,
                                border: { ...el.border!, color: hex },
                              }
                            : el
                        )
                      }
                      onRecordRecentColor={onRecordRecentColor}
                      onAddFavoriteColor={onAddFavoriteColor}
                      onActivateEyedropper={onActivateEyedropper}
                    />
                  </div>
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
        {!showTemplateTab &&
          !isTextContext &&
          primary &&
          (primaryShape || primaryIcon || primaryDrawing) && (
            <>
              {(primaryShape || primaryIcon) && (
                <SectionBlock title="Plasmar en el texto (estilo Word)">
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['square', 'Cuadrado'],
                        ['tight', 'Estrecho'],
                        ['top-bottom', 'Arriba/abajo'],
                        ['behind', 'Detrás'],
                        ['in-front', 'Delante'],
                      ] as Array<[ImageWrapMode, string]>
                    ).map(([mode, label]) => {
                      const targetEl = primaryShape || primaryIcon;
                      if (!targetEl) return null;
                      const active = (targetEl.wrapMode ?? 'in-front') === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            if (onChangeImageWrapMode) {
                              onChangeImageWrapMode(targetEl.id, mode);
                            } else {
                              onUpdateSelectedElement(targetEl.id, (el) =>
                                isShapeElement(el) || isIconElement(el)
                                  ? { ...el, wrapMode: mode }
                                  : el
                              );
                            }
                          }}
                          className={`h-7 px-1 rounded-lg border text-[10px] font-medium truncate cursor-pointer transition-colors ${
                            active
                              ? 'layco-pill-active dark:bg-[var(--layco-accent-soft)] dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-[#F5F3FF] dark:hover:bg-[#191922]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </SectionBlock>
              )}

              {primaryShape &&
                (isCuadroShape(primaryShape.shapeType) ||
                  Boolean(primaryShape.imageFill?.assetId)) && (
                  <SectionBlock title="Imagen del cuadro">
                    <input
                      ref={cuadroFileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && onImportCuadroImageFile) {
                          void onImportCuadroImageFile(primaryShape.id, file);
                        }
                        e.target.value = '';
                      }}
                    />

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => cuadroFileInputRef.current?.click()}
                        className="h-7 px-2 rounded-lg layco-accent-btn text-[11px] font-medium cursor-pointer truncate"
                      >
                        {primaryShape.imageFill?.assetId ? 'Cambiar foto' : 'Subir foto'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCuadroAssetPickerOpen((v) => !v)}
                        className="h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] hover:bg-slate-50 dark:hover:bg-[#191922] text-[11px] font-medium cursor-pointer truncate"
                      >
                        Desde Assets
                      </button>
                    </div>

                    {cuadroAssetPickerOpen && (
                      <div className="p-1.5 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] max-h-40 overflow-y-auto">
                        {assets.length === 0 ? (
                          <p className="text-[10px] text-slate-400 text-center py-2">
                            No hay fotos guardadas en Assets.
                          </p>
                        ) : (
                          <div className="grid grid-cols-4 gap-1">
                            {assets.slice(0, 36).map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                title={a.name}
                                onClick={() => {
                                  const nextFill: ShapeImageFill = {
                                    fit: primaryShape.imageFill?.fit ?? 'cover',
                                    offsetX: primaryShape.imageFill?.offsetX ?? 0,
                                    offsetY: primaryShape.imageFill?.offsetY ?? 0,
                                    zoom: primaryShape.imageFill?.zoom ?? 1,
                                    rotationDeg: primaryShape.imageFill?.rotationDeg ?? 0,
                                    flipX: primaryShape.imageFill?.flipX ?? false,
                                    flipY: primaryShape.imageFill?.flipY ?? false,
                                    assetId: a.id,
                                  };
                                  onUpdateSelectedElement(primaryShape.id, (el) =>
                                    isShapeElement(el) ? { ...el, imageFill: nextFill } : el
                                  );
                                  setCuadroAssetPickerOpen(false);
                                }}
                                className="aspect-square rounded border border-slate-200 dark:border-[#252531] overflow-hidden hover:border-[var(--layco-accent)] cursor-pointer bg-white dark:bg-[#0B0B0F]"
                              >
                                {cuadroThumbUrls[a.id] ? (
                                  <img
                                    src={cuadroThumbUrls[a.id]}
                                    alt={a.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-[9px] text-slate-400">IMG</span>
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {primaryShape.imageFill?.assetId ? (
                      <div className="space-y-2 pt-1.5 border-t border-slate-100 dark:border-[#252531]">
                        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#121218]">
                          {(
                            [
                              ['cover', 'Cubrir'],
                              ['contain', 'Contener'],
                            ] as const
                          ).map(([fitMode, label]) => (
                            <button
                              key={fitMode}
                              type="button"
                              onClick={() =>
                                onUpdateSelectedElement(primaryShape.id, (el) =>
                                  isShapeElement(el) && el.imageFill
                                    ? {
                                        ...el,
                                        imageFill: { ...el.imageFill, fit: fitMode },
                                      }
                                    : el
                                )
                              }
                              className={`h-6 rounded-md text-[10px] font-medium cursor-pointer transition-colors ${
                                primaryShape.imageFill?.fit === fitMode
                                  ? 'bg-white dark:bg-[#252531] text-[var(--layco-accent)] shadow-2xs'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
                            <span>Zoom interno</span>
                            <span className="font-mono tabular-nums">
                              {Math.round((primaryShape.imageFill.zoom || 1) * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0.5"
                            max="3"
                            step="0.05"
                            value={primaryShape.imageFill.zoom ?? 1}
                            onChange={(e) => {
                              const z = parseFloat(e.target.value) || 1;
                              onUpdateSelectedElement(primaryShape.id, (el) =>
                                isShapeElement(el) && el.imageFill
                                  ? { ...el, imageFill: { ...el.imageFill, zoom: z } }
                                  : el
                              );
                            }}
                            className="w-full accent-[var(--layco-accent)] cursor-pointer"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
                              <span>Posición X</span>
                              <span className="font-mono tabular-nums">
                                {Math.round((primaryShape.imageFill.offsetX || 0) * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="-1"
                              max="1"
                              step="0.02"
                              value={primaryShape.imageFill.offsetX ?? 0}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value) || 0;
                                onUpdateSelectedElement(primaryShape.id, (el) =>
                                  isShapeElement(el) && el.imageFill
                                    ? { ...el, imageFill: { ...el.imageFill, offsetX: v } }
                                    : el
                                );
                              }}
                              className="w-full accent-[var(--layco-accent)] cursor-pointer"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
                              <span>Posición Y</span>
                              <span className="font-mono tabular-nums">
                                {Math.round((primaryShape.imageFill.offsetY || 0) * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="-1"
                              max="1"
                              step="0.02"
                              value={primaryShape.imageFill.offsetY ?? 0}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value) || 0;
                                onUpdateSelectedElement(primaryShape.id, (el) =>
                                  isShapeElement(el) && el.imageFill
                                    ? { ...el, imageFill: { ...el.imageFill, offsetY: v } }
                                    : el
                                );
                              }}
                              className="w-full accent-[var(--layco-accent)] cursor-pointer"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
                            <span>Rotación de foto</span>
                            <span className="font-mono tabular-nums">
                              {Math.round(primaryShape.imageFill.rotationDeg ?? 0)}°
                            </span>
                          </div>
                          <input
                            type="range"
                            min="-180"
                            max="180"
                            step="1"
                            value={primaryShape.imageFill.rotationDeg ?? 0}
                            onChange={(e) => {
                              const deg = parseFloat(e.target.value) || 0;
                              onUpdateSelectedElement(primaryShape.id, (el) =>
                                isShapeElement(el) && el.imageFill
                                  ? {
                                      ...el,
                                      imageFill: { ...el.imageFill, rotationDeg: deg },
                                    }
                                  : el
                              );
                            }}
                            className="w-full accent-[var(--layco-accent)] cursor-pointer"
                          />
                        </div>

                        <div className="flex items-center gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSelectedElement(primaryShape.id, (el) =>
                                isShapeElement(el) && el.imageFill
                                  ? {
                                      ...el,
                                      imageFill: {
                                        ...el.imageFill,
                                        flipX: !el.imageFill.flipX,
                                      },
                                    }
                                  : el
                              )
                            }
                            className={`flex-1 h-7 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer ${
                              primaryShape.imageFill.flipX
                                ? 'layco-pill-active'
                                : 'border-slate-200 dark:border-[#252531]'
                            }`}
                          >
                            <FlipHorizontal2 className="w-3 h-3" />
                            <span>Voltear H</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSelectedElement(primaryShape.id, (el) =>
                                isShapeElement(el) && el.imageFill
                                  ? {
                                      ...el,
                                      imageFill: {
                                        ...el.imageFill,
                                        flipY: !el.imageFill.flipY,
                                      },
                                    }
                                  : el
                              )
                            }
                            className={`flex-1 h-7 rounded-lg border text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer ${
                              primaryShape.imageFill.flipY
                                ? 'layco-pill-active'
                                : 'border-slate-200 dark:border-[#252531]'
                            }`}
                          >
                            <FlipVertical2 className="w-3 h-3" />
                            <span>Voltear V</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSelectedElement(primaryShape.id, (el) =>
                                isShapeElement(el) && el.imageFill
                                  ? {
                                      ...el,
                                      imageFill: {
                                        ...el.imageFill,
                                        offsetX: 0,
                                        offsetY: 0,
                                        zoom: 1,
                                        rotationDeg: 0,
                                        flipX: false,
                                        flipY: false,
                                      },
                                    }
                                  : el
                              )
                            }
                            className="flex-1 h-7 rounded-lg border border-slate-200 dark:border-[#252531] hover:bg-slate-50 dark:hover:bg-[#191922] text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Centrar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSelectedElement(primaryShape.id, (el) =>
                                isShapeElement(el) ? { ...el, imageFill: undefined } : el
                              )
                            }
                            className="h-7 px-2.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-[10px] font-medium cursor-pointer"
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        Arrastra una imagen desde Assets o desde tu equipo directo sobre este cuadro.
                      </p>
                    )}
                  </SectionBlock>
                )}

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
                            color: primaryDrawing?.strokeColor || '#000000',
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
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#252531]">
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
                      <div className="grid grid-cols-3 gap-1.5 items-center">
                        <div className="col-span-1">
                          <ColorField
                            value={primaryShape.stroke.color}
                            onChange={(hex) =>
                              onUpdateSelectedElement(primaryShape.id, (el) =>
                                isShapeElement(el)
                                  ? {
                                      ...el,
                                      stroke: { ...el.stroke, color: hex },
                                    }
                                  : el
                              )
                            }
                            onRecordRecentColor={onRecordRecentColor}
                            onAddFavoriteColor={onAddFavoriteColor}
                            onActivateEyedropper={onActivateEyedropper}
                          />
                        </div>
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
        {!showTemplateTab && !isTextContext && selectedElements.length > 1 && (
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
        {!showTemplateTab && !isTextContext && selectedElements.length === 0 && (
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
                        ? 'layco-pill-active font-semibold'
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

            {/* Label Template Editor Section */}
            {(page.templateConfig?.presetId === 'labels' || Boolean(page.labelDesign)) && (
              <SectionBlock title="Plantilla de etiquetas">
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                    Personaliza el contenido de la etiqueta base. Al finalizar, todas las etiquetas de la hoja se actualizarán al instante.
                  </p>
                  {onOpenLabelEditor && (
                    <button
                      type="button"
                      onClick={onOpenLabelEditor}
                      className="w-full h-8 rounded-xl layco-accent-btn text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Editor de contenido de etiquetas</span>
                    </button>
                  )}
                </div>
              </SectionBlock>
            )}

            {/* Header & Footer Settings */}
            <SectionBlock title="Encabezado, pie y numeración" defaultOpen={false}>
              {(() => {
                const hf = normalizeHeaderFooterSettings(projectHeaderFooter);
                const q = hfNumQuery.trim().toLowerCase();
                const filteredNums = PAGE_NUMBER_FORMAT_OPTIONS.filter(
                  (opt) =>
                    !q ||
                    opt.label.toLowerCase().includes(q) ||
                    opt.preview.toLowerCase().includes(q) ||
                    opt.category.toLowerCase().includes(q)
                );
                return (
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hf.enabled}
                        onChange={(e) => {
                          onUpdateProjectHeaderFooter?.({
                            ...hf,
                            enabled: e.target.checked,
                          });
                        }}
                      />
                      <span>Habilitar encabezado y pie en el documento</span>
                    </label>

                    {hf.enabled && (
                      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#252531]">
                        {/* 8 Header Style Presets */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide block">
                            Estilo automático (8)
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {HEADER_STYLE_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() =>
                                  onUpdateProjectHeaderFooter?.({
                                    ...hf,
                                    enabled: true,
                                    headerPresetId: preset.id,
                                    header: { ...hf.header, ...preset.header },
                                    footer: { ...hf.footer, ...preset.footer },
                                    pageNumberPosition:
                                      preset.pageNumberPosition ?? hf.pageNumberPosition,
                                    pageNumberFormat:
                                      preset.pageNumberFormat ?? hf.pageNumberFormat,
                                  })
                                }
                                className={`px-2 py-1.5 rounded-lg border text-left text-[10px] cursor-pointer transition-colors ${
                                  hf.headerPresetId === preset.id
                                    ? 'layco-pill-active font-semibold'
                                    : 'border-slate-200 dark:border-[#252531] bg-slate-50/70 dark:bg-[#121218] text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {preset.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Global Texts & Colors */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide block">
                            Textos globales
                          </span>
                          <input
                            type="text"
                            placeholder="Texto del encabezado..."
                            value={hf.header.text}
                            onChange={(e) =>
                              onUpdateProjectHeaderFooter?.({
                                ...hf,
                                header: { ...hf.header, enabled: true, text: e.target.value },
                              })
                            }
                            className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                          />
                          <input
                            type="text"
                            placeholder="Texto del pie de página..."
                            value={hf.footer.text}
                            onChange={(e) =>
                              onUpdateProjectHeaderFooter?.({
                                ...hf,
                                footer: { ...hf.footer, enabled: true, text: e.target.value },
                              })
                            }
                            className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                          />
                          <PropRow label="Color texto">
                            <ColorField
                              value={hf.header.color || '#000000'}
                              recentColors={settings.recentColors}
                              favoriteColors={settings.favoriteColors}
                              customPalettes={settings.customPalettes}
                              onChange={(hex) =>
                                onUpdateProjectHeaderFooter?.({
                                  ...hf,
                                  header: { ...hf.header, color: hex },
                                  footer: { ...hf.footer, color: hex },
                                })
                              }
                              onRecordRecentColor={onRecordRecentColor}
                              onAddFavoriteColor={onAddFavoriteColor}
                              onSaveCustomPalettes={onSaveCustomPalettes}
                              onActivateEyedropper={onActivateEyedropper}
                            />
                          </PropRow>
                        </div>

                        {/* 36 Numbering Styles */}
                        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#252531]">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                              Numerador ({PAGE_NUMBER_FORMAT_OPTIONS.length})
                            </span>
                            <label className="inline-flex items-center gap-1 text-[10px] cursor-pointer text-slate-600 dark:text-slate-300">
                              <input
                                type="checkbox"
                                checked={hf.showPageNumbers}
                                onChange={(e) =>
                                  onUpdateProjectHeaderFooter?.({
                                    ...hf,
                                    showPageNumbers: e.target.checked,
                                  })
                                }
                              />
                              <span>Activo</span>
                            </label>
                          </div>

                          <input
                            type="text"
                            value={hfNumQuery}
                            onChange={(e) => setHfNumQuery(e.target.value)}
                            placeholder="Filtrar estilo (romano, folio, llave...)"
                            className="w-full h-6.5 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-slate-50 dark:bg-[#121218] text-[10.5px]"
                          />

                          <select
                            value={hf.pageNumberFormat}
                            onChange={(e) => {
                              const fmt = e.target.value as PageNumberFormat;
                              onUpdateProjectHeaderFooter?.({
                                ...hf,
                                pageNumberFormat: fmt,
                                showPageNumbers: true,
                              });
                            }}
                            className="w-full h-7.5 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px] font-mono"
                          >
                            {filteredNums.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.preview} — {opt.label}
                              </option>
                            ))}
                          </select>

                          <PropRow label="Posición única">
                            <select
                              value={hf.pageNumberPosition}
                              onChange={(e) => {
                                const pos = e.target.value as PageNumberPosition;
                                onUpdateProjectHeaderFooter?.({
                                  ...hf,
                                  pageNumberPosition: pos,
                                  showPageNumbers: true,
                                });
                              }}
                              className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                            >
                              <option value="footer-right">Pie · Derecha</option>
                              <option value="footer-center">Pie · Centro</option>
                              <option value="footer-left">Pie · Izquierda</option>
                              <option value="header-right">Encabezado · Derecha</option>
                              <option value="header-center">Encabezado · Centro</option>
                              <option value="header-left">Encabezado · Izquierda</option>
                            </select>
                          </PropRow>

                          <label className="flex items-center gap-2 text-[10.5px] text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(hf.allowDualPageNumber)}
                              onChange={(e) =>
                                onUpdateProjectHeaderFooter?.({
                                  ...hf,
                                  allowDualPageNumber: e.target.checked,
                                  secondaryPageNumberPosition:
                                    hf.secondaryPageNumberPosition ??
                                    (hf.pageNumberPosition.startsWith('header-')
                                      ? 'footer-right'
                                      : 'header-right'),
                                })
                              }
                            />
                            <span>Permitir encabezado y pie simultáneos</span>
                          </label>

                          {hf.allowDualPageNumber && (
                            <PropRow label="2.ª posición">
                              <select
                                value={hf.secondaryPageNumberPosition || 'header-right'}
                                onChange={(e) =>
                                  onUpdateProjectHeaderFooter?.({
                                    ...hf,
                                    secondaryPageNumberPosition: e.target.value as PageNumberPosition,
                                  })
                                }
                                className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                              >
                                <option value="header-right">Encabezado · Derecha</option>
                                <option value="header-center">Encabezado · Centro</option>
                                <option value="header-left">Encabezado · Izquierda</option>
                                <option value="footer-right">Pie · Derecha</option>
                                <option value="footer-center">Pie · Centro</option>
                                <option value="footer-left">Pie · Izquierda</option>
                              </select>
                            </PropRow>
                          )}
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#252531]">
                          <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(page.skipPageNumbering)}
                              onChange={(e) => {
                                onUpdatePageDocument?.({ skipPageNumbering: e.target.checked });
                              }}
                            />
                            <span>No contar esta hoja en la numeración</span>
                          </label>

                          <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(hf.differentFirstPage)}
                              onChange={(e) => {
                                onUpdateProjectHeaderFooter?.({
                                  ...hf,
                                  differentFirstPage: e.target.checked,
                                });
                              }}
                            />
                            <span>Primera página diferente</span>
                          </label>

                          <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(hf.differentOddEven)}
                              onChange={(e) => {
                                onUpdateProjectHeaderFooter?.({
                                  ...hf,
                                  differentOddEven: e.target.checked,
                                });
                              }}
                            />
                            <span>Páginas pares e impares distintas</span>
                          </label>

                          <PropRow label="N.º único hoja">
                            <input
                              type="text"
                              placeholder="Ej: Anexo A"
                              value={page.customPageNumberOverride || ''}
                              onChange={(e) =>
                                onUpdatePageDocument?.({
                                  customPageNumberOverride: e.target.value,
                                })
                              }
                              className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                            />
                          </PropRow>
                        </div>

                        {/* Page-specific unique overrides */}
                        <div className="pt-2 border-t border-slate-100 dark:border-[#252531] space-y-2">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide block">
                            Encabezado / pie exclusivo de esta hoja
                          </span>

                          <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(page.uniqueHeader)}
                              onChange={(e) => {
                                onUpdatePageDocument?.({
                                  uniqueHeader: e.target.checked,
                                  customHeader: e.target.checked
                                    ? page.customHeader || page.title || 'Encabezado exclusivo'
                                    : undefined,
                                });
                              }}
                            />
                            <span>Encabezado único en esta hoja</span>
                          </label>

                          {page.uniqueHeader && (
                            <div className="space-y-1 pl-4">
                              <input
                                type="text"
                                placeholder="Texto del encabezado único..."
                                value={page.customHeader || ''}
                                onChange={(e) =>
                                  onUpdatePageDocument?.({ customHeader: e.target.value })
                                }
                                className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                              />
                            </div>
                          )}

                          <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(page.uniqueFooter)}
                              onChange={(e) => {
                                onUpdatePageDocument?.({
                                  uniqueFooter: e.target.checked,
                                  customFooter: e.target.checked
                                    ? page.customFooter || 'Pie exclusivo'
                                    : undefined,
                                });
                              }}
                            />
                            <span>Pie único en esta hoja</span>
                          </label>

                          {page.uniqueFooter && (
                            <div className="space-y-1 pl-4">
                              <input
                                type="text"
                                placeholder="Texto del pie único..."
                                value={page.customFooter || ''}
                                onChange={(e) =>
                                  onUpdatePageDocument?.({ customFooter: e.target.value })
                                }
                                className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-[#252531] bg-white dark:bg-[#121218] text-[11px]"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </SectionBlock>

            <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
              Selecciona texto, una imagen o un elemento en la hoja para ver sus propiedades contextuales aquí.
            </p>
          </>
        )}
        </div>
      </div>
    </aside>
  );
};
