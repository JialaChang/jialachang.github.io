import { describe, expect, it } from 'vitest';
import { FINAL_TURN } from '../data/war/calendar';
import { ADJACENCY, MAP_DATA } from '../data/map/mapData';
import { sideOf } from '../data/war/factions';
import { DORMANT_MUNICIPALITY } from '../data/war/scenario';
import { Game } from './Game';
import type { ProvinceId } from './types';

const SEED = 7;

function emptyOut(game: Game, id: ProvinceId): void {
  game.get(id).forces = {};
}

describe('Game', () => {
  it('keeps every adjacency mutual', () => {
    for (const { id } of MAP_DATA.shapes) {
      for (const neighbor of ADJACENCY[id]) {
        expect(ADJACENCY[neighbor], `${neighbor} -> ${id}`).toContain(id);
      }
    }
  });

  it('leaves dormant municipalities out of play', () => {
    const game = new Game({ seed: SEED });

    for (const id of Object.keys(DORMANT_MUNICIPALITY) as ProvinceId[]) {
      expect(game.provinces.has(id)).toBe(false);
    }
    expect(game.provinces.has('hankou')).toBe(true);
  });

  it('starts with regional armies and neutral land in place', () => {
    const game = new Game({ seed: SEED });

    expect(game.get('shanxi').owner).toBe('jinsui');
    expect(game.get('sichuan').owner).toBe('chuan');
    expect(game.get('xinjiang').owner).toBe('neutral');
    expect(game.get('chongqing').owner).toBe('chuan');
    expect(game.get('gansu').owner).toBe('ma');
  });

  it('closes neutral land and allied provinces to the player', () => {
    const game = new Game({ seed: SEED });

    expect(game.targetsOf('gansu')).not.toContain('xinjiang');
    expect(game.targetsOf('henan')).not.toContain('shanxi');
    expect(game.targetsOf('hebei')).toContain('rehe');
    expect(game.execAction('henan', 'shanxi', 1)).toEqual([]);
  });

  it('merges troops moved between own provinces', () => {
    const game = new Game({ seed: SEED });
    const [event] = game.execAction('hebei', 'beiping', 5);

    expect(event?.kind).toBe('move');
    expect(game.get('hebei').army).toBe(10);
    expect(game.get('beiping').army).toBe(11);
    expect(game.get('beiping').acted).toBe(true);
  });

  it('takes an empty province without a fight', () => {
    const game = new Game({ seed: SEED });
    emptyOut(game, 'rehe');
    expect(game.odds('hebei', 'rehe', 1)).toBe(1);

    const [event] = game.execAction('hebei', 'rehe', 3);

    expect(event?.kind).toBe('battleWin');
    expect(game.get('rehe')).toMatchObject({ owner: 'roc', army: 3, acted: true });
  });

  it('sends a beaten attack back where it came from', () => {
    const game = new Game({ seed: SEED });
    game.get('rehe').army = 200;

    const [event] = game.execAction('hebei', 'rehe', 5);

    expect(event?.kind).toBe('battleLose');
    expect(game.get('rehe').owner).toBe('manchukuo');
    expect(game.get('hebei').army).toBeGreaterThan(10);
    expect(game.get('hebei').army).toBeLessThan(15);
    expect(game.get('hebei').acted).toBe(true);
  });

  it('lets beaten defenders retreat to a neighbouring garrison', () => {
    const game = new Game({ seed: SEED });
    game.get('rehe').army = 2;
    game.get('hebei').army = 200;
    const liaoning = game.get('liaoning').army;

    const events = game.execAction('hebei', 'rehe', 200);

    expect(game.get('rehe').owner).toBe('roc');
    const retreat = events.find(({ kind }) => kind === 'retreat');
    if (retreat) expect(game.get('liaoning').army).toBeGreaterThan(liaoning);
  });

  it('rests a force that has attacked: next month it may move but not strike', () => {
    const game = new Game({ seed: SEED });
    game.get('rehe').army = 200;
    game.execAction('hebei', 'rehe', 5);
    game.endPhase();
    game.endPhase();
    game.endPhase();

    expect(game.isResting('hebei')).toBe(true);
    expect(game.targetsOf('hebei')).not.toContain('rehe');
    expect(game.targetsOf('hebei')).toContain('beiping');

    game.turnNumber++;
    expect(game.targetsOf('hebei')).toContain('rehe');
    expect(game.isResting('hebei')).toBe(false);
  });

  it('never sends more troops than the province holds', () => {
    const game = new Game({ seed: SEED });
    game.execAction('hebei', 'beiping', 999);

    expect(game.get('hebei').army).toBe(0);
    expect(game.get('beiping').army).toBe(21);
  });

  it('moves the government down its chain and loses when it runs out', () => {
    const game = new Game({ seed: SEED });
    game.get('jiangsu').owner = 'jap';
    game.get('jiangsu').army = 10;
    emptyOut(game, 'nanjing');

    const first = game.execAction('jiangsu', 'nanjing', 1);
    // The fall of 南京 also brings an army into the united front.
    const kinds = first.map(({ kind }) => kind);
    expect(kinds[0]).toBe('battleWin');
    expect(kinds.at(-1)).toBe('capitalFell');
    expect(kinds).toContain('bulletin');
    expect(game.nations.roc.capital?.locId).toBe('hankou');

    game.get('hubei').owner = 'jap';
    game.get('hubei').army = 10;
    emptyOut(game, 'hankou');
    game.execAction('hubei', 'hankou', 1);
    expect(game.nations.roc.capital?.locId).toBe('chongqing');

    game.get('sichuan').owner = 'jap';
    game.get('sichuan').army = 10;
    emptyOut(game, 'chongqing');
    const last = game.execAction('sichuan', 'chongqing', 1);
    expect(last.at(-1)?.kind).toBe('gameOver');
    expect(game.result).toEqual({ outcome: 'defeat' });
  });

  it('has the 川軍 sign 重慶 and 四川 over when the government moves there', () => {
    const game = new Game({ seed: SEED });
    const garrison = game.get('sichuan').army;
    game.nations.roc.relocateCapital('nanjing', () => true);
    game.get('hubei').owner = 'jap';
    game.get('hubei').army = 10;
    emptyOut(game, 'hankou');

    const events = game.execAction('hubei', 'hankou', 1);

    expect(game.get('chongqing').owner).toBe('roc');
    // The land passes to the government; the 川軍 keeps its own men there.
    expect(game.get('sichuan').owner).toBe('roc');
    expect(game.get('sichuan').strengthOf('chuan')).toBe(garrison);
    expect(game.get('xikang').owner).toBe('chuan');
    expect(events.at(-1)?.text).toBe('國府入川，重慶、四川改隸中央。');
  });

  it('skips a seat already lost and takes over only what still resists', () => {
    const game = new Game({ seed: SEED });
    game.get('hankou').owner = 'jap';
    game.get('sichuan').owner = 'jap';
    game.get('jiangsu').owner = 'jap';
    game.get('jiangsu').army = 10;
    emptyOut(game, 'nanjing');

    const events = game.execAction('jiangsu', 'nanjing', 1);

    expect(game.nations.roc.capital?.locId).toBe('chongqing');
    expect(game.get('sichuan').owner).toBe('jap');
    expect(events.at(-1)?.text).toBe('國府入川，重慶改隸中央。');
  });

  it('starts every game with fresh capitals', () => {
    const first = new Game({ seed: SEED });
    first.nations.roc.relocateCapital('nanjing', () => true);

    expect(new Game({ seed: SEED }).nations.roc.capital?.locId).toBe('nanjing');
  });

  it('advances the date once both sides have acted and raises new troops', () => {
    const game = new Game({ seed: SEED });
    const sichuan = game.get('sichuan').army;
    game.execAction('hebei', 'beiping', 1);

    game.endPhase();
    expect(game).toMatchObject({ phase: 'allies', turnNumber: 1 });
    expect(game.get('beiping').acted).toBe(false);
    expect(game.isSelectable(game.get('hebei'))).toBe(false);

    game.endPhase();
    expect(game).toMatchObject({ phase: 'jap', turnNumber: 1 });
    const events = game.endPhase();
    expect(game).toMatchObject({ phase: 'roc', turnNumber: 2, date: '民國二十六年八月' });
    expect(events.some(({ kind }) => kind === 'recruit')).toBe(true);
    // A month's recruits are a fraction of a unit, which adds up over the months.
    expect(game.get('sichuan').army + game.get('sichuan').recruitProgress).toBeGreaterThan(sichuan);
  });

  it('keeps a monthly record of the war and its news', () => {
    const game = new Game({ seed: SEED });

    expect(game.history.map(({ turn }) => turn)).toEqual([1]);
    expect(game.chronicle).toEqual([{ turn: 1, id: 'lugou' }]);
    game.endPhase();
    game.endPhase();
    game.endPhase();

    expect(game.history.map(({ turn }) => turn)).toEqual([1, 2]);
    expect(game.history.at(-1)!.held).toBe(game.holdings.held);
    expect(game.chronicle).toContainEqual({ turn: 2, id: 'shanghai' });
  });

  it('ends in victory after the final month, rated by the land still held', () => {
    const game = new Game({ seed: SEED });
    game.turnNumber = FINAL_TURN;
    game.phase = 'jap';

    const events = game.endPhase();

    expect(events.map(({ kind }) => kind)).toEqual(['bulletin', 'bulletin', 'gameOver']);
    expect(game.bulletins.slice(-2).map(({ id }) => id)).toEqual(['surrender', 'taiwan']);
    expect(game.result?.outcome).toBe('victory');
    expect(game.result?.rating).toBe('堅守');
    expect(game.get('taiwan').owner).toBe('roc');
    expect(game.endPhase()).toEqual([]);
  });

  it('counts the land still held and the strength of each side', () => {
    const game = new Game({ seed: SEED });

    expect(game.holdings.held).toBeLessThan(game.holdings.total);
    expect(game.strengths('hebei', 'rehe').defense).toBeGreaterThan(
      game.strengths('hebei', 'rehe').attack,
    );
  });

  it('ends early once the mainland is recovered, and 臺灣 returns with it', () => {
    const game = new Game({ seed: SEED });
    for (const province of game.provinces.values()) {
      if (sideOf(province.owner) === 'japan' && province.id !== 'taiwan') {
        province.forces = {};
        province.cede('roc');
      }
    }
    game.get('rehe').cede('jap');

    const events = game.execAction('hebei', 'rehe', 1);

    expect(events.at(-1)?.kind).toBe('gameOver');
    expect(game.result).toEqual({ outcome: 'victory', rating: '光復' });
    expect(game.get('taiwan')).toMatchObject({ owner: 'roc', army: 0 });
    expect(game.bulletins.slice(-2).map(({ id }) => id)).toEqual(['mainland', 'taiwan']);
    expect(game.execAction('hebei', 'beiping', 1)).toEqual([]);
  });

  it('opens the 越南 front in its month, with 察哈爾 under Japan’s side from the start', () => {
    const game = new Game({ seed: SEED });
    expect(game.get('chahar').owner).toBe('jap');
    for (const id of ['hebei', 'beiping', 'shanghai', 'nanjing', 'jiangsu'] as const) {
      game.get(id).owner = 'jap';
    }
    game.turnNumber = 38;

    for (let phase = 0; phase < 3; phase++) game.endPhase();

    expect(game.war.fronts.indochina).toBe(8);
    expect(game.war.fronts.burma).toBeUndefined();
  });

  it('lets a front gather strength until the odds are good enough', () => {
    const game = new Game({ seed: SEED });
    game.war.fronts.burma = 1;
    game.get('yunnan').army = 100;
    game.endPhase();

    game.endPhase();

    expect(game.war.fronts.burma).toBe(3);
    expect(game.get('yunnan')).toMatchObject({ owner: 'dian', army: 100 });
  });

  it('attacks from off the map, then reinforces the ground it takes', () => {
    const game = new Game({ seed: SEED });
    game.war.fronts.burma = 50;
    emptyOut(game, 'yunnan');
    game.endPhase();

    game.endPhase();

    expect(game.get('yunnan')).toMatchObject({ owner: 'jap', army: 52 });
    expect(game.war.fronts.burma).toBe(0);
    expect(game.war.footholds).toContain('yunnan');

    for (let phase = 0; phase < 2; phase++) game.endPhase();
    const before = game.get('yunnan').army;
    const events = game.endPhase();

    expect(events.map(({ text }) => text)).toContain('日軍 2 萬自緬甸增援雲南。');
    expect(game.get('yunnan').army).toBe(before + 2);
  });
});
