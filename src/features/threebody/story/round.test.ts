import { describe, expect, it } from 'vitest';
import { STARS } from '../data/stars';
import { previewRound, selectUniverse, WORTH_TELLING } from './selectUniverse';

const brightness = STARS.map(({ luminance }) => luminance);

describe('universe selection', () => {
  it('gives the same universe for the same seed, with a story worth telling', () => {
    const universe = selectUniverse(11, brightness);
    expect(selectUniverse(11, brightness)).toEqual(universe);

    const preview = previewRound(universe, brightness);
    expect(preview.seconds).toBeGreaterThanOrEqual(WORTH_TELLING.seconds);
    expect(preview.eraChanges).toBeGreaterThanOrEqual(WORTH_TELLING.eraChanges);
  });

  it('plays a round the same way every time', () => {
    const universe = selectUniverse(3, brightness);
    expect(previewRound(universe, brightness)).toEqual(previewRound(universe, brightness));
  });
});
