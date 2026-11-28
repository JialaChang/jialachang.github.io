import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createBody } from '../simulation/physics';
import { planetFocus } from './planetFocus';

const star = (x: number) => createBody({ mass: 1, pos: [x, 0, 0], vel: [0, 0, 0] });
const stars = [star(0), star(4), star(-4)];

describe('planetFocus', () => {
  it('stays by the sun that the planet circles', () => {
    for (const planet of [new Vector3(0.35, 0, 0), new Vector3(0, -0.35, 0)]) {
      const focus = planetFocus(planet, stars);
      expect(focus.length()).toBeLessThan(0.12);
      expect(focus.distanceTo(planet)).toBeLessThan(0.3);
    }
  });

  it('goes with a planet that has left every sun behind', () => {
    const planet = new Vector3(0, 9, 0);
    expect(planetFocus(planet, stars).distanceTo(planet)).toBeCloseTo(0);
  });

  it('moves without a jump as the planet passes between suns', () => {
    let last = planetFocus(new Vector3(0, 0.3, 0), stars);
    for (let x = 0.02; x <= 4; x += 0.02) {
      const focus = planetFocus(new Vector3(x, 0.3, 0), stars);
      expect(focus.distanceTo(last)).toBeLessThan(0.2);
      last = focus;
    }
  });
});
