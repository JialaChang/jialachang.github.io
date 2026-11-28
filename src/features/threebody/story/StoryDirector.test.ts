import { describe, expect, it } from 'vitest';
import { STARS, INITIAL_STATES } from '../data/stars';
import { CARD_SECONDS, CURTAIN_SECONDS, StoryDirector, withPlanet } from './StoryDirector';

function memory(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
  } as Storage;
}

function direct(storage = memory()) {
  const staged: { number: number; chosen: boolean }[] = [];
  const director = new StoryDirector(withPlanet(INITIAL_STATES, 1), {
    brightness: STARS.map(({ luminance }) => luminance),
    storage: () => storage,
    seed: 5,
    onRound: (_, chosen) => staged.push({ number: director.number, chosen }),
  });
  const run = (until: () => boolean) => {
    for (let frame = 0; frame < 60000 && !until(); frame++) {
      if (director.phase === 'running') {
        for (let step = 0; step < 8; step++) director.round.step();
      }
      director.tick(1 / 15);
    }
  };
  return { director, staged, run, storage };
}

describe('StoryDirector', () => {
  it('waits for the prologue, then plays civilisations in turn and records them', () => {
    const { director, staged, run } = direct();
    director.tick(10);
    expect(staged).toEqual([]);

    director.begin();
    run(() => staged.length === 3 || director.phase === 'finished');
    const { records } = director.chronicle;
    expect(records.map(({ number }) => number)).toEqual(records.map((_, i) => i + 1));
    expect(records.length).toBeGreaterThanOrEqual(1);
    expect(records[0]!.outcome).not.toBeNull();
  });

  it('darkens the stage, changes universe out of sight and introduces the next one', () => {
    const { director, staged, run } = direct();
    director.begin();
    expect(director.isDark).toBe(true);

    run(() => director.phase === 'dark');
    expect(staged).toEqual([{ number: 1, chosen: false }]);
    expect(director.opening).not.toBe('');
    expect(director.line).toBeNull();

    director.tick(CARD_SECONDS + 0.01);
    expect(director.phase).toBe('running');
    expect(director.isDark).toBe(false);
  });

  it('records a skipped civilisation and moves to the next number', () => {
    const { director, staged, run } = direct();
    director.begin();
    run(() => director.phase === 'running');
    director.skip();
    expect(director.phase).toBe('ending');
    expect(director.number).toBe(1);

    // The curtain is down before anything on stage changes.
    director.tick(CURTAIN_SECONDS / 2);
    expect(director.isDark).toBe(true);
    expect(staged).toHaveLength(1);
    run(() => staged.length === 2);

    expect(director.chronicle.records).toMatchObject([{ number: 1, outcome: null }]);
    expect(director.number).toBe(2);
  });

  it('keeps the number when a chosen universe replaces the current one', () => {
    const { director, staged, run } = direct();
    director.begin();
    run(() => director.phase === 'running');
    director.stageCustom(withPlanet(INITIAL_STATES, 2));

    expect(director.phase).toBe('running');
    expect(staged.at(-1)).toEqual({ number: 1, chosen: true });
    expect(director.chronicle.records).toEqual([]);
  });

  it('opens the observatory with the first success and keeps history through its use', () => {
    const { director, run, storage } = direct();
    expect(director.unlocked).toBe(false);
    director.begin();
    run(() => director.phase === 'finished');
    expect(director.finale?.outcome?.kind).not.toBe('destroyed');
    expect(director.unlocked).toBe(true);
    expect(director.isSummedUp).toBe(false);
    director.tick(60);
    expect(director.isSummedUp).toBe(true);

    const returning = direct(storage).director;
    returning.begin();
    expect(returning.phase).toBe('finished');
    expect(returning.isSummedUp).toBe(true);

    const recorded = returning.chronicle.records.length;
    returning.stageCustom(withPlanet(INITIAL_STATES, 2));
    expect(returning.number).toBe(recorded + 1);

    returning.restart();
    expect(returning.chronicle.records).toEqual([]);
    expect(returning.phase).toBe('ending');
    expect(returning.unlocked).toBe(true);
  }, 30000);
});
