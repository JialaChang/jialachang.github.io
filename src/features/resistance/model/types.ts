export type NationId = 'roc' | 'jap';

// Cities under direct central government control (院轄市).
export type MunicipalityId =
  | 'nanjing'
  | 'shanghai'
  | 'beiping'
  | 'tianjin'
  | 'qingdao'
  | 'shenyang'
  | 'haerbin'
  | 'guangzhou'
  | 'hankou'
  | 'chongqing';

export type ProvinceId =
  | 'jiangsu'
  | 'zhejiang'
  | 'anhui'
  | 'jiangxi'
  | 'hubei'
  | 'hunan'
  | 'sichuan'
  | 'xikang'
  | 'fujian'
  | 'taiwan'
  | 'guangdong'
  | 'guangxi'
  | 'yunnan'
  | 'guizhou'
  | 'hebei'
  | 'shandong'
  | 'henan'
  | 'shanxi'
  | 'shaanxi'
  | 'gansu'
  | 'ningxia'
  | 'qinghai'
  | 'suiyuan'
  | 'chahar'
  | 'rehe'
  | 'liaoning'
  | 'jilin'
  | 'heilongjiang'
  | 'xinjiang'
  | 'xizang'
  | 'menggu'
  | MunicipalityId;

export interface ProvinceShape {
  id: ProvinceId;
  cx: number;
  cy: number;
  d: string;
}

export interface MapData {
  W: number;
  H: number;
  shapes: ProvinceShape[];
}

// locId places the star; the government relocates once hostId falls.
export interface CapitalSeat {
  locId: ProvinceId;
  hostId: ProvinceId;
  text: string;
}

export type TemplatedKind = 'move' | 'battleWin' | 'battleLose';
export type EventKind = TemplatedKind | 'capitalFell' | 'turnChange' | 'gameOver';

export interface GameEvent {
  kind: EventKind;
  text: string;
}

export interface NarrativeContext {
  fromName: string;
  toName: string;
  attackers: number;
  // Defender strength before the battle.
  defenders: number;
  // Survivors of whichever side won.
  remaining: number;
}

export type NationNarrative = Record<TemplatedKind, (context: NarrativeContext) => string>;
