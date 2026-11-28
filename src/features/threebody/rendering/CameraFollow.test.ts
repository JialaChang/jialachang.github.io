import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CameraFollow, FOLLOW_DISTANCE } from './CameraFollow';

function setup() {
  const camera = new PerspectiveCamera();
  camera.position.set(0, 0, 3);
  const centre = new Vector3();
  const star = new Vector3(2, 0, 0);
  const follow = new CameraFollow();
  const run = (frames: number) => {
    for (let i = 0; i < frames; i++) follow.update(camera, centre, [star], 1 / 60, false);
  };
  return { camera, centre, star, follow, run };
}

describe('CameraFollow', () => {
  it('eases onto a star, moves closer and then keeps up with it exactly', () => {
    const { camera, centre, star, follow, run } = setup();
    follow.follow(0, camera, centre);
    run(1);
    expect(centre.x).toBeGreaterThan(0);
    expect(centre.x).toBeLessThan(star.x);

    run(300);
    star.set(50, -20, 7);
    run(1);
    expect(centre.distanceTo(star)).toBeCloseTo(0);
    expect(camera.position.distanceTo(centre)).toBeCloseTo(FOLLOW_DISTANCE, 2);
  });

  it('returns to the centre at the former distance, then leaves the camera alone', () => {
    const { camera, centre, follow, run } = setup();
    follow.follow(0, camera, centre);
    run(300);
    follow.follow(null, camera, centre);
    run(300);
    expect(centre.length()).toBeCloseTo(0);
    expect(camera.position.distanceTo(centre)).toBeCloseTo(3, 2);

    centre.set(1, 1, 1);
    run(1);
    expect(centre.toArray()).toEqual([1, 1, 1]);
  });

  it('stops zooming once the viewer takes over', () => {
    const { camera, centre, follow, run } = setup();
    follow.follow(0, camera, centre);
    follow.releaseZoom();
    run(300);
    expect(camera.position.distanceTo(centre)).toBeCloseTo(3);
  });
});
