import * as THREE from 'three';

interface MeteorStreak {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  active: boolean;
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  length: number;
}

const POOL_SIZE = 6;

export class MeteorShowerSystem {
  readonly group = new THREE.Group();
  private readonly meteors: MeteorStreak[] = [];
  private spawnTimer = 1.4;
  private readonly tempHead = new THREE.Vector3();
  private readonly tempTail = new THREE.Vector3();

  constructor() {
    const colors = new Float32Array([
      1, 1, 1, // head: bright white
      0.35, 0.72, 1.0, // tail: cool cyan
    ]);

    for (let i = 0; i < POOL_SIZE; i++) {
      const positions = new Float32Array(6);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors.slice(), 3));

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.renderOrder = -975;
      line.frustumCulled = false;
      this.group.add(line);

      this.meteors.push({
        line,
        mat,
        active: false,
        elapsed: 0,
        duration: 0.75,
        startPos: new THREE.Vector3(),
        dir: new THREE.Vector3(1, -0.3, 0),
        speed: 140,
        length: 26,
      });
    }
    this.group.scale.setScalar(6.0);
  }

  private spawnOne(): void {
    const slot = this.meteors.find((m) => !m.active);
    if (!slot) return;

    const radius = 700 + Math.random() * 140;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    slot.startPos.set(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    );

    // Random tangent direction across the sky dome
    const radial = slot.startPos.clone().normalize();
    const randomVec = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
    slot.dir.crossVectors(radial, randomVec);
    if (slot.dir.lengthSq() < 0.001) {
      slot.dir.set(1, 0, 0);
    }
    slot.dir.normalize();

    slot.elapsed = 0;
    slot.duration = 0.55 + Math.random() * 0.45;
    slot.speed = 135 + Math.random() * 90;
    slot.length = 22 + Math.random() * 18;
    slot.active = true;
    slot.line.visible = true;
    slot.mat.opacity = 0;
  }

  update(deltaTime: number, paused: boolean): void {
    if (paused || deltaTime <= 0) return;

    this.spawnTimer -= deltaTime;
    if (this.spawnTimer <= 0) {
      this.spawnOne();
      this.spawnTimer = 2.4 + Math.random() * 3.4;
    }

    for (const m of this.meteors) {
      if (!m.active) continue;
      m.elapsed += deltaTime;
      const t = m.elapsed / m.duration;
      if (t >= 1) {
        m.active = false;
        m.line.visible = false;
        continue;
      }

      const dist = m.speed * m.elapsed;
      this.tempHead.copy(m.startPos).addScaledVector(m.dir, dist);
      this.tempTail.copy(this.tempHead).addScaledVector(m.dir, -m.length * (0.6 + 0.4 * t));

      const posAttr = m.line.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(0, this.tempHead.x, this.tempHead.y, this.tempHead.z);
      posAttr.setXYZ(1, this.tempTail.x, this.tempTail.y, this.tempTail.z);
      posAttr.needsUpdate = true;

      // Smooth fade in and fade out arc
      m.mat.opacity = Math.sin(t * Math.PI) * 0.92;
    }
  }

  dispose(): void {
    for (const m of this.meteors) {
      m.line.geometry.dispose();
      m.mat.dispose();
    }
  }
}
