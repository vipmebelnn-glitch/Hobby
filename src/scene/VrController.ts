import * as THREE from 'three';
import { getBodyDetails } from '../data/planetDetails';
import {
  SOLAR_SYSTEM_BODIES,
  type CelestialBodyData,
  type CelestialBodyId,
} from '../data/solarSystemData';
import { getLocale, pickText, t } from '../i18n/translations';
import { computeVisitorStats } from '../ui/InfoPanel';

export async function checkVrSupported(): Promise<boolean> {
  if (!navigator.xr) return false;
  try {
    return await navigator.xr.isSessionSupported('immersive-vr');
  } catch {
    return false;
  }
}

export function computeVrFlightBasis(
  rigYawRad: number,
  headWorldDir: THREE.Vector3,
  outForward: THREE.Vector3,
  outRight: THREE.Vector3,
): void {
  outForward.set(headWorldDir.x, 0, headWorldDir.z);
  if (outForward.lengthSq() > 0.0001) {
    outForward.normalize();
  } else {
    outForward.set(-Math.sin(rigYawRad), 0, -Math.cos(rigYawRad)).normalize();
  }
  // Cross product of horizontal forward (fx, 0, fz) with world up (0, 1, 0) = (-fz, 0, fx)
  outRight.set(-outForward.z, 0, outForward.x);
}

export interface VrBodyTarget {
  data: CelestialBodyData;
  displayRadius?: number;
  getWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  getSurfaceNormal?: (out: THREE.Vector3) => THREE.Vector3;
  getSurfaceForward?: (out: THREE.Vector3) => THREE.Vector3;
}

export interface VrControllerCallbacks {
  onSelectBody: (id: CelestialBodyId | null, preserveAnchor?: boolean) => void;
  onTogglePause: () => boolean;
  onToggleTour: () => boolean;
  onToggleOrbits: () => boolean;
  onToggleLabels: () => boolean;
  onToggleConstellations: () => boolean;
  onToggleCompare: () => boolean;
  onToggleQuiz: () => boolean;
  onToggleSpeak: () => boolean;
  onSessionChange: (inVr: boolean) => void;
  getBodyTarget: (id: CelestialBodyId) => VrBodyTarget | null;
  getCameraResetState: () => { pos: THREE.Vector3; target: THREE.Vector3 };
  restoreDesktopCamera: (pos: THREE.Vector3, target: THREE.Vector3) => void;
}

interface PanelButtonRect {
  action:
    | 'prev'
    | 'pause'
    | 'overview'
    | 'next'
    | 'tour'
    | 'orbits'
    | 'labels'
    | 'help'
    | 'constellations'
    | 'compare'
    | 'quiz'
    | 'speak'
    | 'details'
    | 'close';
  x: number;
  y: number;
  w: number;
  h: number;
}

interface HelpButtonRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ControllerVisual {
  grip: THREE.XRTargetRaySpace;
  rayLine: THREE.Line;
  reticle: THREE.Mesh;
}

interface VrFlyTransition {
  active: boolean;
  elapsed: number;
  duration: number;
  startRigPos: THREE.Vector3;
  endOffset: THREE.Vector3;
  startRigYaw: number;
  deltaRigYaw: number;
  fixedDest?: THREE.Vector3;
}

const PANEL_CANVAS_W = 1024;
const PANEL_CANVAS_BASE_H = 780;
const PANEL_WORLD_W = 1.62;
const PANEL_WORLD_BASE_H = PANEL_WORLD_W * (PANEL_CANVAS_BASE_H / PANEL_CANVAS_W);
const PANEL_BUTTON_H = 54;
const QUIZ_CANVAS_W = 1024;
const QUIZ_CANVAS_H = 216;

function buildPanelButtonRects(row1Y: number): PanelButtonRect[] {
  const row2Y = row1Y + 68;
  const row3Y = row1Y + 136;
  return [
    { action: 'details', x: 688, y: 34, w: 224, h: 52 },
    { action: 'close', x: 924, y: 34, w: 52, h: 52 },
    { action: 'prev', x: 48, y: row1Y, w: 214, h: PANEL_BUTTON_H },
    { action: 'pause', x: 282, y: row1Y, w: 222, h: PANEL_BUTTON_H },
    { action: 'overview', x: 524, y: row1Y, w: 222, h: PANEL_BUTTON_H },
    { action: 'next', x: 766, y: row1Y, w: 210, h: PANEL_BUTTON_H },
    { action: 'tour', x: 48, y: row2Y, w: 214, h: PANEL_BUTTON_H },
    { action: 'orbits', x: 282, y: row2Y, w: 222, h: PANEL_BUTTON_H },
    { action: 'labels', x: 524, y: row2Y, w: 222, h: PANEL_BUTTON_H },
    { action: 'help', x: 766, y: row2Y, w: 210, h: PANEL_BUTTON_H },
    { action: 'constellations', x: 48, y: row3Y, w: 214, h: PANEL_BUTTON_H },
    { action: 'compare', x: 282, y: row3Y, w: 222, h: PANEL_BUTTON_H },
    { action: 'quiz', x: 524, y: row3Y, w: 222, h: PANEL_BUTTON_H },
    { action: 'speak', x: 766, y: row3Y, w: 210, h: PANEL_BUTTON_H },
  ];
}

function wrapAnglePi(angle: number): number {
  let a = (angle + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

const HELP_CANVAS_W = 1024;
const HELP_CANVAS_H = 720;
const HELP_CLOSE_RECTS: HelpButtonRect[] = [
  { x: 938, y: 28, w: 54, h: 54 },
  { x: 312, y: 626, w: 400, h: 64 },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = Number.POSITIVE_INFINITY,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export class VrController {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly vrRig: THREE.Group;
  private readonly pickTargets: THREE.Object3D[];
  private readonly callbacks: VrControllerCallbacks;

  private readonly controllerVisuals: ControllerVisual[] = [];
  private readonly labelSprites = new Map<
    CelestialBodyId,
    { sprite: THREE.Sprite; canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; data: CelestialBodyData }
  >();
  private readonly labelsGroup = new THREE.Group();

  private readonly infoPanelCanvas = document.createElement('canvas');
  private infoPanelTex: THREE.CanvasTexture;
  private readonly infoPanelMesh: THREE.Mesh;
  private currentPanelCanvasH = PANEL_CANVAS_BASE_H;
  private activeButtonRects: PanelButtonRect[] = buildPanelButtonRects(562);

  private readonly helpPanelCanvas = document.createElement('canvas');
  private readonly helpPanelTex: THREE.CanvasTexture;
  private readonly helpPanelMesh: THREE.Mesh;

  private readonly quizPanelCanvas = document.createElement('canvas');
  private readonly quizPanelTex: THREE.CanvasTexture;
  private readonly quizPanelMesh: THREE.Mesh;

  private readonly raycaster = new THREE.Raycaster();
  private readonly tempMatrix = new THREE.Matrix4();
  private readonly tempVec = new THREE.Vector3();
  private readonly tempForward = new THREE.Vector3();
  private readonly tempRight = new THREE.Vector3();
  private readonly prevFocusPos = new THREE.Vector3();
  private readonly currentFocusPos = new THREE.Vector3();
  private readonly deltaVec = new THREE.Vector3();

  private readonly savedDesktopState = {
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  };

  private readonly flyTransition: VrFlyTransition = {
    active: false,
    elapsed: 0,
    duration: 1.2,
    startRigPos: new THREE.Vector3(),
    endOffset: new THREE.Vector3(),
    startRigYaw: 0,
    deltaRigYaw: 0,
  };

  private focusedTarget: VrBodyTarget | null = null;
  private currentPanelBody: CelestialBodyData | null = null;
  private isPaused = false;
  private tourActive = false;
  private orbitsEnabled = true;
  private labelsEnabled = true;
  private constellationsEnabled = false;
  private compareModeActive = false;
  private orbitScale = 0;
  private isSpeaking = false;
  private calcAgeYears = 10;
  private calcWeightKg = 35;
  private quizText: string | null = null;
  private quizScoreText = '';
  private quizFeedbackText: string | null = null;
  private vrDetailsMode = false;
  private anchorLocalYaw: number | null = null;
  private hoveredButton: PanelButtonRect['action'] | null = null;
  private hoveredHelpClose = false;
  private prevPausePressed = false;
  private prevOverviewPressed = false;
  private prevTourPressed = false;
  private prevOrbitsPressed = false;
  private prevLabelsPressed = false;
  private prevHelpPressed = false;
  private sessionActive = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    vrRig: THREE.Group,
    pickTargets: THREE.Object3D[],
    callbacks: VrControllerCallbacks,
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.vrRig = vrRig;
    this.pickTargets = pickTargets;
    this.callbacks = callbacks;

    // 1. Setup dual laser-pointer controllers inside vrRig
    for (let i = 0; i < 2; i++) {
      const grip = this.renderer.xr.getController(i);
      grip.visible = false;

      const wandGeo = new THREE.CylinderGeometry(0.012, 0.018, 0.14, 12);
      wandGeo.rotateX(Math.PI / 2);
      const wandMat = new THREE.MeshStandardMaterial({
        color: 0x16223d,
        emissive: 0x224477,
        roughness: 0.4,
        metalness: 0.6,
      });
      const wand = new THREE.Mesh(wandGeo, wandMat);
      grip.add(wand);

      const rayGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -1),
      ]);
      const rayMat = new THREE.LineBasicMaterial({
        color: 0x7fd8ff,
        transparent: true,
        opacity: 0.85,
      });
      const rayLine = new THREE.Line(rayGeo, rayMat);
      rayLine.scale.z = 80;
      grip.add(rayLine);

      const reticleGeo = new THREE.SphereGeometry(0.025, 12, 12);
      const reticleMat = new THREE.MeshBasicMaterial({ color: 0x9ce6ff });
      const reticle = new THREE.Mesh(reticleGeo, reticleMat);
      reticle.visible = false;
      grip.add(reticle);

      grip.addEventListener('selectstart', () => {
        this.onControllerSelect(grip);
      });

      this.vrRig.add(grip);
      this.controllerVisuals.push({ grip, rayLine, reticle });
    }

    // 2. Setup 3D VR Planet Labels (only visible during XR sessions)
    this.labelsGroup.visible = false;
    scene.add(this.labelsGroup);
    for (const body of SOLAR_SYSTEM_BODIES) {
      if (body.hideLabel) continue;
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const scale = body.parentId ? 1.1 : body.isStar ? 3.4 : 2.1;
      sprite.scale.set(scale * 2.2, scale * 0.55, 1);
      this.labelsGroup.add(sprite);
      this.labelSprites.set(body.id, { sprite, canvas, tex, data: body });
    }

    // 3. Setup Floating 3D Holographic Info Panel inside vrRig
    this.infoPanelCanvas.width = PANEL_CANVAS_W;
    this.infoPanelCanvas.height = PANEL_CANVAS_BASE_H;
    this.infoPanelTex = new THREE.CanvasTexture(this.infoPanelCanvas);
    this.infoPanelTex.colorSpace = THREE.SRGBColorSpace;

    const panelGeo = new THREE.PlaneGeometry(PANEL_WORLD_W, PANEL_WORLD_BASE_H);
    const panelMat = new THREE.MeshBasicMaterial({
      map: this.infoPanelTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.infoPanelMesh = new THREE.Mesh(panelGeo, panelMat);
    this.infoPanelMesh.position.set(1.68, 1.44, -1.82);
    this.infoPanelMesh.rotation.set(-0.06, -0.62, 0);
    this.infoPanelMesh.renderOrder = 25;
    this.infoPanelMesh.visible = false;
    this.vrRig.add(this.infoPanelMesh);

    // 4. Setup Startup 3D Controls Welcome / Help Panel inside vrRig
    this.helpPanelCanvas.width = HELP_CANVAS_W;
    this.helpPanelCanvas.height = HELP_CANVAS_H;
    this.helpPanelTex = new THREE.CanvasTexture(this.helpPanelCanvas);
    this.helpPanelTex.colorSpace = THREE.SRGBColorSpace;

    const helpGeo = new THREE.PlaneGeometry(2.24, 1.58);
    const helpMat = new THREE.MeshBasicMaterial({
      map: this.helpPanelTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.helpPanelMesh = new THREE.Mesh(helpGeo, helpMat);
    this.helpPanelMesh.position.set(0, 1.38, -2.15);
    this.helpPanelMesh.rotation.set(-0.04, 0, 0);
    this.helpPanelMesh.renderOrder = 30;
    this.helpPanelMesh.visible = false;
    this.vrRig.add(this.helpPanelMesh);

    // 4b. Setup 3D Space Quiz Prompt Panel above eye level inside vrRig
    this.quizPanelCanvas.width = QUIZ_CANVAS_W;
    this.quizPanelCanvas.height = QUIZ_CANVAS_H;
    this.quizPanelTex = new THREE.CanvasTexture(this.quizPanelCanvas);
    this.quizPanelTex.colorSpace = THREE.SRGBColorSpace;

    const quizGeo = new THREE.PlaneGeometry(1.88, 1.88 * (QUIZ_CANVAS_H / QUIZ_CANVAS_W));
    const quizMat = new THREE.MeshBasicMaterial({
      map: this.quizPanelTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.quizPanelMesh = new THREE.Mesh(quizGeo, quizMat);
    this.quizPanelMesh.position.set(0, 2.05, -2.05);
    this.quizPanelMesh.renderOrder = 28;
    this.quizPanelMesh.visible = false;
    this.vrRig.add(this.quizPanelMesh);
    this.updateLocale();

    // 5. Listen for WebXR session lifecycle
    this.renderer.xr.addEventListener('sessionstart', this.onSessionStart);
    this.renderer.xr.addEventListener('sessionend', this.onSessionEnd);
  }

  private resetButtonStates(): void {
    this.prevPausePressed = false;
    this.prevOverviewPressed = false;
    this.prevTourPressed = false;
    this.prevOrbitsPressed = false;
    this.prevLabelsPressed = false;
    this.prevHelpPressed = false;
  }

  private onSessionStart = (): void => {
    this.sessionActive = true;
    const saved = this.callbacks.getCameraResetState();
    this.savedDesktopState.pos.copy(saved.pos);
    this.savedDesktopState.target.copy(saved.target);

    // Place user inside the inner Solar System at an awe-inspiring vantage point
    this.vrRig.position.set(0, 14, 42);
    this.vrRig.rotation.set(0, 0, 0);
    this.flyTransition.active = false;
    this.focusedTarget = null;
    this.anchorLocalYaw = null;
    this.infoPanelMesh.visible = false;
    this.labelsGroup.visible = this.labelsEnabled;
    this.resetButtonStates();
    for (const c of this.controllerVisuals) {
      c.grip.visible = true;
    }
    this.setHelpVisible(true);
    if (this.quizText) {
      this.positionPanelRelativeToHead(this.quizPanelMesh, 2.05, 0, 0.56, 0);
      this.quizPanelMesh.visible = true;
      this.redrawQuizPanel();
    }
    this.callbacks.onSessionChange(true);
  };

  private onSessionEnd = (): void => {
    this.sessionActive = false;
    this.flyTransition.active = false;
    this.focusedTarget = null;
    this.anchorLocalYaw = null;
    this.infoPanelMesh.visible = false;
    this.quizPanelMesh.visible = false;
    this.vrDetailsMode = false;
    this.setHelpVisible(false);
    this.labelsGroup.visible = false;
    this.resetButtonStates();
    for (const c of this.controllerVisuals) {
      c.grip.visible = false;
      c.reticle.visible = false;
    }

    this.vrRig.position.set(0, 0, 0);
    this.vrRig.rotation.set(0, 0, 0);
    this.callbacks.restoreDesktopCamera(this.savedDesktopState.pos, this.savedDesktopState.target);
    this.callbacks.onSessionChange(false);
  };

  isPresenting(): boolean {
    return this.sessionActive || this.renderer.xr.isPresenting;
  }

  async toggleSession(): Promise<boolean> {
    const currentSession = this.renderer.xr.getSession();
    if (currentSession) {
      await currentSession.end();
      return false;
    }

    if (!navigator.xr) return false;

    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
    });
    await this.renderer.xr.setSession(session);
    return true;
  }

  setPausedState(paused: boolean): void {
    this.isPaused = paused;
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setTourState(active: boolean): void {
    this.tourActive = active;
    if (active && this.anchorLocalYaw === null && this.isPresenting()) {
      this.anchorLocalYaw = this.getHeadPoseInRig().localYaw;
    }
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setOrbitsState(visible: boolean): void {
    this.orbitsEnabled = visible;
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setLabelsState(visible: boolean): void {
    this.labelsEnabled = visible;
    if (this.isPresenting()) {
      this.labelsGroup.visible = visible;
    }
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setConstellationsState(visible: boolean): void {
    this.constellationsEnabled = visible;
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setCompareState(active: boolean): void {
    this.compareModeActive = active;
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setOrbitScale(scale0to1: number): void {
    this.orbitScale = Math.min(1, Math.max(0, scale0to1));
  }

  setSpeakState(speaking: boolean): void {
    this.isSpeaking = speaking;
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setCalculatorProfile(ageYears: number, weightKg: number): void {
    this.calcAgeYears = ageYears;
    this.calcWeightKg = weightKg;
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  setQuizState(text: string | null, scoreText: string, feedbackText: string | null): void {
    this.quizText = text;
    this.quizScoreText = scoreText;
    this.quizFeedbackText = feedbackText;

    const show = Boolean(text) && this.isPresenting();
    this.quizPanelMesh.visible = show;
    if (show) {
      this.positionPanelRelativeToHead(this.quizPanelMesh, 2.05, 0, 0.56, 0, this.anchorLocalYaw ?? undefined);
      this.redrawQuizPanel();
    }
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  private redrawQuizPanel(): void {
    const ctx = this.quizPanelCanvas.getContext('2d');
    if (!ctx || !this.quizText) return;

    const locale = getLocale();
    ctx.clearRect(0, 0, QUIZ_CANVAS_W, QUIZ_CANVAS_H);

    drawRoundedRect(ctx, 8, 8, QUIZ_CANVAS_W - 16, QUIZ_CANVAS_H - 16, 26);
    ctx.fillStyle = 'rgba(8, 14, 34, 0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 200, 108, 0.52)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 20px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#ffd27d';
    ctx.fillText(t('quizTitle', locale).toUpperCase(), 38, 42);

    ctx.textAlign = 'right';
    ctx.font = '700 22px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#ffe5a8';
    ctx.fillText(this.quizScoreText, QUIZ_CANVAS_W - 38, 42);

    ctx.textAlign = 'left';
    ctx.font = '600 24px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#f2f6ff';
    const lines = wrapTextLines(ctx, this.quizText, QUIZ_CANVAS_W - 76, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, 38, 92 + idx * 32);
    });

    if (this.quizFeedbackText) {
      ctx.font = '600 20px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = '#8ef0b0';
      ctx.fillText(this.quizFeedbackText, 38, 174, QUIZ_CANVAS_W - 76);
    }

    this.quizPanelTex.needsUpdate = true;
  }

  private getHeadPoseInRig(): { localPos: THREE.Vector3; localYaw: number } {
    const localPos = this.camera.position.clone();
    if (
      !Number.isFinite(localPos.x) ||
      !Number.isFinite(localPos.y) ||
      !Number.isFinite(localPos.z) ||
      localPos.y < 0.2
    ) {
      localPos.set(0, 1.5, 0);
    }

    const localFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    localFwd.y = 0;
    let localYaw = 0;
    if (localFwd.lengthSq() > 0.0004) {
      localFwd.normalize();
      localYaw = Math.atan2(-localFwd.x, -localFwd.z);
    }

    return { localPos, localYaw };
  }

  private positionPanelRelativeToHead(
    panel: THREE.Object3D,
    forwardDist: number,
    rightOffset: number,
    yOffset: number,
    yawTilt: number,
    overrideLocalYaw?: number,
  ): void {
    const { localPos, localYaw } = this.getHeadPoseInRig();
    const useYaw = overrideLocalYaw ?? localYaw;
    const fwdX = -Math.sin(useYaw);
    const fwdZ = -Math.cos(useYaw);
    const rightX = Math.cos(useYaw);
    const rightZ = -Math.sin(useYaw);

    panel.position.set(
      localPos.x + fwdX * forwardDist + rightX * rightOffset,
      Math.max(0.9, localPos.y + yOffset),
      localPos.z + fwdZ * forwardDist + rightZ * rightOffset,
    );
    panel.rotation.set(-0.06, useYaw + yawTilt, 0);
  }

  private setHelpVisible(visible: boolean): void {
    this.helpPanelMesh.visible = visible;
    if (visible) {
      this.positionPanelRelativeToHead(this.helpPanelMesh, 2.1, 0, -0.05, 0);
      this.redrawHelpPanel();
    } else {
      this.hoveredHelpClose = false;
    }
    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  updateLocale(): void {
    const locale = getLocale();
    for (const entry of this.labelSprites.values()) {
      const ctx = entry.canvas.getContext('2d');
      if (!ctx) continue;
      ctx.clearRect(0, 0, 256, 64);

      const text = pickText(entry.data.name, locale);
      ctx.font = '600 24px Inter, Segoe UI, system-ui, sans-serif';
      const textWidth = Math.min(200, Math.ceil(ctx.measureText(text).width));
      const boxW = textWidth + 46;
      const boxX = (256 - boxW) / 2;

      drawRoundedRect(ctx, boxX, 10, boxW, 44, 22);
      ctx.fillStyle = 'rgba(6, 12, 28, 0.84)';
      ctx.fill();
      ctx.strokeStyle = entry.data.accentColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(boxX + 18, 32, 6, 0, Math.PI * 2);
      ctx.fillStyle = entry.data.accentColor;
      ctx.fill();

      ctx.fillStyle = '#eef4ff';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, boxX + 32, 33, 195);
      entry.tex.needsUpdate = true;
    }

    if (this.currentPanelBody && this.infoPanelMesh?.visible) {
      this.redrawInfoPanel();
    }
    if (this.helpPanelMesh?.visible) {
      this.redrawHelpPanel();
    }
    if (this.quizPanelMesh?.visible) {
      this.redrawQuizPanel();
    }
  }

  private redrawHelpPanel(): void {
    const ctx = this.helpPanelCanvas.getContext('2d');
    if (!ctx) return;

    const locale = getLocale();
    ctx.clearRect(0, 0, HELP_CANVAS_W, HELP_CANVAS_H);

    // Dark glass card with cyan accent border
    drawRoundedRect(ctx, 8, 8, HELP_CANVAS_W - 16, HELP_CANVAS_H - 16, 32);
    ctx.fillStyle = 'rgba(7, 13, 30, 0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 220, 255, 0.48)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // Header
    ctx.font = '700 36px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#f2f6ff';
    ctx.fillText(t('vrHelpTitle', locale), 44, 58, 860);

    ctx.font = '400 20px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#9fc5f8';
    ctx.fillText(t('vrHelpSubtitle', locale), 44, 102, 880);

    // Top-right close icon button
    const topClose = HELP_CLOSE_RECTS[0];
    drawRoundedRect(ctx, topClose.x, topClose.y, topClose.w, topClose.h, 16);
    ctx.fillStyle = this.hoveredHelpClose ? 'rgba(92, 165, 255, 0.42)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = this.hoveredHelpClose ? '#9ce6ff' : 'rgba(145, 178, 255, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '600 28px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#eef4ff';
    ctx.textAlign = 'center';
    ctx.fillText('×', topClose.x + topClose.w / 2, topClose.y + topClose.h / 2);
    ctx.textAlign = 'left';

    // Controls list (2 columns: 5 on left, 4 on right)
    const rows = [
      { key: t('vrCtrlTriggerKey', locale), desc: t('vrCtrlTriggerDesc', locale) },
      { key: t('vrCtrlLeftStickKey', locale), desc: t('vrCtrlLeftStickDesc', locale) },
      { key: t('vrCtrlRightStickKey', locale), desc: t('vrCtrlRightStickDesc', locale) },
      { key: t('vrCtrlXKey', locale), desc: t('vrCtrlXDesc', locale) },
      { key: t('vrCtrlYKey', locale), desc: t('vrCtrlYDesc', locale) },
      { key: t('vrCtrlLeftGripKey', locale), desc: t('vrCtrlLeftGripDesc', locale) },
      { key: t('vrCtrlAKey', locale), desc: t('vrCtrlADesc', locale) },
      { key: t('vrCtrlBKey', locale), desc: t('vrCtrlBDesc', locale) },
      { key: t('vrCtrlRightGripKey', locale), desc: t('vrCtrlRightGripDesc', locale) },
    ];

    const colW = 458;
    const rowH = 78;
    rows.forEach((item, idx) => {
      const col = idx < 5 ? 0 : 1;
      const row = idx < 5 ? idx : idx - 5;
      const cx = 44 + col * (colW + 20);
      const cy = 144 + row * (rowH + 12);

      drawRoundedRect(ctx, cx, cy, colW, rowH, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(145, 178, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '700 18px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = '#9ce6ff';
      ctx.fillText(item.key.toUpperCase(), cx + 18, cy + 25, colW - 36);

      ctx.font = '500 19px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = '#eef4ff';
      ctx.fillText(item.desc, cx + 18, cy + 54, colW - 36);
    });

    // Bottom primary close button
    const bottomClose = HELP_CLOSE_RECTS[1];
    drawRoundedRect(ctx, bottomClose.x, bottomClose.y, bottomClose.w, bottomClose.h, 18);
    ctx.fillStyle = this.hoveredHelpClose ? 'rgba(66, 155, 255, 0.55)' : 'rgba(42, 98, 178, 0.42)';
    ctx.fill();
    ctx.strokeStyle = this.hoveredHelpClose ? '#b6eeff' : 'rgba(122, 210, 255, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = '700 24px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#f5f9ff';
    ctx.textAlign = 'center';
    ctx.fillText(
      t('vrHelpClose', locale),
      bottomClose.x + bottomClose.w / 2,
      bottomClose.y + bottomClose.h / 2,
      bottomClose.w - 32,
    );
    ctx.textAlign = 'left';

    this.helpPanelTex.needsUpdate = true;
  }

  private resizeInfoPanelCanvas(nextHeight: number): void {
    const targetH = Math.max(PANEL_CANVAS_BASE_H, Math.ceil(nextHeight));
    if (targetH === this.currentPanelCanvasH) return;

    this.currentPanelCanvasH = targetH;
    this.infoPanelCanvas.height = targetH;

    this.infoPanelTex.dispose();
    this.infoPanelTex = new THREE.CanvasTexture(this.infoPanelCanvas);
    this.infoPanelTex.colorSpace = THREE.SRGBColorSpace;

    const mat = this.infoPanelMesh.material as THREE.MeshBasicMaterial;
    mat.map = this.infoPanelTex;
    mat.needsUpdate = true;

    this.infoPanelMesh.scale.set(1, targetH / PANEL_CANVAS_BASE_H, 1);
  }

  private redrawInfoPanel(): void {
    const body = this.currentPanelBody;
    if (!body) return;
    const ctx = this.infoPanelCanvas.getContext('2d');
    if (!ctx) return;

    const locale = getLocale();
    let canvasH = PANEL_CANVAS_BASE_H;
    let measuredCards: Array<{ title: string; lines: string[]; y: number; h: number }> = [];
    let measuredFacts: { title: string; groups: string[][]; y: number; h: number } | null = null;

    if (this.vrDetailsMode) {
      const details = getBodyDetails(body.id);
      const innerMaxW = PANEL_CANVAS_W - 128;
      ctx.font = '400 21px Inter, Segoe UI, system-ui, sans-serif';

      const sections = [
        { title: t('detailOverviewTitle', locale), text: pickText(details.overview, locale) },
        {
          title: t(body.isArtificial ? 'detailCraftDesignTitle' : 'detailAtmosphereTitle', locale),
          text: pickText(details.atmosphere, locale),
        },
        {
          title: t(body.isArtificial ? 'detailCraftInstrumentsTitle' : 'detailStructureTitle', locale),
          text: pickText(details.structure, locale),
        },
        {
          title: t(body.isArtificial ? 'detailCraftHistoryTitle' : 'detailExplorationTitle', locale),
          text: pickText(details.exploration, locale),
        },
      ];

      let cursorY = 142;
      measuredCards = sections.map((sec) => {
        const lines = wrapTextLines(ctx, sec.text, innerMaxW);
        const h = 42 + lines.length * 28 + 14;
        const card = { title: sec.title, lines, y: cursorY, h };
        cursorY += h + 12;
        return card;
      });

      const factGroups = details.facts.map((factItem) =>
        wrapTextLines(ctx, `• ${pickText(factItem, locale)}`, innerMaxW),
      );
      const totalFactLines = factGroups.reduce((sum, g) => sum + g.length, 0);
      const interFactGaps = Math.max(0, factGroups.length - 1) * 6;
      const factsH = 42 + totalFactLines * 27 + interFactGaps + 14;
      measuredFacts = {
        title: t('detailFactsTitle', locale),
        groups: factGroups,
        y: cursorY,
        h: factsH,
      };
      cursorY += factsH;

      const row1Y = cursorY + 18;
      canvasH = row1Y + 136 + PANEL_BUTTON_H + 28;
      this.activeButtonRects = buildPanelButtonRects(row1Y);
      this.resizeInfoPanelCanvas(canvasH);
    } else {
      this.activeButtonRects = buildPanelButtonRects(562);
      this.resizeInfoPanelCanvas(PANEL_CANVAS_BASE_H);
    }

    ctx.clearRect(0, 0, PANEL_CANVAS_W, canvasH);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // Glass card background
    drawRoundedRect(ctx, 8, 8, PANEL_CANVAS_W - 16, canvasH - 16, 32);
    ctx.fillStyle = 'rgba(8, 14, 32, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(145, 178, 255, 0.34)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Accent dot + type badge
    ctx.beginPath();
    ctx.arc(62, 58, 9, 0, Math.PI * 2);
    ctx.fillStyle = body.accentColor;
    ctx.fill();

    ctx.font = '700 20px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = body.accentColor;
    ctx.fillText(pickText(body.type, locale).toUpperCase(), 84, 58);

    // Name
    ctx.font = '700 44px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#f2f6ff';
    ctx.fillText(pickText(body.name, locale), 48, 108, 620);

    if (this.vrDetailsMode && measuredFacts) {
      for (const card of measuredCards) {
        drawRoundedRect(ctx, 48, card.y, PANEL_CANVAS_W - 96, card.h, 16);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(145, 178, 255, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '700 16px Inter, Segoe UI, system-ui, sans-serif';
        ctx.fillStyle = body.accentColor;
        ctx.fillText(card.title.toUpperCase(), 64, card.y + 22);

        ctx.font = '400 21px Inter, Segoe UI, system-ui, sans-serif';
        ctx.fillStyle = '#d6e2fc';
        card.lines.forEach((line, idx) => {
          ctx.fillText(line, 64, card.y + 50 + idx * 28);
        });
      }

      drawRoundedRect(ctx, 48, measuredFacts.y, PANEL_CANVAS_W - 96, measuredFacts.h, 16);
      ctx.fillStyle = 'rgba(122, 167, 255, 0.1)';
      ctx.fill();

      ctx.font = '700 16px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = body.accentColor;
      ctx.fillText(measuredFacts.title.toUpperCase(), 64, measuredFacts.y + 22);

      ctx.font = '400 21px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = '#e0ebff';
      let lineY = measuredFacts.y + 50;
      for (const group of measuredFacts.groups) {
        for (const line of group) {
          ctx.fillText(line, 64, lineY);
          lineY += 27;
        }
        lineY += 6;
      }
    } else {
      // Description
      ctx.font = '400 22px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = '#d4e0fa';
      const descLines = wrapTextLines(ctx, pickText(body.description, locale), PANEL_CANVAS_W - 96, 3);
      descLines.forEach((line, idx) => {
        ctx.fillText(line, 48, 158 + idx * 30);
      });

      // 6 Stats Grid (3 cols x 2 rows)
      const isCraft = Boolean(body.isArtificial);
      const stats = [
        { label: t(isCraft ? 'statSpacecraftSize' : 'statDiameter', locale), value: pickText(body.stats.diameter, locale) },
        { label: t(isCraft ? 'statSpacecraftAltitude' : 'statDistance', locale), value: pickText(body.stats.distance, locale) },
        { label: t(isCraft ? 'statSpacecraftPeriod' : 'statOrbitalPeriod', locale), value: pickText(body.stats.orbitalPeriod, locale) },
        { label: t(isCraft ? 'statSpacecraftSpeed' : 'statRotationPeriod', locale), value: pickText(body.stats.rotationPeriod, locale) },
        { label: t(isCraft ? 'statSpacecraftMass' : 'statTemperature', locale), value: pickText(body.stats.temperature, locale) },
        { label: t(isCraft ? 'statSpacecraftLaunch' : 'statMoons', locale), value: pickText(body.stats.moons, locale) },
      ];

      const colW = 296;
      const rowH = 74;
      stats.forEach((st, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const sx = 48 + col * (colW + 20);
        const sy = 258 + row * (rowH + 14);

        drawRoundedRect(ctx, sx, sy, colW, rowH, 14);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(145, 178, 255, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = '600 15px Inter, Segoe UI, system-ui, sans-serif';
        ctx.fillStyle = '#8598c2';
        ctx.fillText(st.label.toUpperCase(), sx + 16, sy + 24, colW - 32);

        ctx.font = '600 20px Inter, Segoe UI, system-ui, sans-serif';
        ctx.fillStyle = '#eef4ff';
        ctx.fillText(st.value, sx + 16, sy + 52, colW - 32);
      });

      // Cosmic fact box
      drawRoundedRect(ctx, 48, 430, PANEL_CANVAS_W - 96, 74, 14);
      ctx.fillStyle = 'rgba(122, 167, 255, 0.1)';
      ctx.fill();

      ctx.font = '700 15px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = body.accentColor;
      ctx.fillText(t('factTitle', locale).toUpperCase(), 68, 450);

      ctx.font = '400 18px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = '#dce7ff';
      const factLines = wrapTextLines(ctx, pickText(body.fact, locale), PANEL_CANVAS_W - 136, 2);
      factLines.forEach((line, idx) => {
        ctx.fillText(line, 68, 474 + idx * 21);
      });

      // Compact "Me on This World" badge line for natural bodies
      const calcStats = computeVisitorStats(body, {
        ageYears: this.calcAgeYears,
        weightKg: this.calcWeightKg,
      });
      if (calcStats) {
        drawRoundedRect(ctx, 48, 512, PANEL_CANVAS_W - 96, 38, 12);
        ctx.fillStyle = 'rgba(130, 195, 255, 0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 195, 255, 0.24)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const summary = `${t('meOnPlanetTitle', locale)}:  ${t('meYourAge', locale)}: ${calcStats.ageStr} ${t('meYearsUnit', locale)}  ·  ${t('meYourWeight', locale)}: ${calcStats.weightStr} ${t('meKgUnit', locale)}  ·  ${t('meYourJump', locale)}: ${calcStats.jumpStr} ${t('meHigherUnit', locale)}`;
        ctx.font = '600 17px Inter, Segoe UI, system-ui, sans-serif';
        ctx.fillStyle = '#bfe0ff';
        ctx.fillText(summary, 66, 531, PANEL_CANVAS_W - 132);
      }
    }

    // Header details toggle + Bottom 3 rows of 4 interactive buttons
    const currentIdx = SOLAR_SYSTEM_BODIES.findIndex((b) => b.id === body.id);
    const prevBody =
      SOLAR_SYSTEM_BODIES[(currentIdx - 1 + SOLAR_SYSTEM_BODIES.length) % SOLAR_SYSTEM_BODIES.length];
    const nextBody = SOLAR_SYSTEM_BODIES[(currentIdx + 1) % SOLAR_SYSTEM_BODIES.length];

    const buttonLabels: Record<PanelButtonRect['action'], string> = {
      details: this.vrDetailsMode ? t('vrBriefBtn', locale) : `${t('moreDetails', locale)} ▾`,
      close: '×',
      prev: `← ${pickText(prevBody.name, locale)}`,
      pause: this.isPaused ? t('play', locale) : t('pause', locale),
      overview: t('overview', locale),
      next: `${pickText(nextBody.name, locale)} →`,
      tour: this.tourActive ? t('tourStop', locale) : t('tour', locale),
      orbits: t('orbits', locale),
      labels: t('labels', locale),
      help: t('vrHelpBtn', locale),
      constellations: t('constellations', locale),
      compare: t('compareSizes', locale),
      quiz: t('quiz', locale),
      speak: this.isSpeaking ? t('voiceStop', locale) : `🔊 ${t('voiceSpeak', locale)}`,
    };

    const activeButtons: Partial<Record<PanelButtonRect['action'], boolean>> = {
      details: this.vrDetailsMode,
      tour: this.tourActive,
      orbits: this.orbitsEnabled,
      labels: this.labelsEnabled,
      constellations: this.constellationsEnabled,
      compare: this.compareModeActive,
      quiz: Boolean(this.quizText),
      speak: this.isSpeaking,
      help: this.helpPanelMesh.visible,
    };

    for (const rect of this.activeButtonRects) {
      const hovered = this.hoveredButton === rect.action;
      const active = Boolean(activeButtons[rect.action]);
      drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 16);
      if (hovered) {
        ctx.fillStyle = 'rgba(92, 145, 255, 0.44)';
      } else if (active) {
        ctx.fillStyle = 'rgba(54, 108, 194, 0.34)';
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      }
      ctx.fill();
      ctx.strokeStyle = hovered
        ? '#9ce6ff'
        : active
          ? 'rgba(122, 210, 255, 0.65)'
          : 'rgba(145, 178, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font =
        rect.action === 'close'
          ? '600 28px Inter, Segoe UI, system-ui, sans-serif'
          : '600 21px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = active || hovered ? '#ffffff' : '#dbe7ff';
      ctx.textAlign = 'center';
      ctx.fillText(
        buttonLabels[rect.action],
        rect.x + rect.w / 2,
        rect.y + rect.h / 2,
        Math.max(24, rect.w - 14),
      );
      ctx.textAlign = 'left';
    }

    this.infoPanelTex.needsUpdate = true;
  }

  private getButtonAtUv(uv: THREE.Vector2): PanelButtonRect['action'] | null {
    const px = uv.x * PANEL_CANVAS_W;
    const py = (1 - uv.y) * this.currentPanelCanvasH;
    for (const rect of this.activeButtonRects) {
      if (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) {
        return rect.action;
      }
    }
    return null;
  }

  private isHelpCloseAtUv(uv: THREE.Vector2): boolean {
    const px = uv.x * HELP_CANVAS_W;
    const py = (1 - uv.y) * HELP_CANVAS_H;
    return HELP_CLOSE_RECTS.some(
      (rect) => px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h,
    );
  }

  focusBodyInVr(id: CelestialBodyId | null, preserveAnchor = false): void {
    if (!this.isPresenting()) return;

    const { localPos, localYaw } = this.getHeadPoseInRig();
    const refLocalYaw =
      preserveAnchor && this.anchorLocalYaw !== null ? this.anchorLocalYaw : localYaw;
    this.anchorLocalYaw = refLocalYaw;

    if (id === null) {
      this.focusedTarget = null;
      this.currentPanelBody = null;
      this.vrDetailsMode = false;
      this.infoPanelMesh.visible = false;
      this.anchorLocalYaw = null;

      const desiredWorldYaw = 0;
      const targetRigYaw = desiredWorldYaw - refLocalYaw;
      const deltaRigYaw = wrapAnglePi(targetRigYaw - this.vrRig.rotation.y);
      const endRigYaw = this.vrRig.rotation.y + deltaRigYaw;

      const rx = localPos.x * Math.cos(endRigYaw) + localPos.z * Math.sin(endRigYaw);
      const rz = -localPos.x * Math.sin(endRigYaw) + localPos.z * Math.cos(endRigYaw);

      this.flyTransition.active = true;
      this.flyTransition.elapsed = 0;
      this.flyTransition.duration = 1.25;
      this.flyTransition.startRigPos.copy(this.vrRig.position);
      this.flyTransition.startRigYaw = this.vrRig.rotation.y;
      this.flyTransition.deltaRigYaw = deltaRigYaw;
      this.flyTransition.fixedDest = new THREE.Vector3(0 - rx, 15.5 - localPos.y, 42 - rz);
      return;
    }

    const target = this.callbacks.getBodyTarget(id);
    if (!target) return;

    this.scene.updateMatrixWorld();
    this.focusedTarget = target;
    this.currentPanelBody = target.data;
    this.vrDetailsMode = false;
    this.positionPanelRelativeToHead(this.infoPanelMesh, 1.82, 1.68, -0.06, -0.62, refLocalYaw);
    this.infoPanelMesh.visible = true;
    if (this.quizText) {
      this.positionPanelRelativeToHead(this.quizPanelMesh, 2.05, 0, 0.56, 0, refLocalYaw);
      this.quizPanelMesh.visible = true;
    }
    this.redrawInfoPanel();

    target.getWorldPosition(this.currentFocusPos);
    this.prevFocusPos.copy(this.currentFocusPos);

    const { visualRadius, id: bodyId, isArtificial, isComet, isSurfaceObject } = target.data;
    const radius = target.displayRadius ?? visualRadius;
    const dist = isSurfaceObject
      ? 0.098
      : isArtificial
        ? Math.max(radius * 5.2, 0.85)
        : isComet
          ? 4.4
          : Math.max(radius * (bodyId === 'saturn' ? 5.8 : 3.9), 3.0);

    let desiredEyeOffset: THREE.Vector3;
    if (target.getSurfaceNormal) {
      const normal = target.getSurfaceNormal(new THREE.Vector3());
      const forward = target.getSurfaceForward
        ? target.getSurfaceForward(new THREE.Vector3())
        : new THREE.Vector3().crossVectors(
            Math.abs(normal.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0),
            normal,
          ).normalize();
      const side = new THREE.Vector3().crossVectors(normal, forward).normalize();
      desiredEyeOffset = normal
        .clone()
        .multiplyScalar(0.22)
        .addScaledVector(forward, 0.84)
        .addScaledVector(side, -0.48)
        .normalize()
        .multiplyScalar(dist);
    } else if (this.currentFocusPos.lengthSq() > 0.01) {
      const sunDir = this.currentFocusPos.clone().negate().normalize();
      const sideDir = new THREE.Vector3(-sunDir.z, 0, sunDir.x).normalize();
      desiredEyeOffset = sunDir
        .multiplyScalar(0.55)
        .addScaledVector(sideDir, 0.82)
        .add(new THREE.Vector3(0, 0.14, 0))
        .normalize()
        .multiplyScalar(dist);
    } else {
      desiredEyeOffset = new THREE.Vector3(0, 0.12, 1).normalize().multiplyScalar(dist);
    }

    const desiredWorldYaw = Math.atan2(desiredEyeOffset.x, desiredEyeOffset.z);
    const targetRigYaw = desiredWorldYaw - refLocalYaw;
    const deltaRigYaw = wrapAnglePi(targetRigYaw - this.vrRig.rotation.y);
    const endRigYaw = this.vrRig.rotation.y + deltaRigYaw;

    const rx = localPos.x * Math.cos(endRigYaw) + localPos.z * Math.sin(endRigYaw);
    const rz = -localPos.x * Math.sin(endRigYaw) + localPos.z * Math.cos(endRigYaw);

    this.flyTransition.active = true;
    this.flyTransition.elapsed = 0;
    this.flyTransition.duration = 1.2;
    this.flyTransition.startRigPos.copy(this.vrRig.position);
    this.flyTransition.startRigYaw = this.vrRig.rotation.y;
    this.flyTransition.deltaRigYaw = deltaRigYaw;
    this.flyTransition.endOffset.set(
      desiredEyeOffset.x - rx,
      desiredEyeOffset.y - localPos.y,
      desiredEyeOffset.z - rz,
    );
    this.flyTransition.fixedDest = undefined;
  }

  focusLineupInVr(center: THREE.Vector3): void {
    this.focusedTarget = null;
    this.currentPanelBody = null;
    this.infoPanelMesh.visible = false;
    this.anchorLocalYaw = null;

    this.flyTransition.active = true;
    this.flyTransition.elapsed = 0;
    this.flyTransition.duration = 1.25;
    this.flyTransition.startRigPos.copy(this.vrRig.position);
    this.flyTransition.startRigYaw = this.vrRig.rotation.y;
    this.flyTransition.deltaRigYaw = wrapAnglePi(0 - this.vrRig.rotation.y);
    this.flyTransition.fixedDest = center.clone();
  }

  private onControllerSelect(grip: THREE.Group): void {
    if (!this.isPresenting()) return;

    this.tempMatrix.identity().extractRotation(grip.matrixWorld);
    this.raycaster.ray.origin.setFromMatrixPosition(grip.matrixWorld);
    this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(this.tempMatrix);

    // 1. Check Startup Controls Help Panel first
    if (this.helpPanelMesh.visible) {
      const helpHits = this.raycaster.intersectObject(this.helpPanelMesh, false);
      if (helpHits.length > 0 && helpHits[0].uv) {
        if (this.isHelpCloseAtUv(helpHits[0].uv)) {
          this.setHelpVisible(false);
        }
        return;
      }
    }

    // 2. Check 3D Info Panel buttons
    if (this.infoPanelMesh.visible) {
      const panelHits = this.raycaster.intersectObject(this.infoPanelMesh, false);
      if (panelHits.length > 0 && panelHits[0].uv) {
        const action = this.getButtonAtUv(panelHits[0].uv);
        if (action && this.currentPanelBody) {
          this.handlePanelAction(action, this.currentPanelBody.id);
        }
        return;
      }
    }

    // 3. Check planets / Sun / moons
    const hits = this.raycaster.intersectObjects(this.pickTargets, false);
    if (hits.length > 0) {
      const bodyId = hits[0].object.userData.bodyId as CelestialBodyId | undefined;
      if (bodyId) {
        this.callbacks.onSelectBody(bodyId);
      }
    }
  }

  private handlePanelAction(action: PanelButtonRect['action'], currentId: CelestialBodyId): void {
    if (action === 'close') {
      this.infoPanelMesh.visible = false;
      this.hoveredButton = null;
      return;
    }
    if (action === 'details') {
      this.vrDetailsMode = !this.vrDetailsMode;
      this.redrawInfoPanel();
      return;
    }
    if (action === 'pause') {
      const nextPaused = this.callbacks.onTogglePause();
      this.setPausedState(nextPaused);
      return;
    }
    if (action === 'overview') {
      this.callbacks.onSelectBody(null);
      return;
    }
    if (action === 'tour') {
      this.setTourState(this.callbacks.onToggleTour());
      return;
    }
    if (action === 'orbits') {
      this.setOrbitsState(this.callbacks.onToggleOrbits());
      return;
    }
    if (action === 'labels') {
      this.setLabelsState(this.callbacks.onToggleLabels());
      return;
    }
    if (action === 'help') {
      this.setHelpVisible(!this.helpPanelMesh.visible);
      return;
    }
    if (action === 'constellations') {
      this.setConstellationsState(this.callbacks.onToggleConstellations());
      return;
    }
    if (action === 'compare') {
      this.setCompareState(this.callbacks.onToggleCompare());
      return;
    }
    if (action === 'quiz') {
      this.callbacks.onToggleQuiz();
      return;
    }
    if (action === 'speak') {
      this.setSpeakState(this.callbacks.onToggleSpeak());
      return;
    }

    const idx = SOLAR_SYSTEM_BODIES.findIndex((b) => b.id === currentId);
    if (idx === -1) return;
    const nextIdx =
      action === 'next'
        ? (idx + 1) % SOLAR_SYSTEM_BODIES.length
        : (idx - 1 + SOLAR_SYSTEM_BODIES.length) % SOLAR_SYSTEM_BODIES.length;
    this.callbacks.onSelectBody(SOLAR_SYSTEM_BODIES[nextIdx].id, true);
  }

  private handleThumbsticksAndButtons(deltaTime: number): void {
    const session = this.renderer.xr.getSession();
    if (!session) return;

    let leftX = 0;
    let leftY = 0;
    let rightX = 0;
    let rightY = 0;

    let pausePressed = false;
    let overviewPressed = false;
    let tourPressed = false;
    let orbitsPressed = false;
    let labelsPressed = false;
    let helpPressed = false;

    const openSpaceBoost = 1 + Math.pow(this.orbitScale, 1.45) * 6;
    const flySpeed =
      this.focusedTarget && this.focusedTarget.data.visualRadius < 1.5
        ? 10
        : 26 * openSpaceBoost;

    for (const source of session.inputSources) {
      const gp = source.gamepad;
      if (!gp) continue;

      const xAxis = gp.axes[2] ?? gp.axes[0] ?? 0;
      const yAxis = gp.axes[3] ?? gp.axes[1] ?? 0;

      if (source.handedness === 'left') {
        if (Math.abs(xAxis) > Math.abs(leftX)) leftX = xAxis;
        if (Math.abs(yAxis) > Math.abs(leftY)) leftY = yAxis;
        // Left controller buttons: X = Tour, Y = Orbits, Grip = Labels
        if (gp.buttons[4]?.pressed) tourPressed = true;
        if (gp.buttons[5]?.pressed) orbitsPressed = true;
        if (gp.buttons[1]?.pressed) labelsPressed = true;
      } else if (source.handedness === 'right') {
        if (Math.abs(xAxis) > Math.abs(rightX)) rightX = xAxis;
        if (Math.abs(yAxis) > Math.abs(rightY)) rightY = yAxis;
        // Right controller buttons: A = Pause, B = Overview, Grip = Controls Help
        if (gp.buttons[4]?.pressed) pausePressed = true;
        if (gp.buttons[5]?.pressed) overviewPressed = true;
        if (gp.buttons[1]?.pressed) helpPressed = true;
      } else {
        if (gp.buttons[4]?.pressed) pausePressed = true;
        if (gp.buttons[5]?.pressed) overviewPressed = true;
        if (gp.buttons[1]?.pressed) tourPressed = true;
      }
    }

    if (Math.abs(rightX) > 0.15) {
      this.vrRig.rotation.y -= rightX * 1.15 * deltaTime;
      this.anchorLocalYaw = null;
    }

    // Read world gaze from camera (child of vrRig) instead of xr.getCamera() whose matrixWorld omits vrRig rotation
    this.vrRig.updateMatrixWorld(true);
    this.camera.getWorldDirection(this.tempVec);
    computeVrFlightBasis(this.vrRig.rotation.y, this.tempVec, this.tempForward, this.tempRight);

    if (Math.abs(leftX) > 0.15 || Math.abs(leftY) > 0.15) {
      this.flyTransition.active = false;
      // Detach orbital lock when user manually flies away
      this.focusedTarget = null;
      this.anchorLocalYaw = null;
      if (Math.abs(leftY) > 0.15) {
        this.vrRig.position.addScaledVector(this.tempForward, -leftY * flySpeed * deltaTime);
      }
      if (Math.abs(leftX) > 0.15) {
        this.vrRig.position.addScaledVector(this.tempRight, leftX * flySpeed * deltaTime);
      }
    }

    if (Math.abs(rightY) > 0.15) {
      this.flyTransition.active = false;
      this.focusedTarget = null;
      this.anchorLocalYaw = null;
      this.vrRig.position.y += -rightY * (flySpeed * 0.7) * deltaTime;
    }

    if (pausePressed && !this.prevPausePressed) {
      const nextPaused = this.callbacks.onTogglePause();
      this.setPausedState(nextPaused);
    }
    this.prevPausePressed = pausePressed;

    if (overviewPressed && !this.prevOverviewPressed) {
      this.callbacks.onSelectBody(null);
    }
    this.prevOverviewPressed = overviewPressed;

    if (tourPressed && !this.prevTourPressed) {
      this.setTourState(this.callbacks.onToggleTour());
    }
    this.prevTourPressed = tourPressed;

    if (orbitsPressed && !this.prevOrbitsPressed) {
      this.setOrbitsState(this.callbacks.onToggleOrbits());
    }
    this.prevOrbitsPressed = orbitsPressed;

    if (labelsPressed && !this.prevLabelsPressed) {
      this.setLabelsState(this.callbacks.onToggleLabels());
    }
    this.prevLabelsPressed = labelsPressed;

    if (helpPressed && !this.prevHelpPressed) {
      this.setHelpVisible(!this.helpPanelMesh.visible);
    }
    this.prevHelpPressed = helpPressed;
  }

  private updateControllerRays(): void {
    let nextHoveredButton: PanelButtonRect['action'] | null = null;
    let nextHoveredHelpClose = false;

    for (const c of this.controllerVisuals) {
      this.tempMatrix.identity().extractRotation(c.grip.matrixWorld);
      this.raycaster.ray.origin.setFromMatrixPosition(c.grip.matrixWorld);
      this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(this.tempMatrix);

      let hitDist = 80;
      let hasHit = false;

      if (this.helpPanelMesh.visible) {
        const helpHits = this.raycaster.intersectObject(this.helpPanelMesh, false);
        if (helpHits.length > 0) {
          hitDist = helpHits[0].distance;
          hasHit = true;
          if (helpHits[0].uv && this.isHelpCloseAtUv(helpHits[0].uv)) {
            nextHoveredHelpClose = true;
          }
        }
      }

      if (!hasHit && this.infoPanelMesh.visible) {
        const panelHits = this.raycaster.intersectObject(this.infoPanelMesh, false);
        if (panelHits.length > 0) {
          hitDist = panelHits[0].distance;
          hasHit = true;
          if (panelHits[0].uv) {
            const btn = this.getButtonAtUv(panelHits[0].uv);
            if (btn) nextHoveredButton = btn;
          }
        }
      }

      if (!hasHit) {
        const planetHits = this.raycaster.intersectObjects(this.pickTargets, false);
        if (planetHits.length > 0) {
          hitDist = planetHits[0].distance;
          hasHit = true;
        }
      }

      c.rayLine.scale.z = Math.min(80, Math.max(0.25, hitDist));
      c.reticle.visible = hasHit;
      if (hasHit) {
        c.reticle.position.set(0, 0, -hitDist);
      }
    }

    if (nextHoveredButton !== this.hoveredButton) {
      this.hoveredButton = nextHoveredButton;
      if (this.infoPanelMesh.visible && this.currentPanelBody) {
        this.redrawInfoPanel();
      }
    }

    if (nextHoveredHelpClose !== this.hoveredHelpClose) {
      this.hoveredHelpClose = nextHoveredHelpClose;
      if (this.helpPanelMesh.visible) {
        this.redrawHelpPanel();
      }
    }
  }

  private updateLabelSprites(): void {
    if (!this.labelsGroup.visible) return;
    for (const [id, entry] of this.labelSprites.entries()) {
      const target = this.callbacks.getBodyTarget(id);
      if (!target) continue;

      target.getWorldPosition(this.tempVec);
      const offsetY =
        entry.data.id === 'saturn' ? entry.data.visualRadius + 1.8 : entry.data.visualRadius + 0.85;
      entry.sprite.position.set(this.tempVec.x, this.tempVec.y + offsetY, this.tempVec.z);

      const dist = this.vrRig.position.distanceTo(this.tempVec);
      if (entry.data.parentId && dist > 38) {
        entry.sprite.visible = false;
      } else {
        entry.sprite.visible = true;
      }
    }
  }

  update(deltaTime: number, paused: boolean): void {
    if (this.isPaused !== paused) {
      this.setPausedState(paused);
    }

    this.handleThumbsticksAndButtons(deltaTime);

    if (this.flyTransition.active) {
      this.flyTransition.elapsed += deltaTime;
      const rawT = Math.min(1, this.flyTransition.elapsed / this.flyTransition.duration);
      const tEase = easeInOutCubic(rawT);

      const destPos = this.focusedTarget
        ? this.focusedTarget.getWorldPosition(this.currentFocusPos).clone().add(this.flyTransition.endOffset)
        : (this.flyTransition.fixedDest ?? new THREE.Vector3(0, 14, 42));

      this.vrRig.position.lerpVectors(this.flyTransition.startRigPos, destPos, tEase);
      this.vrRig.rotation.y = this.flyTransition.startRigYaw + this.flyTransition.deltaRigYaw * tEase;

      if (this.focusedTarget) {
        this.prevFocusPos.copy(this.currentFocusPos);
      }
      if (rawT >= 1) {
        this.flyTransition.active = false;
      }
    } else if (this.focusedTarget) {
      // Carry the VR rig along smoothly with the focused planet
      this.focusedTarget.getWorldPosition(this.currentFocusPos);
      this.deltaVec.subVectors(this.currentFocusPos, this.prevFocusPos);
      this.vrRig.position.add(this.deltaVec);
      this.prevFocusPos.copy(this.currentFocusPos);
    }

    this.updateLabelSprites();
    this.updateControllerRays();
  }

  dispose(): void {
    this.renderer.xr.removeEventListener('sessionstart', this.onSessionStart);
    this.renderer.xr.removeEventListener('sessionend', this.onSessionEnd);
    this.infoPanelMesh.geometry.dispose();
    (this.infoPanelMesh.material as THREE.Material).dispose();
    this.infoPanelTex.dispose();
    this.helpPanelMesh.geometry.dispose();
    (this.helpPanelMesh.material as THREE.Material).dispose();
    this.helpPanelTex.dispose();
    this.quizPanelMesh.geometry.dispose();
    (this.quizPanelMesh.material as THREE.Material).dispose();
    this.quizPanelTex.dispose();

    for (const entry of this.labelSprites.values()) {
      entry.tex.dispose();
      entry.sprite.material.dispose();
    }
    this.labelSprites.clear();

    for (const c of this.controllerVisuals) {
      c.rayLine.geometry.dispose();
      (c.rayLine.material as THREE.Material).dispose();
      c.reticle.geometry.dispose();
      (c.reticle.material as THREE.Material).dispose();
    }
  }
}
