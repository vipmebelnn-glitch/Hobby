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
    vTwinkle = 0.68 + 0.32 * sin(uTime * 0.9 + aPhase);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (2470.0 / -mvPosition.z), 1.0, 9.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float alpha = smoothstep(0.5, 0.04, dist) * vTwinkle;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

/**
 * Skybox Milky Way panorama: ESO/S. Brunier (eso0932a, CC BY 4.0) — 360° real sky mosaic.
 * Rendered with a dedicated linear-space sky shader so the Galactic Center, dark dust rifts,
 * and Magellanic Clouds shine vividly without washing out deep-space black or constellations.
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
    vec3 lin = texture2D(uMap, vUv).rgb;
    // Gently remove sensor dark-floor so intergalactic space stays velvety black
    lin = max(lin - vec3(0.0014), vec3(0.0));
    // Subtle midtone lift so warm golden dust clouds & dark rifts pop like a planetarium dome
    vec3 graded = pow(lin, vec3(0.91)) * uExposure;
    // Warm amber-gold Galactic balance without crushing cool blue nebulae / Magellanic Clouds
    graded *= vec3(1.12, 1.03, 0.94);
    gl_FragColor = vec4(graded, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createSkyboxAndStars(
  loader: TextureLoaderSafe,
  isMobile: boolean,
  quality: TextureQuality = '2k',
): SkyboxHandle {
  const group = new THREE.Group();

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
      uExposure: { value: 1.85 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: true,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  // Orient Galactic Center (u=0.5) toward -Z behind the Solar System and tilt 60.2° diagonally
  skyMesh.rotation.order = 'ZXY';
  skyMesh.rotation.set(
    THREE.MathUtils.degToRad(-12),
    Math.PI * 0.5,
    THREE.MathUtils.degToRad(60.2),
  );
  skyMesh.renderOrder = -1000;
  skyMesh.frustumCulled = false;
  group.add(skyMesh);

  // 2. 3D spectral twinkling starfield
  const starCount = isMobile ? 2200 : 4000;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const phases = new Float32Array(starCount);

  const spectralPalette = [
    new THREE.Color('#b6d4ff'), // O/B blue-white
    new THREE.Color('#eef4ff'), // A white
    new THREE.Color('#fff4dc'), // G pale gold
    new THREE.Color('#ffd3a6'), // K warm amber
  ];

  for (let i = 0; i < starCount; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const radius = 660 + Math.random() * 210;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);

    const col = spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
    const brightness = 0.65 + Math.random() * 0.35;
    colors[i * 3] = col.r * brightness;
    colors[i * 3 + 1] = col.g * brightness;
    colors[i * 3 + 2] = col.b * brightness;

    sizes[i] = 1.1 + Math.pow(Math.random(), 2.4) * 3.8;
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
    },
  };
}
