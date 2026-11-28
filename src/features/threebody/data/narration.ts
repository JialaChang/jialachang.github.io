// Shown one line at a time on the first visit.
export const PROLOGUE_LINES = [
  '四光年外，有三顆太陽。',
  '沒有人能預言它們的下一步。',
  '一顆行星漂流其間，文明在上面甦醒，又毀滅。',
  '紀錄從第 1 號文明開始。',
] as const;

// Variants of one line take turns, so repeated events do not read the same.
export const EVENT_LINES = {
  begin: ['新的文明在星光下甦醒。', '寂靜之後，又有人抬頭望天。'],
  dehydrate: ['亂紀元開始了。全體脫水！', '太陽失去規律，人們捲起身軀，等待下去。'],
  rehydrate: ['恆紀元到來。浸泡！', '太陽重新按時升起，大地甦醒。'],
  tripleSun: ['三日凌空，大地燃燒。', '三顆太陽同時懸在天上。'],
  doubleSun: ['雙日凌空，大地燃燒。', '兩顆太陽同時懸在天上。'],
  scorching: ['太陽越來越近了。', '河流在高溫中乾涸。'],
  frozen: ['太陽遠去，長夜降臨。', '飛星高懸，天地冰封。'],
  stillStar: ['飛星不動。有一顆太陽正朝這裡來。'],
  starEscaped: ['一顆太陽正在遠去，再也不會回來。'],
} as const;

// Said on first reaching each epoch after the first.
export const EPOCH_LINES = [
  '',
  '人們學會依照恆紀元播種。',
  '蒸汽推動機器，有人開始計算太陽的軌道。',
  '電燈亮起，黑夜不再可怕。',
  '計算機日夜運轉，試圖預測下一個亂紀元。',
  '第一艘飛船離開了大氣層。',
] as const;

// The end of a civilisation by fire, told the way the novel tells it. `blaze` names the
// suns in the sky at the time, if they were several.
export const BLAZE_NAMES = { doubleSun: '雙日凌空的', tripleSun: '三日凌空的' } as const;
export const burnedLine = (number: number, blaze: string, epoch: string) =>
  `第 ${number} 號文明在${blaze}烈焰中毀滅，它進化到${epoch}。`;

// Said once, when a civilisation's success opens the observatory.
export const OBSERVATORY_LINE = '觀測站開放了。現在可以親手排列太陽。';

export const OUTCOME_LINES = {
  swallowed: '行星墜入太陽。這一輪文明在烈焰中終結。',
  torn: '引力撕裂了大地。文明隨行星一同粉碎。',
  ejected: '行星被拋入深空，再沒有太陽為它升起。',
  burned: '地表化為熔岩。文明毀於高溫。',
  faded: '亂紀元太過漫長，文明沒能再次甦醒。',
  departed: '艦隊啟航。他們終於離開了這三顆太陽。',
  resolved: '天上只剩兩顆太陽。從此，每一個黎明都能被預知。',
} as const;

export const OUTCOME_NAMES = {
  swallowed: '墜入太陽',
  torn: '潮汐撕裂',
  ejected: '流落深空',
  burned: '毀於高溫',
  faded: '衰亡',
  departed: '遠航',
  resolved: '三體問題解決',
  skipped: '未及觀測',
} as const;

export const ERA_NAMES = { stable: '恆紀元', chaotic: '亂紀元' } as const;

export const STILL_STAR_NAME = '飛星不動';

export const PHENOMENON_NAMES = {
  tripleSun: '三日凌空',
  doubleSun: '雙日凌空',
  scorching: '酷熱',
  frozen: '嚴寒',
} as const;
