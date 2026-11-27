import { describe, expect, it } from 'vitest';
import { ADJACENCY, MAP_DATA } from '../data/mapData';
import { DORMANT_MUNICIPALITY } from '../data/scenario';
import { Game } from './Game';
import type { ProvinceId } from './types';

describe('Game', () => {
  it('keeps every adjacency mutual', () => {
    for (const { id } of MAP_DATA.shapes) {
      for (const neighbor of ADJACENCY[id]) {
        expect(ADJACENCY[neighbor], `${neighbor} -> ${id}`).toContain(id);
      }
    }
  });

  it('leaves dormant municipalities out of play', () => {
    const game = new Game();

    for (const id of Object.keys(DORMANT_MUNICIPALITY) as ProvinceId[]) {
      expect(game.provinces.has(id)).toBe(false);
    }
  });

  it('merges troops moved between own provinces', () => {
    const game = new Game();
    const [event] = game.execAction('hebei', 'beiping', 5);

    expect(event?.kind).toBe('move');
    expect(game.get('hebei').army).toBe(25);
    expect(game.get('beiping').army).toBe(15);
    expect(game.get('beiping').acted).toBe(true);
  });

  it('captures a province when attackers outnumber defenders', () => {
    const game = new Game();
    const [event] = game.execAction('hebei', 'rehe', 20);

    expect(event?.kind).toBe('battleWin');
    expect(game.get('rehe')).toMatchObject({ owner: 'roc', army: 5, acted: true });
  });

  it('lets the defender hold on a tie', () => {
    const game = new Game();
    const [event] = game.execAction('hebei', 'rehe', 15);

    expect(event?.kind).toBe('battleLose');
    expect(game.get('rehe')).toMatchObject({ owner: 'jap', army: 0 });
  });

  it('never sends more troops than the province holds', () => {
    const game = new Game();
    game.execAction('hebei', 'beiping', 999);

    expect(game.get('hebei').army).toBe(0);
    expect(game.get('beiping').army).toBe(40);
  });

  it('relocates the capital when it falls, then goes into exile', () => {
    const game = new Game();
    game.get('jiangsu').owner = 'jap';
    game.get('jiangsu').army = 10;

    const first = game.execAction('jiangsu', 'nanjing', 1);
    expect(first.map(({ kind }) => kind)).toEqual(['battleWin', 'capitalFell']);
    expect(game.nations.roc.capital?.locId).toBe('chongqing');

    game.get('sichuan').owner = 'jap';
    game.get('sichuan').army = 10;
    const second = game.execAction('sichuan', 'chongqing', 1);
    expect(second.map(({ kind }) => kind)).toContain('capitalFell');
    expect(game.nations.roc.capital).toBeNull();
  });

  it('starts every game with fresh capitals', () => {
    const first = new Game();
    first.nations.roc.relocateCapital('nanjing', () => true);

    expect(new Game().nations.roc.capital?.locId).toBe('nanjing');
  });

  it('advances the turn number once both sides have acted', () => {
    const game = new Game();
    game.execAction('hebei', 'beiping', 1);

    game.endTurn();
    expect(game).toMatchObject({ currentNation: 'jap', turnNumber: 1 });
    expect(game.get('beiping').acted).toBe(false);

    game.endTurn();
    expect(game).toMatchObject({ currentNation: 'roc', turnNumber: 2 });
  });

  it('ends once one side holds every province', () => {
    const game = new Game();
    for (const province of game.provinces.values()) province.owner = 'roc';
    game.get('rehe').owner = 'jap';
    game.get('rehe').army = 0;

    const events = game.execAction('hebei', 'rehe', 1);

    expect(events.at(-1)?.kind).toBe('gameOver');
    expect(game.ended).toBe(true);
    expect(game.execAction('hebei', 'beiping', 1)).toEqual([]);
  });
});
