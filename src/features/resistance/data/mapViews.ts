import type { SupplyStatus } from '../model/supply';
import type { ProvinceId } from '../model/types';
import { MANPOWER } from './provinces';

export type MapView = 'control' | 'terrain' | 'manpower' | 'supply';

interface MapViewInfo {
  id: MapView;
  name: string;
  // For the switch on the map.
  short: string;
  description: string;
  // The colours the view uses, each a class that sets --fill.
  keys: { className: string; label: string }[];
}

// The bands of height the terrain map is painted in, lowest first.
const ELEVATION_BANDS = [
  '200 公尺以下',
  '200–500 公尺',
  '500–1000 公尺',
  '1000–2000 公尺',
  '2000–3500 公尺',
  '3500 公尺以上',
];

// Lower bounds in millions, with the labels written in units of ten thousand.
const MANPOWER_BANDS = [
  { from: 30, label: '3000 萬以上' },
  { from: 20, label: '2000–2999 萬' },
  { from: 10, label: '1000–1999 萬' },
  { from: 3, label: '300–999 萬' },
  { from: 0, label: '不足 300 萬' },
];

export const SUPPLY_NAME: Record<SupplyStatus, string> = {
  ok: '補給暢通',
  blocked: '樞紐受制',
  cut: '補給斷絕',
  neutral: '中立地區',
};

export const supplyClass = (status: SupplyStatus): string =>
  status === 'neutral' ? 'fill-unlisted' : `fill-supply-${status}`;

export const MAP_VIEWS: MapViewInfo[] = [
  { id: 'control', name: '控制圖', short: '控制', description: '各方現在控制的地區。', keys: [] },
  {
    id: 'terrain',
    name: '地形圖',
    short: '地形',
    description: '地形越險要，守方越有利。',
    keys: ELEVATION_BANDS.map((label, index) => ({
      className: `fill-elevation-${index + 1}`,
      label,
    })),
  },
  {
    id: 'supply',
    name: '補給圖',
    short: '補給',
    description: '斷補給者減員、戰力下降。',
    keys: (['ok', 'blocked', 'cut'] as const).map((status) => ({
      className: supplyClass(status),
      label: SUPPLY_NAME[status],
    })),
  },
  {
    id: 'manpower',
    name: '人口圖',
    short: '人口',
    description: '人口越多，徵兵越多。',
    keys: MANPOWER_BANDS.map(({ label }, index) => ({
      className: `fill-density-${MANPOWER_BANDS.length - index}`,
      label,
    })),
  },
];

// The class that colours a province on the population map.
export function manpowerClass(id: ProvinceId): string {
  // Land outside the war has no figure.
  if (MANPOWER[id] === 0) return 'fill-unlisted';
  const band = MANPOWER_BANDS.findIndex(({ from }) => MANPOWER[id] >= from);
  return `fill-density-${MANPOWER_BANDS.length - band}`;
}
