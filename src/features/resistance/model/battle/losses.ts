import { FACTIONS } from '../../data/war/factions';
import type { Game } from '../Game';
import type { Province } from '../Province';
import type { GameEvent, NationId, Order } from '../types';

// Cuts a group of orders down to the troops that are left, evenly and the largest first.
export function shrink(orders: Order[], left: number): void {
  const total = orders.reduce((sum, { troops }) => sum + troops, 0);
  if (total <= 0) return;
  let kept = 0;
  for (const order of orders) {
    order.troops = Math.floor((order.troops * Math.max(0, left)) / total);
    kept += order.troops;
  }
  const largest = [...orders].sort((a, b) => b.troops - a.troops);
  for (let i = 0; kept < left && i < largest.length * 2; i++) {
    largest[i % largest.length]!.troops++;
    kept++;
  }
}

// Shares losses among a province's defenders by their size.
export function bleed(province: Province, loss: number): void {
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

// Beaten troops fall back to a neighbour they may enter, their own land and their own
// largest force there first.
export function retreat(
  game: Game,
  from: Province,
  faction: NationId,
  survivors: number,
): GameEvent | null {
  const refuge = game
    .neighborsOf(from.id)
    .map((id) => game.get(id))
    .filter(({ id }) => game.canEnter(faction, id))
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
