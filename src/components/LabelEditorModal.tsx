import React, { useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Check,
  Image as ImageIcon,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { LabelTemplateDesign, TextAlignType } from '../types/print';
import { saveImageAsset } from '../lib/db';

interface LabelEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDesign?: LabelTemplateDesign;
  onFinish: (design: LabelTemplateDesign, uploadedAssetId?: string) => void;
}

const DEFAULT_LABEL_DESIGN: LabelTemplateDesign = {
  title: 'PRODUCTO ARTESANAL',
  subtitle: 'Calidad Premium · Edición Limitada',
  details: 'Lote: 2026-A · Elaborado con ingredientes seleccionados · Manténgase en lugar fresco y seco',
  backgroundColor: '#FFFFFF',
  textColor: '#0F172A',
  accentColor: '#6D28D9',
  borderColor: '#C4B5FD',
  fontFamily: 'Segoe UI',
  align: 'center',
  cornerRadiusMm: 3,
  logoPosition: 'left',
};

export const LabelEditorModal: React.FC<LabelEditorModalProps> = ({
  isOpen,
  onClose,
  initialDesign,
  onFinish,
}) => {
  const [design, setDesign] = useState<LabelTemplateDesign>(
    initialDesign || DEFAULT_LABEL_DESIGN
  );
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [uploadedAssetId, setUploadedAssetId] = useState<string | undefined>(
    initialDesign?.assetId
  );
  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen) return null;

  const handleImageFile = async (file: File) => {
    setIsUploading(true);
    try {
      const assetId = crypto.randomUUID();
      const localUrl = URL.createObjectURL(file);
      setLogoPreviewUrl(localUrl);

      const img = new Image();
      img.src = localUrl;
      await new Promise((res) => {
        img.onload = res;
      });

      await saveImageAsset({
        id: assetId,
        name: file.name,
        blob: file,
        widthPx: img.naturalWidth || 800,
        heightPx: img.naturalHeight || 800,
        mimeType: file.type || 'image/png',
        sizeBytes: file.size,
        createdAt: Date.now(),
      });

      setUploadedAssetId(assetId);
      setDesign((d) => ({ ...d, assetId }));
    } catch (err) {
      console.error('Error al subir logo de etiqueta:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleApply = () => {
    onFinish(design, uploadedAssetId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-[#6D28D9] dark:text-violet-300 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Editor de contenido de etiquetas
              </h2>
              <p className="text-xs text-slate-500">
                Diseña el contenido de una etiqueta y sincroniza toda la cuadrícula en un clic.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Split */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
          {/* Controls Form */}
          <div className="space-y-4">
            <div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Logotipo o imagen central (opcional)
              </span>
              <div className="flex items-center gap-3">
                <label className="flex-1 h-20 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-[#6D28D9] rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer bg-slate-50 dark:bg-slate-800/40 transition-colors">
                  <Upload className="w-4 h-4 text-slate-400" />
                  <span className="text-[11px] text-slate-500">
                    {isUploading ? 'Subiendo...' : 'Seleccionar imagen o logo (PNG / JPG)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImageFile(f);
                    }}
                  />
                </label>
                {logoPreviewUrl && (
                  <div className="relative w-20 h-20 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white shrink-0 p-1 flex items-center justify-center">
                    <img
                      src={logoPreviewUrl}
                      alt="Logo preview"
                      className="max-w-full max-h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setLogoPreviewUrl(null);
                        setUploadedAssetId(undefined);
                        setDesign((d) => ({ ...d, assetId: undefined }));
                      }}
                      className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-800/80 text-white hover:bg-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Título principal de la etiqueta
              </label>
              <input
                type="text"
                value={design.title}
                onChange={(e) => setDesign((d) => ({ ...d, title: e.target.value }))}
                placeholder="Ej. PRODUCTO ARTESANAL"
                className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Subtítulo o categoría
              </label>
              <input
                type="text"
                value={design.subtitle || ''}
                onChange={(e) => setDesign((d) => ({ ...d, subtitle: e.target.value }))}
                placeholder="Ej. Calidad Premium · Edición Limitada"
                className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Detalles, contacto o instrucciones
              </label>
              <textarea
                rows={3}
                value={design.details || ''}
                onChange={(e) => setDesign((d) => ({ ...d, details: e.target.value }))}
                placeholder="Lote, fecha, ingredientes, teléfono o redes sociales..."
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs leading-relaxed"
              />
            </div>

            {/* Styling Controls Grid */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                  Tipografía
                </label>
                <select
                  value={design.fontFamily}
                  onChange={(e) => setDesign((d) => ({ ...d, fontFamily: e.target.value }))}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  <option value="Arial">Arial</option>
                  <option value="Segoe UI">Segoe UI</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Georgia">Georgia (Serif)</option>
                  <option value="Courier New">Courier New (Mono)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                  Alineación
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['left', 'center', 'right'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => setDesign((d) => ({ ...d, align: al }))}
                      className={`h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                        design.align === al
                          ? 'border-[#6D28D9] bg-[#EDE9FE] text-[#6D28D9]'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {al === 'left' ? (
                        <AlignLeft className="w-3.5 h-3.5" />
                      ) : al === 'center' ? (
                        <AlignCenter className="w-3.5 h-3.5" />
                      ) : (
                        <AlignRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                  Color de fondo
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.backgroundColor}
                    onChange={(e) =>
                      setDesign((d) => ({ ...d, backgroundColor: e.target.value }))
                    }
                    className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer"
                  />
                  <span className="font-mono text-xs uppercase">{design.backgroundColor}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                  Color de texto
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.textColor}
                    onChange={(e) =>
                      setDesign((d) => ({ ...d, textColor: e.target.value }))
                    }
                    className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer"
                  />
                  <span className="font-mono text-xs uppercase">{design.textColor}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                  Borde decorativo
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.borderColor}
                    onChange={(e) =>
                      setDesign((d) => ({ ...d, borderColor: e.target.value }))
                    }
                    className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer"
                  />
                  <span className="font-mono text-xs uppercase">{design.borderColor}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
                  Redondeo ({design.cornerRadiusMm} mm)
                </label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.5"
                  value={design.cornerRadiusMm}
                  onChange={(e) =>
                    setDesign((d) => ({
                      ...d,
                      cornerRadiusMm: parseFloat(e.target.value) || 0,
                    }))
                  }
                  className="w-full accent-[#6D28D9] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Right Live Preview Canvas */}
          <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-4">
              Previsualización a escala
            </span>
            <div
              className="w-full max-w-[340px] aspect-[16/10] p-4 flex flex-col justify-between shadow-md transition-all"
              style={{
                backgroundColor: design.backgroundColor,
                color: design.textColor,
                borderColor: design.borderColor,
                borderWidth: '2px',
                borderStyle: 'solid',
                borderRadius: `${design.cornerRadiusMm * 3.5}px`,
                fontFamily: design.fontFamily,
                textAlign: design.align,
              }}
            >
              {logoPreviewUrl && (
                <div
                  className={`w-full flex ${
                    design.align === 'left'
                      ? 'justify-start'
                      : design.align === 'right'
                        ? 'justify-end'
                        : 'justify-center'
                  } mb-1`}
                >
                  <img
                    src={logoPreviewUrl}
                    alt="Logo preview"
                    className="h-10 max-w-[80px] object-contain"
                  />
                </div>
              )}
              <div className="space-y-1">
                <h3 className="font-bold text-sm tracking-wide leading-tight">
                  {design.title || 'TITULO DE LA ETIQUETA'}
                </h3>
                {design.subtitle && (
                  <p
                    className="text-xs font-semibold"
                    style={{ color: design.accentColor }}
                  >
                    {design.subtitle}
                  </p>
                )}
              </div>
              {design.details && (
                <p className="text-[10px] opacity-80 leading-snug pt-2 border-t border-slate-200/40">
                  {design.details}
                </p>
              )}
            </div>
            <p className="text-[11px] text-slate-400 text-center mt-4">
              Al confirmar, todas las celdas de la hoja A4 se completarán y sincronizarán con este diseño.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Check className="w-4 h-4" />
            <span>Aplicar y actualizar etiquetas</span>
          </button>
        </div>
      </div>
    </div>
  );
};
