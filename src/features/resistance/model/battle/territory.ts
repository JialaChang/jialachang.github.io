import { CONQUEST_RISE } from '../../data/war/diplomacy';
import { sideOf } from '../../data/war/factions';
import { shift } from '../politics/attitudes';
import type { Game } from '../Game';
import { moveGovernment } from '../politics/government';
import { bleed, retreat } from './losses';
import { publishOnce } from '../story/news';
import { checkOutcome } from '../story/outcome';
import type { Province } from '../Province';
import type { GameEvent, NationId } from '../types';
import { inFront } from '../politics/unitedFront';

// Hands a province to the winner and reports whatever its fall brings about.
export function capture(
  game: Game,
  to: Province,
  winner: NationId,
  troops: number,
  defenderLoss: number,
): GameEvent[] {
  const events: GameEvent[] = [];
  const previousSide = sideOf(to.owner);
  bleed(to, defenderLoss);
  for (const [faction, force] of to.garrisons()) {
    const fallBack = retreat(game, to, faction, force.army);
    if (fallBack) events.push(fallBack);
  }

  const side = sideOf(winner);
  if (previousSide === 'japan') game.war.retaken.add(to.id);
  else if (side === 'japan') shift(game, 'japan', CONQUEST_RISE);
  to.forces = {};
  to.cede(holderAfter(game, to, winner));
  to.force(winner).army = troops;

  if (to.id === 'nanjing') {
    if (side === 'japan') events.push(...publishOnce(game, 'nanjing'));
    else if (previousSide === 'japan') events.push(...publishOnce(game, 'nanjingRetaken'));
  }
  if (side === 'japan') events.push(...moveGovernment(game, to.id));

  events.push(...checkOutcome(game));
  return events;
}

// Land goes back to the friend whose home it is. Otherwise the winner holds it, though
// what a client state takes belongs to Japan.
function holderAfter(game: Game, { home }: Province, winner: NationId): NationId {
  if (sideOf(winner) === 'japan') return sideOf(home) === 'japan' ? home : 'jap';
  const { front } = game.war;
  const friend = home === winner || (inFront(front, home) && inFront(front, winner));
  return sideOf(home) === 'resistance' && friend ? home : winner;
}
