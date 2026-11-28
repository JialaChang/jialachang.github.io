import { campaignTargets, japaneseReach } from '../../data/campaigns';
import type { Game } from '../Game';
import { isMunicipalityId } from '../Province';
import { isBlocked } from '../supply';
import {
  distancesTo,
  enemyNeighbours,
  garrisonNeed,
  isEnemy,
  marchTowards,
  type Move,
} from './planning';

// Odds Japan wants before attacking: lowest on a campaign's route, higher for an easy gain within
// the ground it has fought over, and near certain anywhere else, so an undefended rear still falls.
const CAMPAIGN_ODDS = 0.6;
const WITHIN_REACH_ODDS = 0.8;
const BEYOND_REACH_ODDS = 0.95;

// Japan's next move this phase, or null when it has nothing worth doing.
export function nextJapanMove(game: Game): Move | null {
  const own = Array.from(game.provinces.values()).filter(
    ({ owner, acted, army }) => owner === 'jap' && !acted && army > 0,
  );
  const targets = campaignTargets(game.turnNumber).filter((id) =>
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
  const supplied = game.supplied();
  for (const province of own) {
    // From here the army can push on without leaving its supplies behind.
    const carries = supplied.has(province.id) && !isBlocked(game, province.id);
    const open = game.targetsOf(province.id);
    for (const enemy of enemyNeighbours(game, province)) {
      if (!open.includes(enemy.id)) continue;
      const troops = province.army - garrisonNeed(game, province, enemy.id);
      if (troops < 1) continue;
      const odds = game.odds(province.id, enemy.id, troops);
      const onRoute = targets.includes(enemy.id);
      // A city inside the province is fed from it either way.
      const unfed = !carries && !isMunicipalityId(enemy.id);
      const needed = unfed
        ? BEYOND_REACH_ODDS
        : onRoute
          ? CAMPAIGN_ODDS
          : reach.has(enemy.id)
            ? WITHIN_REACH_ODDS
            : BEYOND_REACH_ODDS;
      if (odds < needed) continue;
      // Campaign targets first, then whatever brings the army closer to them.
      const closer = (distance.get(province.id) ?? 0) - (distance.get(enemy.id) ?? 0);
      const score = odds + (onRoute ? 2 : 0) + closer * 0.5;
      if (!best || score > best.score) {
        best = { move: { fromId: province.id, toId: enemy.id, troops }, score };
      }
    }
  }
  if (best) return best.move;

  return marchTowards(game, own, distance);
}
