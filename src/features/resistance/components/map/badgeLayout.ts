import type { Province } from '../../model/Province';
import type { NationId } from '../../model/types';

const GAP = 2;

export const badgeWidth = (army: number): number => 8 + String(army).length * 8;

export interface PlacedBadge {
  faction: NationId;
  army: number;
  acted: boolean;
  // The badge's left edge.
  x: number;
}

// Sets a province's counters in a row, the holder's first, so that the row starts at `x`,
// is centred on it, or ends there.
export function badgeRow(
  province: Province,
  x: number,
  align: 'start' | 'middle' | 'end',
): PlacedBadge[] {
  const garrisons = province.garrisons();
  const width = garrisons.reduce((sum, [, { army }]) => sum + badgeWidth(army) + GAP, 0) - GAP;
  let left = x - width * { start: 0, middle: 0.5, end: 1 }[align];
  // Read from the name outwards, so a row ending at `x` puts the holder's counter last.
  const ordered = align === 'end' ? [...garrisons].reverse() : garrisons;
  return ordered.map(([faction, { army, acted }]) => {
    const badge = { faction, army, acted, x: left };
    left += badgeWidth(army) + GAP;
    return badge;
  });
}
