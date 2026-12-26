import JSZip from 'jszip';
import type {
  DataFlowDataset,
  DataFlowStore,
  DataFlowValueFormat,
  DataFlowVariable,
  PageChartElement,
  PrintProject,
} from '../types/print';

export interface ResolvedVariableResult {
  id: string;
  name: string;
  value: number | string;
  numericValue: number | null;
  formatted: string;
  formula?: string;
  scope: DataFlowVariable['scope'];
  dependencies: string[];
  error?: string;
  isOverriddenOnSlide?: boolean;
}

export interface DataFlowEvaluationResult {
  variablesById: Record<string, ResolvedVariableResult>;
  variablesByName: Record<string, ResolvedVariableResult>;
  circularErrors: string[];
  evaluationOrder: string[];
}

export function createDefaultDataFlowStore(): DataFlowStore {
  const now = Date.now();
  return {
    autoUpdate: true,
    datasets: [
      {
        id: 'ds-ventas-q',
        name: 'Ventas',
        updatedAt: now,
        columns: [
          { id: 'c-ingresos', name: 'Ingresos', format: 'currency' },
          { id: 'c-gastos', name: 'Gastos', format: 'currency' },
        ],
        rows: [
          { id: 'r1', label: 'Q1', cells: { 'c-ingresos': 42000, 'c-gastos': 28000 } },
          { id: 'r2', label: 'Q2', cells: { 'c-ingresos': 58000, 'c-gastos': 31000 } },
          { id: 'r3', label: 'Q3', cells: { 'c-ingresos': 74000, 'c-gastos': 36000 } },
          { id: 'r4', label: 'Q4', cells: { 'c-ingresos': 96000, 'c-gastos': 41000 } },
        ],
      },
    ],
    variables: [
      {
        id: 'var-ingresos',
        name: 'Ingresos',
        value: 270000,
        formula: '=SUM(Ventas.Ingresos)',
        scope: 'formula',
        format: 'currency',
        description: 'Total de ingresos del periodo',
        updatedAt: now,
      },
      {
        id: 'var-gastos',
        name: 'Gastos',
        value: 136000,
        formula: '=SUM(Ventas.Gastos)',
        scope: 'formula',
        format: 'currency',
        description: 'Total de gastos operativos',
        updatedAt: now,
      },
      {
        id: 'var-beneficio',
        name: 'Beneficio',
        value: 134000,
        formula: '=Ingresos - Gastos',
        scope: 'formula',
        format: 'currency',
        description: 'Margen neto calculado',
        updatedAt: now,
      },
      {
        id: 'var-margen',
        name: 'Margen',
        value: 49.6,
        formula: '=ROUND((Beneficio / Ingresos) * 100, 1)',
        scope: 'formula',
        format: 'percent',
        description: 'Rentabilidad porcentual',
        updatedAt: now,
      },
    ],
  };
}

export function formatDataFlowValue(
  value: number | string,
  format: DataFlowValueFormat = 'number'
): string {
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || value.trim() === '') return value;
    value = parsed;
  }
  if (!Number.isFinite(value)) return String(value);
  switch (format) {
    case 'currency':
      return `$${value.toLocaleString('es-ES', { maximumFractionDigits: 2 })}`;
    case 'percent':
      return `${value.toLocaleString('es-ES', { maximumFractionDigits: 2 })}%`;
    case 'number':
      return value.toLocaleString('es-ES', { maximumFractionDigits: 2 });
    case 'date':
    case 'text':
    default:
      return String(value);
  }
}

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase();
}

function toNumberArray(val: unknown): number[] {
  if (Array.isArray(val)) {
    return val.map((item) => Number(item)).filter((n) => Number.isFinite(n));
  }
  const n = Number(val);
  return Number.isFinite(n) ? [n] : [];
}

function toNumber(val: unknown): number {
  if (Array.isArray(val)) {
    return val.reduce((acc, item) => acc + toNumber(item), 0);
  }
  if (typeof val === 'boolean') return val ? 1 : 0;
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

// ── Safe Recursive-Descent Formula Parser (NO eval / NO new Function) ────────

type Token =
  | { type: 'num'; value: number }
  | { type: 'str'; value: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const src = expr.trim().replace(/^=/, '');
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',' || ch === ';') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let str = '';
      while (j < src.length && src[j] !== quote) {
        str += src[j];
        j++;
      }
      tokens.push({ type: 'str', value: str });
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      tokens.push({ type: 'num', value: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '>=' || two === '<=' || two === '==' || two === '!=' || two === '<>') {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if ('+-*/^><='.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (/[A-Za-zÀ-ÿ_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[A-Za-zÀ-ÿ0-9_.]/.test(src[j])) j++;
      tokens.push({ type: 'ident', value: src.slice(i, j) });
      i = j;
      continue;
    }
    throw new Error(`Carácter no reconocido en fórmula: "${ch}"`);
  }
  return tokens;
}

export function extractFormulaDependencies(formula?: string): string[] {
  if (!formula || !formula.trim().startsWith('=')) return [];
  try {
    const tokens = tokenize(formula);
    const deps = new Set<string>();
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.type === 'ident') {
        const next = tokens[i + 1];
        const isFnCall = next?.type === 'paren' && next.value === '(';
        if (!isFnCall) {
          deps.add(tok.value);
        }
      }
    }
    return Array.from(deps);
  } catch {
    return [];
  }
}

export function evaluateFormulaExpression(
  formula: string,
  lookupRef: (ref: string) => number | string | number[]
): number | string {
  const tokens = tokenize(formula);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseComparison = (): unknown => {
    let left = parseAddSub();
    while (peek()?.type === 'op' && ['>', '<', '>=', '<=', '==', '=', '!=', '<>'].includes((peek() as { value: string }).value)) {
      const op = (consume() as { value: string }).value;
      const right = parseAddSub();
      const ln = typeof left === 'string' && isNaN(Number(left)) ? left : toNumber(left);
      const rn = typeof right === 'string' && isNaN(Number(right)) ? right : toNumber(right);
      if (op === '>') left = Number(ln) > Number(rn) ? 1 : 0;
      else if (op === '<') left = Number(ln) < Number(rn) ? 1 : 0;
      else if (op === '>=') left = Number(ln) >= Number(rn) ? 1 : 0;
      else if (op === '<=') left = Number(ln) <= Number(rn) ? 1 : 0;
      else if (op === '==' || op === '=') left = ln === rn ? 1 : 0;
      else left = ln !== rn ? 1 : 0;
    }
    return left;
  };

  const parseAddSub = (): unknown => {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && ['+', '-'].includes((peek() as { value: string }).value)) {
      const op = (consume() as { value: string }).value;
      const right = parseMulDiv();
      left = op === '+' ? toNumber(left) + toNumber(right) : toNumber(left) - toNumber(right);
    }
    return left;
  };

  const parseMulDiv = (): unknown => {
    let left = parsePower();
    while (peek()?.type === 'op' && ['*', '/'].includes((peek() as { value: string }).value)) {
      const op = (consume() as { value: string }).value;
      const right = parsePower();
      if (op === '*') {
        left = toNumber(left) * toNumber(right);
      } else {
        const denom = toNumber(right);
        if (denom === 0) throw new Error('División entre cero');
        left = toNumber(left) / denom;
      }
    }
    return left;
  };

  const parsePower = (): unknown => {
    let left = parseUnary();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const right = parsePower();
      left = Math.pow(toNumber(left), toNumber(right));
    }
    return left;
  };

  const parseUnary = (): unknown => {
    const tok = peek();
    if (tok?.type === 'op' && (tok.value === '-' || tok.value === '+')) {
      consume();
      const val = parseUnary();
      return tok.value === '-' ? -toNumber(val) : toNumber(val);
    }
    return parsePrimary();
  };

  const callFunction = (name: string, args: unknown[]): unknown => {
    const fn = name.toUpperCase();
    const flatNums = () => args.flatMap((a) => toNumberArray(a));
    switch (fn) {
      case 'SUM':
      case 'SUMA':
        return flatNums().reduce((a, b) => a + b, 0);
      case 'AVERAGE':
      case 'AVG':
      case 'PROMEDIO': {
        const nums = flatNums();
        return nums.length === 0 ? 0 : nums.reduce((a, b) => a + b, 0) / nums.length;
      }
      case 'MIN': {
        const nums = flatNums();
        return nums.length === 0 ? 0 : Math.min(...nums);
      }
      case 'MAX': {
        const nums = flatNums();
        return nums.length === 0 ? 0 : Math.max(...nums);
      }
      case 'COUNT':
      case 'CONTAR':
        return flatNums().length;
      case 'ROUND':
      case 'REDONDEAR': {
        const n = toNumber(args[0]);
        const dec = Math.max(0, Math.min(6, Math.round(toNumber(args[1] ?? 0))));
        const factor = Math.pow(10, dec);
        return Math.round(n * factor) / factor;
      }
      case 'ABS':
        return Math.abs(toNumber(args[0]));
      case 'IF':
      case 'SI': {
        const cond = args[0];
        const truthy = typeof cond === 'string' ? cond.length > 0 && cond !== '0' : toNumber(cond) !== 0;
        return truthy ? (args[1] ?? 0) : (args[2] ?? 0);
      }
      default:
        throw new Error(`Función desconocida: ${name}()`);
    }
  };

  const parsePrimary = (): unknown => {
    const tok = peek();
    if (!tok) throw new Error('Expresión incompleta');
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'str') {
      consume();
      return tok.value;
    }
    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const val = parseComparison();
      if (peek()?.type !== 'paren' || (peek() as { value: string }).value !== ')') {
        throw new Error('Falta paréntesis de cierre ")"');
      }
      consume();
      return val;
    }
    if (tok.type === 'ident') {
      consume();
      if (peek()?.type === 'paren' && (peek() as { value: string }).value === '(') {
        consume();
        const args: unknown[] = [];
        if (!(peek()?.type === 'paren' && (peek() as { value: string }).value === ')')) {
          args.push(parseComparison());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseComparison());
          }
        }
        if (peek()?.type !== 'paren' || (peek() as { value: string }).value !== ')') {
          throw new Error(`Falta ")" en ${tok.value}()`);
        }
        consume();
        return callFunction(tok.value, args);
      }
      return lookupRef(tok.value);
    }
    throw new Error('Token inesperado en fórmula');
  };

  const out = parseComparison();
  if (pos < tokens.length) {
    throw new Error('Sintaxis extra al final de la fórmula');
  }
  if (Array.isArray(out)) return out.reduce((a, b) => a + b, 0);
  if (typeof out === 'number') return Number.isFinite(out) ? out : 0;
  return String(out);
}

/**
 * Resolves a DataFlow store for a given slide (including cross-slide temporal overrides,
 * dataset column lookups, dependency graph topological order, and circular dependency detection).
 */
export function resolveDataFlowForSlide(
  store: DataFlowStore | undefined,
  slideId?: string,
  previousSlideIds: string[] = []
): DataFlowEvaluationResult {
  const variablesById: Record<string, ResolvedVariableResult> = {};
  const variablesByName: Record<string, ResolvedVariableResult> = {};
  const circularErrors: string[] = [];
  const evaluationOrder: string[] = [];

  if (!store) {
    return { variablesById, variablesByName, circularErrors, evaluationOrder };
  }

  const varByNormName = new Map<string, DataFlowVariable>();
  for (const v of store.variables) {
    varByNormName.set(normalizeKey(v.name), v);
  }

  const resolveDatasetRef = (ref: string): number[] | null => {
    const parts = ref.split('.');
    if (parts.length !== 2) return null;
    const ds = store.datasets.find((d) => normalizeKey(d.name) === normalizeKey(parts[0]));
    if (!ds) return null;
    const col = ds.columns.find((c) => normalizeKey(c.name) === normalizeKey(parts[1]));
    if (!col) return null;
    return ds.rows.map((r) => {
      const ov = slideId ? r.slideOverrides?.[slideId]?.[col.id] : undefined;
      const raw = ov !== undefined ? ov : r.cells[col.id];
      const n = Number(raw);
      return Number.isFinite(n) ? n : 0;
    });
  };

  const state = new Map<string, 'visiting' | 'done'>();

  const resolveVar = (v: DataFlowVariable): ResolvedVariableResult => {
    const existing = variablesById[v.id];
    if (existing) return existing;

    if (state.get(v.id) === 'visiting') {
      const msg = `Dependencia circular detectada en "${v.name}"`;
      if (!circularErrors.includes(msg)) circularErrors.push(msg);
      const errRes: ResolvedVariableResult = {
        id: v.id,
        name: v.name,
        value: '#CICLO',
        numericValue: null,
        formatted: '#CICLO',
        formula: v.formula,
        scope: v.scope,
        dependencies: extractFormulaDependencies(v.formula),
        error: msg,
      };
      variablesById[v.id] = errRes;
      variablesByName[normalizeKey(v.name)] = errRes;
      return errRes;
    }

    state.set(v.id, 'visiting');

    // Check temporal slide override first (except global locked)
    let rawVal: number | string = v.value;
    let isOverriddenOnSlide = false;
    if (slideId && v.slideOverrides && v.slideOverrides[slideId] !== undefined && v.scope !== 'global') {
      rawVal = v.slideOverrides[slideId];
      isOverriddenOnSlide = true;
    } else if (v.scope === 'keep-last' && previousSlideIds.length > 0 && v.slideOverrides) {
      for (let i = previousSlideIds.length - 1; i >= 0; i--) {
        const pid = previousSlideIds[i];
        if (v.slideOverrides[pid] !== undefined) {
          rawVal = v.slideOverrides[pid];
          break;
        }
      }
    }

    const deps = extractFormulaDependencies(v.formula);
    let error: string | undefined;

    if (!isOverriddenOnSlide && v.formula && v.formula.trim().startsWith('=')) {
      try {
        rawVal = evaluateFormulaExpression(v.formula, (ref) => {
          const dsVals = resolveDatasetRef(ref);
          if (dsVals !== null) return dsVals;
          const targetVar = varByNormName.get(normalizeKey(ref));
          if (!targetVar) throw new Error(`Referencia no encontrada: "${ref}"`);
          const resolved = resolveVar(targetVar);
          if (resolved.error) throw new Error(resolved.error);
          return resolved.numericValue ?? resolved.value;
        });
      } catch (err) {
        error = err instanceof Error ? err.message : 'Error de fórmula';
      }
    }

    state.set(v.id, 'done');
    evaluationOrder.push(v.id);

    const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
    const numericValue = Number.isFinite(num) && String(rawVal).trim() !== '' ? num : null;

    const result: ResolvedVariableResult = {
      id: v.id,
      name: v.name,
      value: error ? '#ERROR' : rawVal,
      numericValue: error ? null : numericValue,
      formatted: error ? `#ERROR` : formatDataFlowValue(rawVal, v.format),
      formula: v.formula,
      scope: v.scope,
      dependencies: deps,
      error,
      isOverriddenOnSlide,
    };

    variablesById[v.id] = result;
    variablesByName[normalizeKey(v.name)] = result;
    return result;
  };

  for (const v of store.variables) {
    resolveVar(v);
  }

  return { variablesById, variablesByName, circularErrors, evaluationOrder };
}

/** Finds every element & variable that depends on a given variable name or id. */
export function getDependentsOf(
  project: PrintProject,
  variable: DataFlowVariable
): Array<{ kind: 'variable' | 'element'; label: string; slideTitle?: string }> {
  const out: Array<{ kind: 'variable' | 'element'; label: string; slideTitle?: string }> = [];
  const norm = normalizeKey(variable.name);
  const store = project.presentationSettings?.dataFlow;
  if (store) {
    for (const v of store.variables) {
      if (v.id === variable.id) continue;
      const deps = extractFormulaDependencies(v.formula);
      if (deps.some((d) => normalizeKey(d) === norm)) {
        out.push({ kind: 'variable', label: v.name });
      }
    }
  }
  for (const page of project.pages) {
    for (const el of page.elements) {
      const boundVar =
        el.dataFlowBinding?.variableId === variable.id ||
        el.dataMotion?.variableId === variable.id ||
        el.smartCallout?.variableId === variable.id ||
        (el.dataFlowBinding?.textTemplate?.toLowerCase().includes(`{{${norm}}}`) ?? false);
      if (boundVar) {
        out.push({ kind: 'element', label: el.name, slideTitle: page.title });
      }
    }
  }
  return out;
}

/** Substitutes `{{VariableName}}` tokens inside text HTML safely. */
export function resolveDataFlowTemplateText(
  text: string,
  resolved: DataFlowEvaluationResult
): string {
  return text.replace(/\{\{\s*([A-Za-zÀ-ÿ0-9_]+)\s*\}\}/g, (match, name) => {
    const found = resolved.variablesByName[normalizeKey(name)];
    return found ? found.formatted : match;
  });
}

/** Applies a bound DataFlow dataset directly onto a chart element (preserving colors & styling). */
export function applyDataFlowToChart(
  chart: PageChartElement,
  store: DataFlowStore | undefined,
  slideId?: string
): PageChartElement {
  if (!chart.dataFlowBinding?.enabled || !chart.dataFlowBinding.datasetId || !store) {
    return chart;
  }
  const ds = store.datasets.find((d) => d.id === chart.dataFlowBinding?.datasetId);
  if (!ds || ds.columns.length === 0 || ds.rows.length === 0) return chart;

  const colIds =
    chart.dataFlowBinding.columnIds && chart.dataFlowBinding.columnIds.length > 0
      ? chart.dataFlowBinding.columnIds.filter((cid) => ds.columns.some((c) => c.id === cid))
      : ds.columns.map((c) => c.id);

  if (colIds.length === 0) return chart;

  const labels = ds.rows.map((r) => r.label);
  const PALETTE = ['#2563EB', '#0F766E', '#D97706', '#BE123C', '#7C3AED', '#0284C7'];
  const series = colIds.map((cid, idx) => {
    const col = ds.columns.find((c) => c.id === cid)!;
    const prevSeries = chart.series[idx];
    return {
      id: prevSeries?.id || `df-${cid}`,
      name: col.name,
      color: prevSeries?.color || PALETTE[idx % PALETTE.length],
      values: ds.rows.map((r) => {
        const ov = slideId ? r.slideOverrides?.[slideId]?.[cid] : undefined;
        const raw = ov !== undefined ? ov : r.cells[cid];
        const n = Number(raw);
        return Number.isFinite(n) ? n : 0;
      }),
    };
  });

  return {
    ...chart,
    labels,
    series,
  };
}

// ── CSV / XLSX / JSON Dataset Importers ─────────────────────────────────────

function rowsToDataset(name: string, matrix: string[][], sourceName?: string): DataFlowDataset {
  const clean = matrix.filter((r) => r.some((cell) => String(cell ?? '').trim() !== ''));
  if (clean.length < 2) {
    throw new Error('El archivo debe incluir una fila de encabezados y al menos una fila de datos.');
  }
  const header = clean[0];
  const columns = header.slice(1).map((colName, i) => ({
    id: `col-${i}-${Date.now().toString(36)}`,
    name: String(colName || `Col ${i + 1}`).trim(),
    format: 'number' as DataFlowValueFormat,
  }));
  const rows = clean.slice(1).map((row, rIdx) => {
    const cells: Record<string, number | string> = {};
    columns.forEach((col, cIdx) => {
      const raw = String(row[cIdx + 1] ?? '').trim().replace(',', '.');
      const num = Number(raw);
      cells[col.id] = raw !== '' && Number.isFinite(num) ? num : raw;
    });
    return {
      id: `row-${rIdx}-${Date.now().toString(36)}`,
      label: String(row[0] || `Fila ${rIdx + 1}`).trim(),
      cells,
    };
  });
  return {
    id: `ds-${crypto.randomUUID().slice(0, 8)}`,
    name: name.replace(/\.(csv|xlsx|json)$/i, '').trim() || 'Dataset',
    columns,
    rows,
    updatedAt: Date.now(),
    sourceName,
  };
}

export function parseCsvToDataset(fileName: string, text: string): DataFlowDataset {
  const sep = text.includes(';') && !text.includes(',') ? ';' : ',';
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const matrix = lines.map((line) => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === sep && !inQuotes) {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  });
  return rowsToDataset(fileName, matrix, fileName);
}

export async function parseXlsxToDataset(file: File): Promise<DataFlowDataset> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const sharedStringsXml = await zip.file('xl/sharedStrings.xml')?.async('string');
  const sharedStrings: string[] = [];
  if (sharedStringsXml) {
    const doc = new DOMParser().parseFromString(sharedStringsXml, 'application/xml');
    doc.querySelectorAll('si').forEach((si) => {
      sharedStrings.push(si.textContent || '');
    });
  }
  const sheetFile =
    zip.file('xl/worksheets/sheet1.xml') ||
    Object.values(zip.files).find((f) => f.name.startsWith('xl/worksheets/sheet') && f.name.endsWith('.xml'));
  if (!sheetFile) throw new Error('No se encontró una hoja válida dentro del archivo XLSX.');
  const sheetXml = await sheetFile.async('string');
  const doc = new DOMParser().parseFromString(sheetXml, 'application/xml');
  const matrix: string[][] = [];

  doc.querySelectorAll('sheetData > row').forEach((rowNode) => {
    const rowArr: string[] = [];
    rowNode.querySelectorAll('c').forEach((cell) => {
      const ref = cell.getAttribute('r') || '';
      const colLetters = ref.replace(/[0-9]/g, '');
      let colIdx = 0;
      for (let i = 0; i < colLetters.length; i++) {
        colIdx = colIdx * 26 + (colLetters.charCodeAt(i) - 64);
      }
      colIdx = Math.max(0, colIdx - 1);
      const t = cell.getAttribute('t');
      const vText = cell.querySelector('v')?.textContent ?? cell.querySelector('is')?.textContent ?? '';
      const val = t === 's' ? (sharedStrings[Number(vText)] ?? vText) : vText;
      while (rowArr.length <= colIdx) rowArr.push('');
      rowArr[colIdx] = val;
    });
    matrix.push(rowArr);
  });

  return rowsToDataset(file.name, matrix, file.name);
}

export function parseJsonToDataset(fileName: string, text: string): DataFlowDataset {
  const parsed = JSON.parse(text) as Array<Record<string, unknown>>;
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('El JSON debe ser una lista de objetos con claves uniformes.');
  }
  const keys = Object.keys(parsed[0]);
  const matrix = [keys, ...parsed.map((item) => keys.map((k) => String(item[k] ?? '')))];
  return rowsToDataset(fileName, matrix, fileName);
}

export function getPreviousSlideIds(project: PrintProject, slideId: string): string[] {
  const idx = project.pages.findIndex((p) => p.id === slideId);
  return idx > 0 ? project.pages.slice(0, idx).map((p) => p.id) : [];
}
