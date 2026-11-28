import { Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Trail } from './Trail';

const viewport = () => ({ resolution: { value: new Vector2() }, pixelRatio: { value: 1 } });
const xs = (trail: Trail) => Array.from({ length: trail.length }, (_, i) => trail.pointAt(i)[0]);

function filled(capacity: number, points: number): Trail {
  const trail = new Trail(0xffffff, capacity, viewport());
  for (let i = 1; i <= points; i++) trail.push(new Vector3(i, 0, 0));
  return trail;
}

describe('Trail', () => {
  it('keeps only the newest points once full', () => {
    expect(xs(filled(3, 5))).toEqual([3, 4, 5]);
  });

  it('drops the oldest points when shortened and keeps the rest when lengthened', () => {
    const trail = filled(4, 4);
    trail.resize(2);
    expect(xs(trail)).toEqual([3, 4]);

    trail.resize(10);
    trail.push(new Vector3(5, 0, 0));
    expect(xs(trail)).toEqual([3, 4, 5]);
  });

  it('records nothing at zero length', () => {
    const trail = filled(3, 3);
    trail.resize(0);
    trail.push(new Vector3(9, 0, 0));
    expect(trail.length).toBe(0);
  });
});
