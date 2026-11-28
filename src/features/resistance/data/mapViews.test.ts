import { describe, expect, it } from 'vitest';
import { MAP_VIEWS, viewClass } from './mapViews';

describe('map views', () => {
  it('colours every province with a class the key explains', () => {
    const manpower = MAP_VIEWS.find(({ id }) => id === 'manpower')!;
    const explained = manpower.keys.map(({ className }) => className);

    expect(explained).toContain(viewClass('manpower', 'sichuan'));
    expect(viewClass('manpower', 'sichuan')).toBe('fill-density-5');
    expect(viewClass('manpower', 'qinghai')).toBe('fill-density-1');
    expect(viewClass('manpower', 'xizang')).toBe('fill-unlisted');
    expect(viewClass('terrain', 'sichuan')).toBe('fill-mountains');
  });
});
