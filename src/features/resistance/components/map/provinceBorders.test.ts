import { describe, expect, it } from 'vitest';
import { MAP_DATA } from '../../data/map/mapData';
import { provinceBorderPath } from './provinceBorders';

const SQUARE = { id: 'host', d: 'M0,0L10,0L10,10L0,10Z' };
// Sits on the bottom edge of the square.
const CITY = { hostId: 'host', d: 'M4,0L6,0L6,2L4,2Z' };

describe('provinceBorderPath', () => {
  it('keeps the whole outline when no city touches it', () => {
    const city = { hostId: 'host', d: 'M4,4L6,4L6,6Z' };

    expect(provinceBorderPath([SQUARE], [city])).toBe('M0,0L10,0L10,10L0,10L0,0');
  });

  it('drops only the stretch where the host province runs along its city', () => {
    // A gap opens along the bottom edge, 0.7 of tolerance wider than the city on both sides.
    expect(provinceBorderPath([SQUARE], [CITY])).toBe('M0,0L3.53,0M6.47,0L10,0L10,10L0,10L0,0');
  });

  it('keeps the border of a neighbouring province that passes the same city', () => {
    const neighbor = { id: 'neighbor', d: 'M0,-10L10,-10L10,0L0,0Z' };

    expect(provinceBorderPath([neighbor], [CITY])).toContain('L10,0L0,0');
  });

  it('can read every outline in the map data', () => {
    expect(provinceBorderPath(MAP_DATA.shapes, [])).not.toContain('NaN');
  });
});
