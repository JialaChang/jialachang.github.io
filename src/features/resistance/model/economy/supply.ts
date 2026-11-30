import { ADJACENCY } from '../../data/map/mapData';
import { LANDING_SITES, sideOf } from '../../data/war/factions';
import { joinedByLine, lineEdgesAt } from '../../data/map/routes';
import { ALLIES } from '../../data/war/unitedFront';
import type { Game } from '../Game';
import { isMunicipalityId } from '../Province';
import type { GameEvent, NationId, ProvinceId } from '../types';
import { inFront, isWarlord, WARLORD_IDS } from '../politics/unitedFront';

// What being cut off costs: strength in battle, and the share of troops lost each month.
export const CUT_OFF_QUALITY = 0.8;
export const CUT_OFF_ATTRITION = 0.1;

// The province a municipality lies in.
export const hostOf = (city: ProvinceId): ProvinceId => ADJACENCY[city][0]!;

// Factions that share their supply lines: the united front is one, each outsider its own.
function groupOf(game: Game, owner: NationId): NationId {
  if (sideOf(owner) === 'japan') return 'jap';
  return inFront(game.war.front, owner) ? 'roc' : owner;
}

function sourcesOf(game: Game, group: NationId): ProvinceId[] {
  if (group === 'jap') return [...LANDING_SITES, ...game.war.footholds];
  const homes = WARLORD_IDS.filter((id) => groupOf(game, id) === group).flatMap(
    (id) => ALLIES[id].home,
  );
  if (!isWarlord(group)) {
    // The cities it may yet move to are depots too, so losing the capital's surroundings does
    // not starve the whole rear.
    const seats = game.nations.roc.seats;
    const held = seats.filter(({ hostId }) => inFront(game.war.front, game.get(hostId).owner));
    homes.push(...held.flatMap(({ hostId }) => [hostId, ...seatProvince(hostId)]));
  }
  return homes;
}

const seatProvince = (hostId: ProvinceId): ProvinceId[] =>
  isMunicipalityId(hostId) ? [hostOf(hostId)] : [];

// Provinces Japan holds along a railway or river that runs back to one of its sources. Its armies
// are strung along these lines and cannot supply themselves far from them.
export function japaneseTrunk(game: Game): Set<ProvinceId> {
  const edges = lineEdgesAt(game.turnNumber);
  const own = (id: ProvinceId) => game.provinces.has(id) && sideOf(game.get(id).owner) === 'japan';
  const queue = [...new Set(sourcesOf(game, 'jap'))].filter(own);
  const trunk = new Set(queue);
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const next of game.neighborsOf(id)) {
      if (trunk.has(next) || !own(next) || !joinedByLine(edges, id, next)) continue;
      trunk.add(next);
      queue.push(next);
    }
  }
  return trunk;
}

// Land one step off the line is still fed from it, along with the cities inside.
function japaneseSupply(game: Game): Set<ProvinceId> {
  const own = (id: ProvinceId) => sideOf(game.get(id).owner) === 'japan';
  const trunk = japaneseTrunk(game);
  const supplied = new Set(trunk);
  for (const id of trunk) {
    for (const next of game.neighborsOf(id)) if (own(next)) supplied.add(next);
  }
  for (const id of [...supplied]) {
    for (const next of game.neighborsOf(id)) {
      if (isMunicipalityId(next) && hostOf(next) === id && own(next)) supplied.add(next);
    }
  }
  return supplied;
}

// Every province whose owner can trace a line back to one of its sources.
export function suppliedProvinces(game: Game): Set<ProvinceId> {
  const supplied = japaneseSupply(game);
  const groups = new Set<NationId>();
  for (const { owner } of game.provinces.values()) {
    if (sideOf(owner) !== 'japan' && owner !== 'neutral') groups.add(groupOf(game, owner));
  }

  for (const group of groups) {
    const own = (id: ProvinceId) =>
      game.provinces.has(id) && groupOf(game, game.get(id).owner) === group;
    const queue = [...new Set(sourcesOf(game, group))].filter(own);
    for (const id of queue) supplied.add(id);

    while (queue.length > 0) {
      const id = queue.shift()!;
      for (const next of game.neighborsOf(id)) {
        if (supplied.has(next) || !own(next)) continue;
        supplied.add(next);
        queue.push(next);
      }
    }
  }
  return supplied;
}

export type SupplyStatus = 'ok' | 'cut' | 'neutral';

export function supplyStatus(game: Game, id: ProvinceId, supplied: Set<ProvinceId>): SupplyStatus {
  if (game.get(id).owner === 'neutral') return 'neutral';
  return supplied.has(id) ? 'ok' : 'cut';
}

// Troops cut off from their sources waste away.
export function starve(game: Game): GameEvent[] {
  const supplied = suppliedProvinces(game);
  const lost = { resistance: [] as string[], japan: [] as string[] };
  const total = { resistance: 0, japan: 0 };
  for (const province of game.provinces.values()) {
    const side = sideOf(province.owner);
    if (side === 'neutral' || supplied.has(province.id)) continue;
    let loss = 0;
    for (const [, force] of province.garrisons()) {
      const wasted = Math.floor(force.army * CUT_OFF_ATTRITION);
      force.army -= wasted;
      loss += wasted;
    }
    if (loss <= 0) continue;
    lost[side].push(province.name);
    total[side] += loss;
  }
  return (['resistance', 'japan'] as const)
    .filter((side) => total[side] > 0)
    .map((side) => ({
      kind: 'retreat',
      text: `${side === 'japan' ? '日軍' : '我軍'}補給斷絕：${lost[side].join('、')}減員 ${total[side]} 萬。`,
    }));
}
