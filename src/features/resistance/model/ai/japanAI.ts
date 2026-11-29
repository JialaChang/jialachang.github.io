import { campaignTargets, japaneseReach } from '../../data/war/campaigns';
import { sideOf } from '../../data/war/factions';
import type { Game } from '../Game';
import { isMunicipalityId } from '../Province';
import { joinedByLine, lineEdgesAt } from '../../data/map/routes';
import { hostOf, japaneseTrunk } from '../supply';
import type { ProvinceId } from '../types';
import {
  distancesTo,
  enemyNeighbours,
  garrisonNeed,
  isEnemy,
  marchTowards,
  readyUnits,
  type Move,
  type Unit,
} from './planning';

// Odds Japan wants before attacking: lowest on a campaign's route, higher for an easy gain within
// the ground it has fought over, and near certain anywhere else, so an undefended rear still falls.
const CAMPAIGN_ODDS = 0.6;
const WITHIN_REACH_ODDS = 0.8;
const BEYOND_REACH_ODDS = 0.95;

// What each province keeps at home when the rest marches on.
const REAR_GUARD = 2;

// The share of a client state's troops that may go out to fight beside Japan's.
const SORTIE = 0.4;
// How much each point of intensity above or below the usual moves the odds Japan will accept.
const INTENSITY_ODDS = 0.25;

// A city left inside land Japan already holds is taken at lower odds, and before the rest.
const POCKET_ODDS = 0.5;
const POCKET_BONUS = 1;

// Japan prefers to advance along a railway or river, where it can keep its army fed.
const LINE_BONUS = 0.3;

const isPocket = (game: Game, id: ProvinceId): boolean =>
  isMunicipalityId(id) && sideOf(game.get(hostOf(id)).owner) === 'japan';

// Japan's next move, or null when none is worth making.
export function nextJapanMove(game: Game): Move | null {
  const own = readyUnits(game, (faction) => sideOf(faction) === 'japan');
  const targets = campaignTargets(game.turnNumber, game.war.shanghaiRepelled).filter((id) =>
    isEnemy('jap', game.get(id).owner),
  );
  const reach = japaneseReach(game.turnNumber);
  for (const id of game.war.footholds) reach.add(id);
  const goals =
    targets.length > 0
      ? targets
      : Array.from(game.provinces.values())
          .filter(({ owner }) => isEnemy('jap', owner))
          .map(({ id }) => id);
  const distance = distancesTo(game, goals);

  let best: { move: Move; score: number } | null = null;
  const trunk = japaneseTrunk(game);
  const edges = lineEdgesAt(game.turnNumber);
  for (const unit of own) {
    const { province, faction } = unit;
    // Armies on a railway or river can push on without leaving their supplies behind.
    const carries = trunk.has(province.id);
    const open = game.targetsOf(province.id, faction);
    for (const enemy of enemyNeighbours(game, province, faction)) {
      if (!open.includes(enemy.id)) continue;
      // A client state sends only a part of its force out; the rest stays on garrison.
      const spare = unit.army - garrisonNeed(game, unit, enemy.id);
      const troops = faction === 'jap' ? spare : Math.min(spare, Math.floor(unit.army * SORTIE));
      if (troops < 1) continue;
      const odds = game.odds(province.id, enemy.id, troops, faction);
      const onRoute = targets.includes(enemy.id);
      // A city inside the province is fed from it either way.
      const unfed = !carries && !isMunicipalityId(enemy.id);
      const needed = isPocket(game, enemy.id)
        ? POCKET_ODDS
        : unfed
          ? BEYOND_REACH_ODDS
          : onRoute
            ? CAMPAIGN_ODDS
            : reach.has(enemy.id)
              ? WITHIN_REACH_ODDS
              : BEYOND_REACH_ODDS;
      // A government set on the war accepts worse odds, and one weary of it, better.
      if (odds < needed - (game.japanIntensity - 1) * INTENSITY_ODDS) continue;
      // Campaign targets first, then whatever brings the army closer to them.
      const closer = (distance.get(province.id) ?? 0) - (distance.get(enemy.id) ?? 0);
      const score =
        odds +
        (onRoute ? 2 : 0) +
        (isPocket(game, enemy.id) ? POCKET_BONUS : 0) +
        (joinedByLine(edges, province.id, enemy.id) ? LINE_BONUS : 0) +
        closer * 0.5;
      if (!best || score > best.score) {
        best = { move: { fromId: province.id, toId: enemy.id, troops, faction }, score };
      }
    }
  }
  if (best) return best.move;

  // Troops marching to the front leave a few behind in every province, so that the rear does not
  // fall to the first force that walks in.
  const rearGuard = ({ province }: Unit) => (isMunicipalityId(province.id) ? 1 : REAR_GUARD);
  return marchTowards(
    game,
    own.filter(({ faction }) => faction === 'jap'),
    distance,
    rearGuard,
  );
}
