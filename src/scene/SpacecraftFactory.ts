import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CelestialBodyId, SpacecraftKind } from '../data/solarSystemData';

type SolarPalette = 'copper' | 'silicon';

const solarTextureCache = new Map<SolarPalette, THREE.CanvasTexture>();

function getSolarArrayTexture(palette: SolarPalette): THREE.CanvasTexture {
  const cached = solarTextureCache.get(palette);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = palette === 'copper' ? '#5e3c1b' : '#102448';
    const cellA = palette === 'copper' ? '#8c5a27' : '#1b3e7c';
    const cellB = palette === 'copper' ? '#9e682e' : '#244d96';
    const grid = palette === 'copper' ? '#2c1b0b' : '#09152b';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cols = 4;
    const rows = 12;
    const padX = 8;
    const padY = 6;
    const cellW = (canvas.width - padX * (cols + 1)) / cols;
    const cellH = (canvas.height - padY * (rows + 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? cellA : cellB;
        ctx.fillRect(
          padX + c * (cellW + padX),
          padY + r * (cellH + padY),
          cellW,
          cellH,
        );
      }
    }

    ctx.strokeStyle = grid;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData.shared = true;
  solarTextureCache.set(palette, tex);
  return tex;
}

function createMaterials(palette: SolarPalette) {
  const solarTex = getSolarArrayTexture(palette);

  const solarMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    roughness: 0.34,
    metalness: 0.55,
    emissive: new THREE.Color(palette === 'copper' ? 0x3b240d : 0x0d2144),
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
  });

  const whiteHullMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf8,
    roughness: 0.42,
    metalness: 0.25,
    emissive: new THREE.Color(0x283244),
    emissiveIntensity: 0.35,
  });

  const silverMetalMat = new THREE.MeshStandardMaterial({
    color: 0xbac7db,
    roughness: 0.3,
    metalness: 0.78,
    emissive: new THREE.Color(0x222c3c),
    emissiveIntensity: 0.35,
  });

  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.28,
    metalness: 0.85,
    emissive: new THREE.Color(0x4a3404),
    emissiveIntensity: 0.42,
  });

  const darkAccentMat = new THREE.MeshStandardMaterial({
    color: 0x161d2b,
    roughness: 0.75,
    metalness: 0.2,
    emissive: new THREE.Color(0x0a0f18),
    emissiveIntensity: 0.3,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.2,
    metalness: 0.3,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.85,
  });

  return { solarMat, whiteHullMat, silverMetalMat, goldFoilMat, darkAccentMat, cyanGlowMat };
}

function buildIssModel(): THREE.Group {
  const group = new THREE.Group();
  const m = createMaterials('copper');

  // Integrated main truss along Z axis
  const truss = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 1.56), m.silverMetalMat);
  group.add(truss);

  // Pressurized module spine along X axis (nadir -X to zenith +X)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.96, 16), m.whiteHullMat);
  core.rotation.z = Math.PI / 2;
  group.add(core);

  // Docking nodes & cross modules (Columbus & Kibō along Z near front)
  const crossLabs = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.48, 14), m.whiteHullMat);
  crossLabs.rotation.x = Math.PI / 2;
  crossLabs.position.set(-0.18, 0, 0);
  group.add(crossLabs);

  // Aft service module ring & Russian segment
  const serviceMod = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.24, 14), m.silverMetalMat);
  serviceMod.rotation.z = Math.PI / 2;
  serviceMod.position.set(0.36, 0, 0);
  group.add(serviceMod);

  // Earth-facing Cupola dome (-X nadir)
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.04, 10), m.cyanGlowMat);
  cupola.rotation.z = Math.PI / 2;
  cupola.position.set(-0.06, -0.08, 0);
  group.add(cupola);

  // 4 pairs of golden solar array wings (8 panels total)
  const wingZOffsets = [-0.68, -0.49, 0.49, 0.68];
  const wingGeo = new THREE.BoxGeometry(0.54, 0.014, 0.14);
  for (const zOff of wingZOffsets) {
    for (const xSide of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, m.solarMat);
      wing.position.set(xSide * 0.34, 0.02, zOff);
      wing.rotation.x = 0.28;
      group.add(wing);
    }
  }

  // White thermal radiators behind the main truss
  const radGeo = new THREE.BoxGeometry(0.28, 0.012, 0.1);
  for (const zOff of [-0.24, 0.24]) {
    const rad = new THREE.Mesh(radGeo, m.whiteHullMat);
    rad.position.set(0.18, 0.06, zOff);
    group.add(rad);
  }

  // Slight dramatic tilt so all wings catch sunlight around Earth
  group.rotation.set(0.35, 0.2, 0.25);
  return group;
}

function buildHubbleModel(): THREE.Group {
  const group = new THREE.Group();
  const m = createMaterials('silicon');

  // Optical tube assembly + larger aft shroud
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.94, 20), m.silverMetalMat);
  tube.rotation.z = Math.PI / 2;
  tube.position.set(0.05, 0, 0);
  group.add(tube);

  const aftShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.38, 20), m.silverMetalMat);
  aftShroud.rotation.z = Math.PI / 2;
  aftShroud.position.set(-0.34, 0, 0);
  group.add(aftShroud);

  // Dark optical baffle interior
  const baffle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 18), m.darkAccentMat);
  baffle.rotation.z = Math.PI / 2;
  baffle.position.set(0.5, 0, 0);
  group.add(baffle);

  // Open hinged aperture door
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 18), m.silverMetalMat);
  door.position.set(0.55, 0.2, 0);
  door.rotation.z = 0.65;
  group.add(door);

  // Twin deep-blue solar wings
  const wingGeo = new THREE.BoxGeometry(0.26, 0.016, 0.68);
  for (const zSide of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, m.solarMat);
    wing.position.set(-0.04, 0, zSide * 0.56);
    wing.rotation.y = 0.05;
    wing.rotation.z = 0.25;
    group.add(wing);
  }

  // Dual high-gain dish antennas on booms
  const dishGeo = new THREE.CylinderGeometry(0.09, 0.02, 0.04, 14);
  for (const ySide of [-1, 1]) {
    const dish = new THREE.Mesh(dishGeo, m.whiteHullMat);
    dish.position.set(-0.18, ySide * 0.34, 0);
    dish.rotation.z = ySide > 0 ? 0 : Math.PI;
    group.add(dish);
  }

  group.rotation.set(0.3, 0.4, 0.45);
  return group;
}

function buildGpsModel(): THREE.Group {
  const group = new THREE.Group();
  const m = createMaterials('silicon');

  // Gold Kapton spacecraft bus
  const bus = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.32), m.goldFoilMat);
  group.add(bus);

  // Earth-facing (-X) L-band helical antenna array plate & elements
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 16), m.whiteHullMat);
  plate.rotation.z = Math.PI / 2;
  plate.position.set(-0.2, 0, 0);
  group.add(plate);

  const elementGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.07, 8);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const elem = new THREE.Mesh(elementGeo, m.silverMetalMat);
    elem.rotation.z = Math.PI / 2;
    elem.position.set(-0.24, Math.cos(angle) * 0.1, Math.sin(angle) * 0.1);
    group.add(elem);
  }

  // Cyan telemetry beacon on zenith side
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), m.cyanGlowMat);
  beacon.position.set(0.2, 0, 0);
  group.add(beacon);

  // Twin rotating solar array wings
  const wingGeo = new THREE.BoxGeometry(0.26, 0.016, 0.68);
  for (const zSide of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, m.solarMat);
    wing.position.set(0, 0, zSide * 0.56);
    wing.rotation.z = 0.2;
    group.add(wing);
  }

  return group;
}

function buildJwstModel(): THREE.Group {
  const group = new THREE.Group();
  const m = createMaterials('silicon');

  // 5-layer diamond silver-pink Kapton sunshield
  const shieldGeo = new THREE.BoxGeometry(0.95, 0.012, 0.68);
  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0xe6d4f0,
    roughness: 0.24,
    metalness: 0.85,
    emissive: new THREE.Color(0x3a2444),
    emissiveIntensity: 0.36,
  });
  for (let i = 0; i < 5; i++) {
    const scale = 1 - i * 0.04;
    const layer = new THREE.Mesh(shieldGeo, shieldMat);
    layer.scale.set(scale, 1, scale);
    layer.position.set(-0.08 - i * 0.025, 0, 0);
    layer.rotation.z = Math.PI / 2;
    layer.rotation.x = Math.PI / 4;
    group.add(layer);
  }

  // Iconic 18-segment golden hexagonal primary mirror array
  const hexGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.028, 6);
  const hexCoords: Array<[number, number]> = [];
  const stepZ = 0.125;
  const stepY = 0.108;
  for (let row = -2; row <= 2; row++) {
    const count = 5 - Math.abs(row);
    for (let col = 0; col < count; col++) {
      if (row === 0 && col === 2) continue; // central instrument baffle opening
      const y = (col - (count - 1) / 2) * (stepY * 1.15);
      const z = row * stepZ;
      hexCoords.push([y, z]);
    }
  }
  for (const [hy, hz] of hexCoords) {
    const hex = new THREE.Mesh(hexGeo, m.goldFoilMat);
    hex.rotation.z = Math.PI / 2;
    hex.position.set(0.14, hy, hz);
    group.add(hex);
  }

  // Central black optical baffle + secondary mirror on tripod struts
  const baffle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.12, 12), m.darkAccentMat);
  baffle.rotation.z = Math.PI / 2;
  baffle.position.set(0.18, 0, 0);
  group.add(baffle);

  const secondary = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), m.goldFoilMat);
  secondary.rotation.z = Math.PI / 2;
  secondary.position.set(0.56, 0, 0);
  group.add(secondary);

  const strutGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6);
  for (const [sy, sz] of [
    [0.14, 0],
    [-0.12, 0.14],
    [-0.12, -0.14],
  ]) {
    const strut = new THREE.Mesh(strutGeo, m.silverMetalMat);
    strut.position.set(0.35, sy, sz);
    strut.rotation.z = Math.PI / 2;
    group.add(strut);
  }

  group.rotation.set(0.25, 0.35, 0.2);
  return group;
}

function buildVoyagerModel(): THREE.Group {
  const group = new THREE.Group();
  const m = createMaterials('silicon');

  // Large iconic 3.7 m white high-gain parabolic dish
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.12, 0.1, 24), m.whiteHullMat);
  dish.rotation.z = Math.PI / 2;
  dish.position.set(-0.22, 0, 0);
  group.add(dish);

  const feed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), m.silverMetalMat);
  feed.position.set(-0.42, 0, 0);
  group.add(feed);

  // 10-sided dark metallic electronics bus behind dish
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 10), m.darkAccentMat);
  bus.rotation.z = Math.PI / 2;
  bus.position.set(-0.08, 0, 0);
  group.add(bus);

  // Iconic gleaming Golden Record mounted on the bus flank!
  const record = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.018, 20), m.goldFoilMat);
  record.position.set(-0.08, 0.22, 0);
  group.add(record);

  // Angled RTG nuclear power boom
  const rtgBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.56, 10), m.darkAccentMat);
  rtgBoom.position.set(0.18, -0.22, 0.14);
  rtgBoom.rotation.z = 0.72;
  group.add(rtgBoom);

  // Long slender magnetometer boom
  const magBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.92, 6), m.silverMetalMat);
  magBoom.rotation.z = Math.PI / 2;
  magBoom.position.set(0.42, 0.1, -0.1);
  group.add(magBoom);

  group.rotation.set(0.35, -0.35, 0.2);
  return group;
}

function buildVostokPlaceholder(): THREE.Group {
  const group = new THREE.Group();
  const m = createMaterials('silver' as unknown as SolarPalette);
  const capsule = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), m.silverMetalMat);
  capsule.position.set(-0.18, 0, 0);
  group.add(capsule);
  const service = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.44, 16), m.whiteHullMat);
  service.rotation.z = Math.PI / 2;
  service.position.set(0.22, 0, 0);
  group.add(service);
  return group;
}

function buildCuriosityPlaceholder(): THREE.Group {
  const group = new THREE.Group();
  const m = createMaterials('silicon');
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, 0.48), m.whiteHullMat);
  chassis.position.set(0, 0.26, 0);
  group.add(chassis);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), m.silverMetalMat);
  mast.position.set(0.18, 0.54, 0);
  group.add(mast);
  return group;
}

export interface AttachGlbOptions {
  bodyId: CelestialBodyId;
  modelPath: string;
  targetMaxDim: number;
  alignBottomToZero?: boolean;
  preRotation?: [number, number, number];
  rotation?: [number, number, number];
  isRockyBody?: boolean;
}

function disposeTemporaryObject(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        mat.dispose();
      }
    }
  });
}

const sharedGltfLoader = new GLTFLoader();

export function attachGlbModel(
  container: THREE.Group,
  placeholder: THREE.Object3D,
  options: AttachGlbOptions,
): void {
  const { bodyId, modelPath, targetMaxDim, alignBottomToZero, preRotation, rotation, isRockyBody } = options;
  sharedGltfLoader.load(
    modelPath,
    (gltf) => {
      const root = gltf.scene;
      if (preRotation) {
        root.rotation.set(preRotation[0], preRotation[1], preRotation[2]);
      }
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);

      if (alignBottomToZero) {
        root.position.set(-center.x, -box.min.y, -center.z);
      } else {
        root.position.sub(center);
      }

      root.traverse((child) => {
        child.userData.bodyId = bodyId;
        if (child instanceof THREE.Mesh) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const mat of mats) {
            if (mat instanceof THREE.MeshStandardMaterial) {
              if (isRockyBody) {
                mat.metalness = Math.min(mat.metalness, 0.25);
                mat.roughness = Math.max(mat.roughness, 0.68);
                if (mat.emissive.getHex() === 0x000000 && !mat.emissiveMap) {
                  mat.emissive.setHex(bodyId === 'asteroid' ? 0x241d34 : 0x141420);
                  mat.emissiveIntensity = bodyId === 'asteroid' ? 0.26 : 0.16;
                }
              } else {
                mat.metalness = Math.min(mat.metalness, 0.45);
                mat.roughness = Math.max(mat.roughness, 0.36);
                if (mat.emissive.getHex() === 0x000000 && !mat.emissiveMap) {
                  mat.emissive.setHex(0x182234);
                  mat.emissiveIntensity = 0.28;
                }
              }
              mat.needsUpdate = true;
            }
          }
        }
      });

      const wrapper = new THREE.Group();
      wrapper.userData.bodyId = bodyId;
      wrapper.add(root);
      wrapper.scale.setScalar(targetMaxDim / maxDim);
      if (rotation) {
        wrapper.rotation.set(rotation[0], rotation[1], rotation[2]);
      }

      container.remove(placeholder);
      disposeTemporaryObject(placeholder);
      container.add(wrapper);
    },
    undefined,
    () => {
      // Keep procedural placeholder if GLB fails to load
    },
  );
}

const SPACECRAFT_GLB_CONFIG: Partial<
  Record<
    SpacecraftKind,
    {
      mult: number;
      alignBottom?: boolean;
      preRot?: [number, number, number];
      rot?: [number, number, number];
    }
  >
> = {
  iss: { mult: 2.1, rot: [0.18, 0.4, 0.12] },
  // Spherical descent module (nose) sits at -Z = exact forward orbital travel direction (+Y orbitPivot rotation)
  vostok1: { mult: 2.0, rot: [0, 0, 0] },
  hubble: { mult: 2.15, rot: [0.22, -0.35, 0.12] },
  jwst: { mult: 2.3, rot: [0.22, 0.45, 0.1] },
  // 24584_Curiosity_static.glb is native Y-up (wheels at min.y, mast pointing +Y)
  curiosity: { mult: 2.1, alignBottom: true, rot: [0, 0.45, 0] },
  voyager1: { mult: 2.3, rot: [0.28, -0.35, 0.16] },
};

export interface SurfaceDioramaHandle {
  beaconSprite: THREE.Sprite;
  terrainGroup: THREE.Group;
  updateBeacon: (elapsedTime: number) => void;
  dispose: () => void;
}

function createSparkleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const glow = ctx.createRadialGradient(c, c, 2, c, c, c);
    glow.addColorStop(0.0, 'rgba(255, 252, 224, 1.0)');
    glow.addColorStop(0.2, 'rgba(255, 214, 102, 0.92)');
    glow.addColorStop(0.5, 'rgba(255, 166, 56, 0.34)');
    glow.addColorStop(1.0, 'rgba(255, 140, 40, 0.0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Crisp 4-point star flare
    ctx.save();
    ctx.translate(c, c);
    for (let i = 0; i < 2; i++) {
      ctx.rotate((i * Math.PI) / 2);
      const flare = ctx.createLinearGradient(-c * 0.85, 0, c * 0.85, 0);
      flare.addColorStop(0.0, 'rgba(255, 236, 179, 0.0)');
      flare.addColorStop(0.45, 'rgba(255, 248, 220, 0.9)');
      flare.addColorStop(0.5, 'rgba(255, 255, 255, 1.0)');
      flare.addColorStop(0.55, 'rgba(255, 248, 220, 0.9)');
      flare.addColorStop(1.0, 'rgba(255, 236, 179, 0.0)');
      ctx.fillStyle = flare;
      ctx.fillRect(-c * 0.85, -2.5, c * 1.7, 5);
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarsTerrainTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 1024;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base Gale Crater ochre/terracotta sand
  const baseGrad = dCtx.createRadialGradient(size / 2, size / 2, size * 0.05, size / 2, size / 2, size * 0.5);
  baseGrad.addColorStop(0.0, '#c67349');
  baseGrad.addColorStop(0.55, '#b15c36');
  baseGrad.addColorStop(0.88, '#954929');
  baseGrad.addColorStop(1.0, '#7c3b22');
  dCtx.fillStyle = baseGrad;
  dCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic PRNG for consistent Martian soil grain & ripples
  let seed = 4217;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Wind-sculpted sand ripples
  for (let y = 0; y < size; y += 6) {
    const wave = Math.sin(y * 0.055) * 14;
    dCtx.strokeStyle = y % 12 === 0 ? 'rgba(222, 146, 98, 0.16)' : 'rgba(98, 42, 22, 0.15)';
    dCtx.lineWidth = 3.5;
    dCtx.beginPath();
    dCtx.moveTo(0, y);
    for (let x = 0; x <= size; x += 64) {
      dCtx.lineTo(x, y + Math.sin(x * 0.015 + y * 0.02) * 8 + wave * 0.25);
    }
    dCtx.stroke();

    bCtx.strokeStyle = y % 12 === 0 ? 'rgba(215, 215, 215, 0.28)' : 'rgba(45, 45, 45, 0.26)';
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    for (let x = 0; x <= size; x += 64) {
      bCtx.lineTo(x, y + Math.sin(x * 0.015 + y * 0.02) * 8 + wave * 0.25);
    }
    bCtx.stroke();
  }

  // Fine mineral dust & dark basalt pebbles
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 3.2;
    const dark = rand() > 0.45;
    dCtx.fillStyle = dark ? 'rgba(72, 32, 18, 0.28)' : 'rgba(232, 162, 114, 0.24)';
    dCtx.beginPath();
    dCtx.arc(x, y, r, 0, Math.PI * 2);
    dCtx.fill();

    bCtx.fillStyle = dark ? 'rgba(50, 50, 50, 0.35)' : 'rgba(220, 220, 220, 0.35)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Small weathered craterlets around the landing site
  for (let i = 0; i < 12; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = size * (0.18 + rand() * 0.26);
    const cx = size / 2 + Math.cos(angle) * dist;
    const cy = size / 2 + Math.sin(angle) * dist;
    const cr = 14 + rand() * 28;

    const cGrad = dCtx.createRadialGradient(cx, cy, cr * 0.15, cx, cy, cr);
    cGrad.addColorStop(0.0, 'rgba(84, 38, 22, 0.42)');
    cGrad.addColorStop(0.7, 'rgba(132, 64, 36, 0.16)');
    cGrad.addColorStop(0.88, 'rgba(228, 152, 102, 0.32)');
    cGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    dCtx.fillStyle = cGrad;
    dCtx.beginPath();
    dCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    dCtx.fill();

    const bGrad = bCtx.createRadialGradient(cx, cy, cr * 0.15, cx, cy, cr);
    bGrad.addColorStop(0.0, 'rgba(30, 30, 30, 0.6)');
    bGrad.addColorStop(0.82, 'rgba(230, 230, 230, 0.5)');
    bGrad.addColorStop(1.0, 'rgba(128, 128, 128, 0.0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Twin Curiosity rover wheel tracks trailing behind center
  dCtx.save();
  bCtx.save();
  dCtx.translate(size / 2, size / 2);
  bCtx.translate(size / 2, size / 2);
  dCtx.rotate(-0.45);
  bCtx.rotate(-0.45);
  for (const offset of [-48, 48]) {
    dCtx.fillStyle = 'rgba(78, 34, 18, 0.42)';
    bCtx.fillStyle = 'rgba(42, 42, 42, 0.65)';
    for (let t = 28; t < 290; t += 14) {
      const fade = Math.max(0, 1 - t / 310);
      dCtx.globalAlpha = fade * 0.65;
      bCtx.globalAlpha = fade * 0.75;
      dCtx.fillRect(offset - 12, t, 24, 7);
      bCtx.fillRect(offset - 12, t, 24, 7);
    }
  }
  dCtx.restore();
  bCtx.restore();

  // Soft circular alpha edge fade so the close-up patch blends seamlessly into Mars's sphere
  dCtx.globalCompositeOperation = 'destination-in';
  const maskGrad = dCtx.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.49);
  maskGrad.addColorStop(0.0, 'rgba(255,255,255,1)');
  maskGrad.addColorStop(0.72, 'rgba(255,255,255,0.96)');
  maskGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  dCtx.fillStyle = maskGrad;
  dCtx.fillRect(0, 0, size, size);
  dCtx.globalCompositeOperation = 'source-over';

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

export function createMarsSurfaceDiorama(marsRadius: number): SurfaceDioramaHandle {
  // 1. Sparkling golden landing-site beacon visible from Mars orbit
  const sparkleTex = createSparkleTexture();
  const beaconMat = new THREE.SpriteMaterial({
    map: sparkleTex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beaconSprite = new THREE.Sprite(beaconMat);
  beaconSprite.position.set(0, 0.055, 0);
  beaconSprite.scale.setScalar(0.14);
  beaconSprite.userData.bodyId = 'curiosity';

  // 2. Detailed close-up Martian surface patch + scattered 3D boulders
  const terrainGroup = new THREE.Group();
  const patchRadius = 0.64;
  const radialSegs = 48;
  const ringSegs = 20;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const getReliefY = (x: number, z: number): number => {
    const r = Math.hypot(x, z);
    // Curve gently to hug Mars's sphere underneath while staying cleanly above it (zero z-fighting)
    const sphereDrop = marsRadius - Math.sqrt(Math.max(0.05, marsRadius * marsRadius - r * r));
    const padBlend = THREE.MathUtils.smoothstep(r, 0.13, 0.24);
    const relief =
      padBlend *
      (0.014 * Math.sin(x * 13.5 + z * 9.2) +
        0.01 * Math.cos(x * 21.0 - z * 16.4) +
        0.006 * Math.sin(r * 28.0));
    return 0.012 - sphereDrop * 0.9 + relief;
  };

  for (let ring = 0; ring <= ringSegs; ring++) {
    const rFrac = ring / ringSegs;
    const r = rFrac * patchRadius;
    for (let seg = 0; seg <= radialSegs; seg++) {
      const theta = (seg / radialSegs) * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = getReliefY(x, z);
      positions.push(x, y, z);
      uvs.push(0.5 + x / (patchRadius * 2), 0.5 + z / (patchRadius * 2));
    }
  }

  const stride = radialSegs + 1;
  for (let ring = 0; ring < ringSegs; ring++) {
    for (let seg = 0; seg < radialSegs; seg++) {
      const a = ring * stride + seg;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      // Front face points +Y (upward from Mars surface)
      indices.push(a, b, c, b, d, c);
    }
  }

  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  terrainGeo.setIndex(indices);
  terrainGeo.computeVertexNormals();

  const { map, bumpMap } = createMarsTerrainTextures();
  const terrainMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.022,
    roughness: 0.94,
    metalness: 0.04,
    transparent: true,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    emissive: new THREE.Color(0x2d140b),
    emissiveIntensity: 0.22,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.userData.bodyId = 'curiosity';
  terrainGroup.add(terrainMesh);

  // 22 craggy 3D Martian boulders scattered naturally around Curiosity
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const rx = rPos.getX(i);
    const ry = rPos.getY(i);
    const rz = rPos.getZ(i);
    const n = 1 + 0.24 * Math.sin(rx * 5.2 + ry * 3.7) * Math.cos(rz * 4.8);
    rPos.setXYZ(i, rx * n * 1.15, ry * n * 0.68, rz * n * 0.95);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x9c4e30,
    roughness: 0.95,
    metalness: 0.06,
    emissive: new THREE.Color(0x220f08),
    emissiveIntensity: 0.18,
  });

  const rockCount = 22;
  const rocksMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const dummy = new THREE.Object3D();
  const rockColor = new THREE.Color();
  let rockSeed = 9001;
  const nextRand = (): number => {
    rockSeed = (rockSeed * 1664525 + 1013904223) >>> 0;
    return rockSeed / 4294967296;
  };

  for (let i = 0; i < rockCount; i++) {
    const angle = (i / rockCount) * Math.PI * 2 + (nextRand() - 0.5) * 0.35;
    const dist = 0.17 + nextRand() * 0.31;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const s = 0.011 + Math.pow(nextRand(), 1.8) * 0.032;
    const y = getReliefY(x, z) + s * 0.32;

    dummy.position.set(x, y, z);
    dummy.rotation.set(nextRand() * Math.PI, nextRand() * Math.PI, nextRand() * Math.PI);
    dummy.scale.set(s * (0.8 + nextRand() * 0.6), s * (0.65 + nextRand() * 0.5), s * (0.8 + nextRand() * 0.6));
    dummy.updateMatrix();
    rocksMesh.setMatrixAt(i, dummy.matrix);

    const shade = 0.62 + nextRand() * 0.52;
    rockColor.setRGB(0.68 * shade, 0.36 * shade, 0.24 * shade);
    rocksMesh.setColorAt(i, rockColor);
  }
  rocksMesh.instanceMatrix.needsUpdate = true;
  if (rocksMesh.instanceColor) rocksMesh.instanceColor.needsUpdate = true;
  rocksMesh.userData.bodyId = 'curiosity';
  terrainGroup.add(rocksMesh);

  return {
    beaconSprite,
    terrainGroup,
    updateBeacon(elapsedTime: number) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.4);
      const scale = 0.11 + pulse * 0.065;
      beaconSprite.scale.setScalar(scale);
      beaconMat.opacity = 0.68 + pulse * 0.32;
    },
    dispose() {
      sparkleTex.dispose();
      beaconMat.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      map.dispose();
      bumpMap.dispose();
      rockGeo.dispose();
      rockMat.dispose();
    },
  };
}

export function createSpacecraftModel(
  kind: SpacecraftKind,
  visualRadius: number,
  bodyId?: CelestialBodyId,
  modelPath?: string,
): THREE.Group {
  let placeholder: THREE.Group;
  switch (kind) {
    case 'iss':
      placeholder = buildIssModel();
      break;
    case 'vostok1':
      placeholder = buildVostokPlaceholder();
      break;
    case 'hubble':
      placeholder = buildHubbleModel();
      break;
    case 'gps':
      placeholder = buildGpsModel();
      break;
    case 'jwst':
      placeholder = buildJwstModel();
      break;
    case 'curiosity':
      placeholder = buildCuriosityPlaceholder();
      break;
    case 'voyager1':
      placeholder = buildVoyagerModel();
      break;
  }

  placeholder.scale.setScalar(visualRadius);

  if (modelPath && bodyId) {
    const container = new THREE.Group();
    container.add(placeholder);
    const cfg = SPACECRAFT_GLB_CONFIG[kind] ?? { mult: 2.1 };
    attachGlbModel(container, placeholder, {
      bodyId,
      modelPath,
      targetMaxDim: visualRadius * cfg.mult,
      alignBottomToZero: cfg.alignBottom,
      preRotation: cfg.preRot,
      rotation: cfg.rot,
    });
    return container;
  }

  return placeholder;
}
