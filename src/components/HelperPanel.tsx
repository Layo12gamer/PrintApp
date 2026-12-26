import React, { useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FastForward,
  FileAudio,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquare,
  MessageSquareQuote,
  Mic,
  MicOff,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { extractDocumentFontsExcludingImages } from '../lib/fontAnalyzer';
import type {
  HelperChatMessage,
  HelperChatMode,
  HelperDocumentSummaryResponse,
  HelperFontAuditResponse,
  HelperPendingEdit,
  HelperSelectionContext,
  HelperSummaryCommentDto,
  HelperVisionLayerDto,
} from '../lib/helperTypes';
import {
  speakCompanionText,
  startVoiceRecognition,
} from '../lib/voiceCompanion';
import type {
  AiPermissionsConfig,
  AiVoiceConfig,
  DocumentComment,
  PageDocument,
  PrintProject,
} from '../types/print';

export type HelperPanelSection =
  | 'chat'
  | 'summary'
  | 'comments'
  | 'fonts'
  | 'audio'
  | 'vision';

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
  pageComments?: DocumentComment[];
  onAddCommentFromSummary?: (item: HelperSummaryCommentDto) => void;
  onAddManualComment?: (quote: string, text: string) => void;
  onSelectCommentOnPage?: (commentId: string) => void;
  onReplyComment?: (commentId: string, text: string) => void;
  onAskAiCommentOpinion?: (commentId: string) => Promise<void> | void;
  onToggleCommentResolved?: (commentId: string) => void;
  onDeleteComment?: (commentId: string) => void;
  onSaveSummaryCache?: (summary: string, keyPoints: string[]) => void;
  onOpenAiPermissions?: () => void;
  voiceConfig?: AiVoiceConfig;
  aiPermissions?: AiPermissionsConfig;
}

const CHAT_MODE_OPTIONS: Array<{ id: HelperChatMode; label: string }> = [
  { id: 'companion', label: 'Compañero' },
  { id: 'edit', label: 'Edición IA' },
  { id: 'summary', label: 'Resumen' },
  { id: 'general', label: 'Doc & App' },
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
  companion: {
    introTitle: 'Tu compañero creativo en Print App v8.5.0',
    introBody:
      'Habla conmigo como con un amigo. Recuerdo tus preferencias, reviso el contexto de tu hoja, busco en internet si me das permiso y te aviso si veo algo que puede quedar mejor.',
    placeholder: 'Cuéntame qué estás armando o háblame por micrófono...',
    quickPrompts: [
      { label: '¿Qué opinas?', prompt: '¿Qué opinas de cómo va esta página ahora mismo? Sé sincero y dame 2 ideas.' },
      { label: 'Mejora y avisa', prompt: 'Haz una mejora sutil de redacción directa en la hoja y dime qué cambiaste.' },
      { label: 'Dame ideas', prompt: 'Dame 3 ideas creativas para que este documento se vea más memorable.' },
    ],
  },
  summary: {
    introTitle: 'Resumen ejecutivo y citas',
    introBody:
      'Pide resúmenes, extracción de datos o citas concretas. También puedes abrir la pestaña Resumen para generar burbujas flotantes automáticas en tus párrafos.',
    placeholder: 'Ej. Resume los puntos clave y marca las ideas principales...',
    quickPrompts: [
      { label: 'Resumir todo', prompt: 'Haz un resumen ejecutivo claro de todo el documento con citas textuales.' },
      { label: 'Ideas clave', prompt: 'Extrae los 5 puntos más importantes de esta página.' },
      { label: 'Buscar errores', prompt: 'Revisa incoherencias, repeticiones o frases que puedan mejorar.' },
    ],
  },
  general: {
    introTitle: 'Consulta del documento y Print App',
    introBody:
      'Pregunta sobre tu documento actual, herramientas como Comentarios, Modificar imagen IA, Assets globales, Conectores, Lazo o novedades v8.5.0.',
    placeholder: 'Pregunta sobre tu documento, herramientas o novedades v8.5.0...',
    quickPrompts: [
      {
        label: 'Novedades v8.5.0',
        prompt: '¿Qué herramientas nuevas incluye la versión 8.5.0 de Print App?',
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
  pageComments = [],
  onAddCommentFromSummary,
  onAddManualComment,
  onSelectCommentOnPage,
  onReplyComment,
  onAskAiCommentOpinion,
  onToggleCommentResolved,
  onDeleteComment,
  onSaveSummaryCache,
  onOpenAiPermissions,
  voiceConfig,
  aiPermissions,
}) => {
  const [input, setInput] = useState('');
  const [micListening, setMicListening] = useState(false);
  const stopMicRef = useRef<(() => void) | null>(null);

  // Document summary state
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryResult, setSummaryResult] = useState<HelperDocumentSummaryResponse | null>(null);
  const [manualCommentText, setManualCommentText] = useState('');
  const [commentReplyDrafts, setCommentReplyDrafts] = useState<Record<string, string>>({});
  const [askingCommentId, setAskingCommentId] = useState<string | null>(null);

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

  const extractFullDocPlainText = () => {
    const parts: string[] = [];
    for (const p of project.pages) {
      if (p.documentContent?.html) {
        const plain = p.documentContent.html
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (plain) parts.push(`[${p.title}] ${plain}`);
      }
      for (const el of p.elements) {
        if (el.kind === 'text' && el.html) {
          const plain = el.html
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (plain) parts.push(plain);
        }
      }
    }
    return parts.join('\n').trim();
  };

  const handleGenerateDocumentSummary = async () => {
    setSummaryError(null);
    const plain = extractFullDocPlainText();
    if (!plain) {
      setSummaryError('Agrega algo de texto a tu documento antes de generar el resumen.');
      return;
    }
    setSummaryBusy(true);
    try {
      const resp = await fetch('/api/helper/document-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentPlainText: plain,
          pageTitle: project.name || page.title,
          language: voiceConfig?.language ?? 'es',
        }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) {
        throw new Error(String(data.error || 'No se pudo generar el resumen.'));
      }
      const result = data as unknown as HelperDocumentSummaryResponse;
      setSummaryResult(result);
      onSaveSummaryCache?.(result.summary || '', result.keyPoints || []);
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : 'Error al resumir el documento.'
      );
    } finally {
      setSummaryBusy(false);
    }
  };

  const handleToggleMic = () => {
    if (micListening) {
      stopMicRef.current?.();
      stopMicRef.current = null;
      setMicListening(false);
      return;
    }
    const stop = startVoiceRecognition({
      language: voiceConfig?.language ?? 'es',
      onTranscript: (text, isFinal) => {
        setInput(text);
        if (isFinal) {
          stopMicRef.current = null;
          setMicListening(false);
        }
      },
      onEnd: () => {
        setMicListening(false);
        stopMicRef.current = null;
      },
    });
    if (stop) {
      stopMicRef.current = stop;
      setMicListening(true);
    }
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
        <div className="flex items-center gap-1 shrink-0">
          {onOpenAiPermissions && (
            <button
              type="button"
              onClick={onOpenAiPermissions}
              title="Permisos y voz de IA"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Settings2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Cerrar panel Helper"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-6 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-1 py-1 gap-0.5 shrink-0">
        {[
          { id: 'chat', label: 'Chat', icon: MessageSquare },
          { id: 'summary', label: 'Resum.', icon: FileText },
          { id: 'comments', label: `Notas`, icon: MessageSquareQuote },
          { id: 'fonts', label: 'Fuen.', icon: Type },
          { id: 'audio', label: 'Audio', icon: AudioLines },
          { id: 'vision', label: 'Capas', icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              title={tab.label}
              onClick={() => onChangeSection(tab.id as HelperPanelSection)}
              className={`h-9 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9px] font-medium whitespace-nowrap transition-colors cursor-pointer relative ${
                active
                  ? 'bg-[#EDE9FE] dark:bg-violet-950/70 text-[#6D28D9] dark:text-violet-200 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tab.id === 'comments' && pageComments.length > 0 && (
                <span className="absolute top-0.5 right-1 w-3.5 h-3.5 rounded-full bg-[var(--layco-accent)] text-white text-[8px] font-bold flex items-center justify-center">
                  {pageComments.length}
                </span>
              )}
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
                      {msg.actionTag && msg.role === 'assistant' && (
                        <span className="text-[9px] font-semibold layco-accent-text mb-0.5 px-1">
                          {msg.actionTag}
                        </span>
                      )}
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
                      {msg.role === 'assistant' && (
                        <div className="flex items-center gap-2 mt-1 px-1 flex-wrap">
                          {voiceConfig?.enabled !== false && (
                            <button
                              type="button"
                              onClick={() =>
                                speakCompanionText(
                                  msg.text,
                                  voiceConfig ?? {
                                    enabled: true,
                                    language: 'es',
                                    gender: 'female',
                                    rate: 1.02,
                                    autoSpeak: false,
                                    listenContinuous: false,
                                  }
                                )
                              }
                              className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-[var(--layco-accent)] cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>Escuchar</span>
                            </button>
                          )}
                          {msg.webSources?.map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-[var(--layco-accent)] max-w-[160px] truncate"
                            >
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">{src.title || src.url}</span>
                            </a>
                          ))}
                        </div>
                      )}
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
              <button
                type="button"
                onClick={handleToggleMic}
                title={micListening ? 'Detener dictado' : 'Hablar por voz'}
                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer border ${
                  micListening
                    ? 'bg-red-500 text-white border-red-500 animate-pulse'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[var(--layco-accent)]'
                }`}
              >
                {micListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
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
                placeholder={micListening ? 'Escuchando tu voz...' : modeMeta.placeholder}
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
            {aiPermissions && (
              <div className="px-3 py-1 border-t border-slate-100 dark:border-slate-800 text-[9px] text-slate-400 flex items-center justify-between">
                <span>
                  {aiPermissions.allowWebSearch ? 'Internet activo' : 'Sin internet'} ·{' '}
                  {aiPermissions.autoApplyEdits ? 'Edición autónoma ON' : 'Pide permiso al editar'}
                </span>
                {onOpenAiPermissions && (
                  <button
                    type="button"
                    onClick={onOpenAiPermissions}
                    className="layco-accent-text hover:underline cursor-pointer"
                  >
                    Permisos
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* 1B. DOCUMENT SUMMARY & CITED COMMENTS SECTION */}
      {section === 'summary' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 select-text">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-800/50 space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Resumen de documento y citas</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Analiza todo el proyecto, extrae puntos clave y genera citas con comentarios flotantes directamente en tus párrafos.
            </p>
          </div>

          <button
            type="button"
            disabled={summaryBusy}
            onClick={() => void handleGenerateDocumentSummary()}
            className="w-full h-9 rounded-xl layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            {summaryBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{summaryBusy ? 'Resumiendo documento...' : 'Resumir y generar citas'}</span>
          </button>

          {summaryError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl p-2.5">
              {summaryError}
            </p>
          )}

          {summaryResult ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span className="font-bold text-slate-900 dark:text-white">Resumen ejecutivo</span>
                  <span>
                    {summaryResult.readingMinutes ?? 1} min lectura
                    {summaryResult.tone ? ` · ${summaryResult.tone}` : ''}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {summaryResult.summary}
                </p>
              </div>

              {summaryResult.keyPoints?.length > 0 && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white">Puntos clave</p>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-slate-200 list-disc pl-4">
                    {summaryResult.keyPoints.map((kp, i) => (
                      <li key={i}>{kp}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summaryResult.comments?.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                      Citas y comentarios sugeridos
                    </p>
                    {onAddCommentFromSummary && (
                      <button
                        type="button"
                        onClick={() => summaryResult.comments.forEach((c) => onAddCommentFromSummary(c))}
                        className="text-[10px] font-semibold layco-accent-text hover:underline cursor-pointer"
                      >
                        Anclar todos
                      </button>
                    )}
                  </div>
                  {summaryResult.comments.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-1.5"
                    >
                      <span className="inline-block text-[9px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                        {item.actionLabel || 'Comentario IA'}
                      </span>
                      <p className="text-[10px] italic text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/20 rounded px-2 py-1">
                        «{item.quote}»
                      </p>
                      <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                        {item.comment}
                      </p>
                      {onAddCommentFromSummary && (
                        <button
                          type="button"
                          onClick={() => onAddCommentFromSummary(item)}
                          className="h-6 px-2.5 rounded-lg border border-[var(--layco-accent-border)] bg-[var(--layco-accent-soft)] text-[10px] font-semibold layco-accent-text cursor-pointer"
                        >
                          + Poner burbuja en hoja
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : project.aiSummaryCache?.summary ? (
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-1.5 text-xs">
              <p className="text-[10px] font-semibold text-slate-400">Último resumen guardado</p>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                {project.aiSummaryCache.summary}
              </p>
            </div>
          ) : null}
        </div>
      )}

      {/* 1C. INLINE COMMENTS & THREADS SECTION */}
      {section === 'comments' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-3 select-text">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-800/50 space-y-2">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <MessageSquareQuote className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Comentarios y citas ({pageComments.length})</span>
            </h3>
            <p className="text-[10px] text-slate-500">
              Selecciona texto en la hoja y haz clic derecho → <strong>Dejar comentario</strong>, o agrega una nota rápida aquí:
            </p>
            {onAddManualComment && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualCommentText.trim()) return;
                  onAddManualComment(selectionContext.selectedText || '', manualCommentText.trim());
                  setManualCommentText('');
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={manualCommentText}
                  onChange={(e) => setManualCommentText(e.target.value)}
                  placeholder="Escribe un comentario o duda..."
                  className="flex-1 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#6D28D9]"
                />
                <button
                  type="submit"
                  disabled={!manualCommentText.trim()}
                  className="h-8 px-2.5 rounded-lg text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                  style={{ backgroundColor: accentColor }}
                >
                  +
                </button>
              </form>
            )}
          </div>

          {pageComments.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No hay comentarios en esta página aún.
            </p>
          ) : (
            <div className="space-y-2.5">
              {pageComments.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onSelectCommentOnPage?.(c.id)}
                  className={`p-3 rounded-xl border space-y-2 transition-colors cursor-pointer ${
                    c.resolved
                      ? 'opacity-65 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[var(--layco-accent)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 truncate">
                      {c.actionLabel || (c.author === 'ai' ? 'Comentario IA' : 'Tu nota')}
                    </span>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {onToggleCommentResolved && (
                        <button
                          type="button"
                          onClick={() => onToggleCommentResolved(c.id)}
                          title="Resolver"
                          className="p-1 rounded hover:bg-emerald-500/10 text-emerald-600 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteComment && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(c.id)}
                          title="Eliminar"
                          className="p-1 rounded hover:bg-red-500/10 text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {c.quote && (
                    <p className="text-[10px] italic text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/20 rounded px-2 py-1 line-clamp-2">
                      «{c.quote}»
                    </p>
                  )}
                  <div className="space-y-1.5">
                    {c.messages.map((m) => (
                      <div key={m.id} className="text-[11px] leading-relaxed">
                        <strong className="text-slate-800 dark:text-white">{m.authorName}: </strong>
                        <span className="text-slate-600 dark:text-slate-300">{m.text}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                    {onAskAiCommentOpinion && (
                      <button
                        type="button"
                        disabled={askingCommentId === c.id}
                        onClick={async () => {
                          setAskingCommentId(c.id);
                          try {
                            await onAskAiCommentOpinion(c.id);
                          } finally {
                            setAskingCommentId(null);
                          }
                        }}
                        className="h-6 px-2 rounded-lg border border-[var(--layco-accent-border)] bg-[var(--layco-accent-soft)] text-[10px] font-semibold layco-accent-text inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {askingCommentId === c.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>Pedir opinión</span>
                      </button>
                    )}
                    {onReplyComment && (
                      <form
                        className="flex-1 flex gap-1"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const txt = (commentReplyDrafts[c.id] || '').trim();
                          if (!txt) return;
                          onReplyComment(c.id, txt);
                          setCommentReplyDrafts((prev) => ({ ...prev, [c.id]: '' }));
                        }}
                      >
                        <input
                          type="text"
                          value={commentReplyDrafts[c.id] || ''}
                          onChange={(e) =>
                            setCommentReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          placeholder="Responder..."
                          className="flex-1 min-w-0 h-6 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-[10px]"
                        />
                        <button
                          type="submit"
                          className="h-6 px-2 rounded text-white text-[10px] cursor-pointer"
                          style={{ backgroundColor: accentColor }}
                        >
                          <Send className="w-2.5 h-2.5" />
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
