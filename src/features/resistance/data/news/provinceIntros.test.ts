import { describe, expect, it } from 'vitest';
import { Game } from '../../model/Game';
import { FINAL_TURN } from '../war/calendar';
import { PROVINCE_INTRO, REGIONS } from './provinceIntros';

describe('province introductions', () => {
  const listed = REGIONS.flatMap(({ provinces }) => provinces);

  it('introduces every province in play, once', () => {
    const inPlay = Array.from(new Game({ seed: 1 }).provinces.keys());

    expect([...listed].sort()).toEqual(inPlay.sort());
    expect(listed.every((id) => PROVINCE_INTRO[id])).toBe(true);
  });

  it('dates each entry within the war, in order', () => {
    for (const id of listed) {
      const turns = PROVINCE_INTRO[id]!.history.map(({ turn }) => turn);
      expect(turns, id).toEqual([...turns].sort((a, b) => a - b));
      expect(
        turns.every((turn) => turn >= 1 && turn <= FINAL_TURN),
        id,
      ).toBe(true);
    }
  });
});
