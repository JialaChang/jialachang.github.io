import { CAPITALS } from '../../data/map/mapData';
import type { Game } from '../../model/Game';
import type { MunicipalityId, ProvinceId } from '../../model/types';

// Where lines and the camera point for a province: its capital, or the city itself for a
// municipality, which has no separate capital.
export function cityPoint(game: Game, id: ProvinceId): { x: number; y: number; name?: string } {
  const capital = CAPITALS[id as Exclude<ProvinceId, MunicipalityId>];
  if (capital) return capital;
  const { cx, cy } = game.get(id);
  return { x: cx, y: cy };
}
