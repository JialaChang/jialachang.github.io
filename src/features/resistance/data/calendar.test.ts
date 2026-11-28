import { describe, expect, it } from 'vitest';
import { chineseNumber, dateLabel, dateOf, FINAL_TURN } from './calendar';

describe('calendar', () => {
  it('writes numbers as dates were printed', () => {
    expect([1, 10, 12, 20, 26, 34].map(chineseNumber)).toEqual([
      '一',
      '十',
      '十二',
      '二十',
      '二十六',
      '三十四',
    ]);
  });

  it('runs from July 1937 to the summer of 1945', () => {
    expect(dateOf(1)).toEqual({ year: 1937, month: 7 });
    expect(dateOf(7)).toEqual({ year: 1938, month: 1 });
    expect(dateOf(FINAL_TURN)).toEqual({ year: 1945, month: 8 });
    expect(dateLabel(1)).toBe('民國二十六年七月');
  });
});
