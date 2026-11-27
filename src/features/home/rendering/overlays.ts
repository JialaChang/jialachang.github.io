import { HUD } from './palette';
import type { PlanetFrame } from './planetFrame';

const TAU = Math.PI * 2;
const INK = '233,235,240';
const MONO = '"IBM Plex Mono", monospace';
const SERIF = '"Noto Serif TC", serif';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function arc(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  from: number,
  to: number,
): void {
  context.beginPath();
  context.arc(x, y, radius, from, to);
  context.stroke();
}

export interface TargetText {
  // Where the target leads.
  title: string;
  // What it is.
  caption: string;
}

type Anchor = Pick<PlanetFrame, 'x' | 'y' | 'radius'>;

// Length of the underline that carries the text.
const LEADER = 92;

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// Names where each target leads. Returns the area that should also be clickable.
export function drawTargetLabel(
  context: CanvasRenderingContext2D,
  text: TargetText,
  { x, y, radius }: Anchor,
  options: {
    highlighted: boolean;
    alpha: number;
    viewport: { width: number; height: number };
    star: { x: number; y: number };
    time: number;
    // How far the leader runs before it turns, for a target with something around it.
    clearance?: number;
    // Areas the label moves to another corner to stay out of.
    avoid?: readonly Box[];
  },
): Box {
  const { highlighted, alpha, viewport, star, time, clearance, avoid = [] } = options;
  const color = highlighted ? HUD : INK;
  const reach = clearance ?? radius * 1.5 + 14;
  // Labels point away from the star to stay clear of it, unless that would leave the screen.
  // The star's own label goes up and to the left.
  let side = x <= star.x ? -1 : 1;
  if (x + side * (reach + 100) > viewport.width || x + side * (reach + 100) < 0) side = -side;
  const below = y > star.y && y + reach + 48 < viewport.height;
  const corner = (side: number, below: boolean) => {
    const elbowX = x + side * reach;
    const elbowY = y + (below ? reach : -reach);
    const endX = elbowX + side * LEADER;
    const box: Box = {
      left: Math.min(elbowX, endX),
      right: Math.max(elbowX, endX),
      top: elbowY - 27,
      bottom: elbowY + 20,
    };
    return { side, below, elbowX, elbowY, endX, box };
  };
  const preferred = corner(side, below);
  const isClear = ({ box }: typeof preferred) =>
    box.left >= 0 && box.right <= viewport.width && !avoid.some((other) => overlaps(box, other));
  const placed =
    [preferred, corner(-side, below), corner(side, !below), corner(-side, !below)].find(isClear) ??
    preferred;
  const { elbowX, elbowY, endX, box } = placed;
  side = placed.side;
  const lift = placed.below ? 1 : -1;

  context.strokeStyle = `rgba(${color},${(highlighted ? 0.85 : 0.38) * alpha})`;
  context.lineWidth = 0.8;
  context.beginPath();
  context.moveTo(x + side * radius * 1.05, y + lift * radius * 1.05);
  context.lineTo(elbowX, elbowY);
  context.lineTo(endX, elbowY);
  context.stroke();
  context.fillStyle = `rgba(${color},${alpha})`;
  context.fillRect(endX - 1.5, elbowY - 1.5, 3, 3);

  if (highlighted) {
    // Two arcs circling the target under the pointer.
    context.strokeStyle = `rgba(${HUD},${0.85 * alpha})`;
    context.lineWidth = 1.2;
    const ring = radius * 2 + 5;
    for (const offset of [0, Math.PI]) {
      arc(context, x, y, ring, time * 1.2 + offset, time * 1.2 + offset + 1.2);
    }
  }

  context.textAlign = side > 0 ? 'left' : 'right';
  context.fillStyle = `rgba(${color},${(highlighted ? 1 : 0.88) * alpha})`;
  context.font = `600 17px ${SERIF}`;
  context.letterSpacing = '4px';
  // Right-aligned text would end on its trailing spacing, a gap short of the leader.
  context.fillText(text.title, elbowX + side * 2 + (side > 0 ? 0 : 4), elbowY - 7);
  context.letterSpacing = '0px';
  context.fillStyle = `rgba(${color},${(highlighted ? 0.85 : 0.55) * alpha})`;
  context.font = `300 10px ${MONO}`;
  context.fillText(text.caption, elbowX + side * 2, elbowY + 14);
  context.textAlign = 'start';

  return box;
}

// The lock-on instrument around a selected target, with a leader line to the dashboard.
export function drawTargetLock(
  context: CanvasRenderingContext2D,
  lock: { code: string; reading: string },
  { x, y, radius }: Anchor,
  time: number,
  progress: number,
  // Null when there is no room beside the planet, as with the bottom sheet.
  linkX: number | null,
  compact: boolean,
): void {
  // The rings close in on the planet as the lock completes.
  const base = radius * (2.2 + (1 - progress) * 1.4);
  const color = (alpha: number) => `rgba(${HUD},${alpha * progress})`;

  context.lineWidth = 0.7;
  context.strokeStyle = color(0.22);
  arc(context, x, y, base, 0, TAU);

  // Bearing ticks.
  context.strokeStyle = color(0.5);
  context.beginPath();
  for (let degrees = 0; degrees < 360; degrees += 3) {
    const angle = (degrees / 360) * TAU + time * 0.03;
    const reach = degrees % 15 === 0 ? 7 : 3;
    context.moveTo(x + Math.cos(angle) * base, y + Math.sin(angle) * base);
    context.lineTo(x + Math.cos(angle) * (base + reach), y + Math.sin(angle) * (base + reach));
  }
  context.stroke();

  context.lineWidth = 2;
  context.strokeStyle = color(0.9);
  for (let i = 0; i < 3; i++) {
    const from = (i / 3) * TAU + time * 0.28;
    arc(context, x, y, base + 12, from, from + 0.55);
  }
  context.lineWidth = 0.8;
  context.strokeStyle = color(0.4);
  context.setLineDash([2, 6]);
  arc(context, x, y, base - 7, -time * 0.2, TAU - time * 0.2);
  context.setLineDash([]);

  // Cardinal markers pointing inward.
  context.fillStyle = color(0.95);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * TAU;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tip = base - 1;
    const tail = base + 9;
    context.beginPath();
    context.moveTo(x + cos * tip, y + sin * tip);
    context.lineTo(x + cos * tail - sin * 4, y + sin * tail + cos * 4);
    context.lineTo(x + cos * tail + sin * 4, y + sin * tail - cos * 4);
    context.fill();
  }

  const reach = base + 20;
  context.font = `300 10px ${MONO}`;
  context.textAlign = 'center';
  context.fillStyle = color(0.95);
  context.fillText(`${lock.code} · LOCK ${Math.round(progress * 100)}%`, x, y - reach);
  if (!compact) {
    const bearing = String(Math.round((time * 4) % 360)).padStart(3, '0');
    context.fillStyle = color(0.65);
    context.fillText(`BRG ${bearing}° · ${lock.reading}`, x, y + reach + 8);
  }
  context.textAlign = 'start';

  if (linkX === null || linkX - 12 <= x + base + 22) return;
  context.strokeStyle = color(0.5);
  context.lineWidth = 0.8;
  context.beginPath();
  context.moveTo(x + base + 22, y);
  context.lineTo(linkX - 12, y);
  context.stroke();
  context.fillRect(linkX - 14, y - 2, 4, 4);
  context.fillRect(x + base + 21, y - 1.5, 3, 3);
}
