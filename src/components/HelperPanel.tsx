import React, { useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Bot,
  Check,
  Copy,
  FastForward,
  FileAudio,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Type,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { extractDocumentFontsExcludingImages } from '../lib/fontAnalyzer';
import type {
  HelperChatMessage,
  HelperChatMode,
  HelperFontAuditResponse,
  HelperPendingEdit,
  HelperSelectionContext,
  HelperVisionLayerDto,
} from '../lib/helperTypes';
import type { PageDocument, PrintProject } from '../types/print';

export type HelperPanelSection = 'chat' | 'fonts' | 'audio' | 'vision';

interface HelperPanelProps {
  open: boolean;
  section: HelperPanelSection;
  onChangeSection: (section: HelperPanelSection) => void;
  chatMode: HelperChatMode;
  onChangeChatMode: (mode: HelperChatMode) => void;
  onClose: () => void;
  accentColor: string;
  project: PrintProject;
  page: PageDocument;
  selectionContext: HelperSelectionContext;
  messages: HelperChatMessage[];
  busy: boolean;
  pendingEdit: HelperPendingEdit | null;
  onSendChatPrompt: (prompt: string) => Promise<void>;
  onAcceleratePendingEdit: () => void;
  onFinalizePendingEdit: () => void;
  onDiscardPendingEdit: () => void;
  onApplyFontRecommendation: (opts: {
    fontFamily?: string;
    fontSizePt?: number;
    color?: string;
  }) => void;
  onInsertTranscription: (transcriptText: string) => void;
  onApplyVisionLayers: (
    layers: HelperVisionLayerDto[],
    summary: string
  ) => void;
  onOpenReviewModal?: () => void;
}

const CHAT_MODE_OPTIONS: Array<{ id: HelperChatMode; label: string }> = [
  { id: 'general', label: 'Doc & App' },
  { id: 'edit', label: 'Edición IA' },
  { id: 'fonts', label: 'Tipografía' },
  { id: 'audio', label: 'Audio' },
  { id: 'vision', label: 'Capas' },
];

const CHAT_MODE_META: Record<
  HelperChatMode,
  {
    introTitle: string;
    introBody: string;
    placeholder: string;
    quickPrompts: Array<{ label: string; prompt: string }>;
  }
> = {
  general: {
    introTitle: 'Consulta del documento y Print App',
    introBody:
      'Pregunta sobre tu documento actual, herramientas como Conectores o Lazo, encabezados y numeradores, o novedades registradas en Actualizaciones v7.5.1.',
    placeholder: 'Pregunta sobre tu documento, herramientas o novedades v7.5.1...',
    quickPrompts: [
      {
        label: 'Novedades v7.5.1',
        prompt: '¿Qué herramientas nuevas incluye la versión 7.5.1 de Print App?',
      },
      {
        label: 'Usar Lazo',
        prompt: 'Explícame cómo funcionan los modos Selección, Relleno y Vacío de Conectores y la herramienta Lazo.',
      },
      {
        label: 'Resumen hoja',
        prompt: 'Haz un resumen claro del contenido y estructura actual de mi documento.',
      },
      {
        label: 'Imprimir exacto',
        prompt: '¿Qué debo revisar para que mi impresión coincida exactamente con la vista del editor?',
      },
    ],
  },
  edit: {
    introTitle: 'Edita directamente sobre la hoja',
    introBody:
      'Helper redacta en el cuerpo principal de la hoja (o en tu selección/cuadro activo). Pide cambiar tonos, aplicar degradados al texto, configurar encabezado/pie o cambiar la numeración entre 36 estilos.',
    placeholder: 'Ej. Redacta una carta formal o pon encabezado ejecutivo...',
    quickPrompts: [
      {
        label: 'Mejorar',
        prompt:
          'Mejora este texto directamente en la hoja para que suene más claro, persuasivo y con mejor jerarquía visual.',
      },
      {
        label: 'Degradado',
        prompt:
          'Aplica un degradado elegante a los títulos principales manteniendo el texto de cuerpo en negro puro.',
      },
      {
        label: 'Encabezado + pág.',
        prompt:
          'Activa el encabezado con estilo editorial limpio y numeración "Página 1 de 5" solo en el pie de página.',
      },
      {
        label: 'Omitir pág.',
        prompt:
          'Configura esta hoja actual para que no se cuente en la numeración del documento.',
      },
      {
        label: 'Profesional',
        prompt:
          'Redacta o mejora este contenido en la hoja con tono profesional, elegante y bien estructurado.',
      },
      {
        label: 'Simple',
        prompt:
          'Simplifica el mensaje directamente en la hoja para que sea breve, directo y fácil de leer.',
      },
    ],
  },
  fonts: {
    introTitle: 'Asesor tipográfico en línea',
    introBody:
      'Consulta combinaciones de fuentes (incluyendo cursivas de firma), tamaños legibles en pt para impresión y coherencia de color sin analizar imágenes.',
    placeholder: 'Pregunta sobre tipografías, jerarquía o tamaños pt...',
    quickPrompts: [
      {
        label: 'Combinar fuentes',
        prompt: '¿Qué combinación de fuentes y tamaños en pt recomiendas para este documento?',
      },
      {
        label: 'Legibilidad',
        prompt: 'Revisa si los tamaños y colores de texto actuales son cómodos al imprimir.',
      },
      {
        label: 'Aplicar editorial',
        prompt: 'Reescribe el texto seleccionado con jerarquía tipográfica clásica lista para imprimir.',
      },
    ],
  },
  audio: {
    introTitle: 'Asistente de dictado y audio',
    introBody:
      'Pide limpiar, resumir o dar formato de carta, lista o reporte a cualquier texto o transcripción de audio directamente en la hoja.',
    placeholder: 'Ej. Organiza la transcripción en viñetas formales...',
    quickPrompts: [
      {
        label: 'Limpiar dictado',
        prompt: 'Corrige puntuación, repeticiones y párrafos del texto seleccionado manteniendo su sentido.',
      },
      {
        label: 'A lista de puntos',
        prompt: 'Convierte este contenido en una lista estructurada de puntos clave.',
      },
      {
        label: 'Formato carta',
        prompt: 'Transforma este borrador en una carta formal lista para firmar e imprimir.',
      },
    ],
  },
  vision: {
    introTitle: 'Capas, formas y recortes',
    introBody:
      'Asesoría para separar imágenes en capas editables, usar Lazo/Conectores para cortar PNG, rellenar marcos o cuadros y guardar formas en Assets.',
    placeholder: 'Pregunta sobre capas, Assets, marcos o recorte...',
    quickPrompts: [
      {
        label: 'Cortar imagen',
        prompt: '¿Cómo uso Conectores o Lazo para extraer parte de una imagen sin fondo?',
      },
      {
        label: 'Guardar forma',
        prompt: '¿Cómo edito los nodos de una forma con Pluma y dónde se guarda en Assets?',
      },
      {
        label: 'Reconstruir captura',
        prompt: '¿Qué recomendaciones me das para convertir una captura de diseño en capas editables limpias?',
      },
    ],
  },
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      resolve(res);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

async function prepareVisionImageDataUrl(
  file: File,
  maxDim = 1400,
  quality = 0.86
): Promise<{ dataUrl: string; mimeType: string }> {
  const originalUrl = await fileToBase64(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) {
        resolve({ dataUrl: originalUrl, mimeType: file.type || 'image/jpeg' });
        return;
      }
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ dataUrl: originalUrl, mimeType: file.type || 'image/jpeg' });
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const jpegUrl = canvas.toDataURL('image/jpeg', quality);
      resolve({ dataUrl: jpegUrl, mimeType: 'image/jpeg' });
    };
    img.onerror = () => {
      resolve({ dataUrl: originalUrl, mimeType: file.type || 'image/png' });
    };
    img.src = originalUrl;
  });
}

async function safeParseJsonResponse(resp: Response): Promise<Record<string, unknown>> {
  const text = await resp.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {
      error: text.trim().slice(0, 200) || `Error HTTP ${resp.status}`,
    };
  }
}

export const HelperPanel: React.FC<HelperPanelProps> = ({
  open,
  section,
  onChangeSection,
  chatMode,
  onChangeChatMode,
  onClose,
  accentColor,
  project,
  page,
  selectionContext,
  messages,
  busy,
  pendingEdit,
  onSendChatPrompt,
  onAcceleratePendingEdit,
  onFinalizePendingEdit,
  onDiscardPendingEdit,
  onApplyFontRecommendation,
  onInsertTranscription,
  onApplyVisionLayers,
  onOpenReviewModal,
}) => {
  const [input, setInput] = useState('');

  // Font analysis state
  const [fontAudit, setFontAudit] = useState<HelperFontAuditResponse | null>(null);
  const [fontBusy, setFontBusy] = useState(false);
  const [fontError, setFontError] = useState<string | null>(null);

  // Audio transcription state
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [audioBusy, setAudioBusy] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [transcriptText, setTranscriptText] = useState('');
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  // Image-to-editable vision state
  const visionInputRef = useRef<HTMLInputElement | null>(null);
  const [visionPreviewUrl, setVisionPreviewUrl] = useState<string | null>(null);
  const [visionBusy, setVisionBusy] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [visionSummary, setVisionSummary] = useState<string | null>(null);
  const [visionLayerCount, setVisionLayerCount] = useState<number>(0);

  const localFonts = useMemo(
    () => extractDocumentFontsExcludingImages(project, page),
    [project, page]
  );

  if (!open) return null;

  const handleSubmitChat = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    setInput('');
    await onSendChatPrompt(trimmed);
  };

  const handleAnalyzeFonts = async () => {
    setFontError(null);
    if (localFonts.fontsSummary.length === 0) {
      setFontError(
        'No se detectó texto ni cuadros de texto en el documento actual (las imágenes se omiten en este análisis).'
      );
      return;
    }
    setFontBusy(true);
    try {
      const resp = await fetch('/api/helper/analyze-fonts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fontsSummary: localFonts.fontsSummary,
          textSamples: localFonts.textSamples,
        }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) {
        throw new Error(String(data.error || 'No se pudo analizar las fuentes.'));
      }
      setFontAudit(data as unknown as HelperFontAuditResponse);
    } catch (err) {
      setFontError(
        err instanceof Error ? err.message : 'Error al analizar fuentes.'
      );
    } finally {
      setFontBusy(false);
    }
  };

  const handleAudioFileSelected = async (file: File) => {
    setAudioError(null);
    setAudioFileName(file.name);
    setAudioBusy(true);
    try {
      const base64Audio = await fileToBase64(file);
      const resp = await fetch('/api/helper/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Audio,
          mimeType: file.type,
          fileName: file.name,
        }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) {
        throw new Error(String(data.error || 'No se pudo transcribir el audio.'));
      }
      setTranscriptText(typeof data.transcript === 'string' ? data.transcript : '');
    } catch (err) {
      setAudioError(
        err instanceof Error ? err.message : 'Error al transcribir el audio.'
      );
    } finally {
      setAudioBusy(false);
    }
  };

  const handleVisionImageSelected = async (file: File) => {
    setVisionError(null);
    setVisionSummary(null);
    setVisionLayerCount(0);
    setVisionBusy(true);
    try {
      const { dataUrl, mimeType } = await prepareVisionImageDataUrl(file);
      setVisionPreviewUrl(dataUrl);
      const resp = await fetch('/api/helper/image-to-editable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Image: dataUrl,
          mimeType,
          pageWidthMm: page.widthMm,
          pageHeightMm: page.heightMm,
        }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) {
        throw new Error(String(data.error || 'No se pudo convertir la imagen.'));
      }
      const layers = Array.isArray(data.layers)
        ? (data.layers as HelperVisionLayerDto[])
        : [];
      if (layers.length === 0) {
        throw new Error('No se detectaron capas editables claras en esta imagen.');
      }
      const summary =
        typeof data.summary === 'string' && data.summary
          ? data.summary
          : `${layers.length} capas editables detectadas.`;
      setVisionSummary(summary);
      setVisionLayerCount(layers.length);
      onApplyVisionLayers(layers, summary);
    } catch (err) {
      setVisionError(
        err instanceof Error
          ? err.message
          : 'Error al reconstruir la imagen en capas.'
      );
    } finally {
      setVisionBusy(false);
    }
  };

  const selectionLabel =
    selectionContext.mode === 'text-selection'
      ? 'Selección de texto activa'
      : selectionContext.mode === 'textbox'
        ? `Cuadro seleccionado: ${selectionContext.elementName || 'Texto'}`
        : selectionContext.mode === 'document'
          ? 'Documento principal activo'
          : selectionContext.mode === 'shape'
            ? `Elemento: ${selectionContext.elementName || 'Objeto'}`
            : `Hoja actual: ${page.title}`;

  return (
    <aside className="w-88 sm:w-96 bg-gradient-to-b from-white via-[#FEFDFF] to-[#F8F6FE] dark:from-slate-900 dark:via-slate-900 dark:to-[#130E24] border-l border-[#EDE9FE]/80 dark:border-slate-800 flex flex-col shrink-0 min-h-0 select-none z-20">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#EDE9FE]/70 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-[#FAF8FF] via-white to-[#FFFBF2]/70 dark:from-slate-900 dark:to-[#17122B]">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-bold text-slate-900 dark:text-white truncate">
              Helper · Asistente IA
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              Edición en vivo, fuentes, audio y capas
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Cerrar panel Helper"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100/70 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-1 gap-1 shrink-0">
        {[
          { id: 'chat', label: 'Chat', icon: MessageSquare },
          { id: 'fonts', label: 'Fuentes', icon: Type },
          { id: 'audio', label: 'Audio', icon: AudioLines },
          { id: 'vision', label: 'Capas', icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSection(tab.id as HelperPanelSection)}
              className={`h-8 rounded-lg flex items-center justify-center gap-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#EDE9FE] dark:bg-violet-950/70 text-[#6D28D9] dark:text-violet-200 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Selection Context Indicator */}
      <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 bg-[#FAF9FE]/70 dark:bg-slate-950/40 space-y-1 shrink-0">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-800 dark:text-slate-200">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor:
                selectionContext.mode === 'none' ? '#94A3B8' : accentColor,
            }}
          />
          <span className="truncate">{selectionLabel}</span>
        </div>
        {selectionContext.selectedText && (
          <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 line-clamp-2 italic">
            «{selectionContext.selectedText}»
          </p>
        )}
      </div>

      {/* 1. CHAT SECTION */}
      {section === 'chat' && (() => {
        const modeMeta = CHAT_MODE_META[chatMode] || CHAT_MODE_META.edit;
        return (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Active Mode Switcher */}
            <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              {CHAT_MODE_OPTIONS.map((m) => {
                const isModeActive = chatMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeChatMode(m.id)}
                    className={`h-6 px-2 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isModeActive
                        ? 'text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                    style={isModeActive ? { backgroundColor: accentColor } : undefined}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Active Animated Edit Status Banner */}
            {pendingEdit && (
              <div className="mx-3 mt-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800/70 space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full animate-pulse"
                      style={{ backgroundColor: accentColor }}
                    />
                    {pendingEdit.isAnimating
                      ? 'Escribiendo cambio en hoja...'
                      : 'Cambio listo para revisar'}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                    {pendingEdit.targetKind === 'layers'
                      ? `${pendingEdit.revealedLayersCount ?? 0}/${pendingEdit.addedLayers?.length ?? 0} capas`
                      : `${pendingEdit.revealedChars}/${pendingEdit.totalChars}`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {pendingEdit.isAnimating && (
                    <button
                      type="button"
                      onClick={onAcceleratePendingEdit}
                      className="flex-1 h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FastForward className="w-3 h-3" />
                      <span>Acelerar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onFinalizePendingEdit}
                    className="flex-1 h-7 px-2 rounded-lg text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Check className="w-3 h-3" />
                    <span>Aceptar</span>
                  </button>
                  {onOpenReviewModal && (
                    <button
                      type="button"
                      onClick={onOpenReviewModal}
                      className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-600 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      Contexto
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onDiscardPendingEdit}
                    className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-600 text-[11px] text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    title="Cancelar cambio"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Chat Feed */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 select-text">
              {messages.length === 0 ? (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAF9FE]/60 dark:bg-slate-800/40 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>{modeMeta.introTitle}</span>
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    {modeMeta.introBody}
                  </p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[92%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700'
                      }`}
                      style={
                        msg.role === 'user'
                          ? { backgroundColor: accentColor }
                          : undefined
                      }
                    >
                      {msg.text}
                    </div>
                  </div>
                ))
              )}
              {busy && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6D28D9]" />
                  <span>
                    {chatMode === 'general'
                      ? 'Consultando documento y Wiki...'
                      : 'Helper está preparando la respuesta...'}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Prompt Actions */}
            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {modeMeta.quickPrompts.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  disabled={busy}
                  onClick={() => void onSendChatPrompt(q.prompt)}
                  className="px-2.5 py-1 rounded-lg border border-[#DDD6FE] dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-[11px] font-medium text-[#5B21B6] dark:text-violet-300 hover:bg-[#EDE9FE] dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
                >
                  {q.label}
                </button>
              ))}
            </div>

            {/* Message Input */}
            <form
              onSubmit={(e) => void handleSubmitChat(e)}
              className="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-end gap-2 shrink-0"
            >
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmitChat();
                  }
                }}
                placeholder={modeMeta.placeholder}
                className="flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#6D28D9]"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                title="Enviar instrucción a Helper"
                className="h-9 w-9 rounded-xl text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
                style={{ backgroundColor: accentColor }}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        );
      })()}

      {/* 2. FONT ANALYSIS SECTION (Excludes Images) */}
      {section === 'fonts' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 select-text">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-800/50 space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Análisis de fuentes (sin imágenes)</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Inspecciona únicamente familias tipográficas, tamaños en pt y colores usados en tus páginas y cuadros de texto.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Fuentes detectadas en el proyecto</span>
              <span className="font-mono tabular-nums font-semibold">
                {localFonts.fontsSummary.length} familias · {localFonts.totalTextBlocks} bloques
              </span>
            </div>

            {localFonts.fontsSummary.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                No hay texto redactado aún para analizar.
              </p>
            ) : (
              <div className="space-y-2">
                {localFonts.fontsSummary.map((f) => (
                  <div
                    key={f.fontFamily}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-bold text-slate-900 dark:text-white truncate"
                        style={{ fontFamily: f.fontFamily }}
                      >
                        {f.fontFamily}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">
                        {f.occurrences} usos
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      Tamaños: {f.sizesPt.map((s) => `${s}pt`).join(', ')}
                    </p>
                    <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                      {f.colors.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-600 dark:text-slate-300"
                        >
                          <span
                            className="w-3 h-3 rounded-xs border border-slate-300 dark:border-slate-600"
                            style={{ backgroundColor: c }}
                          />
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={fontBusy || localFonts.fontsSummary.length === 0}
            onClick={() => void handleAnalyzeFonts()}
            className="w-full h-9 rounded-xl layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            {fontBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            <span>{fontBusy ? 'Analizando tipografía...' : 'Auditar tipografía con IA'}</span>
          </button>

          {fontError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-2.5">
              {fontError}
            </p>
          )}

          {fontAudit && (
            <div className="space-y-3 pt-1">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-1.5 text-xs">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Diagnóstico editorial
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {fontAudit.summary}
                </p>
                <p className="text-[11px] text-[#6D28D9] dark:text-violet-300 font-medium">
                  {fontAudit.consistencyNote}
                </p>
              </div>

              {fontAudit.recommendations.map((rec) => (
                <div
                  key={rec.title}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 text-xs"
                >
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {rec.title}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rec.description}
                  </p>
                  {(rec.suggestedFontFamily || rec.suggestedSizePt || rec.suggestedColor) && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyFontRecommendation({
                          fontFamily: rec.suggestedFontFamily,
                          fontSizePt: rec.suggestedSizePt,
                          color: rec.suggestedColor,
                        })
                      }
                      className="h-7 px-2.5 rounded-lg border border-[#DDD6FE] dark:border-slate-700 text-[11px] font-medium text-[#6D28D9] dark:text-violet-300 hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Aplicar sugerencia al texto activo
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. AUDIO TRANSCRIPTION SECTION */}
      {section === 'audio' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 select-text">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-800/50 space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileAudio className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Transcripción de audio a documento</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Compatible con MP3, WAV, OGG, M4A, AAC, FLAC y WEBM. Sube una grabación para convertirla en texto editable.
            </p>
          </div>

          <input
            ref={audioInputRef}
            type="file"
            accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,.webm,audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleAudioFileSelected(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={audioBusy}
            onClick={() => audioInputRef.current?.click()}
            className="w-full p-5 rounded-xl border-2 border-dashed border-[#C4B5FD] dark:border-slate-700 bg-white dark:bg-slate-800/40 hover:border-[#6D28D9] flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors disabled:opacity-50"
          >
            {audioBusy ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#6D28D9]" />
            ) : (
              <Upload className="w-6 h-6 text-[#6D28D9]" />
            )}
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {audioBusy
                ? `Transcribiendo «${audioFileName}»...`
                : 'Seleccionar archivo de audio'}
            </span>
            <span className="text-[10px] text-slate-500">
              MP3 · WAV · OGG · M4A · AAC · FLAC · WEBM
            </span>
          </button>

          {audioError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-2.5">
              {audioError}
            </p>
          )}

          {transcriptText && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Transcripción lista {audioFileName ? `· ${audioFileName}` : ''}</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(transcriptText);
                    setCopiedTranscript(true);
                    setTimeout(() => setCopiedTranscript(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-[#6D28D9] dark:text-violet-300 font-medium hover:underline cursor-pointer"
                >
                  {copiedTranscript ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedTranscript ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={transcriptText}
                onChange={(e) => setTranscriptText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-800 dark:text-slate-100 leading-relaxed focus:outline-none focus:border-[#6D28D9]"
              />
              <button
                type="button"
                onClick={() => onInsertTranscription(transcriptText)}
                className="w-full h-9 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
              >
                Insertar en la hoja (animado)
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. IMAGE TO EDITABLE LAYERS SECTION */}
      {section === 'vision' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 select-text">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-800/50 space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Imagen a documento editable por capas</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Sube una captura, volante, tarjeta o documento en imagen y Helper separará fondos, figuras y textos en capas editables independientes sobre la página.
            </p>
          </div>

          <input
            ref={visionInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleVisionImageSelected(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={visionBusy}
            onClick={() => visionInputRef.current?.click()}
            className="w-full p-5 rounded-xl border-2 border-dashed border-[#C4B5FD] dark:border-slate-700 bg-white dark:bg-slate-800/40 hover:border-[#6D28D9] flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors disabled:opacity-50"
          >
            {visionBusy ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#6D28D9]" />
            ) : (
              <Layers className="w-6 h-6 text-[#6D28D9]" />
            )}
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {visionBusy
                ? 'Analizando estructura y separando capas...'
                : 'Subir imagen para convertir a editable'}
            </span>
            <span className="text-[10px] text-slate-500">
              PNG · JPG · WEBP
            </span>
          </button>

          {visionPreviewUrl && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 p-2">
              <img
                src={visionPreviewUrl}
                alt="Vista previa origen"
                className="max-h-40 mx-auto object-contain rounded"
              />
            </div>
          )}

          {visionError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-2.5">
              {visionError}
            </p>
          )}

          {visionSummary && (
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-1 text-xs">
              <p className="font-semibold text-emerald-900 dark:text-emerald-200 tabular-nums">
                Reconstrucción completada ({visionLayerCount} capas)
              </p>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                {visionSummary}
              </p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
