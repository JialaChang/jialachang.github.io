import { describe, expect, it } from 'vitest';
import { Game } from './Game';
import { readNews } from './simulate';

const newGame = () => new Game({ seed: 11 });

function readAll(game: Game): void {
  while (game.bulletins.length > 0 && !game.awaitingChoice) game.dismiss();
}

// Moves to the start of a month without letting either computer side act.
function skipTo(game: Game, turn: number): void {
  while (game.turnNumber < turn) {
    readNews(game);
    game.endPhase();
  }
}

describe('the war news', () => {
  it('opens with 盧溝橋 alone', () => {
    const game = newGame();

    expect(game.bulletins.map(({ id }) => id)).toEqual(['lugou']);
  });

  it('holds the news of 平型關 until September is over', () => {
    const game = newGame();
    skipTo(game, 3);

    expect(game.war.guerrilla).toBe(0);
    readAll(game);
    game.endPhase();
    game.endPhase();
    game.endPhase();
    expect(game.bulletins.map(({ id }) => id)).toContain('pingxing');
    expect(game.war.guerrilla).toBe(1);
  });

  it('lands troops at Shanghai in August, once Japan moves', () => {
    const game = newGame();
    skipTo(game, 2);
    const garrison = game.get('shanghai').army;

    expect(game.get('shanghai').owner).toBe('roc');
    game.endPhase();
    const events = game.endPhase();

    expect(events.length).toBeGreaterThan(1);
    expect(game.get('shanghai').army).not.toBe(garrison);
  });

  it('asks about the dike once Japan stands at 河南, and waits for the answer', () => {
    const game = newGame();
    game.get('hebei').owner = 'jap';
    skipTo(game, 10);

    expect(game.awaitingChoice).toBe(true);
    expect(game.endPhase()).toEqual([]);
    while (!game.bulletins[0]?.choices) game.dismiss();
    game.dismiss();
    expect(game.awaitingChoice).toBe(true);
  });

  it('floods 河南: Japan is shut out for a year and the province raises no more troops', () => {
    const game = newGame();
    game.get('hebei').owner = 'jap';
    skipTo(game, 10);
    while (!game.bulletins[0]?.choices) game.dismiss();

    game.choose('breach');

    expect(game.targetsOf('hebei')).not.toContain('henan');
    expect(game.bulletins.at(-1)?.id).toBe('breach');
    const garrison = game.get('henan').army;
    skipTo(game, 22);
    expect(game.get('henan').army).toBe(garrison);
    expect(game.targetsOf('hebei')).toContain('henan');
  });

  it('raises the odds around 台兒莊 for three months only', () => {
    const game = newGame();
    game.get('hebei').owner = 'jap';
    game.get('hebei').army = 10;
    skipTo(game, 10);
    const roused = game.odds('hebei', 'shandong', 10);

    expect(game.war.moraleUntil).toBe(13);
    game.war.moraleUntil = 0;

    expect(roused).toBeLessThan(game.odds('hebei', 'shandong', 10));
  });

  it('halves the reinforcements and sends aid once the Pacific war starts', () => {
    const game = newGame();
    const before = game.japanReinforcement;
    skipTo(game, 54);

    expect(game.japanReinforcement).toBe(before / 2);
    expect(game.war.aid).toBe(true);
  });

  it('names the battle when Japan first attacks toward 武漢 or 長沙', () => {
    const game = newGame();
    game.get('jiangxi').owner = 'jap';
    game.get('jiangxi').army = 30;
    game.endPhase();
    game.endPhase();

    game.execAction('jiangxi', 'hunan', 5);
    game.get('jiangxi').army = 30;
    game.get('jiangxi').restUntil = 0;
    game.execAction('jiangxi', 'hunan', 5);
    game.get('jiangxi').restUntil = 0;
    game.execAction('jiangxi', 'hubei', 5);

    const news = game.chronicle.map(({ id }) => id);
    expect(news.filter((id) => id === 'changsha')).toHaveLength(1);
    expect(news).toContain('wuhan');
  });

  it('marks the day 南京 is won back', () => {
    const game = newGame();
    game.get('nanjing').owner = 'jap';
    game.get('nanjing').army = 0;

    game.execAction('jiangsu', 'nanjing', 3);

    expect(game.chronicle.at(-1)?.id).toBe('nanjingRetaken');
  });

  it('never repeats a piece of news', () => {
    const game = newGame();
    const seen: string[] = [];
    while (!game.ended) {
      while (game.bulletins.length > 0) {
        const { id, choices } = game.bulletins[0]!;
        // A warning of a landing may come more than once.
        if (id !== 'landing') seen.push(id);
        if (choices) game.choose(choices.at(-1)!.id);
        else game.dismiss();
      }
      game.endPhase();
    }

    expect(new Set(seen).size).toBe(seen.length);
  });
});
