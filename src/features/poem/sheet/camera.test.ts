import { describe, expect, it } from 'vitest';
import { clampCamera, fitRect, interpolate, panBy, zoomAt } from './camera';

const viewport = { width: 1000, height: 800 };
const sheet = { width: 2000, height: 1000 };

describe('fitRect', () => {
  it('centres the rect within the padding', () => {
    const camera = fitRect({ x: 0, y: 0, ...sheet }, viewport, 50);
    expect(camera.scale).toBeCloseTo(0.45);
    expect(1000 * camera.scale + camera.x).toBeCloseTo(500);
    expect(500 * camera.scale + camera.y).toBeCloseTo(400);
  });
});

describe('zoomAt', () => {
  const limits = { min: 0.5, max: 2 };

  it('keeps the point under the cursor still', () => {
    const before = { x: 30, y: -40, scale: 0.8 };
    const point = { x: 300, y: 200 };
    const after = zoomAt(before, 1.5, point, limits);
    expect((point.x - after.x) / after.scale).toBeCloseTo((point.x - before.x) / before.scale);
    expect((point.y - after.y) / after.scale).toBeCloseTo((point.y - before.y) / before.scale);
  });

  it('stays within the scale limits', () => {
    const camera = { x: 0, y: 0, scale: 1 };
    expect(zoomAt(camera, 10, { x: 0, y: 0 }, limits).scale).toBe(2);
    expect(zoomAt(camera, 0.1, { x: 0, y: 0 }, limits).scale).toBe(0.5);
  });
});

describe('clampCamera', () => {
  it('leaves a camera alone while the viewport centre is over the sheet', () => {
    const camera = { x: 100, y: 200, scale: 0.25 };
    expect(clampCamera(camera, viewport, sheet)).toEqual(camera);
  });

  it('stops when an edge of the sheet reaches the viewport centre', () => {
    const far = panBy({ x: 0, y: 0, scale: 1 }, 5000, -5000);
    expect(clampCamera(far, viewport, sheet)).toEqual({ x: 500, y: -600, scale: 1 });
  });
});

describe('interpolate', () => {
  const from = { x: 0, y: 0, scale: 0.5 };
  const to = { x: -400, y: -300, scale: 2 };

  it('starts and ends exactly on the two cameras', () => {
    const start = interpolate(from, to, 0, viewport);
    expect(start.scale).toBeCloseTo(from.scale);
    expect(start.x).toBeCloseTo(from.x);
    expect(interpolate(from, to, 1, viewport)).toEqual(to);
  });

  it('blends the scale geometrically', () => {
    expect(interpolate(from, to, 0.5, viewport).scale).toBeCloseTo(1);
  });
});
