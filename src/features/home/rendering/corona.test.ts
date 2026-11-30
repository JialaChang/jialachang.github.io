import { describe, expect, it } from 'vitest';
import {
  CORONA_REACH,
  coronaLight,
  createProminences,
  GLOW_REACH,
  PROMINENCE_REACH,
  prominenceLight,
  streamerLight,
} from './corona';

const total = (radius: number, reach: number) => {
  const { hug, halo, tail } = coronaLight(radius, 1, reach);
  return hug + halo + tail;
};

describe('corona light', () => {
  it('is gone by the edge of each image, so no square shows', () => {
    for (const reach of [CORONA_REACH, GLOW_REACH]) expect(total(reach, reach)).toBe(0);
  });

  it('fades steadily away from the limb', () => {
    let previous = Infinity;
    for (let radius = 1; radius < GLOW_REACH; radius += 0.25) {
      const light = total(radius, GLOW_REACH);
      expect(light).toBeLessThanOrEqual(previous);
      previous = light;
    }
  });
});

describe('coronal streamers', () => {
  const streamer = { angle: 0, width: 0.3, length: 2, bend: 0, brightness: 0.2 };

  it('narrow as they leave the star', () => {
    const share = (radius: number) =>
      streamerLight(radius, 0.15, [streamer]) / streamerLight(radius, 0, [streamer]);
    expect(share(5)).toBeLessThan(share(1.2));
  });

  it('fade with distance', () => {
    expect(streamerLight(6, 0, [streamer])).toBeLessThan(streamerLight(1.5, 0, [streamer]));
  });
});

describe('prominences', () => {
  const clump = () => 0.5;
  const loop = { kind: 'loop', angle: 0, width: 0.15, height: 0.2 } as const;
  const hedgerow = { kind: 'hedgerow', angle: 0, width: 0.1, height: 0.1 } as const;

  it('arch over the limb, brightest along the loop', () => {
    expect(prominenceLight(1.2, 0, loop, clump)).toBeGreaterThan(
      prominenceLight(1.1, 0, loop, clump) * 2,
    );
  });

  it('stay close to the limb and to their place on it', () => {
    for (const prominence of [loop, hedgerow]) {
      expect(prominenceLight(0.9, 0, prominence, clump)).toBe(0);
      expect(prominenceLight(1.4, 0, prominence, clump)).toBe(0);
      expect(prominenceLight(1.05, 1, prominence, clump)).toBe(0);
    }
  });

  it('fit inside their image', () => {
    for (const { height } of createProminences(60)) {
      expect(1 + height * 1.5).toBeLessThan(PROMINENCE_REACH);
    }
  });
});
