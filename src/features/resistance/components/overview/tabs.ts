export type OverviewTab =
  'factions' | 'provinces' | 'diplomacy' | 'supply' | 'map' | 'war' | 'guide';

export const OVERVIEW_TABS: { id: OverviewTab; name: string }[] = [
  { id: 'factions', name: '勢力' },
  { id: 'provinces', name: '省份' },
  { id: 'diplomacy', name: '外交' },
  { id: 'supply', name: '補給' },
  { id: 'map', name: '地圖' },
  { id: 'war', name: '戰局' },
  { id: 'guide', name: '圖例說明' },
];
