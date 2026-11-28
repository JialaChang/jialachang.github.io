import type { ScreenPoint } from './ThreeBodyScene';

// A distant star is only a few pixels wide, so the target never shrinks below this radius.
const MIN_HIT_RADIUS = 18;
// A little slack around the disc, which takes in the brightest of its corona.
const HIT_MARGIN = 1.3;

// The index of the star under a point on screen, or null. A disc actually under the point
// beats one that is only nearby, and of overlapping discs the one in front wins.
export function pickStar(points: readonly ScreenPoint[], x: number, y: number): number | null {
  let best: { index: number; onDisc: boolean; rank: number } | null = null;

  for (const [index, point] of points.entries()) {
    if (!point.visible) continue;
    const offset = Math.hypot(x - point.x, y - point.y);
    if (offset > Math.max(MIN_HIT_RADIUS, point.radius * HIT_MARGIN)) continue;

    const onDisc = offset <= point.radius;
    // Lower is better: depth between discs, closeness between near misses.
    const rank = onDisc ? point.distance : offset;
    const wins = !best || (onDisc !== best.onDisc ? onDisc : rank < best.rank);
    if (wins) best = { index, onDisc, rank };
  }

  return best?.index ?? null;
}
