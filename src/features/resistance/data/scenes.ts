import type { BulletinId, ProvinceId } from '../model/types';

// A point in map units, given as a province's centre moved by an offset.
export interface ScenePoint {
  at: ProvinceId;
  offset?: [number, number];
}

// A short animation on the map that plays before a piece of news is read.
export interface Scene {
  caption: string;
  // The provinces left lit while the rest of the map dims.
  lit: ProvinceId[];
  // Where the fighting breaks out, with its name set clear of the map's own labels.
  flash: ScenePoint & { name: string; nameOffset: [number, number] };
  // Advances towards the fighting, drawn one after another.
  arrows: { from: ScenePoint; to: ScenePoint }[];
  // The part of the map to close in on, as a width and height around the flash.
  view: [number, number];
}

const LUGOU: ScenePoint = { at: 'beiping', offset: [-7, 8] };
const WUSONG: ScenePoint = { at: 'shanghai', offset: [3, 0] };

export const SCENES: Partial<Record<BulletinId, Scene>> = {
  lugou: {
    caption: '民國二十六年七月七日',
    lit: ['hebei', 'beiping', 'tianjin'],
    flash: { ...LUGOU, name: '盧溝橋', nameOffset: [-48, -34] },
    arrows: [
      { from: { at: 'beiping', offset: [-62, 52] }, to: { at: 'beiping', offset: [-17, 17] } },
      { from: { at: 'tianjin', offset: [14, -4] }, to: { at: 'beiping', offset: [5, 12] } },
    ],
    view: [520, 390],
  },
  shanghai: {
    caption: '民國二十六年八月十三日',
    lit: ['shanghai', 'jiangsu'],
    flash: { ...WUSONG, name: '淞滬', nameOffset: [62, -50] },
    arrows: [
      { from: { at: 'shanghai', offset: [96, -42] }, to: { at: 'shanghai', offset: [15, -7] } },
      { from: { at: 'shanghai', offset: [104, 14] }, to: { at: 'shanghai', offset: [18, 3] } },
      { from: { at: 'shanghai', offset: [74, 66] }, to: { at: 'shanghai', offset: [12, 13] } },
    ],
    view: [520, 390],
  },
};
