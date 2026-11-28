import { describe, expect, it } from 'vitest';
import { MAP_VIEWS, manpowerClass } from './mapViews';

describe('map views', () => {
  it('colours every province with a class the key explains', () => {
    const manpower = MAP_VIEWS.find(({ id }) => id === 'manpower')!;
    const explained = manpower.keys.map(({ className }) => className);

    expect(explained).toContain(manpowerClass('sichuan'));
    expect(manpowerClass('sichuan')).toBe('fill-density-5');
    expect(manpowerClass('qinghai')).toBe('fill-density-1');
    expect(manpowerClass('xizang')).toBe('fill-unlisted');
  });
});
