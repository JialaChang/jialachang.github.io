import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  LinearSRGBColorSpace,
  Mesh,
  ShaderMaterial,
  Uint32BufferAttribute,
  type Vector2,
  type Vector3,
} from 'three';

// Full width of the ribbon in CSS pixels, including its soft edge.
const WIDTH = 3.6;
const OPACITY = 0.6;
// Every point is two vertices, one for each edge of the ribbon.
const POINT_SIZE = 6;

// Shared by every trail, so one resize reaches them all. In drawing buffer pixels.
export interface TrailViewport {
  resolution: { value: Vector2 };
  pixelRatio: { value: number };
}

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 resolution;
  uniform float pixelRatio;
  uniform float width;
  uniform float count;
  attribute vec3 previous;
  attribute vec3 next;
  varying float vAcross;
  varying float vAge;

  vec2 onScreen(vec4 clip) {
    return clip.xy / max(clip.w, 0.001) * resolution * 0.5;
  }

  void main() {
    mat4 transform = projectionMatrix * modelViewMatrix;
    vec4 clip = transform * vec4(position, 1.0);
    vec2 along = onScreen(transform * vec4(next, 1.0)) - onScreen(transform * vec4(previous, 1.0));
    vec2 direction = length(along) > 0.0001 ? normalize(along) : vec2(1.0, 0.0);

    vAcross = (gl_VertexID % 2 == 0) ? -1.0 : 1.0;
    // 0 at the oldest point, 1 at the star.
    vAge = float(gl_VertexID / 2) / max(count - 1.0, 1.0);
    // The ribbon narrows toward its tail.
    float halfWidth = 0.5 * width * pixelRatio * (0.45 + 0.55 * vAge);
    vec2 offset = vec2(-direction.y, direction.x) * vAcross * halfWidth;
    clip.xy += offset / (resolution * 0.5) * clip.w;
    gl_Position = clip;
  }
`;

// A fine soft line that thins out of sight, like a long exposure of a moving light. Blended
// normally, so crossing trails never flare.
const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 color;
  uniform float opacity;
  varying float vAcross;
  varying float vAge;

  void main() {
    float edge = 1.0 - smoothstep(0.15, 1.0, abs(vAcross));
    gl_FragColor = vec4(color, edge * opacity * pow(vAge, 1.5));
  }
`;

export class Trail {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private count = 0;
  private maxPoints = 0;
  // One spare point at each end, so every point has a neighbour on both sides.
  private vertices = new Float32Array(0);
  private readonly countUniform = { value: 0 };

  constructor(color: number, maxPoints: number, viewport: TrailViewport) {
    const material = new ShaderMaterial({
      uniforms: {
        ...viewport,
        count: this.countUniform,
        width: { value: WIDTH },
        opacity: { value: OPACITY },
        // The shader writes straight to the screen, so the colour is used as authored.
        color: { value: new Color().setHex(color, LinearSRGBColorSpace) },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      // The ribbon turns either face to the camera as the trail bends.
      side: DoubleSide,
    });
    this.mesh = new Mesh(new BufferGeometry(), material);
    // The bounding sphere is never updated, so culling would drop the trail at screen edges.
    this.mesh.frustumCulled = false;
    // Drawn before the stars, so each disc covers the end of its own trail.
    this.mesh.renderOrder = -0.5;
    this.resize(maxPoints);
  }

  get length(): number {
    return this.count;
  }

  // The remembered point at `index`, counting from the oldest.
  pointAt(index: number): [number, number, number] {
    const start = (index + 1) * POINT_SIZE;
    return [this.vertices[start]!, this.vertices[start + 1]!, this.vertices[start + 2]!];
  }

  push({ x, y, z }: Vector3): void {
    if (this.maxPoints < 1) return;
    if (this.count === this.maxPoints) {
      // Full: shift everything left to drop the oldest point.
      this.vertices.copyWithin(POINT_SIZE, 2 * POINT_SIZE, (this.count + 1) * POINT_SIZE);
      this.count--;
    }
    const start = (this.count + 1) * POINT_SIZE;
    const vertices = this.vertices;
    vertices[start] = vertices[start + 3] = x;
    vertices[start + 1] = vertices[start + 4] = y;
    vertices[start + 2] = vertices[start + 5] = z;
    this.count++;
    this.commit();
  }

  resize(maxPoints: number): void {
    const capacity = Math.max(0, Math.floor(maxPoints));
    const kept = Math.min(this.count, capacity);
    // Buffers only ever grow; shrinking just drops the oldest points.
    if (capacity > this.maxPoints && (capacity + 2) * POINT_SIZE > this.vertices.length) {
      const vertices = new Float32Array((capacity + 2) * POINT_SIZE);
      vertices.set(this.vertices.subarray(0, (this.count + 2) * POINT_SIZE));
      this.vertices = vertices;
      this.allocate(capacity);
    }
    if (kept < this.count) {
      this.vertices.copyWithin(
        POINT_SIZE,
        (this.count - kept + 1) * POINT_SIZE,
        (this.count + 1) * POINT_SIZE,
      );
    }
    this.count = kept;
    this.maxPoints = capacity;
    this.commit();
  }

  clear(): void {
    this.count = 0;
    this.commit();
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  // A GPU buffer cannot be resized, so the geometry is rebuilt around the new one.
  private allocate(capacity: number): void {
    const geometry = new BufferGeometry();
    const length = capacity * POINT_SIZE;
    // Three views of one array, each a point apart.
    ['previous', 'position', 'next'].forEach((name, i) => {
      const start = i * POINT_SIZE;
      const view = this.vertices.subarray(start, start + length);
      geometry.setAttribute(name, new BufferAttribute(view, 3));
    });

    const indices = new Uint32Array(Math.max(0, capacity - 1) * 6);
    for (let i = 0; i < capacity - 1; i++) {
      const v = i * 2;
      indices.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], i * 6);
    }
    geometry.setIndex(new Uint32BufferAttribute(indices, 1));

    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
  }

  private commit(): void {
    const { vertices, count } = this;
    if (count > 0) {
      // The spare points repeat the ends.
      vertices.copyWithin(0, POINT_SIZE, 2 * POINT_SIZE);
      vertices.copyWithin((count + 1) * POINT_SIZE, count * POINT_SIZE, (count + 1) * POINT_SIZE);
    }
    const { geometry } = this.mesh;
    for (const name of ['previous', 'position', 'next']) {
      const attribute = geometry.getAttribute(name);
      if (attribute) attribute.needsUpdate = true;
    }
    geometry.setDrawRange(0, Math.max(0, count - 1) * 6);
    this.countUniform.value = count;
  }
}
