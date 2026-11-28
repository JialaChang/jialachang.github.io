// Below this width the dashboard becomes a bottom sheet. Keep in step with the CSS media queries.
const NARROW_WIDTH = 720;
// The dashboard and its margin, on screens wide enough to show it beside the planet.
const DASHBOARD_SPACE = 440;

export interface Viewport {
  width: number;
  height: number;
}

export interface SystemLayout {
  // The length every world distance is a multiple of.
  scale: number;
  // Where the star sits in the overview.
  anchor: [number, number];
  // Rotation of the orbital plane on screen.
  tilt: number;
  // Multiplies every planet radius.
  planetScale: number;
}

// True if any part of the square around a circle lies in the viewport.
export function isInView({ width, height }: Viewport, x: number, y: number, radius: number) {
  return x > -radius && x < width + radius && y > -radius && y < height + radius;
}

export function isNarrow({ width }: Viewport): boolean {
  return width < NARROW_WIDTH;
}

export function systemLayout({ width, height }: Viewport): SystemLayout {
  // Tall screens stand the orbits nearly upright, which lets the system be much larger.
  const portrait = height > width * 1.1;
  const scale = portrait
    ? Math.min(width * 0.52, height * 0.27)
    : Math.min(width * 0.29, height * 0.46);
  return {
    scale,
    // Below centre, leaving the top-left corner to the title.
    anchor: portrait ? [width * 0.5, height * 0.58] : [width * 0.52, height * 0.56],
    tilt: portrait ? -1.15 : -0.22,
    planetScale: Math.max(1.35, scale / 170),
  };
}

// Where a selected planet sits: clear of the dashboard.
export function focusAnchor(viewport: Viewport): [number, number] {
  const { width, height } = viewport;
  return isNarrow(viewport)
    ? [width * 0.5, height * 0.24]
    : [Math.min(width * 0.33, (width - DASHBOARD_SPACE) / 2), height * 0.5];
}

// On-screen radius of a selected planet.
export function focusRadius(viewport: Viewport): number {
  const { width, height } = viewport;
  return isNarrow(viewport)
    ? Math.min(width * 0.18, height * 0.095)
    : Math.min(width * 0.12, height * 0.19, (width - DASHBOARD_SPACE) * 0.19);
}
