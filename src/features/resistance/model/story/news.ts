import { BULLETINS } from '../../data/news/bulletins';
import { sideOf } from '../../data/war/factions';
import { ALLIES, CCP_FRONT, NEWS_RISE } from '../../data/war/unitedFront';
import type { Game } from '../Game';
import type { BulletinId, GameEvent, NationId, ProvinceId } from '../types';
import { FRONT_IDS, rouse, type FrontMember } from '../politics/unitedFront';
import { RULES, type NewsTime } from './war';

// The battles named for the first Japanese attack on these provinces.
const BATTLES: Partial<Record<ProvinceId, BulletinId>> = {
  hubei: 'wuhan',
  hankou: 'wuhan',
  hunan: 'changsha',
};

// News made up on the day, such as a warning of a landing; it is told once and not kept in the
// record of the war's news.
export function notify(game: Game, headline: string, body: string, effect: string): GameEvent {
  game.bulletins.push({ id: 'landing', headline, body, effect, date: game.date });
  return { kind: 'bulletin', text: `【${headline}】${effect}` };
}

export function publish(game: Game, id: BulletinId): GameEvent {
  game.published.add(id);
  game.chronicle.push({ turn: game.turnNumber, id });
  const bulletin = BULLETINS[id];
  game.bulletins.push({ ...bulletin, id, date: bulletin.date ?? game.date });
  return { kind: 'bulletin', text: `【${bulletin.headline}】${bulletin.effect ?? ''}` };
}

export function publishOnce(game: Game, id: BulletinId): GameEvent[] {
  return game.published.has(id) ? [] : [publish(game, id), ...stir(game, id)];
}

// Each piece of news breaks at most once, in its month or when the war brings it about.
export function breakNews(game: Game, at: NewsTime): GameEvent[] {
  const events: GameEvent[] = [];
  for (const { id, turn, at: due = 'turnStart', when, apply } of RULES) {
    if (due !== at) continue;
    if (game.published.has(id) || (turn !== undefined && turn !== game.turnNumber)) continue;
    if (when && !when(game)) continue;
    apply?.(game);
    events.push(publish(game, id), ...stir(game, id));
  }
  return events;
}

// News of the war draws the armies closer to the government.
function stir(game: Game, id: BulletinId): GameEvent[] {
  const rise = NEWS_RISE[id];
  return rise ? FRONT_IDS.flatMap((member) => rouseArmy(game, member, rise)) : [];
}

export function rouseArmy(game: Game, id: FrontMember, amount: number): GameEvent[] {
  if (!rouse(game.war.front, id, amount)) return [];
  return [publish(game, id === 'ccp' ? CCP_FRONT.joins : ALLIES[id].joins)];
}

// The first Japanese attack on a province that names a battle.
export function outbreak(game: Game, mover: NationId, targetId: ProvinceId): GameEvent[] {
  const battle = BATTLES[targetId];
  if (sideOf(mover) !== 'japan' || sideOf(game.get(targetId).owner) === 'japan') return [];
  return battle ? publishOnce(game, battle) : [];
}
