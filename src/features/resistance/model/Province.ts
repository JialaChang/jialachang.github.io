import { MUNICIPALITY_LABEL_OFFSET } from '../data/map/mapData';
import { PROVINCE_NAME } from '../data/war/scenario';
import type { MunicipalityId, NationId, ProvinceId } from './types';

export const isMunicipalityId = (id: ProvinceId): id is MunicipalityId =>
  id in MUNICIPALITY_LABEL_OFFSET;

// One faction's troops in one province.
export interface Force {
  army: number;
  acted: boolean;
  // After an attack, the force may only move until this month is out.
  restUntil: number;
}

// The land has one holder, but friendly factions may keep their own troops there too. The
// `army`, `acted` and `restUntil` shorthands speak of the holder's force.
export class Province {
  // Fractions of a unit raised so far; a whole unit joins the garrison once it adds up.
  recruitProgress = 0;
  forces: Partial<Record<NationId, Force>> = {};
  // The faction whose homeland this is, which gets it back when its friends retake it.
  home: NationId;
  private holder: NationId;

  constructor(
    readonly id: ProvinceId,
    readonly cx: number,
    readonly cy: number,
    owner: NationId,
    army: number,
  ) {
    this.holder = owner;
    this.home = owner;
    if (army > 0) this.force(owner).army = army;
  }

  get owner(): NationId {
    return this.holder;
  }

  // The garrison goes over with the land; see `cede` for handing over the land alone.
  set owner(next: NationId) {
    const previous = this.holder;
    if (next === previous) return;
    const garrison = this.forces[previous];
    this.holder = next;
    if (!garrison) return;
    delete this.forces[previous];
    const joined = this.forces[next];
    if (joined) joined.army += garrison.army;
    else this.forces[next] = garrison;
  }

  // Gives the land to another faction; every force stays under its own command.
  cede(next: NationId): void {
    this.holder = next;
  }

  force(faction: NationId): Force {
    this.forces[faction] ??= { army: 0, acted: false, restUntil: 0 };
    return this.forces[faction]!;
  }

  strengthOf(faction: NationId): number {
    return this.forces[faction]?.army ?? 0;
  }

  // The factions with troops here, the holder first.
  garrisons(): [NationId, Force][] {
    return (Object.entries(this.forces) as [NationId, Force][])
      .filter(([, force]) => force.army > 0)
      .sort(([a], [b]) => Number(b === this.holder) - Number(a === this.holder));
  }

  get total(): number {
    return this.garrisons().reduce((sum, [, { army }]) => sum + army, 0);
  }

  get army(): number {
    return this.strengthOf(this.holder);
  }

  set army(value: number) {
    this.force(this.holder).army = value;
  }

  get acted(): boolean {
    return this.forces[this.holder]?.acted ?? false;
  }

  set acted(value: boolean) {
    this.force(this.holder).acted = value;
  }

  get restUntil(): number {
    return this.forces[this.holder]?.restUntil ?? 0;
  }

  set restUntil(value: number) {
    this.force(this.holder).restUntil = value;
  }

  get name(): string {
    return PROVINCE_NAME[this.id];
  }

  get isMunicipality(): boolean {
    return isMunicipalityId(this.id);
  }
}
