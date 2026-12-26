import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Command,
  Copy,
  ExternalLink,
  FastForward,
  FileAudio,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquareQuote,
  Mic,
  MicOff,
  Phone,
  Send,
  Settings2,
  Trash2,
  Type,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { extractDocumentFontsExcludingImages } from '../lib/fontAnalyzer';
import {
  HELPER_SLASH_COMMANDS,
  type HelperChatMessage,
  type HelperChatMode,
  type HelperDocumentSummaryResponse,
  type HelperFontAuditResponse,
  type HelperPendingEdit,
  type HelperSelectionContext,
  type HelperSlashCommand,
  type HelperSummaryCommentDto,
  type HelperVisionLayerDto,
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
  onOpenCallMode?: () => void;
  voiceConfig?: AiVoiceConfig;
  aiPermissions?: AiPermissionsConfig;
}

const SECTION_TABS: Array<{ id: HelperPanelSection; label: string }> = [
  { id: 'chat', label: 'Chat' },
  { id: 'summary', label: 'Resumen' },
  { id: 'comments', label: 'Notas' },
  { id: 'fonts', label: 'Fuentes' },
  { id: 'audio', label: 'Audio' },
  { id: 'vision', label: 'Visión' },
];

const QUICK_CHAT_MODES: Array<{ id: HelperChatMode; label: string }> = [
  { id: 'companion', label: 'Compañero' },
  { id: 'edit', label: 'Editar' },
  { id: 'summary', label: 'Análisis' },
  { id: 'general', label: 'Guía' },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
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
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ dataUrl: originalUrl, mimeType: file.type || 'image/jpeg' });
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({ dataUrl: canvas.toDataURL('image/jpeg', quality), mimeType: 'image/jpeg' });
    };
    img.onerror = () => resolve({ dataUrl: originalUrl, mimeType: file.type || 'image/png' });
    img.src = originalUrl;
  });
}

async function safeParseJsonResponse(resp: Response): Promise<Record<string, unknown>> {
  const text = await resp.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { error: text.trim().slice(0, 200) || `Error HTTP ${resp.status}` };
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
  onOpenCallMode,
  voiceConfig,
  aiPermissions,
}) => {
  const [input, setInput] = useState('');
  const [commandIndex, setCommandIndex] = useState(0);
  const [showCommandsForced, setShowCommandsForced] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const stopMicRef = useRef<(() => void) | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  // Summary & comments
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryResult, setSummaryResult] = useState<HelperDocumentSummaryResponse | null>(null);
  const [manualCommentText, setManualCommentText] = useState('');
  const [commentReplyDrafts, setCommentReplyDrafts] = useState<Record<string, string>>({});
  const [askingCommentId, setAskingCommentId] = useState<string | null>(null);

  // Fonts
  const [fontAudit, setFontAudit] = useState<HelperFontAuditResponse | null>(null);
  const [fontBusy, setFontBusy] = useState(false);
  const [fontError, setFontError] = useState<string | null>(null);

  // Audio
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [audioBusy, setAudioBusy] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [transcriptText, setTranscriptText] = useState('');
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  // Vision
  const visionInputRef = useRef<HTMLInputElement | null>(null);
  const [visionPreviewUrl, setVisionPreviewUrl] = useState<string | null>(null);
  const [visionBusy, setVisionBusy] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [visionSummary, setVisionSummary] = useState<string | null>(null);
  const [visionLayerCount, setVisionLayerCount] = useState(0);

  const localFonts = useMemo(
    () => extractDocumentFontsExcludingImages(project, page),
    [project, page]
  );

  // Detect `@/` or leading `/` command palette
  const slashMatch = useMemo(() => {
    const m = input.match(/(?:^|\s)(@\/[^\s]*|\/[^\s]*)$/);
    if (m) return m[1].toLowerCase();
    return null;
  }, [input]);

  const commandPaletteOpen = showCommandsForced || slashMatch !== null;

  const filteredCommands = useMemo(() => {
    const q = (slashMatch || '').replace(/^@?\//, '').trim().toLowerCase();
    if (!q) return HELPER_SLASH_COMMANDS;
    return HELPER_SLASH_COMMANDS.filter(
      (cmd) =>
        cmd.command.toLowerCase().includes(q) ||
        cmd.title.toLowerCase().includes(q) ||
        cmd.categoryLabel.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q)
    );
  }, [slashMatch]);

  const groupedCommands = useMemo(() => {
    const map = new Map<string, HelperSlashCommand[]>();
    for (const cmd of filteredCommands) {
      const list = map.get(cmd.categoryLabel) ?? [];
      list.push(cmd);
      map.set(cmd.categoryLabel, list);
    }
    return Array.from(map.entries());
  }, [filteredCommands]);

  if (!open) return null;

  const openCommentsCount = pageComments.filter((c) => !c.resolved).length;

  const applySlashCommand = (cmd: HelperSlashCommand) => {
    setShowCommandsForced(false);
    setCommandIndex(0);
    if (cmd.action === 'open-call') {
      setInput('');
      onOpenCallMode?.();
      return;
    }
    if (cmd.action === 'open-summary') {
      setInput('');
      onChangeSection('summary');
      return;
    }
    if (cmd.action === 'open-comments') {
      setInput('');
      onChangeSection('comments');
      return;
    }
    onChangeChatMode(cmd.targetMode);
    const cleanedBase = slashMatch
      ? input.slice(0, input.length - slashMatch.length).trimEnd()
      : input.trimEnd();
    const nextText = cleanedBase
      ? `${cleanedBase} ${cmd.promptTemplate}`
      : cmd.promptTemplate;
    setInput(nextText);
    window.setTimeout(() => {
      composerRef.current?.focus();
    }, 10);
  };

  const handleSubmitChat = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    setShowCommandsForced(false);
    setInput('');
    await onSendChatPrompt(trimmed);
  };

  const extractFullDocPlainText = () => {
    if (project.projectType === 'screenplay' && project.screenplay) {
      return project.screenplay.blocks
        .map((b) => `[${b.type.toUpperCase()}] ${b.text}`.trim())
        .filter(Boolean)
        .join('\n')
        .trim();
    }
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
          pageTitle: page.title,
          language: voiceConfig?.language ?? 'es',
        }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) throw new Error(String(data.error || 'Error al generar resumen.'));
      const typed = data as unknown as HelperDocumentSummaryResponse;
      setSummaryResult(typed);
      onSaveSummaryCache?.(typed.summary, typed.keyPoints ?? []);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'No se pudo resumir el documento.');
    } finally {
      setSummaryBusy(false);
    }
  };

  const handleAnalyzeFonts = async () => {
    setFontError(null);
    setFontBusy(true);
    try {
      const resp = await fetch('/api/helper/analyze-fonts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fonts: localFonts, pageTitle: page.title }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) throw new Error(String(data.error || 'Error al analizar fuentes.'));
      setFontAudit(data as unknown as HelperFontAuditResponse);
    } catch (err) {
      setFontError(err instanceof Error ? err.message : 'No se pudo analizar la tipografía.');
    } finally {
      setFontBusy(false);
    }
  };

  const handleTranscribeFile = async (file: File) => {
    setAudioError(null);
    setAudioFileName(file.name);
    setAudioBusy(true);
    try {
      const dataUrl = await fileToBase64(file);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const resp = await fetch('/api/helper/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64, mimeType: file.type, fileName: file.name }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) throw new Error(String(data.error || 'Error transcribiendo audio.'));
      setTranscriptText(String(data.text || ''));
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'No se pudo transcribir.');
    } finally {
      setAudioBusy(false);
    }
  };

  const handleAnalyzeVisionFile = async (file: File) => {
    setVisionError(null);
    setVisionBusy(true);
    try {
      const prepared = await prepareVisionImageDataUrl(file);
      setVisionPreviewUrl(prepared.dataUrl);
      const base64 = prepared.dataUrl.includes(',')
        ? prepared.dataUrl.split(',')[1]
        : prepared.dataUrl;
      const resp = await fetch('/api/helper/image-to-editable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: prepared.mimeType,
          pageWidthMm: page.widthMm,
          pageHeightMm: page.heightMm,
        }),
      });
      const data = await safeParseJsonResponse(resp);
      if (!resp.ok) throw new Error(String(data.error || 'Error al reconstruir imagen.'));
      const layers = Array.isArray(data.layers) ? (data.layers as HelperVisionLayerDto[]) : [];
      const summary = String(data.summary || `Se generaron ${layers.length} capas editables.`);
      setVisionSummary(summary);
      setVisionLayerCount(layers.length);
      if (layers.length > 0) {
        onApplyVisionLayers(layers, summary);
      }
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : 'No se pudo analizar la imagen.');
    } finally {
      setVisionBusy(false);
    }
  };

  const toggleMic = () => {
    if (micListening) {
      stopMicRef.current?.();
      stopMicRef.current = null;
      setMicListening(false);
      return;
    }
    const stop = startVoiceRecognition({
      language: voiceConfig?.language ?? 'es',
      continuous: false,
      onTranscript: (txt, isFinal) => {
        setInput(txt);
        if (isFinal) setMicListening(false);
      },
      onEnd: () => setMicListening(false),
      onError: () => setMicListening(false),
    });
    if (stop) {
      stopMicRef.current = stop;
      setMicListening(true);
    }
  };

  const targetContextLabel =
    project.projectType === 'screenplay'
      ? `Guion · ${project.screenplay?.blocks.length ?? 0} bloques`
      : selectionContext.mode === 'text-selection'
        ? 'Selección de texto'
        : selectionContext.mode === 'textbox'
          ? selectionContext.elementName || 'Cuadro de texto'
          : selectionContext.mode === 'shape'
            ? selectionContext.elementName || 'Elemento'
            : `Hoja · ${page.elements.length} obj.`;

  return (
    <aside
      data-no-context-menu="true"
      className="w-[348px] shrink-0 h-full flex flex-col border-l border-[var(--layco-border)] bg-[var(--layco-panel-base)] text-slate-900 dark:text-zinc-100 select-text"
    >
      {/* Clean Single-Row Header */}
      <header className="shrink-0 h-12 px-4 border-b border-[var(--layco-border)] flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-baseline gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Helper
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            {targetContextLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onOpenCallMode && (
            <button
              type="button"
              onClick={onOpenCallMode}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-semibold layco-accent-btn cursor-pointer whitespace-nowrap"
              title="Iniciar llamada de voz con voz natural Gemini"
            >
              <Phone className="w-3 h-3" />
              <span>Llamar</span>
            </button>
          )}
          {onOpenAiPermissions && (
            <button
              type="button"
              onClick={onOpenAiPermissions}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              title="Permisos y voz del asistente"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            title="Cerrar Helper"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Clean Underline Navigation */}
      <nav className="shrink-0 px-3 border-b border-[var(--layco-border)] flex items-center gap-1 overflow-x-auto">
        {SECTION_TABS.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSection(tab.id)}
              className={`relative h-9 px-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === 'comments' && openCommentsCount > 0 && (
                <span className="ml-1 text-[10px] font-mono tabular-nums text-slate-400 dark:text-zinc-500">
                  {openCommentsCount}
                </span>
              )}
              {active && (
                <span
                  className="absolute bottom-0 left-1 right-1 h-0.5 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Live Edit / Animation Bar */}
      {pendingEdit && (
        <div className="shrink-0 px-4 py-2.5 border-b border-[var(--layco-border)] bg-black/[0.025] dark:bg-white/[0.04] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
              {pendingEdit.isAnimating ? 'Escribiendo y ajustando en la hoja...' : 'Cambio aplicado en la hoja'}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 truncate">
              {pendingEdit.previousPlan || 'Revisa el resultado directo en el lienzo'}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {pendingEdit.isAnimating && (
              <button
                type="button"
                onClick={onAcceleratePendingEdit}
                className="h-6 px-2 rounded-md layco-neutral-btn text-[10.5px] font-medium cursor-pointer flex items-center gap-1"
                title="Terminar animación al instante"
              >
                <FastForward className="w-3 h-3" />
              </button>
            )}
            {onOpenReviewModal && (
              <button
                type="button"
                onClick={onOpenReviewModal}
                className="h-6 px-2 rounded-md layco-neutral-btn text-[10.5px] font-medium cursor-pointer"
              >
                Comparar
              </button>
            )}
            <button
              type="button"
              onClick={onDiscardPendingEdit}
              className="h-6 px-2 rounded-md text-[10.5px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            >
              Deshacer
            </button>
            <button
              type="button"
              onClick={onFinalizePendingEdit}
              className="h-6 px-2 rounded-md layco-accent-btn text-[10.5px] font-semibold cursor-pointer"
            >
              Listo
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: CHAT */}
      {section === 'chat' && (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Compact Segmented Mode Switch */}
          <div className="shrink-0 px-3 pt-2.5 pb-1.5">
            <div className="grid grid-cols-4 gap-0.5 p-0.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.05]">
              {QUICK_CHAT_MODES.map((m) => {
                const active = chatMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeChatMode(m.id)}
                    className={`h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#1E1E2A] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conversation Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
            {messages.length === 0 ? (
              <div className="pt-4 space-y-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {project.projectType === 'screenplay' ? '¿Qué escena escribimos hoy?' : '¿Qué editamos hoy?'}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                    {project.projectType === 'screenplay'
                      ? 'Puedo redactar escenas completas, pulir diálogos, añadir acotaciones, crear notas de director o revisar continuidad narrativa.'
                      : (
                        <>
                          Escribe <span className="font-mono text-slate-700 dark:text-zinc-200">@/</span> para ver comandos de texto, mover/agrupar objetos, plasmar formas en el texto o abrir el modo llamada.
                        </>
                      )}
                  </p>
                </div>

                {project.projectType === 'screenplay' ? (
                  <div className="divide-y divide-[var(--layco-border)] border-t border-b border-[var(--layco-border)]">
                    {[
                      ['Escribe una escena nueva', 'Insertar encabezado INT./EXT., acción y diálogo'],
                      ['Mejora el subtexto del diálogo', 'Pulir el bloque seleccionado manteniendo formato'],
                      ['Analiza ritmo y conflictos', 'Revisar tensión, ritmo y continuidad del guion'],
                      ['Añade una nota de escena', 'Fijar observación de dirección o revisión'],
                    ].map(([promptTxt, desc]) => (
                      <button
                        key={promptTxt}
                        type="button"
                        onClick={() => void onSendChatPrompt(promptTxt)}
                        className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:opacity-80 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-800 dark:text-zinc-100">
                            {promptTxt}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                            {desc}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--layco-border)] border-t border-b border-[var(--layco-border)]">
                    {[
                      ['@/texto mejorar', 'Mejorar redacción y jerarquía en la hoja'],
                      ['@/ordenar', 'Reorganizar objetos, grupos y márgenes'],
                      ['@/ajustar cuadrado', 'Plasmar imagen o forma dentro del texto'],
                      ['@/llamar', 'Abrir llamada con voz natural Gemini'],
                    ].map(([cmd, desc]) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => {
                          const found = HELPER_SLASH_COMMANDS.find((c) => c.command === cmd);
                          if (found) applySlashCommand(found);
                        }}
                        className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:opacity-80 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-mono font-medium text-slate-800 dark:text-zinc-100">
                            {cmd}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                            {desc}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.role === 'user' ? 'flex justify-end' : 'space-y-1.5'}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[88%] px-3.5 py-2 rounded-2xl rounded-tr-sm layco-accent-btn text-xs leading-relaxed">
                      {msg.text}
                    </div>
                  ) : (
                    <div className="space-y-1.5 pr-2">
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-zinc-500">
                        <span className="font-medium text-slate-600 dark:text-zinc-300">Helper</span>
                        {msg.actionTag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.actionTag}</span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (voiceConfig) {
                              speakCompanionText(msg.text, { ...voiceConfig, enabled: true });
                            }
                          }}
                          className="ml-auto p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                          title="Escuchar con voz natural"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-[12.5px] leading-relaxed text-slate-800 dark:text-zinc-200 whitespace-pre-wrap">
                        {msg.text}
                      </p>
                      {msg.webSources && msg.webSources.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                          {msg.webSources.map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-zinc-400 hover:underline max-w-full truncate"
                            >
                              <Globe className="w-3 h-3 shrink-0" />
                              <span className="truncate">{src.title || src.url}</span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Pensando y preparando cambios...</span>
              </div>
            )}
          </div>

          {/* @/ Command Palette + Sleek Composer */}
          <div className="relative shrink-0 p-3 border-t border-[var(--layco-border)]">
            {commandPaletteOpen && (
              <div className="absolute bottom-full left-3 right-3 mb-2 max-h-72 overflow-y-auto rounded-xl bg-[var(--layco-surface-elevated)] border border-[var(--layco-border)] shadow-2xl z-30">
                <div className="sticky top-0 px-3 py-2 border-b border-[var(--layco-border)] bg-[var(--layco-surface-elevated)] flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span className="font-medium">Comandos @/</span>
                  <button
                    type="button"
                    onClick={() => setShowCommandsForced(false)}
                    className="hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
                {groupedCommands.length === 0 ? (
                  <p className="px-3 py-4 text-xs text-slate-500 text-center">
                    Sin comandos que coincidan.
                  </p>
                ) : (
                  groupedCommands.map(([catLabel, cmds]) => (
                    <div key={catLabel} className="py-1">
                      <div className="px-3 py-1 text-[10.5px] font-semibold text-slate-400 dark:text-zinc-500">
                        {catLabel}
                      </div>
                      {cmds.map((cmd) => {
                        const flatIdx = filteredCommands.indexOf(cmd);
                        const selected = flatIdx === commandIndex;
                        return (
                          <button
                            key={cmd.command}
                            type="button"
                            onMouseEnter={() => setCommandIndex(flatIdx)}
                            onClick={() => applySlashCommand(cmd)}
                            className={`w-full px-3 py-2 text-left flex flex-col gap-0.5 cursor-pointer transition-colors ${
                              selected
                                ? 'bg-black/[0.06] dark:bg-white/[0.08]'
                                : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-slate-900 dark:text-white">
                                {cmd.title}
                              </span>
                              <span className="text-[10.5px] font-mono text-slate-400 dark:text-zinc-500">
                                {cmd.command}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                              {cmd.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            )}

            <form
              onSubmit={(e) => void handleSubmitChat(e)}
              className="rounded-xl border border-[var(--layco-border)] bg-white dark:bg-[#0D0D13] focus-within:border-[var(--layco-accent)] transition-colors"
            >
              <textarea
                ref={composerRef}
                rows={2}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setCommandIndex(0);
                }}
                onKeyDown={(e) => {
                  if (commandPaletteOpen && filteredCommands.length > 0) {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setCommandIndex((i) => (i + 1) % filteredCommands.length);
                      return;
                    }
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setCommandIndex((i) => (i - 1 + filteredCommands.length) % filteredCommands.length);
                      return;
                    }
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      setShowCommandsForced(false);
                      return;
                    }
                    if (e.key === 'Enter' && !e.shiftKey && (slashMatch || showCommandsForced)) {
                      const picked = filteredCommands[commandIndex];
                      if (picked && input.trim() === slashMatch) {
                        e.preventDefault();
                        applySlashCommand(picked);
                        return;
                      }
                    }
                  }
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmitChat();
                  }
                }}
                placeholder="Escribe o usa @/ para comandos..."
                className="w-full px-3 pt-2.5 pb-1 bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 resize-none focus:outline-none"
              />
              <div className="px-2 pb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowCommandsForced((v) => !v)}
                    className="h-7 px-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-[11px] font-mono text-slate-500 dark:text-zinc-400 flex items-center gap-1 cursor-pointer"
                    title="Abrir comandos @/"
                  >
                    <Command className="w-3 h-3" />
                    <span>@/</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`h-7 w-7 rounded-md flex items-center justify-center cursor-pointer ${
                      micListening
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                    title={micListening ? 'Detener dictado' : 'Dictar por micrófono'}
                  >
                    {micListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {aiPermissions?.allowWebSearch && (
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <button
                    type="submit"
                    disabled={!input.trim() || busy}
                    className="h-7 px-3 rounded-lg layco-accent-btn text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Send className="w-3 h-3" />
                    <span>Enviar</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: RESUMEN */}
      {section === 'summary' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Resumen y citas del documento
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Analiza todas tus hojas y genera observaciones que puedes anclar como burbujas en el margen.
            </p>
            <button
              type="button"
              disabled={summaryBusy}
              onClick={() => void handleGenerateDocumentSummary()}
              className="w-full h-9 rounded-lg layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {summaryBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              <span>{summaryBusy ? 'Analizando documento...' : 'Generar resumen y citas'}</span>
            </button>
          </div>

          {summaryError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{summaryError}</p>
          )}

          {summaryResult && (
            <div className="space-y-4 pt-2 border-t border-[var(--layco-border)]">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                  <span className="font-semibold text-slate-700 dark:text-zinc-200">Síntesis</span>
                  {summaryResult.tone && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Tono: {summaryResult.tone}</span>
                    </>
                  )}
                  {summaryResult.readingMinutes != null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{summaryResult.readingMinutes} min lectura</span>
                    </>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-slate-800 dark:text-zinc-200">
                  {summaryResult.summary}
                </p>
              </div>

              {summaryResult.keyPoints?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                    Puntos clave
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-zinc-300 list-disc pl-4">
                    {summaryResult.keyPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summaryResult.comments?.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[var(--layco-border)]">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                    Citas sugeridas ({summaryResult.comments.length})
                  </div>
                  {summaryResult.comments.map((c, idx) => (
                    <div
                      key={idx}
                      className="pb-3 border-b border-[var(--layco-border)] last:border-b-0 space-y-1.5"
                    >
                      <div className="text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                        {c.actionLabel || 'Observación de la IA'}
                      </div>
                      <blockquote className="text-[11.5px] italic text-slate-700 dark:text-zinc-300">
                        «{c.quote}»
                      </blockquote>
                      <p className="text-xs text-slate-800 dark:text-zinc-200">{c.comment}</p>
                      {onAddCommentFromSummary && (
                        <button
                          type="button"
                          onClick={() => onAddCommentFromSummary(c)}
                          className="text-[11px] font-semibold hover:underline cursor-pointer"
                          style={{ color: accentColor }}
                        >
                          Fijar como burbuja en la hoja
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NOTAS / COMENTARIOS */}
      {section === 'comments' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {onAddManualComment && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const txt = manualCommentText.trim();
                if (!txt) return;
                const quote =
                  selectionContext.selectedText?.trim() ||
                  page.title ||
                  'Nota general de la hoja';
                onAddManualComment(quote, txt);
                setManualCommentText('');
              }}
              className="space-y-2 pb-4 border-b border-[var(--layco-border)]"
            >
              <textarea
                rows={2}
                value={manualCommentText}
                onChange={(e) => setManualCommentText(e.target.value)}
                placeholder="Deja un comentario sobre el texto seleccionado o esta página..."
                className="w-full p-2.5 rounded-lg border border-[var(--layco-border)] bg-white dark:bg-[#0D0D13] text-xs focus:outline-none focus:border-[var(--layco-accent)] resize-none"
              />
              <button
                type="submit"
                disabled={!manualCommentText.trim()}
                className="w-full h-8 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                Anclar comentario
              </button>
            </form>
          )}

          {pageComments.length === 0 ? (
            <div className="py-8 text-center space-y-2 text-slate-500 dark:text-zinc-400">
              <MessageSquareQuote className="w-6 h-6 mx-auto opacity-50" />
              <p className="text-xs">
                Sin comentarios en esta hoja. Selecciona un párrafo y elige «Dejar comentario» con clic derecho.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--layco-border)]">
              {pageComments.map((c) => {
                const draft = commentReplyDrafts[c.id] ?? '';
                return (
                  <div key={c.id} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectCommentOnPage?.(c.id)}
                        className="text-left min-w-0 cursor-pointer"
                      >
                        <div className="text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                          {c.actionLabel || (c.author === 'ai' ? 'Helper IA' : 'Tu nota')}
                          {c.resolved ? ' · Resuelto' : ''}
                        </div>
                        <p className="text-[11.5px] italic text-slate-700 dark:text-zinc-300 truncate">
                          «{c.quote}»
                        </p>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleCommentResolved?.(c.id)}
                          className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-emerald-600 cursor-pointer"
                          title={c.resolved ? 'Reabrir' : 'Marcar resuelto'}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteComment?.(c.id)}
                          className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {c.messages.map((m) => (
                        <p
                          key={m.id}
                          className="text-xs leading-relaxed text-slate-800 dark:text-zinc-200"
                        >
                          <strong className="font-semibold text-slate-600 dark:text-zinc-300">
                            {m.authorName}:
                          </strong>{' '}
                          {m.text}
                        </p>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setCommentReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && draft.trim()) {
                            onReplyComment?.(c.id, draft.trim());
                            setCommentReplyDrafts((prev) => ({ ...prev, [c.id]: '' }));
                          }
                        }}
                        placeholder="Responder..."
                        className="flex-1 h-7 px-2.5 rounded-md border border-[var(--layco-border)] bg-white dark:bg-[#0D0D13] text-[11px] focus:outline-none"
                      />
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
                          className="h-7 px-2 rounded-md layco-neutral-btn text-[10.5px] font-medium cursor-pointer"
                        >
                          {askingCommentId === c.id ? '...' : 'Opinión IA'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FUENTES */}
      {section === 'fonts' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Auditoría tipográfica
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Detecta las fuentes activas en el texto real de tu documento (sin imágenes).
            </p>
            <button
              type="button"
              disabled={fontBusy}
              onClick={() => void handleAnalyzeFonts()}
              className="w-full h-9 rounded-lg layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {fontBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Type className="w-3.5 h-3.5" />}
              <span>Analizar tipografía con IA</span>
            </button>
          </div>
          {fontError && <p className="text-xs text-rose-600">{fontError}</p>}

          <div className="divide-y divide-[var(--layco-border)] border-t border-[var(--layco-border)]">
            {localFonts.fontsSummary.map((f) => (
              <div key={f.fontFamily} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium truncate" style={{ fontFamily: f.fontFamily }}>
                  {f.fontFamily}
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 shrink-0 tabular-nums">
                  {f.sizesPt.join(', ')} pt
                </span>
              </div>
            ))}
          </div>

          {fontAudit && (
            <div className="space-y-3 pt-3 border-t border-[var(--layco-border)]">
              <p className="text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                {fontAudit.summary}
              </p>
              {fontAudit.recommendations.map((rec, i) => (
                <div key={i} className="pb-3 border-b border-[var(--layco-border)] last:border-b-0 space-y-1">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {rec.title}
                  </div>
                  <p className="text-[11.5px] text-slate-600 dark:text-zinc-400">
                    {rec.description}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyFontRecommendation({
                        fontFamily: rec.suggestedFontFamily,
                        fontSizePt: rec.suggestedSizePt,
                        color: rec.suggestedColor,
                      })
                    }
                    className="text-[11px] font-semibold hover:underline cursor-pointer"
                    style={{ color: accentColor }}
                  >
                    Aplicar sugerencia
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AUDIO */}
      {section === 'audio' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Transcribir audio a texto
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Sube una nota de voz (MP3, WAV, M4A, OGG, WebM) para convertirla en texto editable.
            </p>
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleTranscribeFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={audioBusy}
              onClick={() => audioInputRef.current?.click()}
              className="w-full h-9 rounded-lg layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {audioBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileAudio className="w-3.5 h-3.5" />}
              <span>{audioBusy ? 'Transcribiendo...' : 'Subir audio'}</span>
            </button>
            {audioFileName && (
              <p className="text-[11px] text-slate-500 truncate">{audioFileName}</p>
            )}
            {audioError && <p className="text-xs text-rose-600">{audioError}</p>}
          </div>

          {transcriptText && (
            <div className="space-y-2 pt-3 border-t border-[var(--layco-border)]">
              <textarea
                rows={7}
                value={transcriptText}
                onChange={(e) => setTranscriptText(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[var(--layco-border)] bg-white dark:bg-[#0D0D13] text-xs focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onInsertTranscription(transcriptText)}
                  className="flex-1 h-8 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  Insertar en la hoja
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(transcriptText);
                    setCopiedTranscript(true);
                    window.setTimeout(() => setCopiedTranscript(false), 1800);
                  }}
                  className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  {copiedTranscript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copiar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: VISIÓN */}
      {section === 'vision' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Imagen a capas editables
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Convierte un flyer o captura en formas y bloques de texto separados en una hoja nueva.
            </p>
            <input
              ref={visionInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleAnalyzeVisionFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={visionBusy}
              onClick={() => visionInputRef.current?.click()}
              className="w-full h-9 rounded-lg layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {visionBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{visionBusy ? 'Reconstruyendo...' : 'Subir captura o diseño'}</span>
            </button>
            {visionError && <p className="text-xs text-rose-600">{visionError}</p>}
          </div>

          {visionPreviewUrl && (
            <div className="space-y-2 pt-2 border-t border-[var(--layco-border)]">
              <img
                src={visionPreviewUrl}
                alt="Vista previa analizada"
                className="w-full max-h-44 object-contain rounded-lg border border-[var(--layco-border)] bg-white"
              />
              {visionSummary && (
                <p className="text-xs text-slate-700 dark:text-zinc-300 flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>{visionSummary} ({visionLayerCount} capas)</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
