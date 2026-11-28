import { describe, expect, it } from 'vitest';
import { POEMS } from './poems';
import { SEAL_GLYPH_BOX, SEAL_GLYPHS } from './sealGlyphs';

describe('seal glyphs', () => {
  it('can carve every seal on the page', () => {
    for (const poem of POEMS) {
      for (const character of poem.seal) {
        expect(SEAL_GLYPHS).toHaveProperty(character);
      }
    }
  });

  it('keeps every stroke inside the glyph box', () => {
    for (const path of Object.values(SEAL_GLYPHS)) {
      expect(path).toMatch(/^M[MLQCZ\d ]+$/);
      for (const value of path.match(/\d+/g) ?? []) {
        expect(Number(value)).toBeLessThanOrEqual(SEAL_GLYPH_BOX);
      }
    }
  });
});
