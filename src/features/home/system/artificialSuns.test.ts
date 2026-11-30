import { describe, expect, it } from 'vitest';
import { artificialSunLamps, artificialSunPositions, HALO_SIZE } from './artificialSuns';

const times = Array.from({ length: 400 }, (_, i) => i * 0.1);

describe('artificial suns', () => {
  it('stay on the side facing away from the star', () => {
    for (const light of [0, 2, -2.5]) {
      for (const time of times) {
        for (const { x, y } of artificialSunPositions(time, light)) {
          expect(x * Math.cos(light) + y * Math.sin(light)).toBeLessThan(0);
        }
      }
    }
  });

  it('keep their whole glow clear of the planet', () => {
    for (const time of times) {
      for (const { x, y } of artificialSunPositions(time, 1)) {
        expect(Math.hypot(x, y) - HALO_SIZE).toBeGreaterThan(1);
      }
    }
  });

  it('stay inside the ring that locks on to the planet', () => {
    for (const time of times) {
      for (const { x, y } of artificialSunPositions(time, 1)) {
        expect(Math.hypot(x, y) + HALO_SIZE).toBeLessThan(2.25);
      }
    }
  });

  it('follow one path, a third of a lap apart', () => {
    const lap = (Math.PI * 2) / 0.45;
    const [, second] = artificialSunPositions(0, 0);
    const [first] = artificialSunPositions(lap / 3, 0);
    expect(first!.x).toBeCloseTo(second!.x);
    expect(first!.y).toBeCloseTo(second!.y);
  });

  it('hang behind the planet when the star lights the face we see', () => {
    for (const time of times) {
      for (const [, , z] of artificialSunLamps(time, 1, 0.4)) expect(z).toBeLessThan(0);
      for (const [, , z] of artificialSunLamps(time, 1, -0.4)) expect(z).toBeGreaterThan(0);
    }
  });
});
