import { FACTIONS } from '../../data/war/factions';
import { JOIN_AT } from '../../data/war/unitedFront';
import type { Game } from '../Game';
import type { NationId, ProvinceId, WarlordId } from '../types';
import {
  borderThreat,
  distancesTo,
  enemyNeighbours,
  garrisonNeed,
  isEnemy,
  marchTowards,
  readyUnits,
  type Move,
  type Unit,
} from './planning';

// Regional armies guard their own land and strike back only when the odds are clearly good;
// one that trusts the government little waits for better still.
const COUNTER_ODDS = 0.65;
const WARY_ODDS = 0.15;

const counterOdds = (game: Game, faction: NationId): number => {
  const trust = game.war.front.willingness[faction as WarlordId] ?? JOIN_AT;
  return COUNTER_ODDS + WARY_ODDS * (1 - Math.min(trust, JOIN_AT) / JOIN_AT);
};

export function nextAlliedMove(game: Game): Move | null {
  const own = readyUnits(game, (faction) => FACTIONS[faction].regional === true);
  // Half stays home whatever happens: these armies never stake their own province.
  const keep = ({ province, faction, army }: Unit) =>
    province.owner === faction ? Math.ceil(army / 2) : 0;

  // They strike from wherever they stand in the united front, so armies sent to a friend's
  // border fight there too; what is needed to hold the province they stand in stays behind.
  const athome = own.filter(({ province, faction }) => province.owner === faction);

  let best: { move: Move; odds: number } | null = null;
  for (const unit of own) {
    const { province, faction } = unit;
    const open = game.targetsOf(province.id, faction);
    for (const enemy of enemyNeighbours(game, province, faction)) {
      if (!open.includes(enemy.id)) continue;
      const troops = unit.army - Math.max(garrisonNeed(game, unit, enemy.id), keep(unit));
      if (troops < 1) continue;
      const odds = game.odds(province.id, enemy.id, troops, faction);
      if (odds >= counterOdds(game, faction) && (!best || odds > best.odds)) {
        best = { move: { fromId: province.id, toId: enemy.id, troops, faction }, odds };
      }
    }
  }
  if (best) return best.move;

  // Otherwise each army shifts its spare men towards the front, through land it may enter.
  const front = Array.from(game.provinces.values())
    .filter((province) => isEnemy('roc', province.owner) || borderThreat(game, province) > 0)
    .map(({ id }) => id);
  // A seat the government may move to is never left empty.
  const reserve = (unit: Unit) => {
    const { province, army } = unit;
    const lastThere = province.total === army && game.nations.roc.seatedAt(province.id);
    return Math.max(keep(unit), lastThere ? 1 : 0);
  };
  // Armies in the united front march through any land they may enter.
  const open = ({ faction }: Unit, id: ProvinceId) => game.canEnter(faction, id);
  return (
    marchTowards(game, own, distancesTo(game, front), reserve, open) ??
    lendTroops(game, athome, keep)
  );
}

// An army in the united front sends what it can spare to a friend's threatened province.
function lendTroops(game: Game, own: Unit[], keep: (unit: Unit) => number): Move | null {
  for (const unit of own) {
    const { province, faction } = unit;
    const spare = unit.army - Math.max(garrisonNeed(game, unit), keep(unit));
    if (spare < 1) continue;
    for (const id of game.targetsOf(province.id, faction)) {
      const to = game.get(id);
      if (to.owner === faction || game.isAttack(faction, id)) continue;
      const needed = garrisonNeed(game, { province: to, faction, army: 0 });
      if (to.total < needed) {
        return { fromId: province.id, toId: id, troops: spare, faction };
      }
    }
  }
  return null;
}
