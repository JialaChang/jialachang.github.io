// The regional armies that joined the war under the government but kept their own command.
export type WarlordId = 'jinsui' | 'gui' | 'chuan' | 'dian' | 'ma';
// 中共 holds no land of its own: it fights as bands behind the enemy's lines.
export type NationId = 'roc' | 'jap' | WarlordId | 'ccp' | 'neutral';
// Each month the government moves, then the regional armies, then Japan.
export type Phase = 'roc' | 'allies' | 'jap';
export type Side = 'resistance' | 'japan' | 'neutral';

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
  // Provinces allies sign over to the government when it moves here, besides the seat itself.
  cedes?: ProvinceId[];
  text: string;
}

export type TemplatedKind = 'move' | 'battleWin' | 'battleLose';
export type EventKind =
  TemplatedKind | 'retreat' | 'capitalFell' | 'turnChange' | 'recruit' | 'bulletin' | 'gameOver';

export type BulletinId =
  | 'lugou'
  | 'shanghai'
  | 'pingxing'
  | 'nanjing'
  | 'taierzhuang'
  | 'huayuankou'
  | 'breach'
  | 'dayawan'
  | 'wang'
  | 'hundred'
  | 'pacific'
  | 'burma'
  | 'indochina'
  | 'sovietPact'
  | 'airDay'
  | 'warehouse'
  | 'treasures'
  | 'lianda'
  | 'leaflets'
  | 'wangTelegram'
  | 'overseas'
  | 'airRaids'
  | 'zhangZizhong'
  | 'flyingTigers'
  | 'newTreaties'
  | 'madameSpeech'
  | 'inflation'
  | 'youthArmy'
  | 'refugees'
  | 'comforts'
  | 'wuhanRetaken'
  | 'starvation'
  | 'changshaFire'
  | 'changshaBurnt'
  | 'yichang'
  | 'expedition'
  | 'landTax'
  | 'famine'
  | 'stilwell'
  | 'guiJoins'
  | 'chuanJoins'
  | 'jinsuiJoins'
  | 'dianJoins'
  | 'maJoins'
  | 'ccpJoins'
  | 'ichigo'
  | 'surrender'
  | 'wuhan'
  | 'changsha'
  | 'nanjingRetaken'
  | 'mainland'
  | 'taiwan';

export type ChoiceId =
  | 'breach'
  | 'hold'
  | 'burn'
  | 'keep'
  | 'troops'
  | 'industry'
  | 'dispatch'
  | 'guard'
  | 'cash'
  | 'kind'
  | 'levy'
  | 'relief'
  | 'yield'
  | 'recall';

export interface Choice {
  id: ChoiceId;
  label: string;
  effect: string;
}

export interface Bulletin {
  headline: string;
  // Left out when the event is told only through its window (see data/scenes.ts).
  body?: string;
  // Left out for news triggered by the war, which carries the date it happened.
  date?: string;
  // What the news changes in the game.
  effect?: string;
  // Present on a decision for the player; such a card closes only by choosing.
  choices?: Choice[];
}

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
  attackerLoss: number;
  defenderLoss: number;
}

export type NationNarrative = Record<TemplatedKind, (context: NarrativeContext) => string>;
