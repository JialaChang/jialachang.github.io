import { createRandom, type Random } from '@/math/random';

export interface Star {
  x: number;
  y: number;
  // 0 is barely visible, 1 is the brightest.
  brightness: number;
  // "r,g,b", ready to be dropped into an rgba() string.
  color: string;
  phase: number;
  speed: number;
}

// Stars extend past the viewport so parallax never exposes an edge.
export const SKY_MARGIN = 60;
const MAX_STARS = 2600;
const AREA_PER_STAR = 700;

// Share of each colour temperature, from blue-white to orange.
const TEMPERATURES: readonly (readonly [number, string])[] = [
  [0.05, '165,188,255'],
  [0.15, '200,214,255'],
  [0.42, '246,246,255'],
  [0.22, '255,240,222'],
  [0.11, '255,212,168'],
  [0.05, '255,186,128'],
];

function pickColor(random: Random): string {
  let remaining = random();
  for (const [share, color] of TEMPERATURES) {
    remaining -= share;
    if (remaining <= 0) return color;
  }
  return '246,246,255';
}

export function generateStars(width: number, height: number, seed = 1218): Star[] {
  const random = createRandom(seed);
  const spanX = width + SKY_MARGIN * 2;
  const spanY = height + SKY_MARGIN * 2;
  const count = Math.min(MAX_STARS, Math.round((spanX * spanY) / AREA_PER_STAR));

  return Array.from({ length: count }, () => ({
    x: random() * spanX - SKY_MARGIN,
    y: random() * spanY - SKY_MARGIN,
    // A steep power law: almost every star is faint and only a handful are bright.
    brightness: random() ** 9,
    color: pickColor(random),
    phase: random() * Math.PI * 2,
    speed: 0.5 + random() * 1.4,
  }));
}
