import { QUIZ_QUESTIONS, type QuizQuestion } from '../data/quizQuestions';
import { getBodyById, type CelestialBodyId } from '../data/solarSystemData';
import { getLocale, pickText, t } from '../i18n/translations';

export interface QuizStateSnapshot {
  active: boolean;
  finished: boolean;
  questionText: string | null;
  scoreText: string;
  feedbackText: string | null;
}

export interface QuizCallbacks {
  onStateChange: (snapshot: QuizStateSnapshot) => void;
  onCorrectAnswer: (targetId: CelestialBodyId) => void;
}

const SESSION_LENGTH = 10;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function playSuccessChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.3);
    });
    window.setTimeout(() => void ctx.close(), 700);
  } catch {
    // Ignore audio context errors
  }
}

export class QuizController {
  private readonly callbacks: QuizCallbacks;

  private readonly bannerEl = document.getElementById('quiz-banner')!;
  private readonly titleEl = document.getElementById('quiz-title')!;
  private readonly scoreEl = document.getElementById('quiz-score')!;
  private readonly promptEl = document.getElementById('quiz-prompt')!;
  private readonly feedbackEl = document.getElementById('quiz-feedback')!;
  private readonly hintBtn = document.getElementById('btn-quiz-hint') as HTMLButtonElement;
  private readonly nextBtn = document.getElementById('btn-quiz-next') as HTMLButtonElement;
  private readonly closeBtn = document.getElementById('btn-quiz-close') as HTMLButtonElement;

  private active = false;
  private finished = false;
  private deck: QuizQuestion[] = [];
  private index = 0;
  private score = 0;
  private solvedCurrent = false;
  private hintVisible = false;
  private feedbackState: { type: 'correct' | 'wrong' | 'hint' | 'done'; bodyId?: CelestialBodyId } | null = null;
  private autoAdvanceTimer: number | null = null;

  constructor(callbacks: QuizCallbacks) {
    this.callbacks = callbacks;

    this.hintBtn.addEventListener('click', () => {
      this.revealHint();
    });

    this.nextBtn.addEventListener('click', () => {
      if (this.finished) {
        this.start();
      } else {
        this.nextQuestion();
      }
    });

    this.closeBtn.addEventListener('click', () => {
      this.stop();
    });
  }

  private clearTimer(): void {
    if (this.autoAdvanceTimer !== null) {
      window.clearTimeout(this.autoAdvanceTimer);
      this.autoAdvanceTimer = null;
    }
  }

  isActive(): boolean {
    return this.active;
  }

  start(): void {
    this.clearTimer();
    this.active = true;
    this.finished = false;
    this.deck = shuffleArray(QUIZ_QUESTIONS).slice(0, SESSION_LENGTH);
    this.index = 0;
    this.score = 0;
    this.solvedCurrent = false;
    this.hintVisible = false;
    this.feedbackState = null;
    this.bannerEl.classList.remove('is-hidden');
    this.render();
  }

  stop(): void {
    this.clearTimer();
    if (!this.active) return;
    this.active = false;
    this.finished = false;
    this.feedbackState = null;
    this.bannerEl.classList.add('is-hidden');
    this.callbacks.onStateChange(this.getSnapshot());
  }

  toggle(): boolean {
    if (this.active) {
      this.stop();
    } else {
      this.start();
    }
    return this.active;
  }

  revealHint(): void {
    if (!this.active || this.finished) return;
    this.hintVisible = true;
    this.feedbackState = { type: 'hint' };
    this.render();
  }

  nextQuestion(): void {
    this.clearTimer();
    if (!this.active) return;
    if (this.index + 1 >= this.deck.length) {
      this.finished = true;
      this.feedbackState = { type: 'done' };
      this.render();
      return;
    }
    this.index += 1;
    this.solvedCurrent = false;
    this.hintVisible = false;
    this.feedbackState = null;
    this.render();
  }

  submitGuess(bodyId: CelestialBodyId): 'correct' | 'wrong' | 'ignored' {
    if (!this.active || this.finished || this.solvedCurrent) return 'ignored';
    const current = this.deck[this.index];
    if (!current) return 'ignored';

    if (bodyId === current.targetId) {
      this.solvedCurrent = true;
      this.score += 1;
      this.feedbackState = { type: 'correct' };
      playSuccessChime();
      this.callbacks.onCorrectAnswer(bodyId);
      this.render();
      this.clearTimer();
      this.autoAdvanceTimer = window.setTimeout(() => {
        this.autoAdvanceTimer = null;
        if (this.active && !this.finished) {
          this.nextQuestion();
        }
      }, 2800);
      return 'correct';
    }

    this.feedbackState = { type: 'wrong', bodyId };
    this.render();
    return 'wrong';
  }

  updateLocale(): void {
    if (this.active) {
      this.render();
    }
  }

  getSnapshot(): QuizStateSnapshot {
    if (!this.active) {
      return {
        active: false,
        finished: false,
        questionText: null,
        scoreText: '',
        feedbackText: null,
      };
    }

    const locale = getLocale();
    const current = this.deck[this.index];
    const questionText = this.finished
      ? `${t('quizFinish', locale)} ★ ${this.score} / ${this.deck.length}`
      : current
        ? pickText(current.prompt, locale)
        : null;

    return {
      active: true,
      finished: this.finished,
      questionText,
      scoreText: `★ ${this.score}/${this.deck.length}`,
      feedbackText: this.getFeedbackString(locale),
    };
  }

  private getFeedbackString(locale = getLocale()): string | null {
    if (!this.feedbackState) return null;
    const current = this.deck[this.index];
    if (this.feedbackState.type === 'correct' && current) {
      return `${t('quizCorrect', locale)} ${pickText(current.funFact, locale)}`;
    }
    if (this.feedbackState.type === 'hint' && current) {
      return pickText(current.hint, locale);
    }
    if (this.feedbackState.type === 'wrong' && this.feedbackState.bodyId) {
      const picked = getBodyById(this.feedbackState.bodyId);
      const name = picked ? pickText(picked.name, locale) : this.feedbackState.bodyId;
      return `${t('quizWrongPrefix', locale)} ${name} ${t('quizWrongSuffix', locale)}`;
    }
    if (this.feedbackState.type === 'done') {
      return `${t('quizFinish', locale)} ★ ${this.score} / ${this.deck.length}`;
    }
    return null;
  }

  private render(): void {
    const locale = getLocale();
    const current = this.deck[this.index];

    this.titleEl.textContent = t('quizTitle', locale);
    this.scoreEl.textContent = `${this.index + 1}/${this.deck.length} · ★ ${this.score}`;

    if (this.finished) {
      this.promptEl.textContent = `${t('quizFinish', locale)} ★ ${this.score} / ${this.deck.length}`;
      this.hintBtn.classList.add('is-hidden');
      this.nextBtn.textContent = t('quizRestart', locale);
    } else {
      this.promptEl.textContent = current ? pickText(current.prompt, locale) : '';
      this.hintBtn.classList.toggle('is-hidden', this.hintVisible || this.solvedCurrent);
      this.hintBtn.textContent = t('quizHint', locale);
      this.nextBtn.textContent = t('quizNext', locale);
    }

    const fb = this.getFeedbackString(locale);
    this.feedbackEl.textContent = fb ?? '';
    this.feedbackEl.classList.toggle('is-hidden', !fb);
    this.feedbackEl.classList.toggle('is-correct', this.feedbackState?.type === 'correct');
    this.feedbackEl.classList.toggle('is-wrong', this.feedbackState?.type === 'wrong');

    this.callbacks.onStateChange(this.getSnapshot());
  }

  dispose(): void {
    this.clearTimer();
  }
}
