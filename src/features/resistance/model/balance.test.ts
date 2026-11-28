import { describe, expect, it } from 'vitest';
import { distancesTo, enemyNeighbours, garrisonNeed, marchTowards } from './ai/planning';
import { Game } from './Game';
import { playOut, type PlayerStrategy } from './simulate';

const GAMES = 100;

const passive: PlayerStrategy = () => null;

// A plain but reasonable government: strikes on good odds and keeps feeding the front.
const sensible: PlayerStrategy = (game) => {
  const provinces = Array.from(game.provinces.values()).filter(({ owner }) => owner === 'roc');
  const ready = provinces.filter(({ acted, army }) => !acted && army > 0);
  for (const province of ready) {
    for (const enemy of enemyNeighbours(game, province)) {
      if (!game.targetsOf(province.id).includes(enemy.id)) continue;
      const troops = province.army - garrisonNeed(game, province, enemy.id);
      if (troops > 0 && game.odds(province.id, enemy.id, troops) >= 0.7) {
        return { fromId: province.id, toId: enemy.id, troops };
      }
    }
  }
  const atFront = new Set(provinces.filter((p) => enemyNeighbours(game, p).length > 0));
  const rear = ready.filter((province) => !atFront.has(province));
  return marchTowards(
    game,
    rear,
    distancesTo(
      game,
      Array.from(atFront, ({ id }) => id),
    ),
  );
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

  it('rewards playing over waiting', () => {
    expect(active.winRate).toBeGreaterThan(idle.winRate);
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
