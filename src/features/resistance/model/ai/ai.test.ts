import { describe, expect, it } from 'vitest';
import { FINAL_TURN } from '../../data/war/calendar';
import { Game } from '../Game';
import { playOut } from '../simulate';
import { computerOrders } from '.';
import { nextAlliedMoves } from './alliedAI';
import { nextJapanMoves } from './japanAI';

const japanTurn = (): Game => new Game({ seed: 3 });
const japanMove = (game: Game) => nextJapanMoves(game, [])[0] ?? null;

describe('computer players', () => {
  it('lets Japan strike a weak campaign target', () => {
    const game = japanTurn();
    game.get('hebei').army = 1;

    const move = japanMove(game);

    expect(move?.toId).toBe('hebei');
  });

  it('keeps Japan from straying beyond its campaigns on fair odds', () => {
    const game = japanTurn();
    game.turnNumber = 60;
    for (const province of game.provinces.values()) {
      if (province.owner !== 'jap') province.army = 0;
    }
    game.get('hebei').owner = 'jap';
    game.get('hebei').army = 10;
    game.get('henan').army = 6;

    const move = japanMove(game);

    expect(
      move === null || move.toId !== 'henan' || game.odds('hebei', 'henan', move.troops) >= 0.95,
    ).toBe(true);
  });

  it('keeps the regional armies from leaving 重慶 empty', () => {
    const game = new Game({ seed: 3 });

    game.resolveMonth(computerOrders(game));

    expect(game.get('chongqing').army).toBeGreaterThan(0);
  });

  it('has regional armies keep half their men at home', () => {
    const game = new Game({ seed: 3 });
    game.get('shanxi').army = 40;
    game.get('hebei').owner = 'jap';
    game.get('hebei').army = 2;

    const move = nextAlliedMoves(game, []).find(({ fromId }) => fromId === 'shanxi');

    expect(move?.fromId).toBe('shanxi');
    expect(move!.troops).toBeLessThanOrEqual(20);
  });

  it('has a regional army strike from a friend’s province as well as from its own', () => {
    const game = new Game({ seed: 3 });
    // 桂軍 stands in 陝西, held by the government, with 山西 across the border taken by Japan.
    game.get('shaanxi').force('gui').army = 40;
    game.get('shanxi').owner = 'jap';
    game.get('shanxi').army = 2;

    const move = nextAlliedMoves(game, []).find(({ faction }) => faction === 'gui');

    expect(move).toMatchObject({ fromId: 'shaanxi', toId: 'shanxi', faction: 'gui' });
  });

  it('sends Japan into a city left empty or weak behind its own lines', () => {
    const game = new Game({ seed: 3 });
    game.get('hebei').owner = 'jap';
    game.get('hebei').force('jap').army = 6;
    game.get('beiping').forces = {};
    game.get('tianjin').forces = {};
    game.get('tianjin').force('roc').army = 1;

    const first = nextJapanMoves(game, []);
    const second = nextJapanMoves(game, first);

    expect([...first, ...second].map(({ toId }) => toId).sort()).toEqual(['beiping', 'tianjin']);
  });

  it('takes a city with the fewest troops that are sure to', () => {
    const game = new Game({ seed: 3 });
    game.get('hebei').owner = 'jap';
    game.get('hebei').force('jap').army = 12;
    game.get('beiping').forces = {};
    game.get('tianjin').forces = {};

    const [order] = nextJapanMoves(game, []);

    expect(order).toMatchObject({ fromId: 'hebei', troops: 1 });
  });

  it('leaves the government to the player', () => {
    const orders = computerOrders(new Game({ seed: 3 }));

    expect(orders.length).toBeGreaterThan(0);
    expect(orders.every(({ faction }) => faction !== 'roc')).toBe(true);
  });

  it('plays a whole war to an end', () => {
    const game = new Game({ seed: 5 });
    playOut(game, () => null);

    expect(game.ended).toBe(true);
    expect(game.turnNumber).toBeLessThanOrEqual(FINAL_TURN);
  });
});
