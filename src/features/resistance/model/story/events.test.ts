import { describe, expect, it } from 'vitest';
import { BULLETINS } from '../../data/news/bulletins';
import { DECISIONS, GREAT_VICTORY } from './events';
import { Game } from '../Game';
import { readNews } from '../simulate';
import type { BulletinId, ChoiceId } from '../types';
import { recruitFactor, RULES } from './war';

const newGame = () => new Game({ seed: 11 });

// Moves to the next month without letting either computer side act.
function passMonth(game: Game): void {
  readNews(game);
  game.resolveMonth();
}

// Starts the month `turn`, leaving its news unread.
function arriveAt(game: Game, turn: number): void {
  game.turnNumber = turn - 1;
  passMonth(game);
}

// Answers the decision `id`, reading whatever stands before it.
function answer(game: Game, id: BulletinId, choice: ChoiceId): void {
  while (game.bulletins[0] && game.bulletins[0].id !== id) {
    const { choices } = game.bulletins[0];
    if (choices) game.choose(choices.at(-1)!.id);
    else game.dismiss();
  }
  game.choose(choice);
}

// Puts Japan deep enough in China to open new campaigns.
function overrun(game: Game): void {
  for (const id of ['hebei', 'beiping', 'shanghai', 'nanjing', 'jiangsu'] as const) {
    game.get(id).owner = 'jap';
  }
}

describe('events', () => {
  it('asks whether to leave 南京 once Japan stands at 江蘇, and moves the seat if told to', () => {
    const game = newGame();
    game.get('jiangsu').owner = 'jap';
    passMonth(game);
    answer(game, 'leaveNanjing', 'relocate');

    expect(game.nations.roc.capital?.locId).toBe('hankou');
    expect(game.holds('nanjing')).toBe(true);
  });

  it('makes a government that stood to the last flee in disorder', () => {
    const game = newGame();
    game.get('jiangsu').owner = 'jap';
    passMonth(game);
    answer(game, 'leaveNanjing', 'stand');
    const before = recruitFactor(game, game.get('hubei'));
    game.get('jiangsu').army = 40;
    game.get('nanjing').army = 1;

    const events = game.resolveMonth([
      { fromId: 'jiangsu', toId: 'nanjing', troops: 40, faction: 'jap' },
    ]);

    expect(game.nations.roc.capital?.locId).toBe('hankou');
    expect(events.some(({ text }) => text.includes('倉促撤離'))).toBe(true);
    expect(recruitFactor(game, game.get('hubei'))).toBeLessThan(before);
  });

  it('has an outcome for every answer offered, and a rule or cause for each decision', () => {
    for (const [id, { choices }] of Object.entries(BULLETINS)) {
      for (const choice of choices ?? []) {
        expect(DECISIONS[id as BulletinId]?.[choice.id], `${id} ${choice.id}`).toBeDefined();
        expect(RULES.map((rule) => rule.id)).toContain(id);
      }
    }
  });

  it('keeps every account short enough to set in columns', () => {
    for (const { headline, body } of Object.values(BULLETINS)) {
      expect(body?.length ?? 0, headline).toBeLessThanOrEqual(60);
    }
  });

  it('asks whether to burn 長沙, and keeps Japan from recruiting there for a year', () => {
    const game = newGame();
    game.get('hubei').owner = 'jap';
    arriveAt(game, 17);

    answer(game, 'changshaFire', 'burn');

    expect(game.chronicle.map(({ id }) => id)).toContain('changshaBurnt');
    game.get('hunan').owner = 'jap';
    expect(recruitFactor(game, game.get('hunan'))).toBe(0);
    game.turnNumber += 13;
    expect(recruitFactor(game, game.get('hunan'))).toBeGreaterThan(0);
  });

  it('does not ask about 長沙 when the enemy is not at its northern gate', () => {
    const game = newGame();
    game.get('jiangxi').owner = 'jap';
    arriveAt(game, 17);

    expect(game.chronicle.map(({ id }) => id)).not.toContain('changshaFire');
  });

  it('tells of a landing at sea as news, with the force and the place', () => {
    const game = newGame();
    game.turnNumber = 30;
    let notice;
    for (let month = 0; month < 60 && !notice && !game.ended; month++) {
      while (game.bulletins.length > 0) {
        if (game.awaitingChoice) game.choose(game.bulletins[0]!.choices![0]!.id);
        else game.dismiss();
      }
      game.resolveMonth();
      notice = game.bulletins.find(({ id }) => id === 'landing');
    }

    expect(notice?.headline).toBeDefined();
    expect(notice?.effect).toMatch(/^日軍\d+萬將於本月/);
  });

  it('leaves out news of a place no longer held', () => {
    const game = newGame();
    game.get('yunnan').owner = 'jap';
    arriveAt(game, 10);

    expect(game.chronicle.map(({ id }) => id)).not.toContain('lianda');
  });

  it('sets up 汪’s government only while Japan holds 南京', () => {
    const game = newGame();
    overrun(game);
    arriveAt(game, 18);
    game.get('nanjing').owner = 'roc';
    arriveAt(game, 33);

    const news = game.chronicle.map(({ id }) => id);
    expect(news).toContain('wangTelegram');
    expect(news).not.toContain('wang');
    expect(game.war.puppetRegime).toBe(false);
  });

  it('opens no new campaign once Japan has been pushed back', () => {
    const game = newGame();

    for (const turn of [16, 35, 39, 57, 59, 82]) arriveAt(game, turn);

    const news = game.chronicle.map(({ id }) => id);
    for (const id of ['dayawan', 'zhangZizhong', 'indochina', 'expedition', 'burma', 'ichigo']) {
      expect(news).not.toContain(id);
    }
  });

  it('holds back the 緬甸 front after an expedition', () => {
    const game = newGame();
    overrun(game);
    arriveAt(game, 57);
    const garrison = game.get('yunnan').army;

    answer(game, 'expedition', 'dispatch');

    expect(game.get('yunnan').army).toBeLessThan(garrison);
    arriveAt(game, 59);
    expect(game.war.fronts.burma).toBe(10);
  });

  it('cuts off aid for three months when 史迪威 is sent home', () => {
    const game = newGame();
    arriveAt(game, 88);
    game.war.aid = true;
    game.war.aidNeedsYunnan = false;
    const aided = game.strengths('henan', 'hebei').attack;
    game.war.aidSuspendedUntil = 91;

    expect(game.strengths('henan', 'hebei').attack).toBeLessThan(aided);
  });

  it('brings home a great victory and the recovery of 漢口', () => {
    const game = newGame();
    game.war.greatVictory = true;
    game.war.retaken.add('hankou');

    passMonth(game);

    const news = game.chronicle.map(({ id }) => id);
    expect(news).toContain('comforts');
    expect(news).toContain('wuhanRetaken');
  });

  it('counts a battle that costs Japan dearly', () => {
    const game = newGame();
    game.get('rehe').army = GREAT_VICTORY * 5;
    game.get('hebei').army = 100;
    game.get('rehe').owner = 'jap';

    game.execAction('hebei', 'rehe', 100);

    expect(game.war.greatVictory).toBe(true);
  });
});

describe('attitudes towards the war', () => {
  it('weakens Japan’s push while talks are on, and lets the change stand for six months', () => {
    const game = newGame();
    const usual = game.japanIntensity;

    expect(game.war.posture).toBeNull();
    expect(game.setPosture('talks')).toHaveLength(1);
    expect(game.canChangePosture()).toBe(false);
    expect(game.setPosture('resist')).toEqual([]);
    for (let month = 0; month < 6; month++) passMonth(game);

    expect(game.japanIntensity).toBeLessThan(usual);
    expect(game.war.rocResolve).toBeLessThan(50);
    expect(game.canChangePosture()).toBe(true);
  });

  it('hardens Japan with each province it takes', () => {
    const game = newGame();
    game.get('jiangsu').army = 0;
    game.get('hebei').army = 20;
    game.get('hebei').owner = 'jap';
    const before = game.war.japanResolve;

    game.execAction('hebei', 'beiping', 20);

    expect(game.war.japanResolve).toBeGreaterThanOrEqual(before);
  });
});
