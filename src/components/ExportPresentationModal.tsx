import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  FileText,
  Film,
  Image as ImageIcon,
  Info,
  Presentation,
  X,
} from 'lucide-react';
import {
  exportPresentationPngSequenceZip,
  exportPresentationToBeamerZip,
  exportPresentationToOdp,
  exportPresentationToPptx,
  exportPresentationVideoWebm,
  validatePresentationForExport,
} from '../lib/presentationExporters';
import type { PrintProject } from '../types/print';

interface ExportPresentationModalProps {
  project: PrintProject;
  onPrintSlides: () => void;
  onClose: () => void;
}

export const ExportPresentationModal: React.FC<ExportPresentationModalProps> = ({
  project,
  onPrintSlides,
  onClose,
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const issues = useMemo(() => validatePresentationForExport(project), [project]);

  const run = async (key: string, fn: () => Promise<string>) => {
    setBusy(key);
    setStatusMsg(null);
    setProgress(0);
    try {
      const msg = await fn();
      setStatusMsg(msg);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error al exportar.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0D0D14] border border-slate-200 dark:border-[#2A293B] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#242334] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Exportar e imprimir presentación</h3>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              {project.pages.filter((p) => !p.hidden).length} diapositivas visibles · {project.presentationSettings?.aspectRatio ?? '16:9'}
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1A1A26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() =>
                run('pptx', async () => {
                  const res = await exportPresentationToPptx(project);
                  return `Descargado ${res.filename} (${res.warningCount} avisos de compatibilidad).`;
                })
              }
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#262537] hover:border-blue-500 text-left flex items-start gap-3 cursor-pointer disabled:opacity-50"
            >
              <Presentation className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">PowerPoint (.pptx)</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Editable con textos, formas, gráficos nativos y notas.</div>
              </div>
            </button>

            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() =>
                run('beamer', async () => {
                  const res = await exportPresentationToBeamerZip(project);
                  return `Descargado ${res.filename} listo para compilar con LaTeX.`;
                })
              }
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#262537] hover:border-blue-500 text-left flex items-start gap-3 cursor-pointer disabled:opacity-50"
            >
              <FileCode2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">LaTeX Beamer (.zip)</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Archivo .tex limpio con frames, notas y README.</div>
              </div>
            </button>

            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() =>
                run('odp', async () => {
                  const res = await exportPresentationToOdp(project);
                  return `Descargado ${res.filename} (OpenDocument Presentation).`;
                })
              }
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#262537] hover:border-blue-500 text-left flex items-start gap-3 cursor-pointer disabled:opacity-50"
            >
              <FileText className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">OpenDocument (.odp)</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Compatible con LibreOffice Impress y suites abiertas.</div>
              </div>
            </button>

            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() =>
                run('video', async () => {
                  const res = await exportPresentationVideoWebm(project, setProgress);
                  return `Vídeo exportado: ${res.filename}.`;
                })
              }
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#262537] hover:border-blue-500 text-left flex items-start gap-3 cursor-pointer disabled:opacity-50"
            >
              <Film className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">Vídeo animado (.webm)</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {busy === 'video' ? `Renderizando… ${progress}%` : 'Captura fotograma a fotograma del motor Motion.'}
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() =>
                run('png', async () => {
                  const res = await exportPresentationPngSequenceZip(project);
                  return `Secuencia PNG descargada: ${res.filename}.`;
                })
              }
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#262537] hover:border-blue-500 text-left flex items-start gap-3 cursor-pointer disabled:opacity-50"
            >
              <ImageIcon className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">Secuencia PNG (.zip)</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Diapositivas individuales en 1280×720 HD.</div>
              </div>
            </button>

            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => {
                onClose();
                onPrintSlides();
              }}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-[#262537] hover:border-blue-500 text-left flex items-start gap-3 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 text-slate-700 dark:text-zinc-300 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">PDF / Centro de impresión</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Imprime estado final, folletos o páginas con notas.</div>
              </div>
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200">
              {statusMsg}
            </div>
          )}

          {/* Pre-export Compatibility Report */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#1E1E2B]">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Comprobación previa de compatibilidad ({issues.length})
            </h4>
            {issues.length === 0 ? (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                Todas las diapositivas están dentro de márgenes y sin conflictos detectados.
              </p>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-1.5">
                {issues.slice(0, 12).map((iss, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-[#13131C] rounded-lg px-2.5 py-1.5"
                  >
                    {iss.level === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    )}
                    <span>
                      <strong>Diapositiva {iss.slideNumber}:</strong> {iss.message}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
