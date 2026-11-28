import type { Game } from '../Game';
import { nextAlliedMove } from './alliedAI';
import { nextJapanMove } from './japanAI';
import type { Move } from './planning';

export type { Move } from './planning';

// A runaway guard: no phase needs anywhere near this many moves.
export const MAX_MOVES_PER_PHASE = 80;

export function nextAiMove(game: Game): Move | null {
  if (game.ended) return null;
  if (game.phase === 'allies') return nextAlliedMove(game);
  if (game.phase === 'jap') return nextJapanMove(game);
  return null;
}
