import React, { useState } from 'react';
import {
  Check,
  FastForward,
  Layers,
  MessageSquare,
  Sparkles,
  X,
} from 'lucide-react';
import type { HelperPendingEdit } from '../lib/helperTypes';

interface HelperReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  pendingEdit: HelperPendingEdit | null;
  onAccept: () => void;
  onAccelerate: () => void;
  onDiscard: () => void;
  onRefine: (additionalPrompt: string) => void;
}

export const HelperReviewModal: React.FC<HelperReviewModalProps> = ({
  isOpen,
  onClose,
  pendingEdit,
  onAccept,
  onAccelerate,
  onDiscard,
  onRefine,
}) => {
  const [refinePrompt, setRefinePrompt] = useState('');
  const [showRefineInput, setShowRefineInput] = useState(false);

  if (!isOpen || !pendingEdit) return null;

  const isLayers = pendingEdit.targetKind === 'layers';

  const targetName = isLayers
    ? `Nueva hoja · ${pendingEdit.addedLayers?.length ?? 0} capas reconstruidas`
    : pendingEdit.targetKind === 'selection'
      ? 'Selección de texto activa'
      : pendingEdit.targetKind === 'textbox'
        ? 'Cuadro de texto seleccionado'
        : 'Documento principal';

  const originalHtml =
    pendingEdit.originalSelectedHtml ||
    pendingEdit.originalTextBoxHtml ||
    pendingEdit.originalDocumentHtml ||
    '<p class="text-slate-400 italic">Sin contenido previo</p>';

  const proposedHtml =
    pendingEdit.targetHtml ||
    '<p class="text-slate-400 italic">Sin cambios HTML propuestos</p>';

  const handleSendRefine = () => {
    if (!refinePrompt.trim()) return;
    onRefine(refinePrompt.trim());
    setRefinePrompt('');
    setShowRefineInput(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-[#6D28D9] dark:text-violet-300 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Contexto y revisión de Helper IA
              </h2>
              <p className="text-xs text-slate-500">
                Objetivo: {targetName}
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

        {/* Context & Content Comparison */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {(pendingEdit.userPrompt || pendingEdit.previousPlan) && (
            <div className="p-3.5 rounded-xl border border-violet-200/70 dark:border-violet-900/60 bg-[#FAF9FE] dark:bg-violet-950/20 space-y-1.5 text-xs">
              {pendingEdit.userPrompt && (
                <p className="text-slate-700 dark:text-slate-200">
                  <span className="font-semibold text-[#6D28D9] dark:text-violet-300">
                    Instrucción:
                  </span>{' '}
                  {pendingEdit.userPrompt}
                </p>
              )}
              {pendingEdit.previousPlan && (
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Plan de Helper:
                  </span>{' '}
                  {pendingEdit.previousPlan}
                </p>
              )}
            </div>
          )}

          {isLayers ? (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#6D28D9]" />
                  <span>Capas detectadas en la nueva hoja</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-500">
                  {pendingEdit.revealedLayersCount ?? 0}/{pendingEdit.addedLayers?.length ?? 0}
                </span>
              </div>
              <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(pendingEdit.addedLayers ?? []).map((layer, idx) => (
                  <div
                    key={layer.id}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {idx + 1}. {layer.name}
                    </span>
                    <span className="text-[10px] font-mono uppercase text-slate-400 shrink-0">
                      {layer.kind === 'shape' ? 'Forma' : 'Texto'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide block mb-2">
                  Contenido Original
                </span>
                <div
                  className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed max-h-56 overflow-y-auto space-y-1"
                  dangerouslySetInnerHTML={{ __html: originalHtml }}
                />
              </div>

              <div className="p-3.5 rounded-xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold text-[#6D28D9] dark:text-violet-300 uppercase tracking-wide">
                    Propuesta Helper IA
                  </span>
                  {pendingEdit.isAnimating && (
                    <span className="text-[10px] text-violet-600 animate-pulse font-medium tabular-nums">
                      Escribiendo {pendingEdit.revealedChars}/{pendingEdit.totalChars}
                    </span>
                  )}
                </div>
                <div
                  className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed max-h-56 overflow-y-auto space-y-1"
                  dangerouslySetInnerHTML={{ __html: proposedHtml }}
                />
              </div>
            </div>
          )}

          {/* Quick Refinement Prompt Bubble */}
          {!isLayers && (showRefineInput ? (
            <div className="p-3 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  ¿Qué deseas re-editar o considerar?
                </span>
                <button
                  type="button"
                  onClick={() => setShowRefineInput(false)}
                  className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
              <textarea
                rows={2}
                value={refinePrompt}
                onChange={(e) => setRefinePrompt(e.target.value)}
                placeholder="Ej. Hazlo más conciso, añade viñetas o cambia el tono a corporativo..."
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleSendRefine}
                  className="px-3 py-1.5 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  Aplicar ajuste
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowRefineInput(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#6D28D9] dark:text-violet-300 hover:underline cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Re-editar o ajustar propuesta</span>
            </button>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onDiscard();
              onClose();
            }}
            className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer"
          >
            Cancelar cambios
          </button>

          <div className="flex items-center gap-2.5">
            {pendingEdit.isAnimating && (
              <button
                type="button"
                onClick={onAccelerate}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5 text-amber-500" />
                <span>Acelerar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onAccept();
                onClose();
              }}
              className="px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Check className="w-4 h-4" />
              <span>Aceptar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
