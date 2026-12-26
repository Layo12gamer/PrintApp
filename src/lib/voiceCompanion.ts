import type { AiVoiceConfig } from '../types/print';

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
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakCompanionText(
  text: string,
  config: AiVoiceConfig,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSynthesisSupported() || !config.enabled) return false;
  const cleaned = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return false;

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
    // Differentiate tone gently if the OS only offers one voice for the locale
    const nameLower = (chosen?.name || '').toLowerCase();
    const matchesGender = (config.gender === 'female' ? FEMALE_HINTS : MALE_HINTS).some((h) =>
      nameLower.includes(h)
    );
    if (!matchesGender) {
      utterance.pitch = config.gender === 'female' ? 1.16 : 0.84;
    } else {
      utterance.pitch = config.gender === 'female' ? 1.03 : 0.96;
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
