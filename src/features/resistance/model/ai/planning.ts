import { sideOf } from '../../data/war/factions';
import { threatsTo } from '../borderFronts';
import type { Game } from '../Game';
import type { Province } from '../Province';
import type { NationId, ProvinceId } from '../types';

export interface Move {
  fromId: ProvinceId;
  toId: ProvinceId;
  troops: number;
  faction: NationId;
}

// One faction's force that can still act this turn.
export interface Unit {
  province: Province;
  faction: NationId;
  army: number;
}

export function readyUnits(game: Game, commands: (faction: NationId) => boolean): Unit[] {
  return Array.from(game.provinces.values()).flatMap((province) =>
    province
      .garrisons()
      .filter(([faction, { acted }]) => commands(faction) && !acted)
      .map(([faction, { army }]) => ({ province, faction, army })),
  );
}

export const isEnemy = (a: NationId, b: NationId): boolean =>
  b !== 'neutral' && a !== 'neutral' && sideOf(a) !== sideOf(b);

export function enemyNeighbours(game: Game, province: Province, faction: NationId): Province[] {
  return game
    .neighborsOf(province.id)
    .map((id) => game.get(id))
    .filter(({ owner }) => isEnemy(faction, owner));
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

export function borderThreat(game: Game, province: Province): number {
  if (sideOf(province.owner) !== 'resistance') return 0;
  return threatsTo(game.war.fronts, province.id).reduce((sum, { troops }) => sum + troops, 0);
}

// Troops a force keeps at home so that, with the friends beside it, the province can hold off
// the strongest enemy next to it, at worst.
export function garrisonNeed(
  game: Game,
  { province, faction, army }: Unit,
  ignoring?: ProvinceId,
): number {
  const threat = enemyNeighbours(game, province, faction)
    .filter(({ id }) => id !== ignoring)
    .reduce((max, { total }) => Math.max(max, total), borderThreat(game, province));
  if (threat <= 0) return 0;
  const need = Math.max(1, Math.ceil(threat * 0.5));
  return Math.max(0, need - (province.total - army));
}

// Sends spare troops one step closer to the goals, from wherever nothing better can be done.
export function marchTowards(
  game: Game,
  movers: Unit[],
  distance: Map<ProvinceId, number>,
  reserve: (unit: Unit) => number = () => 0,
  // Which friendly provinces the force may march through.
  through: (unit: Unit, id: ProvinceId) => boolean = () => true,
): Move | null {
  let best: { move: Move; gain: number } | null = null;
  for (const unit of movers) {
    const { province, faction } = unit;
    const here = distance.get(province.id);
    if (here === undefined || here === 0) continue;
    const spare = unit.army - Math.max(garrisonNeed(game, unit), reserve(unit));
    if (spare < 1) continue;
    for (const id of game.targetsOf(province.id, faction)) {
      const there = distance.get(id);
      if (game.isAttack(faction, id) || there === undefined || there >= here) continue;
      if (!through(unit, id)) continue;
      const gain = spare;
      if (!best || gain > best.gain)
        best = { move: { fromId: province.id, toId: id, troops: spare, faction }, gain };
    }
  }
  return best?.move ?? null;
}
