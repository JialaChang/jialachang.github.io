import { describe, expect, it } from 'vitest';
import {
  borderThreat,
  distancesTo,
  enemyNeighbours,
  garrisonNeed,
  marchTowards,
} from './ai/planning';
import { Game } from './Game';
import { playOut, type PlayerStrategy } from './simulate';

const GAMES = 100;

const passive: PlayerStrategy = () => null;

// Moves idle rear troops up to wherever an enemy can strike.
const defensive: PlayerStrategy = (game) => {
  const provinces = Array.from(game.provinces.values()).filter(({ owner }) => owner === 'roc');
  const atFront = new Set(
    provinces.filter(
      (province) => enemyNeighbours(game, province).length > 0 || borderThreat(game, province) > 0,
    ),
  );
  const rear = provinces.filter(
    (province) => !province.acted && province.army > 0 && !atFront.has(province),
  );
  const front = Array.from(atFront, ({ id }) => id);
  return marchTowards(game, rear, distancesTo(game, front));
};

// A plain but reasonable government: defends, and strikes on good odds when what stays behind
// can still hold off the other enemies.
const sensible: PlayerStrategy = (game) => {
  for (const province of game.provinces.values()) {
    if (province.owner !== 'roc' || province.acted || province.army <= 0) continue;
    for (const enemy of enemyNeighbours(game, province)) {
      if (!game.targetsOf(province.id).includes(enemy.id)) continue;
      const troops = province.army - 2 * garrisonNeed(game, province, enemy.id);
      if (troops > 0 && game.odds(province.id, enemy.id, troops) >= 0.8) {
        return { fromId: province.id, toId: enemy.id, troops };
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

  it('is seldom won by defending alone', () => {
    expect(dugIn.winRate).toBeLessThan(0.4);
    expect(dugIn.winRate).toBeLessThan(active.winRate);
  });

  it('can be won by sensible play, but not for certain', () => {
    expect(active.winRate).toBeGreaterThan(0.55);
    expect(active.winRate).toBeLessThan(0.92);
  });

  it('leaves most games short of recovering the whole country', () => {
    expect(active.recoveryRate).toBeLessThan(0.4);
  });

  it('loses 南京 in the first months if nothing is done', () => {
    expect(idle.nanjingMedian).toBeLessThanOrEqual(9);
  });
});
