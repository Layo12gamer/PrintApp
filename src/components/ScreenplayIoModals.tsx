import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Download,
  FileText,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import type {
  ScreenplayCoverPage,
  ScreenplayDocument,
  ScreenplayElementType,
  ScreenplayFormatSettings,
  ScreenplayProfileId,
} from '../types/print';
import {
  createScreenplayFormatSettings,
  SCREENPLAY_ELEMENT_ORDER,
  SCREENPLAY_PROFILE_PRESETS,
} from '../lib/screenplayEngine';
import {
  exportScreenplayToFdx,
  exportScreenplayToFountain,
  exportScreenplayToHtml,
  exportScreenplayToPdfBlob,
  exportScreenplayToRtf,
  exportScreenplayToTxt,
  importFdxScreenplay,
  importFountainScreenplay,
  importTxtScreenplay,
  type ScreenplayImportResult,
} from '../lib/screenplayFormats';

function downloadBlobOrText(
  filename: string,
  content: Blob | string,
  mimeType = 'text/plain;charset=utf-8'
) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ──────────────────────────────────────────────────────────────────────────────
 * 1. SPECIALIZED SCREENPLAY EXPORT MODAL
 * ────────────────────────────────────────────────────────────────────────────*/
export const ScreenplayExportModal: React.FC<{
  open: boolean;
  doc: ScreenplayDocument;
  projectName: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}> = ({ open, doc, projectName, onClose, onNotify }) => {
  const [format, setFormat] = useState<'pdf' | 'fdx' | 'fountain' | 'txt' | 'rtf' | 'html'>('pdf');
  const [includeCover, setIncludeCover] = useState(doc.coverPage.enabled);
  const [includeNotes, setIncludeNotes] = useState(doc.format.includeNotesInExport);
  const [showSceneNumbers, setShowSceneNumbers] = useState(doc.format.showSceneNumbers);
  const [showPageNumbers, setShowPageNumbers] = useState(doc.format.showPageNumbers);
  const [watermarkText, setWatermarkText] = useState(doc.watermarkText ?? '');
  const [includedElements, setIncludedElements] = useState<
    Record<ScreenplayElementType, boolean>
  >(() =>
    Object.fromEntries(SCREENPLAY_ELEMENT_ORDER.map((t) => [t, true])) as Record<
      ScreenplayElementType,
      boolean
    >
  );
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const safeBaseName = (projectName || 'guion')
    .replace(/[^\w\s-áéíóúñÁÉÍÓÚÑ]/g, '')
    .trim()
    .replace(/\s+/g, '_');

  const handleExport = async () => {
    setBusy(true);
    try {
      const opts = {
        includeCoverPage: includeCover,
        includeNotes,
        showSceneNumbers,
        showPageNumbers,
        watermarkText,
        includeElements: includedElements,
      };
      if (format === 'pdf') {
        const blob = await exportScreenplayToPdfBlob(doc, projectName, opts);
        downloadBlobOrText(`${safeBaseName}.pdf`, blob);
      } else if (format === 'fdx') {
        downloadBlobOrText(
          `${safeBaseName}.fdx`,
          exportScreenplayToFdx(doc, projectName, opts),
          'application/xml;charset=utf-8'
        );
      } else if (format === 'fountain') {
        downloadBlobOrText(
          `${safeBaseName}.fountain`,
          exportScreenplayToFountain(doc, projectName, opts)
        );
      } else if (format === 'txt') {
        downloadBlobOrText(`${safeBaseName}.txt`, exportScreenplayToTxt(doc, projectName, opts));
      } else if (format === 'rtf') {
        downloadBlobOrText(
          `${safeBaseName}.rtf`,
          exportScreenplayToRtf(doc, projectName, opts),
          'application/rtf'
        );
      } else {
        downloadBlobOrText(
          `${safeBaseName}.html`,
          exportScreenplayToHtml(doc, projectName, opts),
          'text/html;charset=utf-8'
        );
      }
      onNotify(`Guion exportado en formato ${format.toUpperCase()}.`);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101117] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Exportación especializada de guion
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

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="space-y-2">
            <label className="font-bold text-slate-800 dark:text-slate-100 block">
              Formato de salida
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'pdf' as const, label: 'PDF estándar', desc: 'Paginación exacta 12pt' },
                { id: 'fdx' as const, label: 'Final Draft (.fdx)', desc: 'XML estructurado v5' },
                { id: 'fountain' as const, label: 'Fountain (.fountain)', desc: 'Texto estándar cine' },
                { id: 'txt' as const, label: 'Texto (.txt)', desc: 'Márgenes alineados' },
                { id: 'rtf' as const, label: 'RTF (.rtf)', desc: 'Compatible Word / Writer' },
                { id: 'html' as const, label: 'HTML (.html)', desc: 'Impresión web limpia' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFormat(item.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                    format === item.id
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-slate-900 dark:text-white">{item.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCover}
                onChange={(e) => setIncludeCover(e.target.checked)}
              />
              <span>Incluir portada del guion</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showSceneNumbers}
                onChange={(e) => setShowSceneNumbers(e.target.checked)}
              />
              <span>Incluir números de escena</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showPageNumbers}
                onChange={(e) => setShowPageNumbers(e.target.checked)}
              />
              <span>Incluir numeración de páginas</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeNotes}
                onChange={(e) => setIncludeNotes(e.target.checked)}
              />
              <span>Incluir notas del guionista</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Marca de agua opcional (en PDF / impresión)
            </label>
            <input
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="Ej. CONFIDENCIAL · BORRADOR DE LECTURA"
              className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              Filtrar elementos incluidos
            </label>
            <div className="flex flex-wrap gap-2">
              {SCREENPLAY_ELEMENT_ORDER.map((t) => (
                <label
                  key={t}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={includedElements[t] !== false}
                    onChange={(e) =>
                      setIncludedElements((prev) => ({ ...prev, [t]: e.target.checked }))
                    }
                  />
                  <span>{doc.format.elements[t].shortLabel}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className="h-9 px-5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Generando...' : `Exportar ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────────────────────
 * 2. SPECIALIZED SCREENPLAY IMPORT MODAL (.FDX, .FOUNTAIN, .TXT)
 * ────────────────────────────────────────────────────────────────────────────*/
export const ScreenplayImportModal: React.FC<{
  open: boolean;
  currentFormat: ScreenplayFormatSettings;
  onClose: () => void;
  onReplaceCurrent: (doc: ScreenplayDocument, warnings: string[]) => void;
  onCreateNewProject: (title: string, doc: ScreenplayDocument, warnings: string[]) => void;
}> = ({ open, currentFormat, onClose, onReplaceCurrent, onCreateNewProject }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState<ScreenplayImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const parseContent = (text: string, hintName: string) => {
    setError(null);
    const lower = hintName.toLowerCase();
    try {
      let res: ScreenplayImportResult;
      if (lower.endsWith('.fdx') || text.trimStart().startsWith('<?xml') || text.includes('<FinalDraft')) {
        res = importFdxScreenplay(text, currentFormat);
      } else if (lower.endsWith('.fountain')) {
        res = importFountainScreenplay(text, currentFormat);
      } else {
        res = importTxtScreenplay(text, currentFormat);
      }
      setPreview(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo analizar el archivo.');
      setPreview(null);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setRawText(text);
    parseContent(text, file.name);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101117] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Importar guion estructurado (.fdx, .fountain, .txt)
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

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".fdx,.fountain,.txt,.xml"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-9 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold inline-flex items-center gap-2 cursor-pointer hover:border-amber-500"
            >
              <Upload className="w-3.5 h-3.5 text-amber-600" />
              <span>Seleccionar archivo (.fdx / .fountain / .txt)</span>
            </button>
            {fileName && (
              <span className="text-slate-600 dark:text-slate-300 truncate">{fileName}</span>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 block">
              O pega texto de guion / Fountain / FDX directamente
            </label>
            <textarea
              rows={7}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                parseContent(e.target.value, fileName || 'pegado.fountain');
              }}
              placeholder={'INT. CAFÉ - DÍA\n\nANA entra mirando su reloj.\n\nANA\n¿Llegaste hace mucho?'}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {preview && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3.5 space-y-2">
              <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                <span>Formato detectado: {preview.detectedFormat.toUpperCase()}</span>
                <span className="tabular-nums">
                  {preview.importedBlocksCount} bloques · {preview.document.characters.length} personajes
                </span>
              </div>
              {preview.warnings.length > 0 && (
                <div className="text-amber-700 dark:text-amber-300 flex items-start gap-1.5 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{preview.warnings.join(' ')}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!preview}
            onClick={() => {
              if (!preview) return;
              onReplaceCurrent(preview.document, preview.warnings);
              onClose();
            }}
            className="h-9 px-4 rounded-lg border border-amber-500 text-amber-700 dark:text-amber-300 text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            Reemplazar guion actual
          </button>
          <button
            type="button"
            disabled={!preview}
            onClick={() => {
              if (!preview) return;
              const baseTitle =
                preview.document.coverPage.title ||
                fileName.replace(/\.[^.]+$/, '') ||
                'Guion importado';
              onCreateNewProject(baseTitle, preview.document, preview.warnings);
              onClose();
            }}
            className="h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            Importar como nuevo proyecto
          </button>
        </div>
      </div>
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────────────────────
 * 3. SCREENPLAY FORMAT, FLOW & COVER PAGE SETTINGS MODAL
 * ────────────────────────────────────────────────────────────────────────────*/
export const ScreenplaySettingsModal: React.FC<{
  open: boolean;
  initialTab: 'formato' | 'elementos' | 'flujo' | 'portada';
  doc: ScreenplayDocument;
  onClose: () => void;
  onSaveFormatAndCover: (
    format: ScreenplayFormatSettings,
    coverPage: ScreenplayCoverPage,
    watermarkText: string
  ) => void;
}> = ({ open, initialTab, doc, onClose, onSaveFormatAndCover }) => {
  const [tab, setTab] = useState(initialTab);
  const [format, setFormat] = useState<ScreenplayFormatSettings>(() => structuredClone(doc.format));
  const [cover, setCover] = useState<ScreenplayCoverPage>(() => structuredClone(doc.coverPage));
  const [watermark, setWatermark] = useState(doc.watermarkText ?? '');

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setFormat(structuredClone(doc.format));
      setCover(structuredClone(doc.coverPage));
      setWatermark(doc.watermarkText ?? '');
    }
  }, [open, initialTab, doc]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101117] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {tab === 'portada' ? (
              <BookOpen className="w-4 h-4 text-amber-600" />
            ) : (
              <Settings className="w-4 h-4 text-amber-600" />
            )}
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Configuración profesional de guion
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
              {[
                { id: 'formato' as const, label: 'Página y perfil' },
                { id: 'elementos' as const, label: 'Sangrías y estilos' },
                { id: 'flujo' as const, label: 'Flujo Enter/Tab' },
                { id: 'portada' as const, label: 'Portada' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    tab === t.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {tab === 'formato' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-semibold block">Perfil reutilizable</label>
                <select
                  value={format.profileId}
                  onChange={(e) => {
                    const next = createScreenplayFormatSettings(
                      e.target.value as ScreenplayProfileId
                    );
                    setFormat((prev) => ({
                      ...next,
                      headerText: prev.headerText,
                      footerText: prev.footerText,
                    }));
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {SCREENPLAY_PROFILE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold block">Tamaño de papel</label>
                <select
                  value={format.paperSize}
                  onChange={(e) =>
                    setFormat({
                      ...format,
                      paperSize: e.target.value as ScreenplayFormatSettings['paperSize'],
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="Letter">Carta (8.5 × 11 in — Estándar cine)</option>
                  <option value="A4">A4 (210 × 297 mm)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold block">Tamaño de fuente (pt)</label>
                <input
                  type="number"
                  min={10}
                  max={14}
                  step={0.5}
                  value={format.fontSizePt}
                  onChange={(e) =>
                    setFormat({ ...format, fontSizePt: Number(e.target.value) || 12 })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold block">Interlineado (pt)</label>
                <input
                  type="number"
                  min={10}
                  max={18}
                  step={0.5}
                  value={format.lineHeightPt}
                  onChange={(e) =>
                    setFormat({ ...format, lineHeightPt: Number(e.target.value) || 12 })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold block">Encabezado de página</label>
                <input
                  type="text"
                  value={format.headerText}
                  onChange={(e) => setFormat({ ...format, headerText: e.target.value })}
                  placeholder="Ej. PROYECTO CONFIDENCIAL — BORRADOR"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold block">Marca de agua en página</label>
                <input
                  type="text"
                  value={watermark}
                  onChange={(e) => setWatermark(e.target.value)}
                  placeholder="Opcional"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold block">Etiqueta de continuación de diálogo</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={format.moreLabel}
                    onChange={(e) => setFormat({ ...format, moreLabel: e.target.value })}
                    title="Texto abajo de página partida"
                    className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    value={format.continuationLabel}
                    onChange={(e) => setFormat({ ...format, continuationLabel: e.target.value })}
                    title="Texto junto al personaje siguiente"
                    className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={format.showSceneNumbers}
                    onChange={(e) => setFormat({ ...format, showSceneNumbers: e.target.checked })}
                  />
                  <span>Mostrar números de escena</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={format.firstPageNumbered}
                    onChange={(e) =>
                      setFormat({ ...format, firstPageNumbered: e.target.checked })
                    }
                  />
                  <span>Numerar también la primera página</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={format.autocompleteEnabled}
                    onChange={(e) =>
                      setFormat({ ...format, autocompleteEnabled: e.target.checked })
                    }
                  />
                  <span>Autocompletado de personajes y locaciones</span>
                </label>
              </div>
            </div>
          )}

          {tab === 'elementos' && (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-500">
                  <tr>
                    <th className="py-2 px-3">Elemento</th>
                    <th className="py-2 px-2">Izq. (in)</th>
                    <th className="py-2 px-2">Der. (in)</th>
                    <th className="py-2 px-2">Espacio antes</th>
                    <th className="py-2 px-2">MAYÚS</th>
                    <th className="py-2 px-2">Negrita</th>
                    <th className="py-2 px-2">Alineación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {SCREENPLAY_ELEMENT_ORDER.map((type) => {
                    const rule = format.elements[type];
                    const patchRule = (patch: Partial<typeof rule>) =>
                      setFormat({
                        ...format,
                        profileId: 'personalizado',
                        elements: { ...format.elements, [type]: { ...rule, ...patch } },
                      });
                    return (
                      <tr key={type}>
                        <td className="py-2 px-3 font-semibold">{rule.label}</td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            step={0.1}
                            min={0.5}
                            max={6.5}
                            value={rule.leftInch}
                            onChange={(e) =>
                              patchRule({ leftInch: Number(e.target.value) || 1.5 })
                            }
                            className="w-16 h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            step={0.1}
                            min={0.5}
                            max={5}
                            value={rule.rightInch}
                            onChange={(e) =>
                              patchRule({ rightInch: Number(e.target.value) || 1.0 })
                            }
                            className="w-16 h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            min={0}
                            max={4}
                            value={rule.spaceBeforeLines}
                            onChange={(e) =>
                              patchRule({ spaceBeforeLines: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-14 h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={rule.uppercase}
                            onChange={(e) => patchRule({ uppercase: e.target.checked })}
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={rule.bold}
                            onChange={(e) => patchRule({ bold: e.target.checked })}
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <select
                            value={rule.align}
                            onChange={(e) =>
                              patchRule({
                                align: e.target.value as 'left' | 'center' | 'right',
                              })
                            }
                            className="h-7 px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="left">Izq.</option>
                            <option value="center">Centro</option>
                            <option value="right">Der.</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'flujo' && (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-500">
                  <tr>
                    <th className="py-2 px-3">Estando en</th>
                    <th className="py-2 px-3">Enter crea</th>
                    <th className="py-2 px-3">Enter en vacío cambia a</th>
                    <th className="py-2 px-3">Tab cambia a</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {SCREENPLAY_ELEMENT_ORDER.map((type) => {
                    const rule = format.keyboardFlow[type];
                    const patchFlow = (patch: Partial<typeof rule>) =>
                      setFormat({
                        ...format,
                        keyboardFlow: {
                          ...format.keyboardFlow,
                          [type]: { ...rule, ...patch },
                        },
                      });
                    return (
                      <tr key={type}>
                        <td className="py-2 px-3 font-semibold">
                          {format.elements[type].label}
                        </td>
                        {(['enterNext', 'enterEmptyNext', 'tabNext'] as const).map((field) => (
                          <td key={field} className="py-1.5 px-3">
                            <select
                              value={rule[field]}
                              onChange={(e) =>
                                patchFlow({ [field]: e.target.value as ScreenplayElementType })
                              }
                              className="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              {SCREENPLAY_ELEMENT_ORDER.map((opt) => (
                                <option key={opt} value={opt}>
                                  {format.elements[opt].shortLabel}
                                </option>
                              ))}
                            </select>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'portada' && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={cover.enabled}
                  onChange={(e) => setCover({ ...cover, enabled: e.target.checked })}
                />
                <span>Activar página de portada en vista de páginas y PDF</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'title' as const, label: 'Título del guion' },
                  { key: 'credit' as const, label: 'Crédito (ej. Escrito por)' },
                  { key: 'author' as const, label: 'Autor / Guionista' },
                  { key: 'source' as const, label: 'Basado en / Obra original' },
                  { key: 'draftDate' as const, label: 'Fecha o versión de borrador' },
                  { key: 'contact' as const, label: 'Contacto / Agencia / Correo' },
                  { key: 'copyright' as const, label: 'Registro / Copyright' },
                ].map((f) => (
                  <div key={f.key} className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                      {f.label}
                    </label>
                    <input
                      type="text"
                      value={cover[f.key]}
                      onChange={(e) => setCover({ ...cover, [f.key]: e.target.value })}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveFormatAndCover(format, cover, watermark);
              onClose();
            }}
            className="h-9 px-5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
          >
            Guardar configuración
          </button>
        </div>
      </div>
    </div>
  );
};
