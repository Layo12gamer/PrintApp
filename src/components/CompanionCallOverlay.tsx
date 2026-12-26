import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AiVoiceConfig, GeminiTtsVoiceName } from '../types/print';
import {
  GEMINI_TTS_VOICES,
  isSpeechRecognitionSupported,
  pickDefaultGeminiVoice,
  startVoiceRecognition,
  stopCompanionSpeech,
} from '../lib/voiceCompanion';

interface CallTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: number;
}

interface CompanionCallOverlayProps {
  open: boolean;
  onClose: () => void;
  accentColor: string;
  voiceConfig: AiVoiceConfig;
  onChangeVoiceConfig: (patch: Partial<AiVoiceConfig>) => void;
  busy: boolean;
  isSpeaking: boolean;
  activeActionLabel?: string | null;
  onSendCallMessage: (text: string) => Promise<void>;
  lastAssistantMessage?: string;
}

function formatCallDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const CompanionCallOverlay: React.FC<CompanionCallOverlayProps> = ({
  open,
  onClose,
  accentColor,
  voiceConfig,
  onChangeVoiceConfig,
  busy,
  isSpeaking,
  activeActionLabel,
  onSendCallMessage,
  lastAssistantMessage,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [turns, setTurns] = useState<CallTurn[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);
  const stopRecRef = useRef<(() => void) | null>(null);
  const lastSeenAssistantRef = useRef<string>('');
  const turnsEndRef = useRef<HTMLDivElement | null>(null);

  // Elapsed timer
  useEffect(() => {
    if (!open) {
      setElapsedSec(0);
      setTurns([]);
      setInterimText('');
      setErrorText(null);
      setMicActive(false);
      stopRecRef.current?.();
      stopRecRef.current = null;
      return;
    }
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  // Append assistant messages as they arrive
  useEffect(() => {
    if (!open || !lastAssistantMessage) return;
    if (lastAssistantMessage === lastSeenAssistantRef.current) return;
    lastSeenAssistantRef.current = lastAssistantMessage;
    setTurns((prev) => [
      ...prev.slice(-16),
      { id: crypto.randomUUID(), role: 'assistant', text: lastAssistantMessage, at: Date.now() },
    ]);
  }, [open, lastAssistantMessage]);

  useEffect(() => {
    turnsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, interimText]);

  const stopMic = () => {
    stopRecRef.current?.();
    stopRecRef.current = null;
    setMicActive(false);
    setInterimText('');
  };

  const submitTranscript = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setTurns((prev) => [
      ...prev.slice(-16),
      { id: crypto.randomUUID(), role: 'user', text: clean, at: Date.now() },
    ]);
    await onSendCallMessage(clean);
  };

  const startMic = () => {
    if (muted || busy || isSpeaking) return;
    setErrorText(null);
    if (!isSpeechRecognitionSupported()) {
      setErrorText('Tu navegador no admite micrófono directo; puedes escribir abajo y te responderá por voz.');
      return;
    }
    const stop = startVoiceRecognition({
      language: voiceConfig.language,
      continuous: false,
      onTranscript: (text, isFinal) => {
        setInterimText(text);
        if (isFinal) {
          setInterimText('');
          stopMic();
          void submitTranscript(text);
        }
      },
      onEnd: () => {
        setMicActive(false);
      },
      onError: (msg) => {
        setErrorText(msg);
        setMicActive(false);
      },
    });
    if (stop) {
      stopRecRef.current = stop;
      setMicActive(true);
    }
  };

  const handleEndCall = () => {
    stopMic();
    stopCompanionSpeech();
    onClose();
  };

  if (!open) return null;

  const currentVoice =
    voiceConfig.ttsVoiceName || pickDefaultGeminiVoice(voiceConfig.gender);
  const voiceObj =
    GEMINI_TTS_VOICES.find((v) => v.id === currentVoice) ?? GEMINI_TTS_VOICES[0];

  const statusText = busy
    ? 'Pensando y editando...'
    : activeActionLabel
      ? activeActionLabel
      : isSpeaking
        ? `${voiceObj.label.split(' ')[0]} está hablando`
        : micActive
          ? 'Te escucho...'
          : muted
            ? 'Micrófono silenciado'
            : 'Listo para conversar';

  if (minimized) {
    return (
      <div
        data-no-context-menu="true"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[105] flex items-center gap-3 px-4 py-2.5 rounded-full bg-[var(--layco-surface-elevated)] border border-[var(--layco-border)] shadow-xl text-slate-900 dark:text-white"
      >
        <div
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{
            backgroundColor: isSpeaking ? accentColor : micActive ? '#10B981' : '#94A3B8',
          }}
        />
        <div className="min-w-0">
          <div className="text-xs font-semibold leading-tight truncate max-w-[180px]">
            Llamada con {voiceObj.label.split(' ')[0]} · <span className="font-mono tabular-nums">{formatCallDuration(elapsedSec)}</span>
          </div>
          <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 truncate max-w-[200px]">
            {statusText}
          </div>
        </div>
        <button
          type="button"
          onClick={() => (micActive ? stopMic() : startMic())}
          className={`h-8 w-8 rounded-full flex items-center justify-center cursor-pointer transition ${
            micActive
              ? 'bg-emerald-600 text-white'
              : 'layco-neutral-btn'
          }`}
          title={micActive ? 'Dejar de escuchar' : 'Hablar'}
        >
          {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="h-8 w-8 rounded-full layco-neutral-btn flex items-center justify-center cursor-pointer"
          title="Expandir llamada"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleEndCall}
          className="h-8 w-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
          title="Colgar"
        >
          <PhoneOff className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-no-context-menu="true"
      className="fixed bottom-5 right-5 z-[105] w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[var(--layco-surface-elevated)] border border-[var(--layco-border)] shadow-2xl overflow-hidden flex flex-col text-slate-900 dark:text-zinc-100"
    >
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-[var(--layco-border)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span>Llamada de estudio</span>
            <span className="text-slate-400 dark:text-zinc-500">·</span>
            <span className="font-mono tabular-nums text-slate-600 dark:text-zinc-300">
              {formatCallDuration(elapsedSec)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            {statusText}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMinimized(true)}
          className="h-8 w-8 rounded-lg layco-neutral-btn flex items-center justify-center cursor-pointer"
          title="Minimizar para ver mejor el lienzo"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Central Voice Presence */}
      <div className="px-5 py-5 flex flex-col items-center gap-3 border-b border-[var(--layco-border)]">
        <div className="relative flex items-center justify-center w-20 h-20">
          {(isSpeaking || micActive) && (
            <span
              className="absolute inset-0 rounded-full opacity-25 animate-ping"
              style={{ backgroundColor: isSpeaking ? accentColor : '#10B981' }}
            />
          )}
          <div
            className="relative w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg transition-transform duration-200"
            style={{
              backgroundColor: isSpeaking ? accentColor : micActive ? '#059669' : '#27272A',
              transform: isSpeaking || micActive ? 'scale(1.06)' : 'scale(1)',
            }}
          >
            {busy ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              voiceObj.label.slice(0, 1)
            )}
          </div>
        </div>

        {/* Clean Voice Picker Row */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <select
            value={currentVoice}
            onChange={(e) => {
              const nextVoice = e.target.value as GeminiTtsVoiceName;
              const meta = GEMINI_TTS_VOICES.find((v) => v.id === nextVoice);
              onChangeVoiceConfig({
                ttsVoiceName: nextVoice,
                gender: meta?.gender ?? voiceConfig.gender,
                ttsEngine: 'gemini',
              });
            }}
            className="h-7 px-2.5 rounded-lg border border-[var(--layco-border)] bg-white dark:bg-[#111118] text-[11px] font-medium text-slate-800 dark:text-zinc-200 focus:outline-none"
          >
            {GEMINI_TTS_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} — {v.gender === 'female' ? 'F' : 'M'}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              onChangeVoiceConfig({
                language: voiceConfig.language === 'es' ? 'en' : 'es',
              })
            }
            className="h-7 px-2.5 rounded-lg layco-neutral-btn text-[11px] font-semibold cursor-pointer"
          >
            {voiceConfig.language === 'en' ? 'English' : 'Español'}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeVoiceConfig({
                ttsEngine: (voiceConfig.ttsEngine ?? 'gemini') === 'gemini' ? 'browser' : 'gemini',
              })
            }
            className="h-7 px-2.5 rounded-lg layco-neutral-btn text-[11px] font-medium cursor-pointer"
            title="Cambiar entre voz natural Gemini y voz local del navegador"
          >
            {(voiceConfig.ttsEngine ?? 'gemini') === 'gemini' ? 'Voz Natural' : 'Voz Local'}
          </button>
        </div>
      </div>

      {/* Live Transcript */}
      <div className="max-h-44 overflow-y-auto px-4 py-3 space-y-2.5 text-xs">
        {turns.length === 0 && !interimText && (
          <p className="text-slate-500 dark:text-zinc-400 leading-relaxed text-center py-2">
            Pulsa el micrófono y dime qué quieres hacer: «mueve el título arriba», «ajusta la foto detrás del texto», «agrupa esto» o «dame tu opinión».
          </p>
        )}
        {turns.map((turn) => (
          <div
            key={turn.id}
            className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] px-3 py-2 rounded-xl leading-relaxed ${
                turn.role === 'user'
                  ? 'layco-accent-btn'
                  : 'bg-black/[0.05] dark:bg-white/[0.07] text-slate-800 dark:text-zinc-100'
              }`}
            >
              {turn.text}
            </div>
          </div>
        ))}
        {interimText && (
          <div className="flex justify-end">
            <div className="max-w-[85%] px-3 py-2 rounded-xl border border-dashed border-[var(--layco-border)] text-slate-600 dark:text-zinc-300 italic">
              {interimText}
            </div>
          </div>
        )}
        <div ref={turnsEndRef} />
      </div>

      {errorText && (
        <div className="mx-4 mb-2 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-800 dark:text-amber-200 text-[11px]">
          {errorText}
        </div>
      )}

      {/* Quick text fallback during call */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const txt = manualInput.trim();
          if (!txt) return;
          setManualInput('');
          void submitTranscript(txt);
        }}
        className="px-4 pb-2 flex items-center gap-2"
      >
        <input
          type="text"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder="O escribe mientras sigues en llamada..."
          className="flex-1 h-8 px-3 rounded-lg border border-[var(--layco-border)] bg-white dark:bg-[#0F0F15] text-xs focus:outline-none focus:border-[var(--layco-accent)]"
        />
        <button
          type="submit"
          disabled={!manualInput.trim() || busy}
          className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-medium cursor-pointer disabled:opacity-40"
        >
          Enviar
        </button>
      </form>

      {/* Main Call Controls */}
      <div className="px-4 py-3 border-t border-[var(--layco-border)] flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (!muted) stopMic();
            setMuted((m) => !m);
          }}
          className="h-10 w-10 rounded-full layco-neutral-btn flex items-center justify-center cursor-pointer"
          title={muted ? 'Activar micrófono' : 'Silenciar micrófono'}
        >
          {muted ? <MicOff className="w-4 h-4 text-rose-500" /> : <Mic className="w-4 h-4" />}
        </button>

        <button
          type="button"
          disabled={muted || busy}
          onClick={() => {
            if (isSpeaking) {
              stopCompanionSpeech();
              return;
            }
            if (micActive) stopMic();
            else startMic();
          }}
          className={`h-12 px-5 rounded-full text-xs font-semibold flex items-center gap-2 cursor-pointer transition disabled:opacity-50 ${
            micActive
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'layco-accent-btn shadow-md'
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>{isSpeaking ? 'Interrumpir' : micActive ? 'Escuchando...' : 'Hablar'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const next = !voiceConfig.autoSpeak;
            if (!next) stopCompanionSpeech();
            onChangeVoiceConfig({ autoSpeak: next });
          }}
          className="h-10 w-10 rounded-full layco-neutral-btn flex items-center justify-center cursor-pointer"
          title={voiceConfig.autoSpeak ? 'Silenciar voz IA' : 'Activar voz IA'}
        >
          {voiceConfig.autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
        </button>

        <button
          type="button"
          onClick={handleEndCall}
          className="h-10 w-10 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
          title="Colgar llamada"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
