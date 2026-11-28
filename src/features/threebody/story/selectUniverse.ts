import { createRandom } from '@/math/random';
import { STEP_INTERVAL } from '../simulation/physics';
import { randomUniverse } from '../simulation/universe';
import type { Universe } from '../simulation/world';
import { ROUND_LIMIT_SECONDS } from './civilization';
import { Round } from './round';

// A story needs time to unfold and the weather has to turn on it more than once.
export const WORTH_TELLING = { seconds: 35, eraChanges: 2 };
// Roughly one universe in eight qualifies, so this many all failing is very unlikely.
const ATTEMPTS = 40;

export interface Preview {
  seconds: number;
  eraChanges: number;
}

// Plays a whole round ahead of time.
export function previewRound(universe: Universe, brightness: readonly number[]): Preview {
  const round = new Round(universe, brightness);
  let steps = 0;
  let eraChanges = 0;
  while (!round.civilization.outcome) {
    round.step();
    steps++;
    for (const { type } of round.takeEvents()) {
      if (type === 'dehydrate' || type === 'rehydrate') eraChanges++;
    }
  }
  return { seconds: steps * STEP_INTERVAL, eraChanges };
}

const isWorthTelling = ({ seconds, eraChanges }: Preview) =>
  seconds >= WORTH_TELLING.seconds &&
  // Dwindling away at the time limit makes a dull ending.
  seconds < ROUND_LIMIT_SECONDS &&
  eraChanges >= WORTH_TELLING.eraChanges;

// Looks through universes one at a time, yielding after each so the search can be spread over
// frames. Physics is never adjusted: arrangements that end almost at once, or where nothing
// changes, are simply passed over. The same seed always gives the same universe.
export function* searchUniverse(
  seed: number,
  brightness: readonly number[],
): Generator<undefined, Universe, undefined> {
  const random = createRandom(seed);
  let best: { universe: Universe; seconds: number } | null = null;

  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const universe = randomUniverse(random);
    const preview = previewRound(universe, brightness);
    if (isWorthTelling(preview)) return universe;
    if (!best || preview.seconds > best.seconds) best = { universe, seconds: preview.seconds };
    yield;
  }
  return best!.universe;
}

export function selectUniverse(seed: number, brightness: readonly number[]): Universe {
  const search = searchUniverse(seed, brightness);
  for (;;) {
    const result = search.next();
    if (result.done) return result.value;
  }
}
