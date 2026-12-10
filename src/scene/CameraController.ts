import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CelestialBodyData } from '../data/solarSystemData';

export interface FocusTarget {
  data: CelestialBodyData;
  displayRadius?: number;
  getWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  getSurfaceNormal?: (out: THREE.Vector3) => THREE.Vector3;
  getSurfaceForward?: (out: THREE.Vector3) => THREE.Vector3;
}

interface TransitionState {
  active: boolean;
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endOffset: THREE.Vector3;
  fixedEndTarget?: THREE.Vector3;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class CameraController {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private focused: FocusTarget | null = null;
  private overviewScale = 1;
  private readonly prevFocusPos = new THREE.Vector3();
  private readonly currentFocusPos = new THREE.Vector3();
  private readonly deltaVec = new THREE.Vector3();

  private readonly transition: TransitionState = {
    active: false,
    elapsed: 0,
    duration: 1.15,
    startPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endOffset: new THREE.Vector3(),
  };

  constructor(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    this.camera = camera;
    this.controls = controls;

    // Cancel active fly-to if the user starts manually dragging or pinching
    this.controls.addEventListener('start', () => {
      this.transition.active = false;
    });

    this.applyImmediateOverview();
  }

  private getOverviewPosition(): THREE.Vector3 {
    const isNarrowPortrait = this.camera.aspect < 0.85;
    const base = isNarrowPortrait ? new THREE.Vector3(0, 96, 198) : new THREE.Vector3(0, 66, 144);
    return base.multiplyScalar(this.overviewScale);
  }

  setOverviewScale(nextScale: number): void {
    const clamped = Math.max(1, nextScale);
    const prevScale = this.overviewScale;
    this.overviewScale = clamped;
    if (!this.focused && !this.transition.active && prevScale > 0) {
      const ratio = clamped / prevScale;
      const offset = this.camera.position.clone().sub(this.controls.target);
      const nextLen = THREE.MathUtils.clamp(
        offset.length() * ratio,
        this.controls.minDistance,
        this.controls.maxDistance,
      );
      if (offset.lengthSq() > 0.0001) {
        offset.setLength(nextLen);
        this.camera.position.copy(this.controls.target).add(offset);
        this.controls.update();
      }
    }
  }

  applyImmediateOverview(): void {
    this.focused = null;
    this.transition.active = false;
    this.camera.position.copy(this.getOverviewPosition());
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  focusOn(target: FocusTarget): void {
    this.focused = target;
    target.getWorldPosition(this.currentFocusPos);
    this.prevFocusPos.copy(this.currentFocusPos);

    const { id, isArtificial, isComet, isSurfaceObject } = target.data;
    const visualRadius = target.displayRadius ?? target.data.visualRadius;
    const isNarrowPortrait = this.camera.aspect < 0.85;
    let distance: number;
    if (isSurfaceObject) {
      distance = 0.088 * (isNarrowPortrait ? 1.25 : 1.0);
    } else if (isArtificial) {
      distance = Math.max(visualRadius * 4.5, 0.52) * (isNarrowPortrait ? 1.25 : 1.0);
    } else if (isComet) {
      distance = 4.6 * (isNarrowPortrait ? 1.25 : 1.0);
    } else {
      const baseMultiplier =
        id === 'saturn' ? 5.6 : id === 'sun' ? 4.3 : visualRadius < 0.6 ? 4.8 : 4.2;
      const minDist = visualRadius < 0.6 ? 1.85 : 2.8;
      distance = Math.max(visualRadius * baseMultiplier, minDist) * (isNarrowPortrait ? 1.28 : 1.0);
    }

    let approachDir: THREE.Vector3;
    if (target.getSurfaceNormal) {
      const normal = target.getSurfaceNormal(new THREE.Vector3());
      const forward = target.getSurfaceForward
        ? target.getSurfaceForward(new THREE.Vector3())
        : new THREE.Vector3().crossVectors(
            Math.abs(normal.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0),
            normal,
          ).normalize();
      const side = new THREE.Vector3().crossVectors(normal, forward).normalize();
      // Open 330° valley corridor (dx=-0.48, dz=+0.84, dy=+0.22): ground drops cleanly behind camera while towering cliffs rise ahead
      approachDir = normal
        .clone()
        .multiplyScalar(0.22)
        .addScaledVector(forward, 0.84)
        .addScaledVector(side, -0.48)
        .normalize();
    } else {
      // Keep an aesthetically pleasing angled approach toward the sunlit/orbital view
      const radialDir =
        this.currentFocusPos.lengthSq() > 0.01
          ? this.currentFocusPos.clone().normalize()
          : new THREE.Vector3(0.45, 0, 0.9).normalize();

      const sideDir = new THREE.Vector3(-radialDir.z, 0, radialDir.x).normalize();
      approachDir = radialDir
        .clone()
        .multiplyScalar(0.52)
        .addScaledVector(sideDir, 0.72)
        .add(new THREE.Vector3(0, 0.42, 0))
        .normalize();
    }

    this.transition.active = true;
    this.transition.elapsed = 0;
    this.transition.duration = 1.15;
    this.transition.startPos.copy(this.camera.position);
    this.transition.startTarget.copy(this.controls.target);
    this.transition.endOffset.copy(approachDir.multiplyScalar(distance));
    this.transition.fixedEndTarget = undefined;
  }

  focusLineup(center: THREE.Vector3, distance: number): void {
    this.focused = null;
    const isNarrowPortrait = this.camera.aspect < 0.85;
    const dist = distance * (isNarrowPortrait ? 1.55 : 1.0);
    this.transition.active = true;
    this.transition.elapsed = 0;
    this.transition.duration = 1.25;
    this.transition.startPos.copy(this.camera.position);
    this.transition.startTarget.copy(this.controls.target);
    this.transition.endOffset.set(0, dist * 0.14, dist);
    this.transition.fixedEndTarget = center.clone();
  }

  resetOverview(): void {
    this.focused = null;
    this.transition.active = true;
    this.transition.elapsed = 0;
    this.transition.duration = 1.2;
    this.transition.startPos.copy(this.camera.position);
    this.transition.startTarget.copy(this.controls.target);
    this.transition.endOffset.copy(this.getOverviewPosition());
    this.transition.fixedEndTarget = new THREE.Vector3(0, 0, 0);
  }

  update(deltaTime: number): void {
    if (this.transition.active) {
      this.transition.elapsed += deltaTime;
      const rawT = Math.min(this.transition.elapsed / this.transition.duration, 1);
      const t = easeInOutCubic(rawT);

      const destTarget = this.focused
        ? this.focused.getWorldPosition(this.currentFocusPos)
        : (this.transition.fixedEndTarget ?? new THREE.Vector3(0, 0, 0));

      const destPos = destTarget.clone().add(this.transition.endOffset);

      this.controls.target.lerpVectors(this.transition.startTarget, destTarget, t);
      this.camera.position.lerpVectors(this.transition.startPos, destPos, t);

      if (this.focused) {
        this.prevFocusPos.copy(this.currentFocusPos);
      }

      if (rawT >= 1) {
        this.transition.active = false;
      }
      this.controls.update();
      return;
    }

    // Live orbital tracking: carry the camera smoothly along with the focused body
    if (this.focused) {
      this.focused.getWorldPosition(this.currentFocusPos);
      this.deltaVec.subVectors(this.currentFocusPos, this.prevFocusPos);
      this.camera.position.add(this.deltaVec);
      this.controls.target.add(this.deltaVec);
      this.prevFocusPos.copy(this.currentFocusPos);
    }

    this.controls.update();
  }
}
