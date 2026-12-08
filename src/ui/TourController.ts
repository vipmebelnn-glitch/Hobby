import type { CelestialBodyId } from '../data/solarSystemData';

const TOUR_STOPS: CelestialBodyId[] = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'moon',
  'mars',
  'jupiter',
  'io',
  'europa',
  'saturn',
  'titan',
  'uranus',
  'neptune',
  'pluto',
];

const STOP_DURATION_SEC = 8.5;
const POST_NARRATION_PAUSE_SEC = 1.6;
const MAX_NARRATION_WAIT_SEC = 60;

export interface TourCallbacks {
  onVisitBody: (id: CelestialBodyId) => void;
  onStateChange: (active: boolean) => void;
  onProgress: (progress0to1: number) => void;
  isWaitingForNarration?: () => boolean;
  getNarrationProgress?: () => number | null;
}

export class TourController {
  private readonly callbacks: TourCallbacks;
  private active = false;
  private stopIndex = 0;
  private elapsedInStop = 0;
  private hadNarrationInStop = false;
  private postNarrationElapsed = 0;

  constructor(callbacks: TourCallbacks) {
    this.callbacks = callbacks;
  }

  isActive(): boolean {
    return this.active;
  }

  start(): void {
    if (this.active) return;
    this.active = true;
    this.stopIndex = 0;
    this.elapsedInStop = 0;
    this.hadNarrationInStop = false;
    this.postNarrationElapsed = 0;
    this.callbacks.onStateChange(true);
    this.callbacks.onProgress(0);
    this.callbacks.onVisitBody(TOUR_STOPS[this.stopIndex]);
  }

  stop(): void {
    if (!this.active) return;
    this.active = false;
    this.elapsedInStop = 0;
    this.hadNarrationInStop = false;
    this.postNarrationElapsed = 0;
    this.callbacks.onStateChange(false);
    this.callbacks.onProgress(0);
  }

  toggle(): boolean {
    if (this.active) {
      this.stop();
    } else {
      this.start();
    }
    return this.active;
  }

  private advanceStop(): void {
    this.elapsedInStop = 0;
    this.hadNarrationInStop = false;
    this.postNarrationElapsed = 0;
    this.stopIndex = (this.stopIndex + 1) % TOUR_STOPS.length;
    this.callbacks.onProgress(0);
    this.callbacks.onVisitBody(TOUR_STOPS[this.stopIndex]);
  }

  update(deltaTime: number): void {
    if (!this.active || deltaTime <= 0) return;

    this.elapsedInStop += deltaTime;
    const waiting =
      Boolean(this.callbacks.isWaitingForNarration?.()) &&
      this.elapsedInStop < MAX_NARRATION_WAIT_SEC;

    if (waiting) {
      this.hadNarrationInStop = true;
      this.postNarrationElapsed = 0;
      const audioProg = this.callbacks.getNarrationProgress?.();
      const progress =
        audioProg !== null && audioProg !== undefined
          ? audioProg * 0.94
          : Math.min(0.92, this.elapsedInStop / 18);
      this.callbacks.onProgress(progress);
      return;
    }

    if (this.hadNarrationInStop) {
      this.postNarrationElapsed += deltaTime;
      const pauseRatio = Math.min(1, this.postNarrationElapsed / POST_NARRATION_PAUSE_SEC);
      this.callbacks.onProgress(0.94 + 0.06 * pauseRatio);
      if (this.postNarrationElapsed >= POST_NARRATION_PAUSE_SEC) {
        this.advanceStop();
      }
      return;
    }

    const progress = Math.min(1, this.elapsedInStop / STOP_DURATION_SEC);
    this.callbacks.onProgress(progress);

    if (this.elapsedInStop >= STOP_DURATION_SEC) {
      this.advanceStop();
    }
  }
}
