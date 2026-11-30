import { MANPOWER } from '../../data/map/provinces';
import { sideOf } from '../../data/war/factions';
import type { Game } from '../Game';
import { japanAdvancing, japanHolds, menaced } from './situation';
import type { BulletinId, ChoiceId, ProvinceId } from '../types';
import type { Rule } from './war';

// A province this populous (in millions) sends refugees on the road when it falls.
const POPULOUS = 20;
// Japanese troops killed in one battle that make it news at home.
export const GREAT_VICTORY = 10;
// Provinces cut off at once before hunger becomes news.
const MANY_CUT_OFF = 3;

const SOVIET_TROOPS = 4;
const OVERSEAS_TROOPS = 2;
const YOUTH_TROOPS = 10;
const COMFORT_TROOPS = 3;
const SHIPPED_TROOPS = 10;
const EXPEDITION_TROOPS = 8;
const STILWELL_TROOPS = 10;
const XINJIANG_TROOPS = 4;
const YEAR = 12;
// How long a lasting change to recruitment holds, counting the month it takes to begin.
const ONE_YEAR_ON = YEAR + 1;
const TWO_YEARS_ON = 2 * YEAR + 1;
// A levy begins with the next month's, so it ends one month later than it lasts.
const HALF_YEAR = 6;

// The province around the seat has fallen, or more Japanese troops stand at its border than
// defend it.
function threatenedSeat(game: Game, seat: ProvinceId, around: ProvinceId): boolean {
  if (game.nations.roc.capital?.locId !== seat || !game.holds(seat)) return false;
  if (japanHolds(game, around)) return true;
  const enemy = game
    .neighborsOf(around)
    .flatMap((id) => game.get(id).garrisons())
    .filter(([faction]) => sideOf(faction) === 'japan')
    .reduce((sum, [, { army }]) => sum + army, 0);
  return enemy > game.get(around).total;
}

const between = (game: Game, from: number, to: number) =>
  game.turnNumber >= from && game.turnNumber <= to;

// In the order the news breaks, after the campaigns of the same month.
export const EVENT_RULES: Rule[] = [
  { id: 'sovietPact', turn: 2, apply: (game) => game.muster(SOVIET_TROOPS) },
  { id: 'airDay', turn: 2, at: 'turnEnd', when: (game) => game.holds('zhejiang') },
  {
    id: 'warehouse',
    when: (game) => between(game, 3, 8) && japanHolds(game, 'shanghai'),
  },
  {
    id: 'treasures',
    turn: 5,
    when: (game) =>
      game.holds('nanjing') && (japanHolds(game, 'shanghai') || menaced(game, 'jiangsu')),
  },
  {
    id: 'lianda',
    turn: 10,
    when: (game) => game.holds('yunnan') && japanHolds(game, 'beiping', 'tianjin'),
  },
  { id: 'leaflets', turn: 11, when: (game) => game.holds('hankou') },
  {
    id: 'yichang',
    when: (game) =>
      between(game, 12, 30) &&
      game.holds('hankou') &&
      game.holds('hubei') &&
      menaced(game, 'hubei', 'hankou'),
  },
  {
    id: 'changshaFire',
    // The telegram speaks of the enemy at the north of 湖南, so 湖北 must have fallen.
    when: (game) => between(game, 17, 40) && menaced(game, 'hunan') && japanHolds(game, 'hubei'),
  },
  { id: 'wangTelegram', turn: 18, when: (game) => japanHolds(game, 'nanjing') },
  {
    id: 'overseas',
    turn: 20,
    when: (game) => game.holds('yunnan'),
    apply: (game) => game.muster(OVERSEAS_TROOPS),
  },
  {
    id: 'airRaids',
    turn: 23,
    when: (game) => game.holds('chongqing') && japanHolds(game, 'hankou', 'hubei'),
  },
  { id: 'zhangZizhong', turn: 35, when: (game) => menaced(game, 'hubei') },
  { id: 'landTax', turn: 48 },
  {
    id: 'flyingTigers',
    turn: 54,
    when: (game) => game.holds('yunnan') && game.war.fronts.indochina !== undefined,
  },
  {
    id: 'expedition',
    turn: 57,
    when: (game) => game.holds('yunnan') && japanAdvancing(game),
  },
  {
    id: 'xinjiang',
    turn: 63,
    when: (game) => game.holds('gansu'),
    apply: (game) => game.joinXinjiang(XINJIANG_TROOPS),
  },
  { id: 'famine', turn: 61, when: (game) => game.holds('henan') },
  { id: 'newTreaties', turn: 67 },
  { id: 'madameSpeech', turn: 68 },
  { id: 'inflation', turn: 73 },
  { id: 'youthArmy', turn: 88, apply: (game) => game.muster(YOUTH_TROOPS) },
  {
    id: 'stilwell',
    turn: 88,
    when: (game) => game.war.aid && game.war.fronts.burma !== undefined,
  },
  // The government is asked whether to leave its seat once the enemy stands at the province
  // around it, as it left 南京 and 武漢 before they fell.
  { id: 'leaveNanjing', when: (game) => threatenedSeat(game, 'nanjing', 'jiangsu') },
  { id: 'leaveHankou', when: (game) => threatenedSeat(game, 'hankou', 'hubei') },
  // The rest wait for what the war brings, whenever that is.
  {
    id: 'refugees',
    when: (game) =>
      Array.from(game.provinces.values()).some(
        ({ id, owner }) => sideOf(owner) === 'japan' && MANPOWER[id] >= POPULOUS,
      ),
  },
  {
    id: 'comforts',
    when: (game) => game.war.greatVictory,
    apply: (game) => game.muster(COMFORT_TROOPS),
  },
  { id: 'wuhanRetaken', when: (game) => game.war.retaken.has('hankou') },
  {
    id: 'starvation',
    when: (game) => {
      const supplied = game.supplied();
      const cut = Array.from(game.provinces.values()).filter(
        ({ id, owner }) => sideOf(owner) === 'resistance' && !supplied.has(id),
      );
      return cut.length >= MANY_CUT_OFF;
    },
  },
];

interface Outcome {
  // Written in the battle log, unless news follows.
  report: string;
  apply?: (game: Game) => void;
  follow?: BulletinId;
}

// What each answer to a decision brings about.
export const DECISIONS: Partial<Record<BulletinId, Partial<Record<ChoiceId, Outcome>>>> = {
  huayuankou: {
    breach: {
      report: '政府下令掘開黃河大堤。',
      apply: (game) => game.breachDike(),
      follow: 'breach',
    },
    hold: { report: '政府決定不掘黃河大堤。' },
  },
  changshaFire: {
    burn: {
      report: '長沙守軍奉令舉火。',
      apply: (game) => {
        const until = game.turnNumber + ONE_YEAR_ON;
        game.levy({ who: 'japan', factor: 0, until, provinces: ['hunan'] });
        game.levy({ who: 'resistance', factor: 0.5, until, provinces: ['hunan'] });
      },
      follow: 'changshaBurnt',
    },
    keep: { report: '政府決定保全長沙，留城固守。' },
  },
  yichang: {
    troops: {
      report: '宜昌船隻先運部隊入川。',
      apply: (game) => {
        game.muster(SHIPPED_TROOPS);
        game.levy({ who: 'resistance', factor: 0.9, until: game.turnNumber + TWO_YEARS_ON });
      },
    },
    industry: { report: '宜昌船隻先運工廠器材入川，後方工廠陸續復工。' },
  },
  expedition: {
    dispatch: {
      report: '中國遠征軍開赴緬甸。',
      apply: (game) => {
        game.detach(game.get('yunnan'), EXPEDITION_TROOPS);
        game.war.burmaHeldUntil = game.turnNumber + YEAR;
      },
    },
    guard: { report: '政府決定固守滇境，不出兵緬甸。' },
  },
  landTax: {
    cash: {
      report: '田賦仍收法幣。',
      apply: (game) =>
        game.levy({ who: 'government', factor: 0.9, until: game.turnNumber + TWO_YEARS_ON }),
    },
    kind: {
      report: '田賦改徵實物。',
      apply: (game) =>
        game.levy({ who: 'allies', factor: 0.85, until: game.turnNumber + TWO_YEARS_ON }),
    },
  },
  famine: {
    levy: {
      report: '軍糧照徵，豫民流離。',
      apply: (game) =>
        game.levy({
          who: 'resistance',
          factor: 0,
          until: game.turnNumber + HALF_YEAR + 1,
          provinces: ['henan'],
        }),
    },
    relief: {
      report: '本月停徵，開倉賑濟。',
      // The month's levy comes before its news, so the next one is the one forgone.
      apply: (game) => game.levy({ who: 'resistance', factor: 0, until: game.turnNumber + 2 }),
    },
  },
  leaveNanjing: {
    relocate: { report: '國民政府移駐武漢。', apply: (game) => game.leaveCapital() },
    stand: { report: '政府決定留駐南京。', apply: (game) => game.war.stoodAt.push('nanjing') },
  },
  leaveHankou: {
    relocate: { report: '國民政府西遷重慶，四川改隸中央。', apply: (game) => game.leaveCapital() },
    stand: { report: '政府決定坐鎮武漢。', apply: (game) => game.war.stoodAt.push('hankou') },
  },
  stilwell: {
    yield: {
      report: '史迪威接掌指揮，中央軍一部調赴緬甸。',
      apply: (game) => {
        game.war.aidFactor = 2;
        game.detach(game.strongest(), STILWELL_TROOPS, 'roc');
      },
    },
    recall: {
      report: '美方召回史迪威，援華一度停滯。',
      apply: (game) => (game.war.aidSuspendedUntil = game.turnNumber + 3),
    },
  },
};
