import type { BodyState } from '../simulation/physics';

export type Rgb = [number, number, number];

export interface StarMeta {
  name: string;
  // Identifies the star in trails and readouts.
  color: number;
  // sRGB channels: dark lanes and bright cells of the surface, and the light around it.
  surface: { lane: Rgb; cell: Rgb; glow: Rgb };
  // How strongly dark spots show.
  spots: number;
  // Brightness of the light around the star, relative to the brightest.
  luminance: number;
}

// Coloured after the three stars of Alpha Centauri: a Sun-like G, an orange K and a red M.
export const STARS: StarMeta[] = [
  {
    name: 'α-A',
    color: 0xe8d4b0,
    surface: { lane: [240, 188, 116], cell: [255, 240, 208], glow: [255, 190, 112] },
    spots: 0.15,
    luminance: 1,
  },
  {
    name: 'α-B',
    color: 0xd98a48,
    surface: { lane: [206, 94, 24], cell: [255, 178, 84], glow: [255, 124, 40] },
    spots: 0.25,
    luminance: 0.8,
  },
  {
    name: 'α-C',
    color: 0xc2503a,
    surface: { lane: [132, 28, 10], cell: [234, 86, 34], glow: [206, 48, 20] },
    spots: 0.45,
    luminance: 0.55,
  },
];

export const PLANET_NAME = '三體星';

export const INITIAL_STATES: BodyState[] = [
  { mass: 1.1, pos: [0, 0, 0.617173], vel: [-0.919344, -0.525889, 0] },
  { mass: 1.0, pos: [-1, 0, 0], vel: [0.505639, 0.289239, 0.00634784] },
  { mass: 1.0, pos: [1, 0, 0], vel: [0.505639, 0.289239, -0.00634784] },
];
