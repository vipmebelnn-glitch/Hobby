import type { CelestialBodyData } from '../data/solarSystemData';
import { getLocale, pickText } from '../i18n/translations';

const AUTO_TOUR_VOICE_KEY = 'solar-system-voice-tour';

const PREFERRED_VOICE_PATTERNS: Array<{ re: RegExp; weight: number }> = [
  { re: /(natural|neural|online|wavenet)/i, weight: 60 },
  { re: /(svetlana|dmitry|dariya|aria|jenny|guy|ava|andrew|emma)/i, weight: 50 },
  { re: /google/i, weight: 40 },
  { re: /(milena|katya|yuri|samantha|daniel|karen|serena|alex)/i, weight: 28 },
  { re: /microsoft/i, weight: 12 },
  { re: /(irina|pavel|zira|david|mark)/i, weight: -10 },
  { re: /(espeak|pico|festival|mbrola)/i, weight: -50 },
];

export function normalizeTextForSpeech(text: string, locale: 'ru' | 'en'): string {
  let out = text.replace(/\s+/g, ' ').trim();

  if (locale === 'ru') {
    out = out
      .replace(/(\d)\s+(\d{3})\b/g, '$1$2')
      .replace(/~/g, 'около ')
      .replace(/×/g, ' на ')
      .replace(/г\/см³/g, 'грамма на кубический сантиметр')
      .replace(/км\/с/g, 'километров в секунду')
      .replace(/км\/ч/g, 'километров в час')
      .replace(/тыс\./g, 'тысяч')
      .replace(/млн/g, 'миллионов')
      .replace(/млрд/g, 'миллиардов')
      .replace(/а\.\s*е\./gi, 'астрономических единиц')
      .replace(/([+-−])(\d+(?:[.,]\d+)?)\s*°\s*C\b/gi, (_, sign: string, num: string) => {
        const prefix = sign === '+' ? 'плюс ' : 'минус ';
        return `${prefix}${num} градусов Цельсия`;
      })
      .replace(/°\s*C\b/gi, 'градусов Цельсия')
      .replace(/(\d+(?:[.,]\d+)?)\s*°/g, '$1 градусов')
      .replace(/\b(\d+)\s*ч\s+(\d+)\s*мин(?![А-Яа-яЁёA-Za-z0-9_])/gi, '$1 часов $2 минут')
      .replace(/(?<![А-Яа-яЁёA-Za-z0-9_])км(?![А-Яа-яЁёA-Za-z0-9_])/gi, 'километров')
      .replace(/(?<![А-Яа-яЁёA-Za-z0-9_])МКС(?![А-Яа-яЁёA-Za-z0-9_])/g, 'Эм Ка Эс')
      .replace(/\bGPS\b/gi, 'Джи Пи Эс')
      .replace(/\(MEO\)/gi, '')
      .replace(/\(ГСО\)/gi, '(геостационарная орбита)')
      .replace(/\b(\d{4})\s*г\./g, '$1 года')
      .replace(/([А-Яа-яЁёA-Za-z])-(\d)/g, '$1 $2')
      .replace(/(^|[\s(,])([−-])(\d)/g, '$1минус $3')
      .replace(/[«»"]/g, '');
  } else {
    out = out
      .replace(/~/g, 'about ')
      .replace(/×/g, ' by ')
      .replace(/g\/cm³/gi, 'grams per cubic centimeter')
      .replace(/km\/s/gi, 'kilometers per second')
      .replace(/km\/h/gi, 'kilometers per hour')
      .replace(/\bkm\b/gi, 'kilometers')
      .replace(/°\s*C\b/gi, 'degrees Celsius')
      .replace(/(\d+(?:\.\d+)?)°/g, '$1 degrees')
      .replace(/([−-])(\d)/g, 'minus $2');
  }

  return out.replace(/\s{2,}/g, ' ').trim();
}

function splitSpeechChunks(text: string): string[] {
  const sentences = text.match(/[^.!?]+[.!?]*/g);
  if (!sentences) return text ? [text] : [];
  return sentences.map((s) => s.trim()).filter((s) => s.length > 0);
}

function scoreVoice(voice: SpeechSynthesisVoice, locale: 'ru' | 'en'): number {
  const lang = voice.lang.toLowerCase();
  const targetLang = locale === 'ru' ? 'ru' : 'en';
  if (!lang.startsWith(targetLang)) return -1000;

  let score = lang === (locale === 'ru' ? 'ru-ru' : 'en-us') ? 15 : 8;
  const hay = `${voice.name} ${voice.voiceURI}`;
  for (const rule of PREFERRED_VOICE_PATTERNS) {
    if (rule.re.test(hay)) {
      score += rule.weight;
    }
  }
  if (!voice.localService) {
    score += 6;
  }
  return score;
}

export interface VoiceGuideCallbacks {
  onSpeakingChange: (speaking: boolean) => void;
}

export class VoiceGuide {
  private readonly callbacks: VoiceGuideCallbacks;
  private autoTourEnabled = false;
  private speaking = false;
  private activeBodyId: string | null = null;
  private utteranceToken = 0;
  private audioEl: HTMLAudioElement | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private readonly onVoicesChanged = (): void => {
    if (this.isSupported()) {
      this.cachedVoices = window.speechSynthesis.getVoices();
    }
  };

  constructor(callbacks: VoiceGuideCallbacks) {
    this.callbacks = callbacks;
    this.autoTourEnabled = this.readSavedAutoTour();
    if (this.isSupported()) {
      this.cachedVoices = window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', this.onVoicesChanged);
    }
  }

  private readSavedAutoTour(): boolean {
    try {
      return window.localStorage.getItem(AUTO_TOUR_VOICE_KEY) === '1';
    } catch {
      return false;
    }
  }

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  isAutoTourEnabled(): boolean {
    return this.autoTourEnabled;
  }

  setAutoTourEnabled(enabled: boolean): boolean {
    this.autoTourEnabled = enabled;
    try {
      window.localStorage.setItem(AUTO_TOUR_VOICE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    if (!enabled) {
      this.stop();
    }
    return this.autoTourEnabled;
  }

  toggleAutoTourEnabled(): boolean {
    return this.setAutoTourEnabled(!this.autoTourEnabled);
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  getSpeakingBodyId(): string | null {
    return this.speaking ? this.activeBodyId : null;
  }

  getPlaybackProgress(): number | null {
    if (!this.speaking || !this.audioEl) return null;
    const dur = this.audioEl.duration;
    if (!Number.isFinite(dur) || dur <= 0) return null;
    return Math.min(1, Math.max(0, this.audioEl.currentTime / dur));
  }

  private pickVoice(locale: 'ru' | 'en'): SpeechSynthesisVoice | null {
    const voices =
      this.cachedVoices.length > 0
        ? this.cachedVoices
        : this.isSupported()
          ? window.speechSynthesis.getVoices()
          : [];
    if (!voices || voices.length === 0) return null;

    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -999;
    for (const v of voices) {
      const s = scoreVoice(v, locale);
      if (s > bestScore) {
        bestScore = s;
        best = v;
      }
    }
    return best;
  }

  private clearActiveAudio(): void {
    if (!this.audioEl) return;
    this.audioEl.onended = null;
    this.audioEl.onerror = null;
    try {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    } catch {
      // Ignore media teardown errors
    }
  }

  private finishSpeaking(token: number): void {
    if (token !== this.utteranceToken) return;
    this.speaking = false;
    this.activeBodyId = null;
    this.callbacks.onSpeakingChange(false);
  }

  private speakViaSynthesis(body: CelestialBodyData, locale: 'ru' | 'en', token: number): void {
    if (!this.isSupported()) {
      this.finishSpeaking(token);
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();

    const rawText = `${pickText(body.name, locale)}. ${pickText(body.description, locale)} ${pickText(body.fact, locale)}`;
    const normalized = normalizeTextForSpeech(rawText, locale);
    const chunks = splitSpeechChunks(normalized);
    if (chunks.length === 0) {
      this.finishSpeaking(token);
      return;
    }

    const voice = this.pickVoice(locale);
    let idx = 0;

    const speakNext = (): void => {
      if (token !== this.utteranceToken) return;
      if (idx >= chunks.length) {
        this.finishSpeaking(token);
        return;
      }

      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      idx += 1;
      utter.lang = locale === 'ru' ? 'ru-RU' : 'en-US';
      utter.rate = locale === 'ru' ? 0.96 : 0.98;
      utter.pitch = 1.0;
      if (voice) {
        utter.voice = voice;
      }
      utter.onend = speakNext;
      utter.onerror = () => this.finishSpeaking(token);
      synth.speak(utter);
    };

    speakNext();
  }

  speakBody(body: CelestialBodyData): void {
    this.utteranceToken += 1;
    const token = this.utteranceToken;

    this.clearActiveAudio();
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }

    const locale = getLocale();
    this.speaking = true;
    this.activeBodyId = body.id;
    this.callbacks.onSpeakingChange(true);

    if (locale === 'ru' && typeof Audio !== 'undefined') {
      const audio = this.audioEl ?? new Audio();
      this.audioEl = audio;
      audio.src = `./audio/narration/ru/${body.id}.mp3`;
      audio.preload = 'auto';

      const fallback = (): void => {
        if (token !== this.utteranceToken) return;
        this.clearActiveAudio();
        this.speakViaSynthesis(body, locale, token);
      };

      audio.onended = () => this.finishSpeaking(token);
      audio.onerror = fallback;

      try {
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(fallback);
        }
        return;
      } catch {
        fallback();
        return;
      }
    }

    this.speakViaSynthesis(body, locale, token);
  }

  toggleSpeakBody(body: CelestialBodyData): boolean {
    if (this.speaking && this.activeBodyId === body.id) {
      this.stop();
      return false;
    }
    this.speakBody(body);
    return this.speaking;
  }

  stop(): void {
    this.utteranceToken += 1;
    this.clearActiveAudio();
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
    if (this.speaking) {
      this.speaking = false;
      this.activeBodyId = null;
      this.callbacks.onSpeakingChange(false);
    }
  }
}
