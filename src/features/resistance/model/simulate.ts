import { computerOrders, type Move } from './ai';
import type { Game } from './Game';
import type { ChoiceId, GameEvent } from './types';

// The government's orders for the month, given one at a time until it has none left.
export type PlayerStrategy = (game: Game) => Move | null;

// A runaway guard: the government never needs anywhere near this many orders in a month.
const MAX_ORDERS = 80;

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

// Plays a whole game with a scripted government, for tests.
export function playOut(
  game: Game,
  player: PlayerStrategy,
  onEvent: (event: GameEvent) => void = () => {},
  choice: ChoiceId = 'hold',
): void {
  while (!game.ended) {
    readNews(game, choice, onEvent);
    for (let i = 0; i < MAX_ORDERS; i++) {
      const move = player(game);
      if (!move || !game.order(move.fromId, move.toId, move.troops, move.faction)) break;
    }
    game.resolveMonth(computerOrders(game)).forEach(onEvent);
  }
}
