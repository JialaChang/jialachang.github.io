import type { NationId, Side } from '../../model/types';

export interface Faction {
  name: string;
  side: Side;
  // A regional army: on the government's side but under its own command.
  regional?: boolean;
  // Combat strength of one unit, before terrain; Japan's changes with the date (see qualityOf).
  quality: number;
  // New troops (萬) per million people held, per month.
  recruitRate: number;
}

// The Chinese armies held ground far better than they took it: short of artillery and transport,
// their great counter-offensives, such as the winter offensive of 1939, broke on fortified towns.
// Their strength when attacking a province, against what it is in defence.
export const ASSAULT_STRENGTH: Record<Side, number> = { resistance: 0.8, japan: 1, neutral: 1 };

// Regional armies by what they fielded: 桂軍 came closest to the central army, 馬家軍 had good
// cavalry but little else, and 晉綏, 川 and 滇 troops were poorly equipped.
export const FACTIONS: Record<NationId, Faction> = {
  roc: { name: '中華民國', side: 'resistance', quality: 1.02, recruitRate: 0.04 },
  jap: { name: '大日本帝國', side: 'japan', quality: 1.75, recruitRate: 0.004 },
  jinsui: { name: '晉綏軍', side: 'resistance', regional: true, quality: 0.8, recruitRate: 0.02 },
  gui: { name: '桂軍', side: 'resistance', regional: true, quality: 0.95, recruitRate: 0.02 },
  chuan: { name: '川軍', side: 'resistance', regional: true, quality: 0.8, recruitRate: 0.02 },
  dian: { name: '滇軍', side: 'resistance', regional: true, quality: 0.8, recruitRate: 0.02 },
  ma: { name: '馬家軍', side: 'resistance', regional: true, quality: 0.85, recruitRate: 0.02 },
  // Japan's client regimes: poorly armed, and unwilling.
  manchukuo: { name: '偽滿洲國', side: 'japan', quality: 0.9, recruitRate: 0.012 },
  wang: { name: '汪偽政權', side: 'japan', quality: 0.7, recruitRate: 0.006 },
  // Its bands fight at the side of whoever they join, so they need no figures of their own.
  ccp: { name: '中共', side: 'resistance', quality: 0, recruitRate: 0 },
  neutral: { name: '中立', side: 'neutral', quality: 0, recruitRate: 0 },
};

// Japan's edge in arms is greatest in the opening campaigns: its strategic offensive ran until the
// fall of 武漢 and 廣州 in October 1938. After that the war settled into a stalemate, and from the
// Pacific War its best troops went south, so the edge narrows. Quality at each month, from the
// peak, and level after the last.
const JAPAN_PEAK_UNTIL = 6; // December 1937, 南京
const JAPAN_QUALITY_AFTER: [turn: number, quality: number][] = [
  [16, 1.5], // October 1938
  [54, 1.35], // December 1941
];

// Recruitment falls off exponentially with the troops a side already has: at this many (in units of
// ten thousand) it is down to a third.
// It also thins Japan's monthly shipments, which gives each side the rise and levelling-off the real
// armies had (the Japanese army in China held near a million, its client armies growing around it).
export const LEVY_SCALE = { resistance: 1500, japan: 160 } as const;

export function levyEase(
  side: 'resistance' | 'japan' | 'neutral',
  strength: Record<'resistance' | 'japan' | 'neutral', number>,
): number {
  return side === 'neutral' ? 1 : Math.exp(-strength[side] / LEVY_SCALE[side]);
}

export function qualityOf(nation: NationId, turn: number): number {
  const base = FACTIONS[nation].quality;
  if (nation !== 'jap' || turn <= JAPAN_PEAK_UNTIL) return base;
  let [from, quality] = [JAPAN_PEAK_UNTIL, base];
  for (const [until, next] of JAPAN_QUALITY_AFTER) {
    if (turn <= until) return quality + ((next - quality) * (turn - from)) / (until - from);
    [from, quality] = [until, next];
  }
  return quality;
}

export const sideOf = (nation: NationId): Side => FACTIONS[nation].side;

// Troops shipped in from Japan each month, landing at the first port it holds.
export const JAPAN_REINFORCEMENT = 6.2;
// Japan doubled its army in China in the first year, until 武漢 fell; its shipments are heavier
// while the strategic offensive lasts.
export const JAPAN_SURGE = { until: 16, factor: 1.6 } as const;
export const LANDING_SITES = ['tianjin', 'shanghai', 'qingdao', 'liaoning', 'taiwan'] as const;
