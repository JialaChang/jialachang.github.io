import { MAX_MOVES_PER_PHASE, nextAiMove, type Move } from './ai';
import type { Game } from './Game';
import type { ChoiceId, GameEvent } from './types';

export type PlayerStrategy = (game: Game) => Move | null;

// Plays the computer's phases to their end, for tests and for skipping the replay.
export function playAiPhase(game: Game, onEvent: (event: GameEvent) => void = () => {}): void {
  for (let i = 0; i < MAX_MOVES_PER_PHASE; i++) {
    const move = nextAiMove(game);
    if (!move) return;
    game.execAction(move.fromId, move.toId, move.troops, move.faction).forEach(onEvent);
  }
}

// Reads all the news waiting. A decision takes the asked-for answer where it is offered, or
// else the last one.
export function readNews(
  game: Game,
  choice: ChoiceId = 'hold',
  onEvent: (event: GameEvent) => void = () => {},
): void {
  while (game.bulletins.length > 0) {
    const { choices } = game.bulletins[0]!;
    if (!choices) game.dismiss();
    else {
      const answer = choices.find(({ id }) => id === choice) ?? choices.at(-1)!;
      game.choose(answer.id).forEach(onEvent);
    }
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
    readNews(game, choice, onEvent);
    for (let i = 0; i < MAX_MOVES_PER_PHASE; i++) {
      const move = player(game);
      if (!move) break;
      game.execAction(move.fromId, move.toId, move.troops, move.faction).forEach(onEvent);
    }
    game.endPhase().forEach(onEvent);
    playAiPhase(game, onEvent);
    game.endPhase().forEach(onEvent);
    playAiPhase(game, onEvent);
    game.endPhase().forEach(onEvent);
  }
}
