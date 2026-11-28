import type { Body } from './physics';

export type Era = 'stable' | 'chaotic';
export type Phenomenon = 'tripleSun' | 'doubleSun' | 'scorching' | 'frozen';

export interface Climate {
  era: Era;
  // Relative to the temperature the round began with.
  temperature: number;
  phenomenon: Phenomenon | null;
}

// A stable era needs a mild temperature and one sun clearly ruling the sky. The wider pair of
// limits applies once it has begun, so that the era does not flicker at the edge.
const ENTER = { cold: 0.8, hot: 1.25, share: 0.75 };
const LEAVE = { cold: 0.76, hot: 1.32, share: 0.7 };
// How long conditions must last before the era changes, in seconds.
const ENTER_AFTER = 1;
const LEAVE_AFTER = 0.5;
// The air and ground take this long to follow the light.
const THERMAL_SECONDS = 0.5;
// Several suns count as in the sky together when each gives at least this share of the light
// and the heat is up.
const TRIPLE_SUN = { share: 0.2, temperature: 1.1 };
const DOUBLE_SUN = { share: 0.25, temperature: 1.15 };
// Above the warmest a stable era can be.
const SCORCHING_ABOVE = 1.33;
const FROZEN_BELOW = 0.55;
// Brightness rises steeply with mass on the main sequence.
const MASS_EXPONENT = 3.5;

// Light arriving at the planet from each star.
export function starlight(planet: Body, stars: readonly Body[], brightness: readonly number[]) {
  return stars.map(({ mass, position }, i) => {
    const luminosity = (brightness[i] ?? 1) * Math.pow(Math.max(mass, 0), MASS_EXPONENT);
    return luminosity / Math.max(position.distanceToSquared(planet.position), 1e-6);
  });
}

export class ClimateModel {
  private reference = 0;
  private temperature = 1;
  private era: Era = 'chaotic';
  private pending = 0;
  private started = false;

  update(light: readonly number[], seconds: number): Climate {
    const total = light.reduce((sum, value) => sum + value, 0);
    this.reference ||= total || 1;
    // Radiated heat balances absorbed light when temperature goes as its fourth root.
    const target = Math.pow(total / this.reference, 0.25);
    this.temperature += (target - this.temperature) * (1 - Math.exp(-seconds / THERMAL_SECONDS));
    const share = total > 0 ? Math.max(...light) / total : 0;

    if (!this.started) {
      // The first reading sets the era outright.
      this.started = true;
      this.era = this.isMild(share, ENTER) ? 'stable' : 'chaotic';
    } else {
      const stable = this.era === 'stable';
      const changing = stable ? !this.isMild(share, LEAVE) : this.isMild(share, ENTER);
      this.pending = changing ? this.pending + seconds : 0;
      if (this.pending >= (stable ? LEAVE_AFTER : ENTER_AFTER)) {
        this.era = stable ? 'chaotic' : 'stable';
        this.pending = 0;
      }
    }

    const shares = light.map((value) => value / total);
    return { era: this.era, temperature: this.temperature, phenomenon: this.phenomenon(shares) };
  }

  private isMild(share: number, limits: typeof ENTER): boolean {
    const { temperature } = this;
    return temperature >= limits.cold && temperature <= limits.hot && share >= limits.share;
  }

  private phenomenon(shares: readonly number[]): Phenomenon | null {
    const shining = ({ share, temperature }: typeof DOUBLE_SUN) =>
      this.temperature > temperature ? shares.filter((value) => value > share).length : 0;
    if (shining(TRIPLE_SUN) >= 3) return 'tripleSun';
    if (shining(DOUBLE_SUN) >= 2) return 'doubleSun';
    if (this.temperature > SCORCHING_ABOVE) return 'scorching';
    return this.temperature < FROZEN_BELOW ? 'frozen' : null;
  }
}
