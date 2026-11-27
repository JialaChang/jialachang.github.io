import type { BodyState } from '../simulation/physics';

export interface StarMeta {
  name: string;
  color: number;
}

export const STARS: StarMeta[] = [
  { name: '橘星', color: 0xff6600 },
  { name: '藍星', color: 0x66ccff },
  { name: '白星', color: 0xfff0b3 },
];

export const INITIAL_STATES: BodyState[] = [
  { mass: 1.0, pos: [-1, 0, 0], vel: [0.505639, 0.289239, 0.00634784] },
  { mass: 1.0, pos: [1, 0, 0], vel: [0.505639, 0.289239, -0.00634784] },
  { mass: 1.1, pos: [0, 0, 0.617173], vel: [-0.919344, -0.525889, 0] },
];
