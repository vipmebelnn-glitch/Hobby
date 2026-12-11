import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EARTH_ORBIT_DAYS, getBodyOrbitalAngleRad } from '../astronomy/ephemeris';
import {
  getBodyById,
  getScaledAsteroidBeltBounds,
  getScaledOrbitRadius,
  SOLAR_SYSTEM_BODIES,
  type CelestialBodyData,
  type CelestialBodyId,
  type TextureQuality,
} from '../data/solarSystemData';
import { CameraController, type FocusTarget } from './CameraController';
import { CometSystem } from './CometSystem';
import { ConstellationSystem } from './ConstellationSystem';
import { MeteorShowerSystem } from './MeteorShowerSystem';
import {
  applyPlanetQuality,
  createAsteroidBelt,
  createPlanetInstance,
  disposePlanetInstance,
  setOrbitHighlight,
  type AsteroidBeltHandle,
  type PlanetInstance,
} from './PlanetFactory';
import { createSkyboxAndStars, type SkyboxHandle } from './SkyboxAndStars';
import { createMarsSurfaceDiorama, type SurfaceDioramaHandle } from './SpacecraftFactory';
import { createSunSystem, type SunHandle } from './SunSystem';
import { TextureLoaderSafe } from './TextureLoaderSafe';
import { VrController, type VrBodyTarget } from './VrController';

const BASE_SIM_TIME_SCALE = 0.0625;
const TWO_PI = Math.PI * 2;

const COMPARISON_ORDER: CelestialBodyId[] = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
];

const COMPARISON_RADII: Partial<Record<CelestialBodyId, number>> = {
  sun: 24.0,
  mercury: 0.38,
  venus: 0.95,
  earth: 1.0,
  mars: 0.53,
  jupiter: 11.21,
  saturn: 9.45,
  uranus: 4.01,
  neptune: 3.88,
  pluto: 0.19,
};

export interface ProjectedBodyScreenPos {
  id: CelestialBodyId;
  data: CelestialBodyData;
  x: number;
  y: number;
  visible: boolean;
  distanceToCamera: number;
}

export interface SolarSceneCallbacks {
  onSelectBody: (body: CelestialBodyData | null) => void;
  onCanvasPickBody?: (id: CelestialBodyId) => void;
  onLoadProgress?: (loaded: number, total: number) => void;
  onDateTick?: (date: Date) => void;
  onVrSelectBody?: (id: CelestialBodyId | null, preserveAnchor?: boolean) => void;
  onVrTogglePause?: () => boolean;
  onVrToggleTour?: () => boolean;
  onVrToggleOrbits?: () => boolean;
  onVrToggleLabels?: () => boolean;
  onVrToggleConstellations?: () => boolean;
  onVrToggleCompare?: () => boolean;
  onVrToggleQuiz?: () => boolean;
  onVrToggleSpeak?: () => boolean;
  onVrSessionChange?: (inVr: boolean) => void;
  initialQuality?: TextureQuality;
}

export class SolarScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly vrRig: THREE.Group;
  private readonly controls: OrbitControls;
  private readonly cameraController: CameraController;
  private readonly vrController: VrController;
  private readonly textureLoader: TextureLoaderSafe;

  private readonly skybox: SkyboxHandle;
  private readonly constellations: ConstellationSystem;
  private readonly meteors: MeteorShowerSystem;
  private readonly sun: SunHandle;
  private readonly sunData: CelestialBodyData;
  private readonly asteroidBelt: AsteroidBeltHandle;
  private readonly comets: CometSystem;
  private readonly comparisonLight: THREE.DirectionalLight;
  private readonly eclipseGroup: THREE.Group;
  private readonly eclipseCone: THREE.Mesh;
  private curiosityDiorama: SurfaceDioramaHandle | null = null;
  private curiosityReveal = 0;
  private readonly planets = new Map<CelestialBodyId, PlanetInstance>();
  private readonly pickTargets: THREE.Object3D[] = [];
  private readonly orbitLines: THREE.LineLoop[] = [];

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly tempVec = new THREE.Vector3();

  private selectedId: CelestialBodyId | null = null;
  private hoveredId: CelestialBodyId | null = null;
  private orbitsVisible = true;
  private comparisonMode = false;
  private orbitScale = 0;
  private activeEclipse: 'solar' | 'lunar' | null = null;
  private textureQuality: TextureQuality;
  private elapsedTime = 0;
  private simDate = new Date();
  private lastReportedDayKey = '';
  private viewportWidth: number;
  private viewportHeight: number;

  // Pointer gesture tracking (tap/click vs drag/pinch) & per-frame hover throttle
  private activePointers = new Set<number>();
  private pointerDownPos = { x: 0, y: 0 };
  private hadMultiTouch = false;
  private pendingHoverPos = { x: 0, y: 0 };
  private hoverDirty = false;

  private readonly callbacks: SolarSceneCallbacks;

  constructor(container: HTMLElement, callbacks: SolarSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.viewportWidth = width;
    this.viewportHeight = height;
    const isMobile = width < 768;
    this.textureQuality = callbacks.initialQuality ?? (isMobile ? '2k' : '4k');

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.xr.enabled = true;
    this.renderer.xr.setFoveation(0.5);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#03050c');

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.05, 16000);
    this.vrRig = new THREE.Group();
    this.vrRig.add(this.camera);
    this.scene.add(this.vrRig);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.32;
    this.controls.maxDistance = 380;
    this.controls.rotateSpeed = isMobile ? 0.72 : 0.85;
    this.controls.zoomSpeed = isMobile ? 0.9 : 1.05;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };

    this.cameraController = new CameraController(this.camera, this.controls);
    this.textureLoader = new TextureLoaderSafe(
      this.renderer.capabilities.getMaxAnisotropy(),
      callbacks.onLoadProgress,
    );

    // 1. Milky Way, Constellations & Shooting Stars
    this.skybox = createSkyboxAndStars(this.textureLoader, isMobile, this.textureQuality);
    this.scene.add(this.skybox.group);

    this.constellations = new ConstellationSystem();
    this.scene.add(this.constellations.group);

    this.meteors = new MeteorShowerSystem();
    this.scene.add(this.meteors.group);

    this.comparisonLight = new THREE.DirectionalLight(0xfff6ea, 2.2);
    this.comparisonLight.position.set(15, 18, 95);
    this.comparisonLight.visible = false;
    this.scene.add(this.comparisonLight);

    this.eclipseGroup = new THREE.Group();
    this.eclipseGroup.visible = false;
    const coneGeo = new THREE.CylinderGeometry(0.16, 0.56, 3.6, 24, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x05070e,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.eclipseCone = new THREE.Mesh(coneGeo, coneMat);
    this.eclipseGroup.add(this.eclipseCone);

    // 2. Sun
    const sunBody = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'sun');
    if (!sunBody) {
      throw new Error('Sun configuration missing in SOLAR_SYSTEM_BODIES');
    }
    this.sunData = sunBody;
    this.sun = createSunSystem(sunBody, this.textureLoader, this.textureQuality);
    this.scene.add(this.sun.group);
    this.pickTargets.push(this.sun.hitMesh);

    // 3. Planets & Moon
    for (const body of SOLAR_SYSTEM_BODIES) {
      if (body.id === 'sun' || body.isComet) continue;
      const instance = createPlanetInstance(body, this.textureLoader, this.textureQuality);
      this.planets.set(body.id, instance);
      this.pickTargets.push(instance.hitMesh);
      if (instance.orbitLine) {
        this.orbitLines.push(instance.orbitLine);
      }

      if (body.parentId) {
        const parent = this.planets.get(body.parentId);
        if (parent && body.isSurfaceObject) {
          // Mount level on parent's positionGroup (+Y northern plateau) so the Martian horizon stays 100% level with OrbitControls & VR
          const mountRadius = parent.data.visualRadius + 0.012;
          instance.positionGroup.position.set(0, mountRadius, 0);
          instance.axialGroup.rotation.set(0, 0, 0);
          parent.positionGroup.add(instance.orbitInclinationGroup);

          if (body.id === 'curiosity') {
            this.curiosityDiorama = createMarsSurfaceDiorama(parent.data.visualRadius);
            instance.axialGroup.add(this.curiosityDiorama.beaconSprite);
            instance.axialGroup.add(this.curiosityDiorama.terrainGroup);
            // From orbit show sparkling golden landing beacon; reveal rover + close-up Martian canyon when selected
            instance.mesh.visible = false;
            this.curiosityDiorama.terrainGroup.visible = false;
          }
        } else if (parent) {
          parent.positionGroup.add(instance.orbitInclinationGroup);
        } else {
          this.scene.add(instance.orbitInclinationGroup);
        }
      } else {
        this.scene.add(instance.orbitInclinationGroup);
      }
    }

    // 4. Asteroid Belt & Comets
    this.asteroidBelt = createAsteroidBelt(isMobile);
    this.scene.add(this.asteroidBelt.mesh);

    this.comets = new CometSystem();
    this.scene.add(this.comets.group);
    this.pickTargets.push(...this.comets.getHitMeshes());

    // 5. Set real J2000 ephemeris angles for today without firing UI callbacks during construction
    const earthInst = this.planets.get('earth');
    if (earthInst) {
      earthInst.positionGroup.add(this.eclipseGroup);
    }
    this.setSimulationDate(new Date(), false);

    // 6. Initialize WebXR VR controller & 3D holographic panel
    this.vrController = new VrController(
      this.renderer,
      this.scene,
      this.camera,
      this.vrRig,
      this.pickTargets,
      {
        onSelectBody: (id, preserveAnchor) => {
          if (this.callbacks.onVrSelectBody) {
            this.callbacks.onVrSelectBody(id, preserveAnchor);
          } else {
            this.selectBody(id, { preserveVrAnchor: preserveAnchor });
          }
        },
        onTogglePause: () => this.callbacks.onVrTogglePause?.() ?? false,
        onToggleTour: () => this.callbacks.onVrToggleTour?.() ?? false,
        onToggleOrbits: () => this.callbacks.onVrToggleOrbits?.() ?? this.orbitsVisible,
        onToggleLabels: () => this.callbacks.onVrToggleLabels?.() ?? true,
        onToggleConstellations: () =>
          this.callbacks.onVrToggleConstellations?.() ?? this.constellations.isVisible(),
        onToggleCompare: () => this.callbacks.onVrToggleCompare?.() ?? this.comparisonMode,
        onToggleQuiz: () => this.callbacks.onVrToggleQuiz?.() ?? false,
        onToggleSpeak: () => this.callbacks.onVrToggleSpeak?.() ?? false,
        onSessionChange: (inVr) => {
          this.controls.enabled = !inVr;
          this.callbacks.onVrSessionChange?.(inVr);
        },
        getBodyTarget: (id): VrBodyTarget | null => {
          if (id === 'sun') {
            return {
              data: this.sunData,
              displayRadius: this.comparisonMode ? COMPARISON_RADII.sun : undefined,
              getWorldPosition: (out) => this.sun.group.getWorldPosition(out),
            };
          }
          const bodyData = getBodyById(id);
          if (bodyData?.isComet) {
            return {
              data: bodyData,
              getWorldPosition: (out) => {
                this.comets.getCometWorldPosition(id, out);
                return out;
              },
            };
          }
          const inst = this.planets.get(id);
          if (!inst) return null;
          const parentInst =
            inst.data.isSurfaceObject && inst.data.parentId
              ? this.planets.get(inst.data.parentId)
              : undefined;
          return {
            data: inst.data,
            displayRadius: this.comparisonMode ? COMPARISON_RADII[inst.data.id] : undefined,
            getWorldPosition: (out) => {
              inst.positionGroup.getWorldPosition(out);
              if (parentInst) {
                const up = new THREE.Vector3(0, 1, 0)
                  .transformDirection(inst.axialGroup.matrixWorld)
                  .normalize();
                out.addScaledVector(up, 0.011);
              }
              return out;
            },
            getSurfaceNormal: parentInst
              ? (out) => {
                  inst.axialGroup.updateMatrixWorld(true);
                  return out.set(0, 1, 0).transformDirection(inst.axialGroup.matrixWorld).normalize();
                }
              : undefined,
            getSurfaceForward: parentInst
              ? (out) => {
                  inst.axialGroup.updateMatrixWorld(true);
                  return out.set(0, 0, 1).transformDirection(inst.axialGroup.matrixWorld).normalize();
                }
              : undefined,
          };
        },
        getCameraResetState: () => ({
          pos: this.camera.position.clone(),
          target: this.controls.target.clone(),
        }),
        restoreDesktopCamera: (pos, target) => {
          this.camera.position.copy(pos);
          this.controls.target.copy(target);
          this.controls.update();
        },
      },
    );

    this.bindEvents();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerCancel);
    window.addEventListener('resize', this.resize);
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.add(e.pointerId);
    if (this.activePointers.size > 1) {
      this.hadMultiTouch = true;
    } else {
      this.hadMultiTouch = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse' || this.activePointers.size > 0) return;
    this.pendingHoverPos.x = e.clientX;
    this.pendingHoverPos.y = e.clientY;
    this.hoverDirty = true;
  };

  private onPointerUp = (e: PointerEvent): void => {
    const wasSinglePointer = this.activePointers.size === 1 && !this.hadMultiTouch;
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.hadMultiTouch = false;
    }

    if (!wasSinglePointer) return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 9) return;

    const hitId = this.raycastAtClientPos(e.clientX, e.clientY);
    if (hitId) {
      if (this.callbacks.onCanvasPickBody) {
        this.callbacks.onCanvasPickBody(hitId);
      } else {
        this.selectBody(hitId);
      }
    }
  };

  private onPointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.hadMultiTouch = false;
    }
  };

  private raycastAtClientPos(clientX: number, clientY: number): CelestialBodyId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickTargets, false);
    if (hits.length === 0) return null;

    // Prefer direct visual mesh hit if one is close, otherwise return first intersected bodyId
    for (const hit of hits) {
      const id = hit.object.userData.bodyId as CelestialBodyId | undefined;
      if (!id) continue;
      if (this.comparisonMode && COMPARISON_RADII[id] == null) continue;
      return id;
    }
    return null;
  }

  private refreshOrbitHighlights(): void {
    for (const inst of this.planets.values()) {
      setOrbitHighlight(
        inst,
        inst.data.id === this.selectedId,
        inst.data.id === this.hoveredId,
      );
    }
    this.comets.setHighlight(this.selectedId, this.hoveredId);
  }

  selectBody(id: CelestialBodyId | null, options?: { preserveVrAnchor?: boolean }): void {
    const inVr = this.vrController.isPresenting();
    const preserveAnchor = Boolean(options?.preserveVrAnchor);

    const isSurfaceMacro = id === 'curiosity';
    const desiredNear = isSurfaceMacro ? 0.003 : 0.05;
    if (this.camera.near !== desiredNear) {
      this.camera.near = desiredNear;
      this.camera.updateProjectionMatrix();
    }
    this.controls.minDistance = isSurfaceMacro ? 0.022 : 0.32;

    if (id === null) {
      this.selectedId = null;
      if (inVr) {
        this.vrController.focusBodyInVr(null, preserveAnchor);
      } else {
        this.cameraController.resetOverview();
      }
      this.refreshOrbitHighlights();
      this.callbacks.onSelectBody(null);
      return;
    }

    this.selectedId = id;
    this.refreshOrbitHighlights();

    if (id === 'sun') {
      if (inVr) {
        this.vrController.focusBodyInVr('sun', preserveAnchor);
      } else {
        const target: FocusTarget = {
          data: this.sunData,
          displayRadius: this.comparisonMode ? COMPARISON_RADII.sun : undefined,
          getWorldPosition: (out) => this.sun.group.getWorldPosition(out),
        };
        this.cameraController.focusOn(target);
      }
      this.callbacks.onSelectBody(this.sunData);
      return;
    }

    const cometData = getBodyById(id);
    if (cometData?.isComet) {
      if (inVr) {
        this.vrController.focusBodyInVr(id, preserveAnchor);
      } else {
        const target: FocusTarget = {
          data: cometData,
          getWorldPosition: (out) => {
            this.comets.getCometWorldPosition(id, out);
            return out;
          },
        };
        this.cameraController.focusOn(target);
      }
      this.callbacks.onSelectBody(cometData);
      return;
    }

    const inst = this.planets.get(id);
    if (!inst) return;

    if (inVr) {
      this.vrController.focusBodyInVr(id, preserveAnchor);
    } else {
      const parentInst =
        inst.data.isSurfaceObject && inst.data.parentId
          ? this.planets.get(inst.data.parentId)
          : undefined;
      const target: FocusTarget = {
        data: inst.data,
        displayRadius: this.comparisonMode ? COMPARISON_RADII[inst.data.id] : undefined,
        getWorldPosition: (out) => {
          inst.positionGroup.getWorldPosition(out);
          if (parentInst) {
            inst.axialGroup.updateMatrixWorld(true);
            const up = new THREE.Vector3(0, 1, 0)
              .transformDirection(inst.axialGroup.matrixWorld)
              .normalize();
            out.addScaledVector(up, 0.011);
          }
          return out;
        },
        getSurfaceNormal: parentInst
          ? (out) => {
              inst.axialGroup.updateMatrixWorld(true);
              return out.set(0, 1, 0).transformDirection(inst.axialGroup.matrixWorld).normalize();
            }
          : undefined,
        getSurfaceForward: parentInst
          ? (out) => {
              inst.axialGroup.updateMatrixWorld(true);
              return out.set(0, 0, 1).transformDirection(inst.axialGroup.matrixWorld).normalize();
            }
          : undefined,
      };
      this.cameraController.focusOn(target);
    }
    this.callbacks.onSelectBody(inst.data);
  }

  getSelectedId(): CelestialBodyId | null {
    return this.selectedId;
  }

  setOrbitsVisible(visible: boolean): void {
    this.orbitsVisible = visible;
    if (!this.comparisonMode) {
      for (const line of this.orbitLines) {
        line.visible = visible;
      }
      this.comets.setOrbitsVisible(visible);
    }
    this.vrController.setOrbitsState(visible);
  }

  getOrbitsVisible(): boolean {
    return this.orbitsVisible;
  }

  setConstellationsVisible(visible: boolean): void {
    this.constellations.setVisible(visible);
    this.vrController.setConstellationsState(visible);
  }

  getConstellationsVisible(): boolean {
    return this.constellations.isVisible();
  }

  getComparisonMode(): boolean {
    return this.comparisonMode;
  }

  getOrbitScale(): number {
    return this.orbitScale;
  }

  setOrbitScale(scale0to1: number): void {
    const next = THREE.MathUtils.clamp(scale0to1, 0, 1);
    this.orbitScale = next;
    const eased = Math.pow(next, 1.45);
    this.controls.maxDistance = 380 + eased * 3220;
    this.cameraController.setOverviewScale(1 + eased * 5.2);
    this.vrController.setOrbitScale(next);

    if (this.comparisonMode) return;

    for (const inst of this.planets.values()) {
      if (inst.data.isSurfaceObject || inst.data.orbitRadius <= 0) continue;
      const radius = getScaledOrbitRadius(inst.data, next);
      inst.positionGroup.position.set(radius, 0, 0);
      if (inst.orbitLine) {
        inst.orbitLine.scale.setScalar(radius / inst.data.orbitRadius);
      }
    }

    if (this.activeEclipse) {
      const moonInst = this.planets.get('moon');
      if (moonInst) {
        const ratio = getScaledOrbitRadius(moonInst.data, next) / moonInst.data.orbitRadius;
        if (this.activeEclipse === 'solar') {
          this.eclipseCone.position.set(-2.55 * ratio, 0, 0);
          this.eclipseCone.scale.set(ratio, 0.56, 1);
        } else {
          this.eclipseCone.position.set(1.9 * ratio, 0, 0);
          this.eclipseCone.scale.set(1.15 * ratio, 1.05, 1.15);
        }
      }
    }

    const belt = getScaledAsteroidBeltBounds(next);
    this.asteroidBelt.setBounds(belt.inner, belt.outer);
    this.comets.setOrbitScale(next);
    this.scene.updateMatrixWorld();
  }

  setComparisonMode(active: boolean): void {
    if (this.comparisonMode === active) return;
    this.comparisonMode = active;
    this.clearEclipseVisuals();
    this.vrController.setCompareState(active);

    const earthInst = this.planets.get('earth');

    if (active) {
      for (const line of this.orbitLines) {
        line.visible = false;
      }
      this.comets.setOrbitsVisible(false);
      this.comets.group.visible = false;
      this.asteroidBelt.mesh.visible = false;
      this.comparisonLight.visible = true;

      const sunScale = (COMPARISON_RADII.sun ?? 24) / this.sunData.visualRadius;
      this.sun.group.scale.setScalar(sunScale);
      this.sun.group.position.set(-58, 0, 0);

      let cursorX = -30.5;
      for (const id of COMPARISON_ORDER) {
        const inst = this.planets.get(id);
        const targetR = COMPARISON_RADII[id];
        if (!inst || targetR == null) continue;

        const scale = targetR / inst.data.visualRadius;
        const halfFootprint =
          id === 'saturn' ? Math.max(targetR, 23.6) : id === 'uranus' ? Math.max(targetR, 7.6) : Math.max(targetR, 1.1);
        const centerX = cursorX + 2.6 + halfFootprint;
        cursorX = centerX + halfFootprint;

        inst.orbitInclinationGroup.rotation.z = 0;
        inst.orbitPivot.rotation.y = 0;
        inst.positionGroup.position.set(centerX, 0, 0);
        inst.positionGroup.visible = true;
        inst.axialGroup.scale.setScalar(scale);
        inst.hitMesh.scale.setScalar(scale);
      }

      for (const inst of this.planets.values()) {
        if (COMPARISON_RADII[inst.data.id] == null) {
          inst.positionGroup.visible = false;
        }
      }

      if (earthInst && earthInst.mesh instanceof THREE.Mesh && earthInst.mesh.material instanceof THREE.ShaderMaterial) {
        earthInst.mesh.material.uniforms.uSunPos.value.set(12, 16, 80);
      }
      for (const inst of this.planets.values()) {
        if (inst.atmosphereMesh && inst.atmosphereMesh.material instanceof THREE.ShaderMaterial) {
          inst.atmosphereMesh.material.uniforms.uSunPos.value.set(12, 16, 80);
        }
      }

      this.scene.updateMatrixWorld();
      for (const inst of this.planets.values()) {
        inst.positionGroup.getWorldPosition(inst.worldPos);
        inst.prevWorldPos.copy(inst.worldPos);
      }

      if (this.vrController.isPresenting()) {
        this.vrController.focusLineupInVr(new THREE.Vector3(24, 2, 68));
      } else {
        this.cameraController.focusLineup(new THREE.Vector3(24, 0, 0), 96);
      }
      this.callbacks.onSelectBody(null);
      this.selectedId = null;
    } else {
      this.comparisonLight.visible = false;
      this.sun.group.position.set(0, 0, 0);
      this.sun.group.scale.setScalar(1);
      this.comets.group.visible = true;
      this.asteroidBelt.mesh.visible = true;

      for (const inst of this.planets.values()) {
        inst.positionGroup.visible = true;
        inst.orbitInclinationGroup.rotation.z = THREE.MathUtils.degToRad(inst.data.orbitInclinationDeg);
        if (inst.data.isSurfaceObject && inst.data.parentId) {
          const parentInst = this.planets.get(inst.data.parentId);
          if (parentInst) {
            const mountRadius = parentInst.data.visualRadius + 0.012;
            inst.positionGroup.position.set(0, mountRadius, 0);
            inst.axialGroup.rotation.set(0, 0, 0);
          }
        } else {
          const scaledR = getScaledOrbitRadius(inst.data, this.orbitScale);
          inst.positionGroup.position.set(scaledR, 0, 0);
          if (inst.orbitLine && inst.data.orbitRadius > 0) {
            inst.orbitLine.scale.setScalar(scaledR / inst.data.orbitRadius);
          }
        }
        inst.axialGroup.scale.setScalar(1);
        inst.hitMesh.scale.setScalar(1);
      }

      const belt = getScaledAsteroidBeltBounds(this.orbitScale);
      this.asteroidBelt.setBounds(belt.inner, belt.outer);
      this.comets.setOrbitScale(this.orbitScale);

      if (earthInst && earthInst.mesh instanceof THREE.Mesh && earthInst.mesh.material instanceof THREE.ShaderMaterial) {
        earthInst.mesh.material.uniforms.uSunPos.value.set(0, 0, 0);
      }
      for (const inst of this.planets.values()) {
        if (inst.atmosphereMesh && inst.atmosphereMesh.material instanceof THREE.ShaderMaterial) {
          inst.atmosphereMesh.material.uniforms.uSunPos.value.set(0, 0, 0);
        }
      }

      for (const line of this.orbitLines) {
        line.visible = this.orbitsVisible;
      }
      this.comets.setOrbitsVisible(this.orbitsVisible);
      this.setSimulationDate(this.simDate, false);
      this.selectBody(null);
    }
  }

  clearEclipseVisuals(): void {
    if (this.activeEclipse === null) return;
    this.activeEclipse = null;
    this.eclipseGroup.visible = false;
    const moonInst = this.planets.get('moon');
    if (moonInst) {
      moonInst.orbitInclinationGroup.rotation.z = THREE.MathUtils.degToRad(moonInst.data.orbitInclinationDeg);
      if (moonInst.mesh instanceof THREE.Mesh && moonInst.mesh.material instanceof THREE.MeshStandardMaterial) {
        moonInst.mesh.material.emissive.setHex(0x000000);
        moonInst.mesh.material.emissiveIntensity = 0;
      }
    }
  }

  triggerEclipse(kind: 'solar' | 'lunar'): void {
    if (this.comparisonMode) {
      this.setComparisonMode(false);
    }

    const eclipseDate =
      kind === 'solar' ? new Date('2026-08-12T17:47:00Z') : new Date('2026-03-03T11:33:00Z');
    this.setSimulationDate(eclipseDate, true);

    const moonInst = this.planets.get('moon');
    if (!moonInst) return;

    this.activeEclipse = kind;
    moonInst.orbitInclinationGroup.rotation.z = 0;

    const moonRatio = getScaledOrbitRadius(moonInst.data, this.orbitScale) / moonInst.data.orbitRadius;

    if (kind === 'solar') {
      moonInst.orbitAngle = Math.PI;
      moonInst.orbitPivot.rotation.y = Math.PI;
      this.eclipseGroup.visible = true;
      this.eclipseCone.position.set(-2.55 * moonRatio, 0, 0);
      this.eclipseCone.scale.set(moonRatio, 0.56, 1);
      if (moonInst.mesh instanceof THREE.Mesh && moonInst.mesh.material instanceof THREE.MeshStandardMaterial) {
        moonInst.mesh.material.emissive.setHex(0x000000);
        moonInst.mesh.material.emissiveIntensity = 0;
      }
      this.scene.updateMatrixWorld();
      this.selectBody('earth');
    } else {
      moonInst.orbitAngle = 0;
      moonInst.orbitPivot.rotation.y = 0;
      this.eclipseGroup.visible = true;
      this.eclipseCone.position.set(1.9 * moonRatio, 0, 0);
      this.eclipseCone.scale.set(1.15 * moonRatio, 1.05, 1.15);
      if (moonInst.mesh instanceof THREE.Mesh && moonInst.mesh.material instanceof THREE.MeshStandardMaterial) {
        moonInst.mesh.material.emissive.setHex(0x9e2812);
        moonInst.mesh.material.emissiveIntensity = 0.78;
      }
      this.scene.updateMatrixWorld();
      this.selectBody('moon');
    }
  }

  getTextureQuality(): TextureQuality {
    return this.textureQuality;
  }

  setTextureQuality(quality: TextureQuality): void {
    if (this.textureQuality === quality) return;
    this.textureQuality = quality;
    this.skybox.setQuality(quality);
    this.sun.setQuality(quality);
    for (const inst of this.planets.values()) {
      applyPlanetQuality(inst, this.textureLoader, quality);
    }
  }

  setSimulationDate(date: Date, notify = true): void {
    this.clearEclipseVisuals();
    this.simDate = new Date(date.getTime());
    if (this.comparisonMode) return;
    for (const inst of this.planets.values()) {
      inst.orbitAngle = getBodyOrbitalAngleRad(inst.data.id, this.simDate);
      inst.orbitPivot.rotation.y = inst.orbitAngle;
    }
    this.scene.updateMatrixWorld();
    for (const inst of this.planets.values()) {
      inst.positionGroup.getWorldPosition(inst.worldPos);
      inst.prevWorldPos.copy(inst.worldPos);
    }
    this.lastReportedDayKey = this.simDate.toISOString().slice(0, 10);
    if (notify) {
      this.callbacks.onDateTick?.(this.simDate);
    }
  }

  getSimulationDate(): Date {
    return new Date(this.simDate.getTime());
  }

  update(deltaTime: number, simSpeed: number, paused: boolean): void {
    this.elapsedTime += deltaTime;

    if (this.hoverDirty && this.activePointers.size === 0) {
      this.hoverDirty = false;
      const hitId = this.raycastAtClientPos(this.pendingHoverPos.x, this.pendingHoverPos.y);
      if (hitId !== this.hoveredId) {
        this.hoveredId = hitId;
        this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        this.refreshOrbitHighlights();
      }
    }

    const effectiveSpeed = simSpeed * BASE_SIM_TIME_SCALE;

    this.skybox.update(this.elapsedTime);
    this.meteors.update(deltaTime, paused || this.comparisonMode);
    this.sun.update(this.elapsedTime, deltaTime, paused, effectiveSpeed);
    if (!this.comparisonMode) {
      this.asteroidBelt.update(deltaTime, paused, effectiveSpeed);
      this.comets.update(deltaTime, paused, effectiveSpeed);
    }

    if (this.curiosityDiorama) {
      const curiosityInst = this.planets.get('curiosity');
      const marsInst = this.planets.get('mars');
      const isFocused = this.selectedId === 'curiosity' && !this.comparisonMode;
      const targetReveal = isFocused ? 1 : 0;
      const step = deltaTime > 0 ? Math.min(1, deltaTime * 3.8) : 1;
      this.curiosityReveal += (targetReveal - this.curiosityReveal) * step;
      if (Math.abs(targetReveal - this.curiosityReveal) < 0.01) {
        this.curiosityReveal = targetReveal;
      }

      const showCloseup = this.curiosityReveal > 0.02;
      const hideGlobalMars = this.curiosityReveal > 0.45 && !this.comparisonMode;
      if (marsInst) {
        marsInst.mesh.visible = !hideGlobalMars;
        if (marsInst.atmosphereMesh) {
          marsInst.atmosphereMesh.visible = !hideGlobalMars;
        }
      }
      if (curiosityInst) {
        curiosityInst.mesh.visible = showCloseup;
        curiosityInst.mesh.scale.setScalar(Math.max(0.01, this.curiosityReveal));
      }
      this.curiosityDiorama.terrainGroup.visible = showCloseup;
      this.curiosityDiorama.terrainGroup.scale.setScalar(Math.max(0.01, this.curiosityReveal));
      this.curiosityDiorama.canyonLight.visible = showCloseup;
      this.curiosityDiorama.beaconSprite.visible = !isFocused && !this.comparisonMode;
      if (this.curiosityDiorama.beaconSprite.visible) {
        this.curiosityDiorama.updateBeacon(this.elapsedTime);
      }
    }

    if (!paused) {
      const baseOrbitFactor = 0.14;
      let earthDeltaRad = 0;

      for (const inst of this.planets.values()) {
        if (!this.comparisonMode) {
          const orbitDelta = inst.data.orbitSpeed * baseOrbitFactor * effectiveSpeed * deltaTime;
          if (inst.data.id === 'earth') {
            earthDeltaRad = orbitDelta;
          }
          inst.orbitAngle += orbitDelta;
          if (inst.orbitAngle > TWO_PI) {
            inst.orbitAngle -= TWO_PI;
          }
          inst.orbitPivot.rotation.y = inst.orbitAngle;
        }

        const spinDelta = inst.data.rotationSpeed * effectiveSpeed * deltaTime;
        inst.mesh.rotation.y += spinDelta;
        if (Math.abs(inst.mesh.rotation.y) > TWO_PI * 10) {
          inst.mesh.rotation.y %= TWO_PI;
        }
        if (inst.cloudsMesh) {
          inst.cloudsMesh.rotation.y += spinDelta * 1.18;
          if (Math.abs(inst.cloudsMesh.rotation.y) > TWO_PI * 10) {
            inst.cloudsMesh.rotation.y %= TWO_PI;
          }
        }
      }

      if (this.activeEclipse && !this.comparisonMode) {
        const moonInst = this.planets.get('moon');
        if (moonInst) {
          const targetAngle = this.activeEclipse === 'solar' ? Math.PI : 0;
          const diff = Math.abs(((moonInst.orbitAngle - targetAngle + Math.PI * 3) % TWO_PI) - Math.PI);
          if (diff > 0.35) {
            this.clearEclipseVisuals();
          }
        }
      }

      if (earthDeltaRad > 0) {
        const deltaMs = (earthDeltaRad / TWO_PI) * EARTH_ORBIT_DAYS * 86400000;
        this.simDate = new Date(this.simDate.getTime() + deltaMs);
        const dayKey = this.simDate.toISOString().slice(0, 10);
        if (dayKey !== this.lastReportedDayKey) {
          this.lastReportedDayKey = dayKey;
          this.callbacks.onDateTick?.(this.simDate);
        }
      }
    }

    // Update cached world positions for labels and tracking
    this.scene.updateMatrixWorld();
    for (const inst of this.planets.values()) {
      inst.prevWorldPos.copy(inst.worldPos);
      inst.positionGroup.getWorldPosition(inst.worldPos);
    }

    if (this.vrController.isPresenting()) {
      this.vrController.update(deltaTime, paused);
    } else {
      this.cameraController.update(deltaTime);
    }

    // Keep distant celestial background centered on camera (true astronomical infinity)
    this.camera.getWorldPosition(this.tempVec);
    this.skybox.group.position.copy(this.tempVec);
    this.constellations.group.position.copy(this.tempVec);
    this.meteors.group.position.copy(this.tempVec);

    this.renderer.render(this.scene, this.camera);
  }

  startLoop(callback: (now: number) => void): void {
    this.renderer.setAnimationLoop(callback);
  }

  stopLoop(): void {
    this.renderer.setAnimationLoop(null);
  }

  isInVr(): boolean {
    return this.vrController.isPresenting();
  }

  async toggleVr(): Promise<boolean> {
    return this.vrController.toggleSession();
  }

  updateVrLocale(): void {
    this.vrController.updateLocale();
    this.constellations.updateLocale();
  }

  syncVrSpeakState(speaking: boolean): void {
    this.vrController.setSpeakState(speaking);
  }

  syncVrQuizState(text: string | null, scoreText: string, feedbackText: string | null): void {
    this.vrController.setQuizState(text, scoreText, feedbackText);
  }

  syncVrCalculatorProfile(ageYears: number, weightKg: number): void {
    this.vrController.setCalculatorProfile(ageYears, weightKg);
  }

  syncVrPauseState(paused: boolean): void {
    this.vrController.setPausedState(paused);
  }

  syncVrTourState(active: boolean): void {
    this.vrController.setTourState(active);
  }

  syncVrOrbitsState(visible: boolean): void {
    this.vrController.setOrbitsState(visible);
  }

  syncVrLabelsState(visible: boolean): void {
    this.vrController.setLabelsState(visible);
  }

  getProjectedBodies(): ProjectedBodyScreenPos[] {
    const width = this.viewportWidth;
    const height = this.viewportHeight;
    const results: ProjectedBodyScreenPos[] = [];

    // Sun
    const sunWorld = this.sun.group.getWorldPosition(new THREE.Vector3());
    const sunRad = this.comparisonMode ? (COMPARISON_RADII.sun ?? 24) : this.sunData.visualRadius;
    this.tempVec.set(sunWorld.x, sunWorld.y + sunRad + 0.9, sunWorld.z);
    const sunDist = this.camera.position.distanceTo(sunWorld);
    this.tempVec.project(this.camera);
    results.push({
      id: 'sun',
      data: this.sunData,
      x: (this.tempVec.x * 0.5 + 0.5) * width,
      y: (-this.tempVec.y * 0.5 + 0.5) * height,
      visible: this.tempVec.z < 1 && this.tempVec.z > -1,
      distanceToCamera: sunDist,
    });

    // Planets, Moons & Spacecraft
    for (const inst of this.planets.values()) {
      if (inst.data.hideLabel || !inst.positionGroup.visible) continue;
      const rad = this.comparisonMode
        ? (COMPARISON_RADII[inst.data.id] ?? inst.data.visualRadius)
        : inst.data.visualRadius;
      const labelOffsetY =
        inst.data.id === 'saturn'
          ? rad + (this.comparisonMode ? 3.2 : 1.4)
          : rad + 0.55;
      this.tempVec.copy(inst.worldPos);
      this.tempVec.y += labelOffsetY;
      const dist = this.camera.position.distanceTo(inst.worldPos);
      this.tempVec.project(this.camera);

      const inFrustum =
        this.tempVec.z < 1 &&
        this.tempVec.z > -1 &&
        this.tempVec.x >= -1.15 &&
        this.tempVec.x <= 1.15 &&
        this.tempVec.y >= -1.15 &&
        this.tempVec.y <= 1.15;

      results.push({
        id: inst.data.id,
        data: inst.data,
        x: (this.tempVec.x * 0.5 + 0.5) * width,
        y: (-this.tempVec.y * 0.5 + 0.5) * height,
        visible: inFrustum,
        distanceToCamera: dist,
      });
    }

    // Comets
    if (!this.comparisonMode) {
      for (const comet of this.comets.getComets()) {
      const cometData = getBodyById(comet.id);
      if (!cometData || cometData.hideLabel) continue;
      this.tempVec.copy(comet.worldPos);
      this.tempVec.y += cometData.visualRadius + 0.65;
      const dist = this.camera.position.distanceTo(comet.worldPos);
      this.tempVec.project(this.camera);

      const inFrustum =
        this.tempVec.z < 1 &&
        this.tempVec.z > -1 &&
        this.tempVec.x >= -1.15 &&
        this.tempVec.x <= 1.15 &&
        this.tempVec.y >= -1.15 &&
        this.tempVec.y <= 1.15;

      results.push({
        id: comet.id,
        data: cometData,
        x: (this.tempVec.x * 0.5 + 0.5) * width,
        y: (-this.tempVec.y * 0.5 + 0.5) * height,
        visible: inFrustum,
        distanceToCamera: dist,
      });
    }
    }

    return results;
  }

  resize = (): void => {
    if (this.renderer.xr.isPresenting) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width === 0 || height === 0) return;

    this.viewportWidth = width;
    this.viewportHeight = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
  };

  dispose(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerCancel);
    window.removeEventListener('resize', this.resize);

    this.stopLoop();
    this.vrController.dispose();
    this.controls.dispose();
    this.skybox.dispose();
    this.constellations.dispose();
    this.meteors.dispose();
    this.eclipseCone.geometry.dispose();
    (this.eclipseCone.material as THREE.Material).dispose();
    this.sun.dispose();
    this.asteroidBelt.dispose();
    this.comets.dispose();
    this.curiosityDiorama?.dispose();
    for (const inst of this.planets.values()) {
      disposePlanetInstance(inst);
    }
    this.planets.clear();
    this.textureLoader.dispose();
    this.renderer.dispose();
    dom.remove();
  }
}
