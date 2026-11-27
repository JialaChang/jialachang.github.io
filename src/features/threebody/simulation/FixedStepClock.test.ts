import { describe, expect, it } from 'vitest';
import { FixedStepClock } from './FixedStepClock';

function stepsOver(seconds: number, refreshRate: number): number {
  const clock = new FixedStepClock();
  let steps = 0;
  for (let frame = 0; frame <= seconds * refreshRate; frame++) {
    steps += clock.advance((frame * 1000) / refreshRate);
  }
  return steps;
}

describe('FixedStepClock', () => {
  it.each([30, 60, 120, 144, 240])('runs 120 steps per second at %i Hz', (refreshRate) => {
    // Floating point rounding may leave the last step for the next frame.
    expect(Math.abs(stepsOver(10, refreshRate) - 1200)).toBeLessThanOrEqual(1);
  });

  it('caps the catch-up after a long gap', () => {
    const clock = new FixedStepClock();
    clock.advance(0);

    expect(clock.advance(60_000)).toBeLessThanOrEqual(12);
  });

  it('forgets the remainder when discarded', () => {
    const clock = new FixedStepClock();
    clock.advance(0);
    clock.advance(6);
    clock.discard();

    expect(clock.advance(12)).toBe(0);
  });
});
