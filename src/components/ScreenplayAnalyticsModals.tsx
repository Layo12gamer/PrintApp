import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookmarkPlus,
  CheckCircle2,
  GitCompare,
  Info,
  RotateCcw,
  X,
} from 'lucide-react';
import type { ProjectVersionSnapshot, ScreenplayDocument } from '../types/print';
import type {
  ScriptIssueSeverity,
  ScriptLintIssue,
  ScreenplayFullReport,
} from '../lib/screenplayAnalytics';
import { findInconsistentCharacterNames } from '../lib/screenplayEngine';
import { compareScreenplayVersions } from '../lib/screenplayDiff';

/* ──────────────────────────────────────────────────────────────────────────────
 * 1. REPORTS & LIVE CHARTS MODAL
 * ────────────────────────────────────────────────────────────────────────────*/
export const ScreenplayReportsModal: React.FC<{
  open: boolean;
  report: ScreenplayFullReport;
  onClose: () => void;
  onJumpToBlock: (blockId: string) => void;
}> = ({ open, report, onClose, onJumpToBlock }) => {
  const [tab, setTab] = useState<'resumen' | 'escenas' | 'personajes' | 'locaciones'>('resumen');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101117] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Informes y estadísticas del guion
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
              {(
                [
                  { id: 'resumen', label: 'Resumen' },
                  { id: 'escenas', label: `Escenas (${report.scenes.length})` },
                  { id: 'personajes', label: `Personajes (${report.characters.length})` },
                  { id: 'locaciones', label: `Locaciones (${report.locations.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    tab === t.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'resumen' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 tabular-nums">
                {[
                  { label: 'Páginas', value: report.overview.totalPages },
                  { label: 'Duración aprox.', value: `${report.overview.estimatedMinutes} min` },
                  { label: 'Escenas', value: report.overview.totalScenes },
                  { label: 'Palabras totales', value: report.overview.totalWords },
                  { label: 'Personajes', value: report.overview.uniqueCharacters },
                  { label: 'Diálogo / Acción', value: `${report.overview.dialogueToActionRatio}%` },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3"
                  >
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {kpi.label}
                    </div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    Distribución por tipo de elemento (líneas y palabras)
                  </h3>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {report.overview.totalLines} líneas totales
                  </span>
                </div>
                <div className="space-y-2.5">
                  {report.overview.elementBreakdown.map((item) => (
                    <div key={item.type} className="space-y-1">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {item.label}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {item.blocks} bloques · {item.words} pal. · {item.percentLines}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-600"
                          style={{ width: `${Math.max(2, item.percentLines)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'escenas' && (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Esc.</th>
                    <th className="py-2.5 px-3">Encabezado</th>
                    <th className="py-2.5 px-3">Pág.</th>
                    <th className="py-2.5 px-3">Duración (1/8)</th>
                    <th className="py-2.5 px-3">Diálogo %</th>
                    <th className="py-2.5 px-3">Personajes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.scenes.map((sc) => (
                    <tr
                      key={sc.sceneBlockId}
                      onClick={() => {
                        onJumpToBlock(sc.sceneBlockId);
                        onClose();
                      }}
                      className="hover:bg-amber-50/50 dark:hover:bg-amber-950/20 cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-bold text-amber-700 dark:text-amber-300">
                        {sc.sceneNumber}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white max-w-[260px] truncate">
                        {sc.heading}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {sc.startPage}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {sc.lengthLabel}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {sc.dialoguePercent}%
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 max-w-[220px] truncate">
                        {sc.characters.join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'personajes' && (
            <div className="space-y-3">
              {report.characters.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No hay personajes con diálogo registrados todavía.
                </p>
              ) : (
                report.characters.map((ch) => {
                  const maxBucket = Math.max(1, ...ch.timelineDistribution);
                  return (
                    <div
                      key={ch.key}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {ch.name}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-2 tabular-nums">
                            1.ª aparición: Esc. {ch.firstSceneNumber} (Pág. {ch.firstPage})
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                          {ch.interventions} interv. · {ch.dialogueLines} líneas · {ch.spokenWords} pal. ·{' '}
                          {ch.dialogueSharePercent}% del diálogo
                        </div>
                      </div>
                      {/* Participation Timeline Graph (10 script progression deciles) */}
                      <div className="space-y-1">
                        <div className="text-[10px] text-slate-400">
                          Distribución de apariciones (inicio → fin del guion)
                        </div>
                        <div className="grid grid-cols-10 gap-1 h-7 items-end bg-slate-50 dark:bg-slate-900/70 rounded p-1">
                          {ch.timelineDistribution.map((cnt, idx) => (
                            <div
                              key={idx}
                              title={`Tramo ${idx + 1}/10: ${cnt} intervenciones`}
                              className={`rounded-xs transition-all ${
                                cnt > 0 ? 'bg-amber-600' : 'bg-slate-200 dark:bg-slate-800'
                              }`}
                              style={{
                                height: cnt > 0 ? `${Math.max(24, Math.round((cnt / maxBucket) * 100))}%` : '18%',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'locaciones' && (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Locación</th>
                    <th className="py-2.5 px-3">Escenas</th>
                    <th className="py-2.5 px-3">INT</th>
                    <th className="py-2.5 px-3">EXT</th>
                    <th className="py-2.5 px-3">N.º de escenas</th>
                    <th className="py-2.5 px-3">Personajes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.locations.map((loc) => (
                    <tr key={loc.location}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {loc.location}
                      </td>
                      <td className="py-2.5 px-3">{loc.sceneCount}</td>
                      <td className="py-2.5 px-3">{loc.intCount}</td>
                      <td className="py-2.5 px-3">{loc.extCount}</td>
                      <td className="py-2.5 px-3 text-slate-500">{loc.sceneNumbers.join(', ')}</td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-[220px] truncate">
                        {loc.characters.join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────────────────────
 * 2. STRUCTURAL SCRIPT CHECKER MODAL
 * ────────────────────────────────────────────────────────────────────────────*/
export const ScreenplayCheckerModal: React.FC<{
  open: boolean;
  doc: ScreenplayDocument;
  issues: ScriptLintIssue[];
  onClose: () => void;
  onJumpToBlock: (blockId: string) => void;
  onRenameCharacter: (fromName: string, toName: string) => void;
}> = ({ open, doc, issues, onClose, onJumpToBlock, onRenameCharacter }) => {
  const [filter, setFilter] = useState<'all' | ScriptIssueSeverity>('all');
  const inconsistencies = useMemo(() => findInconsistentCharacterNames(doc.blocks), [doc.blocks]);

  if (!open) return null;

  const filtered = filter === 'all' ? issues : issues.filter((i) => i.severity === filter);

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101117] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Comprobador estructural del guion ({issues.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5">
          {[
            { id: 'all' as const, label: `Todos (${issues.length})` },
            {
              id: 'error' as const,
              label: `Errores (${issues.filter((i) => i.severity === 'error').length})`,
            },
            {
              id: 'warning' as const,
              label: `Avisos (${issues.filter((i) => i.severity === 'warning').length})`,
            },
            {
              id: 'info' as const,
              label: `Sugerencias (${issues.filter((i) => i.severity === 'info').length})`,
            },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                filter === f.id
                  ? 'bg-slate-900 text-white dark:bg-amber-600'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {inconsistencies.length > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Corrección rápida de personajes inconsistentes
              </div>
              {inconsistencies.map((inc) => {
                const prefer = inc.countA >= inc.countB ? inc.variantA : inc.variantB;
                const replace = inc.countA >= inc.countB ? inc.variantB : inc.variantA;
                return (
                  <div
                    key={`${inc.variantA}-${inc.variantB}`}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-700 dark:text-slate-200">
                      &ldquo;{inc.variantA}&rdquo; ({inc.countA}) vs &ldquo;{inc.variantB}&rdquo; ({inc.countB})
                    </span>
                    <button
                      type="button"
                      onClick={() => onRenameCharacter(replace, prefer)}
                      className="h-7 px-2.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Unificar como &ldquo;{prefer}&rdquo;
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Estructura limpia y sin anomalías en esta vista
              </p>
              <p className="text-xs text-slate-500">
                Todos los encabezados, diálogos y acotaciones cumplen el formato estándar.
              </p>
            </div>
          ) : (
            filtered.map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => {
                  if (issue.blockId) {
                    onJumpToBlock(issue.blockId);
                    onClose();
                  }
                }}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:border-amber-500 transition-colors flex items-start gap-3 cursor-pointer"
              >
                {issue.severity === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                ) : issue.severity === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {issue.title}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                      Pág. {issue.pageNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {issue.detail}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────────────────────
 * 3. VERSION COMPARISON & DIFF MODAL
 * ────────────────────────────────────────────────────────────────────────────*/
export const ScreenplayCompareModal: React.FC<{
  open: boolean;
  currentDoc: ScreenplayDocument;
  versions: ProjectVersionSnapshot[];
  onClose: () => void;
  onSaveSnapshot: () => void;
  onRestoreVersion: (screenplay: ScreenplayDocument) => void;
}> = ({ open, currentDoc, versions, onClose, onSaveSnapshot, onRestoreVersion }) => {
  const screenplayVersions = useMemo(
    () => versions.filter((v) => Boolean(v.screenplay)),
    [versions]
  );

  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [activeChangeIdx, setActiveChangeIdx] = useState(0);

  const chosenVersion = useMemo(
    () =>
      screenplayVersions.find((v) => v.id === selectedVersionId) ??
      screenplayVersions[0] ??
      null,
    [screenplayVersions, selectedVersionId]
  );

  const diffReport = useMemo(() => {
    if (!chosenVersion?.screenplay) return null;
    return compareScreenplayVersions(chosenVersion.screenplay, currentDoc);
  }, [chosenVersion, currentDoc]);

  if (!open) return null;

  const activeChangeId = diffReport?.changedEntries[activeChangeIdx]?.id;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101117] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Comparar versiones del guion
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSaveSnapshot}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-amber-600" />
              <span>Guardar versión actual</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {screenplayVersions.length === 0 || !diffReport || !chosenVersion ? (
          <div className="p-10 text-center space-y-3">
            <GitCompare className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Aún no hay versiones guardadas para comparar
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Guarda una versión ahora antes de hacer reescrituras para comparar escenas añadidas,
              eliminadas y cambios de diálogo.
            </p>
            <button
              type="button"
              onClick={onSaveSnapshot}
              className="h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
            >
              Crear primer punto de versión
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Comparar contra:</span>
                <select
                  value={chosenVersion.id}
                  onChange={(e) => {
                    setSelectedVersionId(e.target.value);
                    setActiveChangeIdx(0);
                  }}
                  className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium"
                >
                  {screenplayVersions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} · {new Date(v.createdAt).toLocaleString('es-ES')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  +{diffReport.addedCount} añadidos
                </span>
                <span className="text-red-600 dark:text-red-400 font-semibold">
                  -{diffReport.removedCount} eliminados
                </span>
                <span className="text-amber-700 dark:text-amber-300 font-semibold">
                  ~{diffReport.modifiedCount} modificados
                </span>
                {diffReport.changedEntries.length > 0 && (
                  <div className="flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveChangeIdx((i) =>
                          (i - 1 + diffReport.changedEntries.length) %
                          diffReport.changedEntries.length
                        )
                      }
                      className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-white cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <span>
                      {activeChangeIdx + 1}/{diffReport.changedEntries.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveChangeIdx((i) => (i + 1) % diffReport.changedEntries.length)
                      }
                      className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-white cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (chosenVersion.screenplay) {
                      onRestoreVersion(chosenVersion.screenplay);
                      onClose();
                    }
                  }}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar versión</span>
                </button>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 min-h-0">
              {/* Left: Scene & Character Diff Summary */}
              <div className="border-r border-slate-200 dark:border-slate-800 p-4 overflow-y-auto space-y-4 text-xs">
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white">
                    Cambios por escena
                  </h4>
                  {diffReport.sceneSummaries.map((sc, i) => (
                    <div
                      key={`${sc.sceneHeading}-${i}`}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 p-2 space-y-0.5"
                    >
                      <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {sc.sceneHeading}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {sc.status === 'unchanged'
                          ? 'Sin cambios'
                          : `+${sc.addedBlocks} / -${sc.removedBlocks} / ~${sc.modifiedBlocks}`}
                      </div>
                    </div>
                  ))}
                </div>

                {diffReport.characterSummaries.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      Variación por personaje
                    </h4>
                    {diffReport.characterSummaries.slice(0, 12).map((ch) => (
                      <div
                        key={ch.characterName}
                        className="flex items-center justify-between tabular-nums"
                      >
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                          {ch.characterName}
                        </span>
                        <span
                          className={`font-semibold ${
                            ch.deltaInterventions > 0
                              ? 'text-emerald-600'
                              : ch.deltaInterventions < 0
                                ? 'text-red-600'
                                : 'text-slate-400'
                          }`}
                        >
                          {ch.deltaInterventions > 0
                            ? `+${ch.deltaInterventions}`
                            : ch.deltaInterventions}{' '}
                          ({ch.currentInterventions})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right: Block-by-block Diff */}
              <div className="lg:col-span-2 p-4 overflow-y-auto space-y-2 font-mono text-xs">
                {diffReport.entries.map((entry) => {
                  const isFocused = entry.id === activeChangeId;
                  const cls =
                    entry.kind === 'added'
                      ? 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-800'
                      : entry.kind === 'removed'
                        ? 'border-red-300 bg-red-50/70 dark:bg-red-950/30 dark:border-red-800'
                        : entry.kind === 'modified'
                          ? 'border-amber-300 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-800'
                          : 'border-slate-200/70 dark:border-slate-800/70 opacity-75';
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-lg border p-2.5 ${cls} ${
                        isFocused ? 'ring-2 ring-amber-500' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-sans font-semibold mb-1">
                        <span className="uppercase text-slate-600 dark:text-slate-300">
                          {entry.currentType || entry.baseType} ·{' '}
                          {entry.kind === 'added'
                            ? 'Añadido'
                            : entry.kind === 'removed'
                              ? 'Eliminado'
                              : entry.kind === 'modified'
                                ? 'Modificado'
                                : 'Sin cambio'}
                        </span>
                      </div>
                      {entry.baseText !== undefined && entry.kind !== 'added' && (
                        <div
                          className={
                            entry.kind === 'removed' || entry.kind === 'modified'
                              ? 'line-through text-red-700 dark:text-red-300'
                              : 'text-slate-800 dark:text-slate-200'
                          }
                        >
                          {entry.baseText || '(vacío)'}
                        </div>
                      )}
                      {entry.currentText !== undefined &&
                        (entry.kind === 'added' || entry.kind === 'modified') && (
                          <div className="text-emerald-800 dark:text-emerald-200 mt-1">
                            {entry.currentText || '(vacío)'}
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
