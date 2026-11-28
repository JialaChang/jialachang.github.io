import { EPOCHS } from '../data/epochs';
import type { Climate, Phenomenon } from '../simulation/climate';
import type { PlanetFate } from '../simulation/fate';

export type Destruction = PlanetFate | 'burned' | 'faded';
export type Outcome =
  { kind: 'destroyed'; cause: Destruction } | { kind: 'departed' } | { kind: 'resolved' };

// Only what happened; the wording belongs to the narration.
export type StoryEvent =
  | { type: 'dehydrate' }
  | { type: 'rehydrate' }
  | { type: 'epoch'; epoch: number }
  | { type: 'phenomenon'; phenomenon: Phenomenon }
  | { type: 'starEscaped' }
  // A distant sun hangs motionless: it is coming this way.
  | { type: 'stillStar' }
  | { type: 'end'; outcome: Outcome };

export interface Conditions {
  climate: Climate;
  fate: PlanetFate | null;
  // A star is leaving for good while the planet stays with the other two.
  starEscaped: boolean;
}

// Progress per second.
const GROWTH = 1;
// Dried out and waiting, a civilisation slowly forgets.
const DECAY = -0.3;
const HARDSHIP = -0.8;
// A civilisation burns under suns that share the sky, or in heat beyond bearing.
const SUNS_BURN_AFTER = 0.6;
const FIRE = { above: 1.33, seconds: 0.3 };
// Stable seconds the last epoch needs to build its fleet.
export const FLEET_SECONDS = 10;
// Stable seconds that show a two star system really is predictable.
export const RESOLVED_SECONDS = 5;
export const ROUND_LIMIT_SECONDS = 90;
// How long the fleet's departure is shown.
export const DEPARTURE_SECONDS = 11;
// The calendar of the planet: a round of about a minute spans a couple of thousand years.
export const YEARS_PER_SECOND = 40;

export const yearsOf = (seconds: number) => Math.floor(seconds * YEARS_PER_SECOND);

export class Civilization {
  progress = 0;
  epoch = 0;
  // The furthest this civilisation ever got.
  peak = 0;
  age = 0;
  outcome: Outcome | null = null;
  private stableSpell = 0;
  private fleet = 0;
  private fire = 0;
  private suns = 0;
  private previous: Climate | null = null;
  private starEscaped = false;

  update(seconds: number, { climate, fate, starEscaped }: Conditions): StoryEvent[] {
    if (this.outcome) return [];
    const events: StoryEvent[] = [];
    this.age += seconds;
    const stable = climate.era === 'stable';

    const before = this.previous;
    if (before && before.era !== climate.era) {
      events.push({ type: stable ? 'rehydrate' : 'dehydrate' });
    }
    if (climate.phenomenon && climate.phenomenon !== before?.phenomenon) {
      events.push({ type: 'phenomenon', phenomenon: climate.phenomenon });
    }
    this.previous = climate;

    if (starEscaped && !this.starEscaped) {
      this.starEscaped = true;
      this.stableSpell = 0;
      events.push({ type: 'starEscaped' });
    }

    const rate = stable ? GROWTH : climate.phenomenon ? HARDSHIP : DECAY;
    const highest = EPOCHS[EPOCHS.length - 1]!.from;
    this.progress = Math.min(highest, Math.max(0, this.progress + rate * seconds));
    this.advanceEpoch(events);

    this.stableSpell = stable ? this.stableSpell + seconds : 0;
    if (stable && this.epoch === EPOCHS.length - 1) this.fleet += seconds;
    this.fire = climate.temperature > FIRE.above ? this.fire + seconds : 0;
    const together = climate.phenomenon === 'doubleSun' || climate.phenomenon === 'tripleSun';
    this.suns = together ? this.suns + seconds : 0;

    const outcome = this.judge(fate);
    if (outcome) {
      this.outcome = outcome;
      events.push({ type: 'end', outcome });
    }
    return events;
  }

  // Epochs are announced on first arrival only; falling back and climbing again is silent.
  private advanceEpoch(events: StoryEvent[]): void {
    this.epoch = EPOCHS.filter(({ from }) => this.progress >= from).length - 1;
    if (this.epoch > this.peak) {
      this.peak = this.epoch;
      events.push({ type: 'epoch', epoch: this.epoch });
    }
  }

  private judge(fate: PlanetFate | null): Outcome | null {
    if (fate) return { kind: 'destroyed', cause: fate };
    if (this.fire >= FIRE.seconds || this.suns >= SUNS_BURN_AFTER) {
      return { kind: 'destroyed', cause: 'burned' };
    }
    if (this.fleet >= FLEET_SECONDS) return { kind: 'departed' };
    if (this.starEscaped && this.stableSpell >= RESOLVED_SECONDS) return { kind: 'resolved' };
    if (this.age >= ROUND_LIMIT_SECONDS) return { kind: 'destroyed', cause: 'faded' };
    return null;
  }
}
