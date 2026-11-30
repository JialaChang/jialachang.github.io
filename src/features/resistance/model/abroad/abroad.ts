import { LANDING_SITES, sideOf } from '../../data/war/factions';
import { tally } from '../politics/attitudes';
import { abroadInput } from '../battle/battleInput';
import { BORDER_FRONTS, BORDER_ODDS } from './borderFronts';
import { resolveBattle, winChance } from '../battle/combat';
import { provoke } from '../politics/frontPolitics';
import type { Game } from '../Game';
import { bleed } from '../battle/losses';
import { notify } from '../story/news';
import { capture } from '../battle/territory';
import type { GameEvent, ProvinceId } from '../types';

// From the middle of the war, Japan may land on any coast it can reach by sea.
const RAID_FROM = 24;
const RAID_CHANCE = 0.2;
const RAID_TROOPS = 9;
const COAST: ProvinceId[] = [
  'jiangsu',
  'zhejiang',
  'fujian',
  'guangdong',
  'guangxi',
  'shandong',
  'hebei',
  'shanghai',
  'qingdao',
  'tianjin',
];
const RETRIES = 2;
const RETRY_MIN = 4;
const RETRY_REINFORCEMENT = 3;

// Now and then a fleet gathers off a coast the government still holds; word comes a month
// before it lands.
export function watchCoast(game: Game): GameEvent[] {
  if (game.turnNumber < RAID_FROM || game.war.landings.length > 0) return [];
  if (!LANDING_SITES.some((id) => sideOf(game.get(id).owner) === 'japan')) return [];
  if (game.random() >= RAID_CHANCE * game.japanIntensity) return [];
  const coast = COAST.filter((id) => game.provinces.has(id) && game.holds(id));
  if (coast.length === 0) return [];
  const target = game.get(coast[Math.floor(game.random() * coast.length)]!);
  game.planLanding(target.id, RAID_TROOPS);
  return [
    notify(
      game,
      '敵艦集結外海',
      `情報：日軍艦隊集結外海，疑將於${target.name}登陸。`,
      `日軍${RAID_TROOPS}萬將於本月登陸${target.name}。`,
    ),
  ];
}

export function resolveLandings(game: Game): GameEvent[] {
  const landings = game.war.landings;
  game.war.landings = [];
  return landings.flatMap(({ toId, troops, tries }) => {
    const to = game.get(toId);
    if (game.ended) return [];
    if (sideOf(to.owner) === 'japan') {
      to.force('jap').army += troops;
      return [{ kind: 'move' as const, text: `日軍 ${troops} 萬自海上增援${to.name}。` }];
    }
    const { events, returned, won } = attackFromAbroad(game, '海上', '艦上', toId, troops);
    if (won) return events;
    // The defence at 上海 turns the campaign away from the lower Yangtze.
    if (toId === 'shanghai') game.war.shanghaiRepelled = true;
    // The fleet regroups and tries again, with what it has left.
    if (tries < RETRIES && returned >= RETRY_MIN) {
      game.planLanding(toId, returned + RETRY_REINFORCEMENT, tries + 1);
      events.push(
        notify(
          game,
          '敵艦捲土重來',
          `情報：登陸受挫的日軍整補後，疑將再犯${to.name}。`,
          `日軍${returned + RETRY_REINFORCEMENT}萬將於本月再犯${to.name}。`,
        ),
      );
    }
    return events;
  });
}

// Each open front reinforces the ground Japan holds there, or attacks once it is strong enough.
export function resolveBorderFronts(game: Game): GameEvent[] {
  const { fronts } = game.war;
  return BORDER_FRONTS.flatMap(({ id: frontId, name, targets, monthly }) => {
    const waiting = fronts[frontId];
    if (game.ended || waiting === undefined) return [];
    const paused = frontId === 'burma' && game.turnNumber < game.war.burmaHeldUntil;
    const strength = waiting + (paused ? 0 : monthly);
    fronts[frontId] = strength;
    const troops = Math.floor(strength);
    if (troops < 1) return [];

    const provinces = targets.map((target) => game.get(target));
    const held = provinces.find(({ owner }) => sideOf(owner) === 'japan');
    if (held) {
      held.force('jap').army += troops;
      fronts[frontId] = strength - troops;
      return [{ kind: 'move' as const, text: `日軍 ${troops} 萬自${name}增援${held.name}。` }];
    }
    // The target it has the best chance against.
    const best = provinces
      .map((to) => ({ to, odds: winChance(abroadInput(game, to.id, troops)) }))
      .sort((a, b) => b.odds - a.odds)[0]!;
    if (best.odds < BORDER_ODDS) return [];
    const { events, returned } = attackFromAbroad(game, name, '邊境', best.to.id, troops);
    fronts[frontId] = strength - troops + returned;
    return events;
  });
}

// A Japanese attack from off the map. `returned` counts the beaten troops who get back.
function attackFromAbroad(
  game: Game,
  fromName: string,
  refuge: string,
  toId: ProvinceId,
  troops: number,
): { events: GameEvent[]; returned: number; won: boolean } {
  const to = game.get(toId);
  const defenders = to.total;
  const provoked = provoke(game, 'jap', to.owner);
  const battle = resolveBattle(abroadInput(game, toId, troops), game.random);
  tally(game, 'jap', to.owner, battle);
  if (!battle.attackerWon) {
    bleed(to, battle.defenderLoss);
    const text = `日軍 ${troops} 萬自${fromName}進攻${to.name}未克，退回${refuge}；我軍損失 ${battle.defenderLoss} 萬。`;
    return {
      events: [...provoked, { kind: 'battleLose', text }],
      returned: troops - battle.attackerLoss,
      won: false,
    };
  }
  const context = { fromName, toName: to.name, attackers: troops, defenders, ...battle };
  // Land taken from off the map is supplied from there.
  game.war.footholds.add(toId);
  const events = [
    ...provoked,
    game.nations.jap.narrate('battleWin', context),
    ...capture(game, to, 'jap', troops - battle.attackerLoss, battle.defenderLoss),
  ];
  return { events, returned: 0, won: true };
}
