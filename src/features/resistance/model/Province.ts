import { MUNICIPALITY_LABEL_OFFSET } from '../data/mapData';
import { PROVINCE_NAME } from '../data/scenario';
import type { MunicipalityId, NationId, ProvinceId } from './types';

export const isMunicipalityId = (id: ProvinceId): id is MunicipalityId =>
  id in MUNICIPALITY_LABEL_OFFSET;

export class Province {
  acted = false;
  // Fractions of a unit raised so far; a whole unit joins the garrison once it adds up.
  // After an attack, the force here may only move until this month is out.
  restUntil = 0;
  recruitProgress = 0;

  constructor(
    readonly id: ProvinceId,
    readonly cx: number,
    readonly cy: number,
    public owner: NationId,
    public army: number,
  ) {}

  get name(): string {
    return PROVINCE_NAME[this.id];
  }

  get isMunicipality(): boolean {
    return isMunicipalityId(this.id);
  }
}
