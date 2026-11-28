import { describe, expect, it } from 'vitest';
import { isPauseKey } from './pauseKey';

const space = { code: 'Space', repeat: false, ctrlKey: false, metaKey: false, altKey: false };
const body = { tagName: 'BODY' };
const button = { tagName: 'BUTTON', type: 'button' };

describe('isPauseKey', () => {
  it('pauses on a plain press of the space bar', () => {
    expect(isPauseKey(space, body, false)).toBe(true);
    expect(isPauseKey({ ...space, code: 'Enter' }, body, false)).toBe(false);
    expect(isPauseKey({ ...space, repeat: true }, body, false)).toBe(false);
    expect(isPauseKey({ ...space, ctrlKey: true }, body, false)).toBe(false);
  });

  it('takes over from a clicked button but not from one reached by keyboard', () => {
    expect(isPauseKey(space, button, false)).toBe(true);
    expect(isPauseKey(space, button, true)).toBe(false);
    expect(isPauseKey(space, body, true)).toBe(true);
  });

  it('leaves text entry alone', () => {
    expect(isPauseKey(space, { tagName: 'INPUT', type: 'number' }, false)).toBe(false);
    expect(isPauseKey(space, { tagName: 'TEXTAREA' }, false)).toBe(false);
    expect(isPauseKey(space, { tagName: 'INPUT', type: 'range' }, false)).toBe(true);
  });
});
