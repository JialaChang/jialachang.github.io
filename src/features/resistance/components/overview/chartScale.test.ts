import { describe, expect, it } from 'vitest';
import { niceTicks } from './chartScale';

describe('chart ticks', () => {
  it('rounds up to a readable top', () => {
    expect(niceTicks(173)).toEqual([0, 50, 100, 150, 200]);
    expect(niceTicks(33)).toEqual([0, 10, 20, 30, 40]);
    expect(niceTicks(3)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});
