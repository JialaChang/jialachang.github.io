import { EPOCH_LINES, EVENT_LINES, OUTCOME_LINES } from '../data/narration';
import type { Outcome, StoryEvent } from './civilization';
import type { Line } from './NarrationQueue';

export const outcomeKey = (outcome: Outcome) =>
  outcome.kind === 'destroyed' ? outcome.cause : outcome.kind;

// The line for an event. `turn` picks among variants.
export function narrate(event: StoryEvent, turn: number): Line {
  const pick = (lines: readonly string[]) => lines[turn % lines.length]!;
  switch (event.type) {
    case 'dehydrate':
    case 'rehydrate':
      return { text: pick(EVENT_LINES[event.type]), priority: 1, topic: 'weather' };
    case 'phenomenon':
      return { text: pick(EVENT_LINES[event.phenomenon]), priority: 2, topic: 'weather' };
    case 'epoch':
      return { text: EPOCH_LINES[event.epoch] ?? '', priority: 3 };
    case 'stillStar':
      return { text: pick(EVENT_LINES.stillStar), priority: 4 };
    case 'starEscaped':
      return { text: pick(EVENT_LINES.starEscaped), priority: 4 };
    case 'end':
      return { text: OUTCOME_LINES[outcomeKey(event.outcome)], priority: 5 };
  }
}
