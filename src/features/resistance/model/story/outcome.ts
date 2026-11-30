import { sideOf } from '../../data/war/factions';
import type { Game } from '../Game';
import { publish, publishOnce } from './news';
import type { Province } from '../Province';
import type { GameEvent, ProvinceId } from '../types';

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

// Held by Japan since 1895 and out of any army's reach; it returns when the war is won.
const BEYOND_THE_SEA: ProvinceId = 'taiwan';

// Share of the contested provinces the resistance holds at the end, for each rating.
const RATING_THRESHOLDS: [number, Rating][] = [
  [0.9, '光復'],
  [0.6, '堅守'],
  [0, '慘勝'],
];

export function contested(game: Game): Province[] {
  return Array.from(game.provinces.values()).filter(({ owner }) => owner !== 'neutral');
}

// Provinces and cities the resistance holds, out of all the war is fought over.
export function holdings(game: Game): { held: number; total: number } {
  const all = contested(game);
  const held = all.filter(({ id }) => game.holds(id)).length;
  return { held, total: all.length };
}

export function strengthBySide(game: Game): Record<'resistance' | 'japan' | 'neutral', number> {
  const strength = { resistance: 0, japan: 0, neutral: 0 };
  for (const province of game.provinces.values()) {
    for (const [faction, { army }] of province.garrisons()) strength[sideOf(faction)] += army;
  }
  return strength;
}

// Replaces this month's entry if it already has one, as when the war ends part-way through.
export function record(game: Game): void {
  const { resistance, japan } = strengthBySide(game);
  const entry = { turn: game.turnNumber, held: holdings(game).held, resistance, japan };
  if (game.history.at(-1)?.turn === game.turnNumber) game.history.pop();
  game.history.push(entry);
}

function recoverTaiwan(game: Game): GameEvent[] {
  const island = game.get(BEYOND_THE_SEA);
  if (sideOf(island.owner) !== 'japan') return [];
  island.forces = {};
  island.cede('roc');
  return publishOnce(game, 'taiwan');
}

export function checkOutcome(game: Game): GameEvent[] {
  if (game.nations.roc.inExile) {
    game.result = { outcome: 'defeat' };
    record(game);
    return [{ kind: 'gameOver', text: '【首都失守】國民政府流亡，抗戰失敗……' }];
  }
  const mainland = contested(game).filter(({ id }) => id !== BEYOND_THE_SEA);
  if (mainland.some(({ owner }) => sideOf(owner) !== 'resistance')) return [];
  game.result = { outcome: 'victory', rating: '光復' };
  const news = [publish(game, 'mainland'), ...recoverTaiwan(game)];
  record(game);
  return [...news, { kind: 'gameOver', text: '【抗戰勝利】我軍光復全境，日軍勢力盡逐！' }];
}

// The war ends with the surrender in the final month, however far the front has moved.
export function finish(game: Game): GameEvent[] {
  const { held, total } = holdings(game);
  const share = held / total;
  const rating = RATING_THRESHOLDS.find(([threshold]) => share >= threshold)![1];
  game.result = { outcome: 'victory', rating };
  // Rated first: the island returns by treaty, not by the army's doing.
  const news = recoverTaiwan(game);
  record(game);
  return [
    ...news,
    {
      kind: 'gameOver',
      text: `【抗戰勝利】日本宣布投降，八年抗戰終告勝利。戰果：${rating}（守住 ${held}／${total} 省市）。`,
    },
  ];
}
