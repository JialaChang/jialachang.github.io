import { describe, expect, it } from 'vitest';
import { ADJACENCY } from './mapData';
import { FINAL_TURN } from '../war/calendar';
import { joinedByLine, lineEdgesAt, RAILWAYS, WATERWAYS } from './routes';

describe('railways and waterways', () => {
  const routes = [...RAILWAYS, ...WATERWAYS];

  it('only joins provinces that border each other', () => {
    for (const { name, provinces } of routes) {
      for (let i = 1; i < provinces.length; i++) {
        const [a, b] = [provinces[i - 1]!, provinces[i]!];
        expect(ADJACENCY[a], `${name}: ${a} – ${b}`).toContain(b);
      }
    }
  });

  it('opens lines within the length of the war', () => {
    for (const { name, opens } of RAILWAYS) {
      expect(opens, name).toBeGreaterThanOrEqual(0);
      expect(opens, name).toBeLessThanOrEqual(FINAL_TURN);
    }
  });

  it('has a station for every stretch of a railway', () => {
    for (const { name, points } of RAILWAYS) expect(points.length, name).toBeGreaterThanOrEqual(2);
  });

  it('adds the wartime lines month by month', () => {
    expect(joinedByLine(lineEdgesAt(1), 'guangxi', 'guizhou')).toBe(false);
    expect(joinedByLine(lineEdgesAt(FINAL_TURN), 'guangxi', 'guizhou')).toBe(true);
    expect(joinedByLine(lineEdgesAt(1), 'hankou', 'hubei')).toBe(true);
  });
});
