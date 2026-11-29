import type { NationId, ProvinceId } from '../../model/types';

export const PROVINCE_NAME: Record<ProvinceId, string> = {
  jiangsu: '江蘇',
  zhejiang: '浙江',
  anhui: '安徽',
  jiangxi: '江西',
  hubei: '湖北',
  hunan: '湖南',
  sichuan: '四川',
  xikang: '西康',
  fujian: '福建',
  taiwan: '臺灣',
  guangdong: '廣東',
  guangxi: '廣西',
  yunnan: '雲南',
  guizhou: '貴州',
  hebei: '河北',
  shandong: '山東',
  henan: '河南',
  shanxi: '山西',
  shaanxi: '陝西',
  gansu: '甘肅',
  ningxia: '寧夏',
  qinghai: '青海',
  suiyuan: '綏遠',
  chahar: '察哈爾',
  rehe: '熱河',
  liaoning: '遼寧',
  jilin: '吉林',
  heilongjiang: '黑龍江',
  xinjiang: '新疆',
  xizang: '西藏',
  menggu: '蒙古',
  nanjing: '南京',
  shanghai: '上海',
  beiping: '北平',
  tianjin: '天津',
  qingdao: '青島',
  shenyang: '瀋陽',
  haerbin: '哈爾濱',
  guangzhou: '廣州',
  hankou: '漢口',
  chongqing: '重慶',
};

// Who held each province in July 1937, municipalities included.
// 察哈爾's Mongol government under 德王 answered to Japan's own army there.
const JAPAN: ProvinceId[] = ['taiwan', 'chahar'];
const PUPPETS: Partial<Record<ProvinceId, NationId>> = {
  heilongjiang: 'manchukuo',
  jilin: 'manchukuo',
  liaoning: 'manchukuo',
  rehe: 'manchukuo',
  shenyang: 'manchukuo',
  haerbin: 'manchukuo',
};
const WARLORDS: Partial<Record<ProvinceId, NationId>> = {
  shanxi: 'jinsui',
  suiyuan: 'jinsui',
  guangxi: 'gui',
  sichuan: 'chuan',
  xikang: 'chuan',
  chongqing: 'chuan',
  yunnan: 'dian',
  ningxia: 'ma',
  qinghai: 'ma',
  gansu: 'ma',
};
// Outer Mongolia, Xinjiang and Tibet lay outside the government's reach and the war.
const NEUTRAL: ProvinceId[] = ['menggu', 'xinjiang', 'xizang'];

export function startOwner(id: ProvinceId): NationId {
  if (JAPAN.includes(id)) return 'jap';
  if (NEUTRAL.includes(id)) return 'neutral';
  return PUPPETS[id] ?? WARLORDS[id] ?? 'roc';
}

// Troop counts are in units of 10,000, and are the holder's own.
export const INITIAL_ARMIES: Partial<Record<ProvinceId, number>> = {
  liaoning: 6,
  jilin: 4,
  heilongjiang: 4,
  rehe: 3,
  taiwan: 4,

  hebei: 15,
  beiping: 6,
  tianjin: 4,
  chahar: 6,
  shandong: 8,
  qingdao: 2,
  jiangsu: 12,
  shanghai: 8,
  nanjing: 10,
  zhejiang: 4,
  anhui: 4,
  henan: 8,
  hubei: 5,
  hankou: 3,
  jiangxi: 4,
  hunan: 4,
  guangdong: 6,
  fujian: 2,
  shaanxi: 5,
  gansu: 3,
  guizhou: 2,
  chongqing: 2,

  shanxi: 10,
  suiyuan: 3,
  guangxi: 8,
  sichuan: 10,
  xikang: 2,
  yunnan: 6,
  ningxia: 3,
  qinghai: 3,
};

// Japanese troops stationed in their client states.
export const INITIAL_GUESTS: Partial<Record<ProvinceId, Partial<Record<NationId, number>>>> = {
  liaoning: { jap: 20 },
  jilin: { jap: 8 },
  heilongjiang: { jap: 6 },
  rehe: { jap: 10 },
};

// Municipalities not yet in play, drawn as part of their host province.
export const DORMANT_MUNICIPALITY: Partial<Record<ProvinceId, ProvinceId>> = {
  shenyang: 'liaoning',
  haerbin: 'jilin',
  guangzhou: 'guangdong',
};

export const OPENING_MESSAGE = '民國二十六年七月，盧溝橋事變爆發，全面抗戰開始。我方先行動。';
