import { describe, expect, it } from 'vitest';
import { generateStars, SKY_MARGIN } from './starCatalog';

describe('star catalogue', () => {
  const stars = generateStars(800, 600);

  it('is the same on every call', () => {
    expect(generateStars(800, 600)).toEqual(stars);
  });

  it('covers the viewport and its parallax margin', () => {
    for (const { x, y } of stars) {
      expect(x).toBeGreaterThanOrEqual(-SKY_MARGIN);
      expect(x).toBeLessThanOrEqual(800 + SKY_MARGIN);
      expect(y).toBeGreaterThanOrEqual(-SKY_MARGIN);
      expect(y).toBeLessThanOrEqual(600 + SKY_MARGIN);
    }
  });

  it('is mostly faint', () => {
    const bright = stars.filter((star) => star.brightness > 0.55);
    expect(bright.length).toBeGreaterThan(0);
    expect(bright.length / stars.length).toBeLessThan(0.1);
  });

  it('caps the number of stars on large screens', () => {
    expect(generateStars(8000, 6000)).toHaveLength(2600);
  });
});
