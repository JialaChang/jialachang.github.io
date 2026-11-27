import { RINGS } from '../system/rings';
import {
  artificialSunPositions,
  CORE_SIZE,
  eightPoint,
  HALO_SIZE,
  RING_SIZE,
} from '../system/artificialSuns';
import { PLANETS, type PlanetKind } from '../system/starSystem';
import type { PlanetFrame } from './planetFrame';

// Each structure draws its far half before the planet and its near half after it.
export type Layer = 'back' | 'front';

type Draw = (context: CanvasRenderingContext2D, frame: PlanetFrame, layer: Layer) => void;

interface Ring {
  radius: number;
  squash: number;
  tilt: number;
}

const TAU = Math.PI * 2;
// Matches the module count shown on the dashboard.
const RING_SEGMENTS = PLANETS.find(({ kind }) => kind === 'ocean')!.structure.modules.total;
const REPAIR_SEGMENT = 5;
// Spin speed, starting angle and metal of each confinement ring.
const GIMBALS = [
  [0.9, 0, 'rgb(206,190,172)'],
  [-0.65, 1.9, 'rgb(132,122,116)'],
] as const;

// A point on a flattened, tilted ring around the planet.
function ringPoint(
  { x, y }: PlanetFrame,
  { radius, squash, tilt }: Ring,
  angle: number,
  lift = 0,
): [number, number] {
  const ex = Math.cos(angle) * radius;
  const ey = Math.sin(angle) * radius * squash;
  return [
    x + ex * Math.cos(tilt) - ey * Math.sin(tilt),
    y + ex * Math.sin(tilt) + ey * Math.cos(tilt) - lift,
  ];
}

// Metal that is bright on the side facing the star and falls into shadow behind the planet.
function metal(
  context: CanvasRenderingContext2D,
  { x, y, light }: PlanetFrame,
  tone: readonly [number, number, number],
  brightness: number,
): CanvasGradient {
  const gradient = context.createConicGradient(light, x, y);
  const at = (share: number) =>
    `rgb(${tone.map((channel) => Math.round(channel * share * brightness)).join(',')})`;
  gradient.addColorStop(0, at(1.15));
  gradient.addColorStop(0.2, at(0.85));
  gradient.addColorStop(0.5, at(0.22));
  gradient.addColorStop(0.8, at(0.85));
  gradient.addColorStop(1, at(1.15));
  return gradient;
}

function glow(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${color},${alpha})`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// An arc of a flat band with visible thickness, lifted `height` pixels off the ring plane.
function bandArc(
  context: CanvasRenderingContext2D,
  frame: PlanetFrame,
  outer: Ring,
  width: number,
  from: number,
  to: number,
  height: number,
): void {
  const inner = { ...outer, radius: outer.radius - width };
  const steps = Math.max(2, Math.ceil((to - from) * 18));
  context.beginPath();
  for (let i = 0; i <= steps; i++) {
    context.lineTo(...ringPoint(frame, outer, from + ((to - from) * i) / steps, height));
  }
  for (let i = steps; i >= 0; i--) {
    context.lineTo(...ringPoint(frame, inner, from + ((to - from) * i) / steps, height));
  }
  context.closePath();
  context.fill();
}

const orbitalRing: Draw = (context, frame, layer) => {
  const { radius, time } = frame;
  const back = layer === 'back';
  const shape = RINGS.ocean!;
  const ring = { radius: radius * shape.radius, squash: shape.squash, tilt: shape.tilt };
  const width = radius * shape.width;
  const [from, to] = back ? [Math.PI, TAU] : [0, Math.PI];
  const height = Math.max(0.8, radius * 0.03);
  const dim = back ? 0.7 : 1;

  // The rim below, then the deck on top of it, gives the band its thickness.
  context.fillStyle = metal(context, frame, [92, 100, 116], dim);
  bandArc(context, frame, ring, width, from, to, -height);
  context.fillStyle = metal(context, frame, [188, 198, 214], dim);
  bandArc(context, frame, ring, width, from, to, 0);

  if (radius > 24) {
    const spin = time * 0.04;
    // One segment is down to its bare frame while it is repaired.
    const span = TAU / RING_SEGMENTS;
    const repair = (((span * REPAIR_SEGMENT + spin) % TAU) + TAU) % TAU;
    // The segment may straddle the point where the angle wraps round.
    for (const begin of [repair, repair - TAU]) {
      const start = Math.max(from, begin);
      const end = Math.min(to, begin + span);
      if (end <= start) continue;
      context.fillStyle = 'rgba(14,18,28,0.88)';
      bandArc(context, frame, ring, width, start, end, 0);
      const inner = { ...ring, radius: ring.radius - width };
      context.strokeStyle = `rgba(196,170,132,${0.8 * dim})`;
      context.lineWidth = 0.8;
      context.beginPath();
      for (let angle = start, i = 0; angle <= end; angle += span / 6, i++) {
        context.lineTo(...ringPoint(frame, i % 2 ? inner : ring, angle));
      }
      context.stroke();
    }

    context.strokeStyle = 'rgba(10,14,22,0.7)';
    context.lineWidth = Math.max(1, radius * 0.012);
    context.beginPath();
    for (let i = 0; i < RING_SEGMENTS; i++) {
      const angle = i * span + spin;
      if (Math.sin(angle) < 0 !== back) continue;
      context.moveTo(...ringPoint(frame, ring, angle));
      context.lineTo(...ringPoint(frame, { ...ring, radius: ring.radius - width }, angle));
    }
    context.stroke();
    // Habitation lights along the inner rail.
    context.fillStyle = `rgba(255,214,160,${0.85 * dim})`;
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * TAU + time * 0.04 + 0.05;
      if (Math.sin(angle) < 0 !== back || i % 4 === 0) continue;
      const [px, py] = ringPoint(frame, { ...ring, radius: ring.radius - width * 0.55 }, angle);
      context.fillRect(px - 0.6, py - 0.6, 1.2, 1.2);
    }
  }
  if (back) return;

  // Space elevator: twin cables from the surface to a dock on the ring.
  const foot = ringPoint(frame, { ...ring, radius: radius * 0.97 }, 0.5);
  const dock = ringPoint(frame, { ...ring, radius: ring.radius - width }, 0.5);
  context.strokeStyle = 'rgba(196,208,226,0.75)';
  context.lineWidth = Math.max(0.5, radius * 0.006);
  context.beginPath();
  for (const side of [-1, 1]) {
    context.moveTo(foot[0], foot[1] + side * radius * 0.008);
    context.lineTo(dock[0], dock[1] + side * radius * 0.02);
  }
  context.stroke();
  const progress = (time * 0.09) % 1;
  const px = foot[0] + (dock[0] - foot[0]) * progress;
  const py = foot[1] + (dock[1] - foot[1]) * progress;
  const car = Math.max(1, radius * 0.018);
  context.fillStyle = 'rgb(255,226,186)';
  context.fillRect(px - car / 2, py - car / 2, car, car);
  context.fillStyle = metal(context, frame, [210, 218, 232], 1);
  context.fillRect(dock[0] - radius * 0.04, dock[1] - radius * 0.05, radius * 0.08, radius * 0.1);
};

function drawStation(context: CanvasRenderingContext2D, frame: PlanetFrame, layer: Layer): void {
  const { radius, time } = frame;
  const orbit = { radius: radius * 2.05, squash: 0.36, tilt: 0.32 };

  context.strokeStyle = 'rgba(190,200,216,0.22)';
  context.lineWidth = 0.8;
  context.setLineDash([2, 5]);
  context.beginPath();
  const [from, to] = layer === 'back' ? [Math.PI, TAU] : [0, Math.PI];
  context.ellipse(
    frame.x,
    frame.y,
    orbit.radius,
    orbit.radius * orbit.squash,
    orbit.tilt,
    from,
    to,
  );
  context.stroke();
  context.setLineDash([]);

  const angle = time * 0.22 + 1.2;
  if (Math.sin(angle) < 0 !== (layer === 'back')) return;
  const [x, y] = ringPoint(frame, orbit, angle);
  const size = Math.max(1.6, radius * 0.1);

  context.save();
  context.translate(x, y);
  context.rotate(-0.35);
  // Truss, with two wings of three solar panels each.
  context.fillStyle = '#8c95a6';
  context.fillRect(-size * 2.9, -size * 0.05, size * 5.8, size * 0.1);
  for (const side of [-1, 1]) {
    for (let panel = 0; panel < 3; panel++) {
      const left = side * (size * 0.8 + panel * size * 0.72) - (side < 0 ? size * 0.62 : 0);
      context.fillStyle = panel % 2 ? '#2c4266' : '#385279';
      context.fillRect(left, -size * 0.6, size * 0.62, size * 1.2);
      context.fillStyle = '#8c95a6';
      context.fillRect(left, -size * 0.05, size * 0.62, size * 0.1);
    }
  }
  // Pressurised core and its antenna dish.
  const hull = context.createLinearGradient(0, -size * 0.8, 0, size * 0.8);
  hull.addColorStop(0, '#e8ecf2');
  hull.addColorStop(1, '#3a404c');
  context.fillStyle = hull;
  context.beginPath();
  context.roundRect(-size * 0.45, -size * 0.75, size * 0.9, size * 1.5, size * 0.3);
  context.fill();
  context.strokeStyle = '#c8d0dc';
  context.lineWidth = Math.max(0.6, size * 0.08);
  context.beginPath();
  context.moveTo(0, -size * 0.75);
  context.lineTo(0, -size * 1.15);
  context.stroke();
  context.beginPath();
  context.arc(0, -size * 1.5, size * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
  context.stroke();
  context.restore();

  const glint = Math.max(0, Math.sin(time * 0.7)) ** 40;
  if (glint > 0.02) glow(context, x, y, size * 5 * glint, '255,248,235', glint);
}

// A fusion core inside two gimballed confinement rings, so it reads as a machine rather
// than a star.
function drawArtificialSun(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  time: number,
): void {
  glow(context, x, y, Math.max(2, radius * HALO_SIZE), '255,196,120', 0.9);

  // The rings only resolve when the planet is seen close up.
  const detailed = radius > 40;
  const reach = radius * RING_SIZE;
  // One half of each ring passes behind the core and the other in front of it.
  const rings = (from: number, to: number) => {
    context.lineWidth = Math.max(0.5, radius * 0.007);
    for (const [speed, offset, tone] of GIMBALS) {
      const turn = time * speed + offset;
      const minor = reach * (0.16 + 0.5 * Math.abs(Math.sin(turn)));
      context.strokeStyle = tone;
      context.beginPath();
      context.ellipse(x, y, reach, minor, turn * 0.5, from, to);
      context.stroke();
    }
  };

  if (detailed) rings(Math.PI, TAU);
  context.fillStyle = '#fff6e2';
  context.beginPath();
  context.arc(x, y, Math.max(1, radius * CORE_SIZE), 0, TAU);
  context.fill();
  if (detailed) rings(0, Math.PI);
}

// Warm light from the artificial suns on the side the star never reaches.
function drawNightGlow(context: CanvasRenderingContext2D, { x, y, radius, light }: PlanetFrame) {
  const fromX = x - Math.cos(light) * radius * 0.95;
  const fromY = y - Math.sin(light) * radius * 0.95;
  const gradient = context.createRadialGradient(fromX, fromY, 0, fromX, fromY, radius * 1.3);
  gradient.addColorStop(0, 'rgba(255,184,112,0.24)');
  gradient.addColorStop(1, 'rgba(255,184,112,0)');
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.fill();
}

// The suns and the figure eight they fly, which stays clear of the planet's disc.
function drawArtificialSuns(context: CanvasRenderingContext2D, frame: PlanetFrame): void {
  const { x, y, radius, time, light } = frame;
  drawNightGlow(context, frame);

  context.strokeStyle = 'rgba(255,220,180,0.2)';
  context.lineWidth = Math.max(0.4, radius * 0.005);
  context.beginPath();
  for (let i = 0; i <= 64; i++) {
    const point = eightPoint((i / 64) * TAU, light);
    context.lineTo(x + point.x * radius, y + point.y * radius);
  }
  context.stroke();

  for (const sun of artificialSunPositions(time, light)) {
    drawArtificialSun(context, x + sun.x * radius, y + sun.y * radius, radius, time);
  }
}

const observatory: Draw = (context, frame, layer) => {
  drawStation(context, frame, layer);
  if (layer === 'front') drawArtificialSuns(context, frame);
};

const fortressRing: Draw = (context, frame, layer) => {
  const { radius, time } = frame;
  const back = layer === 'back';
  const shape = RINGS.rust!;
  const ring = { radius: radius * shape.radius, squash: shape.squash, tilt: shape.tilt };
  const width = radius * shape.width;
  const height = Math.max(1, radius * 0.07);
  const dim = back ? 0.65 : 1;
  const { segments, fill } = shape;
  const turn = time * shape.turnRate;

  // A thin rail joins the segments.
  context.strokeStyle = `rgba(140,134,128,${0.5 * dim})`;
  context.lineWidth = Math.max(0.5, radius * 0.008);
  context.beginPath();
  const rail = ring.radius - width / 2;
  context.ellipse(
    frame.x,
    frame.y,
    rail,
    rail * ring.squash,
    ring.tilt,
    back ? Math.PI : 0,
    back ? TAU : Math.PI,
  );
  context.stroke();

  for (let i = 0; i < segments; i++) {
    const from = (i / segments) * TAU + turn;
    const to = from + (TAU / segments) * fill;
    const middle = (from + to) / 2;
    if (Math.sin(middle) < 0 !== back) continue;

    // Stacked slices form the side walls.
    context.fillStyle = metal(context, frame, [82, 76, 72], dim);
    for (let slice = 0; slice < 3; slice++) {
      bandArc(context, frame, ring, width, from, to, (height * (slice - 1.5)) / 1.5);
    }
    context.fillStyle = metal(context, frame, [168, 158, 146], dim);
    bandArc(context, frame, ring, width, from, to, height / 2);

    if (radius <= 14) continue;
    // Armour plating and a gun tower on each segment.
    context.fillStyle = metal(context, frame, [120, 112, 104], dim);
    const deck = { ...ring, radius: ring.radius - width * 0.25 };
    bandArc(context, frame, deck, width * 0.45, from + 0.06, to - 0.06, height * 0.9);
    const [tx, ty] = ringPoint(frame, { ...ring, radius: ring.radius - width / 2 }, middle, height);
    context.fillStyle = metal(context, frame, [190, 180, 168], dim);
    context.fillRect(tx - radius * 0.022, ty - radius * 0.09, radius * 0.044, radius * 0.09);
    const lit = Math.sin(time * 1.6 + i * 0.9) > 0;
    if (lit) glow(context, tx, ty - radius * 0.095, Math.max(2, radius * 0.05), '255,90,70', dim);
  }
};

export const MEGASTRUCTURES: Record<PlanetKind, Draw> = {
  ocean: orbitalRing,
  desert: observatory,
  rust: fortressRing,
};
