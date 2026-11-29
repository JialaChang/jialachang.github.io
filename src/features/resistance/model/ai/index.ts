import type { Game } from '../Game';
import type { Order } from '../types';
import { nextAlliedMoves } from './alliedAI';
import { nextJapanMoves } from './japanAI';
import type { Move } from './planning';

export type { Move } from './planning';

// A runaway guard: no side needs anywhere near this many rounds of orders in a month.
const MAX_ROUNDS = 80;

function plan(game: Game, next: (game: Game, given: Move[]) => Move[]): Order[] {
  const given: Move[] = [];
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const more = next(game, given);
    if (more.length === 0) break;
    given.push(...more);
  }
  return given;
}

// The orders the regional armies and Japan give for the month, each made without knowing the
// others' and from the way things stand now.
export function computerOrders(game: Game): Order[] {
  if (game.ended) return [];
  return [...plan(game, nextAlliedMoves), ...plan(game, nextJapanMoves)];
}
