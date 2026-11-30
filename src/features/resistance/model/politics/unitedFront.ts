import { FACTIONS } from '../../data/war/factions';
import { ALLIES, CCP_FRONT, DEFECT_AT, JOIN_AT } from '../../data/war/unitedFront';
import type { NationId, WarlordId } from '../types';

// Who can come into the front: the regional armies, and 中共.
export type FrontMember = WarlordId | 'ccp';

export interface FrontState {
  // Trust in the government.
  willingness: Record<FrontMember, number>;
  // Members that have come in; none ever leaves.
  joined: Set<FrontMember>;
  // Armies whose land Japan has already attacked.
  provoked: Set<WarlordId>;
  // The pull of Japan and its client regimes, and the armies it has taken over.
  leaning: Record<WarlordId, number>;
  defected: Set<WarlordId>;
}

export const WARLORD_IDS = Object.keys(ALLIES) as WarlordId[];
export const FRONT_IDS: FrontMember[] = [...WARLORD_IDS, 'ccp'];

export const isWarlord = (id: NationId): id is WarlordId => FACTIONS[id].regional === true;

export function createFrontState(): FrontState {
  const willingness = Object.fromEntries([
    ...WARLORD_IDS.map((id) => [id, ALLIES[id].start]),
    ['ccp', CCP_FRONT.start],
  ]) as Record<FrontMember, number>;
  const leaning = Object.fromEntries(WARLORD_IDS.map((id) => [id, 0])) as Record<WarlordId, number>;
  return {
    willingness,
    joined: new Set(),
    provoked: new Set(),
    leaning,
    defected: new Set(),
  };
}

// Raises a member's trust, and reports whether that brought it in.
export function rouse(front: FrontState, id: FrontMember, amount: number): boolean {
  if (front.joined.has(id) || (id !== 'ccp' && front.defected.has(id))) return false;
  front.willingness[id] = Math.min(JOIN_AT, front.willingness[id] + amount);
  if (front.willingness[id] < JOIN_AT) return false;
  front.joined.add(id);
  return true;
}

// Draws an army towards Japan, and reports whether it has gone over.
export function lure(front: FrontState, id: WarlordId, amount: number): boolean {
  if (front.joined.has(id) || front.defected.has(id)) return false;
  front.leaning[id] = Math.max(0, Math.min(DEFECT_AT, front.leaning[id] + amount));
  if (front.leaning[id] < DEFECT_AT) return false;
  front.defected.add(id);
  return true;
}

// Whether the government and this faction may pass troops between their land.
export const inFront = (front: FrontState, id: NationId): boolean =>
  id === 'roc' || (isWarlord(id) && front.joined.has(id));
