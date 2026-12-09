import type { CelestialBodyId } from '../data/solarSystemData';
import type { Locale } from '../i18n/translations';

const TWO_PI = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;
export const EARTH_ORBIT_DAYS = 365.256;

interface OrbitalElement {
  /** Mean longitude at J2000.0 (degrees) */
  l0: number;
  /** Mean daily motion (degrees / day) */
  n: number;
}

/**
 * Standard J2000.0 mean heliocentric longitudes (and mean orbital phases for satellites).
 * Reference epoch: 2000-01-01T12:00:00Z (JD 2451545.0).
 */
const J2000_ELEMENTS: Partial<Record<CelestialBodyId, OrbitalElement>> = {
  mercury: { l0: 252.2509, n: 4.09233445 },
  venus: { l0: 181.9798, n: 1.60213034 },
  earth: { l0: 100.4664, n: 0.98560911 },
  mars: { l0: 355.433, n: 0.52403295 },
  jupiter: { l0: 34.3515, n: 0.08309121 },
  saturn: { l0: 50.0774, n: 0.03345965 },
  uranus: { l0: 314.055, n: 0.01173129 },
  neptune: { l0: 304.3487, n: 0.00598103 },
  pluto: { l0: 238.9288, n: 0.003964 },
  moon: { l0: 218.316, n: 13.176396 },
  io: { l0: 106.0, n: 203.4889 },
  europa: { l0: 175.0, n: 101.3747 },
  ganymede: { l0: 312.0, n: 50.3176 },
  callisto: { l0: 24.0, n: 21.5711 },
  titan: { l0: 163.0, n: 22.577 },
  iss: { l0: 25.0, n: 5580.0 },
  vostok1: { l0: 150.0, n: 5800.0 },
  hubble: { l0: 120.0, n: 5430.0 },
  gps: { l0: 215.0, n: 720.0 },
  commsat: { l0: 305.0, n: 360.985 },
  jwst: { l0: 255.0, n: 0.9856 },
  curiosity: { l0: 0.0, n: 0.0 },
  phobos: { l0: 50.0, n: 1128.84 },
  deimos: { l0: 195.0, n: 285.16 },
  asteroid: { l0: 142.0, n: 0.214 },
  voyager1: { l0: 66.0, n: 0.002 },
};

export function toJulianDate(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

export function daysSinceJ2000(date: Date): number {
  return toJulianDate(date) - 2451545.0;
}

export function getBodyOrbitalAngleRad(id: CelestialBodyId, date: Date): number {
  const elem = J2000_ELEMENTS[id];
  if (!elem) return 0;

  const d = daysSinceJ2000(date);
  const deg = elem.l0 + elem.n * d;
  const wrappedDeg = ((deg % 360) + 360) % 360;
  return (wrappedDeg * DEG_TO_RAD) % TWO_PI;
}

export function formatSimDate(date: Date, locale: Locale): string {
  const tag = locale === 'ru' ? 'ru-RU' : 'en-US';
  return new Intl.DateTimeFormat(tag, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

export function toDateInputValue(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
