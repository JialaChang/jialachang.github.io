import { describe, expect, it } from 'vitest';
import { drawTargetLabel, type Box } from './overlays';

// Accepts every drawing call; only the returned area is of interest.
const context = new Proxy({}, { get: () => () => {} }) as CanvasRenderingContext2D;

const place = (avoid: Box[]) =>
  drawTargetLabel(
    context,
    { title: '羲和', caption: 'K2V' },
    { x: 200, y: 400, radius: 10 },
    {
      highlighted: false,
      alpha: 1,
      viewport: { width: 400, height: 800 },
      star: { x: 200, y: 400 },
      time: 0,
      clearance: 50,
      avoid,
    },
  );

describe('target label', () => {
  it('goes up and to the left of the star by default', () => {
    const box = place([]);
    expect(box.right).toBeLessThan(200);
    expect(box.bottom).toBeLessThan(400);
  });

  it('moves to a free corner when another label is in the way', () => {
    const other = place([]);
    const box = place([other]);
    const apart =
      box.left >= other.right ||
      box.right <= other.left ||
      box.top >= other.bottom ||
      box.bottom <= other.top;
    expect(apart).toBe(true);
  });
});
