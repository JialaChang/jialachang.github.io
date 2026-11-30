import type { Random } from '@/math/random';
import { sideOf } from '../../data/war/factions';
import type { Game } from '../Game';
import type { GameEvent, ProvinceId } from '../types';

// Where the 八路軍 works behind the lines, and where the 新四軍 does from 1938.
const NORTH: ProvinceId[] = ['hebei', 'shanxi', 'shandong', 'chahar', 'suiyuan', 'henan'];
const CENTRAL: ProvinceId[] = ['jiangsu', 'anhui'];
const CENTRAL_FROM = 7; // January 1938

export const MAX_BAND = 3;
// Japanese troops lost each month to a band, for each unit of its strength.
const HARASSMENT = 0.25;
// A garrison this many times a band's size may hunt it down.
const SWEEP_RATIO = 4;
const SWEEP_CHANCE = 0.5;

// Strength of the band in each province, in units of 10,000.
export type Bands = Partial<Record<ProvinceId, number>>;

// New bands gather in occupied provinces, more of them as the movement grows.
export function raiseBands(game: Game, random: Random): void {
  const { war, turnNumber } = game;
  const reach = turnNumber >= CENTRAL_FROM ? [...NORTH, ...CENTRAL] : NORTH;
  for (let i = 0; i < war.guerrilla; i++) {
    const open = reach.filter(
      (id) => sideOf(game.get(id).owner) === 'japan' && (war.bands[id] ?? 0) < MAX_BAND,
    );
    if (open.length === 0) return;
    const id = open[Math.floor(random() * open.length)]!;
    war.bands[id] = (war.bands[id] ?? 0) + 1;
  }
}

// Bands wear down the garrisons around them, and strong garrisons hunt them. A band in land
// Japan no longer holds goes home.
export function harass(game: Game, random: Random): GameEvent[] {
  const { bands } = game.war;
  let killed = 0;
  const swept: string[] = [];
  for (const id of Object.keys(bands) as ProvinceId[]) {
    const province = game.get(id);
    const band = bands[id]!;
    if (sideOf(province.owner) !== 'japan') {
      delete bands[id];
      continue;
    }
    const expected = band * HARASSMENT;
    const toll = Math.floor(expected) + (random() < expected % 1 ? 1 : 0);
    // The largest garrison there takes the toll, and is never wiped out.
    const largest = province.garrisons().sort(([, a], [, b]) => b.army - a.army)[0]?.[1];
    const loss = largest ? Math.max(0, Math.min(toll, largest.army - 1)) : 0;
    if (largest) largest.army -= loss;
    killed += loss;
    if (province.total >= band * SWEEP_RATIO && random() < SWEEP_CHANCE) {
      delete bands[id];
      swept.push(province.name);
    }
  }

  const events: GameEvent[] = [];
  if (killed > 0) events.push({ kind: 'move', text: `敵後游擊襲擾，日軍損失 ${killed} 萬。` });
  if (swept.length > 0) {
    events.push({ kind: 'move', text: `日軍掃蕩${swept.join('、')}，當地游擊隊潰散。` });
  }
  return events;
}
