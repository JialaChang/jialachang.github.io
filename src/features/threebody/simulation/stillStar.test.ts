import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { StillStar } from './stillStar';

const TICK = 0.1;
const planet = new Vector3();

// How often the watcher notices something while a star moves from `start` by `step` a tick.
function watch(start: Vector3, step: Vector3, seconds: number, watcher = new StillStar()) {
  const star = start.clone();
  let noticed = 0;
  for (let t = 0; t < seconds; t += TICK) {
    if (watcher.update(planet, [star], TICK)) noticed++;
    star.add(step);
  }
  return { watcher, noticed };
}

describe('StillStar', () => {
  it('notices a distant star coming straight on, once', () => {
    const { watcher, noticed } = watch(new Vector3(9, 0, 0), new Vector3(-0.05, 0, 0), 6);
    expect(noticed).toBe(1);
    expect(watcher.isSeen).toBe(true);
  });

  it('ignores stars that recede, cross the sky or are near', () => {
    const cases = [
      [new Vector3(3, 0, 0), new Vector3(0.05, 0, 0)],
      [new Vector3(3, 0, 0), new Vector3(-0.01, 0.05, 0)],
      [new Vector3(0.9, 0, 0), new Vector3(-0.001, 0, 0)],
    ] as const;
    for (const [start, step] of cases) expect(watch(start, step, 6).noticed).toBe(0);
  });

  it('waits for the star to hold still, and forgets it once it moves on', () => {
    expect(watch(new Vector3(9, 0, 0), new Vector3(-0.05, 0, 0), 1.5).noticed).toBe(0);
    const { watcher } = watch(new Vector3(9, 0, 0), new Vector3(-0.05, 0, 0), 3);
    watch(new Vector3(6, 0, 0), new Vector3(0, 0.2, 0), 6, watcher);
    expect(watcher.isSeen).toBe(false);
  });

  it('remarks on only one sighting in a lifetime', () => {
    const approach = [new Vector3(9, 0, 0), new Vector3(-0.05, 0, 0)] as const;
    const { watcher } = watch(...approach, 3);
    watch(new Vector3(0, 6, 0), new Vector3(0.2, 0, 0), 6, watcher);
    expect(watch(...approach, 6, watcher).noticed).toBe(0);
    expect(watcher.isSeen).toBe(false);
  });
});
