import { describe, expect, it } from 'vitest';
import { dayOfEra } from './epoch';

describe('site era', () => {
  it('starts at day 1 on the founding date, whatever the hour', () => {
    expect(dayOfEra(new Date(2026, 0, 23, 0, 0))).toBe(1);
    expect(dayOfEra(new Date(2026, 0, 23, 23, 59))).toBe(1);
  });

  it('turns over at local midnight', () => {
    expect(dayOfEra(new Date(2026, 0, 24, 0, 0))).toBe(2);
  });

  it('counts across months and years', () => {
    expect(dayOfEra(new Date(2026, 10, 28))).toBe(310);
    expect(dayOfEra(new Date(2027, 0, 23))).toBe(366);
  });
});
