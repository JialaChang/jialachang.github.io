import { describe, expect, it } from 'vitest';
import { FINAL_TURN } from '../../data/war/calendar';
import { Game } from '../Game';
import { playOut } from '../simulate';
import { nextAiMove } from '.';

function japanTurn(): Game {
  const game = new Game({ seed: 3 });
  game.endPhase();
  game.endPhase();
  return game;
}

describe('computer players', () => {
  it('lets Japan strike a weak campaign target', () => {
    const game = japanTurn();
    game.get('hebei').army = 1;

    const move = nextAiMove(game);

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

    const move = nextAiMove(game);

    expect(
      move === null || move.toId !== 'henan' || game.odds('hebei', 'henan', move.troops) >= 0.95,
    ).toBe(true);
  });

  it('keeps the regional armies from leaving 重慶 empty', () => {
    const game = new Game({ seed: 3 });
    game.endPhase();

    for (let move = nextAiMove(game); move; move = nextAiMove(game)) {
      game.execAction(move.fromId, move.toId, move.troops);
    }

    expect(game.get('chongqing').army).toBeGreaterThan(0);
  });

  it('has regional armies keep half their men at home', () => {
    const game = new Game({ seed: 3 });
    game.endPhase();
    game.get('shanxi').army = 40;
    game.get('hebei').owner = 'jap';
    game.get('hebei').army = 2;

    const move = nextAiMove(game);

    expect(move?.fromId).toBe('shanxi');
    expect(move!.troops).toBeLessThanOrEqual(20);
  });

  it('has a regional army strike from a friend’s province as well as from its own', () => {
    const game = new Game({ seed: 3 });
    game.endPhase();
    // 桂軍 stands in 陝西, held by the government, with 山西 across the border taken by Japan.
    game.get('shaanxi').force('gui').army = 40;
    game.get('shanxi').owner = 'jap';
    game.get('shanxi').army = 2;

    const move = nextAiMove(game);

    expect(move).toMatchObject({ fromId: 'shaanxi', toId: 'shanxi', faction: 'gui' });
  });

  it('leaves the government to the player', () => {
    expect(nextAiMove(new Game({ seed: 3 }))).toBeNull();
  });

  it('plays a whole war to an end', () => {
    const game = new Game({ seed: 5 });
    playOut(game, () => null);

    expect(game.ended).toBe(true);
    expect(game.turnNumber).toBeLessThanOrEqual(FINAL_TURN);
  });
});
