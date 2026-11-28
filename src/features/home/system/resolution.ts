const FULL_RATIO = 2;
const REDUCED_RATIO = 1.5;
// A longer average frame is visibly short of 60 per second.
const SLOW_FRAME_MS = 1000 / 55;
const WINDOW_MS = 1000;
// One busy second is not enough to give up sharpness for.
const SLOW_WINDOWS = 3;
// The first frames carry the cost of loading the page.
const SETTLE_MS = 2000;
// A longer gap is a pause, such as a hidden tab, and says nothing about drawing speed.
const PAUSE_MS = 250;

// Chooses the resolution to render at: full until frames are measurably slow, then reduced.
// It never goes back up, which would make the picture alternate between the two.
export class ResolutionGovernor {
  private limit = FULL_RATIO;
  private settling = SETTLE_MS;
  private elapsed = 0;
  private frames = 0;
  private slowWindows = 0;

  pixelRatio(devicePixelRatio: number): number {
    return Math.min(this.limit, devicePixelRatio || 1);
  }

  // Takes the time between two animation frames, in milliseconds. Returns true when the
  // pixel ratio has just changed.
  sample(interval: number, devicePixelRatio: number): boolean {
    // Screens at or below the reduced ratio have nothing to gain.
    if (this.limit === REDUCED_RATIO || devicePixelRatio <= REDUCED_RATIO) return false;
    if (interval <= 0 || interval > PAUSE_MS) {
      this.elapsed = 0;
      this.frames = 0;
      return false;
    }
    if (this.settling > 0) {
      this.settling -= interval;
      return false;
    }
    this.elapsed += interval;
    this.frames++;
    if (this.elapsed < WINDOW_MS) return false;
    const isSlow = this.elapsed / this.frames > SLOW_FRAME_MS;
    this.elapsed = 0;
    this.frames = 0;
    this.slowWindows = isSlow ? this.slowWindows + 1 : 0;
    if (this.slowWindows < SLOW_WINDOWS) return false;
    this.limit = REDUCED_RATIO;
    return true;
  }
}
