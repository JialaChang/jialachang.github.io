import { ADJACENCY } from '../data/mapData';
import { LANDING_SITES, sideOf } from '../data/factions';
import { ALLIES } from '../data/unitedFront';
import type { Game } from './Game';
import { isMunicipalityId } from './Province';
import type { NationId, ProvinceId } from './types';
import { inFront, isWarlord, WARLORD_IDS } from './unitedFront';

// What being cut off costs: strength in battle, and the share of troops lost each month.
export const CUT_OFF_QUALITY = 0.8;
export const CUT_OFF_ATTRITION = 0.1;

// The province a municipality lies in.
export const hostOf = (city: ProvinceId): ProvinceId => ADJACENCY[city][0]!;

export const citiesIn = (game: Game, id: ProvinceId): ProvinceId[] =>
  game.neighborsOf(id).filter((other) => isMunicipalityId(other) && hostOf(other) === id);

// An enemy holding a city inside a province stops it passing supply on or raising troops.
export function isBlocked(game: Game, id: ProvinceId): boolean {
  if (isMunicipalityId(id)) return false;
  const side = sideOf(game.get(id).owner);
  return citiesIn(game, id).some((city) => {
    const holder = sideOf(game.get(city).owner);
    return holder !== side && holder !== 'neutral';
  });
}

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

// Every province whose owner can trace a line back to one of its sources.
export function suppliedProvinces(game: Game): Set<ProvinceId> {
  const supplied = new Set<ProvinceId>();
  const groups = new Set<NationId>();
  for (const { owner } of game.provinces.values()) {
    if (owner !== 'neutral') groups.add(groupOf(game, owner));
  }

  for (const group of groups) {
    const own = (id: ProvinceId) =>
      game.provinces.has(id) && groupOf(game, game.get(id).owner) === group;
    const queue = [...new Set(sourcesOf(game, group))].filter(own);
    // The government's own seat keeps its line open even with a city beside it lost.
    const seat = group === 'roc' ? game.nations.roc.capital : null;
    const alwaysOpen = new Set(seat ? seatProvince(seat.hostId) : []);
    for (const id of queue) supplied.add(id);

    while (queue.length > 0) {
      const id = queue.shift()!;
      const blocked = !alwaysOpen.has(id) && isBlocked(game, id);
      // A blocked province still feeds the cities inside it.
      const onward = blocked ? citiesIn(game, id) : game.neighborsOf(id);
      for (const next of onward) {
        if (supplied.has(next) || !own(next)) continue;
        supplied.add(next);
        queue.push(next);
      }
    }
  }
  return supplied;
}

export type SupplyStatus = 'ok' | 'blocked' | 'cut' | 'neutral';

export function supplyStatus(game: Game, id: ProvinceId, supplied: Set<ProvinceId>): SupplyStatus {
  if (game.get(id).owner === 'neutral') return 'neutral';
  if (!supplied.has(id)) return 'cut';
  return isBlocked(game, id) ? 'blocked' : 'ok';
}
