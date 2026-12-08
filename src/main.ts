import './styles/main.css';

import { CosmicAmbient, type CosmicAmbientState } from './audio/CosmicAmbient';
import {
  getBodyById,
  type CelestialBodyId,
  type TextureQuality,
} from './data/solarSystemData';
import { getLocale, t, type Locale } from './i18n/translations';
import { SolarScene } from './scene/SolarScene';
import { checkVrSupported } from './scene/VrController';
import { HudController } from './ui/HudController';
import { InfoPanel } from './ui/InfoPanel';
import { LabelsOverlay } from './ui/LabelsOverlay';
import { TourController } from './ui/TourController';

const QUALITY_STORAGE_KEY = 'solar-system-tex-quality';

function readInitialQuality(): TextureQuality {
  try {
    const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (saved === '4k' || saved === '2k') return saved;
  } catch {
    // Ignore storage access errors
  }
  return window.innerWidth < 768 ? '2k' : '4k';
}

interface SolarAppDebugApi {
  getState: () => {
    paused: boolean;
    speed: number;
    selectedId: CelestialBodyId | null;
    orbitsVisible: boolean;
    labelsVisible: boolean;
    tourActive: boolean;
    inVr: boolean;
    simDateIso: string;
    textureQuality: TextureQuality;
    locale: Locale;
  };
  selectBody: (id: CelestialBodyId | null) => void;
  setSimDate: (isoDate: string) => void;
  toggleTour: () => boolean;
  getAudioState: () => CosmicAmbientState;
}

declare global {
  interface Window {
    __SOLAR_APP__?: SolarAppDebugApi;
  }
}

function registerServiceWorkerInProd(): void {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration errors in unsupported contexts
      });
    });
  }
}

function bootstrap(): void {
  registerServiceWorkerInProd();

  const canvasContainer = document.getElementById('canvas-container')!;
  const labelsContainer = document.getElementById('labels-layer')!;
  const infoPanelEl = document.getElementById('info-panel')!;
  const loadingScreen = document.getElementById('loading-screen')!;
  const loadingTitle = document.getElementById('loading-title')!;
  const loadingSubtitle = document.getElementById('loading-subtitle')!;
  const loadingBarFill = document.getElementById('loading-bar-fill')!;

  const initialLocale = getLocale();
  document.documentElement.lang = initialLocale;
  loadingTitle.textContent = t('loadingTitle', initialLocale);
  loadingSubtitle.textContent = t('loadingText', initialLocale);

  let paused = false;
  let simSpeed = 1.0;
  let loaderHidden = false;
  const initialQuality = readInitialQuality();

  const hideLoadingScreen = (): void => {
    if (loaderHidden) return;
    loaderHidden = true;
    loadingBarFill.style.width = '100%';
    window.setTimeout(() => {
      loadingScreen.classList.add('is-done');
    }, 220);
  };

  const fallbackTimer = window.setTimeout(hideLoadingScreen, 3500);

  const ambient = new CosmicAmbient();
  let scene: SolarScene | null = null;
  let audioInteracted = false;
  let cleanupAutoStart: (() => void) | null = null;

  const tour = new TourController({
    onVisitBody: (id) => {
      scene?.selectBody(id, { preserveVrAnchor: true });
    },
    onStateChange: (active) => {
      hud.setTourUI(active);
      scene?.syncVrTourState(active);
    },
    onProgress: (progress) => {
      hud.setTourProgress(progress);
    },
  });

  const selectBodyManual = (id: CelestialBodyId | null, preserveVrAnchor = false): void => {
    tour.stop();
    scene?.selectBody(id, { preserveVrAnchor });
  };

  const infoPanel = new InfoPanel(infoPanelEl, {
    onClose: () => {
      selectBodyManual(null);
    },
    onNavigate: (id) => {
      selectBodyManual(id);
    },
  });

  const labels = new LabelsOverlay(labelsContainer, (id) => {
    hud.dismissHint();
    selectBodyManual(id);
  });

  const hud = new HudController({
    onTogglePause: () => {
      paused = !paused;
      activeScene.syncVrPauseState(paused);
      return paused;
    },
    onSpeedChange: (speed) => {
      simSpeed = speed;
    },
    onToggleOrbits: () => {
      const next = !(scene?.getOrbitsVisible() ?? true);
      scene?.setOrbitsVisible(next);
      return next;
    },
    onToggleLabels: () => {
      const next = !labels.isVisible();
      labels.setVisible(next);
      scene?.syncVrLabelsState(next);
      return next;
    },
    onToggleTour: () => {
      return tour.toggle();
    },
    onOverview: () => {
      selectBodyManual(null);
    },
    onToggleSound: async () => {
      audioInteracted = true;
      cleanupAutoStart?.();
      return ambient.toggle();
    },
    onVolumeChange: (volume) => {
      ambient.setVolume(volume);
    },
    onUseDefaultAudio: async () => {
      return ambient.useDefaultTrack();
    },
    onLoadCustomAudio: async (file) => {
      audioInteracted = true;
      cleanupAutoStart?.();
      return ambient.loadCustomFile(file);
    },
    onDateChange: (date) => {
      tour.stop();
      scene?.setSimulationDate(date);
    },
    onSelectBody: (id) => {
      selectBodyManual(id);
    },
    onToggleQuality: () => {
      const current = activeScene.getTextureQuality();
      const next: TextureQuality = current === '4k' ? '2k' : '4k';
      activeScene.setTextureQuality(next);
      try {
        window.localStorage.setItem(QUALITY_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    },
    onToggleVr: async () => {
      audioInteracted = true;
      cleanupAutoStart?.();
      if (!ambient.isPlaying()) {
        void ambient.tryAutoStart().then((ok) => {
          if (ok) hud.setSoundUI(true);
        });
      }
      return activeScene.toggleVr();
    },
    onLocaleChanged: () => {
      labels.updateLocale();
      infoPanel.updateLocale();
      activeScene.updateVrLocale();
    },
  });

  const activeScene = new SolarScene(canvasContainer, {
    initialQuality,
    onVrSelectBody: (id, preserveAnchor) => {
      selectBodyManual(id, preserveAnchor);
    },
    onVrTogglePause: () => {
      paused = !paused;
      hud.setPausedUI(paused);
      return paused;
    },
    onVrToggleTour: () => {
      return tour.toggle();
    },
    onVrToggleOrbits: () => {
      const next = !(scene?.getOrbitsVisible() ?? true);
      scene?.setOrbitsVisible(next);
      hud.setOrbitsUI(next);
      return next;
    },
    onVrToggleLabels: () => {
      const next = !labels.isVisible();
      labels.setVisible(next);
      hud.setLabelsUI(next);
      return next;
    },
    onVrSessionChange: (inVr) => {
      hud.setVrActive(inVr);
    },
    onSelectBody: (body) => {
      if (body) {
        infoPanel.show(body);
        labels.setSelected(body.id);
        hud.setSelectedBody(body.id);
        hud.dismissHint();
        const depth = Math.min(1, body.orbitRadius / 126);
        ambient.setFocusDepth(depth);
      } else {
        infoPanel.hide();
        labels.setSelected(null);
        hud.setSelectedBody(null);
        ambient.setFocusDepth(0.2);
      }
    },
    onLoadProgress: (loaded, total) => {
      const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 100;
      loadingBarFill.style.width = `${Math.max(12, pct)}%`;
      if (loaded >= total && total > 0) {
        window.clearTimeout(fallbackTimer);
        hideLoadingScreen();
      }
    },
    onDateTick: (date) => {
      hud.setSimDateUI(date);
    },
  });
  scene = activeScene;

  hud.setSimDateUI(activeScene.getSimulationDate());
  hud.setQualityUI(activeScene.getTextureQuality());
  void checkVrSupported().then((supported) => {
    hud.setVrSupported(supported);
  });

  // Enable cosmic ambient by default; if browser blocks autoplay, unlock on first user gesture
  const attachAutoStartUnlock = (): void => {
    const onFirstGesture = (e: Event): void => {
      const target = e.target as HTMLElement | null;
      cleanupAutoStart?.();
      if (target?.closest('#btn-sound') || audioInteracted) {
        return;
      }
      audioInteracted = true;
      void ambient.tryAutoStart().then((ok) => {
        if (ok) {
          hud.setSoundUI(true);
        }
      });
    };

    window.addEventListener('click', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchend', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });

    cleanupAutoStart = () => {
      window.removeEventListener('click', onFirstGesture, true);
      window.removeEventListener('touchend', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      cleanupAutoStart = null;
    };
  };

  void ambient.tryAutoStart().then((started) => {
    if (audioInteracted) return;
    if (started) {
      hud.setSoundUI(true);
    } else {
      attachAutoStartUnlock();
    }
  });

  window.__SOLAR_APP__ = {
    getState: () => ({
      paused,
      speed: simSpeed,
      selectedId: activeScene.getSelectedId(),
      orbitsVisible: activeScene.getOrbitsVisible(),
      labelsVisible: labels.isVisible(),
      tourActive: tour.isActive(),
      inVr: activeScene.isInVr(),
      simDateIso: activeScene.getSimulationDate().toISOString().slice(0, 10),
      textureQuality: activeScene.getTextureQuality(),
      locale: getLocale(),
    }),
    selectBody: (id) => {
      if (id === null || getBodyById(id)) {
        selectBodyManual(id);
      }
    },
    setSimDate: (isoDate) => {
      const parsed = new Date(`${isoDate}T12:00:00Z`);
      if (!Number.isNaN(parsed.getTime())) {
        activeScene.setSimulationDate(parsed);
        hud.setSimDateUI(parsed);
      }
    },
    toggleTour: () => tour.toggle(),
    getAudioState: () => ambient.getState(),
  };

  let lastTime = performance.now();
  let smoothedDt = 0;

  const animate = (now: number): void => {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;

    if (document.hidden && !activeScene.isInVr()) {
      activeScene.update(0, simSpeed, paused);
      labels.updatePositions(activeScene.getProjectedBodies());
      return;
    }

    const clamped = Math.min(Math.max(rawDt, 0.001), 0.05);
    smoothedDt = smoothedDt === 0 ? clamped : smoothedDt * 0.85 + clamped * 0.15;

    tour.update(smoothedDt);
    activeScene.update(smoothedDt, simSpeed, paused);
    if (!activeScene.isInVr()) {
      labels.updatePositions(activeScene.getProjectedBodies());
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastTime = performance.now();
      smoothedDt = 0;
    }
  });

  window.addEventListener('beforeunload', () => {
    activeScene.stopLoop();
    cleanupAutoStart?.();
    tour.stop();
    hud.dispose();
    ambient.dispose();
    activeScene.dispose();
  });

  activeScene.startLoop(animate);
}

bootstrap();
