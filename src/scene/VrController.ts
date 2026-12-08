import * as THREE from 'three';
import {
  SOLAR_SYSTEM_BODIES,
  type CelestialBodyData,
  type CelestialBodyId,
} from '../data/solarSystemData';
import { getLocale, pickText, t } from '../i18n/translations';

export async function checkVrSupported(): Promise<boolean> {
  if (!navigator.xr) return false;
  try {
    return await navigator.xr.isSessionSupported('immersive-vr');
  } catch {
    return false;
  }
}

export interface VrBodyTarget {
  data: CelestialBodyData;
  getWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
}

export interface VrControllerCallbacks {
  onSelectBody: (id: CelestialBodyId | null) => void;
  onTogglePause: () => boolean;
  onSessionChange: (inVr: boolean) => void;
  getBodyTarget: (id: CelestialBodyId) => VrBodyTarget | null;
  getCameraResetState: () => { pos: THREE.Vector3; target: THREE.Vector3 };
  restoreDesktopCamera: (pos: THREE.Vector3, target: THREE.Vector3) => void;
}

interface PanelButtonRect {
  action: 'prev' | 'pause' | 'overview' | 'next';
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
  fixedDest?: THREE.Vector3;
}

const PANEL_CANVAS_W = 1024;
const PANEL_CANVAS_H = 640;
const PANEL_BUTTON_Y = 544;
const PANEL_BUTTON_H = 60;

const BUTTON_RECTS: PanelButtonRect[] = [
  { action: 'prev', x: 48, y: PANEL_BUTTON_Y, w: 214, h: PANEL_BUTTON_H },
  { action: 'pause', x: 282, y: PANEL_BUTTON_Y, w: 222, h: PANEL_BUTTON_H },
  { action: 'overview', x: 524, y: PANEL_BUTTON_Y, w: 222, h: PANEL_BUTTON_H },
  { action: 'next', x: 766, y: PANEL_BUTTON_Y, w: 210, h: PANEL_BUTTON_H },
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
  maxLines: number,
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
  private readonly infoPanelTex: THREE.CanvasTexture;
  private readonly infoPanelMesh: THREE.Mesh;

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
  };

  private focusedTarget: VrBodyTarget | null = null;
  private currentPanelBody: CelestialBodyData | null = null;
  private isPaused = false;
  private hoveredButton: PanelButtonRect['action'] | null = null;
  private prevTriggerPausePressed = false;
  private prevOverviewPressed = false;
  private sessionActive = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    vrRig: THREE.Group,
    pickTargets: THREE.Object3D[],
    callbacks: VrControllerCallbacks,
  ) {
    this.renderer = renderer;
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
    this.updateLocale();

    // 3. Setup Floating 3D Holographic Info Panel inside vrRig
    this.infoPanelCanvas.width = PANEL_CANVAS_W;
    this.infoPanelCanvas.height = PANEL_CANVAS_H;
    this.infoPanelTex = new THREE.CanvasTexture(this.infoPanelCanvas);
    this.infoPanelTex.colorSpace = THREE.SRGBColorSpace;

    const panelGeo = new THREE.PlaneGeometry(2.3, 1.44);
    const panelMat = new THREE.MeshBasicMaterial({
      map: this.infoPanelTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.infoPanelMesh = new THREE.Mesh(panelGeo, panelMat);
    this.infoPanelMesh.position.set(1.42, 1.28, -2.55);
    this.infoPanelMesh.rotation.set(-0.08, -0.45, 0);
    this.infoPanelMesh.visible = false;
    this.vrRig.add(this.infoPanelMesh);

    // 4. Listen for WebXR session lifecycle
    this.renderer.xr.addEventListener('sessionstart', this.onSessionStart);
    this.renderer.xr.addEventListener('sessionend', this.onSessionEnd);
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
    this.infoPanelMesh.visible = false;
    this.labelsGroup.visible = true;
    for (const c of this.controllerVisuals) {
      c.grip.visible = true;
    }
    this.callbacks.onSessionChange(true);
  };

  private onSessionEnd = (): void => {
    this.sessionActive = false;
    this.flyTransition.active = false;
    this.focusedTarget = null;
    this.infoPanelMesh.visible = false;
    this.labelsGroup.visible = false;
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

    if (this.currentPanelBody && this.infoPanelMesh.visible) {
      this.redrawInfoPanel();
    }
  }

  private redrawInfoPanel(): void {
    const body = this.currentPanelBody;
    if (!body) return;
    const ctx = this.infoPanelCanvas.getContext('2d');
    if (!ctx) return;

    const locale = getLocale();
    ctx.clearRect(0, 0, PANEL_CANVAS_W, PANEL_CANVAS_H);

    // Glass card background
    drawRoundedRect(ctx, 8, 8, PANEL_CANVAS_W - 16, PANEL_CANVAS_H - 16, 32);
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
    ctx.textBaseline = 'middle';
    ctx.fillText(pickText(body.type, locale).toUpperCase(), 84, 58);

    // Name
    ctx.font = '700 44px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#f2f6ff';
    ctx.fillText(pickText(body.name, locale), 48, 108);

    // Description
    ctx.font = '400 22px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#d4e0fa';
    const descLines = wrapTextLines(ctx, pickText(body.description, locale), PANEL_CANVAS_W - 96, 3);
    descLines.forEach((line, idx) => {
      ctx.fillText(line, 48, 158 + idx * 30);
    });

    // 6 Stats Grid (3 cols x 2 rows)
    const stats = [
      { label: t('statDiameter', locale), value: pickText(body.stats.diameter, locale) },
      { label: t('statDistance', locale), value: pickText(body.stats.distance, locale) },
      { label: t('statOrbitalPeriod', locale), value: pickText(body.stats.orbitalPeriod, locale) },
      { label: t('statRotationPeriod', locale), value: pickText(body.stats.rotationPeriod, locale) },
      { label: t('statTemperature', locale), value: pickText(body.stats.temperature, locale) },
      { label: t('statMoons', locale), value: pickText(body.stats.moons, locale) },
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
    drawRoundedRect(ctx, 48, 434, PANEL_CANVAS_W - 96, 86, 16);
    ctx.fillStyle = 'rgba(122, 167, 255, 0.1)';
    ctx.fill();

    ctx.font = '700 16px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = body.accentColor;
    ctx.fillText(t('factTitle', locale).toUpperCase(), 68, 458);

    ctx.font = '400 19px Inter, Segoe UI, system-ui, sans-serif';
    ctx.fillStyle = '#dce7ff';
    const factLines = wrapTextLines(ctx, pickText(body.fact, locale), PANEL_CANVAS_W - 136, 2);
    factLines.forEach((line, idx) => {
      ctx.fillText(line, 68, 484 + idx * 24);
    });

    // Bottom 4 interactive buttons
    const currentIdx = SOLAR_SYSTEM_BODIES.findIndex((b) => b.id === body.id);
    const prevBody =
      SOLAR_SYSTEM_BODIES[(currentIdx - 1 + SOLAR_SYSTEM_BODIES.length) % SOLAR_SYSTEM_BODIES.length];
    const nextBody = SOLAR_SYSTEM_BODIES[(currentIdx + 1) % SOLAR_SYSTEM_BODIES.length];

    const buttonLabels: Record<PanelButtonRect['action'], string> = {
      prev: `← ${pickText(prevBody.name, locale)}`,
      pause: this.isPaused ? t('play', locale) : t('pause', locale),
      overview: t('overview', locale),
      next: `${pickText(nextBody.name, locale)} →`,
    };

    for (const rect of BUTTON_RECTS) {
      const hovered = this.hoveredButton === rect.action;
      drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 16);
      ctx.fillStyle = hovered ? 'rgba(92, 145, 255, 0.42)' : 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = hovered ? '#9ce6ff' : 'rgba(145, 178, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '600 22px Inter, Segoe UI, system-ui, sans-serif';
      ctx.fillStyle = '#f2f6ff';
      ctx.textAlign = 'center';
      ctx.fillText(buttonLabels[rect.action], rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w - 20);
      ctx.textAlign = 'left';
    }

    this.infoPanelTex.needsUpdate = true;
  }

  private getButtonAtUv(uv: THREE.Vector2): PanelButtonRect['action'] | null {
    const px = uv.x * PANEL_CANVAS_W;
    const py = (1 - uv.y) * PANEL_CANVAS_H;
    for (const rect of BUTTON_RECTS) {
      if (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) {
        return rect.action;
      }
    }
    return null;
  }

  focusBodyInVr(id: CelestialBodyId | null): void {
    if (!this.isPresenting()) return;

    if (id === null) {
      this.focusedTarget = null;
      this.currentPanelBody = null;
      this.infoPanelMesh.visible = false;
      this.flyTransition.active = true;
      this.flyTransition.elapsed = 0;
      this.flyTransition.duration = 1.25;
      this.flyTransition.startRigPos.copy(this.vrRig.position);
      this.flyTransition.fixedDest = new THREE.Vector3(0, 14, 42);
      return;
    }

    const target = this.callbacks.getBodyTarget(id);
    if (!target) return;

    this.focusedTarget = target;
    this.currentPanelBody = target.data;
    this.infoPanelMesh.visible = true;
    this.redrawInfoPanel();

    target.getWorldPosition(this.currentFocusPos);
    this.prevFocusPos.copy(this.currentFocusPos);

    const { visualRadius, id: bodyId } = target.data;
    const dist = Math.max(visualRadius * (bodyId === 'saturn' ? 4.8 : 3.6), 2.3);

    const radialDir =
      this.currentFocusPos.lengthSq() > 0.01
        ? this.currentFocusPos.clone().normalize()
        : new THREE.Vector3(0, 0, 1);

    // Approach from sunlit side + slightly elevated so the planet fills the front field cleanly
    const sideDir = new THREE.Vector3(-radialDir.z, 0, radialDir.x).normalize();
    const offset = radialDir
      .multiplyScalar(0.35)
      .addScaledVector(sideDir, 0.78)
      .add(new THREE.Vector3(0, 0.25, 0))
      .normalize()
      .multiplyScalar(dist);

    // Adjust downward by ~1.35m for eye height inside local-floor rig
    offset.y -= 1.2;

    this.flyTransition.active = true;
    this.flyTransition.elapsed = 0;
    this.flyTransition.duration = 1.2;
    this.flyTransition.startRigPos.copy(this.vrRig.position);
    this.flyTransition.endOffset.copy(offset);
    this.flyTransition.fixedDest = undefined;
  }

  private onControllerSelect(grip: THREE.Group): void {
    if (!this.isPresenting()) return;

    this.tempMatrix.identity().extractRotation(grip.matrixWorld);
    this.raycaster.ray.origin.setFromMatrixPosition(grip.matrixWorld);
    this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(this.tempMatrix);

    // 1. Check 3D Info Panel buttons first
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

    // 2. Check planets / Sun / moons
    const hits = this.raycaster.intersectObjects(this.pickTargets, false);
    if (hits.length > 0) {
      const bodyId = hits[0].object.userData.bodyId as CelestialBodyId | undefined;
      if (bodyId) {
        this.callbacks.onSelectBody(bodyId);
      }
    }
  }

  private handlePanelAction(action: PanelButtonRect['action'], currentId: CelestialBodyId): void {
    if (action === 'pause') {
      const nextPaused = this.callbacks.onTogglePause();
      this.setPausedState(nextPaused);
      return;
    }
    if (action === 'overview') {
      this.callbacks.onSelectBody(null);
      return;
    }

    const idx = SOLAR_SYSTEM_BODIES.findIndex((b) => b.id === currentId);
    if (idx === -1) return;
    const nextIdx =
      action === 'next'
        ? (idx + 1) % SOLAR_SYSTEM_BODIES.length
        : (idx - 1 + SOLAR_SYSTEM_BODIES.length) % SOLAR_SYSTEM_BODIES.length;
    this.callbacks.onSelectBody(SOLAR_SYSTEM_BODIES[nextIdx].id);
  }

  private handleThumbsticksAndButtons(deltaTime: number): void {
    const session = this.renderer.xr.getSession();
    if (!session) return;

    const xrCam = this.renderer.xr.getCamera() as unknown as THREE.Camera;
    xrCam.getWorldDirection(this.tempForward);
    this.tempForward.y = 0;
    if (this.tempForward.lengthSq() > 0.0001) {
      this.tempForward.normalize();
    } else {
      this.tempForward.set(0, 0, -1);
    }
    this.tempRight.crossVectors(this.tempForward, new THREE.Vector3(0, 1, 0)).normalize();

    let pausePressed = false;
    let overviewPressed = false;

    const flySpeed = this.focusedTarget && this.focusedTarget.data.visualRadius < 1.5 ? 10 : 26;

    for (const source of session.inputSources) {
      const gp = source.gamepad;
      if (!gp) continue;

      const xAxis = gp.axes[2] ?? gp.axes[0] ?? 0;
      const yAxis = gp.axes[3] ?? gp.axes[1] ?? 0;

      if (source.handedness === 'left') {
        if (Math.abs(xAxis) > 0.15 || Math.abs(yAxis) > 0.15) {
          this.flyTransition.active = false;
          // Detach orbital lock when user manually flies away
          this.focusedTarget = null;
          if (Math.abs(yAxis) > 0.15) {
            this.vrRig.position.addScaledVector(this.tempForward, -yAxis * flySpeed * deltaTime);
          }
          if (Math.abs(xAxis) > 0.15) {
            this.vrRig.position.addScaledVector(this.tempRight, xAxis * flySpeed * deltaTime);
          }
        }
      } else if (source.handedness === 'right') {
        if (Math.abs(xAxis) > 0.15) {
          this.vrRig.rotation.y -= xAxis * 1.15 * deltaTime;
        }
        if (Math.abs(yAxis) > 0.15) {
          this.flyTransition.active = false;
          this.focusedTarget = null;
          this.vrRig.position.y += -yAxis * (flySpeed * 0.7) * deltaTime;
        }
      }

      if (gp.buttons[4]?.pressed) pausePressed = true;
      if (gp.buttons[5]?.pressed) overviewPressed = true;
    }

    if (pausePressed && !this.prevTriggerPausePressed) {
      const nextPaused = this.callbacks.onTogglePause();
      this.setPausedState(nextPaused);
    }
    this.prevTriggerPausePressed = pausePressed;

    if (overviewPressed && !this.prevOverviewPressed) {
      this.callbacks.onSelectBody(null);
    }
    this.prevOverviewPressed = overviewPressed;
  }

  private updateControllerRays(): void {
    let nextHoveredButton: PanelButtonRect['action'] | null = null;

    for (const c of this.controllerVisuals) {
      this.tempMatrix.identity().extractRotation(c.grip.matrixWorld);
      this.raycaster.ray.origin.setFromMatrixPosition(c.grip.matrixWorld);
      this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(this.tempMatrix);

      let hitDist = 80;
      let hasHit = false;

      if (this.infoPanelMesh.visible) {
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
  }

  private updateLabelSprites(): void {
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
