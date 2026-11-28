import { describe, expect, it } from 'vitest';
import {
  loadChronicle,
  loadUnlocked,
  newChronicle,
  nextNumber,
  roundSeed,
  saveChronicle,
  saveUnlocked,
} from './chronicle';

function memory(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
  } as Storage;
}

describe('chronicle', () => {
  it('survives a round trip and numbers the next civilisation', () => {
    const storage = memory();
    const chronicle = newChronicle(42);
    chronicle.records.push({ number: 1, peak: 2, years: 2000, outcome: null });
    saveChronicle(() => storage, chronicle);

    const loaded = loadChronicle(() => storage, 7);
    expect(loaded).toEqual(chronicle);
    expect(nextNumber(loaded)).toBe(2);
    expect(roundSeed(loaded)).not.toBe(roundSeed(newChronicle(42)));
  });

  it('starts afresh when storage is blocked or holds nonsense', () => {
    const blocked = () => {
      throw new Error('denied');
    };
    expect(loadChronicle(blocked, 7)).toEqual(newChronicle(7));

    const storage = memory();
    storage.setItem('threebody:chronicle', '{"records":3}');
    expect(loadChronicle(() => storage, 7)).toEqual(newChronicle(7));
    storage.setItem('threebody:chronicle', '{"seed":1,"records":[{"number":1,"seconds":9}]}');
    expect(loadChronicle(() => storage, 7)).toEqual(newChronicle(7));
  });

  it('remembers that the observatory was opened', () => {
    const storage = memory();
    expect(loadUnlocked(() => storage)).toBe(false);
    saveUnlocked(() => storage);
    expect(loadUnlocked(() => storage)).toBe(true);
  });
});
