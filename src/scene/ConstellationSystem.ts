import * as THREE from 'three';
import { getLocale, pickText, type LocalizedText } from '../i18n/translations';

interface StarCoord {
  ra: number; // hours 0..24
  dec: number; // degrees -90..+90
}

interface ConstellationDef {
  id: string;
  name: LocalizedText;
  stars: StarCoord[];
  segments: Array<[number, number]>;
}

const CONSTELLATIONS: ConstellationDef[] = [
  {
    id: 'ursa-major',
    name: { ru: 'Большая Медведица', en: 'Ursa Major' },
    stars: [
      { ra: 11.06, dec: 61.75 }, // Dubhe
      { ra: 11.03, dec: 56.38 }, // Merak
      { ra: 11.9, dec: 53.69 }, // Phecda
      { ra: 12.26, dec: 57.03 }, // Megrez
      { ra: 12.9, dec: 55.96 }, // Alioth
      { ra: 13.4, dec: 54.93 }, // Mizar
      { ra: 13.79, dec: 49.31 }, // Alkaid
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
  {
    id: 'ursa-minor',
    name: { ru: 'Малая Медведица', en: 'Ursa Minor' },
    stars: [
      { ra: 2.53, dec: 89.26 }, // Polaris
      { ra: 17.54, dec: 86.59 },
      { ra: 16.77, dec: 82.04 },
      { ra: 15.73, dec: 77.79 },
      { ra: 14.85, dec: 74.16 }, // Kochab
      { ra: 15.35, dec: 71.83 }, // Pherkad
      { ra: 16.29, dec: 75.76 },
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  {
    id: 'orion',
    name: { ru: 'Орион', en: 'Orion' },
    stars: [
      { ra: 5.92, dec: 7.41 }, // Betelgeuse
      { ra: 5.42, dec: 6.35 }, // Bellatrix
      { ra: 5.53, dec: -0.3 }, // Mintaka
      { ra: 5.6, dec: -1.2 }, // Alnilam
      { ra: 5.68, dec: -1.94 }, // Alnitak
      { ra: 5.24, dec: -8.2 }, // Rigel
      { ra: 5.8, dec: -9.67 }, // Saiph
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [2, 5],
      [5, 6],
      [6, 4],
    ],
  },
  {
    id: 'cassiopeia',
    name: { ru: 'Кассиопея', en: 'Cassiopeia' },
    stars: [
      { ra: 0.15, dec: 59.15 },
      { ra: 0.68, dec: 56.54 },
      { ra: 0.95, dec: 60.72 },
      { ra: 1.43, dec: 60.24 },
      { ra: 1.91, dec: 63.67 },
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: 'cygnus',
    name: { ru: 'Лебедь', en: 'Cygnus' },
    stars: [
      { ra: 20.69, dec: 45.28 }, // Deneb
      { ra: 20.37, dec: 40.26 }, // Sadr
      { ra: 19.51, dec: 27.96 }, // Albireo
      { ra: 19.75, dec: 45.13 },
      { ra: 20.77, dec: 33.97 },
    ],
    segments: [
      [0, 1],
      [1, 2],
      [3, 1],
      [1, 4],
    ],
  },
  {
    id: 'scorpius',
    name: { ru: 'Скорпион', en: 'Scorpius' },
    stars: [
      { ra: 16.09, dec: -19.81 },
      { ra: 16.0, dec: -22.62 },
      { ra: 16.49, dec: -26.43 }, // Antares
      { ra: 16.84, dec: -34.29 },
      { ra: 16.89, dec: -38.05 },
      { ra: 17.2, dec: -43.24 },
      { ra: 17.56, dec: -37.1 }, // Shaula
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
  {
    id: 'leo',
    name: { ru: 'Лев', en: 'Leo' },
    stars: [
      { ra: 10.14, dec: 11.97 }, // Regulus
      { ra: 10.12, dec: 16.76 },
      { ra: 10.33, dec: 19.84 }, // Algieba
      { ra: 9.88, dec: 26.01 },
      { ra: 11.24, dec: 20.52 },
      { ra: 11.82, dec: 14.57 }, // Denebola
      { ra: 11.24, dec: 15.43 },
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [5, 6],
      [6, 0],
    ],
  },
  {
    id: 'taurus',
    name: { ru: 'Телец', en: 'Taurus' },
    stars: [
      { ra: 4.6, dec: 16.51 }, // Aldebaran
      { ra: 4.48, dec: 15.63 },
      { ra: 4.33, dec: 15.63 },
      { ra: 4.48, dec: 19.18 },
      { ra: 5.44, dec: 28.61 }, // Elnath
      { ra: 5.63, dec: 21.14 },
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 5],
    ],
  },
  {
    id: 'gemini',
    name: { ru: 'Близнецы', en: 'Gemini' },
    stars: [
      { ra: 7.58, dec: 31.89 }, // Castor
      { ra: 7.76, dec: 28.03 }, // Pollux
      { ra: 6.73, dec: 25.13 },
      { ra: 6.63, dec: 16.4 }, // Alhena
      { ra: 6.38, dec: 22.51 },
      { ra: 7.07, dec: 20.57 },
    ],
    segments: [
      [0, 1],
      [0, 2],
      [2, 4],
      [1, 5],
      [5, 3],
      [2, 5],
    ],
  },
  {
    id: 'lyra',
    name: { ru: 'Лира', en: 'Lyra' },
    stars: [
      { ra: 18.62, dec: 38.78 }, // Vega
      { ra: 18.83, dec: 33.36 },
      { ra: 18.98, dec: 32.69 },
      { ra: 18.91, dec: 36.9 },
      { ra: 18.74, dec: 37.6 },
    ],
    segments: [
      [0, 4],
      [4, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: 'aquila',
    name: { ru: 'Орёл', en: 'Aquila' },
    stars: [
      { ra: 19.85, dec: 8.87 }, // Altair
      { ra: 19.77, dec: 10.61 },
      { ra: 19.92, dec: 6.41 },
      { ra: 19.1, dec: 13.86 },
      { ra: 19.42, dec: 3.11 },
      { ra: 20.19, dec: -0.82 },
    ],
    segments: [
      [1, 0],
      [0, 2],
      [3, 1],
      [2, 5],
      [0, 4],
    ],
  },
  {
    id: 'pegasus',
    name: { ru: 'Пегас', en: 'Pegasus' },
    stars: [
      { ra: 23.08, dec: 15.21 }, // Markab
      { ra: 23.06, dec: 28.08 }, // Scheat
      { ra: 0.22, dec: 29.09 }, // Alpheratz
      { ra: 0.14, dec: 15.18 }, // Algenib
      { ra: 21.74, dec: 9.88 }, // Enif
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
    ],
  },
  {
    id: 'virgo',
    name: { ru: 'Дева', en: 'Virgo' },
    stars: [
      { ra: 13.42, dec: -11.16 }, // Spica
      { ra: 12.7, dec: -1.45 }, // Porrima
      { ra: 13.04, dec: 10.96 }, // Vindemiatrix
      { ra: 12.33, dec: -0.67 },
      { ra: 11.84, dec: 1.76 },
    ],
    segments: [
      [0, 1],
      [1, 2],
      [1, 3],
      [3, 4],
    ],
  },
  {
    id: 'crux',
    name: { ru: 'Южный Крест', en: 'Crux' },
    stars: [
      { ra: 12.44, dec: -63.1 }, // Acrux
      { ra: 12.52, dec: -57.11 }, // Gacrux
      { ra: 12.79, dec: -59.69 }, // Mimosa
      { ra: 12.25, dec: -58.75 },
    ],
    segments: [
      [0, 1],
      [2, 3],
    ],
  },
];

const SPHERE_RADIUS = 910;

function equatorialToCartesian(raHours: number, decDeg: number, radius: number): THREE.Vector3 {
  const raRad = (raHours / 24) * Math.PI * 2;
  const decRad = THREE.MathUtils.degToRad(decDeg);
  const cosDec = Math.cos(decRad);
  // Subtle obliquity rotation applied at group level; base sphere sits cleanly around system
  return new THREE.Vector3(
    radius * cosDec * Math.cos(raRad),
    radius * Math.sin(decRad),
    -radius * cosDec * Math.sin(raRad),
  );
}

export class ConstellationSystem {
  readonly group = new THREE.Group();
  private readonly lineSegments: THREE.LineSegments;
  private readonly starsPoints: THREE.Points;
  private readonly labelSprites: Array<{
    def: ConstellationDef;
    sprite: THREE.Sprite;
    canvas: HTMLCanvasElement;
    tex: THREE.CanvasTexture;
  }> = [];

  constructor() {
    this.group.rotation.x = THREE.MathUtils.degToRad(23.44);

    const linePositions: number[] = [];
    const starPositions: number[] = [];

    for (const def of CONSTELLATIONS) {
      const pts = def.stars.map((s) => equatorialToCartesian(s.ra, s.dec, SPHERE_RADIUS));
      for (const p of pts) {
        starPositions.push(p.x, p.y, p.z);
      }
      for (const [a, b] of def.segments) {
        const pa = pts[a];
        const pb = pts[b];
        if (!pa || !pb) continue;
        linePositions.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
      }

      const centroid = pts
        .reduce((acc, p) => acc.add(p), new THREE.Vector3())
        .divideScalar(Math.max(1, pts.length))
        .normalize()
        .multiplyScalar(SPHERE_RADIUS - 20);

      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 144;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(centroid);
      sprite.scale.set(164, 31, 1);
      sprite.renderOrder = -978;
      sprite.frustumCulled = false;
      this.group.add(sprite);
      this.labelSprites.push({ def, sprite, canvas, tex });
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x67b8ff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.lineSegments = new THREE.LineSegments(lineGeo, lineMat);
    this.lineSegments.renderOrder = -980;
    this.lineSegments.frustumCulled = false;
    this.group.add(this.lineSegments);

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xd8f1ff,
      size: 6.2 * 6.2,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.starsPoints.renderOrder = -979;
    this.starsPoints.frustumCulled = false;
    this.group.add(this.starsPoints);
    this.group.scale.setScalar(6.2);

    this.updateLocale();
  }

  setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  isVisible(): boolean {
    return this.group.visible;
  }

  updateLocale(): void {
    const locale = getLocale();
    for (const entry of this.labelSprites) {
      const ctx = entry.canvas.getContext('2d');
      if (!ctx) continue;
      ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
      const label = pickText(entry.def.name, locale);
      ctx.font = '700 58px Inter, Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(3, 8, 22, 0.92)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(165, 224, 255, 0.95)';
      ctx.fillText(label, entry.canvas.width / 2, entry.canvas.height / 2, entry.canvas.width - 28);
      ctx.shadowBlur = 0;
      entry.tex.needsUpdate = true;
    }
  }

  dispose(): void {
    this.lineSegments.geometry.dispose();
    (this.lineSegments.material as THREE.Material).dispose();
    this.starsPoints.geometry.dispose();
    (this.starsPoints.material as THREE.Material).dispose();
    for (const entry of this.labelSprites) {
      entry.tex.dispose();
      entry.sprite.material.dispose();
    }
  }
}
