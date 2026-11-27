type Point = [number, number];

export interface Outline {
  id: string;
  d: string;
}

export interface CityOutline {
  d: string;
  // The province the city lies in.
  hostId: string;
}

// Long segments are split so that only the part running along a city gets dropped.
const PIECE_LENGTH = 0.3;
// The source outlines of a city and its neighbouring province differ slightly.
const TOLERANCE = 0.7;

// Handles the only commands the map data uses: M, L and Z.
function parseRings(d: string): Point[][] {
  return d
    .split('M')
    .filter(Boolean)
    .map((ring) =>
      ring
        .replace(/Z\s*$/, '')
        .split('L')
        .map((pair) => pair.split(',').map(Number) as Point),
    );
}

const closedSegments = (ring: Point[]): [Point, Point][] =>
  ring.map((point, i) => [point, ring[(i + 1) % ring.length]!]);

function distanceToSegment([x, y]: Point, [[ax, ay], [bx, by]]: [Point, Point]): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

// Province outlines as one open path, leaving out where a host province runs along its city, so
// the thinner city stroke shows there. Other provinces along that city are real boundaries and stay.
export function provinceBorderPath(provinces: Outline[], cities: CityOutline[]): string {
  const format = ([x, y]: Point) => `${+x.toFixed(2)},${+y.toFixed(2)}`;
  let path = '';

  for (const { id, d } of provinces) {
    const cityEdges = cities
      .filter(({ hostId }) => hostId === id)
      .flatMap((city) => parseRings(city.d).flatMap(closedSegments));
    const followsCity = (point: Point) =>
      cityEdges.some((edge) => distanceToSegment(point, edge) <= TOLERANCE);

    for (const [start, end] of parseRings(d).flatMap(closedSegments)) {
      const pieces =
        Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / PIECE_LENGTH) || 1;
      const at = (i: number): Point => [
        start[0] + ((end[0] - start[0]) * i) / pieces,
        start[1] + ((end[1] - start[1]) * i) / pieces,
      ];
      // Consecutive kept pieces are merged back into a single line.
      let runStart: number | null = null;
      for (let i = 0; i <= pieces; i++) {
        const keep = i < pieces && !(followsCity(at(i)) && followsCity(at(i + 1)));
        if (keep) {
          runStart ??= i;
        } else if (runStart !== null) {
          const from = format(at(runStart));
          // Continue the previous line when this run starts where it ended.
          path += path.endsWith(`L${from}`) ? '' : `M${from}`;
          path += `L${format(at(i))}`;
          runStart = null;
        }
      }
    }
  }
  return path;
}
