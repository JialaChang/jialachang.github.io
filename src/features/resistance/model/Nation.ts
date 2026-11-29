import { FACTIONS } from '../data/war/factions';
import { PROVINCE_NAME } from '../data/war/scenario';
import type {
  CapitalSeat,
  GameEvent,
  NarrativeContext,
  NationId,
  NationNarrative,
  ProvinceId,
  TemplatedKind,
} from './types';

export class Nation {
  private capitalIndex = 0;

  constructor(
    readonly id: NationId,
    private readonly capitalChain: CapitalSeat[],
    private readonly narratives: NationNarrative,
    // Off-map capital that cannot be interacted with.
    readonly overseasCapital?: string,
  ) {}

  get name(): string {
    return FACTIONS[this.id].name;
  }

  get capital(): CapitalSeat | null {
    return this.capitalChain[this.capitalIndex] ?? null;
  }

  // Whether the government has run out of seats; nations without a chain never fall this way.
  get inExile(): boolean {
    return this.capitalChain.length > 0 && !this.capital;
  }

  // The seat of government and those it may yet move to.
  get seats(): CapitalSeat[] {
    return this.capitalChain.slice(this.capitalIndex);
  }

  // Whether the government sits, or may yet sit, in this province.
  seatedAt(hostId: ProvinceId): boolean {
    return this.seats.some((seat) => seat.hostId === hostId);
  }

  // Moves down the relocation chain to the next seat still held, if the fallen province hosted it.
  relocateCapital(hostId: ProvinceId, isHeld: (id: ProvinceId) => boolean): string | null {
    const fallen = this.capital;
    if (!fallen || fallen.hostId !== hostId) return null;

    const next = this.moveOn(isHeld);
    const fallenName = PROVINCE_NAME[fallen.locId];
    return next
      ? `【遷都】${fallenName}淪陷！${next.text}`
      : `【河山破碎】${fallenName}淪陷，政府被迫流亡……`;
  }

  // Moves the government to the next seat still held, before or after its present one falls.
  moveOn(isHeld: (id: ProvinceId) => boolean): CapitalSeat | null {
    do {
      this.capitalIndex++;
    } while (this.capital && !isHeld(this.capital.hostId));
    return this.capital;
  }

  narrate(kind: TemplatedKind, context: NarrativeContext): GameEvent {
    return { kind, text: this.narratives[kind](context) };
  }
}
