import * as THREE from 'three';
import { MILKY_WAY_TEXTURES, type TextureQuality } from '../data/solarSystemData';
import type { TextureLoaderSafe } from './TextureLoaderSafe';

export interface SkyboxHandle {
  group: THREE.Group;
  update: (elapsedTime: number) => void;
  setQuality: (quality: TextureQuality) => void;
  dispose: () => void;
}

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = color;
    vTwinkle = 0.78 + 0.22 * sin(uTime * 1.15 + aPhase);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    // Tuned for the 6.5x scaled sky dome so stars remain crisp pinpoints with bright 1st-mag jewels
    gl_PointSize = clamp(aSize * uPixelRatio * (5200.0 / -mvPosition.z), 1.35, 8.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    // Crisp bright pinpoint star core + delicate soft Airy halo (SpaceEngine style)
    float core = exp(-dist * 8.5);
    float halo = smoothstep(0.5, 0.06, dist) * 0.34;
    float alpha = clamp((core + halo) * vTwinkle, 0.0, 1.0);
    vec3 col = mix(vColor, vec3(1.0), core * 0.45);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Skybox Milky Way panorama: ESO/S. Brunier (eso0932a, CC BY 4.0) — 360° real sky mosaic,
 * native 4K/2K hybrid star-cleaned with crisp gossamer dust filaments, subtle real star-dust,
 * and SpaceEngine-balanced warm amber-gold grading.
 */
const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    // Un-mirror equirectangular U when viewing the sphere from inside (BackSide)
    vUv = vec2(1.0 - uv.x, uv.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uExposure;
  varying vec2 vUv;

  void main() {
    vec3 lin = texture2D(uMap, vUv).rgb * uExposure;
    gl_FragColor = vec4(lin, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createNebulaSpriteTexture(
  coreHex: string,
  midHex: string,
  outerHex: string,
  seed: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    // Layered off-center wispy gas puffs so each nebula looks organic, not a circular blob
    let s = seed;
    const rand = (): number => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    const drawPuff = (cx: number, cy: number, r: number, color: string, alpha: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `${color}${Math.round(alpha * 255)
        .toString(16)
        .padStart(2, '0')}`);
      grad.addColorStop(0.45, `${color}${Math.round(alpha * 110)
        .toString(16)
        .padStart(2, '0')}`);
      grad.addColorStop(1, `${color}00`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    };

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const ox = size * (0.36 + rand() * 0.28);
      const oy = size * (0.36 + rand() * 0.28);
      const r = size * (0.24 + rand() * 0.22);
      drawPuff(ox, oy, r, i < 3 ? outerHex : midHex, 0.22 + rand() * 0.14);
    }
    drawPuff(size * 0.5, size * 0.5, size * 0.22, coreHex, 0.45);
    drawPuff(size * 0.47, size * 0.52, size * 0.12, '#ffffff', 0.28);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyboxAndStars(
  loader: TextureLoaderSafe,
  isMobile: boolean,
  quality: TextureQuality = '2k',
): SkyboxHandle {
  const group = new THREE.Group();

  const galacticEuler = new THREE.Euler(
    THREE.MathUtils.degToRad(-12),
    Math.PI * 0.5,
    THREE.MathUtils.degToRad(60.2),
    'ZXY',
  );
  const galacticQuat = new THREE.Quaternion().setFromEuler(galacticEuler);

  // 1. Milky Way background sphere (ESO 360° panorama, tilted 60.2° relative to the ecliptic)
  const skyGeo = new THREE.SphereGeometry(900, 64, 48);
  const milkyWayTex = loader.load(MILKY_WAY_TEXTURES[quality], {
    srgb: true,
    fallbackColor: '#050814',
    accentColor: '#121b38',
  });
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: {
      uMap: { value: milkyWayTex },
      uExposure: { value: 0.72 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: true,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.rotation.copy(galacticEuler);
  skyMesh.renderOrder = -1000;
  skyMesh.frustumCulled = false;
  group.add(skyMesh);

  // 2. Subtle colorful deep-sky emission & reflection nebulae tucked along the Milky Way plane
  const nebulaDefs = [
    // Rose-crimson H-II emission nebulae (Carina / Lagoon / Rosette style)
    { lonDeg: -26, latDeg: -3.5, scale: 48, core: '#ff8cb8', mid: '#d93870', outer: '#6e193b', opacity: 0.42 },
    { lonDeg: 18, latDeg: 2.2, scale: 38, core: '#ff96ad', mid: '#c93c64', outer: '#5e1a30', opacity: 0.36 },
    { lonDeg: -72, latDeg: -11, scale: 42, core: '#e6a0ff', mid: '#8c48c9', outer: '#321c5e', opacity: 0.34 },
    // Cool sapphire reflection nebulae (Pleiades / Trifid blue wing style)
    { lonDeg: 52, latDeg: -5.0, scale: 44, core: '#9ed2ff', mid: '#4888e0', outer: '#1b356e', opacity: 0.34 },
    { lonDeg: 142, latDeg: 4.5, scale: 46, core: '#ffa2be', mid: '#cc3d68', outer: '#591a32', opacity: 0.35 },
    { lonDeg: -135, latDeg: 7.0, scale: 40, core: '#a8d4ff', mid: '#4c7ad6', outer: '#1a2f63', opacity: 0.3 },
  ];
  const nebulaTextures: THREE.CanvasTexture[] = [];
  const nebulaMaterials: THREE.SpriteMaterial[] = [];
  const tmpDir = new THREE.Vector3();

  nebulaDefs.forEach((n, idx) => {
    const tex = createNebulaSpriteTexture(n.core, n.mid, n.outer, 1337 + idx * 7919);
    nebulaTextures.push(tex);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: n.opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    nebulaMaterials.push(mat);
    const sprite = new THREE.Sprite(mat);
    const lonRad = THREE.MathUtils.degToRad(n.lonDeg);
    const latRad = THREE.MathUtils.degToRad(n.latDeg);
    // Galactic Center sits at local (+1, 0, 0) before galacticQuat transforms it to -Z
    tmpDir
      .set(
        Math.cos(latRad) * Math.cos(lonRad),
        Math.sin(latRad),
        Math.cos(latRad) * Math.sin(lonRad),
      )
      .applyQuaternion(galacticQuat)
      .multiplyScalar(875);
    sprite.position.copy(tmpDir);
    sprite.scale.set(n.scale, n.scale, 1);
    sprite.renderOrder = -995;
    sprite.frustumCulled = false;
    group.add(sprite);
  });

  // 3. Rich 3D spectral pinpoint starfield (65% full-sky + 35% concentrated along the Milky Way plane)
  const starCount = isMobile ? 4500 : 9000;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const phases = new Float32Array(starCount);

  const spectralPalette = [
    new THREE.Color('#9ec5ff'), // O/B blue-white
    new THREE.Color('#dbe9ff'), // B/A crisp blue-white
    new THREE.Color('#f7f9ff'), // A pure white
    new THREE.Color('#fff2d6'), // F/G pale gold
    new THREE.Color('#ffc48a'), // K/M warm amber-orange
  ];

  const galacticStarCount = Math.floor(starCount * 0.35);
  const starVec = new THREE.Vector3();

  for (let i = 0; i < starCount; i++) {
    const radius = 680 + Math.random() * 195;
    if (i < galacticStarCount) {
      // Concentrated Gaussian band along the tilted Milky Way plane
      const lon = Math.random() * Math.PI * 2;
      const g1 = (Math.random() + Math.random() + Math.random() - 1.5) * 0.32;
      const lat = THREE.MathUtils.clamp(g1, -1.1, 1.1);
      starVec
        .set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon))
        .applyQuaternion(galacticQuat)
        .multiplyScalar(radius);
    } else {
      // Uniform isotropic celestial sphere so deep black space sparkles naturally everywhere
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      starVec.set(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
      );
    }

    positions[i * 3] = starVec.x;
    positions[i * 3 + 1] = starVec.y;
    positions[i * 3 + 2] = starVec.z;

    const col = spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
    // Realistic astronomical magnitude distribution: many delicate dim stars + select bright jewels
    const mag = Math.pow(Math.random(), 2.8);
    const brightness = 0.42 + mag * 0.68;
    colors[i * 3] = col.r * brightness;
    colors[i * 3 + 1] = col.g * brightness;
    colors[i * 3 + 2] = col.b * brightness;

    sizes[i] = 1.45 + mag * 4.4;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  starsGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  starsGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const starsMat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
  });

  const starsPoints = new THREE.Points(starsGeo, starsMat);
  starsPoints.renderOrder = -990;
  starsPoints.frustumCulled = false;
  group.scale.setScalar(6.5);
  group.add(starsPoints);

  return {
    group,
    update(elapsedTime: number) {
      starsMat.uniforms.uTime.value = elapsedTime;
    },
    setQuality(nextQuality: TextureQuality) {
      skyMat.uniforms.uMap.value = loader.load(MILKY_WAY_TEXTURES[nextQuality], {
        srgb: true,
        fallbackColor: '#050814',
        accentColor: '#121b38',
      });
    },
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      starsGeo.dispose();
      starsMat.dispose();
      for (const tex of nebulaTextures) tex.dispose();
      for (const mat of nebulaMaterials) mat.dispose();
    },
  };
}
