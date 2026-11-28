import { createRandom, type Random } from '@/math/random';
import { dateLabel, FINAL_TURN } from '../data/calendar';
import { FACTIONS, JAPAN_REINFORCEMENT, LANDING_SITES, qualityOf, sideOf } from '../data/factions';
import { BULLETINS } from '../data/bulletins';
import { ADJACENCY, MAP_DATA } from '../data/mapData';
import { crossesRiver, MANPOWER, TERRAIN_DEFENCE, terrainOf } from '../data/provinces';
import { DORMANT_MUNICIPALITY, INITIAL_ARMIES, startOwner } from '../data/scenario';
import { BORDER_FRONTS, BORDER_ODDS, threatsTo } from './borderFronts';
import { harass, raiseBands } from './guerrillas';
import { CUT_OFF_ATTRITION, CUT_OFF_QUALITY, isBlocked, suppliedProvinces } from './supply';
import { inFront, isWarlord, rouse, WARLORD_IDS } from './unitedFront';
import { ALLIES, ATTACKED_RISE, BORDER_RISE, MONTHLY_RISE, NEWS_RISE } from '../data/unitedFront';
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
import { Province } from './Province';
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
  private landings: { toId: ProvinceId; troops: number }[] = [];
  private readonly random: Random;

  constructor({ seed = Date.now() }: GameOptions = {}) {
    this.random = createRandom(seed);
    for (const { id, cx, cy } of MAP_DATA.shapes) {
      if (id in DORMANT_MUNICIPALITY) continue;
      this.provinces.set(id, new Province(id, cx, cy, startOwner(id), INITIAL_ARMIES[id] ?? 0));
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
    return [{ kind: 'bulletin', text: outcome.report }];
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

  // The government's largest force.
  strongest(): Province {
    return Array.from(this.provinces.values())
      .filter(({ owner }) => owner === 'roc')
      .sort((a, b) => b.army - a.army)[0]!;
  }

  // New government troops, who gather at the seat of government.
  muster(troops: number): void {
    const seat = this.nations.roc.capital;
    const at = seat && this.get(seat.hostId).owner === 'roc' ? this.get(seat.hostId) : null;
    const place = at ?? this.strongest();
    if (place) place.army += troops;
  }

  // Sends troops out of the war's map, always leaving some to hold the ground.
  detach(province: Province | undefined, troops: number): void {
    if (province) province.army -= Math.min(troops, Math.max(0, province.army - 1));
  }

  // Troops from the sea, who attack when Japan next moves.
  planLanding(toId: ProvinceId, troops: number): void {
    this.landings.push({ toId, troops });
  }

  // Sends fresh troops to the Japanese province closest to a campaign's objective.
  reinforceFront(objective: ProvinceId, troops: number): void {
    const queue: ProvinceId[] = [objective];
    const seen = new Set(queue);
    while (queue.length > 0) {
      const province = this.get(queue.shift()!);
      if (province.owner === 'jap') {
        province.army += troops;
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

  // Neutral land is closed. An ally's province may be entered once its army has joined the
  // united front, but troops only ever move there.
  targetsOf(id: ProvinceId): ProvinceId[] {
    const { owner } = this.get(id);
    const resting = this.isResting(id);
    const { front } = this.war;
    // Under the government's orders, a joined army only brings its troops over.
    const lent = this.phase === 'roc' && owner !== 'roc' && inFront(front, owner);
    return this.neighborsOf(id).filter((neighborId) => {
      const target = this.get(neighborId).owner;
      if (isFlooded(this, owner, neighborId)) return false;
      if (lent) return target === 'roc';
      if (target === owner) return true;
      if (target === 'neutral') return false;
      if (sideOf(target) !== sideOf(owner)) return !resting;
      return (
        inFront(front, owner) && inFront(front, target) && (owner === 'roc' || target === 'roc')
      );
    });
  }

  isResting(id: ProvinceId): boolean {
    return this.get(id).restUntil >= this.turnNumber;
  }

  // Whether the province's owner is the one moving now.
  isActing(owner: NationId): boolean {
    if (this.phase === 'allies') return FACTIONS[owner].regional === true;
    return owner === this.phase;
  }

  // Only the government is played by hand.
  isSelectable(province: Province): boolean {
    const mine = this.phase === 'roc' && inFront(this.war.front, province.owner);
    return mine && province.army > 0 && !province.acted;
  }

  // Whether sending troops from one province to the other means a battle.
  isAttack(fromId: ProvinceId, toId: ProvinceId): boolean {
    return sideOf(this.get(fromId).owner) !== sideOf(this.get(toId).owner);
  }

  // The provinces whose troops have a line back to their sources.
  supplied(): Set<ProvinceId> {
    return suppliedProvinces(this);
  }

  // Guerrillas in a province fight beside the government's attack on it.
  bandHelping(fromId: ProvinceId, toId: ProvinceId): number {
    const helps = this.get(fromId).owner === 'roc' && this.isAttack(fromId, toId);
    return helps ? (this.war.bands[toId] ?? 0) : 0;
  }

  private battleInput(fromId: ProvinceId, toId: ProvinceId, troops: number): BattleInput {
    const to = this.get(toId);
    const { attack, defense } = this.strengths(fromId, toId);
    return {
      attackers: troops + this.bandHelping(fromId, toId),
      defenders: to.army,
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

  // What each side brings to a battle, for showing before it is fought.
  strengths(fromId: ProvinceId, toId: ProvinceId): { attack: number; defense: number } {
    const supplied = this.supplied();
    return {
      attack: this.qualityIn(this.get(fromId).owner, toId, supplied.has(fromId)),
      defense: this.qualityIn(this.get(toId).owner, toId, supplied.has(toId)),
    };
  }

  // Provinces and cities the resistance holds, out of all the war is fought over.
  get holdings(): { held: number; total: number } {
    const contested = this.contested();
    const held = contested.filter(({ id }) => this.holds(id)).length;
    return { held, total: contested.length };
  }

  // Chance that sending `troops` from one province takes the other.
  odds(fromId: ProvinceId, toId: ProvinceId, troops: number): number {
    return winChance(this.battleInput(fromId, toId, troops));
  }

  execAction(fromId: ProvinceId, toId: ProvinceId, troops: number): GameEvent[] {
    if (this.ended || !this.targetsOf(fromId).includes(toId)) return [];
    const from = this.get(fromId);
    const to = this.get(toId);
    const attackers = Math.min(Math.max(1, Math.floor(troops)), from.army);
    if (attackers <= 0) return [];

    from.army -= attackers;
    const attacker = this.nations[from.owner];
    const names = { fromName: from.name, toName: to.name, attackers };

    const outbreak = [...this.outbreak(from.owner, toId), ...this.provoke(from.owner, to.owner)];

    if (!this.isAttack(fromId, toId)) {
      to.army += attackers;
      to.acted = true;
      const context = { ...names, defenders: 0, attackerLoss: 0, defenderLoss: 0 };
      return [attacker.narrate('move', context)];
    }

    const defenders = to.army;
    const band = defenders > 0 ? this.bandHelping(fromId, toId) : 0;
    const battle = resolveBattle(this.battleInput(fromId, toId, attackers), this.random);
    if (band > 0) {
      delete this.war.bands[toId];
      outbreak.push({ kind: 'move', text: `游擊隊 ${band} 萬配合進攻${to.name}。` });
    }
    if (defenders > 0) this.rest(from);
    this.tally(from.owner, to.owner, battle);
    // The band bears the first losses and never adds to a garrison.
    const survivors = Math.min(attackers, attackers + band - battle.attackerLoss);
    const context = { ...names, defenders, ...battle };

    if (!battle.attackerWon) {
      to.army -= battle.defenderLoss;
      // The survivors fall back and are spent for this turn.
      from.army += survivors;
      from.acted = true;
      return [...outbreak, attacker.narrate('battleLose', context)];
    }

    const events = [...outbreak, attacker.narrate('battleWin', context)];
    events.push(...this.capture(to, from.owner, survivors, battle.defenderLoss));
    return events;
  }

  // Remembers a battle that cost Japan dearly.
  private tally(attacker: NationId, defender: NationId, battle: BattleResult): void {
    const attack = attacker === 'jap';
    if (!attack && defender !== 'jap') return;
    const killed = attack ? battle.attackerLoss : battle.defenderLoss;
    if (killed >= GREAT_VICTORY) this.war.greatVictory = true;
  }

  private rest(province: Province): void {
    province.restUntil = this.turnNumber + 1;
  }

  private outbreak(mover: NationId, targetId: ProvinceId): GameEvent[] {
    const battle = BATTLES[targetId];
    if (mover !== 'jap' || this.get(targetId).owner === 'jap') return [];
    return battle ? this.publishOnce(battle) : [];
  }

  private publishOnce(id: BulletinId): GameEvent[] {
    return this.published.has(id) ? [] : [this.publish(id), ...this.stir(id)];
  }

  private stir(id: BulletinId): GameEvent[] {
    const rise = NEWS_RISE[id];
    return rise ? WARLORD_IDS.flatMap((army) => this.rouseArmy(army, rise)) : [];
  }

  // Hands a province to the winner and reports whatever its fall brings about.
  private capture(
    to: Province,
    winner: NationId,
    troops: number,
    defenderLoss: number,
  ): GameEvent[] {
    const events: GameEvent[] = [];
    const previousOwner = to.owner;
    const retreat = this.retreat(to, to.army - defenderLoss);
    if (retreat) events.push(retreat);

    if (previousOwner === 'jap') this.war.retaken.add(to.id);
    to.owner = winner;
    to.army = troops;
    to.acted = true;
    if (defenderLoss > 0) this.rest(to);

    if (to.id === 'nanjing') {
      if (winner === 'jap') events.push(...this.publishOnce('nanjing'));
      else if (previousOwner === 'jap') events.push(...this.publishOnce('nanjingRetaken'));
    }
    if (winner === 'jap') events.push(...this.moveGovernment(to.id));

    events.push(...this.checkOutcome());
    return events;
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
    for (const province of ceded) province.owner = 'roc';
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
      const held = provinces.find(({ owner }) => owner === 'jap');
      if (held) {
        held.army += troops;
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
    return landings.flatMap(({ toId, troops }) => {
      const to = this.get(toId);
      if (this.ended) return [];
      if (to.owner === 'jap') {
        to.army += troops;
        return [{ kind: 'move' as const, text: `日軍 ${troops} 萬自海上增援${to.name}。` }];
      }
      return this.attackFromAbroad('海上', '艦上', toId, troops).events;
    });
  }

  private abroadInput(toId: ProvinceId, troops: number): BattleInput {
    const to = this.get(toId);
    return {
      attackers: troops,
      defenders: to.army,
      // They come straight from their own bases.
      attackQuality: this.qualityIn('jap', toId, true),
      defenseQuality: this.qualityIn(to.owner, toId, this.supplied().has(toId)),
      defenseBonus: TERRAIN_DEFENCE[terrainOf(toId)],
    };
  }

  // A Japanese attack from off the map. `returned` counts the beaten troops who get back.
  private attackFromAbroad(
    fromName: string,
    refuge: string,
    toId: ProvinceId,
    troops: number,
  ): { events: GameEvent[]; returned: number } {
    const to = this.get(toId);
    const defenders = to.army;
    const provoked = this.provoke('jap', to.owner);
    const battle = resolveBattle(this.abroadInput(toId, troops), this.random);
    this.tally('jap', to.owner, battle);
    if (!battle.attackerWon) {
      to.army -= battle.defenderLoss;
      const text = `日軍 ${troops} 萬自${fromName}進攻${to.name}未克，退回${refuge}；我軍損失 ${battle.defenderLoss} 萬。`;
      return {
        events: [...provoked, { kind: 'battleLose', text }],
        returned: troops - battle.attackerLoss,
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
    return { events, returned: 0 };
  }

  // Beaten defenders join the strongest neighbouring garrison of their own, if there is one.
  private retreat(from: Province, survivors: number): GameEvent | null {
    if (survivors <= 0) return null;
    const refuge = this.neighborsOf(from.id)
      .map((id) => this.get(id))
      .filter((province) => province.owner === from.owner)
      .sort((a, b) => b.army - a.army)[0];
    if (!refuge) return null;
    refuge.army += survivors;
    return { kind: 'retreat', text: `${from.name}守軍殘部 ${survivors} 萬退往${refuge.name}。` };
  }

  endPhase(): GameEvent[] {
    if (this.ended || this.awaitingChoice) return [];
    this.selectedId = null;
    for (const province of this.provinces.values()) province.acted = false;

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
      ...this.breakNews('turnStart'),
    ];
    raiseBands(this, this.random);
    this.record();
    return events;
  }

  // Replaces this month's entry if it already has one, as when the war ends part-way through.
  private record(): void {
    const strength = { resistance: 0, japan: 0, neutral: 0 };
    for (const { owner, army } of this.provinces.values()) strength[sideOf(owner)] += army;
    const { resistance, japan } = strength;
    const entry = { turn: this.turnNumber, held: this.holdings.held, resistance, japan };
    if (this.history.at(-1)?.turn === this.turnNumber) this.history.pop();
    this.history.push(entry);
  }

  private recruit(): GameEvent[] {
    const raised: Partial<Record<NationId, number>> = {};
    const supplied = this.supplied();
    for (const province of this.provinces.values()) {
      if (!supplied.has(province.id) || isBlocked(this, province.id)) continue;
      const rate =
        FACTIONS[province.owner].recruitRate *
        MANPOWER[province.id] *
        recruitFactor(this, province);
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
      (province) => province?.owner === 'jap',
    );
    this.shipment += landing ? this.japanReinforcement : 0;
    const shipped = Math.floor(this.shipment);
    this.shipment -= shipped;
    const japan = (raised.jap ?? 0) + shipped;
    if (landing) landing.army += shipped;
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
      const loss = Math.floor(province.army * CUT_OFF_ATTRITION);
      if (loss <= 0) continue;
      province.army -= loss;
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

  // Each month draws the regional armies closer to the government, the threatened ones fastest.
  private rally(): GameEvent[] {
    return WARLORD_IDS.flatMap((id) => {
      const threatened = Array.from(this.provinces.values()).some(
        (province) =>
          province.owner === id &&
          (threatsTo(this.war.fronts, province.id).length > 0 ||
            this.neighborsOf(province.id).some((next) => this.get(next).owner === 'jap')),
      );
      return this.rouseArmy(id, MONTHLY_RISE + (threatened ? BORDER_RISE : 0));
    });
  }

  private provoke(attacker: NationId, defender: NationId): GameEvent[] {
    const { provoked } = this.war.front;
    if (attacker !== 'jap' || !isWarlord(defender) || provoked.has(defender)) return [];
    provoked.add(defender);
    return this.rouseArmy(defender, ATTACKED_RISE);
  }

  private rouseArmy(id: WarlordId, amount: number): GameEvent[] {
    return rouse(this.war.front, id, amount) ? [this.publish(ALLIES[id].joins)] : [];
  }

  private recoverTaiwan(): GameEvent[] {
    const island = this.get(BEYOND_THE_SEA);
    if (island.owner !== 'jap') return [];
    island.owner = 'roc';
    island.army = 0;
    return this.publishOnce('taiwan');
  }

  private contested(): Province[] {
    return Array.from(this.provinces.values()).filter(({ owner }) => owner !== 'neutral');
  }

  private checkOutcome(): GameEvent[] {
    if (this.nations.roc.inExile) {
      this.result = { outcome: 'defeat' };
      this.record();
      return [{ kind: 'gameOver', text: '【全境淪陷】政府流亡，抗戰失敗……' }];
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
