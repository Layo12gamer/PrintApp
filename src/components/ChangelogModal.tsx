import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Cpu,
  Layers,
  Search,
  Sparkles,
  Table2,
  Wrench,
  X,
} from 'lucide-react';
import {
  WIKI_MODULE_MATRIX,
  WIKI_RELEASES,
  type WikiChangeCategory,
  type WikiReleaseEntry,
} from '../lib/changelogWikiData';
import { LaycoCrownBadge, PrintAppBrandLogo } from './icons/PrintAppIcons';

interface ChangelogModalProps {
  onClose: () => void;
}

type CategoryFilter = 'all' | WikiChangeCategory;
type WikiTabMode = 'articles' | 'matrix';

const CATEGORY_LABELS: Record<WikiChangeCategory, string> = {
  added: 'Novedad',
  improved: 'Mejora',
  fixed: 'Corrección',
};

export const ChangelogModal: React.FC<ChangelogModalProps> = ({ onClose }) => {
  const [selectedVersion, setSelectedVersion] = useState<string>(
    WIKI_RELEASES[0].version
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [tabMode, setTabMode] = useState<WikiTabMode>('articles');

  const globalStats = useMemo(() => {
    let added = 0;
    let improved = 0;
    let fixed = 0;
    const modules = new Set<string>();
    for (const rel of WIKI_RELEASES) {
      for (const ch of rel.changes) {
        modules.add(ch.module);
        if (ch.category === 'added') added += 1;
        else if (ch.category === 'improved') improved += 1;
        else fixed += 1;
      }
    }
    return {
      releasesCount: WIKI_RELEASES.length,
      totalChanges: added + improved + fixed,
      added,
      improved,
      fixed,
      modulesCount: modules.size,
    };
  }, []);

  const filteredReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WIKI_RELEASES.filter((rel) => {
      const matchesCat =
        categoryFilter === 'all' ||
        rel.changes.some((c) => c.category === categoryFilter);
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        rel.version.toLowerCase().includes(q) ||
        rel.codename.toLowerCase().includes(q) ||
        rel.summary.toLowerCase().includes(q) ||
        rel.highlights.some((h) => h.toLowerCase().includes(q)) ||
        rel.changes.some(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.module.toLowerCase().includes(q) ||
            c.mechanism.toLowerCase().includes(q) ||
            c.impact.toLowerCase().includes(q)
        )
      );
    });
  }, [searchQuery, categoryFilter]);

  const activeRelease: WikiReleaseEntry = useMemo(() => {
    const found = filteredReleases.find((r) => r.version === selectedVersion);
    return found ?? filteredReleases[0] ?? WIKI_RELEASES[0];
  }, [filteredReleases, selectedVersion]);

  const activeReleaseFilteredChanges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeRelease.changes.filter((ch) => {
      if (categoryFilter !== 'all' && ch.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.module.toLowerCase().includes(q) ||
        ch.mechanism.toLowerCase().includes(q) ||
        ch.impact.toLowerCase().includes(q) ||
        activeRelease.version.toLowerCase().includes(q) ||
        activeRelease.codename.toLowerCase().includes(q)
      );
    });
  }, [activeRelease, categoryFilter, searchQuery]);

  const activeBreakdown = useMemo(() => {
    let added = 0;
    let improved = 0;
    let fixed = 0;
    const moduleMap = new Map<string, number>();
    for (const ch of activeRelease.changes) {
      if (ch.category === 'added') added += 1;
      else if (ch.category === 'improved') improved += 1;
      else fixed += 1;
      moduleMap.set(ch.module, (moduleMap.get(ch.module) ?? 0) + 1);
    }
    const total = Math.max(1, activeRelease.changes.length);
    return {
      added,
      improved,
      fixed,
      total: activeRelease.changes.length,
      addedPct: Math.round((added / total) * 100),
      improvedPct: Math.round((improved / total) * 100),
      fixedPct: Math.round((fixed / total) * 100),
      modules: Array.from(moduleMap.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [activeRelease]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-950 border border-[#EDE9FE] dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Wiki Header */}
        <header className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <PrintAppBrandLogo size={34} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5 whitespace-nowrap">
                  <BookOpen className="w-4 h-4 text-[#6D28D9] dark:text-violet-400" />
                  <span>Wiki de Versiones · Print App</span>
                </h2>
                <span className="text-xs font-mono font-semibold text-[#6D28D9] dark:text-violet-300 tabular-nums">
                  v5.5.0
                </span>
                <LaycoCrownBadge />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {globalStats.releasesCount} versiones documentadas · {globalStats.totalChanges} cambios registrados · {globalStats.modulesCount} módulos analizados
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setTabMode('articles')}
                className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  tabMode === 'articles'
                    ? 'bg-[#6D28D9] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Documentación</span>
              </button>
              <button
                type="button"
                onClick={() => setTabMode('matrix')}
                className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  tabMode === 'matrix'
                    ? 'bg-[#6D28D9] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Matriz comparativa</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar wiki"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Toolbar strip for search and filters */}
        {tabMode === 'articles' && (
          <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar función, módulo o mecanismo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  { id: 'all', label: 'Todos', count: globalStats.totalChanges },
                  { id: 'added', label: 'Novedades', count: globalStats.added },
                  { id: 'improved', label: 'Mejoras', count: globalStats.improved },
                  { id: 'fixed', label: 'Correcciones', count: globalStats.fixed },
                ] as const
              ).map((f) => {
                const active = categoryFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCategoryFilter(f.id)}
                    className={`h-7 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                      active
                        ? 'bg-[#EDE9FE] dark:bg-violet-950/70 text-[#6D28D9] dark:text-violet-200 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {f.label} ({f.count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Body */}
        {tabMode === 'articles' ? (
          <div className="flex-1 flex min-h-0">
            {/* Left Version Index Sidebar */}
            <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-[#FAF9FE]/60 dark:bg-slate-900/50 p-3 overflow-y-auto shrink-0 hidden md:flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Índice de versiones
                </p>
                {filteredReleases.length === 0 ? (
                  <p className="px-2 py-4 text-xs text-slate-500">
                    Sin coincidencias para tu búsqueda.
                  </p>
                ) : (
                  filteredReleases.map((rel) => {
                    const isSelected = activeRelease.version === rel.version;
                    return (
                      <button
                        key={rel.version}
                        type="button"
                        onClick={() => setSelectedVersion(rel.version)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-slate-800 border-[#C4B5FD] dark:border-violet-700 shadow-2xs'
                            : 'border-transparent hover:bg-white/70 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold font-mono tabular-nums ${
                              isSelected
                                ? 'text-[#6D28D9] dark:text-violet-300'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            v{rel.version}
                          </span>
                          <span className="text-[10px] text-slate-400 tabular-nums">
                            {rel.date}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate mt-0.5">
                          {rel.codename}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {rel.status} · {rel.changes.length} cambios
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Compact Wiki Ledger */}
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 text-[11px]">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Resumen histórico
                </p>
                <div className="space-y-1 text-slate-600 dark:text-slate-400 tabular-nums">
                  <div className="flex justify-between">
                    <span>Novedades</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {globalStats.added}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Mejoras</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {globalStats.improved}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Correcciones</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {globalStats.fixed}
                    </span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main Wiki Article Content */}
            <main className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-white dark:bg-slate-950">
              {/* Mobile version selector */}
              <div className="md:hidden">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Seleccionar versión
                </label>
                <select
                  value={activeRelease.version}
                  onChange={(e) => setSelectedVersion(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  {WIKI_RELEASES.map((rel) => (
                    <option key={rel.version} value={rel.version}>
                      v{rel.version} — {rel.codename} ({rel.date})
                    </option>
                  ))}
                </select>
              </div>

              {/* Article Hero */}
              <section className="pb-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-mono font-bold text-[#6D28D9] dark:text-violet-300">
                    Versión {activeRelease.version}
                  </span>
                  <span>·</span>
                  <span>{activeRelease.status}</span>
                  <span>·</span>
                  <span>{activeRelease.date}</span>
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {activeRelease.codename}
                </h1>

                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeRelease.summary}
                </p>

                {/* Computed Release Analytics Bar */}
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Composición de la versión</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                        {activeBreakdown.total} registros
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                      {activeBreakdown.addedPct > 0 && (
                        <div
                          style={{ width: `${activeBreakdown.addedPct}%` }}
                          className="bg-[#6D28D9]"
                          title={`Novedades: ${activeBreakdown.added}`}
                        />
                      )}
                      {activeBreakdown.improvedPct > 0 && (
                        <div
                          style={{ width: `${activeBreakdown.improvedPct}%` }}
                          className="bg-emerald-500"
                          title={`Mejoras: ${activeBreakdown.improved}`}
                        />
                      )}
                      {activeBreakdown.fixedPct > 0 && (
                        <div
                          style={{ width: `${activeBreakdown.fixedPct}%` }}
                          className="bg-amber-500"
                          title={`Correcciones: ${activeBreakdown.fixed}`}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                      <span>Novedades: {activeBreakdown.added}</span>
                      <span>·</span>
                      <span>Mejoras: {activeBreakdown.improved}</span>
                      <span>·</span>
                      <span>Correcciones: {activeBreakdown.fixed}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Módulos impactados</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                        {activeBreakdown.modules.length} áreas
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-700 dark:text-slate-300 tabular-nums">
                      {activeBreakdown.modules.map(([mod, count]) => (
                        <span key={mod}>
                          <strong className="font-semibold text-slate-900 dark:text-white">
                            {mod}
                          </strong>{' '}
                          ({count})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Highlights */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Puntos clave de esta entrega
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeRelease.highlights.map((hl) => (
                    <li
                      key={hl}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAF9FE]/50 dark:bg-slate-900/40 text-xs text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#6D28D9] dark:text-violet-400 shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Mechanism -> Impact Detailed Breakdown */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Análisis técnico: Mecanismo e Impacto</span>
                </h3>

                {activeReleaseFilteredChanges.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                    No hay elementos en esta versión para el filtro seleccionado.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeReleaseFilteredChanges.map((item) => (
                      <article
                        key={`${item.module}-${item.title}`}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </h4>
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                            {item.category === 'added' ? (
                              <Sparkles className="w-3.5 h-3.5 text-[#6D28D9] dark:text-violet-400" />
                            ) : item.category === 'improved' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Wrench className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            )}
                            <span>{CATEGORY_LABELS[item.category]}</span>
                            <span>·</span>
                            <span className="text-slate-700 dark:text-slate-300">
                              {item.module}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 block mb-0.5">
                              Mecanismo implementado
                            </span>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                              {item.mechanism}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 block mb-0.5">
                              Impacto en el flujo
                            </span>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                              {item.impact}
                            </p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Architecture Notes */}
              {activeRelease.architectureNotes.length > 0 && (
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <Cpu className="w-3.5 h-3.5 text-[#6D28D9] dark:text-violet-400" />
                    <span>Notas de arquitectura y compatibilidad</span>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-5">
                    {activeRelease.architectureNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </section>
              )}
            </main>
          </div>
        ) : (
          /* Module Comparison Matrix Tab */
          <div className="flex-1 overflow-auto p-5 sm:p-7 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Evolución histórica por módulo
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparativa técnica de capacidades desde Print App 3.0 hasta la versión actual 5.5.0.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF9FE] dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200">
                    <th className="py-3 px-4 font-semibold">Módulo</th>
                    <th className="py-3 px-4 font-mono">v3.0</th>
                    <th className="py-3 px-4 font-mono">v4.0</th>
                    <th className="py-3 px-4 font-mono">v4.5</th>
                    <th className="py-3 px-4 font-mono text-[#6D28D9] dark:text-violet-300">
                      v5.5.0 (Actual)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {WIKI_MODULE_MATRIX.map((row) => (
                    <tr
                      key={row.module}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {row.module}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {row.v30}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {row.v40}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {row.v45}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#5B21B6] dark:text-violet-300 bg-[#FAF9FE]/40 dark:bg-violet-950/15">
                        {row.v55}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between gap-3 shrink-0">
          <a
            href="https://github.com/Layo12gamer/PrintApp/releases"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-[#6D28D9] dark:text-violet-300 hover:underline"
          >
            Ver publicaciones en GitHub Releases
          </a>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
          >
            Cerrar Wiki
          </button>
        </footer>
      </div>
    </div>
  );
};
