import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Download,
  FileText,
  Minus,
  Plus,
  Printer,
  Square,
  X,
} from 'lucide-react';
import { generateProjectPdf } from '../lib/pdfEngine';
import { fromMm } from '../lib/paperFormats';
import {
  saveBlobToUserDevice,
  triggerPlatformPdfPrint,
} from '../lib/platformAdapter';
import type {
  PrintJob,
  PrintJobPageRecord,
  PrintJobStatus,
  PrintProject,
} from '../types/print';

interface PrintPreviewModalProps {
  project: PrintProject;
  initialSelectedPageIds?: string[];
  resumeJob?: PrintJob | null;
  onClose: () => void;
  onSavePrintJob: (job: PrintJob) => Promise<void>;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  project,
  initialSelectedPageIds,
  resumeJob,
  onClose,
  onSavePrintJob,
}) => {
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>(() => {
    if (initialSelectedPageIds && initialSelectedPageIds.length > 0) {
      return initialSelectedPageIds;
    }
    const checked = project.pages
      .filter((p) => p.selectedForPrint)
      .map((p) => p.id);
    return checked.length > 0 ? checked : project.pages.map((p) => p.id);
  });

  const [copies, setCopies] = useState<number>(resumeJob?.copies ?? 1);
  const [collate, setCollate] = useState<boolean>(true);
  const [printQuality, setPrintQuality] = useState<'draft' | 'normal' | 'high'>(
    'high'
  );
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Post-print confirmation stage (no automatic completion assumed)
  const [activeJob, setActiveJob] = useState<PrintJob | null>(resumeJob ?? null);
  const [confirmationStage, setConfirmationStage] = useState<boolean>(false);
  const [pageRecords, setPageRecords] = useState<PrintJobPageRecord[]>([]);
  const [jobNotes, setJobNotes] = useState<string>(resumeJob?.notes ?? '');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const selectedPages = useMemo(
    () => project.pages.filter((p) => selectedPageIds.includes(p.id)),
    [project.pages, selectedPageIds]
  );

  // Rebuild PDF preview whenever selection or copies change
  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const buildPdf = async () => {
      if (selectedPageIds.length === 0) {
        setPdfUrl(null);
        setPdfBytes(null);
        return;
      }

      setIsGenerating(true);
      setErrorMsg(null);
      try {
        const result = await generateProjectPdf(project, {
          pageIds: selectedPageIds,
          copies,
          collate,
        });
        if (!active) return;

        const blob = new Blob([result.pdfBytes.slice()], {
          type: 'application/pdf',
        });
        createdUrl = URL.createObjectURL(blob);
        setPdfBytes(result.pdfBytes);
        setPdfUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return createdUrl;
        });
      } catch (err) {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'No se pudo generar la vista previa PDF.'
        );
      } finally {
        if (active) setIsGenerating(false);
      }
    };

    buildPdf();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [project, selectedPageIds, copies, collate]);

  const togglePageSelection = (pageId: string) => {
    setSelectedPageIds((prev) =>
      prev.includes(pageId)
        ? prev.filter((id) => id !== pageId)
        : [...prev, pageId]
    );
  };

  const handleDownloadPdf = async () => {
    if (!pdfBytes) return;
    const safeName = project.name
      .trim()
      .replace(/[^\w\d\-áéíóúÁÉÍÓÚñÑ\s]/g, '')
      .replace(/\s+/g, '_');
    await saveBlobToUserDevice(
      new Blob([pdfBytes.slice()], { type: 'application/pdf' }),
      `${safeName || 'layCO_Print'}.pdf`,
      [{ name: 'Documento PDF', extensions: ['pdf'] }]
    );

    // Record prepared job in history if not already saved
    const now = Date.now();
    const firstPage = selectedPages[0] ?? project.pages[0];
    const records: PrintJobPageRecord[] = selectedPages.map((p, idx) => ({
      pageNumber: idx + 1,
      pageId: p.id,
      pageTitle: p.title,
      sentToPrinter: false,
      confirmedPrinted: false,
    }));
    const job: PrintJob = {
      id: activeJob?.id ?? crypto.randomUUID(),
      projectId: project.id,
      projectName: project.name,
      createdAt: activeJob?.createdAt ?? now,
      updatedAt: now,
      copies,
      paperSummary: firstPage
        ? `${firstPage.paperPreset} (${fromMm(firstPage.widthMm, project.unit)} × ${fromMm(firstPage.heightMm, project.unit)} ${project.unit})`
        : 'A4',
      orientation: firstPage?.orientation ?? 'vertical',
      marginsMm: firstPage?.marginsMm ?? {
        top: 10,
        right: 10,
        bottom: 10,
        left: 10,
      },
      status: activeJob?.status ?? 'Preparado',
      pages: activeJob?.pages ?? records,
      notes: 'Exportado a PDF para impresión.',
    };
    setActiveJob(job);
    await onSavePrintJob(job);
  };

  const handleLaunchBrowserPrint = async () => {
    if (selectedPages.length === 0) return;

    const now = Date.now();
    const firstPage = selectedPages[0];
    const records: PrintJobPageRecord[] = selectedPages.map((p, idx) => ({
      pageNumber: idx + 1,
      pageId: p.id,
      pageTitle: p.title,
      sentToPrinter: true,
      confirmedPrinted: false,
    }));

    const sentJob: PrintJob = {
      id: activeJob?.id ?? crypto.randomUUID(),
      projectId: project.id,
      projectName: project.name,
      createdAt: activeJob?.createdAt ?? now,
      updatedAt: now,
      copies,
      paperSummary: `${firstPage.paperPreset} (${fromMm(firstPage.widthMm, project.unit)} × ${fromMm(firstPage.heightMm, project.unit)} ${project.unit})`,
      orientation: firstPage.orientation,
      marginsMm: firstPage.marginsMm,
      status: 'Enviado',
      pages: records,
      notes: jobNotes,
    };

    setActiveJob(sentJob);
    setPageRecords(records);
    await onSavePrintJob(sentJob);

    // Trigger platform print dialog (browser PDF iframe or future Electron bridge)
    try {
      await triggerPlatformPdfPrint({
        iframeWindow: iframeRef.current?.contentWindow,
        pdfBytes,
        jobTitle: project.name,
      });
    } catch {
      setErrorMsg(
        'El navegador restringió la impresión directa del visor PDF integrado. Puedes descargar el PDF e imprimirlo con un clic desde Edge/Chrome.'
      );
    }

    // Move to manual physical confirmation step — never assume print succeeded automatically
    setConfirmationStage(true);
  };

  const handleSaveAsWaiting = async () => {
    if (selectedPages.length === 0) return;
    const now = Date.now();
    const firstPage = selectedPages[0];
    const job: PrintJob = {
      id: activeJob?.id ?? crypto.randomUUID(),
      projectId: project.id,
      projectName: project.name,
      createdAt: activeJob?.createdAt ?? now,
      updatedAt: now,
      copies,
      paperSummary: `${firstPage.paperPreset} (${fromMm(firstPage.widthMm, project.unit)} × ${fromMm(firstPage.heightMm, project.unit)} ${project.unit})`,
      orientation: firstPage.orientation,
      marginsMm: firstPage.marginsMm,
      status: 'En espera',
      pages: selectedPages.map((p, idx) => ({
        pageNumber: idx + 1,
        pageId: p.id,
        pageTitle: p.title,
        sentToPrinter: false,
        confirmedPrinted: false,
      })),
      notes: jobNotes || 'Guardado en cola de espera.',
    };
    await onSavePrintJob(job);
    onClose();
  };

  const handleConfirmPhysicalOutput = async (explicitStatus?: PrintJobStatus) => {
    if (!activeJob) return;

    // Merge resumed job records if applicable
    let finalRecords = pageRecords;
    if (resumeJob) {
      const updatedMap = new Map(
        pageRecords.map((r) => [r.pageId, r])
      );
      finalRecords = resumeJob.pages.map((orig) => {
        const updated = updatedMap.get(orig.pageId);
        return updated ? { ...orig, ...updated, pageNumber: orig.pageNumber } : orig;
      });
    }

    const confirmedCount = finalRecords.filter((r) => r.confirmedPrinted).length;
    const allConfirmed =
      finalRecords.length > 0 && confirmedCount === finalRecords.length;

    const status: PrintJobStatus =
      explicitStatus ?? (allConfirmed ? 'Completado' : 'Interrumpido');

    await onSavePrintJob({
      ...activeJob,
      status,
      updatedAt: Date.now(),
      pages: finalRecords,
      notes: jobNotes,
    });
    onClose();
  };

  const firstPage = selectedPages[0] ?? project.pages[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Printer className="w-5 h-5 layco-accent-text shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                Vista previa e impresión — {project.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Formato intermedio PDF con dimensiones físicas exactas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex min-h-0">
          {/* Left Configuration & Confirmation Sidebar */}
          <div className="w-80 border-r border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 overflow-y-auto flex flex-col justify-between gap-4 shrink-0">
            {!confirmationStage ? (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Páginas a imprimir
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPageIds(
                          selectedPageIds.length === project.pages.length
                            ? []
                            : project.pages.map((p) => p.id)
                        )
                      }
                      className="text-[11px] layco-accent-text hover:underline cursor-pointer"
                    >
                      {selectedPageIds.length === project.pages.length
                        ? 'Desmarcar todas'
                        : 'Todas'}
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {project.pages.map((p, idx) => {
                      const checked = selectedPageIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePageSelection(p.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-xs text-left cursor-pointer ${
                            checked
                              ? 'border-[#2563EB]/40 bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900 text-slate-500'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 truncate">
                            {checked ? (
                              <CheckSquare className="w-3.5 h-3.5 layco-accent-text shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate">
                              {idx + 1}. {p.title}
                            </span>
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {p.paperPreset}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Copies & Quality */}
                <div className="pt-3 border-t border-[#EDE9FE] dark:border-slate-800 space-y-2.5">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block mb-1.5">
                      Copias
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCopies((c) => Math.max(1, c - 1))}
                        className="w-8 h-8 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F5F3FF] text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={copies}
                        onChange={(e) =>
                          setCopies(
                            Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1))
                          )
                        }
                        className="flex-1 h-8 px-2.5 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-center tabular-nums text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setCopies((c) => Math.min(99, c + 1))}
                        className="w-8 h-8 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F5F3FF] text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Calidad de salida
                    </span>
                    <select
                      value={printQuality}
                      onChange={(e) =>
                        setPrintQuality(
                          e.target.value as 'draft' | 'normal' | 'high'
                        )
                      }
                      className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    >
                      <option value="high">Alta (300 DPI · Fotografía / Papelería)</option>
                      <option value="normal">Normal (Estándar oficina)</option>
                      <option value="draft">Borrador rápido</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={collate}
                      onChange={(e) => setCollate(e.target.checked)}
                      className="rounded border-slate-300 accent-[#6D28D9]"
                    />
                    <span>Intercalar juegos completos</span>
                  </label>
                </div>

                {/* Physical Summary */}
                {firstPage && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      Especificación física
                    </p>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Papel base</span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {firstPage.paperPreset}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Dimensiones</span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {fromMm(firstPage.widthMm, project.unit)} ×{' '}
                        {fromMm(firstPage.heightMm, project.unit)} {project.unit}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Orientación</span>
                      <span className="capitalize text-slate-900 dark:text-slate-100">
                        {firstPage.orientation}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Márgenes</span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {fromMm(firstPage.marginsMm.top, project.unit)}/
                        {fromMm(firstPage.marginsMm.right, project.unit)}/
                        {fromMm(firstPage.marginsMm.bottom, project.unit)}/
                        {fromMm(firstPage.marginsMm.left, project.unit)}{' '}
                        {project.unit}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Total hojas PDF</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {selectedPages.length * copies}
                      </span>
                    </div>
                  </div>
                )}

                <label className="block pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Nota del trabajo (opcional)
                  </span>
                  <input
                    type="text"
                    placeholder="Ej. Papel opalina 180g, cliente mostrador"
                    value={jobNotes}
                    onChange={(e) => setJobNotes(e.target.value)}
                    className="mt-1 w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </label>

                <div className="rounded-md bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 p-2.5 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  En el diálogo de impresión de Windows 11, selecciona{' '}
                  <strong className="font-semibold">Escala: Tamaño real (100%)</strong>{' '}
                  para respetar las medidas exactas.
                </div>
              </div>
            ) : (
              /* Confirmation Stage: Operator verifies actual printed sheets */
              <div className="space-y-4">
                <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 p-3">
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                    Confirmar salida física
                  </p>
                  <p className="text-[11px] text-amber-800 dark:text-amber-200 mt-1 leading-relaxed">
                    El navegador envió el trabajo, pero solo tú puedes verificar qué hojas salieron impresas correctamente. Marca las páginas confirmadas:
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Páginas enviadas ({pageRecords.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPageRecords((prev) => {
                        const allChecked = prev.every((r) => r.confirmedPrinted);
                        return prev.map((r) => ({
                          ...r,
                          confirmedPrinted: !allChecked,
                        }));
                      })
                    }
                    className="text-[11px] layco-accent-text hover:underline cursor-pointer"
                  >
                    {pageRecords.every((r) => r.confirmedPrinted)
                      ? 'Desmarcar todas'
                      : 'Marcar todas'}
                  </button>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {pageRecords.map((rec) => (
                    <button
                      key={rec.pageId}
                      type="button"
                      onClick={() =>
                        setPageRecords((prev) =>
                          prev.map((item) =>
                            item.pageId === rec.pageId
                              ? { ...item, confirmedPrinted: !item.confirmedPrinted }
                              : item
                          )
                        )
                      }
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border text-xs text-left cursor-pointer ${
                        rec.confirmedPrinted
                          ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/40 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        {rec.confirmedPrinted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{rec.pageTitle}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {rec.confirmedPrinted ? 'Impresa' : 'Pendiente'}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleConfirmPhysicalOutput()}
                    className="w-full h-9 px-3 rounded-md layco-accent-btn text-xs font-medium cursor-pointer"
                  >
                    {pageRecords.every((r) => r.confirmedPrinted)
                      ? 'Confirmar trabajo completado'
                      : 'Guardar avance (Marcar interrumpido)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmationStage(false)}
                    className="w-full h-8 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Volver a opciones de impresión
                  </button>
                </div>
              </div>
            )}

            {/* Primary Modal Footer Actions */}
            {!confirmationStage && (
              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={!pdfUrl || isGenerating || selectedPages.length === 0}
                  onClick={handleLaunchBrowserPrint}
                  className="w-full h-9 px-3 rounded-md layco-accent-btn text-xs font-medium disabled:opacity-40 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir ahora</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!pdfBytes || isGenerating}
                    onClick={handleDownloadPdf}
                    className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedPages.length === 0}
                    onClick={handleSaveAsWaiting}
                    className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Dejar en espera</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right PDF Preview Pane */}
          <div className="flex-1 bg-slate-200/80 dark:bg-slate-950 flex flex-col items-center justify-center relative">
            {errorMsg && (
              <div className="m-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2 max-w-lg">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {isGenerating && (
              <div className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2.5 rounded-lg shadow-sm">
                Generando documento PDF exacto...
              </div>
            )}

            {!isGenerating && !pdfUrl && selectedPages.length === 0 && (
              <div className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 rounded-lg">
                Selecciona al menos una página en el panel izquierdo para ver la vista previa.
              </div>
            )}

            {pdfUrl && (
              <iframe
                ref={iframeRef}
                src={pdfUrl}
                title="Vista previa PDF de layCO Print App"
                className="w-full h-full border-0"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
