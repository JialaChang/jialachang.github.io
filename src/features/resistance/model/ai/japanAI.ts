import { campaignTargets, japaneseReach } from '../../data/war/campaigns';
import { sideOf } from '../../data/war/factions';
import type { Game } from '../Game';
import { isMunicipalityId } from '../Province';
import { joinedByLine, lineEdgesAt } from '../../data/map/routes';
import { hostOf, japaneseTrunk } from '../economy/supply';
import type { ProvinceId } from '../types';
import {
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

// Odds Japan wants before attacking: lowest on a campaign's route, higher for an easy gain within
// the ground it has fought over, and near certain anywhere else, so an undefended rear still falls.
const CAMPAIGN_ODDS = 0.6;
const WITHIN_REACH_ODDS = 0.8;
const BEYOND_REACH_ODDS = 0.95;
// Beyond that ground it takes only a province left bare on the edge of it: it never had the
// supplies to fight its way into the interior, one province after another.

// What each province keeps at home when the rest marches on.
const REAR_GUARD = 2;

// The share of a client state's troops that may go out to fight beside Japan's.
const SORTIE = 0.4;
// How much each point of intensity above or below the usual moves the odds Japan will accept.
const INTENSITY_ODDS = 0.25;

// A city left inside land Japan already holds is taken at lower odds, and before the rest.
const POCKET_ODDS = 0.5;
// What a small force sent against one needs, so that it is not thrown away.
const SIEGE_ODDS = 0.85;
const POCKET_BONUS = 1;

// Japan prefers to advance along a railway or river, where it can keep its army fed.
const LINE_BONUS = 0.3;

const isPocket = (game: Game, id: ProvinceId): boolean =>
  isMunicipalityId(id) && sideOf(game.get(hostOf(id)).owner) === 'japan';

// Japan's next orders: a joint attack on one province, or one march towards the front; none
// when nothing is worth doing. `given` holds the orders it has already given this month.
export function nextJapanMoves(game: Game, given: Move[]): Move[] {
  const own = readyUnits(game, (faction) => sideOf(faction) === 'japan', given);
  const targets = campaignTargets(game.turnNumber, game.war.shanghaiRepelled).filter((id) =>
    isEnemy('jap', game.get(id).owner),
  );
  const reach = japaneseReach(game.turnNumber);
  for (const id of game.war.footholds) reach.add(id);
  // Between campaigns the army presses only on ground it has fought over; the far interior,
  // beyond its railways and rivers, was never its aim.
  const enemies = Array.from(game.provinces.values())
    .filter(({ owner }) => isEnemy('jap', owner))
    .map(({ id }) => id);
  const nearby = enemies.filter((id) => reach.has(id));
  const goals = targets.length > 0 ? targets : nearby.length > 0 ? nearby : enemies;
  const distance = distancesTo(game, goals);
  const trunk = japaneseTrunk(game);
  const edges = lineEdgesAt(game.turnNumber);

  // A client state sends only a part of its force out; the rest stays on garrison.
  const spareOf = (unit: Unit, toId: ProvinceId): number => {
    const spare = unit.army - garrisonNeed(game, unit, toId);
    return unit.faction === 'jap' ? spare : Math.min(spare, Math.floor(unit.army * SORTIE));
  };

  // A city inside land Japan already holds falls to the least force that is sure to take it, so
  // that a march on the main front never leaves it standing.
  for (const unit of own) {
    for (const enemy of enemyNeighbours(game, unit.province, unit.faction)) {
      if (given.some(({ toId }) => toId === enemy.id)) continue;
      if (
        !isPocket(game, enemy.id) ||
        !game.targetsOf(unit.province.id, unit.faction).includes(enemy.id)
      )
        continue;
      // It takes so few men that the province they leave is not weakened to speak of.
      const spare = unit.army - 1;
      for (let troops = 1; troops <= spare; troops++) {
        if (game.odds(unit.province.id, enemy.id, troops, unit.faction, given) >= SIEGE_ODDS) {
          return [{ fromId: unit.province.id, toId: enemy.id, troops, faction: unit.faction }];
        }
      }
    }
  }

  // Every army next to a province can be sent at it together.
  const offers = new Map<ProvinceId, { unit: Unit; troops: number }[]>();
  for (const unit of own) {
    const open = game.targetsOf(unit.province.id, unit.faction);
    for (const enemy of enemyNeighbours(game, unit.province, unit.faction)) {
      if (!open.includes(enemy.id) || given.some(({ toId }) => toId === enemy.id)) continue;
      const troops = spareOf(unit, enemy.id);
      if (troops < 1) continue;
      offers.set(enemy.id, [...(offers.get(enemy.id) ?? []), { unit, troops }]);
    }
  }

  let best: { orders: Move[]; score: number } | null = null;
  for (const [toId, offered] of offers) {
    const lead = [...offered].sort((a, b) => b.troops - a.troops)[0]!.unit;
    const onRoute = targets.includes(toId);
    // Armies on a railway or river can push on without leaving their supplies behind; a city
    // inside the province is fed from it either way.
    const unfed = !trunk.has(lead.province.id) && !isMunicipalityId(toId);
    const beyond = unfed || !reach.has(toId);
    const bareEdge =
      game.get(toId).total === 0 && game.neighborsOf(toId).some((id) => reach.has(id));
    if (beyond && !isPocket(game, toId) && !bareEdge) continue;
    const needed = isPocket(game, toId)
      ? POCKET_ODDS
      : beyond
        ? BEYOND_REACH_ODDS
        : onRoute
          ? CAMPAIGN_ODDS
          : WITHIN_REACH_ODDS;
    // A government set on the war accepts worse odds, and one weary of it, better; but however
    // eager, it does not throw its army into the far interior.
    const eagerness = beyond ? 0 : (game.japanIntensity - 1) * INTENSITY_ODDS;
    const plan = pool(game, given, offered, toId, needed - eagerness);
    if (!plan) continue;
    // Campaign targets first, then whatever brings the army closer to them.
    const closer = (distance.get(lead.province.id) ?? 0) - (distance.get(toId) ?? 0);
    const score =
      plan.odds +
      (onRoute ? 2 : 0) +
      (isPocket(game, toId) ? POCKET_BONUS : 0) +
      (joinedByLine(edges, lead.province.id, toId) ? LINE_BONUS : 0) +
      closer * 0.5;
    if (!best || score > best.score) best = { orders: plan.orders, score };
  }
  if (best) return best.orders;

  // Troops marching to the front leave a few behind in every province, so that the rear does not
  // fall to the first force that walks in.
  const rearGuard = ({ province }: Unit) => (isMunicipalityId(province.id) ? 1 : REAR_GUARD);
  const march = marchTowards(
    game,
    own.filter(({ faction }) => faction === 'jap'),
    distance,
    rearGuard,
  );
  return march ? [march] : [];
}
