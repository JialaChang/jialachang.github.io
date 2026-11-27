import { STEP_INTERVAL } from './physics';

// Caps the catch-up work after the tab has been in the background.
const MAX_FRAME_SECONDS = 0.1;

// Converts variable frame times into a whole number of fixed simulation steps.
export class FixedStepClock {
  private lastTimestamp: number | null = null;
  // Carried across frames: above 120 Hz a single frame is shorter than one step.
  private pending = 0;

  advance(timestamp: number): number {
    this.lastTimestamp ??= timestamp;
    this.pending += Math.min((timestamp - this.lastTimestamp) / 1000, MAX_FRAME_SECONDS);
    this.lastTimestamp = timestamp;

    const steps = Math.floor(this.pending / STEP_INTERVAL);
    this.pending -= steps * STEP_INTERVAL;
    return steps;
  }

  // Drops unsimulated time so that it is not replayed after a pause or reset.
  discard(): void {
    this.pending = 0;
  }
}
