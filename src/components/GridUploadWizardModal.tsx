import React, { useState } from 'react';
import {
  Check,
  Grid,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { saveImageAsset } from '../lib/db';

interface GridUploadWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  gridType: '3x3' | '6x1' | 'custom';
  onFinish: (
    items: { assetId: string; file: File; previewUrl: string }[],
    fitMode: 'crop' | 'contain'
  ) => void;
}

export const GridUploadWizardModal: React.FC<GridUploadWizardModalProps> = ({
  isOpen,
  onClose,
  gridType,
  onFinish,
}) => {
  const totalSlots = gridType === '3x3' ? 9 : 6;
  const gridTitle =
    gridType === '3x3' ? 'Cuadrícula 3×3 (9 imágenes)' : 'Cuadrícula 6×1 (6 imágenes)';

  const [items, setItems] = useState<
    { id: string; assetId: string; file: File; previewUrl: string }[]
  >([]);
  const [fitMode, setFitMode] = useState<'crop' | 'contain'>('crop');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleFiles = async (files: FileList | File[]) => {
    setIsProcessing(true);
    const newItems = [...items];
    const fileList = Array.from(files);

    for (const file of fileList) {
      if (newItems.length >= totalSlots) break;
      const assetId = crypto.randomUUID();
      const previewUrl = URL.createObjectURL(file);

      const img = new Image();
      img.src = previewUrl;
      await new Promise((res) => {
        img.onload = res;
      });

      await saveImageAsset({
        id: assetId,
        name: file.name,
        blob: file,
        widthPx: img.naturalWidth || 800,
        heightPx: img.naturalHeight || 800,
        mimeType: file.type || 'image/jpeg',
        sizeBytes: file.size,
        createdAt: Date.now(),
      });

      newItems.push({
        id: crypto.randomUUID(),
        assetId,
        file,
        previewUrl,
      });
    }

    setItems(newItems);
    setIsProcessing(false);
  };

  const handleRemove = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConfirm = () => {
    onFinish(items, fitMode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-[#6D28D9] dark:text-violet-300 flex items-center justify-center">
              <Grid className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Asistente de carga: {gridTitle}
              </h2>
              <p className="text-xs text-slate-500">
                Sube las fotos en orden ({items.length} de {totalSlots} agregadas). El tamaño se sincronizará entre todas las celdas automáticamente.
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Dropzone */}
          {items.length < totalSlots && (
            <label className="border-2 border-dashed border-violet-300 dark:border-violet-700 hover:border-[#6D28D9] rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer bg-violet-50/50 dark:bg-violet-950/20 transition-all text-center">
              <Upload className="w-8 h-8 text-[#6D28D9] animate-bounce" />
              <div className="space-y-0.5">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {isProcessing ? 'Cargando y procesando fotos...' : 'Haz clic o arrastra fotos aquí'}
                </span>
                <p className="text-xs text-slate-500">
                  Puedes seleccionar varias imágenes a la vez (JPG, PNG, WebP)
                </p>
              </div>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                disabled={isProcessing}
                onChange={(e) => {
                  if (e.target.files) void handleFiles(e.target.files);
                }}
              />
            </label>
          )}

          {/* Slots Visual Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Ranuras de la cuadrícula
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Modo de ajuste:</span>
                <button
                  type="button"
                  onClick={() => setFitMode('crop')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    fitMode === 'crop'
                      ? 'bg-[#6D28D9] text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600'
                  }`}
                >
                  Rellenar celda
                </button>
                <button
                  type="button"
                  onClick={() => setFitMode('contain')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    fitMode === 'contain'
                      ? 'bg-[#6D28D9] text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600'
                  }`}
                >
                  Contener completa
                </button>
              </div>
            </div>

            <div
              className={`grid gap-3 ${
                gridType === '3x3' ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-6'
              }`}
            >
              {Array.from({ length: totalSlots }).map((_, index) => {
                const item = items[index];
                return (
                  <div
                    key={index}
                    className={`relative aspect-square rounded-xl border flex flex-col items-center justify-center p-1 overflow-hidden transition-all ${
                      item
                        ? 'border-violet-300 dark:border-violet-800 bg-white dark:bg-slate-800 shadow-sm'
                        : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40'
                    }`}
                  >
                    {item ? (
                      <>
                        <img
                          src={item.previewUrl}
                          alt={`Slot ${index + 1}`}
                          className={`w-full h-full rounded-lg ${
                            fitMode === 'crop' ? 'object-cover' : 'object-contain'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemove(index)}
                          title="Eliminar de esta ranura"
                          className="absolute top-2 right-2 p-1 rounded-full bg-slate-900/80 text-white hover:bg-red-600 cursor-pointer shadow-sm transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <span className="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-slate-900/70 text-[9px] font-mono text-white">
                          #{index + 1}
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
                        <Plus className="w-5 h-5 text-slate-300" />
                        <span className="text-[10px] font-medium">Ranura {index + 1}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Consejo: Redimensionar cualquier foto en el lienzo actualizará todas las celdas automáticamente (salvo que mantengas <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-700 border text-[10px] font-mono">Shift</kbd>).
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={items.length === 0}
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              <span>Generar cuadrícula sincronizada</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
