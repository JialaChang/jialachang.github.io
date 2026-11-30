import { ASSAULT_STRENGTH, qualityOf, sideOf } from '../../data/war/factions';
import { crossesRiver, TERRAIN_DEFENCE, terrainOf } from '../../data/map/provinces';
import { RIVER_BONUS, type BattleInput } from './combat';
import type { Game } from '../Game';
import { CUT_OFF_QUALITY } from '../economy/supply';
import type { NationId, Order, ProvinceId } from '../types';
import { adjustQuality } from '../story/war';

export function qualityIn(
  game: Game,
  nation: NationId,
  battlefield: ProvinceId,
  supplied: boolean,
): number {
  const quality = adjustQuality(game, nation, qualityOf(nation, game.turnNumber), battlefield);
  return supplied ? quality : quality * CUT_OFF_QUALITY;
}

// The defenders fight together, each at its own strength.
export function defenceQuality(game: Game, id: ProvinceId, supplied: boolean): number {
  const province = game.get(id);
  const total = province.total;
  if (total === 0) return qualityIn(game, province.owner, id, supplied);
  return province
    .garrisons()
    .reduce(
      (sum, [faction, { army }]) => sum + (qualityIn(game, faction, id, supplied) * army) / total,
      0,
    );
}

// Guerrillas in a province fight beside the government's attack on it.
export function bandHelping(game: Game, faction: NationId, toId: ProvinceId): number {
  const helps = faction === 'roc' && game.isAttack(faction, toId);
  return helps ? (game.war.bands[toId] ?? 0) : 0;
}

// The battle when every one of these orders, all sent against the same province, goes in
// together: the quality is their average, and a river counts only if all cross it.
export function assaultInput(game: Game, orders: Order[]): BattleInput {
  const toId = orders[0]!.toId;
  const supplied = game.supplied();
  const troops = orders.reduce((sum, order) => sum + order.troops, 0);
  const quality = orders.reduce(
    (sum, { fromId, faction, troops: sent }) =>
      sum +
      (qualityIn(game, faction, toId, supplied.has(fromId)) *
        ASSAULT_STRENGTH[sideOf(faction)] *
        sent) /
        troops,
    0,
  );
  const helped = orders.some(({ faction }) => bandHelping(game, faction, toId) > 0);
  const crossing = orders.every(({ fromId }) => crossesRiver(fromId, toId));
  return {
    attackers: troops + (helped ? (game.war.bands[toId] ?? 0) : 0),
    defenders: game.get(toId).total,
    attackQuality: quality,
    defenseQuality: defenceQuality(game, toId, supplied.has(toId)),
    defenseBonus: TERRAIN_DEFENCE[terrainOf(toId)] * (crossing ? RIVER_BONUS : 1),
  };
}

// Japanese troops from off the map, who come straight from their own bases.
export function abroadInput(game: Game, toId: ProvinceId, troops: number): BattleInput {
  const to = game.get(toId);
  return {
    attackers: troops,
    defenders: to.total,
    attackQuality: qualityIn(game, 'jap', toId, true),
    defenseQuality: defenceQuality(game, toId, game.supplied().has(toId)),
    defenseBonus: TERRAIN_DEFENCE[terrainOf(toId)],
  };
}
