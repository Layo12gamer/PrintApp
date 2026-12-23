import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Play,
  Printer,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import type { PrintJob, PrintJobStatus } from '../types/print';

interface PrintQueueViewProps {
  jobs: PrintJob[];
  onResumeJob: (job: PrintJob) => void;
  onUpdateJob: (job: PrintJob) => Promise<void>;
  onDeleteJob: (jobId: string) => Promise<void>;
  onOpenProject: (projectId: string) => void;
  onBack?: () => void;
}

type QueueFilter = 'all' | 'pending' | 'completed' | 'interrupted';

export const PrintQueueView: React.FC<PrintQueueViewProps> = ({
  jobs,
  onResumeJob,
  onUpdateJob,
  onDeleteJob,
  onOpenProject,
  onBack,
}) => {
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'completed' && job.status === 'Completado') ||
        (filter === 'interrupted' && job.status === 'Interrumpido') ||
        (filter === 'pending' &&
          job.status !== 'Completado' &&
          job.status !== 'Interrumpido');

      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        job.projectName.toLowerCase().includes(q) ||
        job.paperSummary.toLowerCase().includes(q) ||
        (job.notes ?? '').toLowerCase().includes(q);

      return matchesFilter && matchesQuery;
    });
  }, [jobs, filter, searchQuery]);

  const toggleJobPageConfirmed = async (job: PrintJob, pageId: string) => {
    const nextPages = job.pages.map((p) =>
      p.pageId === pageId ? { ...p, confirmedPrinted: !p.confirmedPrinted } : p
    );
    const confirmedCount = nextPages.filter((p) => p.confirmedPrinted).length;
    const nextStatus: PrintJobStatus =
      confirmedCount === nextPages.length && nextPages.length > 0
        ? 'Completado'
        : confirmedCount > 0 || job.status === 'Enviado'
          ? 'Interrumpido'
          : job.status;

    await onUpdateJob({
      ...job,
      pages: nextPages,
      status: nextStatus,
      updatedAt: Date.now(),
    });
  };

  const renderStatusLabel = (status: PrintJobStatus) => {
    switch (status) {
      case 'Completado':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Completado</span>
          </span>
        );
      case 'Interrumpido':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Interrumpido</span>
          </span>
        );
      case 'Enviado':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>Enviado (sin confirmar)</span>
          </span>
        );
      case 'En espera':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>En espera</span>
          </span>
        );
      case 'Preparado':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>Preparado</span>
          </span>
        );
    }
  };

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-start gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="mt-0.5 inline-flex items-center gap-1.5 h-9 px-3 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer shrink-0"
              title="Volver a Inicio"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Inicio
            </button>
          )}
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
              Cola de impresión e historial
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Supervisa trabajos enviados, confirma páginas impresas físicamente y reanuda trabajos interrumpidos.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar trabajo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 w-52 focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EDE9FE]/70 dark:bg-slate-800 rounded-xl">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'pending', label: 'Activos' },
                { id: 'completed', label: 'Completados' },
                { id: 'interrupted', label: 'Cancelados' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-700 text-[#6D28D9] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#6D28D9] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="mt-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <Printer className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
            No hay trabajos registrados en esta vista
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Cuando prepares un PDF o envíes un documento a imprimir desde el editor, aparecerá aquí con su progreso página por página.
          </p>
        </div>
      ) : (
        <div className="mt-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Trabajo / Proyecto</th>
                <th className="py-2.5 px-4">Fecha</th>
                <th className="py-2.5 px-4">Papel y copias</th>
                <th className="py-2.5 px-4">Estado</th>
                <th className="py-2.5 px-4">Progreso</th>
                <th className="py-2.5 px-4">Pendientes</th>
                <th className="py-2.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredJobs.map((job) => {
                const confirmedCount = job.pages.filter(
                  (p) => p.confirmedPrinted
                ).length;
                const pendingPages = job.pages.filter(
                  (p) => !p.confirmedPrinted
                );
                const isExpanded = expandedJobId === job.id;

                return (
                  <React.Fragment key={job.id}>
                    <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {job.projectName}
                        </p>
                        {job.notes && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs mt-0.5">
                            {job.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">
                        {formatDate(job.updatedAt)}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-mono tabular-nums">
                        {job.paperSummary} · {job.copies}{' '}
                        {job.copies === 1 ? 'copia' : 'copias'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {renderStatusLabel(job.status)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        <div className="space-y-1">
                          <span>
                            {confirmedCount} / {job.pages.length} pág.
                          </span>
                          <div className="w-24 h-1.5 rounded-full bg-[#EDE9FE] dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#6D28D9] transition-all"
                              style={{
                                width: `${
                                  job.pages.length > 0
                                    ? Math.round((confirmedCount / job.pages.length) * 100)
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {pendingPages.length === 0
                          ? 'Ninguna'
                          : `Pág. ${pendingPages.map((p) => p.pageNumber).join(', ')}`}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {pendingPages.length > 0 && (
                            <button
                              type="button"
                              onClick={() => onResumeJob(job)}
                              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md layco-accent-btn text-[11px] font-medium cursor-pointer"
                            >
                              <Play className="w-3 h-3" />
                              <span>Reanudar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedJobId(isExpanded ? null : job.id)
                            }
                            className="h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            {isExpanded ? 'Ocultar' : 'Verificar hojas'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(job.projectId)}
                            title="Abrir proyecto en el editor"
                            aria-label="Abrir proyecto"
                            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteJob(job.id)}
                            title="Eliminar registro"
                            aria-label="Eliminar registro"
                            className="p-1.5 rounded-md text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/70 dark:bg-slate-950/50">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              Confirmación individual de páginas impresas
                            </p>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              Haz clic en cada página para confirmar si salió correctamente de la impresora
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {job.pages.map((p) => (
                              <button
                                key={p.pageId}
                                type="button"
                                onClick={() =>
                                  toggleJobPageConfirmed(job, p.pageId)
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs cursor-pointer ${
                                  p.confirmedPrinted
                                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <span className="font-mono tabular-nums font-medium">
                                  #{p.pageNumber}
                                </span>
                                <span>{p.pageTitle}</span>
                                <span className="text-[10px] opacity-75">
                                  ({p.confirmedPrinted ? 'Confirmada' : 'Pendiente'})
                                </span>
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
