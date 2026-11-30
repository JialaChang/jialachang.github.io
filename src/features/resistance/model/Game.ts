import { createRandom, type Random } from '@/math/random';
import { dateLabel, FINAL_TURN } from '../data/war/calendar';
import type { Posture } from '../data/war/diplomacy';
import { JAPAN_REINFORCEMENT, sideOf } from '../data/war/factions';
import { ADJACENCY, MAP_DATA } from '../data/map/mapData';
import {
  DORMANT_MUNICIPALITY,
  INITIAL_ARMIES,
  INITIAL_GUESTS,
  startOwner,
} from '../data/war/scenario';
import { resolveBorderFronts, resolveLandings, watchCoast } from './abroad/abroad';
import { canChangePosture, intensity, setPosture, tuneAttitudes } from './politics/attitudes';
import { assaultInput, bandHelping, defenceQuality, qualityIn } from './battle/battleInput';
import { winChance } from './battle/combat';
import { DECISIONS } from './story/events';
import { createNations } from './createNations';
import { rally } from './politics/frontPolitics';
import { leaveCapital, muster, strongest } from './politics/government';
import { harass, raiseBands } from './politics/guerrillas';
import { breakNews, publish } from './story/news';
import type { Nation } from './Nation';
import { finish, holdings, record, type GameResult, type Snapshot } from './story/outcome';
import { Province } from './Province';
import { recruit } from './economy/recruitment';
import { carryOut, stamp } from './battle/resolveOrders';
import { starve, suppliedProvinces } from './economy/supply';
import type {
  Bulletin,
  BulletinId,
  BoardState,
  ChoiceId,
  GameEvent,
  NationId,
  Order,
  ProvinceId,
} from './types';
import { inFront } from './politics/unitedFront';
import { createWarState, FLOOD_TURNS, isFlooded, type Levy } from './story/war';

export type { GameResult, Rating, Snapshot } from './story/outcome';

export interface GameOptions {
  seed?: number;
}

export class Game {
  readonly provinces = new Map<ProvinceId, Province>();
  readonly nations: Record<NationId, Nation> = createNations();
  turnNumber = 1;
  selectedId: ProvinceId | null = null;
  // The government's orders for this month, carried out when the month ends.
  orders: Order[] = [];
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
  readonly published = new Set<BulletinId>();
  readonly random: Random;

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
    this.openingEvents = breakNews(this, 'turnStart');
    record(this);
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
    if (outcome.follow) return [publish(this, outcome.follow)];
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
    return strongest(this);
  }

  // New government troops, who gather at the seat of government.
  muster(troops: number): void {
    muster(this, troops);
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
    this.war.landings.push({ toId, troops, tries });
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

  // The government leaves its seat in good time, as it left 南京 and 武漢 before they fell.
  leaveCapital(): void {
    leaveCapital(this);
  }

  // 新疆 turns to the government: its land and a garrison pass to the central army.
  joinXinjiang(troops: number): void {
    const province = this.get('xinjiang');
    province.forces = {};
    province.cede('roc');
    province.home = 'roc';
    province.force('roc').army = troops;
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
    return this.neighborsOf(id).filter((neighborId) => {
      const target = this.get(neighborId).owner;
      if (isFlooded(this, faction, neighborId)) return false;
      if (target === 'neutral') return false;
      if (sideOf(target) !== sideOf(faction)) return true;
      return this.canEnter(faction, neighborId);
    });
  }

  // Troops a faction has already sent out of a province, in the orders given.
  committed(id: ProvinceId, faction: NationId, orders: Order[] = this.orders): number {
    return orders
      .filter((order) => order.fromId === id && order.faction === faction)
      .reduce((sum, { troops }) => sum + troops, 0);
  }

  // What is left to give orders with.
  available(id: ProvinceId, faction: NationId, orders: Order[] = this.orders): number {
    return Math.max(0, this.get(id).strengthOf(faction) - this.committed(id, faction, orders));
  }

  // Sends troops where the government wants them at the month's end; a second order to the same
  // place adds to the first. Returns whether the order stands.
  order(fromId: ProvinceId, toId: ProvinceId, troops: number, faction: NationId = 'roc'): boolean {
    if (this.ended || !this.targetsOf(fromId, faction).includes(toId)) return false;
    const sent = Math.min(Math.max(1, Math.floor(troops)), this.available(fromId, faction));
    if (sent <= 0 || this.get(fromId).strengthOf(faction) <= 0) return false;
    const same = this.orders.find(
      (order) => order.fromId === fromId && order.toId === toId && order.faction === faction,
    );
    if (same) same.troops += sent;
    else this.orders.push({ fromId, toId, troops: sent, faction });
    return true;
  }

  cancelOrder(fromId: ProvinceId, toId: ProvinceId, faction: NationId = 'roc'): void {
    this.orders = this.orders.filter(
      (order) => !(order.fromId === fromId && order.toId === toId && order.faction === faction),
    );
  }

  // Only the government's own troops are given orders by hand.
  isSelectable(province: Province): boolean {
    return this.available(province.id, 'roc') > 0;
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
    return bandHelping(this, faction, toId);
  }

  // What each side brings to a battle, for showing before it is fought.
  strengths(
    fromId: ProvinceId,
    toId: ProvinceId,
    faction: NationId = this.get(fromId).owner,
  ): { attack: number; defense: number } {
    const supplied = this.supplied();
    return {
      attack: qualityIn(this, faction, toId, supplied.has(fromId)),
      defense: defenceQuality(this, toId, supplied.has(toId)),
    };
  }

  // Provinces and cities the resistance holds, out of all the war is fought over.
  get holdings(): { held: number; total: number } {
    return holdings(this);
  }

  // Chance that sending `troops` from one province takes the other, together with the orders
  // already given against it.
  odds(
    fromId: ProvinceId,
    toId: ProvinceId,
    troops: number,
    faction: NationId = this.get(fromId).owner,
    given: Order[] = this.orders,
  ): number {
    const together = given.filter(
      (order) =>
        order.toId === toId &&
        sideOf(order.faction) === sideOf(faction) &&
        !(order.fromId === fromId && order.faction === faction),
    );
    const own = given.find(
      (order) => order.fromId === fromId && order.toId === toId && order.faction === faction,
    );
    const sent = troops + (own?.troops ?? 0);
    return winChance(assaultInput(this, [...together, { fromId, toId, troops: sent, faction }]));
  }

  // Carries out one order on its own, as if it were the month's only one.
  execAction(
    fromId: ProvinceId,
    toId: ProvinceId,
    troops: number,
    faction: NationId = this.get(fromId).owner,
  ): GameEvent[] {
    return carryOut(this, [{ fromId, toId, troops, faction }]);
  }

  // Who holds what, for the map to show part-way through the month.
  boardState(): BoardState {
    const board: BoardState = {};
    for (const province of this.provinces.values()) {
      const forces: Partial<Record<NationId, number>> = {};
      for (const [faction, { army }] of province.garrisons()) forces[faction] = army;
      board[province.id] = { owner: province.owner, forces };
    }
    return board;
  }

  // Puts the map back as it stood at some step of the month, while the month is told.
  showBoard(board: BoardState): void {
    for (const [id, state] of Object.entries(board) as [ProvinceId, BoardState[ProvinceId]][]) {
      const province = this.get(id);
      province.cede(state!.owner);
      province.forces = {};
      for (const [faction, army] of Object.entries(state!.forces) as [NationId, number][]) {
        province.force(faction).army = army;
      }
    }
  }

  // How hard Japan presses the war, from its resolve.
  get japanIntensity(): number {
    return intensity(this);
  }

  canChangePosture(): boolean {
    return canChangePosture(this);
  }

  setPosture(posture: Posture): GameEvent[] {
    return setPosture(this, posture);
  }

  // Ends the month: the government's orders and those the computer sides gave are carried out
  // together, and then the month turns.
  resolveMonth(computerOrders: Order[] = []): GameEvent[] {
    if (this.ended || this.awaitingChoice) return [];
    const orders = [...this.orders, ...computerOrders];
    this.orders = [];
    this.selectedId = null;
    const events: GameEvent[] = [
      { kind: 'turnChange', text: '—— 月底結算 ——' },
      ...stamp(this, harass(this, this.random)),
      ...carryOut(this, orders),
      // The fleets come in last, so that troops sent to the coast in warning are there to meet them.
      ...stamp(this, resolveLandings(this)),
      ...stamp(this, resolveBorderFronts(this)),
    ];
    if (this.ended) return stamp(this, events, 'last');

    const closing = breakNews(this, 'turnEnd');
    if (this.turnNumber >= FINAL_TURN) {
      return stamp(
        this,
        [...events, ...closing, publish(this, 'surrender'), ...finish(this)],
        'last',
      );
    }
    this.turnNumber++;
    events.push(
      ...closing,
      { kind: 'turnChange', text: `—— ${this.date} ——` },
      ...starve(this),
      ...recruit(this),
      ...rally(this),
    );
    tuneAttitudes(this);
    events.push(...breakNews(this, 'turnStart'), ...watchCoast(this));
    raiseBands(this, this.random);
    record(this);
    stamp(this, events, 'last');
    return events;
  }
}
