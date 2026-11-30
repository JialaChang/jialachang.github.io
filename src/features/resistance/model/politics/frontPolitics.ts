import { sideOf, FACTIONS } from '../../data/war/factions';
import {
  ATTACKED_RISE,
  BORDER_RISE,
  LEAN_BORDER,
  LEAN_PUPPETS,
  MONTHLY_RISE,
} from '../../data/war/unitedFront';
import { threatsTo } from '../abroad/borderFronts';
import type { Game } from '../Game';
import { rouseArmy } from '../story/news';
import type { GameEvent, NationId, WarlordId } from '../types';
import { isWarlord, lure, WARLORD_IDS } from './unitedFront';

// Each month draws the armies closer to the government, the threatened ones fastest, while
// Japan and its client regimes pull on those that have not yet come in.
export function rally(game: Game): GameEvent[] {
  const bordering = (id: WarlordId) =>
    Array.from(game.provinces.values()).some(
      (province) =>
        province.owner === id &&
        (threatsTo(game.war.fronts, province.id).length > 0 ||
          game.neighborsOf(province.id).some((next) => sideOf(game.get(next).owner) === 'japan')),
    );
  const drawn = WARLORD_IDS.flatMap((id) => {
    const threatened = bordering(id);
    const pull = (game.war.puppetRegime ? LEAN_PUPPETS : 0) + (threatened ? LEAN_BORDER : 0);
    const events = pull > 0 && lure(game.war.front, id, pull) ? defect(game, id) : [];
    return [...rouseArmy(game, id, MONTHLY_RISE + (threatened ? BORDER_RISE : 0)), ...events];
  });
  return [...drawn, ...rouseArmy(game, 'ccp', MONTHLY_RISE)];
}

// An army pulled too far over hands its land and troops to Japan's client regime.
function defect(game: Game, id: WarlordId): GameEvent[] {
  for (const province of game.provinces.values()) {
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

// The first Japanese attack on an army's land turns it towards the government.
export function provoke(game: Game, attacker: NationId, defender: NationId): GameEvent[] {
  const { provoked } = game.war.front;
  if (sideOf(attacker) !== 'japan' || !isWarlord(defender) || provoked.has(defender)) return [];
  provoked.add(defender);
  return rouseArmy(game, defender, ATTACKED_RISE);
}
