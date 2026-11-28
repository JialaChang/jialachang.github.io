import { FACTIONS } from '../../data/factions';
import type { Game } from '../Game';
import type { Province } from '../Province';
import {
  borderThreat,
  distancesTo,
  enemyNeighbours,
  garrisonNeed,
  isEnemy,
  marchTowards,
  type Move,
} from './planning';

// Regional armies guard their own land and strike back only when the odds are clearly good.
const COUNTER_ODDS = 0.65;

export function nextAlliedMove(game: Game): Move | null {
  const own = Array.from(game.provinces.values()).filter(
    ({ owner, acted, army }) => FACTIONS[owner].regional && !acted && army > 0,
  );

  let best: { move: Move; odds: number } | null = null;
  for (const province of own) {
    const open = game.targetsOf(province.id);
    for (const enemy of enemyNeighbours(game, province)) {
      if (!open.includes(enemy.id)) continue;
      // Half stays home whatever happens: these armies never stake their own province.
      const keep = Math.max(garrisonNeed(game, province, enemy.id), Math.ceil(province.army / 2));
      const troops = province.army - keep;
      if (troops < 1) continue;
      const odds = game.odds(province.id, enemy.id, troops);
      if (odds >= COUNTER_ODDS && (!best || odds > best.odds)) {
        best = { move: { fromId: province.id, toId: enemy.id, troops }, odds };
      }
    }
  }
  if (best) return best.move;

  // Otherwise each army shifts its men towards whichever of its provinces faces Japan.
  const front = Array.from(game.provinces.values())
    .filter((province) => isEnemy('roc', province.owner) || borderThreat(game, province) > 0)
    .map(({ id }) => id);
  // A seat the government may move to is never left empty.
  const reserve = ({ id }: Province) => (game.nations.roc.seatedAt(id) ? 1 : 0);
  return marchTowards(game, own, distancesTo(game, front), reserve);
}
