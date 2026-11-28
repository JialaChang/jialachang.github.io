import { describe, expect, it } from 'vitest';
import { createRandom } from '@/math/random';
import { DIALOGUES, QUOTES, UNSOLVABLE, WARNING } from '../data/easterEggs';
import type { StoryEvent } from './civilization';
import { EasterEggs } from './easterEggs';

const always = () => 0;
const never = () => 0.999;
const dehydrate: StoryEvent = { type: 'dehydrate' };
const epoch = (index: number): StoryEvent => ({ type: 'epoch', epoch: index });

describe('EasterEggs', () => {
  it('holds the long night exchange back until the third chaotic era', () => {
    const eggs = new EasterEggs(always);
    expect(eggs.consider(dehydrate)).toBeNull();
    expect(eggs.consider(dehydrate)).toBeNull();
    expect(eggs.consider(dehydrate)).toEqual(DIALOGUES.longNight);
  });

  it('allows one dialogue and one warning for each civilisation', () => {
    const eggs = new EasterEggs(always);
    eggs.consider({ type: 'starEscaped' });
    expect(eggs.consider({ type: 'phenomenon', phenomenon: 'tripleSun' })).toBeNull();

    expect(eggs.consider(epoch(4))).toEqual(WARNING);
    expect(eggs.consider(epoch(5))).not.toEqual(WARNING);
  });

  it('warns nobody before the information age or when chance says no', () => {
    expect(new EasterEggs(always).consider(epoch(3))).toBeNull();
    expect(new EasterEggs(never).consider(epoch(5))).toBeNull();
  });

  it('quotes a line that fits the ending', () => {
    const voices = new EasterEggs(always).consider({
      type: 'end',
      outcome: { kind: 'departed' },
    });
    expect(voices).toHaveLength(1);
    expect(QUOTES.departed).toContain(voices?.[0]);
  });

  it('tells the first information age, once, that there is no solution', () => {
    const eggs = new EasterEggs(never, true);
    expect(eggs.consider(epoch(3))).toBeNull();
    expect(eggs.consider(epoch(4))).toEqual(UNSOLVABLE);
    expect(eggs.consider(epoch(5))).toBeNull();
  });

  it('always remarks on a motionless star', () => {
    expect(new EasterEggs(never).consider({ type: 'stillStar' })).toEqual(DIALOGUES.stillStar);
  });

  it('repeats itself for the same seed', () => {
    const events = [dehydrate, dehydrate, dehydrate, epoch(4), epoch(5)];
    const play = () => {
      const eggs = new EasterEggs(createRandom(11));
      return events.map((event) => eggs.consider(event));
    };
    expect(play()).toEqual(play());
  });
});
