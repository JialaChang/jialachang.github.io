import {
  MORALE_MAX,
  MORALE_MIN,
  POSTURE_HOLD,
  RESOLVE_START,
  type Posture,
} from '../../data/war/diplomacy';
import { LANDING_TROOPS } from '../../data/war/campaigns';
import { FACTIONS, sideOf } from '../../data/war/factions';
import { openFront, type FrontStrengths } from '../abroad/borderFronts';
import { EVENT_RULES } from './events';
import type { Game } from '../Game';
import type { Bands } from '../politics/guerrillas';
import type { Province } from '../Province';
import { bordersJapan, japanAdvancing, japanHolds, menaced, OLD_OCCUPATION } from './situation';
import type { BulletinId, NationId, ProvinceId } from '../types';
import { createFrontState, type FrontState } from '../politics/unitedFront';

// What the war's events have changed so far.
export interface WarState {
  guerrilla: 0 | 1 | 2;
  puppetRegime: boolean;
  // How set each government is on the war, and the attitude the player has taken.
  japanResolve: number;
  rocResolve: number;
  // None until the player first takes one; until then neither side's resolve drifts.
  posture: Posture | null;
  postureSince: number;
  // Set once the landing at 上海 has been beaten off, which turns Japan's campaign north.
  shanghaiRepelled: boolean;
  aid: boolean;
  aidNeedsYunnan: boolean;
  // The last month in which the victory at 台兒莊 still lifts the armies nearby.
  moraleUntil: number;
  breached: boolean;
  floodedUntil: number;
  fronts: FrontStrengths;
  // Land Japan has taken from off the map, which supplies it and which it then fights over.
  footholds: Set<ProvinceId>;
  front: FrontState;
  bands: Bands;
  // Changes to recruitment that decisions and events have brought.
  levies: Levy[];
  // Until this month, the front in 緬甸 gains no troops.
  burmaHeldUntil: number;
  aidFactor: number;
  aidSuspendedUntil: number;
  // Whether a battle has yet cost Japan dearly, and the places won back from it.
  greatVictory: boolean;
  retaken: Set<ProvinceId>;
  // Capitals the government chose to hold to the last rather than leave in good time.
  stoodAt: ProvinceId[];
  // Troops from the sea, who attack when Japan next moves.
  landings: Landing[];
  // Whole units of Japanese reinforcement are shipped as they add up; the rest waits.
  shipment: number;
}

export interface Landing {
  toId: ProvinceId;
  troops: number;
  // How many times the fleet has already been beaten off.
  tries: number;
}

export interface Levy {
  who: 'resistance' | 'government' | 'allies' | 'japan';
  factor: number;
  // The first month it no longer applies.
  until: number;
  // Left out for every province.
  provinces?: ProvinceId[];
}

export const createWarState = (): WarState => ({
  guerrilla: 0,
  puppetRegime: false,
  japanResolve: RESOLVE_START,
  rocResolve: RESOLVE_START,
  posture: null,
  postureSince: -POSTURE_HOLD,
  shanghaiRepelled: false,
  aid: false,
  aidNeedsYunnan: false,
  moraleUntil: 0,
  breached: false,
  floodedUntil: 0,
  fronts: {},
  footholds: new Set(),
  front: createFrontState(),
  bands: {},
  levies: [],
  burmaHeldUntil: 0,
  aidFactor: 1,
  aidSuspendedUntil: 0,
  greatVictory: false,
  retaken: new Set(),
  stoodAt: [],
  landings: [],
  shipment: 0,
});

function levyApplies({ who }: Levy, owner: NationId): boolean {
  if (who === 'japan') return sideOf(owner) === 'japan';
  if (who === 'government') return owner === 'roc';
  if (who === 'allies') return FACTIONS[owner].regional === true;
  return sideOf(owner) === 'resistance';
}

const NORTH_CHINA: ProvinceId[] = [
  'hebei',
  'shanxi',
  'shandong',
  'chahar',
  'suiyuan',
  'henan',
  'beiping',
  'tianjin',
  'qingdao',
];
const MORALE_PROVINCES: ProvinceId[] = ['shandong', 'jiangsu'];
const MORALE_BONUS = 1.3;
const AID_BONUS = 0.1;
const GUERRILLA_YIELD = [1, 0.5, 0.25] as const;
export const FLOOD_TURNS = 12;
const MORALE_TURNS = 3;
const ICHIGO_TROOPS = 30;
const WANG_TROOPS = 8;

export const morale = (resolve: number): number =>
  MORALE_MIN + ((MORALE_MAX - MORALE_MIN) * resolve) / 100;

export function recruitFactor(game: Game, province: Province): number {
  const { war } = game;
  const { id, owner } = province;
  let factor = sideOf(owner) === 'resistance' ? morale(war.rocResolve) : 1;
  if (war.breached) {
    if (id === 'henan') return 0;
    if (id === 'anhui' || id === 'jiangsu') factor *= 0.5;
  }
  for (const levy of war.levies) {
    const here = !levy.provinces || levy.provinces.includes(id);
    if (here && game.turnNumber < levy.until && levyApplies(levy, owner)) factor *= levy.factor;
  }
  if (sideOf(owner) !== 'japan') return factor;
  if (NORTH_CHINA.includes(id)) factor *= GUERRILLA_YIELD[war.guerrilla];
  if (war.puppetRegime && !OLD_OCCUPATION.includes(id)) factor *= 2;
  return factor;
}

// Added to or multiplied into a side's quality for a battle fought over `battlefield`.
export function adjustQuality(
  game: Game,
  nation: NationId,
  quality: number,
  battlefield: ProvinceId,
): number {
  if (sideOf(nation) !== 'resistance') return quality;
  const { war } = game;
  const flowing = game.turnNumber >= war.aidSuspendedUntil;
  const aided = war.aid && flowing && (!war.aidNeedsYunnan || game.holds('yunnan'));
  const base = quality + (aided ? AID_BONUS * war.aidFactor : 0);
  const roused = game.turnNumber < war.moraleUntil && MORALE_PROVINCES.includes(battlefield);
  return roused ? base * MORALE_BONUS : base;
}

// The flood keeps Japan out of 河南 for a year.
export const isFlooded = (game: Game, mover: NationId, targetId: ProvinceId): boolean =>
  sideOf(mover) === 'japan' && targetId === 'henan' && game.turnNumber < game.war.floodedUntil;

// News of what happened during a month waits until it is over.
export type NewsTime = 'turnStart' | 'turnEnd';

export interface Rule {
  id: BulletinId;
  turn?: number;
  at?: NewsTime;
  // Checked each month until it holds; without a turn, the news can break at any time.
  when?: (game: Game) => boolean;
  apply?: (game: Game) => void;
}

// The war's campaigns, in the order the news breaks.
const CAMPAIGN_RULES: Rule[] = [
  { id: 'lugou', turn: 1 },
  {
    id: 'shanghai',
    turn: 2,
    when: (game) => game.holds('shanghai'),
    apply: (game) => game.planLanding('shanghai', LANDING_TROOPS),
  },
  { id: 'pingxing', turn: 3, at: 'turnEnd', apply: (game) => (game.war.guerrilla = 1) },
  {
    id: 'taierzhuang',
    turn: 10,
    when: (game) => menaced(game, ...MORALE_PROVINCES),
    apply: (game) => (game.war.moraleUntil = game.turnNumber + MORALE_TURNS),
  },
  {
    id: 'huayuankou',
    // The proposal arises once Japan stands on the border while 河南 and 漢口 still hold.
    when: (game) =>
      game.turnNumber >= 10 &&
      game.turnNumber <= 22 &&
      game.holds('henan') &&
      game.holds('hankou') &&
      bordersJapan(game, 'henan'),
  },
  {
    id: 'dayawan',
    turn: 16,
    when: (game) => game.holds('guangdong') && japanAdvancing(game),
    apply: (game) => game.planLanding('guangdong', LANDING_TROOPS),
  },
  {
    id: 'wang',
    turn: 33,
    // His government sits in 南京, and follows from his call for peace.
    when: (game) => game.hasPublished('wangTelegram') && japanHolds(game, 'nanjing'),
    apply: (game) => {
      game.war.puppetRegime = true;
      game.raiseWangRegime(WANG_TROOPS);
    },
  },
  {
    id: 'hundred',
    turn: 38,
    when: (game) => japanHolds(game, 'hebei', 'shanxi', 'shandong', 'henan', 'beiping'),
    apply: (game) => (game.war.guerrilla = 2),
  },
  {
    id: 'indochina',
    turn: 39,
    when: japanAdvancing,
    apply: (game) => openFront(game.war.fronts, 'indochina'),
  },
  {
    id: 'pacific',
    turn: 54,
    apply: (game) => {
      game.japanReinforcement /= 2;
      game.war.aid = true;
    },
  },
  {
    id: 'burma',
    turn: 59,
    when: japanAdvancing,
    apply: (game) => {
      game.war.aidNeedsYunnan = true;
      openFront(game.war.fronts, 'burma');
      // The expedition has blunted the army that arrives.
      if (game.turnNumber < game.war.burmaHeldUntil) game.war.fronts.burma! /= 2;
    },
  },
  {
    id: 'ichigo',
    turn: 82,
    when: (game) => japanAdvancing(game) && menaced(game, 'henan'),
    apply: (game) => game.reinforceFront('henan', ICHIGO_TROOPS),
  },
];

export const RULES: Rule[] = [...CAMPAIGN_RULES, ...EVENT_RULES];
