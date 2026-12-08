import type { CelestialBodyData } from '../data/solarSystemData';
import { getLocale, pickText } from '../i18n/translations';

const AUTO_TOUR_VOICE_KEY = 'solar-system-voice-tour';

export interface VoiceGuideCallbacks {
  onSpeakingChange: (speaking: boolean) => void;
}

export class VoiceGuide {
  private readonly callbacks: VoiceGuideCallbacks;
  private autoTourEnabled = false;
  private speaking = false;
  private activeBodyId: string | null = null;
  private utteranceToken = 0;

  constructor(callbacks: VoiceGuideCallbacks) {
    this.callbacks = callbacks;
    this.autoTourEnabled = this.readSavedAutoTour();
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

  private pickVoice(locale: 'ru' | 'en'): SpeechSynthesisVoice | null {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    if (!voices || voices.length === 0) return null;

    const prefix = locale === 'ru' ? 'ru' : 'en';
    const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    if (matching.length === 0) return null;
    return matching.find((v) => v.localService) ?? matching[0];
  }

  speakBody(body: CelestialBodyData): void {
    if (!this.isSupported()) return;
    const synth = window.speechSynthesis;
    this.utteranceToken += 1;
    const token = this.utteranceToken;

    synth.cancel();

    const locale = getLocale();
    const text = `${pickText(body.name, locale)}. ${pickText(body.description, locale)} ${pickText(body.fact, locale)}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = locale === 'ru' ? 'ru-RU' : 'en-US';
    utter.rate = locale === 'ru' ? 1.0 : 0.98;
    const voice = this.pickVoice(locale);
    if (voice) {
      utter.voice = voice;
    }

    this.speaking = true;
    this.activeBodyId = body.id;
    this.callbacks.onSpeakingChange(true);

    const finish = (): void => {
      if (token !== this.utteranceToken) return;
      this.speaking = false;
      this.activeBodyId = null;
      this.callbacks.onSpeakingChange(false);
    };

    utter.onend = finish;
    utter.onerror = finish;
    synth.speak(utter);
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
