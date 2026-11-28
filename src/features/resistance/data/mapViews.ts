import type { ProvinceId } from '../model/types';
import { MANPOWER, TERRAIN_NAME, terrainOf, type Terrain } from './provinces';

export type MapView = 'control' | 'terrain' | 'manpower';

interface MapViewInfo {
  id: MapView;
  name: string;
  description: string;
  // The colours the view uses, each a class that sets --fill.
  keys: { className: string; label: string }[];
}

// Lower bounds in millions, with the labels written in units of ten thousand.
const MANPOWER_BANDS = [
  { from: 30, label: '3000 萬以上' },
  { from: 20, label: '2000–2999 萬' },
  { from: 10, label: '1000–1999 萬' },
  { from: 3, label: '300–999 萬' },
  { from: 0, label: '不足 300 萬' },
];

export const MAP_VIEWS: MapViewInfo[] = [
  { id: 'control', name: '控制圖', description: '各方現在控制的地區。', keys: [] },
  {
    id: 'terrain',
    name: '地形圖',
    description: '地形越險要，守方越有利。',
    keys: (Object.keys(TERRAIN_NAME) as Terrain[]).map((terrain) => ({
      className: `fill-${terrain}`,
      label: TERRAIN_NAME[terrain],
    })),
  },
  {
    id: 'manpower',
    name: '人口圖',
    description: '人口越多，每月徵得的新兵越多。',
    keys: MANPOWER_BANDS.map(({ label }, index) => ({
      className: `fill-density-${MANPOWER_BANDS.length - index}`,
      label,
    })),
  },
];

// The class that colours a province in a view other than the control map.
export function viewClass(view: Exclude<MapView, 'control'>, id: ProvinceId): string {
  if (view === 'terrain') return `fill-${terrainOf(id)}`;
  // Land outside the war has no figure.
  if (MANPOWER[id] === 0) return 'fill-unlisted';
  const band = MANPOWER_BANDS.findIndex(({ from }) => MANPOWER[id] >= from);
  return `fill-density-${MANPOWER_BANDS.length - band}`;
}
