import { Vector3 } from 'three';

// A sun this far off shows as no more than a flying star.
const FAR = 1;
// Radians per second under which it seems to hang still in the sky.
const STILL = 0.05;
// How long it must hang there to be remarked on, and the least time it stays remarked.
const HOLD_SECONDS = 2;
const REMARK_SECONDS = 4;

interface Track {
  // The direction and distance of the star a moment ago.
  line: Vector3;
  distance: number;
  still: number;
}

// Watches for a flying star that does not move: a sun coming straight at the planet, so that
// it holds its place in the sky. It changes nothing, and what follows is up to the physics.
// Only the first sighting counts: a repeating orbit would otherwise bring one every few
// seconds, and an omen that keeps coming back is no omen.
export class StillStar {
  private tracks: Track[] = [];
  private remaining = 0;
  private noticed = false;
  private readonly line = new Vector3();

  // True while there is one to be seen.
  get isSeen(): boolean {
    return this.remaining > 0;
  }

  // Call once a step. True at the moment one is first noticed.
  update(planet: Vector3, stars: readonly Vector3[], seconds: number): boolean {
    let holding = false;
    stars.forEach((star, i) => {
      const distance = this.line.subVectors(star, planet).length();
      this.line.divideScalar(distance || 1);
      const track = this.tracks[i];
      if (!track) {
        this.tracks[i] = { line: this.line.clone(), distance, still: 0 };
        return;
      }
      // For small turns the gap between two unit vectors is the angle between them.
      const drift = track.line.distanceTo(this.line);
      const coming = distance > FAR && distance < track.distance && drift < STILL * seconds;
      track.still = coming ? track.still + seconds : 0;
      track.line.copy(this.line);
      track.distance = distance;
      holding ||= track.still >= HOLD_SECONDS;
    });

    if (holding && !this.noticed) {
      this.noticed = true;
      this.remaining = REMARK_SECONDS;
      return true;
    }
    // The one sighting stays on show for as long as the star keeps still.
    if (this.remaining > 0) {
      this.remaining = holding ? Math.max(this.remaining, seconds) : this.remaining - seconds;
    }
    return false;
  }
}
