// The attitudes of the two governments towards the war, each out of 100. Both start at the
// middle, where the war goes as history did.
export const RESOLVE_START = 50;

// Japan's reinforcement, landings and appetite for attack scale with its resolve, from this share
// of the usual at none to this much of it at the full.
export const INTENSITY_MIN = 0.6;
export const INTENSITY_MAX = 1.4;

// Our recruitment likewise rises and falls with our own resolve.
export const MORALE_MIN = 0.8;
export const MORALE_MAX = 1.2;

export type Posture = 'resist' | 'talks';

// A posture, once taken, holds for at least this many months.
export const POSTURE_HOLD = 6;

// Monthly change in each side's resolve under each posture.
export const POSTURE_DRIFT: Record<Posture, { japan: number; roc: number }> = {
  resist: { japan: 0, roc: 0 },
  talks: { japan: -3, roc: -2 },
};
export const RESOLVE_CEILING = 100;
// What each province Japan takes adds to its resolve, and a great victory takes from it.
export const CONQUEST_RISE = 1;
export const VICTORY_FALL = 8;
// Once the Pacific War begins, Japan's resolve for China ebbs by this each month.
export const PACIFIC_DRIFT = -1;

export const POSTURE_NAME: Record<Posture, string> = {
  resist: '堅決抗戰',
  talks: '試探議和',
};
