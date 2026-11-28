import { ClimateModel, starlight, type Climate } from '../simulation/climate';
import { escapingStar } from '../simulation/fate';
import { STEP_INTERVAL } from '../simulation/physics';
import { StillStar } from '../simulation/stillStar';
import { World, type Universe } from '../simulation/world';
import { Civilization, type StoryEvent } from './civilization';

// One universe and the single civilisation that lives in it.
export class Round {
  readonly world: World;
  readonly civilization = new Civilization();
  climate: Climate;
  private readonly model = new ClimateModel();
  private readonly watcher = new StillStar();
  private events: StoryEvent[] = [];
  private starEscaped = false;
  // The total light of the opening day.
  readonly comfort: number;

  constructor(
    universe: Universe,
    private readonly brightness: readonly number[],
  ) {
    this.world = new World(universe);
    const light = this.light();
    this.comfort = light.reduce((sum, value) => sum + value, 0) || 1;
    this.climate = this.model.update(light, 0);
  }

  // An omen only: it has no part in how the civilisation fares.
  get seesStillStar(): boolean {
    return this.watcher.isSeen;
  }

  // The world keeps moving after the civilisation's story has ended.
  step(): void {
    this.world.step();
    if (this.civilization.outcome) return;

    const { world } = this;
    this.climate = this.model.update(this.light(), STEP_INTERVAL);
    this.starEscaped ||= escapingStar(world.planet, world.stars) !== null;
    const positions = world.stars.map(({ position }) => position);
    if (this.watcher.update(world.planet.position, positions, STEP_INTERVAL)) {
      this.events.push({ type: 'stillStar' });
    }
    const events = this.civilization.update(STEP_INTERVAL, {
      climate: this.climate,
      fate: world.fate,
      starEscaped: this.starEscaped,
    });
    if (events.length) this.events.push(...events);
  }

  // Events since the last call, oldest first.
  takeEvents(): StoryEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  light(): number[] {
    return starlight(this.world.planet, this.world.stars, this.brightness);
  }
}
