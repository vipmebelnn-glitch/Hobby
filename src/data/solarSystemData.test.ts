import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { normalizeTextForSpeech } from '../audio/VoiceGuide';
import { computeVrFlightBasis } from '../scene/VrController';
import { TourController } from '../ui/TourController';
import {
  daysSinceJ2000,
  EARTH_ORBIT_DAYS,
  getBodyOrbitalAngleRad,
} from '../astronomy/ephemeris';
import { getAllUiKeys, getUiStringsDictionary, parseLocaleFromSearch } from '../i18n/translations';
import { sliderToSpeed, speedToSlider } from '../ui/HudController';
import {
  ASTEROID_BELT,
  getChildrenOfBody,
  getScaledAsteroidBeltBounds,
  getScaledOrbitRadius,
  MILKY_WAY_TEXTURES,
  REAL_ORBIT_AU,
  SOLAR_SYSTEM_BODIES,
} from './solarSystemData';
import { QUIZ_QUESTIONS } from './quizQuestions';
import { getBodyDetails } from './planetDetails';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

describe('Solar System Data, Ephemeris & Localization', () => {
  it('contains Sun, 8 planets, Pluto, and 6 major moons with complete RU and EN localization', () => {
    const ids = SOLAR_SYSTEM_BODIES.map((b) => b.id);
    expect(ids).toEqual([
      'sun',
      'mercury',
      'venus',
      'earth',
      'moon',
      'vostok1',
      'iss',
      'hubble',
      'gps',
      'jwst',
      'mars',
      'curiosity',
      'phobos',
      'deimos',
      'asteroid',
      'jupiter',
      'io',
      'europa',
      'ganymede',
      'callisto',
      'saturn',
      'titan',
      'uranus',
      'neptune',
      'pluto',
      'voyager1',
      'halley',
      'halebopp',
    ]);

    for (const body of SOLAR_SYSTEM_BODIES) {
      expect(body.name.ru.trim().length).toBeGreaterThan(0);
      expect(body.name.en.trim().length).toBeGreaterThan(0);
      expect(body.type.ru.trim().length).toBeGreaterThan(0);
      expect(body.type.en.trim().length).toBeGreaterThan(0);
      expect(body.description.ru.trim().length).toBeGreaterThan(10);
      expect(body.description.en.trim().length).toBeGreaterThan(10);
      expect(body.fact.ru.trim().length).toBeGreaterThan(10);
      expect(body.fact.en.trim().length).toBeGreaterThan(10);

      for (const stat of Object.values(body.stats)) {
        expect(stat.ru.trim().length).toBeGreaterThan(0);
        expect(stat.en.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('has non-overlapping heliocentric orbits, satellite orbits, rings, and asteroid belt', () => {
    const heliocentric = SOLAR_SYSTEM_BODIES.filter((b) => !b.parentId && !b.isComet);

    const getOuterExtent = (body: (typeof SOLAR_SYSTEM_BODIES)[number]): number => {
      const children = getChildrenOfBody(body.id);
      const maxChildExtent = children.reduce(
        (acc, c) => Math.max(acc, c.orbitRadius + c.visualRadius),
        0,
      );
      const ringExtent = body.ring ? body.ring.outerRadius : 0;
      return Math.max(body.visualRadius, ringExtent, maxChildExtent);
    };

    for (let i = 1; i < heliocentric.length; i++) {
      const prev = heliocentric[i - 1];
      const curr = heliocentric[i];
      expect(curr.orbitRadius).toBeGreaterThan(prev.orbitRadius);
      expect(prev.orbitRadius + getOuterExtent(prev)).toBeLessThan(
        curr.orbitRadius - getOuterExtent(curr),
      );
    }

    // Verify satellite orbits clear their parent planet/rings and each other
    for (const parentId of ['earth', 'mars', 'jupiter', 'saturn'] as const) {
      const parent = SOLAR_SYSTEM_BODIES.find((b) => b.id === parentId)!;
      const children = getChildrenOfBody(parentId)
        .filter((c) => !c.isSurfaceObject)
        .sort((a, b) => a.orbitRadius - b.orbitRadius);
      const parentInnerBarrier = parent.ring ? parent.ring.outerRadius : parent.visualRadius;

      expect(children[0].orbitRadius - children[0].visualRadius).toBeGreaterThan(parentInnerBarrier);
      for (let i = 1; i < children.length; i++) {
        const prev = children[i - 1];
        const curr = children[i];
        expect(prev.orbitRadius + prev.visualRadius).toBeLessThan(
          curr.orbitRadius - curr.visualRadius,
        );
      }
    }

    const mars = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'mars')!;
    const jupiter = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'jupiter')!;
    expect(mars.orbitRadius + getOuterExtent(mars)).toBeLessThan(ASTEROID_BELT.innerRadius);
    expect(ASTEROID_BELT.outerRadius).toBeLessThan(jupiter.orbitRadius - getOuterExtent(jupiter));
  });

  it('references existing valid 2K and HD JPEG/PNG textures on disk for non-procedural bodies', () => {
    const publicDir = path.resolve(currentDir, '../../public');
    const pathsToCheck = new Set<string>([
      MILKY_WAY_TEXTURES['2k'],
      MILKY_WAY_TEXTURES['4k'],
    ]);

    for (const body of SOLAR_SYSTEM_BODIES) {
      if (!body.proceduralKind && body.texture) {
        pathsToCheck.add(body.texture);
      }
      if (body.hdTexture) pathsToCheck.add(body.hdTexture);
      if (body.nightTexture) pathsToCheck.add(body.nightTexture);
      if (body.hdNightTexture) pathsToCheck.add(body.hdNightTexture);
      if (body.cloudsTexture) pathsToCheck.add(body.cloudsTexture);
      if (body.hdCloudsTexture) pathsToCheck.add(body.hdCloudsTexture);
      if (body.atmosphereTexture) pathsToCheck.add(body.atmosphereTexture);
      if (body.hdAtmosphereTexture) pathsToCheck.add(body.hdAtmosphereTexture);
      if (body.normalTexture) pathsToCheck.add(body.normalTexture);
      if (body.specularTexture) pathsToCheck.add(body.specularTexture);
      if (body.ring?.texture) pathsToCheck.add(body.ring.texture);
      if (body.ring?.hdTexture) pathsToCheck.add(body.ring.hdTexture);
    }

    for (const relPath of pathsToCheck) {
      const fullPath = path.join(publicDir, relPath);
      const buf = readFileSync(fullPath);
      expect(buf.length).toBeGreaterThan(10 * 1024);

      if (relPath.endsWith('.jpg')) {
        expect(buf[0]).toBe(0xff);
        expect(buf[1]).toBe(0xd8);
        expect(buf[2]).toBe(0xff);
      } else if (relPath.endsWith('.png')) {
        expect(buf[0]).toBe(0x89);
        expect(buf[1]).toBe(0x50);
        expect(buf[2]).toBe(0x4e);
        expect(buf[3]).toBe(0x47);
      }
    }
  });

  it('computes J2000 ephemeris angles accurately and keeps them in [0, 2π)', () => {
    const j2000 = new Date('2000-01-01T12:00:00Z');
    expect(daysSinceJ2000(j2000)).toBe(0);

    for (const body of SOLAR_SYSTEM_BODIES) {
      const angle = getBodyOrbitalAngleRad(body.id, new Date('2026-12-08T12:00:00Z'));
      expect(angle).toBeGreaterThanOrEqual(0);
      expect(angle).toBeLessThan(Math.PI * 2);
    }

    // Over 1 sidereal year, Earth advances almost exactly 2π rad (returns near initial angle)
    const t0 = new Date('2025-01-01T12:00:00Z');
    const t1 = new Date(t0.getTime() + EARTH_ORBIT_DAYS * 86400000);
    const a0 = getBodyOrbitalAngleRad('earth', t0);
    const a1 = getBodyOrbitalAngleRad('earth', t1);
    const diff = Math.abs(a1 - a0);
    const circularDiff = Math.min(diff, Math.PI * 2 - diff);
    expect(circularDiff).toBeLessThan(0.01);
  });

  it('has a valid bundled cosmic ambient MP3 file on disk', () => {
    const mp3Path = path.resolve(currentDir, '../../public/audio/cosmic-ambient.mp3');
    const buf = readFileSync(mp3Path);
    expect(buf.length).toBeGreaterThan(1024 * 1024);
    const isId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
    const isMpegSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
    expect(isId3 || isMpegSync).toBe(true);
  });

  it('has complete RU and EN strings for every UI key and invertible speed mapping', () => {
    const dict = getUiStringsDictionary();
    for (const key of getAllUiKeys()) {
      expect(dict[key].ru.trim().length).toBeGreaterThan(0);
      expect(dict[key].en.trim().length).toBeGreaterThan(0);
      expect(dict[key].ru).not.toMatch(/quest/i);
      expect(dict[key].en).not.toMatch(/quest/i);
    }

    expect(sliderToSpeed(0)).toBeCloseTo(0.1, 2);
    expect(sliderToSpeed(100)).toBeCloseTo(25, 1);
    const roundTrip = sliderToSpeed(speedToSlider(5));
    expect(roundTrip).toBeGreaterThan(4.7);
    expect(roundTrip).toBeLessThan(5.3);
  });

  it('provides detailed encyclopedia sections and 3+ facts in RU and EN for all bodies', () => {
    for (const body of SOLAR_SYSTEM_BODIES) {
      const details = getBodyDetails(body.id);
      expect(details.overview.ru.trim().length).toBeGreaterThan(30);
      expect(details.overview.en.trim().length).toBeGreaterThan(30);
      expect(details.atmosphere.ru.trim().length).toBeGreaterThan(20);
      expect(details.atmosphere.en.trim().length).toBeGreaterThan(20);
      expect(details.structure.ru.trim().length).toBeGreaterThan(20);
      expect(details.structure.en.trim().length).toBeGreaterThan(20);
      expect(details.exploration.ru.trim().length).toBeGreaterThan(20);
      expect(details.exploration.en.trim().length).toBeGreaterThan(20);
      expect(details.facts.length).toBeGreaterThanOrEqual(3);
      for (const fact of details.facts) {
        expect(fact.ru.trim().length).toBeGreaterThan(15);
        expect(fact.en.trim().length).toBeGreaterThan(15);
      }
    }
  });

  it('marks artificial spacecraft with isArtificial, spacecraftKind, and expected labels', () => {
    const artificial = SOLAR_SYSTEM_BODIES.filter((b) => b.isArtificial);
    expect(artificial.map((b) => b.id)).toEqual([
      'vostok1',
      'iss',
      'hubble',
      'gps',
      'jwst',
      'curiosity',
      'voyager1',
    ]);
    for (const craft of artificial) {
      if (craft.id === 'voyager1') {
        expect(craft.parentId).toBeUndefined();
        expect(craft.hideLabel).toBe(false);
      } else if (craft.id === 'curiosity') {
        expect(craft.parentId).toBe('mars');
        expect(craft.isSurfaceObject).toBe(true);
        expect(craft.hideLabel).toBe(true);
      } else {
        expect(craft.parentId).toBe('earth');
        expect(craft.hideLabel).toBe(true);
      }
      expect(craft.spacecraftKind).toBeTruthy();
    }
  });

  it('provides gravity & orbital periods for natural bodies and validates 15+ quiz questions', () => {
    const naturalBodies = SOLAR_SYSTEM_BODIES.filter((b) => !b.isArtificial && !b.isComet);
    for (const body of naturalBodies) {
      expect(body.surfaceGravityG).toBeTypeOf('number');
      expect(body.surfaceGravityG!).toBeGreaterThan(0);
      if (body.id !== 'sun') {
        expect(body.orbitalPeriodYears).toBeTypeOf('number');
        expect(body.orbitalPeriodYears!).toBeGreaterThan(0);
      }
    }

    const validIds = new Set(SOLAR_SYSTEM_BODIES.map((b) => b.id));
    expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(15);
    for (const q of QUIZ_QUESTIONS) {
      expect(validIds.has(q.targetId)).toBe(true);
      expect(q.prompt.ru.trim().length).toBeGreaterThan(10);
      expect(q.prompt.en.trim().length).toBeGreaterThan(10);
      expect(q.hint.ru.trim().length).toBeGreaterThan(5);
      expect(q.hint.en.trim().length).toBeGreaterThan(5);
      expect(q.funFact.ru.trim().length).toBeGreaterThan(5);
      expect(q.funFact.en.trim().length).toBeGreaterThan(5);
    }
  });

  it('includes Halley and Hale-Bopp comets with isComet flag', () => {
    const comets = SOLAR_SYSTEM_BODIES.filter((b) => b.isComet);
    expect(comets.map((b) => b.id)).toEqual(['halley', 'halebopp']);
  });

  it('computes VR free-flight forward/right vectors relative to rotated gaze', () => {
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();

    // Facing default -Z: forward = (0,0,-1), right = (1,0,0)
    computeVrFlightBasis(0, new THREE.Vector3(0, 0, -1), fwd, right);
    expect(fwd.x).toBeCloseTo(0, 5);
    expect(fwd.z).toBeCloseTo(-1, 5);
    expect(right.x).toBeCloseTo(1, 5);
    expect(right.z).toBeCloseTo(0, 5);

    // Turned 180 degrees (+Z): pushing forward moves toward +Z, right points toward -X
    computeVrFlightBasis(Math.PI, new THREE.Vector3(0, -0.2, 0.98), fwd, right);
    expect(fwd.x).toBeCloseTo(0, 5);
    expect(fwd.z).toBeCloseTo(1, 5);
    expect(right.x).toBeCloseTo(-1, 5);
    expect(right.z).toBeCloseTo(0, 5);

    // Looking straight up/down falls back cleanly to rigYawRad (-X when yaw = +PI/2)
    computeVrFlightBasis(Math.PI / 2, new THREE.Vector3(0, 1, 0), fwd, right);
    expect(fwd.x).toBeCloseTo(-1, 5);
    expect(fwd.z).toBeCloseTo(0, 5);
    expect(right.x).toBeCloseTo(0, 5);
    expect(right.z).toBeCloseTo(-1, 5);
  });

  it('ships valid Russian neural MP3 narration files for all 26 bodies and normalizes speech text', () => {
    for (const body of SOLAR_SYSTEM_BODIES) {
      const mp3Path = path.resolve(currentDir, `../../public/audio/narration/ru/${body.id}.mp3`);
      const buf = readFileSync(mp3Path);
      expect(buf.length).toBeGreaterThan(10000);
      const isId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
      const isMpegSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
      expect(isId3 || isMpegSync).toBe(true);
    }

    const spokenRu = normalizeTextForSpeech(
      'Восток-1 и Вояджер-1 при −180 °C, скорость 400 км/ч, МКС',
      'ru',
    );
    expect(spokenRu).toContain('Восток 1');
    expect(spokenRu).toContain('Вояджер 1');
    expect(spokenRu).not.toContain('Восток минус 1');
    expect(spokenRu).not.toContain('Вояджер минус 1');
    expect(spokenRu).toContain('минус 180 градусов Цельсия');
    expect(spokenRu).toContain('400 километров в час');
    expect(spokenRu).toContain('Эм Ка Эс');
  });

  it('waits for full voice narration to finish during Auto-Tour before advancing', () => {
    const visitedSilent: string[] = [];
    const silentTour = new TourController({
      onVisitBody: (id) => visitedSilent.push(id),
      onStateChange: () => {},
      onProgress: () => {},
      isWaitingForNarration: () => false,
    });
    silentTour.start();
    expect(visitedSilent).toEqual(['sun']);
    silentTour.update(8.5);
    expect(visitedSilent).toEqual(['sun', 'mercury']);

    const visitedVoiced: string[] = [];
    let speaking = true;
    const voicedTour = new TourController({
      onVisitBody: (id) => visitedVoiced.push(id),
      onStateChange: () => {},
      onProgress: () => {},
      isWaitingForNarration: () => speaking,
      getNarrationProgress: () => (speaking ? 0.5 : null),
    });
    voicedTour.start();
    expect(visitedVoiced).toEqual(['sun']);
    // Still speaking at 10s and 25s -> must NOT cut off narration
    voicedTour.update(10);
    voicedTour.update(15);
    expect(visitedVoiced).toEqual(['sun']);

    // Narration finishes -> brief pause (< 1.6s), then advances cleanly
    speaking = false;
    voicedTour.update(1.0);
    expect(visitedVoiced).toEqual(['sun']);
    voicedTour.update(0.7);
    expect(visitedVoiced).toEqual(['sun', 'mercury']);
  });

  it('scales heliocentric and satellite orbits monotonically from compact minimum to real proportions without overlap', () => {
    const heliocentric = SOLAR_SYSTEM_BODIES.filter((b) => !b.parentId && !b.isComet && b.orbitRadius > 0);
    const getOuterExtent = (body: (typeof SOLAR_SYSTEM_BODIES)[number], scale: number): number => {
      const children = getChildrenOfBody(body.id).filter((c) => !c.isSurfaceObject);
      const maxChild = children.reduce(
        (acc, c) => Math.max(acc, getScaledOrbitRadius(c, scale) + c.visualRadius),
        0,
      );
      return Math.max(body.visualRadius, body.ring?.outerRadius ?? 0, maxChild);
    };

    for (const scale of [0, 0.25, 0.5, 0.75, 1]) {
      for (let i = 0; i < heliocentric.length; i++) {
        const curr = heliocentric[i];
        const r = getScaledOrbitRadius(curr, scale);
        expect(r).toBeGreaterThanOrEqual(curr.orbitRadius);
        if (i > 0) {
          const prev = heliocentric[i - 1];
          const rPrev = getScaledOrbitRadius(prev, scale);
          expect(rPrev + getOuterExtent(prev, scale)).toBeLessThan(r - getOuterExtent(curr, scale));
        }
      }

      // Verify satellite orbits clear parent/rings and each other at every scale
      for (const parentId of ['earth', 'mars', 'jupiter', 'saturn'] as const) {
        const parent = SOLAR_SYSTEM_BODIES.find((b) => b.id === parentId)!;
        const children = getChildrenOfBody(parentId)
          .filter((c) => !c.isSurfaceObject)
          .sort((a, b) => getScaledOrbitRadius(a, scale) - getScaledOrbitRadius(b, scale));
        const barrier = parent.ring ? parent.ring.outerRadius : parent.visualRadius;
        expect(getScaledOrbitRadius(children[0], scale) - children[0].visualRadius).toBeGreaterThan(barrier);
        for (let i = 1; i < children.length; i++) {
          const prev = children[i - 1];
          const curr = children[i];
          expect(getScaledOrbitRadius(prev, scale) + prev.visualRadius).toBeLessThan(
            getScaledOrbitRadius(curr, scale) - curr.visualRadius,
          );
        }
      }

      const mars = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'mars')!;
      const jupiter = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'jupiter')!;
      const belt = getScaledAsteroidBeltBounds(scale);
      expect(getScaledOrbitRadius(mars, scale) + getOuterExtent(mars, scale)).toBeLessThan(belt.inner);
      expect(belt.outer).toBeLessThan(getScaledOrbitRadius(jupiter, scale) - getOuterExtent(jupiter, scale));
    }

    // Verify Moon and major moons visibly expand with the orbit scale slider
    const moon = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'moon')!;
    expect(getScaledOrbitRadius(moon, 1)).toBeGreaterThan(moon.orbitRadius * 1.7);
    const titan = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'titan')!;
    expect(getScaledOrbitRadius(titan, 1)).toBeGreaterThan(titan.orbitRadius * 2.0);
    const callisto = SOLAR_SYSTEM_BODIES.find((b) => b.id === 'callisto')!;
    expect(getScaledOrbitRadius(callisto, 1)).toBeGreaterThan(callisto.orbitRadius * 2.4);

    // Verify exact real astronomical AU ratios at 100% (scale = 1)
    const earthReal = getScaledOrbitRadius(SOLAR_SYSTEM_BODIES.find((b) => b.id === 'earth')!, 1);
    for (const id of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const) {
      const body = SOLAR_SYSTEM_BODIES.find((b) => b.id === id)!;
      expect(getScaledOrbitRadius(body, 1) / earthReal).toBeCloseTo(REAL_ORBIT_AU[id]!, 3);
    }
  });

  it('ships valid binary glTF 2.0 3D models for all 9 GLB bodies', () => {
    const glbBodies = SOLAR_SYSTEM_BODIES.filter((b) => Boolean(b.modelPath));
    expect(glbBodies.map((b) => b.id)).toEqual([
      'vostok1',
      'iss',
      'hubble',
      'jwst',
      'curiosity',
      'phobos',
      'deimos',
      'asteroid',
      'voyager1',
    ]);
    for (const body of glbBodies) {
      const rel = body.modelPath!.replace(/^\.\//, '');
      const glbPath = path.resolve(currentDir, `../../public/${rel}`);
      const buf = readFileSync(glbPath);
      expect(buf.length).toBeGreaterThan(500 * 1024);
      expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
      expect(buf.readUInt32LE(4)).toBe(2); // glTF v2
      expect(buf.readUInt32LE(8)).toBe(buf.length);
      const jsonLen = buf.readUInt32LE(12);
      const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
        meshes?: unknown[];
      };
      expect(gltf.meshes?.length).toBeGreaterThanOrEqual(1);
    }

    // Also validate close-up Mars canyon landscape GLB mounted under Curiosity
    const marsLandBuf = readFileSync(path.resolve(currentDir, '../../public/models/mars_landscape.glb'));
    expect(marsLandBuf.readUInt32LE(0)).toBe(0x46546c67);
    expect(marsLandBuf.readUInt32LE(4)).toBe(2);
    expect(marsLandBuf.readUInt32LE(8)).toBe(marsLandBuf.length);
  });

  it('ships valid 1200x630 Open Graph cover images (RU & EN) and social preview pages', () => {
    const readJpegSize = (relPath: string): { width: number; height: number; bytes: number } => {
      const buf = readFileSync(path.resolve(currentDir, relPath));
      expect(buf[0]).toBe(0xff);
      expect(buf[1]).toBe(0xd8);
      expect(buf.length).toBeGreaterThan(20 * 1024);
      expect(buf.length).toBeLessThan(512 * 1024);

      let offset = 2;
      let width = 0;
      let height = 0;
      while (offset + 4 < buf.length) {
        if (buf[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buf[offset + 1];
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          height = buf.readUInt16BE(offset + 5);
          width = buf.readUInt16BE(offset + 7);
          break;
        }
        if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
          continue;
        }
        const segLen = buf.readUInt16BE(offset + 2);
        offset += 2 + segLen;
      }
      return { width, height, bytes: buf.length };
    };

    const ruCover = readJpegSize('../../public/og-cover.jpg');
    expect(ruCover.width).toBe(1200);
    expect(ruCover.height).toBe(630);

    const enCover = readJpegSize('../../public/og-cover-en.jpg');
    expect(enCover.width).toBe(1200);
    expect(enCover.height).toBe(630);

    // Validate 360° equirectangular Milky Way skybox textures (ESO eso0932a, 4K & 2K)
    const parseJpegDims = (relPath: string): { width: number; height: number } => {
      const buf = readFileSync(path.resolve(currentDir, relPath));
      expect(buf[0]).toBe(0xff);
      expect(buf[1]).toBe(0xd8);
      let off = 2;
      while (off + 4 < buf.length) {
        if (buf[off] !== 0xff) {
          off += 1;
          continue;
        }
        const m = buf[off + 1];
        if (m === 0xc0 || m === 0xc1 || m === 0xc2) {
          return { height: buf.readUInt16BE(off + 5), width: buf.readUInt16BE(off + 7) };
        }
        if (m === 0xd8 || m === 0xd9 || (m >= 0xd0 && m <= 0xd7)) {
          off += 2;
          continue;
        }
        off += 2 + buf.readUInt16BE(off + 2);
      }
      return { width: 0, height: 0 };
    };
    expect(parseJpegDims(`../../public/${MILKY_WAY_TEXTURES['4k']}`)).toEqual({
      width: 4096,
      height: 2048,
    });
    expect(parseJpegDims(`../../public/${MILKY_WAY_TEXTURES['2k']}`)).toEqual({
      width: 2048,
      height: 1024,
    });

    // Only solid worlds with a true visible atmospheric envelope should have atmosphereColor halos
    const atmosphereBodyIds = SOLAR_SYSTEM_BODIES.filter((b) => Boolean(b.atmosphereColor)).map(
      (b) => b.id,
    );
    expect(atmosphereBodyIds).toEqual(['venus', 'earth', 'titan']);

    const htmlRu = readFileSync(path.resolve(currentDir, '../../index.html'), 'utf8');
    expect(htmlRu).toContain('property="og:image"');
    expect(htmlRu).toContain('content="https://vipmebelnn-glitch.github.io/Solar-System-3D/og-cover.jpg"');
    expect(htmlRu).toContain('property="og:image:width" content="1200"');
    expect(htmlRu).toContain('property="og:image:height" content="630"');
    expect(htmlRu).toContain('name="twitter:card" content="summary_large_image"');

    const htmlEn = readFileSync(path.resolve(currentDir, '../../public/en/index.html'), 'utf8');
    expect(htmlEn).toContain('<html lang="en">');
    expect(htmlEn).toContain('property="og:locale" content="en_US"');
    expect(htmlEn).toContain('content="https://vipmebelnn-glitch.github.io/Solar-System-3D/og-cover-en.jpg"');
    expect(htmlEn).toContain('property="og:url" content="https://vipmebelnn-glitch.github.io/Solar-System-3D/en/"');
    expect(htmlEn).toContain('name="twitter:card" content="summary_large_image"');
    expect(htmlEn).toContain("window.location.replace('../?lang=en')");
    // Must NOT use meta refresh so social crawlers read English OG tags instead of following redirect to RU index
    expect(htmlEn.toLowerCase()).not.toContain('http-equiv="refresh"');

    expect(parseLocaleFromSearch('?lang=en')).toBe('en');
    expect(parseLocaleFromSearch('?lang=EN')).toBe('en');
    expect(parseLocaleFromSearch('?lang=ru')).toBe('ru');
    expect(parseLocaleFromSearch('?foo=bar')).toBeNull();
    expect(parseLocaleFromSearch('')).toBeNull();
  });
});
