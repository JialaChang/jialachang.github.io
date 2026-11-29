import type { ProvinceId } from '../../model/types';

export interface Railway {
  name: string;
  // The month it opened (turn 1 is July 1937); 0 for lines already running at the start.
  opens: number;
  // Provinces the line passes through, in order. Neighbours in this list are joined by rail.
  provinces: ProvinceId[];
  // Stations in map coordinates, for drawing.
  points: [number, number][];
}

// The 1937 network and the lines finished during the war, by the month their last stretch was done
// (turn 1 is July 1937): 衡桂 on 27 September 1938 (turn 15), 桂柳 on 16 December 1939 (turn 30),
// 柳州至金城江 at the end of 1940 (turn 42) and 金城江至獨山, opened with a ceremony on 6 June 1943
// (turn 72). The 黔桂 line was never carried on to 都勻.
export const RAILWAYS: Railway[] = [
  {
    name: '平漢',
    opens: 0,
    provinces: ['beiping', 'hebei', 'henan', 'hubei', 'hankou'],
    points: [
      [881.7, 379.5],
      [875.4, 387.4],
      [874.6, 394],
      [868.5, 405.7],
      [860.8, 414.9],
      [852.6, 427],
      [854.8, 450.2],
      [855.3, 461.4],
      [854.2, 473.5],
      [847.2, 493.3],
      [843.5, 506.9],
      [848.9, 523.7],
      [853.2, 534.1],
      [854.4, 548],
      [857.3, 568.7],
      [856.4, 597.9],
      [864.9, 605],
    ],
  },
  {
    name: '粵漢',
    opens: 0,
    provinces: ['hankou', 'hubei', 'hunan', 'guangdong', 'guangzhou'],
    points: [
      [864.9, 605],
      [865.5, 606.7],
      [867, 623.1],
      [858.6, 627.5],
      [843, 637],
      [843, 650.9],
      [842.6, 665.6],
      [847, 674.3],
      [836.8, 697.9],
      [847.6, 724.2],
      [862.8, 747.6],
      [859.6, 762.9],
      [858.6, 789.7],
    ],
  },
  {
    name: '津浦',
    opens: 0,
    provinces: ['tianjin', 'hebei', 'shandong', 'jiangsu', 'anhui', 'jiangsu', 'nanjing'],
    points: [
      [899.4, 396.3],
      [895.3, 416],
      [887.5, 437.4],
      [902.8, 454.2],
      [906.1, 465],
      [903.3, 481],
      [911.2, 498.1],
      [913.4, 510.6],
      [911.2, 526.3],
      [921.8, 541.8],
      [941.7, 554.3],
      [949.1, 558.8],
      [952.1, 558.8],
    ],
  },
  {
    name: '隴海',
    opens: 0,
    provinces: ['jiangsu', 'henan', 'shaanxi'],
    points: [
      [951.5, 497],
      [913.4, 510.6],
      [883.2, 511.2],
      [856.1, 504.5],
      [843.5, 506.9],
      [820.4, 511.3],
      [795.9, 510.1],
      [778.5, 515.2],
      [763, 518.3],
      [752.2, 523.5],
      [718.1, 523],
    ],
  },
  {
    name: '京滬',
    opens: 0,
    provinces: ['nanjing', 'jiangsu', 'shanghai'],
    points: [
      [952.1, 558.8],
      [965, 553.1],
      [977, 561.4],
      [984.4, 565.3],
      [991.5, 570.6],
      [998.2, 567.5],
      [1009.1, 569.9],
    ],
  },
  {
    name: '滬杭甬',
    opens: 0,
    provinces: ['shanghai', 'jiangsu', 'zhejiang'],
    points: [
      [1009.1, 569.9],
      [1005.4, 575.5],
      [996.7, 583.2],
      [986.6, 596.7],
      [989.2, 598.7],
      [996.3, 601.7],
      [1000.6, 599.7],
      [1011.5, 601.9],
    ],
  },
  {
    name: '浙贛',
    opens: 0,
    provinces: ['zhejiang', 'jiangxi', 'hunan'],
    points: [
      [986.6, 596.7],
      [990.4, 609.6],
      [980.5, 626.5],
      [964.7, 632.2],
      [952.7, 641.1],
      [947.2, 647.6],
      [929.2, 655],
      [904.9, 651.9],
      [897.6, 663.8],
      [873.7, 672.5],
      [862.3, 678],
      [847, 674.3],
    ],
  },
  {
    name: '膠濟',
    opens: 0,
    provinces: ['qingdao', 'shandong'],
    points: [
      [968.6, 458.6],
      [960.7, 455.1],
      [955.5, 453.3],
      [942.2, 447.8],
      [930.9, 449.5],
      [918.4, 448.9],
      [902.8, 454.2],
    ],
  },
  {
    name: '正太',
    opens: 0,
    provinces: ['hebei', 'shanxi'],
    points: [
      [852.6, 427],
      [848.9, 426.6],
      [846.2, 428.1],
      [836, 433.1],
      [819.9, 438.3],
      [816.8, 434.5],
    ],
  },
  {
    name: '同蒲',
    opens: 0,
    provinces: ['shanxi', 'shaanxi'],
    points: [
      [826.5, 380.5],
      [818.1, 413.9],
      [818.7, 421.7],
      [816.8, 434.5],
      [811, 451],
      [803.9, 459.8],
      [799.8, 478],
      [797.6, 489.7],
      [779.1, 515.2],
    ],
  },
  {
    name: '平綏',
    opens: 0,
    provinces: ['beiping', 'hebei', 'chahar', 'shanxi', 'suiyuan'],
    points: [
      [881.7, 379.5],
      [876.3, 371.8],
      [865.2, 369.5],
      [853.2, 361.2],
      [826.5, 380.5],
      [823.2, 373],
      [821.2, 358.8],
      [796.2, 365.8],
      [766.7, 372.7],
    ],
  },
  {
    name: '北寧',
    opens: 0,
    provinces: ['beiping', 'hebei', 'tianjin', 'hebei', 'liaoning', 'shenyang'],
    points: [
      [881.7, 379.5],
      [881, 380.7],
      [889.1, 387.6],
      [895.9, 390.8],
      [899.4, 396.3],
      [915.4, 381.4],
      [924.4, 377.4],
      [938.3, 366.6],
      [945.6, 360.5],
      [962.4, 338.4],
      [988.1, 312.2],
      [999.2, 314.2],
    ],
  },
  {
    name: '南滿',
    opens: 0,
    provinces: ['shenyang', 'liaoning', 'jilin', 'haerbin'],
    points: [
      [999.2, 314.2],
      [1004.1, 301.1],
      [1008.3, 279.1],
      [1020.5, 258.6],
      [1031.8, 210.7],
    ],
  },
  {
    name: '湘桂',
    opens: 15,
    provinces: ['hunan', 'guangxi'],
    points: [
      [836.8, 697.9],
      [821.1, 707],
      [816.7, 716.2],
      [805, 724.1],
      [788.7, 741.3],
    ],
  },
  {
    name: '桂柳',
    opens: 30,
    provinces: ['guangxi'],
    points: [
      [788.7, 741.3],
      [769.8, 766.2],
    ],
  },
  {
    name: '黔桂',
    opens: 42,
    provinces: ['guangxi'],
    points: [
      [769.8, 766.2],
      [752.9, 761.9],
      [715.9, 757.8],
    ],
  },
  {
    name: '黔桂',
    opens: 72,
    provinces: ['guangxi', 'guizhou'],
    points: [
      [715.9, 757.8],
      [725.9, 750.2],
      [726.7, 730.5],
    ],
  },
];

// The Yangtze below 宜昌 and the Pearl River up to 梧州 carried shipping throughout. Each list is
// the provinces along it in order, like a railway's.
export const WATERWAYS: { name: string; provinces: ProvinceId[] }[] = [
  {
    name: '長江',
    provinces: ['shanghai', 'jiangsu', 'nanjing', 'jiangsu', 'anhui', 'jiangxi', 'hubei', 'hankou'],
  },
  { name: '珠江', provinces: ['guangzhou', 'guangdong', 'guangxi'] },
];

// Where Japan's fleets come in, drawn as anchors on the supply map. Cities sit beside their dot; 遼寧
// is 營口 and 臺灣 is 基隆.
export const PORTS: Record<string, [number, number]> = {
  tianjin: [912, 392],
  shanghai: [1024, 566],
  qingdao: [983, 455],
  liaoning: [982.9, 344.9],
  taiwan: [1041.1, 714.4],
};

const edgeKey = (a: ProvinceId, b: ProvinceId): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

// The pairs of neighbouring provinces joined by rail or river at a given month.
export function lineEdgesAt(turn: number): Set<string> {
  const edges = new Set<string>();
  const add = (provinces: ProvinceId[]) => {
    for (let i = 1; i < provinces.length; i++) edges.add(edgeKey(provinces[i - 1]!, provinces[i]!));
  };
  for (const line of RAILWAYS) if (line.opens <= turn) add(line.provinces);
  for (const way of WATERWAYS) add(way.provinces);
  return edges;
}

export const joinedByLine = (edges: Set<string>, a: ProvinceId, b: ProvinceId): boolean =>
  edges.has(edgeKey(a, b));
