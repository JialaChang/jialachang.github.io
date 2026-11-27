import type { PlanetDraw } from './gl/PlanetLayer';

// A shaded disc, so every planet can be seen and clicked without the WebGL layer.
export function drawPlainPlanet(
  context: CanvasRenderingContext2D,
  { planet, frame, alpha }: PlanetDraw,
): void {
  const { x, y, radius, light } = frame;
  const gradient = context.createRadialGradient(
    x + Math.cos(light) * radius * 0.6,
    y + Math.sin(light) * radius * 0.6,
    0,
    x,
    y,
    radius * 1.3,
  );
  gradient.addColorStop(0, `rgb(${planet.atmosphereColor})`);
  gradient.addColorStop(1, 'rgb(8,10,16)');
  context.globalAlpha = alpha;
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
}
