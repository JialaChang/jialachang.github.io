import { planetFate, type PlanetFate } from './fate';
import {
  computeAccelerations,
  createBody,
  integrate,
  recenterOnMass,
  type Body,
  type BodyState,
} from './physics';
import { accelerateTestBody } from './planet';

export interface Universe {
  stars: BodyState[];
  // A planet's mass is ignored.
  planet: BodyState;
}

// Three stars and the planet among them, advanced one fixed step at a time.
export class World {
  readonly stars: Body[];
  readonly planet: Body;
  // Set once, when the planet's story ends. A destroyed planet is no longer moved.
  fate: PlanetFate | null = null;

  constructor({ stars, planet }: Universe) {
    this.stars = stars.map(createBody);
    this.planet = createBody({ ...planet, mass: 0 });
    recenterOnMass(this.stars, [this.planet]);
  }

  // True while there is still a planet to see, if only one drifting away.
  get hasPlanet(): boolean {
    return this.fate === null || this.fate === 'ejected';
  }

  step(): void {
    computeAccelerations(this.stars);
    if (this.hasPlanet) accelerateTestBody(this.planet, this.stars);
    this.stars.forEach(integrate);
    if (this.hasPlanet) integrate(this.planet);
    recenterOnMass(this.stars, [this.planet]);
    this.fate ??= planetFate(this.planet, this.stars);
  }
}
