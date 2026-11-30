import { describe, expect, it } from 'vitest';
import { drawTargetLabel, type Box } from './overlays';

// Accepts every drawing call; only the returned area is of interest.
const context = new Proxy({}, { get: () => () => {} }) as CanvasRenderingContext2D;

const place = (avoid: Box[], x = 200, y = 400) =>
  drawTargetLabel(
    context,
    { title: '羲和', caption: 'K2V' },
    { x, y, radius: 10 },
    {
      write: () => {},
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

  it('follows its target by fractions of a pixel', () => {
    const still = place([]);
    // Up and to the left of the star, so the label keeps its corner.
    const moved = place([], 199.7, 399.3);
    expect(moved.left - still.left).toBeCloseTo(-0.3);
    expect(moved.top - still.top).toBeCloseTo(-0.7);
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

  it('keeps clear of the title in the top-left corner', () => {
    const title = { left: 0, top: 0, right: 220, bottom: 140 };
    // Left of the star and above it, so it would go up and to the left.
    const box = place([title], 190, 200);
    expect(box.left).toBeGreaterThanOrEqual(title.right);
  });
});
