import type { ProvinceId } from './types';

export type FrontId = 'indochina' | 'burma';

// Japanese forces beyond the map's southern edge, in lands it does not draw.
export interface BorderFront {
  id: FrontId;
  name: string;
  // Provinces within its reach.
  targets: ProvinceId[];
  // Troops (萬) there when it opens, and those who join them each month.
  initial: number;
  monthly: number;
}

export const BORDER_FRONTS: BorderFront[] = [
  { id: 'indochina', name: '越南', targets: ['guangxi', 'yunnan'], initial: 8, monthly: 1.2 },
  { id: 'burma', name: '緬甸', targets: ['yunnan'], initial: 20, monthly: 2 },
];

export const isBorderTarget = (id: ProvinceId): boolean =>
  BORDER_FRONTS.some(({ targets }) => targets.includes(id));

// A front gathers strength until its chances are at least this good.
export const BORDER_ODDS = 0.55;

// Troops waiting on each open front; a front missing here has not opened.
export type FrontStrengths = Partial<Record<FrontId, number>>;

export function openFront(fronts: FrontStrengths, id: FrontId): void {
  fronts[id] = BORDER_FRONTS.find((front) => front.id === id)!.initial;
}

// The open fronts that can strike a province, with the whole units each has ready.
export function threatsTo(
  fronts: FrontStrengths,
  id: ProvinceId,
): { name: string; troops: number }[] {
  return BORDER_FRONTS.filter((front) => front.targets.includes(id)).flatMap((front) => {
    const troops = Math.floor(fronts[front.id] ?? 0);
    return troops > 0 ? [{ name: front.name, troops }] : [];
  });
}
