import { Vector3 } from 'three';
import { smoothstep } from '@/math/noise';

// The fleet first swings half way round its planet, then runs for deep space.
const ORBIT_SECONDS = 4;
const ORBIT_RADIUS = { from: 0.024, to: 0.05 };
// Above one, the swing starts gently and leaves at speed.
const ORBIT_EASE = 1.5;
// Growth of the fleet's speed once under way, per second.
const THRUST = 0.8;

const SHOT_TWO = 4;
const SHOT_THREE = 7.5;
// How long the camera takes to travel from one shot to the next.
const BLEND_SECONDS = 1.4;

export interface Shot {
  eye: Vector3;
  look: Vector3;
}

// Where a departing fleet flies and where the camera watches it from. The planet is held
// still meanwhile, so everything is a function of the time since launch.
export class DeparturePath {
  // Away from the system, across it, and square to the plane of the first swing.
  private readonly away = new Vector3();
  private readonly side = new Vector3();
  private readonly up = new Vector3();
  private readonly planet: Vector3;

  constructor(
    planet: Vector3,
    stars: readonly Vector3[],
    // Distance from which the whole system is in view.
    private readonly overview: number,
  ) {
    this.planet = planet.clone();
    // Outward from the centre, bent away from whichever star is nearest.
    const nearest = stars.reduce((best, star) =>
      star.distanceToSquared(planet) < best.distanceToSquared(planet) ? star : best,
    );
    const flee = planet.clone().sub(nearest).normalize();
    this.away.copy(planet).normalize().add(flee);
    if (this.away.lengthSq() < 0.01) this.away.copy(flee);
    this.away.normalize();

    const world = Math.abs(this.away.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
    this.side.crossVectors(this.away, world).normalize();
    this.up.crossVectors(this.side, this.away).normalize();
  }

  // Position of the leading ship.
  leader(time: number, out = new Vector3()): Vector3 {
    if (time <= ORBIT_SECONDS) {
      const share = Math.max(0, time) / ORBIT_SECONDS;
      // From behind the planet to its side, where the course already points away.
      const angle = -Math.PI * (1 - share ** ORBIT_EASE);
      const radius =
        ORBIT_RADIUS.from + (ORBIT_RADIUS.to - ORBIT_RADIUS.from) * smoothstep(0, 1, share);
      return out
        .copy(this.planet)
        .addScaledVector(this.side, Math.cos(angle) * radius)
        .addScaledVector(this.away, Math.sin(angle) * radius);
    }
    // Carries on at the speed the swing ended with, then ever faster.
    const speed = (ORBIT_RADIUS.to * Math.PI * ORBIT_EASE) / ORBIT_SECONDS;
    const run = (speed * (Math.exp(THRUST * (time - ORBIT_SECONDS)) - 1)) / THRUST;
    return this.leader(ORBIT_SECONDS, out).addScaledVector(this.away, run);
  }

  // The leader's course and the directions across it.
  frame(time: number, forward: Vector3, right: Vector3, above: Vector3): void {
    const step = 0.01;
    const from = this.leader(Math.max(0, time - step), right);
    this.leader(Math.max(step, time) + step, forward)
      .sub(from)
      .normalize();
    right.crossVectors(forward, this.up).normalize();
    above.crossVectors(right, forward);
  }

  // Three shots: beside the planet, ahead of the fleet looking home, and a last long look.
  // `still` keeps to the last one for viewers who asked for less movement.
  shot(time: number, still = false): Shot {
    if (still) return this.farewell();
    const toTwo = smoothstep(SHOT_TWO - BLEND_SECONDS / 2, SHOT_TWO + BLEND_SECONDS / 2, time);
    const toThree = smoothstep(
      SHOT_THREE - BLEND_SECONDS / 2,
      SHOT_THREE + BLEND_SECONDS / 2,
      time,
    );
    const shot = this.launch(time);
    if (toTwo > 0) blend(shot, this.escort(time), toTwo);
    if (toThree > 0) blend(shot, this.farewell(), toThree);
    return shot;
  }

  private launch(time: number): Shot {
    // A slow drift, so the picture is never quite still.
    const drift = time / SHOT_TWO;
    return {
      eye: this.planet
        .clone()
        .addScaledVector(this.side, 0.09 + 0.02 * drift)
        .addScaledVector(this.up, 0.055)
        .addScaledVector(this.away, -0.09 + 0.05 * drift),
      look: this.planet.clone().addScaledVector(this.away, 0.012),
    };
  }

  private escort(time: number): Shot {
    const lead = this.leader(time);
    return {
      eye: lead
        .clone()
        .addScaledVector(this.away, 0.085)
        .addScaledVector(this.side, 0.04)
        .addScaledVector(this.up, 0.025),
      look: lead.addScaledVector(this.away, -0.015),
    };
  }

  private farewell(): Shot {
    return {
      eye: this.away
        .clone()
        .multiplyScalar(-this.overview)
        .addScaledVector(this.up, this.overview * 0.3),
      // A little toward the fleet, which shrinks into the sky above the suns.
      look: this.away.clone().multiplyScalar(this.overview * 0.2),
    };
  }
}

function blend(shot: Shot, next: Shot, share: number): void {
  shot.eye.lerp(next.eye, share);
  shot.look.lerp(next.look, share);
}
