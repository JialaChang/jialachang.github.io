import { MAX_MOVES_PER_PHASE, nextAiMove, type Move } from './ai';
import type { Game } from './Game';
import type { ChoiceId, GameEvent } from './types';

export type PlayerStrategy = (game: Game) => Move | null;

// Plays the computer's phases to their end, for tests and for skipping the replay.
export function playAiPhase(game: Game, onEvent: (event: GameEvent) => void = () => {}): void {
  for (let i = 0; i < MAX_MOVES_PER_PHASE; i++) {
    const move = nextAiMove(game);
    if (!move) return;
    game.execAction(move.fromId, move.toId, move.troops).forEach(onEvent);
  }
}

// Plays a whole game with a scripted government, for balance checks.
export function playOut(
  game: Game,
  player: PlayerStrategy,
  onEvent: (event: GameEvent) => void = () => {},
  choice: ChoiceId = 'hold',
): void {
  while (!game.ended) {
    while (game.bulletins.length > 0) {
      if (game.awaitingChoice && game.bulletins[0]!.choices) game.choose(choice).forEach(onEvent);
      else game.dismiss();
    }
    for (let i = 0; i < MAX_MOVES_PER_PHASE; i++) {
      const move = player(game);
      if (!move) break;
      game.execAction(move.fromId, move.toId, move.troops).forEach(onEvent);
    }
    game.endPhase().forEach(onEvent);
    playAiPhase(game, onEvent);
    game.endPhase().forEach(onEvent);
    playAiPhase(game, onEvent);
    game.endPhase().forEach(onEvent);
  }
}
