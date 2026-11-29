import { describe, expect, it } from 'vitest';
import { qualityOf } from './factions';

describe('Japan’s quality over the war', () => {
  it('holds at the peak, falls fastest while the offensive lasts, then levels off', () => {
    const at = (turn: number) => qualityOf('jap', turn);

    expect(at(1)).toBe(at(6));
    expect(at(16)).toBeCloseTo(1.5);
    expect(at(54)).toBeCloseTo(1.35);
    expect(at(98)).toBeCloseTo(1.35);
    expect(at(6) - at(16)).toBeGreaterThan(at(16) - at(26));
    expect(at(26)).toBeGreaterThan(at(54));
  });

  it('leaves the other armies alone', () => {
    expect(qualityOf('roc', 1)).toBe(qualityOf('roc', 90));
  });
});
