// The site's own era begins on the day of the repository's first commit.
export const FOUNDING = { year: 2026, month: 1, day: 23 } as const;

const DAY_MS = 86_400_000;

// Counts calendar days in local time, with the founding day as day 1.
export function dayOfEra(now: Date): number {
  // Comparing dates as UTC keeps daylight saving changes from shifting the count.
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = Date.UTC(FOUNDING.year, FOUNDING.month - 1, FOUNDING.day);
  return Math.round((today - start) / DAY_MS) + 1;
}
