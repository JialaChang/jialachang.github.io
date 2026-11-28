import { describe, expect, it } from 'vitest';
import { pickStar } from './pickStar';

const star = (x: number, radius: number, distance = 3, visible = true) => ({
  x,
  y: 0,
  radius,
  distance,
  visible,
});

describe('pickStar', () => {
  it('gives a tiny star a comfortable target and ignores empty sky', () => {
    expect(pickStar([star(0, 2)], 15, 0)).toBe(0);
    expect(pickStar([star(0, 2)], 40, 0)).toBeNull();
  });

  it('prefers the disc in front where two overlap', () => {
    expect(pickStar([star(0, 30, 5), star(10, 30, 2)], 5, 0)).toBe(1);
  });

  it('prefers a disc under the point to a nearer star that is merely close', () => {
    expect(pickStar([star(0, 40, 5), star(50, 4, 1)], 36, 0)).toBe(0);
  });

  it('skips stars behind the camera', () => {
    expect(pickStar([star(0, 20, 3, false)], 0, 0)).toBeNull();
  });
});
