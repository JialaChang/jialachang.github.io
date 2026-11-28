import { describe, expect, it } from 'vitest';
import { POEMS } from '../data/poems';
import type { Rect } from '@/math/camera';
import { estimateBounds, POEM_PLACEMENTS, SHEET } from './layout';

const bounds = (): Rect[] =>
  POEMS.map((poem) => {
    const placement = POEM_PLACEMENTS[poem.title];
    if (!placement) throw new Error(`No placement for ${poem.title}`);
    return estimateBounds(poem, placement);
  });

describe('poem layout', () => {
  it('places every poem inside the sheet', () => {
    for (const rect of bounds()) {
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(SHEET.width);
      expect(rect.y + rect.height).toBeLessThanOrEqual(SHEET.height);
    }
  });

  it('never overlaps two poems', () => {
    const all = bounds();
    all.forEach((a, index) => {
      for (const b of all.slice(index + 1)) {
        const apart =
          a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y;
        expect(apart).toBe(true);
      }
    });
  });
});
