// Gradients are costly to build and fill every frame, so each one is painted once and then
// stamped at whatever size it is needed.

// Glows are soft enough to be scaled far up from this size without showing it.
const GLOW_SIZE = 128;

export function createSprite(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  // Without a 2D context the image stays blank rather than stopping the page.
  if (context) paint(context);
  return canvas;
}

// A square of light fading out from its centre to its edge, through the given colour stops
// (offset from 0 at the centre to 1 at the edge, and any CSS colour).
export function radialGlowSprite(
  size: number,
  stops: readonly (readonly [offset: number, color: string])[],
): HTMLCanvasElement {
  return createSprite(size, size, (context) => {
    const half = size / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  });
}

const glows = new Map<string, HTMLCanvasElement>();

const createGlow = (color: string) =>
  radialGlowSprite(GLOW_SIZE, [
    [0, `rgb(${color})`],
    [1, `rgba(${color},0)`],
  ]);

// A round light that fades from `alpha` at its centre to nothing at `radius`.
export function drawGlow(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  // "r,g,b"
  color: string,
  alpha: number,
): void {
  let sprite = glows.get(color);
  if (!sprite) glows.set(color, (sprite = createGlow(color)));
  const opacity = context.globalAlpha;
  context.globalAlpha = opacity * alpha;
  context.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  context.globalAlpha = opacity;
}
