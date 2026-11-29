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
  pool,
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

export function nextAlliedMoves(game: Game, given: Move[]): Move[] {
  const own = readyUnits(game, (faction) => FACTIONS[faction].regional === true, given);
  // Half stays home whatever happens: these armies never stake their own province.
  const keep = ({ province, faction, army, leaving }: Unit) =>
    province.owner === faction ? Math.ceil((army + leaving) / 2) : 0;

  // They strike from wherever they stand in the united front, so armies sent to a friend's
  // border fight there too; what is needed to hold the province they stand in stays behind.
  const athome = own.filter(({ province, faction }) => province.owner === faction);

  // Armies on several sides of an enemy province can attack it together.
  const offers = new Map<ProvinceId, { unit: Unit; troops: number }[]>();
  for (const unit of own) {
    const { province, faction } = unit;
    const open = game.targetsOf(province.id, faction);
    for (const enemy of enemyNeighbours(game, province, faction)) {
      if (!open.includes(enemy.id) || given.some(({ toId }) => toId === enemy.id)) continue;
      const troops = unit.army - Math.max(garrisonNeed(game, unit, enemy.id), keep(unit));
      if (troops < 1) continue;
      offers.set(enemy.id, [...(offers.get(enemy.id) ?? []), { unit, troops }]);
    }
  }
  let best: { orders: Move[]; odds: number } | null = null;
  for (const [toId, offered] of offers) {
    // The army that trusts the government least sets how sure the whole must be.
    const wariest = Math.max(...offered.map(({ unit }) => counterOdds(game, unit.faction)));
    const plan = pool(game, given, offered, toId, wariest);
    if (plan && (!best || plan.odds > best.odds)) best = plan;
  }
  if (best) return best.orders;

  // Otherwise each army shifts its spare men towards the front, through land it may enter.
  const front = Array.from(game.provinces.values())
    .filter((province) => isEnemy('roc', province.owner) || borderThreat(game, province) > 0)
    .map(({ id }) => id);
  // A seat the government may move to is never left empty.
  const reserve = (unit: Unit) => {
    const { province, army, leaving } = unit;
    const lastThere = province.total - leaving === army && game.nations.roc.seatedAt(province.id);
    return Math.max(keep(unit), lastThere ? 1 : 0);
  };
  // Armies in the united front march through any land they may enter.
  const open = ({ faction }: Unit, id: ProvinceId) => game.canEnter(faction, id);
  const move =
    marchTowards(game, own, distancesTo(game, front), reserve, open) ??
    lendTroops(game, athome, keep);
  return move ? [move] : [];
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
      const needed = garrisonNeed(game, { province: to, faction, army: 0, leaving: 0 });
      if (to.total < needed) {
        return { fromId: province.id, toId: id, troops: spare, faction };
      }
    }
  }
  return null;
}
