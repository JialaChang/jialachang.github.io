import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { DEPARTURE_SECONDS } from '../story/civilization';
import { DeparturePath } from './departurePath';
import { PLANET_RADIUS } from './Planet';

const planet = new Vector3(0.8, 0.2, 0.1);
const stars = [new Vector3(0.5, 0.1, 0), new Vector3(-1, 0, 0), new Vector3(0.2, -0.9, 0.1)];
const path = new DeparturePath(planet, stars, 4);
const times = Array.from({ length: DEPARTURE_SECONDS * 60 }, (_, i) => i / 60);

describe('DeparturePath', () => {
  it('lifts off outside the planet and ends far from the system', () => {
    for (const time of times) {
      expect(path.leader(time).distanceTo(planet)).toBeGreaterThan(PLANET_RADIUS);
    }
    expect(path.leader(DEPARTURE_SECONDS).length()).toBeGreaterThan(10);
  });

  it('flies without a jump in position or speed', () => {
    const gap = (from: number, to: number) => path.leader(to).distanceTo(path.leader(from));
    const before = gap(3.98, 3.99);
    expect(gap(4.01, 4.02)).toBeCloseTo(before, 3);
    expect(gap(3.9999, 4.0001)).toBeLessThan(0.001);
  });

  it('keeps the camera clear of the planet and settles on the last shot', () => {
    for (const time of times) {
      expect(path.shot(time).eye.distanceTo(planet)).toBeGreaterThan(PLANET_RADIUS * 3);
    }
    const last = path.shot(DEPARTURE_SECONDS);
    expect(last.eye.distanceTo(path.shot(0, true).eye)).toBeCloseTo(0);
    expect(last.eye.distanceTo(last.look)).toBeGreaterThan(3);
  });
});
