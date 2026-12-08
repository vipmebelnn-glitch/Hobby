import * as THREE from 'three';
import {
  resolveTexturePath,
  type CelestialBodyData,
  type TextureQuality,
} from '../data/solarSystemData';
import type { TextureLoaderSafe } from './TextureLoaderSafe';

export interface SunHandle {
  group: THREE.Group;
  mesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  update: (elapsedTime: number, deltaTime: number, paused: boolean, simSpeed: number) => void;
  setQuality: (quality: TextureQuality) => void;
  dispose: () => void;
}

const SUN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalDir = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SUN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vec2 scrolledUv = vec2(vUv.x + uTime * 0.004, vUv.y);
    vec3 texColor = texture2D(uMap, scrolledUv).rgb;
    float ndotv = max(dot(normalize(vNormalDir), normalize(vViewDir)), 0.0);
    float limb = pow(1.0 - ndotv, 2.2);
    vec3 plasmaBoost = texColor * 1.28 + vec3(0.18, 0.06, 0.0) * (0.5 + 0.5 * sin(uTime * 1.4));
    vec3 coronaEdge = vec3(1.0, 0.62, 0.18) * limb * 0.65;
    gl_FragColor = vec4(plasmaBoost + coronaEdge, 1.0);
  }
`;

function createRadialGlowTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createSunSystem(
  sunData: CelestialBodyData,
  loader: TextureLoaderSafe,
  quality: TextureQuality = '2k',
): SunHandle {
  const group = new THREE.Group();

  const loadSunTex = (q: TextureQuality): THREE.Texture => {
    const tex = loader.load(resolveTexturePath(sunData.texture, sunData.hdTexture, q), {
      srgb: true,
      fallbackColor: '#ff7b00',
      accentColor: '#ffd166',
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  };

  const sunTex = loadSunTex(quality);

  const geo = new THREE.SphereGeometry(sunData.visualRadius, 64, 64);
  const mat = new THREE.ShaderMaterial({
    vertexShader: SUN_VERTEX_SHADER,
    fragmentShader: SUN_FRAGMENT_SHADER,
    uniforms: {
      uMap: { value: sunTex },
      uTime: { value: 0 },
    },
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = THREE.MathUtils.degToRad(sunData.axialTiltDeg);
  mesh.userData.bodyId = sunData.id;
  group.add(mesh);

  // Hit sphere slightly larger than visible photosphere for easy clicking
  const hitGeo = new THREE.SphereGeometry(sunData.visualRadius * 1.15, 24, 24);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.userData.bodyId = sunData.id;
  group.add(hitMesh);

  // Layered additive corona sprites
  const innerGlowTex = createRadialGlowTexture([
    [0.0, 'rgba(255, 248, 220, 0.95)'],
    [0.24, 'rgba(255, 195, 90, 0.55)'],
    [0.55, 'rgba(255, 120, 30, 0.16)'],
    [1.0, 'rgba(255, 90, 10, 0.0)'],
  ]);
  const outerGlowTex = createRadialGlowTexture([
    [0.0, 'rgba(255, 180, 75, 0.32)'],
    [0.4, 'rgba(255, 120, 40, 0.11)'],
    [0.75, 'rgba(180, 70, 25, 0.03)'],
    [1.0, 'rgba(0, 0, 0, 0.0)'],
  ]);

  const innerSpriteMat = new THREE.SpriteMaterial({
    map: innerGlowTex,
    color: 0xffd28a,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerSprite = new THREE.Sprite(innerSpriteMat);
  innerSprite.scale.setScalar(sunData.visualRadius * 3.1);
  group.add(innerSprite);

  const outerSpriteMat = new THREE.SpriteMaterial({
    map: outerGlowTex,
    color: 0xff9a44,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerSprite = new THREE.Sprite(outerSpriteMat);
  outerSprite.scale.setScalar(sunData.visualRadius * 5.2);
  group.add(outerSprite);

  // Lighting for the entire Solar System
  const pointLight = new THREE.PointLight(0xfff5e4, 2.85, 0, 0);
  pointLight.position.set(0, 0, 0);
  group.add(pointLight);

  const ambientLight = new THREE.AmbientLight(0x283454, 0.48);
  group.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0x3e5285, 0x0a0e1b, 0.25);
  group.add(hemiLight);

  return {
    group,
    mesh,
    hitMesh,
    update(elapsedTime, deltaTime, paused, simSpeed) {
      mat.uniforms.uTime.value = elapsedTime;
      const pulse = 1 + Math.sin(elapsedTime * 1.1) * 0.025;
      innerSprite.scale.setScalar(sunData.visualRadius * 3.1 * pulse);
      outerSprite.scale.setScalar(sunData.visualRadius * 5.2 * (1 + Math.cos(elapsedTime * 0.7) * 0.03));

      if (!paused) {
        mesh.rotation.y += sunData.rotationSpeed * simSpeed * deltaTime;
      }
    },
    setQuality(nextQuality: TextureQuality) {
      mat.uniforms.uMap.value = loadSunTex(nextQuality);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      hitGeo.dispose();
      hitMat.dispose();
      innerGlowTex.dispose();
      outerGlowTex.dispose();
      innerSpriteMat.dispose();
      outerSpriteMat.dispose();
    },
  };
}
