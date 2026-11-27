import { describe, expect, it } from 'vitest';
import { PLANETS } from './starSystem';
import { STAR, TARGET_IDS, targetInfo } from './targets';

describe('targets', () => {
  it('lists every planet, the jump gate and the star', () => {
    expect(TARGET_IDS).toHaveLength(PLANETS.length + 2);
  });

  it('describes each of them', () => {
    for (const target of TARGET_IDS) {
      for (const value of Object.values(targetInfo(target))) expect(value).not.toBe('');
    }
  });

  it('quotes a luminosity that matches the radius and temperature', () => {
    const SOLAR_TEMPERATURE = 5772;
    const expected = STAR.radius ** 2 * (STAR.temperature / SOLAR_TEMPERATURE) ** 4;
    expect(STAR.luminosity).toBeCloseTo(expected, 1);
  });
});
