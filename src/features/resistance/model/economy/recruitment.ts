import { JAPAN_SURGE, LANDING_SITES, FACTIONS, levyEase, sideOf } from '../../data/war/factions';
import { MANPOWER } from '../../data/map/provinces';
import type { Game } from '../Game';
import { strengthBySide } from '../story/outcome';
import type { GameEvent, NationId } from '../types';
import { recruitFactor } from '../story/war';

// Provinces raise troops by their people, and Japan's shipments arrive at its landing port.
export function recruit(game: Game): GameEvent[] {
  const raised: Partial<Record<NationId, number>> = {};
  const supplied = game.supplied();
  // The more men a side already has under arms, the fewer are left to raise.
  const strength = strengthBySide(game);
  for (const province of game.provinces.values()) {
    if (!supplied.has(province.id)) continue;
    const rate =
      FACTIONS[province.owner].recruitRate *
      MANPOWER[province.id] *
      recruitFactor(game, province) *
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

  const landing = LANDING_SITES.map((id) => game.provinces.get(id)).find(
    (province) => province && sideOf(province.owner) === 'japan',
  );
  game.war.shipment += landing
    ? game.japanReinforcement *
      game.japanIntensity *
      levyEase('japan', strength) *
      (game.turnNumber <= JAPAN_SURGE.until ? JAPAN_SURGE.factor : 1)
    : 0;
  const shipped = Math.floor(game.war.shipment);
  game.war.shipment -= shipped;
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
