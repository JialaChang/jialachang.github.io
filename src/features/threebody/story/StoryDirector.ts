import { createRandom } from '@/math/random';
import type { Utterance } from '../data/easterEggs';
import { EPOCHS } from '../data/epochs';
import { BLAZE_NAMES, burnedLine, EVENT_LINES, OBSERVATORY_LINE } from '../data/narration';
import type { BodyState } from '../simulation/physics';
import { orbitingPlanet } from '../simulation/universe';
import type { Universe } from '../simulation/world';
import {
  isFinale,
  loadChronicle,
  loadUnlocked,
  newChronicle,
  nextNumber,
  roundSeed,
  saveChronicle,
  saveUnlocked,
  type Chronicle,
  type ChronicleRecord,
} from './chronicle';
import { DEPARTURE_SECONDS, yearsOf, type Outcome } from './civilization';
import { EasterEggs, INFORMATION_AGE } from './easterEggs';
import { narrate } from './narrate';
import { NarrationQueue, type Line } from './NarrationQueue';
import { Round } from './round';
import { searchUniverse } from './selectUniverse';

// idle: the prologue still plays. ending: the last civilisation's fate is on show. dark:
// the stage is hidden while the next one is introduced. finished: a civilisation has made
// it, and history stops.
export type Phase = 'idle' | 'running' | 'ending' | 'dark' | 'finished';

export const LINE_SECONDS = 3.2;
const LONG_LINE_SECONDS = 5;
// How long an ending is left on screen before the stage goes dark.
const ENDING_SECONDS = 4.5;
// The end of that time, in which the view fades out.
export const CURTAIN_SECONDS = 0.8;
// How long the next civilisation is introduced on the dark screen.
export const CARD_SECONDS = 2.8;
// Between one speaker and the next, and how long the last stays.
export const REPLY_SECONDS = 2.5;
const LINGER_SECONDS = 5.5;

export interface StoryOptions {
  // Relative brightness of the three stars.
  brightness: readonly number[];
  storage: () => Storage;
  seed: number;
  // Called whenever another universe takes the stage. `chosen` marks one set up by hand.
  onRound: (round: Round, chosen: boolean) => void;
}

// A planet beside the first star of a hand picked arrangement.
export function withPlanet(stars: BodyState[], seed: number): Universe {
  return { stars, planet: orbitingPlanet(createRandom(seed), stars[0]!) };
}

// Runs one civilisation after another and keeps the record of them.
export class StoryDirector {
  phase: Phase = 'idle';
  round: Round;
  chronicle: Chronicle;
  // Whether the viewer has earned the observatory.
  unlocked: boolean;
  // The words that introduce the civilisation on stage.
  opening = '';
  // What is being quoted or discussed beside the narration.
  voices: readonly Utterance[] | null = null;
  private speaking = 0;
  private readonly narration = new NarrationQueue(LINE_SECONDS);
  private eggs: EasterEggs;
  private search: ReturnType<typeof searchUniverse> | null = null;
  private found: Universe | null = null;
  private countdown = 0;
  private turn = 0;

  // `opening` is shown behind the prologue and counts for nothing.
  constructor(
    universe: Universe,
    private readonly options: StoryOptions,
  ) {
    this.round = new Round(universe, options.brightness);
    this.chronicle = loadChronicle(options.storage, options.seed);
    this.unlocked = loadUnlocked(options.storage);
    this.eggs = this.newEggs();
  }

  get line(): string | null {
    return this.narration.current;
  }

  // The civilisation on stage, or the last one while its end is on show.
  get number(): number {
    const last = this.chronicle.records.at(-1)?.number ?? 0;
    const ended = this.phase === 'ending' || this.phase === 'finished';
    return ended ? Math.max(1, last) : last + 1;
  }

  get finale(): ChronicleRecord | null {
    return this.phase === 'finished' ? (this.chronicle.records.at(-1) ?? null) : null;
  }

  // True once the finale has been watched and can be summed up.
  get isSummedUp(): boolean {
    return this.phase === 'finished' && this.countdown <= 0;
  }

  get isDark(): boolean {
    return this.phase === 'dark' || (this.phase === 'ending' && this.countdown <= CURTAIN_SECONDS);
  }

  begin(): void {
    if (this.phase !== 'idle') return;
    if (isFinale(this.chronicle.records.at(-1)?.outcome)) {
      this.phase = 'finished';
      this.countdown = 0;
    } else {
      this.close(CURTAIN_SECONDS);
    }
  }

  // Call once a frame with the time that passed, zero while paused. `pace` hurries the
  // narration along when the story itself runs fast.
  tick(seconds: number, pace = 1): void {
    this.narration.update(seconds * pace);
    this.speaking -= seconds;
    if (this.speaking <= 0) this.voices = null;
    if (this.phase === 'running') {
      this.follow();
      return;
    }

    this.countdown -= seconds;
    if (this.phase === 'dark' && this.countdown <= 0) this.phase = 'running';
    if (this.phase !== 'ending') return;
    // One universe a frame, so the search never holds up the picture.
    if (!this.found && this.search) {
      const result = this.search.next();
      if (result.done) this.found = result.value;
    }
    if (this.found && this.countdown <= 0) {
      this.stage(this.found, false);
      this.phase = 'dark';
      this.countdown = CARD_SECONDS;
    }
  }

  skip(): void {
    if (this.phase !== 'running') return;
    this.record(null);
    this.silence();
    this.close(CURTAIN_SECONDS);
  }

  // Replaces the universe on stage with a chosen one, under the next free number.
  stageCustom(universe: Universe): void {
    if (this.phase === 'idle') return;
    this.stage(universe, true);
    this.phase = 'running';
    this.narration.interrupt({ text: this.opening, priority: 0 });
  }

  restart(): void {
    this.chronicle = newChronicle(this.chronicle.seed + 1);
    saveChronicle(this.options.storage, this.chronicle);
    this.silence();
    this.close(CURTAIN_SECONDS);
  }

  private follow(): void {
    for (const event of this.round.takeEvents()) {
      const line = narrate(event, this.turn++);
      const voices = this.eggs.consider(event);
      // Nothing short of the end talks over what is already being said.
      if (voices && (!this.voices || event.type === 'end')) this.say(voices);

      if (event.type === 'end') {
        this.finish(event.outcome, line);
      } else {
        this.narration.push(line);
      }
    }
  }

  private say(voices: readonly Utterance[]): void {
    this.voices = voices;
    this.speaking = REPLY_SECONDS * (voices.length - 1) + LINGER_SECONDS;
  }

  private finish(outcome: Outcome, line: Line): void {
    this.record(outcome);
    const told = outcome.kind === 'destroyed' && outcome.cause === 'burned';
    const spoken = told ? this.epitaph() : line;
    this.narration.interrupt(spoken);
    let reading = spoken.seconds ?? LINE_SECONDS;
    if (isFinale(outcome) && !this.unlocked) {
      this.unlocked = true;
      saveUnlocked(this.options.storage);
      this.narration.push({ text: OBSERVATORY_LINE, priority: 0 });
      reading += LINE_SECONDS;
    }
    // Long enough for the narration and for anyone still speaking.
    if (this.voices) reading = Math.max(reading, this.speaking);

    if (isFinale(outcome)) {
      this.phase = 'finished';
      const watching = outcome.kind === 'departed' ? DEPARTURE_SECONDS : 0;
      this.countdown = Math.max(watching, reading);
    } else {
      this.close(Math.max(ENDING_SECONDS, reading));
    }
  }

  private epitaph(): Line {
    const { civilization, climate } = this.round;
    const { phenomenon } = climate;
    const blaze =
      phenomenon === 'doubleSun' || phenomenon === 'tripleSun' ? BLAZE_NAMES[phenomenon] : '';
    const number = this.chronicle.records.at(-1)!.number;
    const text = burnedLine(number, blaze, EPOCHS[civilization.peak]!.name);
    return { text, priority: 5, seconds: LONG_LINE_SECONDS };
  }

  private record(outcome: Outcome | null): void {
    const { peak, age } = this.round.civilization;
    this.chronicle.records.push({
      number: nextNumber(this.chronicle),
      peak,
      years: yearsOf(age),
      outcome,
    });
    saveChronicle(this.options.storage, this.chronicle);
  }

  private close(seconds: number): void {
    this.phase = 'ending';
    this.countdown = seconds;
    this.found = null;
    this.search = searchUniverse(roundSeed(this.chronicle), this.options.brightness);
  }

  private silence(): void {
    this.narration.clear();
    this.voices = null;
  }

  private newEggs(): EasterEggs {
    const unsolved = !this.chronicle.records.some(({ peak }) => peak >= INFORMATION_AGE);
    return new EasterEggs(createRandom(roundSeed(this.chronicle)), unsolved);
  }

  private stage(universe: Universe, chosen: boolean): void {
    this.search = null;
    this.found = null;
    this.silence();
    this.round = new Round(universe, this.options.brightness);
    this.eggs = this.newEggs();
    this.opening = EVENT_LINES.begin[this.turn++ % EVENT_LINES.begin.length]!;
    this.options.onRound(this.round, chosen);
  }
}
