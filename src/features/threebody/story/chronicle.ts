import type { Outcome } from './civilization';

export interface ChronicleRecord {
  number: number;
  // The furthest epoch reached.
  peak: number;
  // How long the civilisation lasted, in years of its planet.
  years: number;
  // Null when the viewer skipped ahead before the story ended.
  outcome: Outcome | null;
}

export interface Chronicle {
  // Fixes every universe of this history, so a reload continues the same one.
  seed: number;
  records: ChronicleRecord[];
}

const STORAGE_KEY = 'threebody:chronicle';
const UNLOCK_KEY = 'threebody:observatory';

export const newChronicle = (seed: number): Chronicle => ({ seed, records: [] });

export const isFinale = (outcome: Outcome | null | undefined) =>
  outcome?.kind === 'departed' || outcome?.kind === 'resolved';

export const nextNumber = ({ records }: Chronicle) => (records.at(-1)?.number ?? 0) + 1;

export const roundSeed = (chronicle: Chronicle) =>
  (chronicle.seed + nextNumber(chronicle) * 7919) | 0;

function isChronicle(value: unknown): value is Chronicle {
  const candidate = value as Partial<Chronicle> | null;
  return (
    typeof candidate?.seed === 'number' &&
    Array.isArray(candidate.records) &&
    candidate.records.every((record) => typeof record?.years === 'number')
  );
}

// Storage throws when it is disabled and may hold anything; either way history starts afresh.
export function loadChronicle(storage: () => Storage, seed: number): Chronicle {
  try {
    const stored: unknown = JSON.parse(storage().getItem(STORAGE_KEY) ?? 'null');
    return isChronicle(stored) ? stored : newChronicle(seed);
  } catch {
    return newChronicle(seed);
  }
}

export function saveChronicle(storage: () => Storage, chronicle: Chronicle): void {
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(chronicle));
  } catch {
    return;
  }
}

// The observatory opens once a civilisation succeeds, and stays open for the visit.
export function loadUnlocked(storage: () => Storage): boolean {
  try {
    return storage().getItem(UNLOCK_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveUnlocked(storage: () => Storage): void {
  try {
    storage().setItem(UNLOCK_KEY, '1');
  } catch {
    return;
  }
}
