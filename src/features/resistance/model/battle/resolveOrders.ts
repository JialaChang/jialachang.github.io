import { FACTIONS, sideOf } from '../../data/war/factions';
import { tally } from '../politics/attitudes';
import { assaultInput, bandHelping, qualityIn } from './battleInput';
import { resolveBattle } from './combat';
import { provoke } from '../politics/frontPolitics';
import type { Game } from '../Game';
import { bleed, retreat, shrink } from './losses';
import { outbreak } from '../story/news';
import { hostOf } from '../economy/supply';
import { capture } from './territory';
import type { GameEvent, Order, ProvinceId } from '../types';

// Marks a step's events with the board after it. The map changes with the step's first event,
// which tells of the battle or the march; what follows it, such as a retreat, is its outcome.
// The month's last event carries the board it ends with.
export function stamp(
  game: Game,
  events: GameEvent[],
  at: 'first' | 'last' = 'first',
): GameEvent[] {
  const event = at === 'first' ? events[0] : events.at(-1);
  if (event) event.board = game.boardState();
  return events;
}

// Carries out a set of orders together, as the month ends. Troops leave first, so those who
// set out take no part in defending the province they left; armies that march on each other
// meet in the field; troops sent to friendly land arrive, so that reinforcements stand with the
// defenders; then every province attacked falls to all that come against it at once.
export function carryOut(game: Game, orders: Order[]): GameEvent[] {
  if (game.ended) return [];
  const sent: Order[] = [];
  for (const order of orders) {
    if (!game.targetsOf(order.fromId, order.faction).includes(order.toId)) continue;
    const source = game.get(order.fromId).force(order.faction);
    const troops = Math.min(Math.max(1, Math.floor(order.troops)), source.army);
    if (troops <= 0) continue;
    source.army -= troops;
    sent.push({ ...order, troops });
  }
  const attacks = sent.filter(({ faction, toId }) => game.isAttack(faction, toId));
  const marches = sent.filter((order) => !attacks.includes(order));
  const events = meet(game, attacks);

  const byTarget = new Map<ProvinceId, Order[]>();
  for (const order of attacks.filter(({ troops }) => troops > 0)) {
    byTarget.set(order.toId, [...(byTarget.get(order.toId) ?? []), order]);
  }
  // Which falls first can matter when one army borders several; the luck of the draw decides.
  const targets = Array.from(byTarget.entries())
    .map((entry) => ({ entry, key: game.random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ entry }) => entry);
  stamp(game, events);
  for (const order of marches) events.push(...stamp(game, arrive(game, order)));
  for (const [toId, against] of targets) {
    events.push(...stamp(game, assault(game, toId, against)));
    // The war is over once the capital falls, so the rest of the month's orders do not matter.
    if (game.ended) return events;
  }
  events.push(...stamp(game, takeEmptyCities(game)));
  return events;
}

// Armies sent at each other along the same road fight where they meet, on open ground; the
// loser goes home and the winner, with what is left, goes on to the province it was after.
function meet(game: Game, attacks: Order[]): GameEvent[] {
  const events: GameEvent[] = [];
  const done = new Set<Order>();
  for (const first of attacks) {
    if (done.has(first)) continue;
    const these = attacks.filter((o) => o.fromId === first.fromId && o.toId === first.toId);
    const those = attacks.filter((o) => o.fromId === first.toId && o.toId === first.fromId);
    these.forEach((o) => done.add(o));
    if (those.length === 0) continue;
    those.forEach((o) => done.add(o));

    const total = (list: Order[]) => list.reduce((sum, { troops }) => sum + troops, 0);
    const supplied = game.supplied();
    const quality = (list: Order[]) =>
      list.reduce(
        (sum, { fromId, faction, troops }) =>
          sum + (qualityIn(game, faction, fromId, supplied.has(fromId)) * troops) / total(list),
        0,
      );
    const battle = resolveBattle(
      {
        attackers: total(these),
        defenders: total(those),
        attackQuality: quality(these),
        defenseQuality: quality(those),
        defenseBonus: 1,
      },
      game.random,
    );
    const [winners, losers] = battle.attackerWon ? [these, those] : [those, these];
    const [winnerLoss, loserLoss] = battle.attackerWon
      ? [battle.attackerLoss, battle.defenderLoss]
      : [battle.defenderLoss, battle.attackerLoss];
    shrink(winners, total(winners) - winnerLoss);
    shrink(losers, total(losers) - loserLoss);
    for (const order of losers) {
      events.push(...sendHome(game, order));
      order.troops = 0;
    }
    const [a, b] = [game.get(first.fromId).name, game.get(first.toId).name];
    const side = sideOf(winners[0]!.faction);
    events.push({
      kind: side === 'resistance' ? 'battleWin' : 'battleLose',
      text: `${a}與${b}之間兩軍相遇，${side === 'resistance' ? '我軍' : '日軍'}得勝：${winnerLoss > 0 ? `勝者折損 ${winnerLoss} 萬，` : ''}敗者折損 ${loserLoss} 萬，餘部退回。`,
      fromIds: [first.fromId, first.toId],
      toId: first.toId,
    });
  }
  return events;
}

// Beaten or recalled troops go back to where they set out, or to a neighbour if that has fallen.
function sendHome(game: Game, { fromId, faction, troops }: Order): GameEvent[] {
  if (troops <= 0) return [];
  const origin = game.get(fromId);
  if (game.canEnter(faction, fromId)) {
    origin.force(faction).army += troops;
    return [];
  }
  const fallBack = retreat(game, origin, faction, troops);
  return fallBack ? [fallBack] : [];
}

// Marching troops reach friendly land, or go back if it has fallen since.
function arrive(game: Game, order: Order): GameEvent[] {
  const { fromId, toId, faction, troops } = order;
  if (troops <= 0) return [];
  const from = game.get(fromId);
  const to = game.get(toId);
  if (!game.canEnter(faction, toId)) {
    const back = sendHome(game, order);
    const note = `${FACTIONS[faction].name} ${troops} 萬自${from.name}開往${to.name}，該地已失，折返${from.name}。`;
    return [{ kind: 'move', text: note, fromIds: [toId], toId: fromId }, ...back];
  }
  to.force(faction).army += troops;
  const context = {
    fromName: from.name,
    toName: to.name,
    attackers: troops,
    defenders: 0,
    attackerLoss: 0,
    defenderLoss: 0,
  };
  return [{ ...game.nations[faction].narrate('move', context), fromIds: [fromId], toId }];
}

// One province attacked by every army sent at it, all in the same battle.
function assault(game: Game, toId: ProvinceId, against: Order[]): GameEvent[] {
  const to = game.get(toId);
  const mainOrder = [...against].sort((a, b) => b.troops - a.troops)[0]!;
  const faction = mainOrder.faction;
  const attackers = against.reduce((sum, { troops }) => sum + troops, 0);
  const defenders = to.total;
  const prelude = [...new Set(against.map((order) => order.faction))].flatMap((each) => [
    ...outbreak(game, each, toId),
    ...provoke(game, each, to.owner),
  ]);

  const band =
    defenders > 0 && against.some((order) => bandHelping(game, order.faction, toId) > 0)
      ? (game.war.bands[toId] ?? 0)
      : 0;
  const battle = resolveBattle(assaultInput(game, against), game.random);
  if (band > 0) {
    delete game.war.bands[toId];
    prelude.push({ kind: 'move', text: `游擊隊 ${band} 萬配合進攻${to.name}。` });
  }
  tally(game, faction, to.owner, battle);
  // The band bears the first losses and never adds to a garrison.
  const survivors = Math.min(attackers, attackers + band - battle.attackerLoss);
  const fromNames = [...new Set(against.map(({ fromId }) => game.get(fromId).name))].join('、');
  const context = { fromName: fromNames, toName: to.name, attackers, defenders, ...battle };
  const where = { fromIds: against.map(({ fromId }) => fromId), toId };
  const narrate = (kind: 'battleWin' | 'battleLose'): GameEvent => ({
    ...game.nations[faction].narrate(kind, context),
    ...where,
  });

  shrink(against, survivors);
  if (!battle.attackerWon) {
    bleed(to, battle.defenderLoss);
    return [
      ...prelude,
      narrate('battleLose'),
      ...against.flatMap((order) => sendHome(game, order)),
    ];
  }

  const events = [...prelude, narrate('battleWin')];
  const main = against
    .filter((order) => order.faction === faction)
    .reduce((sum, { troops }) => sum + troops, 0);
  events.push(...capture(game, to, faction, main, battle.defenderLoss));
  // The rest of the allied armies that came along stand beside the winner.
  for (const order of against) {
    if (order.faction !== faction && order.troops > 0) to.force(order.faction).army += order.troops;
  }
  return events;
}

// A city with no troops in it, inside land the other side holds, goes with the land.
function takeEmptyCities(game: Game): GameEvent[] {
  const events: GameEvent[] = [];
  for (const city of game.provinces.values()) {
    if (!city.isMunicipality || city.total > 0) continue;
    const host = game.get(hostOf(city.id));
    if (host.owner === 'neutral' || sideOf(host.owner) === sideOf(city.owner)) continue;
    const side = sideOf(host.owner);
    events.push({
      kind: side === 'japan' ? 'battleLose' : 'battleWin',
      text: `${city.name}無兵可守，為${side === 'japan' ? '日軍' : '我軍'}所取。`,
      toId: city.id,
    });
    events.push(...capture(game, city, host.owner, 0, 0));
  }
  return events;
}
