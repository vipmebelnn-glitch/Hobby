const DEFAULT_TRACK_URL = './audio/cosmic-ambient.mp3';
export const DEFAULT_TRACK_NAME = 'Stellardrone — Eternity';

export interface CosmicAmbientState {
  playing: boolean;
  running: boolean;
  volume: number;
  trackName: string;
  isCustomTrack: boolean;
}

export class CosmicAmbient {
  private readonly audio: HTMLAudioElement;
  private customObjectUrl: string | null = null;
  private trackName = DEFAULT_TRACK_NAME;
  private isCustomTrack = false;
  private playing = false;
  private volume = 0.68;
  private ducked = false;
  private fadeRafId = 0;

  constructor() {
    this.audio = new Audio();
    this.audio.src = DEFAULT_TRACK_URL;
    this.audio.loop = true;
    this.audio.preload = 'metadata';
    this.audio.volume = 0;
  }

  private cancelFade(): void {
    if (this.fadeRafId !== 0) {
      window.cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = 0;
    }
  }

  private fadeVolumeTo(target: number, durationMs: number, onComplete?: () => void): void {
    this.cancelFade();
    const startVol = this.audio.volume;
    const startTime = performance.now();

    const step = (now: number): void => {
      const progress = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      const eased = 1 - Math.pow(1 - progress, 2);
      this.audio.volume = Math.min(1, Math.max(0, startVol + (target - startVol) * eased));

      if (progress < 1) {
        this.fadeRafId = window.requestAnimationFrame(step);
      } else {
        this.fadeRafId = 0;
        onComplete?.();
      }
    };

    this.fadeRafId = window.requestAnimationFrame(step);
  }

  async start(): Promise<void> {
    this.cancelFade();
    this.playing = true;
    if (this.audio.paused) {
      this.audio.volume = 0;
      try {
        await this.audio.play();
      } catch (err) {
        this.playing = false;
        throw err;
      }
    }
    this.fadeVolumeTo(this.getEffectiveVolume(), 1600);
  }

  private getEffectiveVolume(): number {
    return this.volume * (this.ducked ? 0.3 : 1.0);
  }

  setDucking(ducked: boolean): void {
    this.ducked = ducked;
    if (!this.playing) return;
    this.fadeVolumeTo(this.getEffectiveVolume(), 320);
  }

  async tryAutoStart(): Promise<boolean> {
    try {
      await this.start();
      return true;
    } catch {
      return false;
    }
  }

  pause(): void {
    this.playing = false;
    this.fadeVolumeTo(0, 500, () => {
      if (!this.playing) {
        this.audio.pause();
      }
    });
  }

  async toggle(): Promise<boolean> {
    if (this.playing) {
      this.pause();
      return false;
    }
    await this.start();
    return true;
  }

  setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    if (!this.playing) return;
    this.cancelFade();
    this.audio.volume = this.getEffectiveVolume();
  }

  getVolume(): number {
    return this.volume;
  }

  async loadCustomFile(file: File): Promise<string> {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }

    const url = URL.createObjectURL(file);
    this.customObjectUrl = url;
    this.trackName = file.name;
    this.isCustomTrack = true;

    this.audio.pause();
    this.audio.src = url;
    this.audio.currentTime = 0;
    await this.start();
    return file.name;
  }

  async useDefaultTrack(): Promise<string> {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }

    this.trackName = DEFAULT_TRACK_NAME;
    this.isCustomTrack = false;

    const wasPlaying = this.playing;
    this.audio.pause();
    this.audio.src = DEFAULT_TRACK_URL;
    this.audio.currentTime = 0;

    if (wasPlaying) {
      await this.start();
    }
    return DEFAULT_TRACK_NAME;
  }

  setFocusDepth(_normalizedDepth: number): void {
    // Intentionally kept for interface compatibility; real track playback stays clean and unaltered
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getState(): CosmicAmbientState {
    return {
      playing: this.playing,
      running: this.playing && !this.audio.paused,
      volume: this.volume,
      trackName: this.trackName,
      isCustomTrack: this.isCustomTrack,
    };
  }

  dispose(): void {
    this.cancelFade();
    this.playing = false;
    this.audio.pause();
    this.audio.src = '';
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
  }
}
