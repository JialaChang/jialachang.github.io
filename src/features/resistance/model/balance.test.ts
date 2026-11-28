import { describe, expect, it } from 'vitest';
import {
  borderThreat,
  distancesTo,
  enemyNeighbours,
  garrisonNeed,
  marchTowards,
  readyUnits,
} from './ai/planning';
import { Game } from './Game';
import { playOut, type PlayerStrategy } from './simulate';

const GAMES = 100;

const passive: PlayerStrategy = () => null;

const government = (game: Game) => readyUnits(game, (faction) => faction === 'roc');

// Moves idle rear troops up to wherever an enemy can strike.
const defensive: PlayerStrategy = (game) => {
  const atFront = Array.from(game.provinces.values()).filter(
    (province) =>
      game.canEnter('roc', province.id) &&
      (enemyNeighbours(game, province, 'roc').length > 0 || borderThreat(game, province) > 0),
  );
  const front = atFront.map(({ id }) => id);
  const rear = government(game).filter(({ province }) => !front.includes(province.id));
  return marchTowards(game, rear, distancesTo(game, front));
};

// A plain but reasonable government: defends, and strikes on good odds when what stays behind
// can still hold off the other enemies.
const sensible: PlayerStrategy = (game) => {
  for (const unit of government(game)) {
    const { province, faction } = unit;
    for (const enemy of enemyNeighbours(game, province, faction)) {
      if (!game.targetsOf(province.id, faction).includes(enemy.id)) continue;
      const troops = unit.army - 2 * garrisonNeed(game, unit, enemy.id);
      if (troops > 0 && game.odds(province.id, enemy.id, troops, faction) >= 0.8) {
        return { fromId: province.id, toId: enemy.id, troops, faction };
      }
    }
  }
  return defensive(game);
};

function play(player: PlayerStrategy) {
  let wins = 0;
  let recoveries = 0;
  const nanjingFell: number[] = [];
  for (let seed = 1; seed <= GAMES; seed++) {
    const game = new Game({ seed });
    let fell = 0;
    playOut(game, player, () => {
      if (!fell && game.nations.roc.capital?.locId !== 'nanjing') fell = game.turnNumber;
    });
    if (game.result!.outcome === 'victory') wins++;
    if (game.result!.rating === '光復') recoveries++;
    if (fell) nanjingFell.push(fell);
  }
  nanjingFell.sort((a, b) => a - b);
  return {
    winRate: wins / GAMES,
    recoveryRate: recoveries / GAMES,
    nanjingMedian: nanjingFell[Math.floor(nanjingFell.length / 2)]!,
  };
}

// Wide bounds: these catch a rule change that makes the war hopeless or a walkover.
describe('balance', { timeout: 60_000 }, () => {
  const idle = play(passive);
  const active = play(sensible);
  const dugIn = play(defensive);

  it('rewards playing over waiting', () => {
    expect(active.winRate).toBeGreaterThan(idle.winRate);
  });

  it('is seldom won by defending alone, and hardly ever by doing nothing', () => {
    expect(dugIn.winRate).toBeLessThanOrEqual(0.15);
    expect(dugIn.winRate).toBeLessThan(active.winRate);
    expect(idle.winRate).toBeLessThanOrEqual(0.05);
  });

  it('can be won by sensible play, but only a minority of the time', () => {
    expect(active.winRate).toBeGreaterThan(0.15);
    expect(active.winRate).toBeLessThanOrEqual(0.3);
  });

  it('seldom recovers the whole country', () => {
    expect(active.recoveryRate).toBeLessThanOrEqual(0.06);
  });

  it('loses 南京 in the first months if nothing is done', () => {
    expect(idle.nanjingMedian).toBeLessThanOrEqual(9);
  });
});
