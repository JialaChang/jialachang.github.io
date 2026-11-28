import { shallowRef } from 'vue';
import type { Utterance } from '../data/easterEggs';
import { EPOCHS } from '../data/epochs';
import { INITIAL_STATES, STARS } from '../data/stars';
import type { Climate } from '../simulation/climate';
import type { ChronicleRecord } from '../story/chronicle';
import { yearsOf } from '../story/civilization';
import type { Round } from '../story/round';
import { StoryDirector, withPlanet, type Phase } from '../story/StoryDirector';

// What the interface shows of the story, copied out of the director a few times a second.
export interface StoryView {
  phase: Phase;
  number: number;
  epoch: number;
  // Share of the way to the last epoch.
  progress: number;
  climate: Climate;
  stillStar: boolean;
  // The age of the civilisation on its own calendar.
  years: number;
  line: string | null;
  voices: readonly Utterance[] | null;
  // The stage is hidden between one civilisation and the next.
  dark: boolean;
  opening: string;
  finale: ChronicleRecord | null;
  // A departure is being filmed.
  filming: boolean;
  summedUp: boolean;
  unlocked: boolean;
  records: ChronicleRecord[];
}

const REFRESH_MS = 100;
const OPENING_SEED = 1;

export function useStory(onRound: (round: Round, chosen: boolean) => void) {
  const director = new StoryDirector(withPlanet(INITIAL_STATES, OPENING_SEED), {
    brightness: STARS.map(({ luminance }) => luminance),
    storage: () => window.sessionStorage,
    seed: Math.floor(Math.random() * 2 ** 31),
    onRound,
  });
  let refreshed = 0;

  function read(previous?: StoryView): StoryView {
    const { civilization, climate } = director.round;
    const { records } = director.chronicle;
    const { finale, isSummedUp } = director;
    // Once history has ended, what is on stage no longer speaks for it.
    const epoch = finale?.peak ?? civilization.epoch;
    const progress = finale ? EPOCHS[epoch]!.from : civilization.progress;
    return {
      phase: director.phase,
      number: director.number,
      epoch,
      progress: progress / EPOCHS.at(-1)!.from,
      climate,
      stillStar: director.round.seesStillStar,
      years: Math.max(1, yearsOf(civilization.age)),
      line: director.line,
      voices: director.voices,
      dark: director.isDark,
      opening: director.opening,
      finale,
      filming: !isSummedUp && finale?.outcome?.kind === 'departed',
      summedUp: isSummedUp,
      unlocked: director.unlocked,
      // Copied only when it grows, so the archive is not rebuilt on every refresh.
      records: previous?.records.length === records.length ? previous.records : [...records],
    };
  }

  const view = shallowRef(read());

  function refresh(): void {
    view.value = read(view.value);
  }

  function frame(timestamp: number, seconds: number, speed: number): void {
    // Faster playback shortens each line, but never so much that it cannot be read.
    director.tick(seconds, Math.sqrt(speed));
    if (timestamp - refreshed < REFRESH_MS) return;
    refreshed = timestamp;
    refresh();
  }

  return { director, view, frame, refresh };
}
