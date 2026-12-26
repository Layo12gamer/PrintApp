import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Camera,
  ExternalLink,
  Maximize2,
  MessageSquareQuote,
  Mic,
  MicOff,
  Send,
  Settings2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { HelperChatMessage } from '../lib/helperTypes';
import {
  startVoiceRecognition,
  stopCompanionSpeech,
} from '../lib/voiceCompanion';
import type { AiPermissionsConfig, AiVoiceConfig } from '../types/print';

interface CompanionQuickWidgetProps {
  accentColor: string;
  messages: HelperChatMessage[];
  busy: boolean;
  proactivePrompt: string | null;
  quickReplies: string[];
  commentsCount: number;
  voiceConfig: AiVoiceConfig;
  permissions: AiPermissionsConfig;
  isSpeaking: boolean;
  onDismissProactive: () => void;
  onSendMessage: (text: string) => Promise<void>;
  onOpenFullHelper: (section?: 'chat' | 'summary' | 'comments' | 'fonts' | 'audio' | 'vision') => void;
  onOpenPermissionsSettings: () => void;
  onToggleVoiceGender: () => void;
  onToggleVoiceLang: () => void;
  onToggleAutoSpeak: () => void;
  onStopSpeaking: () => void;
  onTriggerCheckNow: () => void;
}

export const CompanionQuickWidget: React.FC<CompanionQuickWidgetProps> = ({
  accentColor,
  messages,
  busy,
  proactivePrompt,
  quickReplies,
  commentsCount,
  voiceConfig,
  permissions,
  isSpeaking,
  onDismissProactive,
  onSendMessage,
  onOpenFullHelper,
  onOpenPermissionsSettings,
  onToggleVoiceGender,
  onToggleVoiceLang,
  onToggleAutoSpeak,
  onStopSpeaking,
  onTriggerCheckNow,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const stopRecRef = useRef<(() => void) | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages.length, expanded, busy]);

  useEffect(() => {
    return () => {
      stopRecRef.current?.();
      stopCompanionSpeech();
    };
  }, []);

  const handleSend = async (textOverride?: string) => {
    const val = (textOverride ?? input).trim();
    if (!val || busy) return;
    setInput('');
    onDismissProactive();
    await onSendMessage(val);
  };

  const toggleMic = () => {
    setVoiceError(null);
    if (listening) {
      stopRecRef.current?.();
      stopRecRef.current = null;
      setListening(false);
      return;
    }
    const stopFn = startVoiceRecognition({
      language: voiceConfig.language,
      continuous: false,
      onTranscript: (text, isFinal) => {
        setInput(text);
        if (isFinal) {
          stopRecRef.current = null;
          setListening(false);
          void handleSend(text);
        }
      },
      onEnd: () => {
        setListening(false);
        stopRecRef.current = null;
      },
      onError: (msg) => {
        setVoiceError(msg);
        setListening(false);
      },
    });
    if (stopFn) {
      stopRecRef.current = stopFn;
      setListening(true);
    }
  };

  const recentMessages = messages.slice(-6);

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2 pointer-events-none select-none">
      {/* Proactive friendly bubble when collapsed */}
      {!expanded && proactivePrompt && (
        <div className="pointer-events-auto max-w-[290px] rounded-2xl border border-[var(--layco-accent-border)] layco-panel shadow-xl p-3 space-y-2 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold layco-accent-text">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Helper</span>
            </div>
            <button
              type="button"
              onClick={onDismissProactive}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed">
            {proactivePrompt}
          </p>
          {quickReplies.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {quickReplies.slice(0, 3).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setExpanded(true);
                    void handleSend(q);
                  }}
                  className="px-2 py-1 rounded-lg border border-[var(--layco-accent-border)] bg-[var(--layco-accent-soft)] text-[10px] font-medium layco-accent-text hover:opacity-90 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setExpanded(true);
                onDismissProactive();
              }}
              className="text-[11px] font-semibold layco-accent-text hover:underline cursor-pointer"
            >
              Responder aquí
            </button>
            <button
              type="button"
              onClick={() => {
                onDismissProactive();
                onOpenFullHelper('chat');
              }}
              className="text-[10px] text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 cursor-pointer"
            >
              Abrir panel completo
            </button>
          </div>
        </div>
      )}

      {/* Expanded quick companion chat drawer */}
      {expanded && (
        <div className="pointer-events-auto w-[332px] max-w-[calc(100vw-2rem)] h-[430px] max-h-[70vh] rounded-2xl border border-[var(--layco-border)] layco-panel shadow-2xl flex flex-col overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[var(--layco-border)] layco-header-grad flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-7 h-7 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  Compañero IA · Chat rápido
                </p>
                <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                  {voiceConfig.language.toUpperCase()} · Voz {voiceConfig.gender === 'female' ? 'Femenina' : 'Masculina'}
                  {permissions.allowWebSearch ? ' · Internet' : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Permisos de IA"
                onClick={onOpenPermissionsSettings}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#191922] cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Expandir al panel completo"
                onClick={() => {
                  setExpanded(false);
                  onOpenFullHelper('chat');
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#191922] cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Minimizar"
                onClick={() => setExpanded(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#191922] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Voice & Action Bar */}
          <div className="px-2.5 py-1.5 border-b border-[var(--layco-border)] flex items-center gap-1 flex-wrap bg-slate-50/70 dark:bg-[#0D0D13]">
            <button
              type="button"
              onClick={onToggleVoiceLang}
              className="px-2 py-0.5 rounded-md border border-[var(--layco-border)] text-[10px] font-semibold text-slate-700 dark:text-zinc-200 cursor-pointer"
              title="Cambiar idioma de voz"
            >
              {voiceConfig.language === 'es' ? 'ES' : 'EN'}
            </button>
            <button
              type="button"
              onClick={onToggleVoiceGender}
              className="px-2 py-0.5 rounded-md border border-[var(--layco-border)] text-[10px] font-semibold text-slate-700 dark:text-zinc-200 cursor-pointer"
              title="Alternar voz masculina / femenina"
            >
              {voiceConfig.gender === 'female' ? 'Voz F' : 'Voz M'}
            </button>
            <button
              type="button"
              onClick={isSpeaking ? onStopSpeaking : onToggleAutoSpeak}
              className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                voiceConfig.autoSpeak || isSpeaking
                  ? 'layco-pill-active'
                  : 'border-[var(--layco-border)] text-slate-500'
              }`}
              title={isSpeaking ? 'Detener lectura' : 'Respuesta por voz automática'}
            >
              {voiceConfig.autoSpeak || isSpeaking ? (
                <Volume2 className="w-3 h-3" />
              ) : (
                <VolumeX className="w-3 h-3" />
              )}
              <span>{isSpeaking ? 'Hablando' : 'Auto'}</span>
            </button>
            <button
              type="button"
              onClick={onTriggerCheckNow}
              className="ml-auto px-2 py-0.5 rounded-md border border-[var(--layco-border)] text-[10px] font-medium layco-accent-text inline-flex items-center gap-1 cursor-pointer"
              title="Pedir opinión rápida de la hoja actual"
            >
              <Camera className="w-3 h-3" />
              <span>Opinar</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenFullHelper('comments')}
              className="px-2 py-0.5 rounded-md border border-[var(--layco-border)] text-[10px] font-medium text-slate-600 dark:text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
              title="Ver comentarios del documento"
            >
              <MessageSquareQuote className="w-3 h-3" />
              <span>{commentsCount}</span>
            </button>
          </div>

          {/* Messages */}
          <div ref={feedRef} className="flex-1 overflow-y-auto p-3 space-y-2.5 select-text">
            {recentMessages.length === 0 ? (
              <div className="p-3 rounded-xl border border-dashed border-[var(--layco-border)] text-xs text-slate-500 dark:text-zinc-400 space-y-2">
                <p>
                  ¡Hola! Estoy aquí mientras armas tu documento. Pregúntame lo que quieras, háblame por micrófono o toca <strong className="text-slate-800 dark:text-white">Opinar</strong> para que eche un vistazo a tu hoja.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenFullHelper('summary')}
                    className="px-2 py-1 rounded-lg bg-[var(--layco-accent-soft)] layco-accent-text text-[10px] font-semibold cursor-pointer"
                  >
                    Resumir documento
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSend('¿Qué opinas de lo que llevo en esta hoja?')}
                    className="px-2 py-1 rounded-lg border border-[var(--layco-border)] text-[10px] font-medium cursor-pointer"
                  >
                    ¿Qué opinas?
                  </button>
                </div>
              </div>
            ) : (
              recentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {msg.actionTag && msg.role === 'assistant' && (
                    <span className="text-[9px] font-semibold layco-accent-text mb-0.5 px-1">
                      {msg.actionTag}
                    </span>
                  )}
                  <div
                    className={`max-w-[90%] rounded-xl px-2.5 py-1.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'text-white'
                        : 'bg-slate-100 dark:bg-[#171722] text-slate-800 dark:text-zinc-100 border border-[var(--layco-border)]'
                    }`}
                    style={msg.role === 'user' ? { backgroundColor: accentColor } : undefined}
                  >
                    {msg.text}
                  </div>
                  {msg.webSources && msg.webSources.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1 max-w-[90%]">
                      {msg.webSources.map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[var(--layco-border)] text-[9px] text-slate-500 hover:text-[var(--layco-accent)] truncate max-w-[160px]"
                        >
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{s.title || s.url}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {busy && (
              <div className="text-[11px] text-slate-400 italic">Pensando rápido...</div>
            )}
            {voiceError && (
              <div className="text-[10px] text-red-500 bg-red-50 dark:bg-red-950/30 rounded-lg px-2 py-1">
                {voiceError}
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-2.5 border-t border-[var(--layco-border)] flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={toggleMic}
              title={listening ? 'Detener micrófono' : 'Hablar con Helper'}
              className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                listening
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'border border-[var(--layco-border)] text-slate-600 dark:text-zinc-300 hover:border-[var(--layco-accent)]'
              }`}
            >
              {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Escuchando...' : 'Escribe o habla con tu amigo IA...'}
              className="flex-1 h-8 rounded-xl border border-[var(--layco-border)] bg-white dark:bg-[#12121A] px-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="h-8 w-8 rounded-xl text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: accentColor }}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Docked compact quick-chat launcher tab */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        {commentsCount > 0 && (
          <button
            type="button"
            onClick={() => onOpenFullHelper('comments')}
            className="h-9 px-3 rounded-full border border-[var(--layco-border)] layco-panel shadow-lg text-xs font-semibold text-slate-700 dark:text-zinc-100 inline-flex items-center gap-1.5 hover:border-[var(--layco-accent)] cursor-pointer"
            title="Abrir comentarios del documento"
          >
            <MessageSquareQuote className="w-3.5 h-3.5 layco-accent-text" />
            <span>{commentsCount}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setExpanded((v) => !v);
            onDismissProactive();
          }}
          className="h-10 px-3.5 rounded-full text-white shadow-xl inline-flex items-center gap-2 text-xs font-semibold hover:opacity-95 transition-transform active:scale-95 cursor-pointer"
          style={{ backgroundColor: accentColor }}
        >
          <Bot className="w-4 h-4" />
          <span>{expanded ? 'Ocultar chat' : 'Compañero IA'}</span>
          {proactivePrompt && !expanded && (
            <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
          )}
        </button>
      </div>
    </div>
  );
};
