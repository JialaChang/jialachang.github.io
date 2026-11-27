import { PAGE_PATHS } from '@/router/paths';
import type { Random } from './random';

export type PlanetKind = 'ocean' | 'desert' | 'rust';

export interface Telemetry {
  label: string;
  base: number;
  volatility: number;
  min: number;
  max: number;
  format: (value: number) => string;
}

export interface Planet {
  id: string;
  numeral: string;
  name: string;
  latinName: string;
  kind: PlanetKind;
  // Semi-major axis in astronomical units.
  orbitAu: number;
  // Radius in screen pixels at overview zoom.
  radius: number;
  startAngle: number;
  // Surface turns per second.
  spin: number;
  // "r,g,b" of the lit atmosphere rim.
  atmosphereColor: string;
  classification: string;
  dayLength: string;
  temperature: string;
  pressure: string;
  // Main gases by volume, in percent; the remainder is trace gases.
  atmosphere: readonly { gas: string; share: number }[];
  structure: {
    name: string;
    note: string;
    modules: { label: string; online: number; total: number };
  };
  page: { path: string; title: string; description: string };
  telemetry: Telemetry;
}

// Solar masses of the K2V primary.
export const STAR_MASS = 0.78;
// The orbital plane is flattened by the viewing angle. Its rotation depends on the screen.
export const ORBIT_SQUASH = 0.34;
// Radians per second for a 1 AU orbit; far faster than reality so motion is visible.
const ORBIT_SPEED = 0.045;
const MEAN_REVERSION = 0.08;

export const PLANETS: readonly Planet[] = [
  {
    id: 'Astraea b',
    numeral: 'I',
    name: '瀚海',
    latinName: 'Hanhai',
    kind: 'ocean',
    orbitAu: 0.62,
    radius: 5.6,
    startAngle: 0.9,
    spin: 0.016,
    atmosphereColor: '150,195,255',
    classification: '海洋行星 · 宜居帶內',
    dayLength: '31.4 h',
    temperature: '14 °C',
    pressure: '101 kPa',
    atmosphere: [
      { gas: 'N₂', share: 77 },
      { gas: 'O₂', share: 21 },
      { gas: 'Ar', share: 1 },
    ],
    structure: {
      name: '赤道軌道環 · 天梯',
      note: '環長 7.9 萬公里，一條天梯從環上垂進海面。潮汐把每個時代的字句沖上岸。',
      modules: { label: '環段', online: 23, total: 24 },
    },
    page: {
      path: PAGE_PATHS.poem,
      title: '詩詞推薦',
      description: '千年的詩句沉在這片海裡，等人一首一首撈起。',
    },
    telemetry: {
      label: '結構張力',
      base: 98.2,
      volatility: 0.08,
      min: 97,
      max: 99.5,
      format: (value) => `${value.toFixed(1)}%`,
    },
  },
  {
    id: 'Astraea c',
    numeral: 'II',
    name: '三日',
    latinName: 'Trisol',
    kind: 'desert',
    orbitAu: 1.05,
    radius: 6.8,
    startAngle: 2.6,
    spin: 0.006,
    atmosphereColor: '255,205,150',
    classification: '荒漠行星 · 人造太陽照明',
    dayLength: '112 h',
    temperature: '41 °C',
    pressure: '38 kPa',
    atmosphere: [
      { gas: 'CO₂', share: 64 },
      { gas: 'Ar', share: 30 },
      { gas: 'N₂', share: 6 },
    ],
    structure: {
      name: '三日 · 人造太陽編隊',
      note: '三顆人造太陽沿 8 字形軌道飛行。每一次預測都準確，直到它不準確。',
      modules: { label: '聚變核心', online: 3, total: 3 },
    },
    page: {
      path: PAGE_PATHS.threebody,
      title: '三體模擬',
      description: '三顆人造太陽互相牽引，沒有人算得出明天的日出。',
    },
    telemetry: {
      label: '混沌指數',
      base: 0.78,
      volatility: 0.025,
      min: 0.55,
      max: 0.97,
      format: (value) => `λ ${value.toFixed(2)}`,
    },
  },
  {
    id: 'Astraea d',
    numeral: 'III',
    name: '鐵壁',
    latinName: 'Tiebi',
    kind: 'rust',
    orbitAu: 1.6,
    radius: 6.1,
    startAngle: 4.4,
    spin: 0.011,
    atmosphereColor: '255,165,125',
    classification: '岩質行星 · 稀薄大氣',
    dayLength: '24.6 h',
    temperature: '−38 °C',
    pressure: '0.6 kPa',
    atmosphere: [
      { gas: 'CO₂', share: 95 },
      { gas: 'N₂', share: 3 },
    ],
    structure: {
      name: '軌道要塞環 · 8 段',
      note: '八段鋼環各自為戰，任何一段失守，其餘七段仍然守著同一顆星球。',
      modules: { label: '防禦段', online: 8, total: 8 },
    },
    page: {
      path: PAGE_PATHS.resistance,
      title: '抗戰到底',
      description: '一圈不肯退讓的鋼鐵，守著一段不能遺忘的歷史。',
    },
    telemetry: {
      label: '防禦輸出',
      base: 99.4,
      volatility: 0.35,
      min: 94,
      max: 100,
      format: (value) => `${value.toFixed(1)}%`,
    },
  },
];

// Kepler's third law: T² = a³ / M, with T in years.
export function orbitalPeriodDays(orbitAu: number): number {
  return Math.sqrt(orbitAu ** 3 / STAR_MASS) * 365.25;
}

export function orbitAngle(planet: Planet, orbitTime: number): number {
  return planet.startAngle + (orbitTime * ORBIT_SPEED) / planet.orbitAu ** 1.5;
}

// Projects a point of a circular orbit onto the screen plane, relative to the star.
export function orbitPoint(orbitRadius: number, angle: number, tilt: number): [number, number] {
  const x = Math.cos(angle) * orbitRadius;
  const y = Math.sin(angle) * orbitRadius * ORBIT_SQUASH;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return [x * cos - y * sin, x * sin + y * cos];
}

// A random walk that is pulled back toward its base and never leaves its range.
export function nextReading(value: number, telemetry: Telemetry, random: Random): number {
  const { base, volatility, min, max } = telemetry;
  const next = value + (random() - 0.5) * 2 * volatility + (base - value) * MEAN_REVERSION;
  return Math.min(max, Math.max(min, next));
}
