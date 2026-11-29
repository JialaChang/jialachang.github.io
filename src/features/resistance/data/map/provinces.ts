import type { ProvinceId } from '../../model/types';

export type Terrain = 'plain' | 'hills' | 'plateau' | 'mountains' | 'city';

export const TERRAIN_DEFENCE: Record<Terrain, number> = {
  plain: 1,
  hills: 1.2,
  plateau: 1.3,
  mountains: 1.5,
  // Street fighting held Shanghai for three months.
  city: 1.2,
};

export const TERRAIN_NAME: Record<Terrain, string> = {
  plain: '平原',
  hills: '丘陵',
  plateau: '高原',
  mountains: '山地',
  city: '城市',
};

// How hard each province is to take, going by its mountains, loess country and high ground.
const MOUNTAINS: ProvinceId[] = [
  'shanxi',
  'shaanxi',
  'gansu',
  'ningxia',
  'suiyuan',
  'chahar',
  'guizhou',
  'yunnan',
  'taiwan',
  'fujian',
];
const PLATEAUS: ProvinceId[] = ['xikang', 'qinghai', 'xizang', 'xinjiang', 'menggu'];
const PLAINS: ProvinceId[] = [
  'jiangsu',
  'anhui',
  'henan',
  'hebei',
  'shandong',
  'liaoning',
  'heilongjiang',
];
const CITIES: ProvinceId[] = [
  'nanjing',
  'shanghai',
  'beiping',
  'tianjin',
  'qingdao',
  'shenyang',
  'haerbin',
  'guangzhou',
  'hankou',
  'chongqing',
];

export function terrainOf(id: ProvinceId): Terrain {
  if (MOUNTAINS.includes(id)) return 'mountains';
  if (PLATEAUS.includes(id)) return 'plateau';
  if (PLAINS.includes(id)) return 'plain';
  if (CITIES.includes(id)) return 'city';
  return 'hills';
}

// Rough 1930s population in millions, which sets how many troops a province can raise.
export const MANPOWER: Record<ProvinceId, number> = {
  jiangsu: 36,
  zhejiang: 21,
  anhui: 23,
  jiangxi: 16,
  hubei: 26,
  hunan: 29,
  sichuan: 47,
  xikang: 2,
  fujian: 11,
  taiwan: 5,
  guangdong: 32,
  guangxi: 13,
  yunnan: 12,
  guizhou: 10,
  hebei: 29,
  shandong: 38,
  henan: 34,
  shanxi: 12,
  shaanxi: 10,
  gansu: 6,
  ningxia: 1,
  qinghai: 1,
  suiyuan: 2,
  chahar: 2,
  rehe: 2,
  liaoning: 15,
  jilin: 8,
  heilongjiang: 4,
  xinjiang: 0,
  xizang: 0,
  menggu: 0,
  nanjing: 1,
  shanghai: 4,
  beiping: 2,
  tianjin: 1,
  qingdao: 0.6,
  shenyang: 0,
  haerbin: 0,
  guangzhou: 0,
  hankou: 1,
  chongqing: 0.5,
};

// Borders formed by the Yellow River or the Yangtze, which an attacker has to cross.
const RIVER_BORDERS: [ProvinceId, ProvinceId][] = [
  ['shanxi', 'shaanxi'],
  ['shanxi', 'henan'],
  ['hubei', 'hunan'],
  ['hubei', 'jiangxi'],
];

export const crossesRiver = (a: ProvinceId, b: ProvinceId): boolean =>
  RIVER_BORDERS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
