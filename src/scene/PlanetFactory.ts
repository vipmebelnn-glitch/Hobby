import * as THREE from 'three';
import {
  ASTEROID_BELT,
  resolveTexturePath,
  type CelestialBodyData,
  type CelestialBodyId,
  type RingConfig,
  type TextureQuality,
} from '../data/solarSystemData';
import { createProceduralBodyTexture } from './ProceduralTextures';
import { attachGlbModel, createSpacecraftModel } from './SpacecraftFactory';
import type { TextureLoaderSafe } from './TextureLoaderSafe';

export interface PlanetInstance {
  data: CelestialBodyData;
  orbitInclinationGroup: THREE.Group;
  orbitPivot: THREE.Group;
  /** Positioned at the planet's orbital location (without axial tilt) */
  positionGroup: THREE.Group;
  /** Tilted by axialTiltDeg (holds surface, clouds, rings) */
  axialGroup: THREE.Group;
  mesh: THREE.Object3D;
  cloudsMesh?: THREE.Mesh;
  atmosphereMesh?: THREE.Mesh;
  ringMesh?: THREE.Mesh;
  orbitLine?: THREE.LineLoop;
  orbitMaterial?: THREE.LineBasicMaterial;
  hitMesh: THREE.Mesh;
  orbitAngle: number;
  worldPos: THREE.Vector3;
  prevWorldPos: THREE.Vector3;
}

const EARTH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying vec3 vWorldBitangent;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;

    vec3 objN = normalize(normal);
    vec3 rawT = vec3(objN.z, 0.0, -objN.x);
    float lenT = length(rawT);
    vec3 objT = lenT > 0.0001 ? rawT / lenT : vec3(1.0, 0.0, 0.0);
    vec3 objB = normalize(cross(objN, objT));

    mat3 worldMat = mat3(modelMatrix);
    vWorldNormal = normalize(worldMat * objN);
    vWorldTangent = normalize(worldMat * objT);
    vWorldBitangent = normalize(worldMat * objB);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const EARTH_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uNormalMap;
  uniform sampler2D uSpecularMap;
  uniform vec3 uSunPos;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldTangent;
  varying vec3 vWorldBitangent;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 T = normalize(vWorldTangent);
    vec3 B = normalize(vWorldBitangent);
    vec3 L = normalize(uSunPos - vWorldPos);
    vec3 V = normalize(cameraPosition - vWorldPos);

    vec3 mapN = texture2D(uNormalMap, vUv).rgb * 2.0 - 1.0;
    mapN.xy *= 0.65;
    vec3 bumpedN = normalize(T * mapN.x + B * mapN.y + N * max(mapN.z, 0.001));

    float ndotl = dot(N, L);
    float bumpedNdotL = dot(bumpedN, L);
    float dayFactor = smoothstep(-0.18, 0.24, ndotl);

    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightLights = texture2D(uNightMap, vUv).rgb;
    float oceanMask = texture2D(uSpecularMap, vUv).r;

    // Diffuse lighting with mountain relief on day hemisphere
    float diffuse = max(bumpedNdotL, 0.0) * 1.16 + 0.13;
    vec3 litDay = dayColor * diffuse;

    // Specular sun glint restricted to oceans & seas via specular map
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(bumpedN, H), 0.0), 42.0) * 0.34 * oceanMask * smoothstep(0.0, 0.35, ndotl);
    litDay += vec3(0.78, 0.9, 1.0) * spec;

    // Warm city lights on the night hemisphere + gentle ambient earthshine
    vec3 litNight = dayColor * 0.07 + nightLights * vec3(1.15, 0.96, 0.72) * 1.15;

    // Twilight rim tint right along the terminator
    float twilight = exp(-pow(ndotl * 6.0, 2.0)) * 0.12;
    vec3 twilightTint = vec3(0.95, 0.45, 0.2) * twilight;

    vec3 color = mix(litNight, litDay, dayFactor) + twilightTint;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uPower;
  uniform vec3 uSunPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunPos - vWorldPos);
    float rim = 1.0 - max(dot(N, V), 0.0);
    // Glow cleanly on the sunlit horizon and twilight terminator, fading into darkness on the night side
    float sunFactor = smoothstep(-0.28, 0.35, dot(N, L));
    float glow = pow(rim, uPower) * uIntensity * (0.04 + 0.96 * sunFactor);
    gl_FragColor = vec4(uColor, clamp(glow, 0.0, 0.65));
  }
`;

function createRadialRingGeometry(innerRadius: number, outerRadius: number): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, 128, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const span = outerRadius - innerRadius;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const u = span > 0 ? THREE.MathUtils.clamp((r - innerRadius) / span, 0, 1) : 0.5;
    uv.setXY(i, u, 0.5);
  }

  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createProceduralRingTexture(baseColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0.0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.15, `${baseColor}55`);
    grad.addColorStop(0.35, `${baseColor}aa`);
    grad.addColorStop(0.55, `${baseColor}22`);
    grad.addColorStop(0.75, `${baseColor}cc`);
    grad.addColorStop(0.92, `${baseColor}66`);
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 16);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createOrbitLine(
  orbitRadius: number,
  accentColor: string,
): { line: THREE.LineLoop; material: THREE.LineBasicMaterial } {
  const segments = 360;
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * orbitRadius, 0, Math.sin(angle) * orbitRadius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color('#6b82b8'),
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  material.userData.accentColor = new THREE.Color(accentColor);
  material.userData.defaultColor = new THREE.Color('#6b82b8');
  const line = new THREE.LineLoop(geo, material);
  return { line, material };
}

function createAtmosphereMesh(
  radius: number,
  colorHex: string,
  shellScale = 1.018,
  intensity = 0.28,
  power = 4.2,
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius * shellScale, 56, 56);
  const mat = new THREE.ShaderMaterial({
    vertexShader: ATMOSPHERE_VERTEX_SHADER,
    fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
      uPower: { value: power },
      uSunPos: { value: new THREE.Vector3(0, 0, 0) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(geo, mat);
}

function createRingMesh(
  ring: RingConfig,
  loader: TextureLoaderSafe,
  quality: TextureQuality,
): THREE.Mesh {
  const geo = createRadialRingGeometry(ring.innerRadius, ring.outerRadius);
  const ringTexPath = ring.texture
    ? resolveTexturePath(ring.texture, ring.hdTexture, quality)
    : undefined;
  const tex = ringTexPath
    ? loader.load(ringTexPath, {
        srgb: true,
        fallbackColor: '#d8c29d',
        accentColor: '#9e8867',
      })
    : createProceduralRingTexture(ring.color ?? '#9de3ee');

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: ring.opacity,
    roughness: 0.85,
    metalness: 0.05,
    depthWrite: false,
  });

  return new THREE.Mesh(geo, mat);
}

export function createPlanetInstance(
  data: CelestialBodyData,
  loader: TextureLoaderSafe,
  quality: TextureQuality = '2k',
): PlanetInstance {
  const orbitInclinationGroup = new THREE.Group();
  orbitInclinationGroup.rotation.z = THREE.MathUtils.degToRad(data.orbitInclinationDeg);

  const orbitPivot = new THREE.Group();
  orbitPivot.rotation.y = data.initialAngle;
  orbitInclinationGroup.add(orbitPivot);

  const positionGroup = new THREE.Group();
  positionGroup.position.set(data.orbitRadius, 0, 0);
  orbitPivot.add(positionGroup);

  const axialGroup = new THREE.Group();
  axialGroup.rotation.z = THREE.MathUtils.degToRad(data.axialTiltDeg);
  positionGroup.add(axialGroup);

  let mesh: THREE.Object3D;
  if (data.spacecraftKind) {
    const spacecraft = createSpacecraftModel(
      data.spacecraftKind,
      data.visualRadius,
      data.id,
      data.modelPath,
    );
    spacecraft.userData.bodyId = data.id;
    spacecraft.traverse((child) => {
      child.userData.bodyId = data.id;
    });
    mesh = spacecraft;
    axialGroup.add(mesh);
  } else {
    const segments = data.visualRadius >= 2.0 ? 64 : 48;
    const sphereGeo = new THREE.SphereGeometry(data.visualRadius, segments, segments);
    if (data.id === 'phobos' || data.id === 'deimos') {
      const pos = sphereGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const bulge =
          1 +
          0.16 * Math.sin(vx * 24 + vy * 17) +
          0.12 * Math.cos(vz * 21 - vx * 14);
        pos.setXYZ(i, vx * bulge * 1.24, vy * bulge * 0.84, vz * bulge * 0.96);
      }
      sphereGeo.computeVertexNormals();
    }
    const mainTex = data.proceduralKind
      ? createProceduralBodyTexture(data.proceduralKind)
      : loader.load(resolveTexturePath(data.texture, data.hdTexture, quality), {
          srgb: true,
          fallbackColor: data.fallbackColor,
          accentColor: data.accentColor,
        });

    let meshMat: THREE.Material;
    if (data.id === 'earth' && data.nightTexture) {
      const nightTex = loader.load(
        resolveTexturePath(data.nightTexture, data.hdNightTexture, quality),
        {
          srgb: true,
          fallbackColor: '#091022',
          accentColor: '#ffcc66',
        },
      );
      const normalTex = data.normalTexture
        ? loader.load(data.normalTexture, {
            srgb: false,
            fallbackColor: '#8080ff',
            accentColor: '#8080ff',
          })
        : loader.createFallbackTexture('#8080ff', '#8080ff', false);
      const specularTex = data.specularTexture
        ? loader.load(data.specularTexture, {
            srgb: false,
            fallbackColor: '#444444',
            accentColor: '#888888',
          })
        : loader.createFallbackTexture('#555555', '#555555', false);

      meshMat = new THREE.ShaderMaterial({
        vertexShader: EARTH_VERTEX_SHADER,
        fragmentShader: EARTH_FRAGMENT_SHADER,
        uniforms: {
          uDayMap: { value: mainTex },
          uNightMap: { value: nightTex },
          uNormalMap: { value: normalTex },
          uSpecularMap: { value: specularTex },
          uSunPos: { value: new THREE.Vector3(0, 0, 0) },
        },
      });
    } else {
      meshMat = new THREE.MeshStandardMaterial({
        map: mainTex,
        roughness: data.id === 'mercury' || data.id === 'moon' || data.id === 'mars' ? 0.92 : 0.78,
        metalness: 0.04,
      });
    }

    const sphereMesh = new THREE.Mesh(sphereGeo, meshMat);
    sphereMesh.userData.bodyId = data.id;

    if (data.modelPath) {
      const container = new THREE.Group();
      container.userData.bodyId = data.id;
      container.add(sphereMesh);
      attachGlbModel(container, sphereMesh, {
        bodyId: data.id,
        modelPath: data.modelPath,
        targetMaxDim: data.visualRadius * 2.15,
        isRockyBody: true,
      });
      mesh = container;
    } else {
      mesh = sphereMesh;
    }
    axialGroup.add(mesh);
  }

  // Clouds layer (Earth)
  let cloudsMesh: THREE.Mesh | undefined;
  if (data.cloudsTexture) {
    const cloudsTex = loader.load(
      resolveTexturePath(data.cloudsTexture, data.hdCloudsTexture, quality),
      {
        srgb: true,
        fallbackColor: '#ffffff',
        accentColor: '#dbeafe',
      },
    );
    const cloudsGeo = new THREE.SphereGeometry(data.visualRadius * 1.005, 56, 56);
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsTex,
      alphaMap: cloudsTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      roughness: 0.95,
    });
    cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    axialGroup.add(cloudsMesh);
  }

  // Thick atmospheric cloud envelope (Venus)
  if (data.atmosphereTexture) {
    const atmoTex = loader.load(
      resolveTexturePath(data.atmosphereTexture, data.hdAtmosphereTexture, quality),
      {
        srgb: true,
        fallbackColor: '#e8c48d',
        accentColor: '#f5dfb8',
      },
    );
    const atmoGeo = new THREE.SphereGeometry(data.visualRadius * 1.01, 48, 48);
    const atmoMat = new THREE.MeshStandardMaterial({
      map: atmoTex,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      roughness: 0.85,
    });
    cloudsMesh = new THREE.Mesh(atmoGeo, atmoMat);
    axialGroup.add(cloudsMesh);
  }

  // Fresnel atmosphere halo (only worlds with a true visible atmospheric envelope)
  let atmosphereMesh: THREE.Mesh | undefined;
  if (data.atmosphereColor) {
    if (data.id === 'earth') {
      // Razor-thin realistic horizon glow (~4x thinner than legacy 1.045 shell)
      atmosphereMesh = createAtmosphereMesh(data.visualRadius, data.atmosphereColor, 1.011, 0.44, 4.8);
    } else if (data.id === 'venus') {
      atmosphereMesh = createAtmosphereMesh(data.visualRadius, data.atmosphereColor, 1.018, 0.24, 4.0);
    } else {
      atmosphereMesh = createAtmosphereMesh(data.visualRadius, data.atmosphereColor, 1.018, 0.26, 4.0);
    }
    axialGroup.add(atmosphereMesh);
  }

  // Planetary rings (Saturn, Uranus)
  let ringMesh: THREE.Mesh | undefined;
  if (data.ring) {
    ringMesh = createRingMesh(data.ring, loader, quality);
    axialGroup.add(ringMesh);
  }

  // Orbit line
  let orbitLine: THREE.LineLoop | undefined;
  let orbitMaterial: THREE.LineBasicMaterial | undefined;
  if (data.orbitRadius > 0) {
    const created = createOrbitLine(data.orbitRadius, data.accentColor);
    orbitLine = created.line;
    orbitMaterial = created.material;
    if (data.isArtificial) {
      orbitMaterial.opacity = 0.11;
    } else if (data.parentId) {
      orbitMaterial.opacity = 0.16;
    }
    orbitInclinationGroup.add(orbitLine);
  }

  // Generous invisible touch/click target for smaller bodies without overlapping siblings
  let hitRadius = Math.max(data.visualRadius * 1.45, 2.2);
  if (data.id === 'voyager1') hitRadius = 1.6;
  else if (data.id === 'vostok1') hitRadius = 0.16;
  else if (data.id === 'curiosity') hitRadius = 0.22;
  else if (data.id === 'asteroid') hitRadius = 1.45;
  else if (data.isArtificial) hitRadius = Math.max(data.visualRadius * 2.2, 0.24);
  else if (data.id === 'phobos') hitRadius = 0.34;
  else if (data.id === 'deimos') hitRadius = 0.28;
  else if (data.id === 'moon') hitRadius = 0.95;
  else if (data.id === 'io' || data.id === 'europa' || data.id === 'ganymede' || data.id === 'callisto') {
    hitRadius = 0.55;
  } else if (data.id === 'titan') hitRadius = 0.95;
  else if (data.id === 'mars') hitRadius = 1.55;
  else if (data.id === 'earth') hitRadius = 1.72;
  else if (data.id === 'pluto') hitRadius = 1.8;

  const hitGeo = new THREE.SphereGeometry(hitRadius, 16, 16);
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.userData.bodyId = data.id;
  positionGroup.add(hitMesh);

  const worldPos = new THREE.Vector3();
  positionGroup.getWorldPosition(worldPos);

  return {
    data,
    orbitInclinationGroup,
    orbitPivot,
    positionGroup,
    axialGroup,
    mesh,
    cloudsMesh,
    atmosphereMesh,
    ringMesh,
    orbitLine,
    orbitMaterial,
    hitMesh,
    orbitAngle: data.initialAngle,
    worldPos: worldPos.clone(),
    prevWorldPos: worldPos.clone(),
  };
}

export interface AsteroidBeltHandle {
  mesh: THREE.InstancedMesh;
  setBounds: (innerRadius: number, outerRadius: number) => void;
  update: (deltaTime: number, paused: boolean, simSpeed: number) => void;
  dispose: () => void;
}

export function createAsteroidBelt(isMobile: boolean): AsteroidBeltHandle {
  const count = isMobile ? Math.floor(ASTEROID_BELT.count * 0.6) : ASTEROID_BELT.count;
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x8b8378,
    roughness: 0.94,
    metalness: 0.08,
  });

  const instanced = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const angles = new Float32Array(count);
  const rNorms = new Float32Array(count);
  const ys = new Float32Array(count);
  const rotX = new Float32Array(count);
  const rotY = new Float32Array(count);
  const rotZ = new Float32Array(count);
  const scaleX = new Float32Array(count);
  const scaleY = new Float32Array(count);
  const scaleZ = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    angles[i] = Math.random() * Math.PI * 2;
    rNorms[i] = Math.random();
    ys[i] = (Math.random() - 0.5) * ASTEROID_BELT.verticalSpread * 2;
    rotX[i] = Math.random() * Math.PI;
    rotY[i] = Math.random() * Math.PI;
    rotZ[i] = Math.random() * Math.PI;

    const scale = 0.055 + Math.pow(Math.random(), 2.2) * 0.19;
    scaleX[i] = scale * (0.7 + Math.random() * 0.6);
    scaleY[i] = scale * (0.6 + Math.random() * 0.5);
    scaleZ[i] = scale * (0.7 + Math.random() * 0.6);

    const shade = 0.55 + Math.random() * 0.45;
    color.setRGB(0.62 * shade, 0.58 * shade, 0.53 * shade);
    instanced.setColorAt(i, color);
  }

  const applyBounds = (innerRadius: number, outerRadius: number): void => {
    const span = outerRadius - innerRadius;
    for (let i = 0; i < count; i++) {
      const radius = innerRadius + rNorms[i] * span;
      dummy.position.set(Math.cos(angles[i]) * radius, ys[i], Math.sin(angles[i]) * radius);
      dummy.rotation.set(rotX[i], rotY[i], rotZ[i]);
      dummy.scale.set(scaleX[i], scaleY[i], scaleZ[i]);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }
    instanced.instanceMatrix.needsUpdate = true;
    instanced.computeBoundingSphere();
  };

  applyBounds(ASTEROID_BELT.innerRadius, ASTEROID_BELT.outerRadius);
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

  return {
    mesh: instanced,
    setBounds: applyBounds,
    update(deltaTime, paused, simSpeed) {
      if (!paused) {
        instanced.rotation.y += 0.03 * simSpeed * deltaTime;
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function disposePlanetInstance(instance: PlanetInstance): void {
  instance.mesh.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (mat instanceof THREE.MeshStandardMaterial) {
          for (const tex of [
            mat.map,
            mat.normalMap,
            mat.aoMap,
            mat.roughnessMap,
            mat.metalnessMap,
            mat.emissiveMap,
          ]) {
            if (tex && !tex.userData?.shared) {
              tex.dispose();
            }
          }
        }
        mat.dispose();
      }
    }
  });
  instance.hitMesh.geometry.dispose();
  (instance.hitMesh.material as THREE.Material).dispose();
  if (instance.cloudsMesh) {
    instance.cloudsMesh.geometry.dispose();
    (instance.cloudsMesh.material as THREE.Material).dispose();
  }
  if (instance.atmosphereMesh) {
    instance.atmosphereMesh.geometry.dispose();
    (instance.atmosphereMesh.material as THREE.Material).dispose();
  }
  if (instance.ringMesh) {
    instance.ringMesh.geometry.dispose();
    (instance.ringMesh.material as THREE.Material).dispose();
  }
  if (instance.orbitLine) {
    instance.orbitLine.geometry.dispose();
    instance.orbitMaterial?.dispose();
  }
}

export function setOrbitHighlight(
  instance: PlanetInstance,
  isSelected: boolean,
  isHovered: boolean,
): void {
  if (!instance.orbitMaterial) return;
  const accent = instance.orbitMaterial.userData.accentColor as THREE.Color;
  const def = instance.orbitMaterial.userData.defaultColor as THREE.Color;

  if (isSelected) {
    instance.orbitMaterial.color.copy(accent);
    instance.orbitMaterial.opacity = 0.8;
  } else if (isHovered) {
    instance.orbitMaterial.color.copy(accent);
    instance.orbitMaterial.opacity = 0.48;
  } else {
    instance.orbitMaterial.color.copy(def);
    instance.orbitMaterial.opacity = instance.data.isArtificial
      ? 0.11
      : instance.data.parentId
        ? 0.16
        : 0.22;
  }
}

export function applyPlanetQuality(
  instance: PlanetInstance,
  loader: TextureLoaderSafe,
  quality: TextureQuality,
): void {
  const { data } = instance;
  if (data.proceduralKind || data.spacecraftKind || data.modelPath) return;
  if (!(instance.mesh instanceof THREE.Mesh)) return;

  const mainTex = loader.load(resolveTexturePath(data.texture, data.hdTexture, quality), {
    srgb: true,
    fallbackColor: data.fallbackColor,
    accentColor: data.accentColor,
  });

  if (data.id === 'earth' && data.nightTexture) {
    const shaderMat = instance.mesh.material as THREE.ShaderMaterial;
    const nightTex = loader.load(
      resolveTexturePath(data.nightTexture, data.hdNightTexture, quality),
      {
        srgb: true,
        fallbackColor: '#091022',
        accentColor: '#ffcc66',
      },
    );
    shaderMat.uniforms.uDayMap.value = mainTex;
    shaderMat.uniforms.uNightMap.value = nightTex;
  } else {
    const stdMat = instance.mesh.material as THREE.MeshStandardMaterial;
    stdMat.map = mainTex;
    stdMat.needsUpdate = true;
  }

  if (instance.cloudsMesh && data.cloudsTexture) {
    const cloudsTex = loader.load(
      resolveTexturePath(data.cloudsTexture, data.hdCloudsTexture, quality),
      {
        srgb: true,
        fallbackColor: '#ffffff',
        accentColor: '#dbeafe',
      },
    );
    const cloudsMat = instance.cloudsMesh.material as THREE.MeshStandardMaterial;
    cloudsMat.map = cloudsTex;
    cloudsMat.alphaMap = cloudsTex;
    cloudsMat.needsUpdate = true;
  }

  if (instance.cloudsMesh && data.atmosphereTexture) {
    const atmoTex = loader.load(
      resolveTexturePath(data.atmosphereTexture, data.hdAtmosphereTexture, quality),
      {
        srgb: true,
        fallbackColor: '#e8c48d',
        accentColor: '#f5dfb8',
      },
    );
    const atmoMat = instance.cloudsMesh.material as THREE.MeshStandardMaterial;
    atmoMat.map = atmoTex;
    atmoMat.needsUpdate = true;
  }

  if (instance.ringMesh && data.ring?.texture) {
    const ringTex = loader.load(
      resolveTexturePath(data.ring.texture, data.ring.hdTexture, quality),
      {
        srgb: true,
        fallbackColor: '#d8c29d',
        accentColor: '#9e8867',
      },
    );
    const ringMat = instance.ringMesh.material as THREE.MeshStandardMaterial;
    ringMat.map = ringTex;
    ringMat.needsUpdate = true;
  }
}

export function getPlanetMap(instances: PlanetInstance[]): Map<CelestialBodyId, PlanetInstance> {
  const map = new Map<CelestialBodyId, PlanetInstance>();
  for (const inst of instances) {
    map.set(inst.data.id, inst);
  }
  return map;
}
