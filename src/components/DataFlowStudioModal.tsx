import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  FileSpreadsheet,
  GitFork,
  Plus,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createDefaultDataFlowStore,
  getDependentsOf,
  getPreviousSlideIds,
  parseCsvToDataset,
  parseJsonToDataset,
  parseXlsxToDataset,
  resolveDataFlowForSlide,
} from '../lib/dataFlowEngine';
import {
  buildComparisonSlideFromDataset,
  computeDatasetDeltas,
} from '../lib/motionEcosystemEngine';
import type {
  DataFlowDataset,
  DataFlowScopeMode,
  DataFlowStore,
  DataFlowValueFormat,
  DataFlowVariable,
  PageDocument,
  PrintProject,
} from '../types/print';

interface DataFlowStudioModalProps {
  open: boolean;
  initialTab?: 'variables' | 'tables' | 'lab';
  project: PrintProject;
  activeSlideId: string;
  onClose: () => void;
  onUpdateStore: (nextStore: DataFlowStore) => void;
  onInsertComparisonSlide: (slide: PageDocument) => void;
  onToast?: (msg: string) => void;
}

export const DataFlowStudioModal: React.FC<DataFlowStudioModalProps> = ({
  open,
  initialTab = 'variables',
  project,
  activeSlideId,
  onClose,
  onUpdateStore,
  onInsertComparisonSlide,
  onToast,
}) => {
  const [tab, setTab] = useState<'variables' | 'tables' | 'lab'>(initialTab);
  const [selectedDsId, setSelectedDsId] = useState<string>('');
  const [selectedVarId, setSelectedVarId] = useState<string>('');
  const [labSlideA, setLabSlideA] = useState<string>('');
  const [labSlideB, setLabSlideB] = useState<string>('');
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const store: DataFlowStore = useMemo(
    () => project.presentationSettings?.dataFlow ?? createDefaultDataFlowStore(),
    [project.presentationSettings?.dataFlow]
  );

  const prevIds = useMemo(
    () => getPreviousSlideIds(project, activeSlideId),
    [project, activeSlideId]
  );
  const resolved = useMemo(
    () => resolveDataFlowForSlide(store, activeSlideId, prevIds),
    [store, activeSlideId, prevIds]
  );

  const activeDs: DataFlowDataset | undefined = useMemo(
    () => store.datasets.find((d) => d.id === selectedDsId) ?? store.datasets[0],
    [store.datasets, selectedDsId]
  );

  const inspectedVar: DataFlowVariable | undefined = useMemo(
    () => store.variables.find((v) => v.id === selectedVarId) ?? store.variables[0],
    [store.variables, selectedVarId]
  );

  const dependents = useMemo(
    () => (inspectedVar ? getDependentsOf(project, inspectedVar) : []),
    [project, inspectedVar]
  );

  const deltas = useMemo(() => {
    if (!activeDs) return [];
    return computeDatasetDeltas(activeDs, labSlideA || undefined, labSlideB || undefined);
  }, [activeDs, labSlideA, labSlideB]);

  if (!open) return null;

  const commit = (next: DataFlowStore) => onUpdateStore(next);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      let ds: DataFlowDataset;
      if (/\.xlsx$/i.test(file.name)) {
        ds = await parseXlsxToDataset(file);
      } else if (/\.json$/i.test(file.name)) {
        ds = parseJsonToDataset(file.name, await file.text());
      } else {
        ds = parseCsvToDataset(file.name, await file.text());
      }
      commit({ ...store, datasets: [...store.datasets, ds] });
      setSelectedDsId(ds.id);
      setTab('tables');
      onToast?.(`Tabla «${ds.name}» importada (${ds.rows.length} filas).`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'No se pudo importar el archivo.');
    }
  };

  const addVariable = () => {
    const idx = store.variables.length + 1;
    const v: DataFlowVariable = {
      id: `var-${crypto.randomUUID().slice(0, 8)}`,
      name: `Variable${idx}`,
      value: 0,
      formula: '',
      scope: 'global',
      format: 'number',
      updatedAt: Date.now(),
    };
    commit({ ...store, variables: [...store.variables, v] });
    setSelectedVarId(v.id);
  };

  const updateVariable = (id: string, patch: Partial<DataFlowVariable>) => {
    commit({
      ...store,
      variables: store.variables.map((v) =>
        v.id === id ? { ...v, ...patch, updatedAt: Date.now() } : v
      ),
    });
  };

  const deleteVariable = (id: string) => {
    commit({ ...store, variables: store.variables.filter((v) => v.id !== id) });
  };

  const updateCell = (dsId: string, rowId: string, colId: string, raw: string) => {
    const num = Number(raw.replace(',', '.'));
    const value = raw.trim() !== '' && Number.isFinite(num) ? num : raw;
    commit({
      ...store,
      datasets: store.datasets.map((ds) =>
        ds.id !== dsId
          ? ds
          : {
              ...ds,
              updatedAt: Date.now(),
              rows: ds.rows.map((r) =>
                r.id !== rowId ? r : { ...r, cells: { ...r.cells, [colId]: value } }
              ),
            }
      ),
    });
  };

  const addRow = (dsId: string) => {
    commit({
      ...store,
      datasets: store.datasets.map((ds) => {
        if (ds.id !== dsId) return ds;
        const cells: Record<string, number | string> = {};
        ds.columns.forEach((c) => (cells[c.id] = 0));
        return {
          ...ds,
          updatedAt: Date.now(),
          rows: [...ds.rows, { id: `r-${crypto.randomUUID().slice(0, 6)}`, label: `Fila ${ds.rows.length + 1}`, cells }],
        };
      }),
    });
  };

  const addColumn = (dsId: string) => {
    commit({
      ...store,
      datasets: store.datasets.map((ds) => {
        if (ds.id !== dsId) return ds;
        const newCol = {
          id: `c-${crypto.randomUUID().slice(0, 6)}`,
          name: `Serie${ds.columns.length + 1}`,
          format: 'number' as DataFlowValueFormat,
        };
        return {
          ...ds,
          updatedAt: Date.now(),
          columns: [...ds.columns, newCol],
          rows: ds.rows.map((r) => ({ ...r, cells: { ...r.cells, [newCol.id]: 0 } })),
        };
      }),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl h-[84vh] rounded-2xl bg-white dark:bg-[#0D0E14] border border-slate-200 dark:border-[#262738] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#222334] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                DataFlow &amp; Visual Data Lab
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Variables, fórmulas inteligentes, tablas conectadas y comparativas entre diapositivas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#2B2D40] bg-white dark:bg-[#151621] hover:bg-slate-50 dark:hover:bg-[#1E2030] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              Importar CSV / XLSX / JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1E2030] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Circular Dependency / Import Errors */}
        {(resolved.circularErrors.length > 0 || importError) && (
          <div className="px-5 py-2 bg-amber-50 dark:bg-amber-950/35 border-b border-amber-200 dark:border-amber-800/60 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 shrink-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{importError || resolved.circularErrors.join(' · ')}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="px-5 pt-2.5 border-b border-slate-200 dark:border-[#222334] flex items-center gap-1 shrink-0">
          {[
            { id: 'variables', label: 'Variables y Fórmulas', icon: GitFork },
            { id: 'tables', label: 'Tablas y Datasets', icon: Table2 },
            { id: 'lab', label: 'Visual Data Lab', icon: FileSpreadsheet },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {tab === 'variables' && (
            <>
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Usa fórmulas como <code className="font-mono text-blue-600">=SUM(Ventas.Ingresos)</code>,{' '}
                    <code className="font-mono text-blue-600">=Ingresos-Gastos</code> o inserta{' '}
                    <code className="font-mono text-blue-600">{`{{Beneficio}}`}</code> en cualquier texto.
                  </p>
                  <button
                    type="button"
                    onClick={addVariable}
                    className="h-7 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Nueva variable
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-[#252638] rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-[#13141E] text-slate-500 dark:text-zinc-400 text-[10.5px] uppercase tracking-wider">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold">Nombre</th>
                        <th className="text-left px-3 py-2 font-semibold">Fórmula / Valor</th>
                        <th className="text-left px-3 py-2 font-semibold">Resultado</th>
                        <th className="text-left px-3 py-2 font-semibold">Estado</th>
                        <th className="text-left px-3 py-2 font-semibold">Formato</th>
                        <th className="w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#1F202F]">
                      {store.variables.map((v) => {
                        const res = resolved.variablesById[v.id];
                        const isSel = inspectedVar?.id === v.id;
                        return (
                          <tr
                            key={v.id}
                            onClick={() => setSelectedVarId(v.id)}
                            className={`cursor-pointer transition-colors ${
                              isSel
                                ? 'bg-blue-50/70 dark:bg-blue-950/25'
                                : 'hover:bg-slate-50/80 dark:hover:bg-[#141520]'
                            }`}
                          >
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={v.name}
                                onChange={(e) => updateVariable(v.id, { name: e.target.value })}
                                className="w-28 bg-transparent font-mono font-semibold text-slate-900 dark:text-white focus:outline-none border-b border-transparent focus:border-blue-500"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={v.formula && v.formula.length > 0 ? v.formula : String(v.value)}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw.trim().startsWith('=')) {
                                    updateVariable(v.id, { formula: raw, scope: 'formula' });
                                  } else {
                                    const n = Number(raw.replace(',', '.'));
                                    updateVariable(v.id, {
                                      formula: '',
                                      value: raw.trim() !== '' && Number.isFinite(n) ? n : raw,
                                    });
                                  }
                                }}
                                placeholder="42 o =SUM(Tabla.Col)"
                                className="w-full min-w-[160px] h-7 px-2 rounded bg-white dark:bg-[#191A27] border border-slate-200 dark:border-[#2C2E42] font-mono text-[11px]"
                              />
                            </td>
                            <td className="px-3 py-2 font-mono tabular-nums font-bold">
                              {res?.error ? (
                                <span className="text-red-500" title={res.error}>
                                  {res.formatted}
                                </span>
                              ) : (
                                <span className="text-emerald-700 dark:text-emerald-400">
                                  {res?.formatted ?? String(v.value)}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={v.scope}
                                onChange={(e) =>
                                  updateVariable(v.id, { scope: e.target.value as DataFlowScopeMode })
                                }
                                className="h-7 px-1.5 rounded border border-slate-200 dark:border-[#2C2E42] bg-white dark:bg-[#191A27] text-[10.5px]"
                              >
                                <option value="global">Global</option>
                                <option value="formula">Calculado</option>
                                <option value="keep-last">Último valor</option>
                                <option value="slide-override">Por diapositiva</option>
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={v.format}
                                onChange={(e) =>
                                  updateVariable(v.id, { format: e.target.value as DataFlowValueFormat })
                                }
                                className="h-7 px-1.5 rounded border border-slate-200 dark:border-[#2C2E42] bg-white dark:bg-[#191A27] text-[10.5px]"
                              >
                                <option value="number">Número</option>
                                <option value="currency">Moneda</option>
                                <option value="percent">Porcentaje</option>
                                <option value="date">Fecha</option>
                                <option value="text">Texto</option>
                              </select>
                            </td>
                            <td className="px-2 py-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteVariable(v.id);
                                }}
                                className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Dependency Inspector */}
              <aside className="w-[260px] border-l border-slate-200 dark:border-[#222334] bg-slate-50/70 dark:bg-[#0A0B10] p-4 overflow-y-auto shrink-0 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Inspector de dependencias
                </div>
                {inspectedVar ? (
                  <>
                    <div className="space-y-1">
                      <div className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                        {inspectedVar.name}
                      </div>
                      <div className="text-lg font-mono font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                        {resolved.variablesById[inspectedVar.id]?.formatted}
                      </div>
                      {resolved.variablesById[inspectedVar.id]?.error && (
                        <div className="text-[11px] text-red-600 dark:text-red-400 font-medium">
                          {resolved.variablesById[inspectedVar.id].error}
                        </div>
                      )}
                    </div>

                    {inspectedVar.scope !== 'global' && (
                      <div className="space-y-1.5 border-t border-slate-200/80 dark:border-[#1E2030] pt-3">
                        <label className="text-[10.5px] font-semibold text-slate-600 dark:text-zinc-300">
                          Sobrescribir en esta diapositiva
                        </label>
                        <input
                          type="text"
                          value={inspectedVar.slideOverrides?.[activeSlideId] ?? ''}
                          placeholder="Usa valor global/fórmula"
                          onChange={(e) => {
                            const raw = e.target.value;
                            const nextOv = { ...(inspectedVar.slideOverrides ?? {}) };
                            if (raw.trim() === '') {
                              delete nextOv[activeSlideId];
                            } else {
                              const n = Number(raw.replace(',', '.'));
                              nextOv[activeSlideId] = Number.isFinite(n) ? n : raw;
                            }
                            updateVariable(inspectedVar.id, { slideOverrides: nextOv });
                          }}
                          className="w-full h-7 px-2 rounded border border-slate-200 dark:border-[#2C2E42] bg-white dark:bg-[#161722] text-xs font-mono"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5 border-t border-slate-200/80 dark:border-[#1E2030] pt-3">
                      <div className="text-[10.5px] font-semibold text-slate-600 dark:text-zinc-300">
                        Depende de:
                      </div>
                      {(resolved.variablesById[inspectedVar.id]?.dependencies ?? []).length === 0 ? (
                        <div className="text-[11px] text-slate-400">Sin referencias externas</div>
                      ) : (
                        <ul className="space-y-1">
                          {resolved.variablesById[inspectedVar.id].dependencies.map((d) => (
                            <li key={d} className="text-[11px] font-mono text-slate-700 dark:text-zinc-300">
                              → {d}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="space-y-1.5 border-t border-slate-200/80 dark:border-[#1E2030] pt-3">
                      <div className="text-[10.5px] font-semibold text-slate-600 dark:text-zinc-300">
                        Usado por ({dependents.length}):
                      </div>
                      {dependents.length === 0 ? (
                        <div className="text-[11px] text-slate-400">Ningún elemento vinculado todavía</div>
                      ) : (
                        <ul className="space-y-1">
                          {dependents.map((dep, i) => (
                            <li key={i} className="text-[11px] text-slate-700 dark:text-zinc-300">
                              • <strong>{dep.label}</strong>
                              {dep.slideTitle ? ` (${dep.slideTitle})` : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">Selecciona una variable para inspeccionar.</p>
                )}
              </aside>
            </>
          )}

          {tab === 'tables' && (
            <div className="flex-1 flex min-w-0 overflow-hidden">
              <div className="w-[210px] border-r border-slate-200 dark:border-[#222334] p-3 space-y-2 overflow-y-auto shrink-0">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    Datasets
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const ds: DataFlowDataset = {
                        id: `ds-${crypto.randomUUID().slice(0, 6)}`,
                        name: `Tabla${store.datasets.length + 1}`,
                        updatedAt: Date.now(),
                        columns: [{ id: 'c1', name: 'Valor', format: 'number' }],
                        rows: [
                          { id: 'r1', label: 'A', cells: { c1: 10 } },
                          { id: 'r2', label: 'B', cells: { c1: 25 } },
                        ],
                      };
                      commit({ ...store, datasets: [...store.datasets, ds] });
                      setSelectedDsId(ds.id);
                    }}
                    className="text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 p-1 rounded cursor-pointer"
                    title="Nueva tabla"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                {store.datasets.map((ds) => (
                  <button
                    key={ds.id}
                    type="button"
                    onClick={() => setSelectedDsId(ds.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                      activeDs?.id === ds.id
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-[#171824] text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    <div className="truncate">{ds.name}</div>
                    <div className="text-[10px] text-slate-400">
                      {ds.rows.length} filas · {ds.columns.length} series
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex-1 p-5 overflow-auto space-y-3">
                {activeDs ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={activeDs.name}
                        onChange={(e) =>
                          commit({
                            ...store,
                            datasets: store.datasets.map((d) =>
                              d.id === activeDs.id ? { ...d, name: e.target.value } : d
                            ),
                          })
                        }
                        className="text-sm font-bold bg-transparent text-slate-900 dark:text-white border-b border-transparent focus:border-blue-500 focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => addRow(activeDs.id)}
                          className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-[#181926] cursor-pointer"
                        >
                          + Fila
                        </button>
                        <button
                          type="button"
                          onClick={() => addColumn(activeDs.id)}
                          className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-[#181926] cursor-pointer"
                        >
                          + Serie
                        </button>
                      </div>
                    </div>

                    <div className="border border-slate-200 dark:border-[#252638] rounded-xl overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-[#13141E]">
                          <tr>
                            <th className="text-left px-3 py-2 font-semibold text-slate-500">Categoría</th>
                            {activeDs.columns.map((col) => (
                              <th key={col.id} className="text-left px-3 py-2">
                                <input
                                  type="text"
                                  value={col.name}
                                  onChange={(e) =>
                                    commit({
                                      ...store,
                                      datasets: store.datasets.map((d) =>
                                        d.id !== activeDs.id
                                          ? d
                                          : {
                                              ...d,
                                              columns: d.columns.map((c) =>
                                                c.id === col.id ? { ...c, name: e.target.value } : c
                                              ),
                                            }
                                      ),
                                    })
                                  }
                                  className="w-28 bg-transparent font-semibold text-slate-800 dark:text-zinc-200 focus:outline-none border-b border-transparent focus:border-blue-500"
                                />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#1F202F]">
                          {activeDs.rows.map((r) => (
                            <tr key={r.id}>
                              <td className="px-3 py-1.5">
                                <input
                                  type="text"
                                  value={r.label}
                                  onChange={(e) =>
                                    commit({
                                      ...store,
                                      datasets: store.datasets.map((d) =>
                                        d.id !== activeDs.id
                                          ? d
                                          : {
                                              ...d,
                                              rows: d.rows.map((rw) =>
                                                rw.id === r.id ? { ...rw, label: e.target.value } : rw
                                              ),
                                            }
                                      ),
                                    })
                                  }
                                  className="w-28 bg-transparent font-medium text-slate-800 dark:text-zinc-200 focus:outline-none"
                                />
                              </td>
                              {activeDs.columns.map((col) => (
                                <td key={col.id} className="px-3 py-1.5">
                                  <input
                                    type="text"
                                    value={String(r.cells[col.id] ?? '')}
                                    onChange={(e) => updateCell(activeDs.id, r.id, col.id, e.target.value)}
                                    className="w-28 h-7 px-2 rounded bg-white dark:bg-[#191A27] border border-slate-200 dark:border-[#2C2E42] font-mono tabular-nums text-[11px]"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">Importa un archivo CSV/XLSX/JSON o crea una tabla.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'lab' && (
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3 bg-slate-50 dark:bg-[#12131C] p-4 rounded-xl border border-slate-200 dark:border-[#252638]">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="space-y-1">
                    <label className="text-[10.5px] font-semibold text-slate-500">Dataset</label>
                    <select
                      value={activeDs?.id ?? ''}
                      onChange={(e) => setSelectedDsId(e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] bg-white dark:bg-[#181A27] text-xs"
                    >
                      {store.datasets.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10.5px] font-semibold text-slate-500">Estado A (Base)</label>
                    <select
                      value={labSlideA}
                      onChange={(e) => setLabSlideA(e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] bg-white dark:bg-[#181A27] text-xs"
                    >
                      <option value="">Serie 1 (Base)</option>
                      {project.pages.map((p, i) => (
                        <option key={p.id} value={p.id}>
                          Diapositiva {i + 1}: {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10.5px] font-semibold text-slate-500">Estado B (Comparado)</label>
                    <select
                      value={labSlideB}
                      onChange={(e) => setLabSlideB(e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2C2E42] bg-white dark:bg-[#181A27] text-xs"
                    >
                      <option value="">Serie 2 (Actual)</option>
                      {project.pages.map((p, i) => (
                        <option key={p.id} value={p.id}>
                          Diapositiva {i + 1}: {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {activeDs && (
                  <button
                    type="button"
                    onClick={() => {
                      const slide = buildComparisonSlideFromDataset(
                        project,
                        activeDs,
                        labSlideA || undefined,
                        labSlideB || undefined
                      );
                      onInsertComparisonSlide(slide);
                      onToast?.(`Diapositiva comparativa creada desde «${activeDs.name}».`);
                      onClose();
                    }}
                    className="h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generar diapositiva comparativa
                  </button>
                )}
              </div>

              {deltas.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {deltas.map((d) => {
                    const positive = d.diff >= 0;
                    return (
                      <div
                        key={d.label}
                        className="rounded-xl border border-slate-200 dark:border-[#252638] bg-white dark:bg-[#12131C] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-100">
                            {d.label}
                          </span>
                          <span
                            className={`text-[11px] font-mono font-bold inline-flex items-center gap-0.5 tabular-nums ${
                              positive
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {positive ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            )}
                            {positive ? '+' : ''}
                            {d.pctChange.toFixed(1)}%
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {d.prevVal.toLocaleString('es-ES')} → {d.currVal.toLocaleString('es-ES')}
                        </div>
                        <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                          Δ {positive ? '+' : ''}
                          {d.diff.toLocaleString('es-ES')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
