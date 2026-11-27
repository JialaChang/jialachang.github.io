import { useTimers } from './useTimers';
import { useWindowEvent } from './useWindowEvent';

export type Direction = 1 | -1;

export interface StepInputOptions {
  // Further input is ignored for this long, so one gesture cannot take several steps.
  cooldownMs: number;
  keys: { next: string; previous: string };
  // Vertical swipes. Only for pages that disable native touch scrolling.
  swipe?: boolean;
}

// Filters out the tiny deltas trackpads emit while resting.
const WHEEL_MIN_DELTA = 4;
const SWIPE_THRESHOLD_PX = 50;

// Turns wheel, arrow key and swipe input into single steps.
// `onStep` returns false when it could not move, which skips the cooldown.
export function useStepInput(
  onStep: (direction: Direction) => boolean,
  { cooldownMs, keys, swipe = false }: StepInputOptions,
): void {
  const timers = useTimers();
  let isCoolingDown = false;

  function step(direction: Direction): void {
    if (isCoolingDown || !onStep(direction)) return;
    isCoolingDown = true;
    timers.setTimeout(() => (isCoolingDown = false), cooldownMs);
  }

  useWindowEvent(
    'wheel',
    (event) => {
      if (event.ctrlKey) return; // keep Ctrl+wheel zoom
      event.preventDefault();
      if (Math.abs(event.deltaY) >= WHEEL_MIN_DELTA) step(event.deltaY > 0 ? 1 : -1);
    },
    { passive: false },
  );

  useWindowEvent('keydown', (event) => {
    if (event.key === keys.next) step(1);
    if (event.key === keys.previous) step(-1);
  });

  if (!swipe) return;
  let touchStartY = 0;

  useWindowEvent(
    'touchstart',
    (event) => {
      touchStartY = event.touches[0]?.clientY ?? 0;
    },
    { passive: true },
  );
  useWindowEvent('touchmove', (event) => event.preventDefault(), { passive: false });
  useWindowEvent(
    'touchend',
    (event) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      const deltaY = touchStartY - touch.clientY;
      if (Math.abs(deltaY) >= SWIPE_THRESHOLD_PX) step(deltaY > 0 ? 1 : -1);
    },
    { passive: true },
  );
}
