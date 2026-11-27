import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Line,
  LineBasicMaterial,
  type Vector3,
} from 'three';

// Recolouring walks the whole buffer, so it only runs every few points.
const RECOLOR_EVERY = 10;
// Oldest fraction of the trail that fades out.
const FADE_PORTION = 0.2;

export class Trail {
  readonly line: Line<BufferGeometry, LineBasicMaterial>;
  private readonly color: Color;
  private positions: Float32Array;
  private colors: Float32Array;
  private count = 0;
  private pushesSinceRecolor = 0;

  constructor(
    color: number,
    private maxPoints: number,
  ) {
    this.color = new Color(color);
    this.positions = new Float32Array(maxPoints * 3);
    this.colors = new Float32Array(maxPoints * 3).fill(1);

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new BufferAttribute(this.colors, 3));
    geometry.setDrawRange(0, 0);

    const material = new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 });
    this.line = new Line(geometry, material);
    // The bounding sphere is never updated, so culling would drop the trail at screen edges.
    this.line.frustumCulled = false;
  }

  push(point: Vector3): void {
    this.pushesSinceRecolor++;

    if (this.count < this.maxPoints) {
      point.toArray(this.positions, this.count * 3);
      this.count++;
    } else {
      // Full: shift everything left to drop the oldest point.
      this.positions.copyWithin(0, 3, this.count * 3);
      point.toArray(this.positions, (this.count - 1) * 3);
    }
    this.line.geometry.getAttribute('position').needsUpdate = true;
    this.line.geometry.setDrawRange(0, this.count);

    if (this.pushesSinceRecolor >= RECOLOR_EVERY) {
      this.recolor();
      this.pushesSinceRecolor = 0;
    }
  }

  resize(maxPoints: number): void {
    this.maxPoints = maxPoints;

    if (this.count > maxPoints) {
      this.positions.copyWithin(0, (this.count - maxPoints) * 3, this.count * 3);
      this.count = maxPoints;
    }

    // Buffers only ever grow; shrinking just narrows the draw range.
    if (this.positions.length < maxPoints * 3) {
      const positions = new Float32Array(maxPoints * 3);
      positions.set(this.positions);
      this.positions = positions;

      const colors = new Float32Array(maxPoints * 3).fill(1);
      colors.set(this.colors);
      this.colors = colors;

      // A GPU buffer cannot be resized, so the attributes have to be replaced.
      this.line.geometry.setAttribute('position', new BufferAttribute(this.positions, 3));
      this.line.geometry.setAttribute('color', new BufferAttribute(this.colors, 3));
    }
    this.line.geometry.setDrawRange(0, this.count);
  }

  clear(): void {
    this.count = 0;
    this.pushesSinceRecolor = 0;
    this.line.geometry.setDrawRange(0, 0);
  }

  dispose(): void {
    this.line.geometry.dispose();
    this.line.material.dispose();
  }

  private recolor(): void {
    for (let i = 0; i < this.count; i++) {
      const age = i / (this.count - 1);
      const brightness = age < FADE_PORTION ? 0.1 + 0.9 * (age / FADE_PORTION) : 1;
      this.colors[i * 3] = this.color.r * brightness;
      this.colors[i * 3 + 1] = this.color.g * brightness;
      this.colors[i * 3 + 2] = this.color.b * brightness;
    }
    this.line.geometry.getAttribute('color').needsUpdate = true;
  }
}
