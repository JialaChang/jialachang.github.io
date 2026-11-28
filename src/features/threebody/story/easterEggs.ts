import type { Random } from '@/math/random';
import { DIALOGUES, QUOTES, UNSOLVABLE, WARNING, type Utterance } from '../data/easterEggs';
import { EPOCHS } from '../data/epochs';
import type { StoryEvent } from './civilization';

// A quotation, or lines in the order they are spoken, shown apart from the narration.
export type Voices = readonly Utterance[] | null;

// Chances that a fitting moment brings something up.
export const CHANCES = {
  warning: 0.35,
  dialogue: 0.5,
  spaceQuote: 0.5,
  fallQuote: 0.3,
  finaleQuote: 0.8,
};
// A dialogue about the long night waits for this many chaotic eras.
const LONG_NIGHT = 3;
export const INFORMATION_AGE = EPOCHS.length - 2;
const SPACE_AGE = EPOCHS.length - 1;

// Decides what one civilisation gets to hear: at most one dialogue and one warning.
export class EasterEggs {
  private chaoticEras = 0;
  private spoken = false;
  private warned = false;

  // `unsolved` while no civilisation of this history has yet found that there is no solution.
  constructor(
    private readonly random: Random,
    private unsolved = false,
  ) {}

  consider(event: StoryEvent): Voices {
    switch (event.type) {
      case 'dehydrate':
        this.chaoticEras++;
        return this.chaoticEras >= LONG_NIGHT ? this.talk(DIALOGUES.longNight) : null;
      case 'phenomenon':
        return event.phenomenon === 'tripleSun' || event.phenomenon === 'doubleSun'
          ? this.talk(DIALOGUES.tripleSun)
          : null;
      case 'starEscaped':
        return this.talk(DIALOGUES.starEscaped);
      case 'stillStar':
        // Reported once in a lifetime at most, and always remarked on.
        return DIALOGUES.stillStar;
      case 'epoch':
        // The first computers to try are the ones to learn it.
        if (this.unsolved && event.epoch >= INFORMATION_AGE) {
          this.unsolved = false;
          return UNSOLVABLE;
        }
        if (event.epoch >= INFORMATION_AGE && !this.warned) {
          this.warned = this.random() < CHANCES.warning;
          if (this.warned) return WARNING;
        }
        return event.epoch === SPACE_AGE ? this.quote(QUOTES.space, CHANCES.spaceQuote) : null;
      case 'end': {
        const { kind } = event.outcome;
        const chance = kind === 'destroyed' ? CHANCES.fallQuote : CHANCES.finaleQuote;
        return this.quote(QUOTES[kind], chance);
      }
      case 'rehydrate':
        return null;
    }
  }

  private talk(utterances: readonly Utterance[]): Voices {
    if (this.spoken || this.random() >= CHANCES.dialogue) return null;
    this.spoken = true;
    return utterances;
  }

  private quote(quotes: readonly Utterance[], chance: number): Voices {
    if (this.random() >= chance) return null;
    return [quotes[Math.floor(this.random() * quotes.length)]!];
  }
}
