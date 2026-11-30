import { createRandom } from '@/math/random';
import { GATE } from '../system/targets';
import { drawGlow } from '@/graphics/sprites';

const TAU = Math.PI * 2;
const TILT = 0.32;
const BLOCKS = 24;
const FINS = 12;
// Einstein radius as a share of the aperture.
const EINSTEIN = 0.46;
// Radius of the dark throat, as a share of the aperture.
const THROAT = 0.14;
// Trips from the rim to the throat per second, and how tightly the paths wind.
const INFALL = 0.12;
const SWIRL = 2.2;
const TRAIL_STEPS = 5;
// How much of a trip each streak spans.
const TRAIL = 0.045;

// Light being drawn through the aperture: starting angle, place in the cycle and brightness.
const INFLOW = (() => {
  const random = createRandom(907);
  return Array.from({ length: 130 }, () => ({
    angle: random() * TAU,
    phase: random(),
    brightness: random() ** 2,
  }));
})();

export interface GateFrame {
  x: number;
  y: number;
  zoom: number;
  scale: number;
  time: number;
  starX: number;
  starY: number;
}

// Power beamed from the collector array: pulses travel from the star to the gate.
export function drawEnergyLink(context: CanvasRenderingContext2D, frame: GateFrame): void {
  const { x, y, starX, starY, scale, zoom, time } = frame;
  const distance = Math.hypot(x - starX, y - starY);
  if (distance === 0) return;
  const start = Math.min(0.9, (scale * 0.2 * zoom ** 0.6) / distance);
  const at = (t: number): [number, number] => [starX + (x - starX) * t, starY + (y - starY) * t];

  const gradient = context.createLinearGradient(...at(start), x, y);
  gradient.addColorStop(0, 'rgba(255,200,140,0)');
  gradient.addColorStop(0.3, 'rgba(255,200,140,0.1)');
  gradient.addColorStop(1, 'rgba(160,196,255,0.14)');
  context.strokeStyle = gradient;
  context.lineWidth = 0.6;
  context.beginPath();
  context.moveTo(...at(start));
  context.lineTo(x, y);
  context.stroke();

  context.lineWidth = 1.1;
  for (let i = 0; i < 3; i++) {
    const t = start + ((time * 0.11 + i / 3) % 1) * (1 - start);
    context.strokeStyle = `rgba(210,226,255,${0.4 * Math.sin(Math.PI * ((t - start) / (1 - start)))})`;
    context.beginPath();
    context.moveTo(...at(t));
    context.lineTo(...at(Math.min(1, t + 0.035)));
    context.stroke();
  }
}

// A point of an inward spiral, a share `t` of the way from the rim to the throat. The angle
// grows as the radius shrinks, so streaks whip round faster the deeper they fall.
function spiral(start: number, t: number, aperture: number): [number, number] {
  const radius = 0.98 * (1 - t) + 0.02;
  const angle = start + SWIRL / Math.sqrt(radius);
  return [Math.cos(angle) * radius * aperture, Math.sin(angle) * radius * aperture];
}

function drawVortex(context: CanvasRenderingContext2D, aperture: number, time: number): void {
  const field = context.createRadialGradient(0, 0, 0, 0, 0, aperture);
  field.addColorStop(0, 'rgba(2,3,8,0.96)');
  field.addColorStop(EINSTEIN, 'rgba(18,28,62,0.9)');
  field.addColorStop(1, 'rgba(36,52,96,0.6)');
  context.fillStyle = field;
  context.fillRect(-aperture, -aperture, aperture * 2, aperture * 2);

  context.lineCap = 'round';
  // Faint arms that turn slowly beneath the streaks.
  context.strokeStyle = 'rgba(130,160,235,0.13)';
  context.lineWidth = aperture * 0.07;
  for (let arm = 0; arm < 3; arm++) {
    context.beginPath();
    for (let i = 0; i <= 28; i++) {
      context.lineTo(...spiral((arm / 3) * TAU + time * 0.45, (i / 28) * 0.9, aperture));
    }
    context.stroke();
  }

  for (const { angle, phase, brightness } of INFLOW) {
    const head = (phase + time * INFALL) % 1;
    // Fades in at the rim, brightens on the way down and vanishes in the throat.
    const fade = Math.min(1, head * 6) * Math.min(1, Math.max(0, 1 - head - THROAT * 0.6) * 7);
    if (fade <= 0) continue;
    context.strokeStyle = `rgba(205,222,255,${(0.2 + 0.5 * brightness + 0.3 * head) * fade})`;
    context.lineWidth = 0.5 + brightness * Math.max(0.8, aperture * 0.006);
    context.beginPath();
    for (let i = 0; i <= TRAIL_STEPS; i++) {
      context.lineTo(...spiral(angle, Math.max(0, head - (TRAIL * i) / TRAIL_STEPS), aperture));
    }
    context.stroke();
  }
  context.lineCap = 'butt';

  const throat = context.createRadialGradient(0, 0, 0, 0, 0, aperture * THROAT * 1.9);
  throat.addColorStop(0, 'rgba(0,0,0,1)');
  throat.addColorStop(0.5, 'rgba(0,0,0,0.9)');
  throat.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = throat;
  context.fillRect(-aperture, -aperture, aperture * 2, aperture * 2);

  context.strokeStyle = 'rgba(150,180,255,0.1)';
  context.lineWidth = aperture * 0.06;
  context.beginPath();
  context.arc(0, 0, EINSTEIN * aperture, 0, TAU);
  context.stroke();
  context.strokeStyle = `rgba(215,228,255,${0.34 + 0.1 * Math.sin(time * 0.8)})`;
  context.lineWidth = Math.max(0.6, aperture * 0.006);
  context.stroke();
}

// How far from its centre the gate draws anything: the approach lane stretches furthest.
export function gateReach({ scale, zoom }: GateFrame): number {
  return scale * GATE.size * zoom * 3.3 + 16;
}

export function drawJumpGate(context: CanvasRenderingContext2D, frame: GateFrame): void {
  const { x, y, zoom, scale, time, starX, starY } = frame;
  const ry = scale * GATE.size * zoom;
  const rx = ry * 0.44;
  const thickness = Math.max(2, ry * 0.12);
  const ellipse = (shrink: number, from = 0, to = TAU, dx = 0) => {
    context.beginPath();
    context.ellipse(dx, 0, rx * shrink, ry * shrink, 0, from, to);
  };
  const onRing = (angle: number, shrink: number): [number, number] => [
    Math.cos(angle) * rx * shrink,
    Math.sin(angle) * ry * shrink,
  ];

  context.save();
  context.translate(x, y);
  context.rotate(TILT);

  // Approach lane: traffic lines up along the gate's axis and slides into the aperture.
  context.strokeStyle = 'rgba(190,206,236,0.12)';
  context.lineWidth = 0.6;
  context.setLineDash([2, 5]);
  context.beginPath();
  context.moveTo(-ry * 3.2, ry * 0.08);
  context.lineTo(-rx * 0.6, 0);
  context.stroke();
  context.setLineDash([]);
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.035 + i / 3) % 1;
    const fade = Math.sin(Math.PI * t);
    context.fillStyle = `rgba(255,236,206,${0.85 * fade})`;
    const size = Math.max(1, ry * 0.02) * (1.2 - t * 0.5);
    context.fillRect(-ry * 3.2 * (1 - t) - size / 2, ry * 0.08 * (1 - t) - size / 2, size, size);
  }

  context.save();
  ellipse(0.82);
  context.clip();
  context.scale(rx / ry, 1);
  drawVortex(context, ry * 0.82, time);
  context.restore();

  const towardStar = Math.atan2(starY - y, starX - x) - TILT;
  const facingOf = (angle: number) => 0.5 + 0.5 * Math.cos(angle - towardStar);

  // Radiator fins on the outer rim, edge-on to the star so they stay dark.
  context.lineWidth = Math.max(0.8, thickness * 0.16);
  for (let i = 0; i < FINS; i++) {
    const angle = ((i + 0.5) / FINS) * TAU;
    const shade = 34 + 36 * facingOf(angle);
    context.strokeStyle = `rgb(${shade},${shade + 2},${shade + 8})`;
    context.beginPath();
    context.moveTo(...onRing(angle, 1.06));
    context.lineTo(...onRing(angle, 1.06 + Math.max(0.06, (thickness * 0.8) / ry)));
    context.stroke();
  }

  // Segmented hull: a dark copy behind the lit face gives the torus its depth.
  const span = (TAU / BLOCKS) * 0.9;
  context.lineWidth = thickness;
  for (let i = 0; i < BLOCKS; i++) {
    const from = (i / BLOCKS) * TAU;
    const facing = facingOf(from + span / 2);
    context.strokeStyle = 'rgb(20,22,27)';
    ellipse(1, from, from + span, thickness * 0.45);
    context.stroke();
    // Brushed metal: even the sunlit face stays well short of white.
    const shade = 38 + 104 * facing ** 1.6;
    context.strokeStyle = `rgb(${shade + 6 * facing},${shade + 2},${shade + 4 - 6 * facing})`;
    ellipse(1, from, from + span);
    context.stroke();
  }
  // Panel seams catch a thinner line of light.
  context.lineWidth = Math.max(0.4, thickness * 0.12);
  for (let i = 0; i < BLOCKS; i++) {
    const from = (i / BLOCKS) * TAU;
    context.strokeStyle = `rgba(255,236,214,${0.05 + 0.22 * facingOf(from) ** 3})`;
    ellipse(1.04, from + span * 0.15, from + span * 0.85);
    context.stroke();
  }

  // Field emitters along the inner lip, charging in a slow wave.
  context.lineWidth = Math.max(0.6, thickness * 0.16);
  for (let i = 0; i < BLOCKS; i++) {
    const from = (i / BLOCKS) * TAU;
    const charge = 0.5 + 0.5 * Math.sin(time * 0.9 - i * 0.5);
    context.strokeStyle = `rgba(160,196,255,${0.12 + 0.4 * charge ** 4})`;
    ellipse(0.88, from + span * 0.2, from + span * 0.8);
    context.stroke();
  }

  // Control module below the ring, lit from the same side.
  const [mx, my] = onRing(Math.PI / 2, 1.12);
  const module = Math.max(2, thickness * 0.7);
  const lit = 40 + 70 * facingOf(Math.PI / 2);
  context.fillStyle = `rgb(${lit},${lit + 2},${lit + 8})`;
  context.fillRect(mx - module * 0.8, my - module * 0.2, module * 1.6, module * 0.8);
  // A row of lit windows.
  context.fillStyle = 'rgba(255,220,170,0.75)';
  for (let i = 0; i < 4; i++) {
    context.fillRect(mx - module * 0.6 + i * module * 0.35, my + module * 0.15, module * 0.15, 1);
  }

  // Navigation beacons: red to port, green to starboard and a white strobe at the crown.
  const beacon = Math.max(1.6, ry * 0.025);
  const lights: [number, string, boolean][] = [
    [Math.PI, '255,84,70', Math.sin(time * 2.2) > 0],
    [0, '96,255,150', Math.sin(time * 2.2) <= 0],
    [-Math.PI / 2, '255,255,255', time % 1.6 < 0.08],
  ];
  for (const [angle, color, lit] of lights) {
    const [bx, by] = onRing(angle, 1.13);
    context.fillStyle = `rgba(${color},${lit ? 1 : 0.18})`;
    context.fillRect(bx - beacon / 2, by - beacon / 2, beacon, beacon);
    if (lit) drawGlow(context, bx, by, beacon * 4, color, 0.45);
  }

  context.restore();
}
