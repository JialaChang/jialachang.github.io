import { describe, expect, it } from 'vitest';
import { toColumns } from './poemColumns';
import { POEMS } from './poems';

describe('toColumns', () => {
  it('splits each line at its punctuation and drops it', () => {
    expect(toColumns(['春花秋月何時了，往事知多少', '小樓昨夜又東風。'])).toEqual([
      '春花秋月何時了',
      '往事知多少',
      '小樓昨夜又東風',
    ]);
  });

  it('never yields an empty column', () => {
    expect(toColumns(['，，', ''])).toEqual([]);
  });

  // The page sizes its type so a nine-character column fits a short screen.
  it('keeps every current column within nine characters', () => {
    for (const poem of POEMS) {
      for (const column of toColumns(poem.lines)) {
        expect(column.length).toBeLessThanOrEqual(9);
      }
    }
  });
});
