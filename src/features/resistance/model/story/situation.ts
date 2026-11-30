// How the war stands, for news that only makes sense when it stands a certain way.
import { sideOf } from '../../data/war/factions';
import type { Game } from '../Game';
import type { ProvinceId } from '../types';

// Held since before the war.
export const OLD_OCCUPATION: ProvinceId[] = [
  'liaoning',
  'jilin',
  'heilongjiang',
  'rehe',
  'chahar',
  'taiwan',
  'shenyang',
  'haerbin',
];
// Places taken since 1937 that Japan must still hold to be on the offensive.
const ADVANCE = 5;

export const japanHolds = (game: Game, ...ids: ProvinceId[]): boolean =>
  ids.some((id) => sideOf(game.get(id).owner) === 'japan');

export const bordersJapan = (game: Game, id: ProvinceId): boolean =>
  japanHolds(game, ...game.neighborsOf(id));

// Still ours, with the enemy next to it.
export const menaced = (game: Game, ...ids: ProvinceId[]): boolean =>
  ids.some((id) => game.holds(id) && bordersJapan(game, id));

// Japan is still deep enough in China to open new campaigns.
export const japanAdvancing = (game: Game): boolean =>
  Array.from(game.provinces.keys()).filter(
    (id) => !OLD_OCCUPATION.includes(id) && japanHolds(game, id),
  ).length >= ADVANCE;
