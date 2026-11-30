import { JOIN_AT } from '../../data/war/unitedFront';
import type { Game } from '../Game';
import type { Province } from '../Province';
import type { GameEvent } from '../types';
import { isWarlord, rouse } from './unitedFront';
import type { ProvinceId } from '../types';

// Recruitment after a government that stood to the last has fled its capital, and for how long
// (counting the month it begins).
const FLIGHT_LEVY = 0.7;
const FLIGHT_TURNS = 7;

// Where the government's largest force stands.
export function strongest(game: Game): Province {
  return Array.from(game.provinces.values()).sort(
    (a, b) => b.strengthOf('roc') - a.strengthOf('roc'),
  )[0]!;
}

// New government troops, who gather at the seat of government.
export function muster(game: Game, troops: number): void {
  const seat = game.nations.roc.capital;
  const at = seat && game.get(seat.hostId).owner === 'roc' ? game.get(seat.hostId) : null;
  (at ?? strongest(game)).force('roc').army += troops;
}

// An ally may be holding the next seat, so any province still resisting will do.
export function moveGovernment(game: Game, fallenId: ProvinceId): GameEvent[] {
  const { roc } = game.nations;
  const relocation = roc.relocateCapital(fallenId, (id) => game.holds(id));
  if (!relocation) return [];
  const events: GameEvent[] = [{ kind: 'capitalFell', text: relocation }];
  // A government that stayed to the last gets away in disorder.
  if (game.war.stoodAt.includes(fallenId) && roc.capital) {
    game.levy({ who: 'government', factor: FLIGHT_LEVY, until: game.turnNumber + FLIGHT_TURNS });
    events.push({ kind: 'capitalFell', text: '政府倉促撤離，人員器材損失慘重。' });
  }
  return [...events, ...settleSeat(game)];
}

// The government leaves its seat in good time, as it left 南京 and 武漢 before they fell.
export function leaveCapital(game: Game): void {
  const seat = game.nations.roc.moveOn((id) => game.holds(id));
  if (!seat) return;
  settleSeat(game);
}

// Allies sign over the new seat and the land around it.
function settleSeat(game: Game): GameEvent[] {
  const events: GameEvent[] = [];
  const seat = game.nations.roc.capital;
  if (!seat) return events;
  const ceded = [seat.hostId, ...(seat.cedes ?? [])]
    .map((id) => game.get(id))
    .filter(({ id, owner }) => owner !== 'roc' && game.holds(id));
  // The land changes hands; the 川軍's troops stay its own, now fighting beside the government.
  for (const province of ceded) {
    const { owner } = province;
    if (isWarlord(owner)) rouse(game.war.front, owner, JOIN_AT);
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
