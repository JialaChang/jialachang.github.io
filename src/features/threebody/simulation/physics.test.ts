import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { SPECIAL_SOLUTIONS } from '../data/solutions';
import {
  computeAccelerations,
  createBody,
  integrate,
  recenterOnMass,
  velocityOf,
  type Body,
} from './physics';

function run(bodies: Body[], steps: number): void {
  for (let i = 0; i < steps; i++) {
    computeAccelerations(bodies);
    bodies.forEach(integrate);
    recenterOnMass(bodies);
  }
}

describe('three-body physics', () => {
  it('encodes the initial velocity in the previous position', () => {
    const body = createBody({ mass: 1, pos: [1, 2, 3], vel: [0.5, -0.5, 0.25] });
    const velocity = velocityOf(body, new Vector3());

    expect(velocity.x).toBeCloseTo(0.5);
    expect(velocity.y).toBeCloseTo(-0.5);
    expect(velocity.z).toBeCloseTo(0.25);
  });

  it('keeps the centre of mass at the origin', () => {
    const bodies = [
      createBody({ mass: 1, pos: [3, 0, 0], vel: [0, 1, 0] }),
      createBody({ mass: 2, pos: [0, 0, 0], vel: [0, 0, 0] }),
    ];
    run(bodies, 100);

    const weighted = bodies.reduce(
      (sum, body) => sum.addScaledVector(body.position, body.mass),
      new Vector3(),
    );
    expect(weighted.length()).toBeCloseTo(0);
  });

  it('keeps the figure-eight orbit bounded', () => {
    const [figureEight] = SPECIAL_SOLUTIONS;
    const bodies = figureEight!.stars.map(createBody);
    run(bodies, 5000);

    for (const { position } of bodies) {
      expect(position.length()).toBeLessThan(1.5);
    }
  });
});
