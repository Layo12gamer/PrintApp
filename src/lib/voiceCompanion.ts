import type { AiVoiceConfig, GeminiTtsVoiceName } from '../types/print';

export interface GeminiVoiceOption {
  id: GeminiTtsVoiceName;
  label: string;
  gender: 'female' | 'male';
  toneEs: string;
  toneEn: string;
}

export const GEMINI_TTS_VOICES: GeminiVoiceOption[] = [
  { id: 'Zephyr', label: 'Zephyr (Cálida)', gender: 'female', toneEs: 'Cercana, amigable y natural', toneEn: 'Warm, friendly and natural' },
  { id: 'Kore', label: 'Kore (Clara)', gender: 'female', toneEs: 'Expresiva, nítida y conversacional', toneEn: 'Expressive, crisp and conversational' },
  { id: 'Puck', label: 'Puck (Alegre)', gender: 'male', toneEs: 'Joven, relajada, como un amigo', toneEn: 'Upbeat, relaxed, friendly' },
  { id: 'Charon', label: 'Charon (Serena)', gender: 'male', toneEs: 'Grave, tranquila y clara', toneEn: 'Deep, calm and clear' },
  { id: 'Fenrir', label: 'Fenrir (Enérgica)', gender: 'male', toneEs: 'Dinámica y directa', toneEn: 'Dynamic and direct' },
];

export function pickDefaultGeminiVoice(gender: 'female' | 'male'): GeminiTtsVoiceName {
  return gender === 'female' ? 'Zephyr' : 'Puck';
}

const FEMALE_HINTS = [
  'female', 'woman', 'paulina', 'monica', 'mónica', 'sabina', 'helena',
  'lucia', 'lucía', 'carmen', 'laura', 'sofia', 'sofía', 'conchita',
  'penelope', 'penélope', 'elena', 'mia', 'samantha', 'victoria', 'zira',
  'aria', 'jenny', 'hazel', 'susan', 'karen', 'tessa', 'moira', 'fiona',
  'marisol', 'isabela', 'paloma', 'valentina', 'camila', 'salome', 'dalia',
  'elvira', 'emily', 'emma', 'ava', 'olivia',
];

const MALE_HINTS = [
  'male', 'man', 'jorge', 'diego', 'juan', 'carlos', 'miguel', 'pablo',
  'raul', 'raúl', 'enrique', 'andres', 'andrés', 'david', 'mark', 'daniel',
  'alex', 'fred', 'george', 'oliver', 'james', 'guy', 'christopher',
  'alonso', 'tomas', 'tomás', 'mateo', 'sebastian', 'sebastián', 'gonzalo',
  'alvaro', 'álvaro', 'ricardo', 'roger', 'reed', 'eddy', 'ryan', 'william',
];

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeAbort: AbortController | null = null;

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function listAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  try {
    return window.speechSynthesis.getVoices() || [];
  } catch {
    return [];
  }
}

export function pickVoiceForConfig(config: AiVoiceConfig): SpeechSynthesisVoice | null {
  const voices = listAvailableVoices();
  if (voices.length === 0) return null;

  const langPrefix = config.language === 'en' ? 'en' : 'es';
  const wantedHints = config.gender === 'female' ? FEMALE_HINTS : MALE_HINTS;
  const oppositeHints = config.gender === 'female' ? MALE_HINTS : FEMALE_HINTS;

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -999;

  for (const voice of voices) {
    const lang = (voice.lang || '').toLowerCase();
    const name = (voice.name || '').toLowerCase();
    let score = 0;

    if (lang.startsWith(langPrefix)) score += 60;
    else if (lang.includes(langPrefix)) score += 30;
    else score -= 40;

    if (config.language === 'es' && (lang.includes('mx') || lang.includes('es') || lang.includes('us'))) {
      score += 6;
    }
    if (config.language === 'en' && (lang.includes('us') || lang.includes('gb'))) {
      score += 6;
    }

    if (wantedHints.some((h) => name.includes(h))) score += 28;
    if (oppositeHints.some((h) => name.includes(h))) score -= 18;
    if (name.includes('google') || name.includes('microsoft') || name.includes('natural')) {
      score += 8;
    }
    if (voice.localService) score += 2;

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

export function stopCompanionSpeech(): void {
  if (activeAbort) {
    try {
      activeAbort.abort();
    } catch {
      // ignore
    }
    activeAbort = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // ignore
    }
    activeAudioUrl = null;
  }
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function cleanSpeechText(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_`~]/g, '')
    .replace(/@\/[a-záéíóúñ-]+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function speakBrowserFallback(
  cleaned: string,
  config: AiVoiceConfig,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSynthesisSupported() || !cleaned) {
    callbacks?.onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleaned);
    const chosen = pickVoiceForConfig(config);
    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    } else {
      utterance.lang = config.language === 'en' ? 'en-US' : 'es-MX';
    }
    const nameLower = (chosen?.name || '').toLowerCase();
    const matchesGender = (config.gender === 'female' ? FEMALE_HINTS : MALE_HINTS).some((h) =>
      nameLower.includes(h)
    );
    if (!matchesGender) {
      utterance.pitch = config.gender === 'female' ? 1.14 : 0.86;
    } else {
      utterance.pitch = config.gender === 'female' ? 1.02 : 0.96;
    }
    utterance.rate = Math.max(0.75, Math.min(1.4, config.rate || 1.02));
    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}

/**
 * Plays natural non-robotic voice using Gemini 3.8 TTS (/api/helper/tts)
 * and gracefully falls back to browser SpeechSynthesis if unavailable/offline.
 */
export function speakCompanionText(
  text: string,
  config: AiVoiceConfig,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
    onEngineUsed?: (engine: 'gemini' | 'browser') => void;
  }
): boolean {
  if (!config.enabled) return false;
  const cleaned = cleanSpeechText(text);
  if (!cleaned) return false;

  stopCompanionSpeech();

  const useGemini = (config.ttsEngine ?? 'gemini') === 'gemini';
  if (!useGemini) {
    callbacks?.onEngineUsed?.('browser');
    return speakBrowserFallback(cleaned, config, callbacks);
  }

  const abort = new AbortController();
  activeAbort = abort;

  const voiceName: GeminiTtsVoiceName =
    config.ttsVoiceName &&
    GEMINI_TTS_VOICES.some((v) => v.id === config.ttsVoiceName)
      ? config.ttsVoiceName
      : pickDefaultGeminiVoice(config.gender);

  void (async () => {
    try {
      const resp = await fetch('/api/helper/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abort.signal,
        body: JSON.stringify({
          text: cleaned.slice(0, 900),
          language: config.language,
          gender: config.gender,
          voiceName,
          expressive: Boolean(config.ttsExpressive),
          style:
            config.language === 'en'
              ? 'Warm, relaxed, conversational friend speaking naturally on a voice call'
              : 'Amigo cercano, cálido, relajado y natural hablando en una llamada de voz, nunca robótico',
        }),
      });
      if (!resp.ok) {
        throw new Error(`TTS HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64 || abort.signal.aborted) {
        throw new Error('No audio returned');
      }

      const bin = atob(data.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);
      activeAudioUrl = url;

      const audio = new Audio(url);
      audio.playbackRate = Math.max(0.85, Math.min(1.25, config.rate || 1.0));
      activeAudioEl = audio;
      callbacks?.onEngineUsed?.('gemini');

      audio.onplay = () => callbacks?.onStart?.();
      audio.onended = () => {
        if (activeAudioUrl === url) {
          URL.revokeObjectURL(url);
          activeAudioUrl = null;
        }
        activeAudioEl = null;
        callbacks?.onEnd?.();
      };
      audio.onerror = () => {
        callbacks?.onEngineUsed?.('browser');
        speakBrowserFallback(cleaned, config, callbacks);
      };
      await audio.play();
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      // Seamless fallback to browser SpeechSynthesis
      callbacks?.onEngineUsed?.('browser');
      speakBrowserFallback(cleaned, config, callbacks);
    } finally {
      if (activeAbort === abort) activeAbort = null;
    }
  })();

  return true;
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function startVoiceRecognition(opts: {
  language: 'es' | 'en';
  continuous?: boolean;
  onTranscript: (text: string, isFinal: boolean) => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}): (() => void) | null {
  if (!isSpeechRecognitionSupported()) {
    opts.onError?.(
      opts.language === 'en'
        ? 'Voice recognition is not available in this browser.'
        : 'El reconocimiento de voz no está disponible en este navegador.'
    );
    return null;
  }

  try {
    const w = window as unknown as {
      SpeechRecognition?: new () => RecognitionLike;
      webkitSpeechRecognition?: new () => RecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return null;

    const rec = new Ctor();
    rec.lang = opts.language === 'en' ? 'en-US' : 'es-MX';
    rec.continuous = Boolean(opts.continuous);
    rec.interimResults = true;

    rec.onresult = (event) => {
      let full = '';
      let finalFlag = false;
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        full += res[0]?.transcript || '';
        if (res.isFinal) finalFlag = true;
      }
      if (full.trim()) {
        opts.onTranscript(full.trim(), finalFlag);
      }
    };
    rec.onerror = (ev) => {
      if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
        opts.onError?.(
          opts.language === 'en'
            ? `Microphone error: ${ev.error || 'unknown'}`
            : `Error de micrófono: ${ev.error || 'desconocido'}`
        );
      }
    };
    rec.onend = () => opts.onEnd?.();
    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  } catch (err) {
    opts.onError?.(err instanceof Error ? err.message : 'Error al iniciar micrófono.');
    return null;
  }
}
