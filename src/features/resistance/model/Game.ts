import { createRandom, type Random } from '@/math/random';
import { dateLabel, FINAL_TURN } from '../data/war/calendar';
import {
  CONQUEST_RISE,
  INTENSITY_MAX,
  INTENSITY_MIN,
  PACIFIC_DRIFT,
  POSTURE_DRIFT,
  POSTURE_HOLD,
  POSTURE_NAME,
  RESOLVE_CEILING,
  VICTORY_FALL,
  type Posture,
} from '../data/war/diplomacy';
import {
  FACTIONS,
  JAPAN_REINFORCEMENT,
  LANDING_SITES,
  levyEase,
  qualityOf,
  sideOf,
} from '../data/war/factions';
import { BULLETINS } from '../data/news/bulletins';
import { ADJACENCY, MAP_DATA } from '../data/map/mapData';
import { crossesRiver, MANPOWER, TERRAIN_DEFENCE, terrainOf } from '../data/map/provinces';
import {
  DORMANT_MUNICIPALITY,
  INITIAL_ARMIES,
  INITIAL_GUESTS,
  startOwner,
} from '../data/war/scenario';
import { BORDER_FRONTS, BORDER_ODDS, threatsTo } from './borderFronts';
import { harass, raiseBands } from './guerrillas';
import { CUT_OFF_ATTRITION, CUT_OFF_QUALITY, suppliedProvinces } from './supply';
import {
  FRONT_IDS,
  inFront,
  isWarlord,
  lure,
  rouse,
  WARLORD_IDS,
  type FrontMember,
} from './unitedFront';
import {
  ALLIES,
  ATTACKED_RISE,
  BORDER_RISE,
  CCP_FRONT,
  JOIN_AT,
  LEAN_BORDER,
  LEAN_PUPPETS,
  MONTHLY_RISE,
  NEWS_RISE,
} from '../data/war/unitedFront';
import {
  RIVER_BONUS,
  resolveBattle,
  winChance,
  type BattleInput,
  type BattleResult,
} from './combat';
import { DECISIONS, GREAT_VICTORY } from './events';
import { createNations } from './createNations';
import type { Nation } from './Nation';
import { Province, type Force } from './Province';
import type {
  Bulletin,
  BulletinId,
  ChoiceId,
  GameEvent,
  NationId,
  Phase,
  ProvinceId,
  WarlordId,
} from './types';
import {
  adjustQuality,
  createWarState,
  type Levy,
  FLOOD_TURNS,
  isFlooded,
  recruitFactor,
  RULES,
  type NewsTime,
} from './war';

export type Rating = '慘勝' | '堅守' | '光復';

export interface GameResult {
  outcome: 'victory' | 'defeat';
  rating?: Rating;
}

// How the war stood in one month, for the record shown to the player.
export interface Snapshot {
  turn: number;
  held: number;
  // Troops under arms (萬) on each side.
  resistance: number;
  japan: number;
}

export interface GameOptions {
  seed?: number;
}

// Share of the contested provinces the resistance holds at the end, for each rating.
// Held by Japan since 1895 and out of any army's reach; it returns when the war is won.
const BEYOND_THE_SEA: ProvinceId = 'taiwan';

interface Landing {
  toId: ProvinceId;
  troops: number;
  // How many times the fleet has already been beaten off.
  tries: number;
}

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

// The battles named for the first Japanese attack on these provinces.
const BATTLES: Partial<Record<ProvinceId, BulletinId>> = {
  hubei: 'wuhan',
  hankou: 'wuhan',
  hunan: 'changsha',
};

const RATING_THRESHOLDS: [number, Rating][] = [
  [0.9, '光復'],
  [0.6, '堅守'],
  [0, '慘勝'],
];

export class Game {
  readonly provinces = new Map<ProvinceId, Province>();
  readonly nations: Record<NationId, Nation> = createNations();
  phase: Phase = 'roc';
  turnNumber = 1;
  selectedId: ProvinceId | null = null;
  // Whole units are shipped as they add up; the rest waits for the next month.
  private shipment = 0;
  result: GameResult | null = null;
  japanReinforcement = JAPAN_REINFORCEMENT;
  readonly war = createWarState();
  // One entry per month, and every piece of news with the month it broke.
  readonly history: Snapshot[] = [];
  readonly chronicle: { turn: number; id: BulletinId }[] = [];
  // News waiting to be read, oldest first.
  readonly bulletins: (Bulletin & { id: BulletinId })[] = [];
  // Reports of the news that broke before the first move.
  readonly openingEvents: GameEvent[];
  private readonly published = new Set<BulletinId>();
  private landings: Landing[] = [];
  private readonly random: Random;

  constructor({ seed = Date.now() }: GameOptions = {}) {
    this.random = createRandom(seed);
    for (const { id, cx, cy } of MAP_DATA.shapes) {
      if (id in DORMANT_MUNICIPALITY) continue;
      const province = new Province(id, cx, cy, startOwner(id), INITIAL_ARMIES[id] ?? 0);
      for (const [guest, army] of Object.entries(INITIAL_GUESTS[id] ?? {})) {
        province.force(guest as NationId).army = army!;
      }
      this.provinces.set(id, province);
    }
    this.openingEvents = this.breakNews('turnStart');
    this.record();
  }

  // Whether the resistance side holds a province.
  holds(id: ProvinceId): boolean {
    return sideOf(this.get(id).owner) === 'resistance';
  }

  // The player must answer a pending decision before the month can go on.
  get awaitingChoice(): boolean {
    return this.bulletins.some(({ choices }) => choices);
  }

  // Closes the news on top, unless it asks for a decision.
  dismiss(): void {
    if (!this.bulletins[0]?.choices) this.bulletins.shift();
  }

  choose(choice: ChoiceId): GameEvent[] {
    const asked = this.bulletins[0];
    if (!asked?.choices?.some(({ id }) => id === choice)) return [];
    this.bulletins.shift();
    const outcome = DECISIONS[asked.id]![choice]!;
    outcome.apply?.(this);
    if (outcome.follow) return [this.publish(outcome.follow)];
    return [{ kind: 'decision', text: outcome.report }];
  }

  // Cuts the 黃河 dike: a year's flood across 河南, and lasting damage to its people.
  breachDike(): void {
    this.war.breached = true;
    this.war.floodedUntil = this.turnNumber + FLOOD_TURNS;
  }

  levy(levy: Levy): void {
    this.war.levies.push(levy);
  }

  hasPublished(id: BulletinId): boolean {
    return this.published.has(id);
  }

  // Where the government's largest force stands.
  strongest(): Province {
    return Array.from(this.provinces.values()).sort(
      (a, b) => b.strengthOf('roc') - a.strengthOf('roc'),
    )[0]!;
  }

  // New government troops, who gather at the seat of government.
  muster(troops: number): void {
    const seat = this.nations.roc.capital;
    const at = seat && this.get(seat.hostId).owner === 'roc' ? this.get(seat.hostId) : null;
    (at ?? this.strongest()).force('roc').army += troops;
  }

  // Sends a faction's troops out of the war's map, always leaving some to hold the ground.
  detach(province: Province, troops: number, faction: NationId = province.owner): void {
    const force = province.force(faction);
    force.army -= Math.min(troops, Math.max(0, force.army - 1));
  }

  // 汪's government takes over what Japan holds of 南京 and 江蘇, with troops of its own.
  raiseWangRegime(troops: number): void {
    const seats = (['nanjing', 'jiangsu'] as const).map((id) => this.get(id));
    for (const province of seats) {
      province.home = 'wang';
      if (sideOf(province.owner) === 'japan') province.cede('wang');
    }
    const base = seats.find(({ owner }) => owner === 'wang');
    if (base) base.force('wang').army += troops;
  }

  // Troops from the sea, who attack when Japan next moves.
  planLanding(toId: ProvinceId, troops: number, tries = 0): void {
    this.landings.push({ toId, troops, tries });
  }

  // Now and then a fleet gathers off a coast the government still holds; word comes a month
  // before it lands.
  private watchCoast(): GameEvent[] {
    if (this.turnNumber < RAID_FROM || this.landings.length > 0) return [];
    if (!LANDING_SITES.some((id) => sideOf(this.get(id).owner) === 'japan')) return [];
    if (this.random() >= RAID_CHANCE * this.japanIntensity) return [];
    const coast = COAST.filter((id) => this.provinces.has(id) && this.holds(id));
    if (coast.length === 0) return [];
    const target = this.get(coast[Math.floor(this.random() * coast.length)]!);
    this.planLanding(target.id, RAID_TROOPS);
    return [
      this.notify(
        '敵艦集結外海',
        `情報：日軍艦隊集結外海，疑將於${target.name}登陸。`,
        `日軍${RAID_TROOPS}萬將於本月登陸${target.name}。`,
      ),
    ];
  }

  // Sends fresh troops to the Japanese province closest to a campaign's objective.
  reinforceFront(objective: ProvinceId, troops: number): void {
    const queue: ProvinceId[] = [objective];
    const seen = new Set(queue);
    while (queue.length > 0) {
      const province = this.get(queue.shift()!);
      if (sideOf(province.owner) === 'japan') {
        province.force('jap').army += troops;
        return;
      }
      for (const next of this.neighborsOf(province.id)) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
  }

  // News made up on the day, such as a warning of a landing; it is told once and not kept in the
  // record of the war's news.
  private notify(headline: string, body: string, effect: string): GameEvent {
    this.bulletins.push({ id: 'landing', headline, body, effect, date: this.date });
    return { kind: 'bulletin', text: `【${headline}】${effect}` };
  }

  private publish(id: BulletinId): GameEvent {
    this.published.add(id);
    this.chronicle.push({ turn: this.turnNumber, id });
    const bulletin = BULLETINS[id];
    this.bulletins.push({ ...bulletin, id, date: bulletin.date ?? this.date });
    return { kind: 'bulletin', text: `【${bulletin.headline}】${bulletin.effect ?? ''}` };
  }

  // Each piece of news breaks at most once, in its month or when the war brings it about.
  private breakNews(at: NewsTime): GameEvent[] {
    const events: GameEvent[] = [];
    for (const { id, turn, at: due = 'turnStart', when, apply } of RULES) {
      if (due !== at) continue;
      if (this.published.has(id) || (turn !== undefined && turn !== this.turnNumber)) continue;
      if (when && !when(this)) continue;
      apply?.(this);
      events.push(this.publish(id), ...this.stir(id));
    }
    return events;
  }

  get ended(): boolean {
    return this.result !== null;
  }

  get date(): string {
    return dateLabel(this.turnNumber);
  }

  get(id: ProvinceId): Province {
    const province = this.provinces.get(id);
    if (!province) throw new Error(`Province not found: "${id}"`);
    return province;
  }

  neighborsOf(id: ProvinceId): ProvinceId[] {
    return ADJACENCY[id].filter((neighbor) => this.provinces.has(neighbor));
  }

  // Whether a faction's troops may stand in a province held by a friend. The government and
  // the regional armies need the united front; Japan and its client states go where they like.
  canEnter(faction: NationId, id: ProvinceId): boolean {
    const { owner } = this.get(id);
    if (owner === faction) return true;
    if (owner === 'neutral' || sideOf(owner) !== sideOf(faction)) return false;
    if (sideOf(faction) === 'japan') return true;
    return inFront(this.war.front, faction) && inFront(this.war.front, owner);
  }

  // Where a faction's force in `id` may go: to friendly land it may enter, or to attack.
  targetsOf(id: ProvinceId, faction: NationId = this.get(id).owner): ProvinceId[] {
    const resting = this.isResting(id, faction);
    return this.neighborsOf(id).filter((neighborId) => {
      const target = this.get(neighborId).owner;
      if (isFlooded(this, faction, neighborId)) return false;
      if (target === 'neutral') return false;
      if (sideOf(target) !== sideOf(faction)) return !resting;
      return this.canEnter(faction, neighborId);
    });
  }

  isResting(id: ProvinceId, faction: NationId = this.get(id).owner): boolean {
    return (this.get(id).forces[faction]?.restUntil ?? 0) >= this.turnNumber;
  }

  // Whether a faction is the one moving now.
  isActing(faction: NationId): boolean {
    if (this.phase === 'allies') return FACTIONS[faction].regional === true;
    if (this.phase === 'jap') return sideOf(faction) === 'japan';
    return faction === this.phase;
  }

  // Only the government's own troops are played by hand.
  isSelectable(province: Province): boolean {
    const force = province.forces.roc;
    return this.phase === 'roc' && !!force && force.army > 0 && !force.acted;
  }

  // Whether a faction sending troops into a province means a battle.
  isAttack(faction: NationId, toId: ProvinceId): boolean {
    return sideOf(faction) !== sideOf(this.get(toId).owner);
  }

  // The provinces whose troops have a line back to their sources.
  supplied(): Set<ProvinceId> {
    return suppliedProvinces(this);
  }

  // Guerrillas in a province fight beside the government's attack on it.
  bandHelping(faction: NationId, toId: ProvinceId): number {
    const helps = faction === 'roc' && this.isAttack(faction, toId);
    return helps ? (this.war.bands[toId] ?? 0) : 0;
  }

  private battleInput(
    fromId: ProvinceId,
    toId: ProvinceId,
    troops: number,
    faction: NationId,
  ): BattleInput {
    const { attack, defense } = this.strengths(fromId, toId, faction);
    return {
      attackers: troops + this.bandHelping(faction, toId),
      defenders: this.get(toId).total,
      attackQuality: attack,
      defenseQuality: defense,
      defenseBonus:
        TERRAIN_DEFENCE[terrainOf(toId)] * (crossesRiver(fromId, toId) ? RIVER_BONUS : 1),
    };
  }

  private qualityIn(nation: NationId, battlefield: ProvinceId, supplied: boolean): number {
    const quality = adjustQuality(this, nation, qualityOf(nation, this.turnNumber), battlefield);
    return supplied ? quality : quality * CUT_OFF_QUALITY;
  }

  // The defenders fight together, each at its own strength.
  private defenceQuality(id: ProvinceId, supplied: boolean): number {
    const province = this.get(id);
    const total = province.total;
    if (total === 0) return this.qualityIn(province.owner, id, supplied);
    return province
      .garrisons()
      .reduce(
        (sum, [faction, { army }]) => sum + (this.qualityIn(faction, id, supplied) * army) / total,
        0,
      );
  }

  // What each side brings to a battle, for showing before it is fought.
  strengths(
    fromId: ProvinceId,
    toId: ProvinceId,
    faction: NationId = this.get(fromId).owner,
  ): { attack: number; defense: number } {
    const supplied = this.supplied();
    return {
      attack: this.qualityIn(faction, toId, supplied.has(fromId)),
      defense: this.defenceQuality(toId, supplied.has(toId)),
    };
  }

  // Provinces and cities the resistance holds, out of all the war is fought over.
  get holdings(): { held: number; total: number } {
    const contested = this.contested();
    const held = contested.filter(({ id }) => this.holds(id)).length;
    return { held, total: contested.length };
  }

  // Chance that sending `troops` from one province takes the other.
  odds(
    fromId: ProvinceId,
    toId: ProvinceId,
    troops: number,
    faction: NationId = this.get(fromId).owner,
  ): number {
    return winChance(this.battleInput(fromId, toId, troops, faction));
  }

  // Moves or attacks with one faction's force; the holder's unless another is named.
  execAction(
    fromId: ProvinceId,
    toId: ProvinceId,
    troops: number,
    faction: NationId = this.get(fromId).owner,
  ): GameEvent[] {
    if (this.ended || !this.targetsOf(fromId, faction).includes(toId)) return [];
    const from = this.get(fromId);
    const to = this.get(toId);
    const attackers = Math.min(Math.max(1, Math.floor(troops)), from.strengthOf(faction));
    if (attackers <= 0) return [];

    const source = from.force(faction);
    source.army -= attackers;
    const attacker = this.nations[faction];
    const names = { fromName: from.name, toName: to.name, attackers };

    const outbreak = [...this.outbreak(faction, toId), ...this.provoke(faction, to.owner)];

    if (!this.isAttack(faction, toId)) {
      const arrived = to.force(faction);
      arrived.army += attackers;
      arrived.acted = true;
      const context = { ...names, defenders: 0, attackerLoss: 0, defenderLoss: 0 };
      return [attacker.narrate('move', context)];
    }

    const defenders = to.total;
    const band = defenders > 0 ? this.bandHelping(faction, toId) : 0;
    const battle = resolveBattle(this.battleInput(fromId, toId, attackers, faction), this.random);
    if (band > 0) {
      delete this.war.bands[toId];
      outbreak.push({ kind: 'move', text: `游擊隊 ${band} 萬配合進攻${to.name}。` });
    }
    if (defenders > 0) this.rest(source);
    this.tally(faction, to.owner, battle);
    // The band bears the first losses and never adds to a garrison.
    const survivors = Math.min(attackers, attackers + band - battle.attackerLoss);
    const context = { ...names, defenders, ...battle };

    if (!battle.attackerWon) {
      this.bleed(to, battle.defenderLoss);
      // The survivors fall back and are spent for this turn.
      source.army += survivors;
      source.acted = true;
      return [...outbreak, attacker.narrate('battleLose', context)];
    }

    const events = [...outbreak, attacker.narrate('battleWin', context)];
    events.push(...this.capture(to, faction, survivors, battle.defenderLoss));
    return events;
  }

  // Shares losses among a province's defenders by their size.
  private bleed(province: Province, loss: number): void {
    const garrisons = province.garrisons().sort(([, a], [, b]) => b.army - a.army);
    const total = province.total;
    let left = Math.min(loss, total);
    for (const [, force] of garrisons) {
      const share = Math.floor((loss * force.army) / total);
      force.army -= share;
      left -= share;
    }
    // What rounding leaves falls on the largest first.
    for (const [, force] of garrisons) {
      const extra = Math.min(left, force.army);
      force.army -= extra;
      left -= extra;
    }
  }

  // Remembers a battle that cost Japan dearly.
  private tally(attacker: NationId, defender: NationId, battle: BattleResult): void {
    const attack = sideOf(attacker) === 'japan';
    if (!attack && sideOf(defender) !== 'japan') return;
    const killed = attack ? battle.attackerLoss : battle.defenderLoss;
    if (killed < GREAT_VICTORY) return;
    // The first such victory shakes Japan's resolve; the rest are expected.
    if (!this.war.greatVictory) this.shift('japan', -VICTORY_FALL);
    this.war.greatVictory = true;
  }

  private rest(force: Force): void {
    force.restUntil = this.turnNumber + 1;
  }

  private outbreak(mover: NationId, targetId: ProvinceId): GameEvent[] {
    const battle = BATTLES[targetId];
    if (sideOf(mover) !== 'japan' || sideOf(this.get(targetId).owner) === 'japan') return [];
    return battle ? this.publishOnce(battle) : [];
  }

  private publishOnce(id: BulletinId): GameEvent[] {
    return this.published.has(id) ? [] : [this.publish(id), ...this.stir(id)];
  }

  private stir(id: BulletinId): GameEvent[] {
    const rise = NEWS_RISE[id];
    return rise ? FRONT_IDS.flatMap((member) => this.rouseArmy(member, rise)) : [];
  }

  // Hands a province to the winner and reports whatever its fall brings about.
  private capture(
    to: Province,
    winner: NationId,
    troops: number,
    defenderLoss: number,
  ): GameEvent[] {
    const events: GameEvent[] = [];
    const previousSide = sideOf(to.owner);
    this.bleed(to, defenderLoss);
    for (const [faction, force] of to.garrisons()) {
      const retreat = this.retreat(to, faction, force.army);
      if (retreat) events.push(retreat);
    }

    const side = sideOf(winner);
    if (previousSide === 'japan') this.war.retaken.add(to.id);
    else if (side === 'japan') this.shift('japan', CONQUEST_RISE);
    to.forces = {};
    to.cede(this.holderAfter(to, winner));
    const force = to.force(winner);
    force.army = troops;
    force.acted = true;
    if (defenderLoss > 0) this.rest(force);

    if (to.id === 'nanjing') {
      if (side === 'japan') events.push(...this.publishOnce('nanjing'));
      else if (previousSide === 'japan') events.push(...this.publishOnce('nanjingRetaken'));
    }
    if (side === 'japan') events.push(...this.moveGovernment(to.id));

    events.push(...this.checkOutcome());
    return events;
  }

  // Land goes back to the friend whose home it is. Otherwise the winner holds it, though
  // what a client state takes belongs to Japan.
  private holderAfter({ home }: Province, winner: NationId): NationId {
    if (sideOf(winner) === 'japan') return sideOf(home) === 'japan' ? home : 'jap';
    const { front } = this.war;
    const friend = home === winner || (inFront(front, home) && inFront(front, winner));
    return sideOf(home) === 'resistance' && friend ? home : winner;
  }

  // An ally may be holding the next seat, so any province still resisting will do.
  private moveGovernment(fallenId: ProvinceId): GameEvent[] {
    const { roc } = this.nations;
    const relocation = roc.relocateCapital(fallenId, (id) => this.holds(id));
    if (!relocation) return [];
    const events: GameEvent[] = [{ kind: 'capitalFell', text: relocation }];

    const seat = roc.capital;
    if (!seat) return events;
    const ceded = [seat.hostId, ...(seat.cedes ?? [])]
      .map((id) => this.get(id))
      .filter(({ id, owner }) => owner !== 'roc' && this.holds(id));
    // The land changes hands; the 川軍's troops stay its own, now fighting beside the government.
    for (const province of ceded) {
      const { owner } = province;
      if (isWarlord(owner)) rouse(this.war.front, owner, JOIN_AT);
      province.cede('roc');
      province.home = 'roc';
    }
    // The report speaks of entering 四川, so only the move there carries it.
    if (seat.cedes && ceded.length > 0) {
      const names = ceded.map(({ name }) => name).join('、');
      events.push({ kind: 'capitalFell', text: `國府入川，${names}改隸中央。` });
    }
    return events;
  }

  // Each open front reinforces the ground Japan holds there, or attacks once it is strong enough.
  private resolveBorderFronts(): GameEvent[] {
    const { fronts } = this.war;
    return BORDER_FRONTS.flatMap(({ id: frontId, name, targets, monthly }) => {
      const waiting = fronts[frontId];
      if (this.ended || waiting === undefined) return [];
      const paused = frontId === 'burma' && this.turnNumber < this.war.burmaHeldUntil;
      const strength = waiting + (paused ? 0 : monthly);
      fronts[frontId] = strength;
      const troops = Math.floor(strength);
      if (troops < 1) return [];

      const provinces = targets.map((target) => this.get(target));
      const held = provinces.find(({ owner }) => sideOf(owner) === 'japan');
      if (held) {
        held.force('jap').army += troops;
        fronts[frontId] = strength - troops;
        return [{ kind: 'move' as const, text: `日軍 ${troops} 萬自${name}增援${held.name}。` }];
      }
      // The target it has the best chance against.
      const best = provinces
        .map((to) => ({ to, odds: winChance(this.abroadInput(to.id, troops)) }))
        .sort((a, b) => b.odds - a.odds)[0]!;
      if (best.odds < BORDER_ODDS) return [];
      const { events, returned } = this.attackFromAbroad(name, '邊境', best.to.id, troops);
      fronts[frontId] = strength - troops + returned;
      return events;
    });
  }

  private resolveLandings(): GameEvent[] {
    const landings = this.landings;
    this.landings = [];
    return landings.flatMap(({ toId, troops, tries }) => {
      const to = this.get(toId);
      if (this.ended) return [];
      if (sideOf(to.owner) === 'japan') {
        to.force('jap').army += troops;
        return [{ kind: 'move' as const, text: `日軍 ${troops} 萬自海上增援${to.name}。` }];
      }
      const { events, returned, won } = this.attackFromAbroad('海上', '艦上', toId, troops);
      if (won) return events;
      // The defence at 上海 turns the campaign away from the lower Yangtze.
      if (toId === 'shanghai') this.war.shanghaiRepelled = true;
      // The fleet regroups and tries again, with what it has left.
      if (tries < RETRIES && returned >= RETRY_MIN) {
        this.planLanding(toId, returned + RETRY_REINFORCEMENT, tries + 1);
        events.push(
          this.notify(
            '敵艦捲土重來',
            `情報：登陸受挫的日軍整補後，疑將再犯${to.name}。`,
            `日軍${returned + RETRY_REINFORCEMENT}萬將於本月再犯${to.name}。`,
          ),
        );
      }
      return events;
    });
  }

  private abroadInput(toId: ProvinceId, troops: number): BattleInput {
    const to = this.get(toId);
    return {
      attackers: troops,
      defenders: to.total,
      // They come straight from their own bases.
      attackQuality: this.qualityIn('jap', toId, true),
      defenseQuality: this.defenceQuality(toId, this.supplied().has(toId)),
      defenseBonus: TERRAIN_DEFENCE[terrainOf(toId)],
    };
  }

  // A Japanese attack from off the map. `returned` counts the beaten troops who get back.
  private attackFromAbroad(
    fromName: string,
    refuge: string,
    toId: ProvinceId,
    troops: number,
  ): { events: GameEvent[]; returned: number; won: boolean } {
    const to = this.get(toId);
    const defenders = to.total;
    const provoked = this.provoke('jap', to.owner);
    const battle = resolveBattle(this.abroadInput(toId, troops), this.random);
    this.tally('jap', to.owner, battle);
    if (!battle.attackerWon) {
      this.bleed(to, battle.defenderLoss);
      const text = `日軍 ${troops} 萬自${fromName}進攻${to.name}未克，退回${refuge}；我軍損失 ${battle.defenderLoss} 萬。`;
      return {
        events: [...provoked, { kind: 'battleLose', text }],
        returned: troops - battle.attackerLoss,
        won: false,
      };
    }
    const context = { fromName, toName: to.name, attackers: troops, defenders, ...battle };
    // Land taken from off the map is supplied from there.
    this.war.footholds.add(toId);
    const events = [
      ...provoked,
      this.nations.jap.narrate('battleWin', context),
      ...this.capture(to, 'jap', troops - battle.attackerLoss, battle.defenderLoss),
    ];
    return { events, returned: 0, won: true };
  }

  // Beaten troops fall back to a neighbour they may enter, their own land and their own
  // largest force there first.
  private retreat(from: Province, faction: NationId, survivors: number): GameEvent | null {
    const refuge = this.neighborsOf(from.id)
      .map((id) => this.get(id))
      .filter(({ id }) => this.canEnter(faction, id))
      .sort(
        (a, b) =>
          Number(b.owner === faction) - Number(a.owner === faction) ||
          b.strengthOf(faction) - a.strengthOf(faction),
      )[0];
    if (!refuge) return null;
    refuge.force(faction).army += survivors;
    const who = faction === from.owner ? '守軍' : FACTIONS[faction].name;
    return { kind: 'retreat', text: `${from.name}${who}殘部 ${survivors} 萬退往${refuge.name}。` };
  }

  endPhase(): GameEvent[] {
    if (this.ended || this.awaitingChoice) return [];
    this.selectedId = null;
    for (const province of this.provinces.values()) {
      for (const force of Object.values(province.forces)) force.acted = false;
    }

    if (this.phase === 'roc') {
      this.phase = 'allies';
      return [];
    }
    if (this.phase === 'allies') {
      this.phase = 'jap';
      return [
        { kind: 'turnChange', text: '—— 日軍行動 ——' },
        ...harass(this, this.random),
        ...this.resolveLandings(),
        ...this.resolveBorderFronts(),
      ];
    }

    this.phase = 'roc';
    const closing = this.breakNews('turnEnd');
    if (this.turnNumber >= FINAL_TURN) {
      return [...closing, this.publish('surrender'), ...this.finish()];
    }
    this.turnNumber++;
    const events: GameEvent[] = [
      ...closing,
      { kind: 'turnChange', text: `—— ${this.date} ——` },
      ...this.starve(),
      ...this.recruit(),
      ...this.rally(),
      ...this.tuneAttitudes(),
      ...this.breakNews('turnStart'),
      ...this.watchCoast(),
    ];
    raiseBands(this, this.random);
    this.record();
    return events;
  }

  // Replaces this month's entry if it already has one, as when the war ends part-way through.
  private record(): void {
    const { resistance, japan } = this.strengthBySide();
    const entry = { turn: this.turnNumber, held: this.holdings.held, resistance, japan };
    if (this.history.at(-1)?.turn === this.turnNumber) this.history.pop();
    this.history.push(entry);
  }

  private strengthBySide(): Record<'resistance' | 'japan' | 'neutral', number> {
    const strength = { resistance: 0, japan: 0, neutral: 0 };
    for (const province of this.provinces.values()) {
      for (const [faction, { army }] of province.garrisons()) strength[sideOf(faction)] += army;
    }
    return strength;
  }

  private recruit(): GameEvent[] {
    const raised: Partial<Record<NationId, number>> = {};
    const supplied = this.supplied();
    // The more men a side already has under arms, the fewer are left to raise.
    const strength = this.strengthBySide();
    for (const province of this.provinces.values()) {
      if (!supplied.has(province.id)) continue;
      const rate =
        FACTIONS[province.owner].recruitRate *
        MANPOWER[province.id] *
        recruitFactor(this, province) *
        levyEase(sideOf(province.owner), strength);
      province.recruitProgress += rate;
      const whole = Math.floor(province.recruitProgress);
      if (whole <= 0) continue;
      province.recruitProgress -= whole;
      province.army += whole;
      raised[province.owner] = (raised[province.owner] ?? 0) + whole;
    }

    const events: GameEvent[] = [];
    const resistance = (Object.keys(raised) as NationId[])
      .filter((id) => sideOf(id) === 'resistance')
      .reduce((sum, id) => sum + raised[id]!, 0);
    if (resistance > 0) {
      events.push({ kind: 'recruit', text: `各地徵得新兵 ${resistance} 萬。` });
    }

    const landing = LANDING_SITES.map((id) => this.provinces.get(id)).find(
      (province) => province && sideOf(province.owner) === 'japan',
    );
    this.shipment += landing
      ? this.japanReinforcement * this.japanIntensity * levyEase('japan', strength)
      : 0;
    const shipped = Math.floor(this.shipment);
    this.shipment -= shipped;
    const recruited = (Object.keys(raised) as NationId[])
      .filter((id) => sideOf(id) === 'japan')
      .reduce((sum, id) => sum + raised[id]!, 0);
    const japan = recruited + shipped;
    if (landing) landing.force('jap').army += shipped;
    if (japan > 0) {
      const where = landing ? `，主力登陸${landing.name}` : '';
      events.push({ kind: 'recruit', text: `日軍增兵 ${japan} 萬${where}。` });
    }
    return events;
  }

  // Troops cut off from their sources waste away.
  private starve(): GameEvent[] {
    const supplied = this.supplied();
    const lost = { resistance: [] as string[], japan: [] as string[] };
    const total = { resistance: 0, japan: 0 };
    for (const province of this.provinces.values()) {
      const side = sideOf(province.owner);
      if (side === 'neutral' || supplied.has(province.id)) continue;
      let loss = 0;
      for (const [, force] of province.garrisons()) {
        const wasted = Math.floor(force.army * CUT_OFF_ATTRITION);
        force.army -= wasted;
        loss += wasted;
      }
      if (loss <= 0) continue;
      lost[side].push(province.name);
      total[side] += loss;
    }
    return (['resistance', 'japan'] as const)
      .filter((side) => total[side] > 0)
      .map((side) => ({
        kind: 'retreat',
        text: `${side === 'japan' ? '日軍' : '我軍'}補給斷絕：${lost[side].join('、')}減員 ${total[side]} 萬。`,
      }));
  }

  // How hard Japan presses the war, from its resolve.
  get japanIntensity(): number {
    return INTENSITY_MIN + ((INTENSITY_MAX - INTENSITY_MIN) * this.war.japanResolve) / 100;
  }

  private shift(who: 'japan' | 'roc', amount: number): void {
    const key = who === 'japan' ? 'japanResolve' : 'rocResolve';
    const ceiling = who === 'roc' ? RESOLVE_CEILING : 100;
    this.war[key] = Math.max(0, Math.min(ceiling, this.war[key] + amount));
  }

  // The attitude the government takes towards Japan; once taken it holds for a while.
  canChangePosture(): boolean {
    return (
      this.phase === 'roc' && !this.ended && this.turnNumber - this.war.postureSince >= POSTURE_HOLD
    );
  }

  setPosture(posture: Posture): GameEvent[] {
    if (!this.canChangePosture() || posture === this.war.posture) return [];
    this.war.posture = posture;
    this.war.postureSince = this.turnNumber;
    return [{ kind: 'decision', text: `政府轉取「${POSTURE_NAME[posture]}」之姿。` }];
  }

  // Each month the two governments' resolve moves with the posture taken and the war itself.
  private tuneAttitudes(): GameEvent[] {
    const drift = POSTURE_DRIFT[this.war.posture];
    this.shift('japan', drift.japan + (this.published.has('pacific') ? PACIFIC_DRIFT : 0));
    this.shift('roc', drift.roc);
    return [];
  }

  // Each month draws the armies closer to the government, the threatened ones fastest, while
  // Japan and its client regimes pull on those that have not yet come in.
  private rally(): GameEvent[] {
    const bordering = (id: WarlordId) =>
      Array.from(this.provinces.values()).some(
        (province) =>
          province.owner === id &&
          (threatsTo(this.war.fronts, province.id).length > 0 ||
            this.neighborsOf(province.id).some((next) => sideOf(this.get(next).owner) === 'japan')),
      );
    const drawn = WARLORD_IDS.flatMap((id) => {
      const threatened = bordering(id);
      const pull = (this.war.puppetRegime ? LEAN_PUPPETS : 0) + (threatened ? LEAN_BORDER : 0);
      const events = pull > 0 && lure(this.war.front, id, pull) ? this.defect(id) : [];
      return [...this.rouseArmy(id, MONTHLY_RISE + (threatened ? BORDER_RISE : 0)), ...events];
    });
    return [...drawn, ...this.rouseArmy('ccp', MONTHLY_RISE)];
  }

  // An army pulled too far over hands its land and troops to Japan's client regime.
  private defect(id: WarlordId): GameEvent[] {
    for (const province of this.provinces.values()) {
      const own = province.forces[id];
      if (province.owner !== id && !own) continue;
      const army = own?.army ?? 0;
      delete province.forces[id];
      if (province.owner === id) {
        province.cede('wang');
        province.home = 'wang';
      }
      if (army > 0) province.force('wang').army += army;
    }
    return [
      { kind: 'warning', text: `【叛降】${FACTIONS[id].name}倒向日方，轄地與部隊轉歸偽政權。` },
    ];
  }

  // 新疆 turns to the government: its land and a garrison pass to the central army.
  joinXinjiang(troops: number): void {
    const province = this.get('xinjiang');
    province.forces = {};
    province.cede('roc');
    province.home = 'roc';
    province.force('roc').army = troops;
  }

  private provoke(attacker: NationId, defender: NationId): GameEvent[] {
    const { provoked } = this.war.front;
    if (sideOf(attacker) !== 'japan' || !isWarlord(defender) || provoked.has(defender)) return [];
    provoked.add(defender);
    return this.rouseArmy(defender, ATTACKED_RISE);
  }

  private rouseArmy(id: FrontMember, amount: number): GameEvent[] {
    if (!rouse(this.war.front, id, amount)) return [];
    return [this.publish(id === 'ccp' ? CCP_FRONT.joins : ALLIES[id].joins)];
  }

  private recoverTaiwan(): GameEvent[] {
    const island = this.get(BEYOND_THE_SEA);
    if (sideOf(island.owner) !== 'japan') return [];
    island.forces = {};
    island.cede('roc');
    return this.publishOnce('taiwan');
  }

  private contested(): Province[] {
    return Array.from(this.provinces.values()).filter(({ owner }) => owner !== 'neutral');
  }

  private checkOutcome(): GameEvent[] {
    if (this.nations.roc.inExile) {
      this.result = { outcome: 'defeat' };
      this.record();
      return [{ kind: 'gameOver', text: '【首都失守】國民政府流亡，抗戰失敗……' }];
    }
    const mainland = this.contested().filter(({ id }) => id !== BEYOND_THE_SEA);
    if (mainland.some(({ owner }) => sideOf(owner) !== 'resistance')) return [];
    this.result = { outcome: 'victory', rating: '光復' };
    const news = [this.publish('mainland'), ...this.recoverTaiwan()];
    this.record();
    return [...news, { kind: 'gameOver', text: '【抗戰勝利】我軍光復全境，日軍勢力盡逐！' }];
  }

  // The war ends with the surrender in the final month, however far the front has moved.
  private finish(): GameEvent[] {
    const { held, total } = this.holdings;
    const share = held / total;
    const rating = RATING_THRESHOLDS.find(([threshold]) => share >= threshold)![1];
    this.result = { outcome: 'victory', rating };
    // Rated first: the island returns by treaty, not by the army's doing.
    const news = this.recoverTaiwan();
    this.record();
    return [
      ...news,
      {
        kind: 'gameOver',
        text: `【抗戰勝利】日本宣布投降，八年抗戰終告勝利。戰果：${rating}（守住 ${held}／${total} 省市）。`,
      },
    ];
  }
}
