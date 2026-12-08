import * as THREE from 'three';

interface CometConfig {
  semiMajorAxis: number;
  eccentricity: number;
  inclinationDeg: number;
  ascendingNodeDeg: number;
  speed: number;
  phase: number;
  ionColor: string;
  dustColor: string;
}

interface CometInstance {
  config: CometConfig;
  orbitGroup: THREE.Group;
  orbitLine: THREE.LineLoop;
  headGroup: THREE.Group;
  ionTail: THREE.Mesh;
  dustTail: THREE.Mesh;
  ionMat: THREE.MeshBasicMaterial;
  dustMat: THREE.MeshBasicMaterial;
  angle: number;
  worldPos: THREE.Vector3;
}

const COMET_CONFIGS: CometConfig[] = [
  {
    semiMajorAxis: 45,
    eccentricity: 0.66,
    inclinationDeg: 18,
    ascendingNodeDeg: 42,
    speed: 0.36,
    phase: 0.55,
    ionColor: '#76d6ff',
    dustColor: '#ffe8c6',
  },
  {
    semiMajorAxis: 82,
    eccentricity: 0.63,
    inclinationDeg: -24,
    ascendingNodeDeg: 215,
    speed: 0.2,
    phase: 2.85,
    ionColor: '#82dcff',
    dustColor: '#f6e1c2',
  },
];

const UP_AXIS = new THREE.Vector3(0, 1, 0);

function createTailTexture(colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Vertical fade: y=256 (bottom/nucleus, uv.y=0) -> y=0 (tip, uv.y=1)
    const grad = ctx.createLinearGradient(0, 256, 0, 0);
    grad.addColorStop(0.0, `${colorHex}ee`);
    grad.addColorStop(0.22, `${colorHex}99`);
    grad.addColorStop(0.65, `${colorHex}2e`);
    grad.addColorStop(1.0, `${colorHex}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createComaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.25, 'rgba(170, 232, 255, 0.72)');
    grad.addColorStop(0.6, 'rgba(100, 190, 255, 0.18)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTailConeGeometry(): THREE.CylinderGeometry {
  // Narrow at y=0 (nucleus) and flared toward y=1 (outer tip)
  const geo = new THREE.CylinderGeometry(0.95, 0.04, 1, 16, 1, true);
  geo.translate(0, 0.5, 0);
  return geo;
}

export class CometSystem {
  readonly group = new THREE.Group();
  private readonly comets: CometInstance[] = [];
  private readonly sharedNucleusGeo = new THREE.SphereGeometry(0.2, 16, 16);
  private readonly sharedNucleusMat = new THREE.MeshBasicMaterial({ color: 0xeaf8ff });
  private readonly sharedComaTex = createComaTexture();
  private readonly sharedTailGeo = createTailConeGeometry();
  private readonly tempBackDir = new THREE.Vector3();
  private readonly tempAntiSolar = new THREE.Vector3();
  private readonly tempIonDir = new THREE.Vector3();
  private readonly tempDustDir = new THREE.Vector3();

  constructor() {
    for (const cfg of COMET_CONFIGS) {
      const orbitGroup = new THREE.Group();
      orbitGroup.rotation.y = THREE.MathUtils.degToRad(cfg.ascendingNodeDeg);
      orbitGroup.rotation.z = THREE.MathUtils.degToRad(cfg.inclinationDeg);

      const a = cfg.semiMajorAxis;
      const b = a * Math.sqrt(1 - cfg.eccentricity * cfg.eccentricity);
      const segments = 240;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < segments; i++) {
        const E = (i / segments) * Math.PI * 2;
        pts.push(new THREE.Vector3(a * (Math.cos(E) - cfg.eccentricity), 0, b * Math.sin(E)));
      }
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const orbitMat = new THREE.LineBasicMaterial({
        color: 0x76b8d8,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      });
      const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
      orbitGroup.add(orbitLine);

      const headGroup = new THREE.Group();
      const nucleus = new THREE.Mesh(this.sharedNucleusGeo, this.sharedNucleusMat);
      headGroup.add(nucleus);

      const comaMat = new THREE.SpriteMaterial({
        map: this.sharedComaTex,
        color: 0xc2f0ff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coma = new THREE.Sprite(comaMat);
      coma.scale.setScalar(1.9);
      headGroup.add(coma);

      const ionMat = new THREE.MeshBasicMaterial({
        map: createTailTexture(cfg.ionColor),
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ionTail = new THREE.Mesh(this.sharedTailGeo, ionMat);
      headGroup.add(ionTail);

      const dustMat = new THREE.MeshBasicMaterial({
        map: createTailTexture(cfg.dustColor),
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const dustTail = new THREE.Mesh(this.sharedTailGeo, dustMat);
      headGroup.add(dustTail);

      orbitGroup.add(headGroup);
      this.group.add(orbitGroup);

      this.comets.push({
        config: cfg,
        orbitGroup,
        orbitLine,
        headGroup,
        ionTail,
        dustTail,
        ionMat,
        dustMat,
        angle: cfg.phase,
        worldPos: new THREE.Vector3(),
      });
    }
  }

  setOrbitsVisible(visible: boolean): void {
    for (const c of this.comets) {
      c.orbitLine.visible = visible;
    }
  }

  update(deltaTime: number, paused: boolean, effectiveSpeed: number): void {
    for (const c of this.comets) {
      const a = c.config.semiMajorAxis;
      const e = c.config.eccentricity;
      const b = a * Math.sqrt(1 - e * e);

      const x = a * (Math.cos(c.angle) - e);
      const z = b * Math.sin(c.angle);

      if (!paused) {
        // Approximate Kepler's second law: faster near perihelion
        const rLocal = Math.max(8, Math.hypot(x, z));
        const keplerBoost = Math.min(2.6, Math.max(0.45, a / rLocal));
        c.angle += c.config.speed * keplerBoost * effectiveSpeed * deltaTime;
        if (c.angle > Math.PI * 2) {
          c.angle -= Math.PI * 2;
        }
      }

      c.headGroup.position.set(x, 0, z);
      c.orbitGroup.updateMatrixWorld(true);
      c.headGroup.getWorldPosition(c.worldPos);

      const distToSun = Math.max(8, c.worldPos.length());
      const intensity = THREE.MathUtils.clamp(28 / distToSun, 0.28, 1.35);

      // Backward orbital tangent in orbitGroup local space (headGroup shares orbitGroup axes)
      this.tempBackDir
        .set(a * Math.sin(c.angle), 0, -b * Math.cos(c.angle))
        .normalize();
      // Anti-solar vector in orbitGroup local space (Sun is at orbit focus 0,0,0)
      this.tempAntiSolar.set(x, 0, z).normalize();

      // Ion tail: slender luminous core trailing behind with slight anti-solar push
      this.tempIonDir
        .copy(this.tempBackDir)
        .multiplyScalar(0.72)
        .addScaledVector(this.tempAntiSolar, 0.28)
        .normalize();
      c.ionTail.quaternion.setFromUnitVectors(UP_AXIS, this.tempIonDir);
      c.ionTail.scale.set(0.34 * intensity, 9.2 * intensity, 0.34 * intensity);
      c.ionMat.opacity = 0.24 + 0.5 * Math.min(1, intensity);

      // Dust tail: wider warm sweep trailing closely along the comet trajectory
      this.tempDustDir
        .copy(this.tempBackDir)
        .multiplyScalar(0.88)
        .addScaledVector(this.tempAntiSolar, 0.12)
        .normalize();
      c.dustTail.quaternion.setFromUnitVectors(UP_AXIS, this.tempDustDir);
      c.dustTail.scale.set(0.68 * intensity, 6.8 * intensity, 0.68 * intensity);
      c.dustMat.opacity = 0.16 + 0.36 * Math.min(1, intensity);
    }
  }

  dispose(): void {
    this.sharedNucleusGeo.dispose();
    this.sharedNucleusMat.dispose();
    this.sharedComaTex.dispose();
    this.sharedTailGeo.dispose();
    for (const c of this.comets) {
      c.orbitLine.geometry.dispose();
      (c.orbitLine.material as THREE.Material).dispose();
      c.ionMat.map?.dispose();
      c.ionMat.dispose();
      c.dustMat.map?.dispose();
      c.dustMat.dispose();
    }
  }
}
