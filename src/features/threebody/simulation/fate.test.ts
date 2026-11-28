import { describe, expect, it } from 'vitest';
import { escapingStar, planetFate } from './fate';
import { createBody, type BodyState, type Vec3 } from './physics';
import { starRadius } from './starSize';
import { World } from './world';

const body = (mass: number, pos: Vec3, vel: Vec3 = [0, 0, 0]) => createBody({ mass, pos, vel });
const star = [body(1, [0, 0, 0])];
const radius = starRadius(1);

describe('planetFate', () => {
  it('leaves a planet in a clear orbit alone', () => {
    expect(planetFate(body(0, [0.4, 0, 0], [0, 1.58, 0]), star)).toBeNull();
  });

  it('swallows a planet falling straight in', () => {
    expect(planetFate(body(0, [radius * 1.5, 0, 0], [-4, 0, 0]), star)).toBe('swallowed');
  });

  it('tears apart a planet grazing past', () => {
    expect(planetFate(body(0, [radius * 1.5, 0, 0], [0, 4.5, 0]), star)).toBe('torn');
  });

  it('ejects only a planet that is far and too fast to return', () => {
    expect(planetFate(body(0, [8, 0, 0], [2, 0, 0]), star)).toBe('ejected');
    expect(planetFate(body(0, [8, 0, 0], [0.1, 0, 0]), star)).toBeNull();
  });
});

describe('escapingStar', () => {
  const pair = [body(1, [-0.5, 0, 0]), body(1, [0.5, 0, 0])];
  const planet = body(0, [-0.5, 0.3, 0], [1.8, 0, 0]);

  it('names a star that leaves while the planet stays behind', () => {
    const runaway = body(1, [12, 0, 0], [3, 0, 0]);
    expect(escapingStar(planet, [...pair, runaway])).toBe(2);
  });

  it('ignores a distant star that will fall back', () => {
    const returning = body(1, [12, 0, 0], [0.1, 0, 0]);
    expect(escapingStar(planet, [...pair, returning])).toBeNull();
  });
});

describe('World', () => {
  const lone = (planet: BodyState) =>
    new World({ stars: [{ mass: 1, pos: [0, 0, 0], vel: [0, 0, 0] }], planet });

  it('keeps a circular orbit for fifty turns', () => {
    const world = lone({ mass: 0, pos: [0.35, 0, 0], vel: [0, Math.sqrt(1 / 0.35), 0] });
    // One turn takes 2 pi sqrt(r^3) units of time, at 0.005 units a step.
    const steps = Math.ceil((50 * 2 * Math.PI * Math.sqrt(0.35 ** 3)) / 0.005);
    for (let i = 0; i < steps; i++) world.step();

    expect(world.fate).toBeNull();
    expect(world.planet.position.length()).toBeCloseTo(0.35, 2);
  });

  it('stops moving a destroyed planet', () => {
    const world = lone({ mass: 0, pos: [0.2, 0, 0], vel: [-3, 0, 0] });
    for (let i = 0; i < 100; i++) world.step();
    expect(world.fate).toBe('swallowed');
    expect(world.hasPlanet).toBe(false);
  });
});
