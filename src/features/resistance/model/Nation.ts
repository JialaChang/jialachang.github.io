import { NATION_NAME, PROVINCE_NAME } from '../data/scenario';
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
    return NATION_NAME[this.id];
  }

  get capital(): CapitalSeat | null {
    return this.capitalChain[this.capitalIndex] ?? null;
  }

  // Moves down the relocation chain to the next seat still held, if the fallen province hosted it.
  relocateCapital(hostId: ProvinceId, isHeld: (id: ProvinceId) => boolean): string | null {
    const fallen = this.capital;
    if (!fallen || fallen.hostId !== hostId) return null;

    do {
      this.capitalIndex++;
    } while (this.capital && !isHeld(this.capital.hostId));

    const next = this.capital;
    const fallenName = PROVINCE_NAME[fallen.locId];
    return next
      ? `【遷都】${fallenName}淪陷！${next.text}`
      : `【河山破碎】${fallenName}淪陷，政府被迫流亡……`;
  }

  narrate(kind: TemplatedKind, context: NarrativeContext): GameEvent {
    return { kind, text: this.narratives[kind](context) };
  }
}
