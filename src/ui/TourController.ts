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

export interface TourCallbacks {
  onVisitBody: (id: CelestialBodyId) => void;
  onStateChange: (active: boolean) => void;
  onProgress: (progress0to1: number) => void;
}

export class TourController {
  private readonly callbacks: TourCallbacks;
  private active = false;
  private stopIndex = 0;
  private elapsedInStop = 0;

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
    this.callbacks.onStateChange(true);
    this.callbacks.onProgress(0);
    this.callbacks.onVisitBody(TOUR_STOPS[this.stopIndex]);
  }

  stop(): void {
    if (!this.active) return;
    this.active = false;
    this.elapsedInStop = 0;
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

  update(deltaTime: number): void {
    if (!this.active || deltaTime <= 0) return;

    this.elapsedInStop += deltaTime;
    const progress = Math.min(1, this.elapsedInStop / STOP_DURATION_SEC);
    this.callbacks.onProgress(progress);

    if (this.elapsedInStop >= STOP_DURATION_SEC) {
      this.elapsedInStop = 0;
      this.stopIndex = (this.stopIndex + 1) % TOUR_STOPS.length;
      this.callbacks.onVisitBody(TOUR_STOPS[this.stopIndex]);
    }
  }
}
