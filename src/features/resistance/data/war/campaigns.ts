import type { ProvinceId } from '../../model/types';

// The force that lands at 上海 and 大亞灣; the news announces the same number.
export const LANDING_TROOPS = 22;

// What Japan's army aims for from a given turn on, after the main campaigns of the war.
// An empty list means holding the line and taking only easy gains.
export const CAMPAIGNS: { from: number; targets: ProvinceId[] }[] = [
  // 平津作戰
  { from: 1, targets: ['beiping', 'tianjin', 'hebei'] },
  // 淞滬會戰 and the march on 南京, while the north presses into 山西 and 山東
  { from: 2, targets: ['shanghai', 'nanjing', 'jiangsu', 'shandong', 'shanxi', 'suiyuan'] },
  // 徐州會戰, then 武漢會戰
  { from: 8, targets: ['jiangsu', 'anhui', 'henan', 'hubei', 'hankou'] },
  // 南昌 and 長沙
  { from: 20, targets: ['jiangxi', 'hunan', 'hubei'] },
  // 宜昌, the road towards 重慶
  { from: 34, targets: ['hubei'] },
  // The Pacific War draws Japan's strength away from China.
  { from: 53, targets: [] },
  // 一號作戰
  { from: 82, targets: ['henan', 'hunan', 'guangxi', 'guizhou'] },
  { from: 94, targets: [] },
];

// Coastal provinces Japan raided or blockaded throughout, beyond the main campaigns.
const COASTAL_REACH: ProvinceId[] = ['zhejiang', 'fujian', 'guangdong', 'qingdao', 'tianjin'];

// Where the army turns instead when the landing at 上海 has failed: up the railways from the
// north towards 武漢.
const DIVERTED_UNTIL = 20;
const DIVERTED: ProvinceId[] = ['shandong', 'shanxi', 'suiyuan', 'henan', 'hubei'];

export function campaignTargets(turn: number, diverted = false): ProvinceId[] {
  if (diverted && turn < DIVERTED_UNTIL && turn >= 2) return DIVERTED;
  return CAMPAIGNS.filter(({ from }) => from <= turn).at(-1)?.targets ?? [];
}

// Everywhere Japan has aimed for so far: it takes easy gains here, but rarely strays beyond.
export function japaneseReach(turn: number): Set<ProvinceId> {
  const reach = new Set(COASTAL_REACH);
  for (const { from, targets } of CAMPAIGNS) {
    if (from <= turn) targets.forEach((id) => reach.add(id));
  }
  return reach;
}
