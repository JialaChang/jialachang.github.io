import { sideOf } from '../../data/factions';
import { threatsTo } from '../borderFronts';
import type { Game } from '../Game';
import type { Province } from '../Province';
import type { NationId, ProvinceId } from '../types';

export interface Move {
  fromId: ProvinceId;
  toId: ProvinceId;
  troops: number;
}

export const isEnemy = (a: NationId, b: NationId): boolean =>
  b !== 'neutral' && a !== 'neutral' && sideOf(a) !== sideOf(b);

export function enemyNeighbours(game: Game, province: Province): Province[] {
  return game
    .neighborsOf(province.id)
    .map((id) => game.get(id))
    .filter(({ owner }) => isEnemy(province.owner, owner));
}

// Steps from every province to the nearest goal, across land that is not neutral.
export function distancesTo(game: Game, goals: ProvinceId[]): Map<ProvinceId, number> {
  const distance = new Map<ProvinceId, number>(goals.map((id) => [id, 0]));
  const queue = [...goals];
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const next of game.neighborsOf(id)) {
      if (distance.has(next) || game.get(next).owner === 'neutral') continue;
      distance.set(next, distance.get(id)! + 1);
      queue.push(next);
    }
  }
  return distance;
}

// Troops a province keeps at home: enough to hold off the strongest enemy next to it, at worst.
export function borderThreat(game: Game, province: Province): number {
  if (sideOf(province.owner) !== 'resistance') return 0;
  return threatsTo(game.war.fronts, province.id).reduce((sum, { troops }) => sum + troops, 0);
}

export function garrisonNeed(game: Game, province: Province, ignoring?: ProvinceId): number {
  const threat = enemyNeighbours(game, province)
    .filter(({ id }) => id !== ignoring)
    .reduce((max, { army }) => Math.max(max, army), borderThreat(game, province));
  return threat > 0 ? Math.max(1, Math.ceil(threat * 0.5)) : 0;
}

// Sends spare troops one step closer to the goals, from wherever nothing better can be done.
export function marchTowards(
  game: Game,
  movers: Province[],
  distance: Map<ProvinceId, number>,
  reserve: (province: Province) => number = () => 0,
): Move | null {
  let best: { move: Move; gain: number } | null = null;
  for (const province of movers) {
    const here = distance.get(province.id);
    if (here === undefined || here === 0) continue;
    const spare = province.army - Math.max(garrisonNeed(game, province), reserve(province));
    if (spare < 1) continue;
    for (const id of game.targetsOf(province.id)) {
      const next = game.get(id);
      const there = distance.get(id);
      if (next.owner !== province.owner || there === undefined || there >= here) continue;
      const gain = spare;
      if (!best || gain > best.gain)
        best = { move: { fromId: province.id, toId: id, troops: spare }, gain };
    }
  }
  return best?.move ?? null;
}
