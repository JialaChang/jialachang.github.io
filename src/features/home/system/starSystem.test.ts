import { describe, expect, it } from 'vitest';
import { PAGE_PATHS } from '@/router/paths';
import { createRandom } from '@/math/random';
import { ringNormal, ringPoint3, RINGS } from './rings';
import { nextReading, orbitAngle, orbitalPeriodDays, orbitPoint, PLANETS } from './starSystem';
import { GATE } from './targets';
import { focusAnchor, focusRadius, isInView, systemLayout } from './viewport';

describe('star system', () => {
  it('links every page other than home to exactly one planet', () => {
    const pages = Object.values(PAGE_PATHS).filter((path) => path !== PAGE_PATHS.home);
    expect(PLANETS.map((planet) => planet.page.path).sort()).toEqual([...pages].sort());
  });

  it('follows Kepler: a year at 1 AU is longer around a lighter star', () => {
    expect(orbitalPeriodDays(1)).toBeCloseTo(413.6, 0);
    expect(orbitalPeriodDays(4) / orbitalPeriodDays(1)).toBeCloseTo(8);
  });

  it('moves inner planets faster than outer ones', () => {
    const swept = PLANETS.map((planet) => orbitAngle(planet, 10) - planet.startAngle);
    expect(swept).toEqual([...swept].sort((a, b) => b - a));
  });

  it('flattens the orbit away from the major axis', () => {
    expect(Math.hypot(...orbitPoint(100, 0, -0.22))).toBeCloseTo(100);
    expect(Math.hypot(...orbitPoint(100, Math.PI / 2, -0.22))).toBeLessThan(100);
  });

  it('keeps telemetry readings inside their range', () => {
    const random = createRandom(1);
    for (const { telemetry } of PLANETS) {
      let value = telemetry.base;
      for (let step = 0; step < 500; step++) {
        value = nextReading(value, telemetry, random);
        expect(value).toBeGreaterThanOrEqual(telemetry.min);
        expect(value).toBeLessThanOrEqual(telemetry.max);
      }
    }
  });

  it('keeps a selected planet and its lock rings clear of the dashboard', () => {
    for (const width of [720, 844, 1024, 1440, 2560]) {
      const viewport = { width, height: 700 };
      const radius = focusRadius(viewport);
      const [x] = focusAnchor(viewport);
      // The outermost lock ring sits a little under two and a half radii out.
      expect(x + radius * 2.4).toBeLessThanOrEqual(width - 440);
      expect(x - radius * 2.4).toBeGreaterThanOrEqual(-20);
    }
  });

  it('counts a circle as visible only when it reaches into the viewport', () => {
    const viewport = { width: 100, height: 100 };
    expect(isInView(viewport, 50, 50, 1)).toBe(true);
    expect(isInView(viewport, 109, 50, 10)).toBe(true);
    expect(isInView(viewport, 111, 50, 10)).toBe(false);
    expect(isInView(viewport, 50, -11, 10)).toBe(false);
  });

  it('fits every orbit on screen in both orientations', () => {
    const outermost = Math.max(...PLANETS.map((planet) => planet.orbitAu)) * 0.93;
    for (const [width, height] of [
      [390, 780],
      [768, 1024],
      [844, 390],
      [1440, 900],
      [2560, 1080],
    ] as const) {
      const { scale, anchor, tilt } = systemLayout({ width, height });
      for (let step = 0; step < 72; step++) {
        const [x, y] = orbitPoint(outermost * scale, (step / 72) * Math.PI * 2, tilt);
        expect(anchor[0] + x).toBeGreaterThan(0);
        expect(anchor[0] + x).toBeLessThan(width);
        expect(anchor[1] + y).toBeGreaterThan(0);
        expect(anchor[1] + y).toBeLessThan(height);
      }
    }
  });
});

describe('rings', () => {
  it('lies in the plane that its normal describes', () => {
    for (const ring of Object.values(RINGS)) {
      const normal = ringNormal(ring);
      expect(Math.hypot(...normal)).toBeCloseTo(1);
      for (let step = 0; step < 12; step++) {
        const point = ringPoint3(ring, step, ring.radius);
        expect(Math.hypot(...point)).toBeCloseTo(ring.radius);
        const along = point.reduce((sum, value, axis) => sum + value * normal[axis]!, 0);
        expect(along).toBeCloseTo(0);
      }
    }
  });

  it('clears the surface of its planet', () => {
    for (const ring of Object.values(RINGS)) expect(ring.radius - ring.width).toBeGreaterThan(1);
  });

  it('keeps the jump gate fully on screen', () => {
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1024, 768],
      [760, 900],
      [390, 844],
      [844, 390],
    ] as const) {
      const { scale, anchor, tilt } = systemLayout({ width, height });
      const [dx, dy] = orbitPoint(scale * GATE.distance, GATE.angle, tilt);
      const [x, y] = [anchor[0] + dx, anchor[1] + dy];
      const reach = scale * GATE.size * 1.4;
      expect(Math.min(x - reach, width - x - reach, y - reach, height - y - reach)).toBeGreaterThan(
        0,
      );
    }
  });
});
