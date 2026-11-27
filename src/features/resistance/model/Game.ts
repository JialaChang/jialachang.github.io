import { ADJACENCY, MAP_DATA } from '../data/mapData';
import { DORMANT_MUNICIPALITY, INITIAL_ARMIES, NATION_START } from '../data/scenario';
import { createNations } from './createNations';
import type { Nation } from './Nation';
import { Province } from './Province';
import type { GameEvent, NationId, ProvinceId } from './types';

function initialOwner(id: ProvinceId): NationId {
  for (const nation of Object.keys(NATION_START) as NationId[]) {
    if (NATION_START[nation].has(id)) return nation;
  }
  throw new Error(`Province "${id}" is not in any nation's NATION_START set`);
}

export class Game {
  readonly provinces = new Map<ProvinceId, Province>();
  currentNation: NationId = 'roc';
  turnNumber = 1;
  selectedId: ProvinceId | null = null;
  ended = false;

  constructor(readonly nations: Record<NationId, Nation> = createNations()) {
    for (const { id, cx, cy } of MAP_DATA.shapes) {
      if (id in DORMANT_MUNICIPALITY) continue;
      this.provinces.set(id, new Province(id, cx, cy, initialOwner(id), INITIAL_ARMIES[id] ?? 0));
    }
  }

  get(id: ProvinceId): Province {
    const province = this.provinces.get(id);
    if (!province) throw new Error(`Province not found: "${id}"`);
    return province;
  }

  neighborsOf(id: ProvinceId): ProvinceId[] {
    return ADJACENCY[id].filter((neighbor) => this.provinces.has(neighbor));
  }

  isSelectable(province: Province): boolean {
    return province.owner === this.currentNation && province.army > 0 && !province.acted;
  }

  execAction(fromId: ProvinceId, toId: ProvinceId, troops: number): GameEvent[] {
    const from = this.get(fromId);
    const to = this.get(toId);
    const attackers = Math.min(Math.max(1, Math.floor(troops)), from.army);
    if (attackers <= 0 || this.ended) return [];

    from.army -= attackers;
    const attacker = this.nations[from.owner];
    const context = { fromName: from.name, toName: to.name, attackers };

    if (to.owner === from.owner) {
      to.army += attackers;
      to.acted = true;
      return [attacker.narrate('move', { ...context, defenders: 0, remaining: 0 })];
    }

    const defenders = to.army;

    // Ties go to the defender.
    if (attackers <= defenders) {
      const remaining = defenders - attackers;
      to.army = remaining;
      return [attacker.narrate('battleLose', { ...context, defenders, remaining })];
    }

    const remaining = attackers - defenders;
    const previousOwner = to.owner;
    to.owner = from.owner;
    to.army = remaining;
    to.acted = true;
    const events = [attacker.narrate('battleWin', { ...context, defenders, remaining })];

    const relocation = this.nations[previousOwner].relocateCapital(
      toId,
      (id) => this.get(id).owner === previousOwner,
    );
    if (relocation) events.push({ kind: 'capitalFell', text: relocation });

    const victory = this.checkVictory();
    if (victory) events.push(victory);
    return events;
  }

  // TODO: assumes exactly two nations.
  endTurn(): GameEvent {
    this.selectedId = null;
    this.currentNation = this.currentNation === 'roc' ? 'jap' : 'roc';
    if (this.currentNation === 'roc') this.turnNumber++;
    for (const province of this.provinces.values()) province.acted = false;
    return {
      kind: 'turnChange',
      text: this.currentNation === 'roc' ? '—— 我方行動 ——' : '—— 日軍行動 ——',
    };
  }

  // TODO: assumes exactly two nations.
  private checkVictory(): GameEvent | null {
    const owners = new Set(Array.from(this.provinces.values(), ({ owner }) => owner));
    let text: string;
    if (!owners.has('jap')) text = '【抗戰勝利】我軍光復全境，日軍勢力盡逐！';
    else if (!owners.has('roc')) text = '【全境淪陷】抗戰失敗……';
    else return null;

    this.ended = true;
    return { kind: 'gameOver', text };
  }
}
