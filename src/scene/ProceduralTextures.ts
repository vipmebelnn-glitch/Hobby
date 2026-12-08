import * as THREE from 'three';
import type { ProceduralBodyKind } from '../data/solarSystemData';

function hash3(x: number, y: number, z: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);

  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);

  const c000 = hash3(ix, iy, iz, seed);
  const c100 = hash3(ix + 1, iy, iz, seed);
  const c010 = hash3(ix, iy + 1, iz, seed);
  const c110 = hash3(ix + 1, iy + 1, iz, seed);
  const c001 = hash3(ix, iy, iz + 1, seed);
  const c101 = hash3(ix + 1, iy, iz + 1, seed);
  const c011 = hash3(ix, iy + 1, iz + 1, seed);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const x00 = lerp(c000, c100, fx);
  const x10 = lerp(c010, c110, fx);
  const x01 = lerp(c001, c101, fx);
  const x11 = lerp(c011, c111, fx);

  const y0 = lerp(x00, x10, fy);
  const y1 = lerp(x01, x11, fy);

  return lerp(y0, y1, fz);
}

function fbm3D(x: number, y: number, z: number, seed: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise3D(x * freq, y * freq, z * freq, seed + i * 17);
    freq *= 2.05;
    amp *= 0.5;
  }
  return val;
}

function mixRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number,
): [number, number, number] {
  const k = Math.min(1, Math.max(0, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

export function createProceduralBodyTexture(kind: ProceduralBodyKind): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  const image = ctx.createImageData(width, height);
  const data = image.data;

  for (let py = 0; py < height; py++) {
    const v = py / (height - 1);
    const lat = (0.5 - v) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let px = 0; px < width; px++) {
      const u = px / width;
      const lon = u * Math.PI * 2;
      const nx = cosLat * Math.cos(lon);
      const ny = sinLat;
      const nz = cosLat * Math.sin(lon);

      let rgb: [number, number, number] = [180, 180, 180];

      if (kind === 'io') {
        const sulfur = fbm3D(nx * 3.2, ny * 3.2, nz * 3.2, 11);
        const lava = fbm3D(nx * 6.5, ny * 6.5, nz * 6.5, 29);
        const patera = valueNoise3D(nx * 9.0, ny * 9.0, nz * 9.0, 53);

        rgb = mixRgb([214, 178, 62], [244, 224, 124], sulfur);
        if (lava > 0.56) {
          rgb = mixRgb(rgb, [212, 92, 34], (lava - 0.56) * 2.4);
        }
        if (patera > 0.83) {
          rgb = mixRgb(rgb, [42, 26, 20], (patera - 0.83) * 5.8);
        }
      } else if (kind === 'europa') {
        const ice = fbm3D(nx * 2.8, ny * 2.8, nz * 2.8, 71);
        const ridgeA = Math.abs(fbm3D(nx * 7.5 + 1.2, ny * 7.5, nz * 7.5, 83) - 0.5);
        const ridgeB = Math.abs(fbm3D(nx * 10.5, ny * 10.5 + 2.1, nz * 10.5, 97) - 0.5);
        const lineae = Math.max(0, 1 - Math.min(ridgeA, ridgeB) * 24);

        rgb = mixRgb([204, 198, 188], [238, 234, 226], ice);
        rgb = mixRgb(rgb, [146, 98, 74], lineae * 0.78);
      } else if (kind === 'ganymede') {
        const base = fbm3D(nx * 2.9, ny * 2.9, nz * 2.9, 131);
        const grooves = fbm3D(nx * 8.2, ny * 12.0, nz * 8.2, 149);
        const craters = valueNoise3D(nx * 14, ny * 14, nz * 14, 163);

        rgb = mixRgb([96, 88, 80], [192, 182, 168], smoothstep(base));
        rgb = mixRgb(rgb, [218, 210, 198], Math.max(0, grooves - 0.55) * 1.4);
        if (craters > 0.84) {
          rgb = mixRgb(rgb, [242, 240, 236], (craters - 0.84) * 5.2);
        }
      } else if (kind === 'callisto') {
        const terrain = fbm3D(nx * 3.4, ny * 3.4, nz * 3.4, 191);
        const craters = valueNoise3D(nx * 16.0, ny * 16.0, nz * 16.0, 211);
        const micro = valueNoise3D(nx * 28.0, ny * 28.0, nz * 28.0, 227);

        rgb = mixRgb([68, 63, 60], [122, 114, 105], terrain);
        if (craters > 0.79) {
          rgb = mixRgb(rgb, [226, 224, 220], (craters - 0.79) * 4.5);
        } else if (micro > 0.86) {
          rgb = mixRgb(rgb, [205, 202, 196], (micro - 0.86) * 4.5);
        }
      } else if (kind === 'titan') {
        const band = 0.5 + 0.5 * Math.sin(lat * 4.2 + fbm3D(nx * 2.4, ny * 2.4, nz * 2.4, 251) * 1.6);
        const polarHood = Math.max(0, Math.abs(sinLat) - 0.7) * 2.6;
        rgb = mixRgb([196, 134, 58], [236, 182, 92], band);
        rgb = mixRgb(rgb, [132, 94, 58], polarHood * 0.65);
      } else if (kind === 'pluto') {
        const terrain = fbm3D(nx * 3.1, ny * 3.1, nz * 3.1, 307);
        rgb = mixRgb([178, 154, 136], [224, 206, 186], terrain);

        // Equatorial dark Cthulhu Macula band
        const eqBand = Math.exp(-Math.pow((lat + 0.14) * 3.2, 2)) * fbm3D(nx * 3.6, ny * 3.6, nz * 3.6, 317);
        if (eqBand > 0.34) {
          rgb = mixRgb(rgb, [98, 56, 46], (eqBand - 0.34) * 2.2);
        }

        // Bright heart-like Tombaugh Regio nitrogen glacier
        const dLon = ((u - 0.32 + 1.5) % 1) - 0.5;
        const dLat = v - 0.52;
        const heartDist = Math.hypot(dLon * 3.6, dLat * 3.2);
        if (heartDist < 0.42) {
          const heartFactor = smoothstep(1 - heartDist / 0.42);
          rgb = mixRgb(rgb, [244, 236, 224], heartFactor * 0.92);
        }
      } else if (kind === 'phobos') {
        const rocky = fbm3D(nx * 4.8, ny * 4.8, nz * 4.8, 353);
        const craters = valueNoise3D(nx * 14, ny * 14, nz * 14, 379);
        const grooves = Math.abs(Math.sin(lat * 9 + rocky * 2.1));
        rgb = mixRgb([76, 65, 58], [136, 120, 108], rocky);
        rgb = mixRgb(rgb, [62, 54, 48], (1 - grooves) * 0.25);
        if (craters > 0.78) {
          rgb = mixRgb(rgb, [164, 150, 138], (craters - 0.78) * 3.8);
        }
      } else if (kind === 'deimos') {
        const dust = fbm3D(nx * 3.6, ny * 3.6, nz * 3.6, 401);
        const subtle = valueNoise3D(nx * 11, ny * 11, nz * 11, 419);
        rgb = mixRgb([106, 94, 84], [156, 140, 125], dust);
        if (subtle > 0.83) {
          rgb = mixRgb(rgb, [186, 174, 160], (subtle - 0.83) * 3.2);
        }
      }

      const idx = (py * width + px) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
