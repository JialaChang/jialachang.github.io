import { FACTIONS } from '../data/factions';
import { ALLIES, JOIN_AT } from '../data/unitedFront';
import type { NationId, WarlordId } from './types';

export interface FrontState {
  willingness: Record<WarlordId, number>;
  // The regional armies that have come in, and the 中共 once it has.
  joined: Set<WarlordId | 'ccp'>;
  // Armies whose land Japan has already attacked.
  provoked: Set<WarlordId>;
}

export const WARLORD_IDS = Object.keys(ALLIES) as WarlordId[];

export const isWarlord = (id: NationId): id is WarlordId => FACTIONS[id].regional === true;

export function createFrontState(): FrontState {
  const willingness = Object.fromEntries(WARLORD_IDS.map((id) => [id, ALLIES[id].start])) as Record<
    WarlordId,
    number
  >;
  return { willingness, joined: new Set(), provoked: new Set() };
}

// Raises an army's willingness, and reports whether that brought it in.
export function rouse(front: FrontState, id: WarlordId, amount: number): boolean {
  if (front.joined.has(id)) return false;
  front.willingness[id] = Math.min(JOIN_AT, front.willingness[id] + amount);
  if (front.willingness[id] < JOIN_AT) return false;
  front.joined.add(id);
  return true;
}

// Whether the government and this faction may pass troops between their land.
export const inFront = (front: FrontState, id: NationId): boolean =>
  id === 'roc' || (isWarlord(id) && front.joined.has(id));
