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
  if (context) paint(context);
  return canvas;
}

const glows = new Map<string, HTMLCanvasElement>();

function createGlow(color: string): HTMLCanvasElement {
  return createSprite(GLOW_SIZE, GLOW_SIZE, (context) => {
    const half = GLOW_SIZE / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, `rgb(${color})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  });
}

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
