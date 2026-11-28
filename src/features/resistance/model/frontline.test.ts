import { describe, expect, it } from 'vitest';
import { Game } from './Game';
import { harass, raiseBands } from './guerrillas';
import { supplyStatus } from './supply';
import type { ProvinceId } from './types';

const SEED = 7;

function occupy(game: Game, ...ids: ProvinceId[]): void {
  for (const id of ids) game.get(id).owner = 'jap';
}

// Ends the government's month, the allies' and Japan's.
function passMonth(game: Game): void {
  while (game.bulletins.length > 0) {
    if (game.awaitingChoice) game.choose('hold');
    else game.dismiss();
  }
  for (let phase = 0; phase < 3; phase++) game.endPhase();
}

describe('supply', () => {
  it('stops at a province whose city is still held by the enemy', () => {
    const game = new Game({ seed: SEED });
    // Landed at 上海, Japan holds 江蘇 and 安徽 beyond it, but not 南京.
    occupy(game, 'shanghai', 'jiangsu', 'anhui');
    const supplied = game.supplied();

    expect(supplyStatus(game, 'jiangsu', supplied)).toBe('blocked');
    expect(supplied.has('anhui')).toBe(false);

    occupy(game, 'nanjing');
    expect(game.supplied().has('anhui')).toBe(true);
  });

  it('raises no troops in a blocked province, and wastes those cut off', () => {
    const game = new Game({ seed: SEED });
    occupy(game, 'shanghai', 'jiangsu', 'anhui');
    game.get('jiangsu').army = 0;
    game.get('anhui').army = 50;

    passMonth(game);

    expect(game.get('jiangsu').army).toBe(0);
    expect(game.get('anhui').army).toBe(45);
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

    expect(game.targetsOf('henan')).not.toContain('shanxi');
    expect(game.isSelectable(game.get('shanxi'))).toBe(false);
  });

  it('brings an army in once it is willing enough, with news of it', () => {
    const game = new Game({ seed: SEED });

    passMonth(game);

    expect(game.war.front.joined).toContain('gui');
    expect(game.chronicle.map(({ id }) => id)).toContain('guiJoins');
  });

  it('lets troops pass both ways once joined, but never attack on the government’s word', () => {
    const game = new Game({ seed: SEED });
    game.war.front.joined.add('jinsui');

    expect(game.targetsOf('henan')).toContain('shanxi');
    expect(game.targetsOf('shanxi')).toContain('henan');
    expect(game.targetsOf('shanxi')).not.toContain('chahar');
    expect(game.isAttack('henan', 'shanxi')).toBe(false);

    game.execAction('henan', 'shanxi', 3);
    expect(game.get('shanxi')).toMatchObject({ owner: 'jinsui', army: 13 });

    game.get('shanxi').acted = false;
    game.execAction('shanxi', 'henan', 2);
    expect(game.get('henan')).toMatchObject({ owner: 'roc', army: 7 });
  });

  it('answers an attack on an army’s land at once', () => {
    const game = new Game({ seed: SEED });
    game.endPhase();
    game.endPhase();

    game.execAction('chahar', 'shanxi', 1);

    expect(game.war.front.willingness.jinsui).toBe(90);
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
    expect(game.bandHelping('henan', 'hebei')).toBe(3);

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
