import { formatSimDate, toDateInputValue } from '../astronomy/ephemeris';
import { DEFAULT_TRACK_NAME } from '../audio/CosmicAmbient';
import {
  getBodyById,
  PRIMARY_STRIP_IDS,
  type CelestialBodyData,
  type CelestialBodyId,
  type TextureQuality,
} from '../data/solarSystemData';
import { getLocale, pickText, t, toggleLocale } from '../i18n/translations';

export interface HudCallbacks {
  onTogglePause: () => boolean;
  onSpeedChange: (speed: number) => void;
  onToggleOrbits: () => boolean;
  onToggleLabels: () => boolean;
  onToggleTour: () => boolean;
  onOverview: () => void;
  onToggleConstellations: () => boolean;
  onToggleCompare: () => boolean;
  onToggleQuiz: () => boolean;
  onToggleVoiceTour: () => boolean;
  onOrbitScaleChange: (scale0to1: number) => void;
  onTriggerEclipse: (type: 'solar' | 'lunar') => void;
  onToggleSound: () => Promise<boolean>;
  onVolumeChange: (volume: number) => void;
  onUseDefaultAudio: () => Promise<string>;
  onLoadCustomAudio: (file: File) => Promise<string>;
  onDateChange: (date: Date) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onToggleQuality: () => TextureQuality;
  onToggleVr: () => Promise<boolean>;
  onLocaleChanged: () => void;
}

const MIN_SPEED = 0.1;
const MAX_SPEED = 25;
const DEFAULT_VR_HTTPS_URL = 'https://vipmebelnn-glitch.github.io/Solar-System-3D/';

export function sliderToSpeed(sliderVal: number): number {
  const ratio = Math.min(1, Math.max(0, sliderVal / 100));
  const raw = MIN_SPEED * Math.pow(MAX_SPEED / MIN_SPEED, ratio);
  return Math.round(raw * 100) / 100;
}

export function speedToSlider(speed: number): number {
  const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
  const ratio = Math.log(clamped / MIN_SPEED) / Math.log(MAX_SPEED / MIN_SPEED);
  return Math.round(ratio * 100);
}

export class HudController {
  private readonly callbacks: HudCallbacks;

  private readonly appTitleEl = document.getElementById('app-title')!;
  private readonly speedBadgeEl = document.getElementById('speed-badge')!;
  private readonly dateBtn = document.getElementById('btn-date') as HTMLButtonElement;
  private readonly dateLabelEl = document.getElementById('date-label')!;
  private readonly datePopover = document.getElementById('date-popover')!;
  private readonly datePopoverTitleEl = document.getElementById('date-popover-title')!;
  private readonly dateInput = document.getElementById('date-input') as HTMLInputElement;
  private readonly dateTodayBtn = document.getElementById('btn-date-today') as HTMLButtonElement;
  private readonly dateApolloBtn = document.getElementById('btn-date-apollo') as HTMLButtonElement;
  private readonly dateAlignmentBtn = document.getElementById('btn-date-alignment') as HTMLButtonElement;
  private readonly dateHintEl = document.getElementById('date-hint')!;
  private readonly datePresetBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.date-preset-btn'),
  );

  private readonly soundWrapEl = document.querySelector('.sound-control')!;
  private readonly soundBtn = document.getElementById('btn-sound') as HTMLButtonElement;
  private readonly audioMenuBtn = document.getElementById('btn-audio-menu') as HTMLButtonElement;
  private readonly audioPopover = document.getElementById('audio-popover')!;
  private readonly audioPopoverTitleEl = document.getElementById('audio-popover-title')!;
  private readonly labelSoundEl = document.getElementById('label-sound')!;
  private readonly labelVolumeEl = document.getElementById('label-volume')!;
  private readonly volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
  private readonly audioTrackLabelEl = document.getElementById('audio-track-label')!;
  private readonly audioTrackTitleEl = document.getElementById('audio-track-title')!;
  private readonly audioLicenseNoteEl = document.getElementById('audio-license-note')!;
  private readonly customAudioBtn = document.getElementById('btn-custom-audio') as HTMLButtonElement;
  private readonly defaultAudioBtn = document.getElementById('btn-default-audio') as HTMLButtonElement;
  private readonly labelCustomAudioEl = document.getElementById('label-custom-audio')!;
  private readonly audioFileInput = document.getElementById('audio-file-input') as HTMLInputElement;

  private readonly tourBtn = document.getElementById('btn-tour') as HTMLButtonElement;
  private readonly labelTourEl = document.getElementById('label-tour')!;
  private readonly tourProgressTrackEl = document.getElementById('tour-progress-track')!;
  private readonly tourProgressFillEl = document.getElementById('tour-progress-fill')!;

  private readonly orbitsBtn = document.getElementById('btn-orbits') as HTMLButtonElement;
  private readonly labelOrbitsEl = document.getElementById('label-orbits')!;
  private readonly labelsBtn = document.getElementById('btn-labels') as HTMLButtonElement;
  private readonly labelLabelsEl = document.getElementById('label-labels')!;
  private readonly overviewBtn = document.getElementById('btn-overview') as HTMLButtonElement;
  private readonly labelOverviewEl = document.getElementById('label-overview')!;
  private readonly planetariumBtn = document.getElementById('btn-planetarium') as HTMLButtonElement;
  private readonly labelPlanetariumEl = document.getElementById('label-planetarium')!;
  private readonly planetariumPopover = document.getElementById('planetarium-popover')!;
  private readonly planetariumPopoverTitleEl = document.getElementById('planetarium-popover-title')!;
  private readonly constellationsBtn = document.getElementById('btn-mode-constellations') as HTMLButtonElement;
  private readonly labelConstellationsEl = document.getElementById('label-constellations')!;
  private readonly compareBtn = document.getElementById('btn-mode-compare') as HTMLButtonElement;
  private readonly labelCompareEl = document.getElementById('label-compare')!;
  private readonly quizBtn = document.getElementById('btn-mode-quiz') as HTMLButtonElement;
  private readonly labelQuizEl = document.getElementById('label-quiz')!;
  private readonly voiceTourBtn = document.getElementById('btn-mode-voice-tour') as HTMLButtonElement;
  private readonly labelVoiceTourEl = document.getElementById('label-voice-tour')!;
  private readonly labelOrbitScaleEl = document.getElementById('label-orbit-scale')!;
  private readonly orbitScaleBadgeEl = document.getElementById('orbit-scale-badge')!;
  private readonly orbitScaleSlider = document.getElementById('orbit-scale-slider') as HTMLInputElement;
  private readonly labelOrbitMinEl = document.getElementById('label-orbit-min')!;
  private readonly labelOrbitRealEl = document.getElementById('label-orbit-real')!;
  private readonly solarEclipseBtn = document.getElementById('btn-eclipse-solar') as HTMLButtonElement;
  private readonly lunarEclipseBtn = document.getElementById('btn-eclipse-lunar') as HTMLButtonElement;
  private readonly dateSolarEclipseBtn = document.getElementById('btn-date-solar-eclipse') as HTMLButtonElement;
  private readonly dateLunarEclipseBtn = document.getElementById('btn-date-lunar-eclipse') as HTMLButtonElement;
  private readonly compareBannerEl = document.getElementById('compare-banner')!;
  private readonly compareBannerTextEl = document.getElementById('compare-banner-text')!;
  private readonly compareExitBtn = document.getElementById('btn-compare-exit') as HTMLButtonElement;
  private readonly vrBtn = document.getElementById('btn-vr') as HTMLButtonElement;
  private readonly vrPopover = document.getElementById('vr-popover')!;
  private readonly vrPopoverTitleEl = document.getElementById('vr-popover-title')!;
  private readonly vrPopoverTextEl = document.getElementById('vr-popover-text')!;
  private readonly vrHttpsLinkEl = document.getElementById('vr-https-link') as HTMLAnchorElement;
  private readonly vrCopyBtn = document.getElementById('btn-vr-copy') as HTMLButtonElement;
  private readonly vrPopoverHintEl = document.getElementById('vr-popover-hint')!;
  private readonly qualityBtn = document.getElementById('btn-quality') as HTMLButtonElement;
  private readonly langBtn = document.getElementById('btn-lang') as HTMLButtonElement;

  private readonly hintPillEl = document.getElementById('hint-pill')!;
  private readonly hintTextEl = document.getElementById('hint-text')!;
  private readonly dismissHintBtn = document.getElementById('btn-dismiss-hint') as HTMLButtonElement;

  private readonly playPauseBtn = document.getElementById('btn-play-pause') as HTMLButtonElement;
  private readonly iconPauseEl = document.getElementById('icon-pause')!;
  private readonly iconPlayEl = document.getElementById('icon-play')!;
  private readonly labelSpeedEl = document.getElementById('label-speed')!;
  private readonly speedSlider = document.getElementById('speed-slider') as HTMLInputElement;
  private readonly presetBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.preset-btn'),
  );
  private readonly planetStripEl = document.getElementById('planet-strip')!;

  private readonly planetChips = new Map<
    CelestialBodyId,
    { btn: HTMLButtonElement; labelSpan: HTMLSpanElement; data: CelestialBodyData }
  >();

  private paused = false;
  private currentSpeed = 1;
  private soundPlaying = false;
  private tourActive = false;
  private currentSimDate = new Date();
  private customTrackName: string | null = null;
  private vrSupported = false;
  private vrCopyResetTimer: number | null = null;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.buildPlanetStrip();
    this.bindEvents();
    this.syncSpeedUI(1);
    this.setSimDateUI(new Date());
    this.updateLocale();
  }

  private buildPlanetStrip(): void {
    for (const id of PRIMARY_STRIP_IDS) {
      const body = getBodyById(id);
      if (!body) continue;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'planet-chip';
      btn.style.setProperty('--chip-accent', body.accentColor);
      btn.dataset.bodyId = body.id;

      const dot = document.createElement('span');
      dot.className = 'planet-chip-dot';
      dot.setAttribute('aria-hidden', 'true');

      const labelSpan = document.createElement('span');
      labelSpan.textContent = pickText(body.name, getLocale());

      btn.append(dot, labelSpan);
      btn.addEventListener('click', () => {
        this.dismissHint();
        this.callbacks.onSelectBody(body.id);
      });

      this.planetStripEl.appendChild(btn);
      this.planetChips.set(body.id, { btn, labelSpan, data: body });
    }
  }

  private bindEvents(): void {
    this.playPauseBtn.addEventListener('click', () => {
      const nextPaused = this.callbacks.onTogglePause();
      this.setPausedUI(nextPaused);
    });

    this.speedSlider.addEventListener('input', () => {
      const speed = sliderToSpeed(Number(this.speedSlider.value));
      this.syncSpeedUI(speed);
      this.callbacks.onSpeedChange(speed);
    });

    for (const btn of this.presetBtns) {
      btn.addEventListener('click', () => {
        const speed = Number(btn.dataset.speed ?? '1');
        this.syncSpeedUI(speed);
        this.callbacks.onSpeedChange(speed);
      });
    }

    this.tourBtn.addEventListener('click', () => {
      const active = this.callbacks.onToggleTour();
      this.setTourUI(active);
    });

    this.orbitsBtn.addEventListener('click', () => {
      const active = this.callbacks.onToggleOrbits();
      this.setOrbitsUI(active);
    });

    this.labelsBtn.addEventListener('click', () => {
      const active = this.callbacks.onToggleLabels();
      this.setLabelsUI(active);
    });

    this.overviewBtn.addEventListener('click', () => {
      this.callbacks.onOverview();
    });

    this.planetariumBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = this.planetariumPopover.classList.contains('is-hidden');
      this.closePopovers();
      if (willOpen) {
        this.planetariumPopover.classList.remove('is-hidden');
        this.planetariumBtn.setAttribute('aria-expanded', 'true');
      }
    });

    this.constellationsBtn.addEventListener('click', () => {
      this.setConstellationsUI(this.callbacks.onToggleConstellations());
    });

    this.compareBtn.addEventListener('click', () => {
      this.setCompareUI(this.callbacks.onToggleCompare());
      this.closePopovers();
    });

    this.compareExitBtn.addEventListener('click', () => {
      this.setCompareUI(this.callbacks.onToggleCompare());
    });

    this.quizBtn.addEventListener('click', () => {
      this.setQuizUI(this.callbacks.onToggleQuiz());
      this.closePopovers();
    });

    this.voiceTourBtn.addEventListener('click', () => {
      this.setVoiceTourUI(this.callbacks.onToggleVoiceTour());
    });

    this.orbitScaleSlider.addEventListener('input', () => {
      const scale0to1 = Math.min(1, Math.max(0, Number(this.orbitScaleSlider.value) / 100));
      this.setOrbitScaleUI(scale0to1);
      this.callbacks.onOrbitScaleChange(scale0to1);
    });

    this.solarEclipseBtn.addEventListener('click', () => {
      this.closePopovers();
      this.callbacks.onTriggerEclipse('solar');
    });

    this.lunarEclipseBtn.addEventListener('click', () => {
      this.closePopovers();
      this.callbacks.onTriggerEclipse('lunar');
    });

    this.soundBtn.addEventListener('click', async () => {
      const playing = await this.callbacks.onToggleSound();
      this.setSoundUI(playing);
    });

    this.audioMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = this.audioPopover.classList.contains('is-hidden');
      this.closePopovers();
      if (willOpen) {
        this.audioPopover.classList.remove('is-hidden');
        this.audioMenuBtn.setAttribute('aria-expanded', 'true');
      }
    });

    this.volumeSlider.addEventListener('input', () => {
      this.callbacks.onVolumeChange(Number(this.volumeSlider.value) / 100);
    });

    this.customAudioBtn.addEventListener('click', () => {
      this.audioFileInput.click();
    });

    this.defaultAudioBtn.addEventListener('click', async () => {
      const name = await this.callbacks.onUseDefaultAudio();
      this.customTrackName = null;
      this.audioTrackTitleEl.textContent = name;
      this.defaultAudioBtn.classList.add('is-hidden');
      this.audioLicenseNoteEl.classList.remove('is-hidden');
    });

    this.audioFileInput.addEventListener('change', async () => {
      const file = this.audioFileInput.files?.[0];
      if (!file) return;
      const trackName = await this.callbacks.onLoadCustomAudio(file);
      this.customTrackName = trackName;
      this.setSoundUI(true);
      this.audioTrackTitleEl.textContent = `${t('audioCustomActive')}: ${trackName}`;
      this.defaultAudioBtn.classList.remove('is-hidden');
      this.audioLicenseNoteEl.classList.add('is-hidden');
      this.audioFileInput.value = '';
    });

    this.dateBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = this.datePopover.classList.contains('is-hidden');
      this.closePopovers();
      if (willOpen) {
        this.dateInput.value = toDateInputValue(this.currentSimDate);
        this.datePopover.classList.remove('is-hidden');
        this.dateBtn.setAttribute('aria-expanded', 'true');
      }
    });

    this.dateInput.addEventListener('change', () => {
      if (!this.dateInput.value) return;
      const parsed = new Date(`${this.dateInput.value}T12:00:00Z`);
      if (!Number.isNaN(parsed.getTime())) {
        this.setSimDateUI(parsed);
        this.callbacks.onDateChange(parsed);
      }
    });

    for (const btn of this.datePresetBtns) {
      btn.addEventListener('click', () => {
        const eclipseType = btn.dataset.eclipse as 'solar' | 'lunar' | undefined;
        if (eclipseType) {
          this.closePopovers();
          this.callbacks.onTriggerEclipse(eclipseType);
          return;
        }
        const val = btn.dataset.date;
        if (!val) return;
        const targetDate = val === 'today' ? new Date() : new Date(`${val}T12:00:00Z`);
        this.dateInput.value = toDateInputValue(targetDate);
        this.setSimDateUI(targetDate);
        this.callbacks.onDateChange(targetDate);
      });
    }

    this.vrBtn.addEventListener('click', async (e) => {
      if (!this.vrSupported) {
        e.stopPropagation();
        const willOpen = this.vrPopover.classList.contains('is-hidden');
        this.closePopovers();
        if (willOpen) {
          this.vrPopover.classList.remove('is-hidden');
          this.vrBtn.setAttribute('aria-expanded', 'true');
        }
        return;
      }

      this.closePopovers();
      try {
        const active = await this.callbacks.onToggleVr();
        this.setVrActive(active);
      } catch {
        // Ignore cancelled or unsupported WebXR session requests
      }
    });

    this.vrCopyBtn.addEventListener('click', async () => {
      const copied = await this.copyTextToClipboard(this.getVrHttpsUrl());
      if (!copied) return;

      this.vrCopyBtn.textContent = t('vrLinkCopied');
      if (this.vrCopyResetTimer !== null) {
        window.clearTimeout(this.vrCopyResetTimer);
      }
      this.vrCopyResetTimer = window.setTimeout(() => {
        this.vrCopyResetTimer = null;
        this.vrCopyBtn.textContent = t('vrCopyLink');
      }, 2000);
    });

    this.qualityBtn.addEventListener('click', () => {
      const nextQuality = this.callbacks.onToggleQuality();
      this.setQualityUI(nextQuality);
    });

    this.langBtn.addEventListener('click', () => {
      toggleLocale();
      this.updateLocale();
      this.callbacks.onLocaleChanged();
    });

    this.dismissHintBtn.addEventListener('click', () => {
      this.dismissHint();
    });

    document.addEventListener('pointerdown', this.onDocumentPointerDown);
    window.addEventListener('keydown', this.onKeyDown);
  }

  private onDocumentPointerDown = (e: PointerEvent): void => {
    const target = e.target as Node | null;
    if (!target) return;

    const insideDate = this.datePopover.contains(target) || this.dateBtn.contains(target);
    const insideAudio = this.audioPopover.contains(target) || this.audioMenuBtn.contains(target);
    const insidePlanetarium = this.planetariumPopover.contains(target) || this.planetariumBtn.contains(target);
    const insideVr = this.vrPopover.contains(target) || this.vrBtn.contains(target);

    if (!insideDate && !insideAudio && !insidePlanetarium && !insideVr) {
      this.closePopovers();
    }
  };

  closePopovers(): void {
    this.datePopover.classList.add('is-hidden');
    this.audioPopover.classList.add('is-hidden');
    this.planetariumPopover.classList.add('is-hidden');
    this.vrPopover.classList.add('is-hidden');
    this.dateBtn.setAttribute('aria-expanded', 'false');
    this.audioMenuBtn.setAttribute('aria-expanded', 'false');
    this.planetariumBtn.setAttribute('aria-expanded', 'false');
    this.vrBtn.setAttribute('aria-expanded', 'false');
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.setPausedUI(this.callbacks.onTogglePause());
        break;
      case 'KeyT':
        this.setTourUI(this.callbacks.onToggleTour());
        break;
      case 'KeyO': {
        const active = this.callbacks.onToggleOrbits();
        this.setOrbitsUI(active);
        break;
      }
      case 'KeyL': {
        const active = this.callbacks.onToggleLabels();
        this.setLabelsUI(active);
        break;
      }
      case 'KeyC':
        this.setConstellationsUI(this.callbacks.onToggleConstellations());
        break;
      case 'KeyS':
        this.setCompareUI(this.callbacks.onToggleCompare());
        break;
      case 'KeyQ':
        this.setQuizUI(this.callbacks.onToggleQuiz());
        break;
      case 'KeyM':
        void this.callbacks.onToggleSound().then((playing) => this.setSoundUI(playing));
        break;
      case 'Escape':
        this.closePopovers();
        this.callbacks.onOverview();
        break;
      case 'Digit0':
        this.callbacks.onSelectBody('sun');
        break;
      case 'Digit1':
        this.callbacks.onSelectBody('mercury');
        break;
      case 'Digit2':
        this.callbacks.onSelectBody('venus');
        break;
      case 'Digit3':
        this.callbacks.onSelectBody('earth');
        break;
      case 'Digit4':
        this.callbacks.onSelectBody('mars');
        break;
      case 'Digit5':
        this.callbacks.onSelectBody('jupiter');
        break;
      case 'Digit6':
        this.callbacks.onSelectBody('saturn');
        break;
      case 'Digit7':
        this.callbacks.onSelectBody('uranus');
        break;
      case 'Digit8':
        this.callbacks.onSelectBody('neptune');
        break;
      case 'Digit9':
        this.callbacks.onSelectBody('pluto');
        break;
    }
  };

  setPausedUI(paused: boolean): void {
    this.paused = paused;
    this.iconPauseEl.classList.toggle('is-hidden', paused);
    this.iconPlayEl.classList.toggle('is-hidden', !paused);
    this.playPauseBtn.setAttribute('aria-pressed', String(paused));
    this.updateSpeedBadge();
  }

  syncSpeedUI(speed: number): void {
    this.currentSpeed = speed;
    this.speedSlider.value = String(speedToSlider(speed));
    for (const btn of this.presetBtns) {
      const presetVal = Number(btn.dataset.speed ?? '1');
      btn.classList.toggle('is-active', Math.abs(presetVal - speed) < 0.05);
    }
    this.updateSpeedBadge();
  }

  private updateSpeedBadge(): void {
    if (this.paused) {
      this.speedBadgeEl.textContent = t('pausedBadge');
      this.speedBadgeEl.classList.add('is-paused');
    } else {
      const formatted =
        this.currentSpeed < 1
          ? this.currentSpeed.toFixed(2).replace(/0$/, '')
          : this.currentSpeed.toFixed(1);
      this.speedBadgeEl.textContent = `${formatted}×`;
      this.speedBadgeEl.classList.remove('is-paused');
    }
  }

  setSimDateUI(date: Date): void {
    this.currentSimDate = date;
    this.dateLabelEl.textContent = formatSimDate(date, getLocale());
  }

  setTourUI(active: boolean): void {
    this.tourActive = active;
    this.tourBtn.classList.toggle('is-active', active);
    this.tourBtn.setAttribute('aria-pressed', String(active));
    this.labelTourEl.textContent = active ? t('tourStop') : t('tour');
    this.tourProgressTrackEl.classList.toggle('is-hidden', !active);
    if (!active) {
      this.tourProgressFillEl.style.width = '0%';
    }
  }

  setOrbitsUI(active: boolean): void {
    this.orbitsBtn.classList.toggle('is-active', active);
    this.orbitsBtn.setAttribute('aria-pressed', String(active));
  }

  setLabelsUI(active: boolean): void {
    this.labelsBtn.classList.toggle('is-active', active);
    this.labelsBtn.setAttribute('aria-pressed', String(active));
  }

  setConstellationsUI(active: boolean): void {
    this.constellationsBtn.classList.toggle('is-active', active);
    this.constellationsBtn.setAttribute('aria-pressed', String(active));
  }

  setCompareUI(active: boolean): void {
    this.compareBtn.classList.toggle('is-active', active);
    this.compareBtn.setAttribute('aria-pressed', String(active));
    this.compareBannerEl.classList.toggle('is-hidden', !active);
  }

  setQuizUI(active: boolean): void {
    this.quizBtn.classList.toggle('is-active', active);
    this.quizBtn.setAttribute('aria-pressed', String(active));
  }

  setOrbitScaleUI(scale0to1: number): void {
    const clamped = Math.min(1, Math.max(0, scale0to1));
    const pct = Math.round(clamped * 100);
    this.orbitScaleSlider.value = String(pct);
    const locale = getLocale();
    if (pct <= 0) {
      this.orbitScaleBadgeEl.textContent = t('orbitScaleCompact', locale);
    } else if (pct >= 100) {
      this.orbitScaleBadgeEl.textContent = t('orbitScaleReal', locale);
    } else {
      this.orbitScaleBadgeEl.textContent = `${pct}%`;
    }
  }

  setVoiceTourUI(active: boolean): void {
    this.voiceTourBtn.classList.toggle('is-active', active);
    this.voiceTourBtn.setAttribute('aria-pressed', String(active));
  }

  setTourProgress(progress0to1: number): void {
    this.tourProgressFillEl.style.width = `${Math.round(progress0to1 * 100)}%`;
  }

  private getVrHttpsUrl(): string {
    return window.location.protocol === 'https:' ? window.location.href : DEFAULT_VR_HTTPS_URL;
  }

  private async copyTextToClipboard(text: string): Promise<boolean> {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below for restricted or non-HTTPS origins
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      document.body.removeChild(textarea);
    }
    return copied;
  }

  private updateVrButtonTitle(locale = getLocale()): void {
    if (!this.vrSupported) {
      this.vrBtn.title = t('vrUnavailableTooltip', locale);
      return;
    }
    this.vrBtn.title = this.vrBtn.classList.contains('is-active')
      ? t('vrExit', locale)
      : t('vrEnter', locale);
  }

  setVrSupported(supported: boolean): void {
    this.vrSupported = supported;
    this.vrBtn.classList.toggle('is-unavailable', !supported);
    if (supported) {
      this.vrPopover.classList.add('is-hidden');
      this.vrBtn.setAttribute('aria-expanded', 'false');
    }
    this.updateVrButtonTitle();
  }

  setVrActive(active: boolean): void {
    this.vrBtn.classList.toggle('is-active', active);
    this.vrBtn.setAttribute('aria-pressed', String(active));
    this.updateVrButtonTitle();
  }

  setQualityUI(quality: TextureQuality): void {
    this.qualityBtn.textContent = quality.toUpperCase();
    this.qualityBtn.classList.toggle('is-active', quality === '4k');
    this.qualityBtn.setAttribute('aria-pressed', String(quality === '4k'));
  }

  setSoundUI(playing: boolean): void {
    this.soundPlaying = playing;
    this.soundWrapEl.classList.toggle('is-playing', playing);
    this.soundBtn.setAttribute('aria-pressed', String(playing));
    this.labelSoundEl.textContent = playing ? t('soundOn') : t('soundOff');
  }

  setSelectedBody(id: CelestialBodyId | null): void {
    const body = id ? getBodyById(id) : undefined;
    const highlightId = body?.parentId ?? id;

    for (const [bodyId, entry] of this.planetChips.entries()) {
      const active = bodyId === highlightId;
      entry.btn.classList.toggle('is-active', active);
      if (active) {
        entry.btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }

  dismissHint(): void {
    this.hintPillEl.classList.add('is-hidden');
  }

  updateLocale(): void {
    const locale = getLocale();
    document.title = `${t('appTitle', locale)} 3D`;
    this.appTitleEl.textContent = t('appTitle', locale);
    this.labelSoundEl.textContent = this.soundPlaying ? t('soundOn', locale) : t('soundOff', locale);
    this.soundBtn.title = `${t('soundTitle', locale)} (M)`;
    this.audioMenuBtn.title = t('audioSettings', locale);
    this.audioPopoverTitleEl.textContent = t('audioSettings', locale);
    this.audioTrackLabelEl.textContent = t('audioTrackLabel', locale);
    this.labelVolumeEl.textContent = t('volume', locale);
    this.volumeSlider.setAttribute('aria-label', t('volume', locale));
    this.labelCustomAudioEl.textContent = t('audioCustomTrack', locale);
    this.defaultAudioBtn.textContent = t('audioDefaultTrack', locale);
    this.audioLicenseNoteEl.textContent = t('audioLicenseNote', locale);
    this.audioTrackTitleEl.textContent = this.customTrackName
      ? `${t('audioCustomActive', locale)}: ${this.customTrackName}`
      : DEFAULT_TRACK_NAME;

    this.dateBtn.title = t('ephemerisTitle', locale);
    this.datePopoverTitleEl.textContent = t('ephemerisTitle', locale);
    this.dateTodayBtn.textContent = t('ephemerisToday', locale);
    this.dateApolloBtn.textContent = t('ephemerisApollo', locale);
    this.dateAlignmentBtn.textContent = t('ephemerisAlignment', locale);
    this.dateHintEl.textContent = t('ephemerisHint', locale);
    this.dateLabelEl.textContent = formatSimDate(this.currentSimDate, locale);

    this.labelTourEl.textContent = this.tourActive ? t('tourStop', locale) : t('tour', locale);
    this.tourBtn.title = t('tourTooltip', locale);
    this.labelOrbitsEl.textContent = t('orbits', locale);
    this.orbitsBtn.title = `${t('orbits', locale)} (O)`;
    this.labelLabelsEl.textContent = t('labels', locale);
    this.labelsBtn.title = `${t('labels', locale)} (L)`;
    this.labelOverviewEl.textContent = t('overview', locale);
    this.overviewBtn.title = `${t('overview', locale)} (Esc)`;

    this.labelPlanetariumEl.textContent = t('planetarium', locale);
    this.planetariumBtn.title = t('planetariumTitle', locale);
    this.planetariumPopoverTitleEl.textContent = t('planetariumTitle', locale);
    this.labelConstellationsEl.textContent = t('constellations', locale);
    this.constellationsBtn.title = `${t('constellations', locale)} (C)`;
    this.labelCompareEl.textContent = t('compareSizes', locale);
    this.compareBtn.title = `${t('compareSizes', locale)} (S)`;
    this.labelQuizEl.textContent = t('quiz', locale);
    this.quizBtn.title = `${t('quiz', locale)} (Q)`;
    this.labelVoiceTourEl.textContent = t('voiceAutoTour', locale);
    this.labelOrbitScaleEl.textContent = t('orbitScaleTitle', locale);
    this.orbitScaleSlider.setAttribute('aria-label', t('orbitScaleTitle', locale));
    this.labelOrbitMinEl.textContent = t('orbitScaleCompact', locale);
    this.labelOrbitRealEl.textContent = t('orbitScaleReal', locale);
    this.setOrbitScaleUI(Number(this.orbitScaleSlider.value) / 100);
    this.solarEclipseBtn.textContent = `🌑 ${t('solarEclipse', locale)}`;
    this.lunarEclipseBtn.textContent = `🌕 ${t('lunarEclipse', locale)}`;
    this.dateSolarEclipseBtn.textContent = t('solarEclipse', locale);
    this.dateLunarEclipseBtn.textContent = t('lunarEclipse', locale);
    this.compareBannerTextEl.textContent = t('compareBanner', locale);
    this.compareExitBtn.textContent = t('compareExit', locale);
    this.updateVrButtonTitle(locale);
    this.vrPopoverTitleEl.textContent = t('vrPopoverTitle', locale);
    this.vrPopoverTextEl.textContent = t('vrUnavailableMessage', locale);
    this.vrPopoverHintEl.textContent = t('vrPopoverHint', locale);
    const httpsUrl = this.getVrHttpsUrl();
    this.vrHttpsLinkEl.href = httpsUrl;
    this.vrHttpsLinkEl.textContent = httpsUrl;
    if (this.vrCopyResetTimer === null) {
      this.vrCopyBtn.textContent = t('vrCopyLink', locale);
    }
    this.qualityBtn.title = t('qualityTooltip', locale);
    this.langBtn.textContent = t('langSwitch', locale);
    this.langBtn.title = t('langTooltip', locale);
    this.labelSpeedEl.textContent = t('speed', locale);
    this.playPauseBtn.title = `${t('pause', locale)} / ${t('play', locale)} (Space)`;

    const isMobile = window.innerWidth < 768;
    this.hintTextEl.textContent = isMobile ? t('hintTextMobile', locale) : t('hintText', locale);

    this.updateSpeedBadge();

    for (const entry of this.planetChips.values()) {
      entry.labelSpan.textContent = pickText(entry.data.name, locale);
    }
  }

  dispose(): void {
    document.removeEventListener('pointerdown', this.onDocumentPointerDown);
    window.removeEventListener('keydown', this.onKeyDown);
    if (this.vrCopyResetTimer !== null) {
      window.clearTimeout(this.vrCopyResetTimer);
      this.vrCopyResetTimer = null;
    }
  }
}
