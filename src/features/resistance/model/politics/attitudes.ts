import {
  INTENSITY_MAX,
  INTENSITY_MIN,
  PACIFIC_DRIFT,
  POSTURE_DRIFT,
  POSTURE_HOLD,
  POSTURE_NAME,
  RESOLVE_CEILING,
  VICTORY_FALL,
  type Posture,
} from '../../data/war/diplomacy';
import { sideOf } from '../../data/war/factions';
import type { BattleResult } from '../battle/combat';
import { GREAT_VICTORY } from '../story/events';
import type { Game } from '../Game';
import type { GameEvent, NationId } from '../types';

// How hard Japan presses the war, from its resolve.
export const intensity = (game: Game): number =>
  INTENSITY_MIN + ((INTENSITY_MAX - INTENSITY_MIN) * game.war.japanResolve) / 100;

export function shift(game: Game, who: 'japan' | 'roc', amount: number): void {
  const key = who === 'japan' ? 'japanResolve' : 'rocResolve';
  const ceiling = who === 'roc' ? RESOLVE_CEILING : 100;
  game.war[key] = Math.max(0, Math.min(ceiling, game.war[key] + amount));
}

// Remembers a battle that cost Japan dearly.
export function tally(
  game: Game,
  attacker: NationId,
  defender: NationId,
  battle: BattleResult,
): void {
  const attack = sideOf(attacker) === 'japan';
  if (!attack && sideOf(defender) !== 'japan') return;
  const killed = attack ? battle.attackerLoss : battle.defenderLoss;
  if (killed < GREAT_VICTORY) return;
  // The first such victory shakes Japan's resolve; the rest are expected.
  if (!game.war.greatVictory) shift(game, 'japan', -VICTORY_FALL);
  game.war.greatVictory = true;
}

// The attitude the government takes towards Japan; once taken it holds for a while.
export function canChangePosture(game: Game): boolean {
  return !game.ended && game.turnNumber - game.war.postureSince >= POSTURE_HOLD;
}

export function setPosture(game: Game, posture: Posture): GameEvent[] {
  if (!canChangePosture(game) || posture === game.war.posture) return [];
  game.war.posture = posture;
  game.war.postureSince = game.turnNumber;
  return [{ kind: 'decision', text: `政府採取「${POSTURE_NAME[posture]}」之姿。` }];
}

// Each month the two governments' resolve moves with the posture taken and the war itself.
export function tuneAttitudes(game: Game): void {
  const drift = game.war.posture ? POSTURE_DRIFT[game.war.posture] : { japan: 0, roc: 0 };
  shift(game, 'japan', drift.japan + (game.published.has('pacific') ? PACIFIC_DRIFT : 0));
  shift(game, 'roc', drift.roc);
}
