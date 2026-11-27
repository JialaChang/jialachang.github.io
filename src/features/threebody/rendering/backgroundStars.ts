import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
} from 'three';

const STAR_COUNT = 5000;
const FIELD_SIZE = 2000;
// Keeps stars out of the area where the simulation happens.
const CLEAR_HALF_SIZE = 100;
const SPRITE_SIZE = 128;

// Points render as squares by default; a radial gradient sprite makes them round.
function createSpriteTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas context is unavailable');

  const half = SPRITE_SIZE / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.2, 'rgba(255,255,255,1)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);

  return new CanvasTexture(canvas);
}

function randomPosition(): [number, number, number] {
  const random = () => (Math.random() - 0.5) * FIELD_SIZE;
  let position: [number, number, number];
  do {
    position = [random(), random(), random()];
  } while (position.every((value) => Math.abs(value) < CLEAR_HALF_SIZE));
  return position;
}

export function createBackgroundStars() {
  const positions = Array.from({ length: STAR_COUNT }, randomPosition).flat();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));

  const texture = createSpriteTexture();
  const material = new PointsMaterial({
    color: 0xffffff,
    size: 1.5,
    map: texture,
    sizeAttenuation: true,
    transparent: true,
    // Discards the faint rim of the sprite, which would otherwise occlude stars behind it.
    alphaTest: 0.5,
  });

  return {
    points: new Points(geometry, material),
    dispose(): void {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
