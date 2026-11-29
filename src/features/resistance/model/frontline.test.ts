import { describe, expect, it } from 'vitest';
import { Game } from './Game';
import { harass, raiseBands } from './guerrillas';
import { readNews } from './simulate';
import type { ProvinceId } from './types';

const SEED = 7;

function occupy(game: Game, ...ids: ProvinceId[]): void {
  for (const id of ids) game.get(id).owner = 'jap';
}

// Ends the government's month, the allies' and Japan's.
function passMonth(game: Game): void {
  readNews(game);
  for (let phase = 0; phase < 3; phase++) game.endPhase();
}

describe('supply', () => {
  it('feeds Japan along a railway and one province beyond it', () => {
    const game = new Game({ seed: SEED });
    // 滬杭甬 runs to 浙江; 福建 lies a step off the line and 廣東 two.
    occupy(game, 'shanghai', 'jiangsu', 'zhejiang', 'fujian', 'guangdong');
    const supplied = game.supplied();

    expect(supplied.has('zhejiang')).toBe(true);
    expect(supplied.has('fujian')).toBe(true);
    expect(supplied.has('guangdong')).toBe(false);
  });

  it('follows the Yangtze, and loses what lies beyond a broken link', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'shanghai', 'jiangsu', 'anhui', 'jiangxi', 'hubei');
    expect(game.supplied().has('hubei')).toBe(true);

    // With 安徽 back in Chinese hands the river is cut, and 湖北 is out of reach of 江蘇.
    game.get('anhui').owner = 'roc';
    expect(game.supplied().has('jiangxi')).toBe(false);
    expect(game.supplied().has('hubei')).toBe(false);
  });

  it('no longer lets a city held by the enemy stop supply through its province', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'shanghai', 'jiangsu', 'anhui');

    expect(game.supplied().has('anhui')).toBe(true);
    expect(game.supplied().has('jiangsu')).toBe(true);
  });

  it('raises no troops where Japan is cut off, and wastes its men', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'shanghai', 'jiangsu', 'zhejiang', 'fujian', 'guangdong');
    game.get('guangdong').army = 50;

    passMonth(game);

    expect(game.get('guangdong').army).toBe(45);
  });

  it('keeps the rear fed from 漢口 when the capital is hemmed in', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'shanghai', 'jiangsu');
    const supplied = game.supplied();

    expect(supplied.has('hunan')).toBe(true);
    expect(supplied.has('nanjing')).toBe(true);
  });

  it('weakens troops without a line to their sources', () => {
    const game = new Game({ seed: SEED });
    const fed = game.strengths('henan', 'hebei').defense;
    occupy(game, 'anhui', 'shandong', 'jiangsu', 'henan');

    expect(game.supplied().has('hebei')).toBe(false);
    expect(game.strengths('henan', 'hebei').defense).toBeCloseTo(fed * 0.8);
  });
});

describe('the united front', () => {
  it('keeps an army’s land closed until it joins', () => {
    const game = new Game({ seed: SEED });

    expect(game.targetsOf('henan', 'roc')).not.toContain('shanxi');
    expect(game.targetsOf('shanxi', 'jinsui')).not.toContain('henan');
  });

  it('brings an army in once it is willing enough, with news of it', () => {
    const game = new Game({ seed: SEED });

    passMonth(game);

    expect(game.war.front.joined).toContain('gui');
    expect(game.chronicle.map(({ id }) => id)).toContain('guiJoins');
  });

  it('opens both sides’ land once joined, and leaves each army its own troops', () => {
    const game = new Game({ seed: SEED });
    game.war.front.joined.add('jinsui');

    expect(game.targetsOf('henan', 'roc')).toContain('shanxi');
    expect(game.targetsOf('shanxi', 'jinsui')).toContain('henan');
    expect(game.isAttack('roc', 'shanxi')).toBe(false);

    game.execAction('henan', 'shanxi', 3, 'roc');

    expect(game.get('shanxi').owner).toBe('jinsui');
    expect(game.get('shanxi').strengthOf('jinsui')).toBe(10);
    expect(game.get('shanxi').strengthOf('roc')).toBe(3);
    expect(game.isSelectable(game.get('shanxi'))).toBe(false);
    game.get('shanxi').force('roc').acted = false;
    expect(game.isSelectable(game.get('shanxi'))).toBe(true);
  });

  it('defends a province with every friend in it, sharing the losses', () => {
    const game = new Game({ seed: SEED });
    game.war.front.joined.add('jinsui');
    game.get('shanxi').army = 10;
    game.get('shanxi').force('roc').army = 10;
    game.get('suiyuan').owner = 'jap';
    game.get('suiyuan').army = 10;
    game.endPhase();
    game.endPhase();

    game.execAction('suiyuan', 'shanxi', 10);

    const shanxi = game.get('shanxi');
    expect(shanxi.owner).toBe('jinsui');
    expect(shanxi.strengthOf('jinsui')).toBeLessThan(10);
    expect(shanxi.strengthOf('roc')).toBeLessThan(10);
  });

  it('gives an army back its homeland when a friend retakes it', () => {
    const game = new Game({ seed: SEED });
    game.war.front.joined.add('jinsui');
    game.get('shanxi').owner = 'jap';
    game.get('shanxi').army = 0;

    game.execAction('henan', 'shanxi', 3, 'roc');

    expect(game.get('shanxi').owner).toBe('jinsui');
    expect(game.get('shanxi').strengthOf('roc')).toBe(3);
  });

  it('answers an attack on an army’s land at once', () => {
    const game = new Game({ seed: SEED });
    game.endPhase();
    game.endPhase();

    game.execAction('chahar', 'shanxi', 1);

    expect(game.war.front.joined.has('jinsui')).toBe(true);
  });
});

describe('guerrillas', () => {
  const always = () => 0;

  it('gather only behind the lines, once the movement has begun', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'hebei');
    raiseBands(game, always);
    expect(game.war.bands).toEqual({});

    game.war.guerrilla = 1;
    for (let i = 0; i < 5; i++) raiseBands(game, always);

    expect(game.war.bands.hebei).toBe(3);
  });

  it('wear down a garrison, and may be swept away by it', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'hebei');
    game.get('hebei').army = 20;
    game.war.bands.hebei = 2;

    harass(game, always);

    expect(game.get('hebei').army).toBe(19);
    expect(game.war.bands.hebei).toBeUndefined();
  });

  it('join the government’s attack without ever adding to a garrison', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'hebei');
    game.get('hebei').army = 1;
    game.war.bands.hebei = 3;
    expect(game.bandHelping('roc', 'hebei')).toBe(3);

    game.execAction('henan', 'hebei', 8);

    expect(game.get('hebei').owner).toBe('roc');
    expect(game.get('hebei').army).toBeLessThanOrEqual(8);
    expect(game.war.bands.hebei).toBeUndefined();
  });

  it('never take a province on their own', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'hebei');
    game.get('hebei').army = 1;
    game.war.bands.hebei = 3;

    harass(game, always);

    expect(game.get('hebei')).toMatchObject({ owner: 'jap', army: 1 });
  });
});

describe('client states', () => {
  it('hold their own land with their own troops beside Japan’s', () => {
    const game = new Game({ seed: SEED });

    expect(game.get('liaoning').owner).toBe('manchukuo');
    expect(game.get('liaoning').strengthOf('jap')).toBeGreaterThan(0);
    expect(game.targetsOf('liaoning', 'jap')).toContain('rehe');
  });

  it('fight more feebly than Japan', () => {
    const game = new Game({ seed: SEED });

    expect(game.strengths('rehe', 'hebei', 'manchukuo').attack).toBeLessThan(
      game.strengths('rehe', 'hebei', 'jap').attack,
    );
  });

  it('get their land back when Japan retakes it', () => {
    const game = new Game({ seed: SEED });
    game.get('rehe').forces = {};
    game.get('rehe').cede('roc');
    game.endPhase();
    game.endPhase();

    game.execAction('liaoning', 'rehe', 3, 'jap');

    expect(game.get('rehe').owner).toBe('manchukuo');
    expect(game.get('rehe').strengthOf('jap')).toBe(3);
  });

  it('gain 汪’s government in 南京 and 江蘇 once Japan holds them', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'nanjing', 'jiangsu');

    game.raiseWangRegime(8);

    expect(game.get('nanjing').owner).toBe('wang');
    expect(game.get('jiangsu').owner).toBe('wang');
    expect(game.get('nanjing').strengthOf('wang')).toBe(8);
  });
});
