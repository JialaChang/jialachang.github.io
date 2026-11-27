import { PLANETS, STAR_MASS, type Telemetry } from './starSystem';

// What the visitor can lock on to: a planet, by index, the jump gate or the primary star.
export type TargetId = number | 'gate' | 'star';

export const GATE = {
  id: 'K-01',
  name: '躍遷門',
  title: '關於我',
  description: '穿過這道門，就能找到寫下這片星系的人。',
  // Position in the orbital plane, as a multiple of the system scale and an angle.
  distance: 2.2,
  angle: -0.95,
  // Half the height of the ring, as a multiple of the system scale.
  size: 0.11,
} as const;

export const STAR = {
  id: 'Astraea A',
  name: '羲和',
  latinName: 'Xihe',
  spectralClass: 'K2V',
  mass: STAR_MASS,
  // Solar radii and luminosities.
  radius: 0.74,
  luminosity: 0.31,
  temperature: 4980,
  age: '62 億年',
  description: '神話裡，羲和駕著太陽巡行天際；在這裡，整個文明圍著它取暖。',
  swarm: {
    note: '集能板分批升空，沿各自的軌道繞行，把攔下的星光束送往躍遷門。',
    telemetry: {
      label: '擷取功率',
      base: 4.2,
      volatility: 0.04,
      min: 3.6,
      max: 4.8,
      format: (value) => `${value.toFixed(2)}% L`,
    } satisfies Telemetry,
    // Panels out of service at any one time.
    offline: 13,
  },
} as const;

export const TARGET_IDS: readonly TargetId[] = [
  ...PLANETS.map((_, index) => index),
  'gate',
  'star',
];

// How a target introduces itself on the labels, the lock-on ring and the dashboard.
export interface TargetInfo {
  code: string;
  name: string;
  latinName: string;
  classification: string;
  // The small line under the name on the map.
  caption: string;
  // The reading under the lock-on ring.
  reading: string;
}

export function targetInfo(target: TargetId): TargetInfo {
  if (target === 'gate') {
    return {
      code: GATE.id,
      name: GATE.name,
      latinName: 'Jump Gate',
      classification: `通訊節點 · ${GATE.title}`,
      caption: `${GATE.id} · ${GATE.title}`,
      reading: 'LINK ACTIVE',
    };
  }
  if (target === 'star') {
    return {
      code: STAR.id,
      name: STAR.name,
      latinName: STAR.latinName,
      classification: `橙矮星 · 星系主星 · ${STAR.age}`,
      caption: `${STAR.id} · ${STAR.spectralClass}`,
      reading: `${STAR.spectralClass} · ${STAR.temperature} K`,
    };
  }
  const planet = PLANETS[target]!;
  return {
    code: planet.id,
    name: planet.name,
    latinName: planet.latinName,
    classification: planet.classification,
    caption: `${planet.numeral} · ${planet.page.title}`,
    reading: `${planet.orbitAu.toFixed(2)} AU`,
  };
}
