import { describe, expect, it } from 'vitest';
import { EPOCHS } from '../data/epochs';
import type { Climate } from '../simulation/climate';
import {
  Civilization,
  FLEET_SECONDS,
  ROUND_LIMIT_SECONDS,
  type Conditions,
  type StoryEvent,
} from './civilization';

const SECOND = 1;
const mild: Climate = { era: 'stable', temperature: 1, phenomenon: null };
const harsh: Climate = { era: 'chaotic', temperature: 1, phenomenon: null };

function live(
  civilization: Civilization,
  seconds: number,
  conditions: Partial<Conditions> = {},
): StoryEvent[] {
  const events: StoryEvent[] = [];
  for (let i = 0; i < seconds; i++) {
    events.push(
      ...civilization.update(SECOND, {
        climate: mild,
        fate: null,
        starEscaped: false,
        ...conditions,
      }),
    );
  }
  return events;
}

describe('Civilization', () => {
  it('climbs through every epoch in calm weather and then leaves', () => {
    const civilization = new Civilization();
    const space = EPOCHS.at(-1)!.from;
    const events = live(civilization, space + FLEET_SECONDS);

    expect(events.filter(({ type }) => type === 'epoch')).toHaveLength(EPOCHS.length - 1);
    expect(civilization.outcome).toEqual({ kind: 'departed' });
  });

  it('dries out in chaos, slips back, and revives when calm returns', () => {
    const civilization = new Civilization();
    live(civilization, 20);
    const events = live(civilization, 10, { climate: harsh });

    expect(events).toContainEqual({ type: 'dehydrate' });
    expect(civilization.progress).toBeLessThan(20);
    expect(live(civilization, 1)).toContainEqual({ type: 'rehydrate' });
  });

  it('ends when the planet is lost', () => {
    const civilization = new Civilization();
    live(civilization, 1, { fate: 'torn' });
    expect(civilization.outcome).toEqual({ kind: 'destroyed', cause: 'torn' });
    expect(live(civilization, 5)).toEqual([]);
  });

  it('burns only after the heat has lasted', () => {
    const civilization = new Civilization();
    const inferno: Climate = { era: 'chaotic', temperature: 2, phenomenon: 'scorching' };
    const conditions = { climate: inferno, fate: null, starEscaped: false };
    civilization.update(0.2, conditions);
    expect(civilization.outcome).toBeNull();
    civilization.update(0.2, conditions);
    expect(civilization.outcome).toEqual({ kind: 'destroyed', cause: 'burned' });
  });

  it('burns under two suns that stay in the sky together', () => {
    const civilization = new Civilization();
    const twins: Climate = { era: 'chaotic', temperature: 1.25, phenomenon: 'doubleSun' };
    const conditions = { climate: twins, fate: null, starEscaped: false };
    civilization.update(0.5, conditions);
    expect(civilization.outcome).toBeNull();
    civilization.update(0.5, conditions);
    expect(civilization.outcome).toEqual({ kind: 'destroyed', cause: 'burned' });
  });

  it('settles the three body problem once a calm two star sky has lasted', () => {
    const civilization = new Civilization();
    const events = live(civilization, 6, { starEscaped: true });
    expect(events[0]).toEqual({ type: 'starEscaped' });
    expect(civilization.outcome).toEqual({ kind: 'resolved' });
  });

  it('fades at the time limit', () => {
    const civilization = new Civilization();
    live(civilization, ROUND_LIMIT_SECONDS, { climate: harsh });
    expect(civilization.outcome).toEqual({ kind: 'destroyed', cause: 'faded' });
  });
});
