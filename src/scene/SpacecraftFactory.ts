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
  // 24584_Curiosity_static.glb is native Y-up; keep sleek (~0.020u) so the Martian canyon towers over it
  curiosity: { mult: 0.18, alignBottom: true, rot: [0, 0.55, 0] },
  voyager1: { mult: 2.3, rot: [0.28, -0.35, 0.16] },
};

export interface SurfaceDioramaHandle {
  beaconSprite: THREE.Sprite;
  terrainGroup: THREE.Group;
  canyonLight: THREE.PointLight;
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

export function createMarsSurfaceDiorama(_marsRadius: number): SurfaceDioramaHandle {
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
  beaconSprite.position.set(0, 0.028, 0);
  beaconSprite.scale.setScalar(0.14);
  beaconSprite.userData.bodyId = 'curiosity';

  // 2. Real 3D Martian Canyon Landscape (mars_landscape.glb) + warm canyon sun fill light
  const terrainGroup = new THREE.Group();

  // Warm local Martian sunlight illuminating the canyon walls & rover during close-up view
  const canyonLight = new THREE.PointLight(0xffdfc2, 1.9, 2.2, 0.4);
  canyonLight.position.set(0.32, 0.42, 0.36);
  canyonLight.visible = false;
  terrainGroup.add(canyonLight);

  // Soft feathered radial contact shadow directly beneath Curiosity's 6 wheels (zero hard polygon edge)
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d');
  if (shCtx) {
    const g = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0.0, 'rgba(18, 7, 3, 0.55)');
    g.addColorStop(0.55, 'rgba(18, 7, 3, 0.22)');
    g.addColorStop(1.0, 'rgba(18, 7, 3, 0.0)');
    shCtx.fillStyle = g;
    shCtx.fillRect(0, 0, 128, 128);
  }
  const shadowTex = new THREE.CanvasTexture(shCanvas);
  const shadowGeo = new THREE.PlaneGeometry(0.028, 0.028);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.set(0, 0.0004, 0);
  terrainGroup.add(shadowMesh);

  let loadedLandscape: THREE.Object3D | null = null;

  sharedGltfLoader.load(
    './models/mars_landscape.glb',
    (gltf) => {
      const root = gltf.scene;
      // Remove any embedded GLB cameras/lights so they don't interfere with scene lighting
      const extrasToRemove: THREE.Object3D[] = [];
      root.traverse((child) => {
        if (child instanceof THREE.Camera || child instanceof THREE.Light) {
          extrasToRemove.push(child);
        }
      });
      for (const extra of extrasToRemove) {
        extra.parent?.remove(extra);
      }

      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxXZ = Math.max(size.x, size.z, 0.001);

      // Scale canyon to ~1.05u wide (~53x wider than Curiosity: crisp 2K ground texture + huge towering mountains)
      const targetWidth = 1.05;
      const scale = targetWidth / maxXZ;

      const wrapper = new THREE.Group();
      wrapper.add(root);
      wrapper.scale.setScalar(scale);

      // Align open sunlit mid-valley floor (uX=-0.154, uZ=+0.229 -> X=-820, Z=+1220) right under Curiosity (0, 0)
      // At azimuth 330 deg (dx=-0.50, dz=+0.87) the ground slopes cleanly down behind the camera while +425..960u cliffs tower ahead!
      const valleyOffsetX = center.x + size.x * -0.154;
      const valleyOffsetZ = center.z + size.z * 0.229;
      root.position.set(-valleyOffsetX, -box.min.y, -valleyOffsetZ);
      wrapper.updateMatrixWorld(true);

      // Raycast across Curiosity's 6-wheel footprint and seat the canyon floor cleanly at y = 0 right beneath the wheels
      const probeOffsets: Array<[number, number]> = [
        [0, 0],
        [-0.007, -0.007],
        [0.007, -0.007],
        [-0.007, 0.007],
        [0.007, 0.007],
      ];
      let highestY = -Infinity;
      const raycaster = new THREE.Raycaster();
      for (const [px, pz] of probeOffsets) {
        raycaster.set(new THREE.Vector3(px, 2.0, pz), new THREE.Vector3(0, -1, 0));
        const hits = raycaster.intersectObject(wrapper, true);
        if (hits.length > 0 && hits[0].point.y > highestY) {
          highestY = hits[0].point.y;
        }
      }
      if (Number.isFinite(highestY)) {
        wrapper.position.y -= highestY + 0.0003;
      }

      wrapper.traverse((child) => {
        child.userData.bodyId = 'curiosity';
        if (child instanceof THREE.Mesh) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const mat of mats) {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.roughness = Math.max(mat.roughness, 0.88);
              mat.metalness = Math.min(mat.metalness, 0.08);
              mat.emissive.setHex(0x241008);
              mat.emissiveIntensity = 0.24;
              mat.needsUpdate = true;
            }
          }
        }
      });

      loadedLandscape = wrapper;
      terrainGroup.add(wrapper);
    },
    undefined,
    () => {
      // Ignore load error; fallback cleanly to Mars globe
    },
  );

  return {
    beaconSprite,
    terrainGroup,
    canyonLight,
    updateBeacon(elapsedTime: number) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.4);
      const scale = 0.11 + pulse * 0.065;
      beaconSprite.scale.setScalar(scale);
      beaconMat.opacity = 0.68 + pulse * 0.32;
    },
    dispose() {
      sparkleTex.dispose();
      beaconMat.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      if (loadedLandscape) {
        loadedLandscape.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const mat of mats) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.map?.dispose();
                mat.normalMap?.dispose();
                mat.roughnessMap?.dispose();
                mat.metalnessMap?.dispose();
              }
              mat.dispose();
            }
          }
        });
      }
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
