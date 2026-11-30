import { artificialSunLamps } from '../../system/artificialSuns';
import { RINGS } from '../../system/rings';
import type { Planet, PlanetKind } from '../../system/starSystem';
import type { PlanetFrame } from '../planetFrame';
import { createProgram, type Program } from './program';
import FULLSCREEN_VERTEX from './shaders/fullscreen.vert.glsl?raw';
import PLANET_FRAGMENT from './shaders/planet.frag.glsl?raw';
import PLANET_VERTEX from './shaders/planet.vert.glsl?raw';
import SURFACE_FRAGMENT from './shaders/surface.frag.glsl?raw';

// Quad half-size in planet radii, large enough for the atmosphere halo.
const REACH = 1.25;
const AIR_DENSITY: Record<PlanetKind, number> = { ocean: 1, desert: 0.75, rust: 0.45 };
// Surface map layers, matching `uLayer` in the surface shader.
const GROUND_LAYER: Record<PlanetKind, number> = { ocean: 0, desert: 2, rust: 3 };
const CLOUD_LAYER = 1;

interface Resources {
  planet: Program;
  // Null once every surface map has been painted.
  painter: Program | null;
  waiting: number[];
  maps: Map<number, WebGLTexture>;
}

export interface PlanetDraw {
  planet: Planet;
  frame: PlanetFrame;
  alpha: number;
}

// Draws the planets on their own transparent canvas, straight from the GPU.
export class PlanetLayer {
  private resources: Resources | null = null;
  private isPrepared = false;
  private pixelRatio = 1;
  private size = { width: 0, height: 0 };
  private readonly events = new AbortController();

  private constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly textureWidth: number,
    onRestore: () => void,
  ) {
    this.resources = this.build();
    const { signal } = this.events;
    const canvas = gl.canvas as HTMLCanvasElement;
    // Preventing the default is what allows the browser to give the context back.
    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        this.resources = null;
        this.isPrepared = false;
      },
      { signal },
    );
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        this.resources = this.build();
        onRestore();
      },
      { signal },
    );
  }

  // Returns null where WebGL 2 is unavailable, so the caller can draw a plain substitute.
  static create(canvas: HTMLCanvasElement, onRestore: () => void): PlanetLayer | null {
    const gl = canvas.getContext('webgl2', { antialias: false });
    // A context can arrive already lost, for instance after the browser's GPU process crashed.
    if (!gl || gl.isContextLost()) return null;
    // Phones get smaller maps to save graphics memory.
    const wanted = window.innerWidth < 720 ? 1024 : 2048;
    const width = Math.min(wanted, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    return new PlanetLayer(gl, width, onRestore);
  }

  // True while the shaders or surface maps are still being prepared.
  get isPreparing(): boolean {
    return this.resources !== null && (this.resources.painter !== null || !this.isPrepared);
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.pixelRatio = pixelRatio;
    this.size = { width: width * pixelRatio, height: height * pixelRatio };
  }

  // Planets are drawn in the order given, so pass the farthest first.
  // Returns false when nothing could be drawn yet, or at all.
  draw(planets: readonly PlanetDraw[]): boolean {
    const { gl, resources, pixelRatio } = this;
    const usable = resources !== null && !gl.isContextLost() && this.prepare(resources);
    // A canvas without a working context can paint solid white over the layers beneath it.
    (gl.canvas as HTMLCanvasElement).style.visibility = usable ? '' : 'hidden';
    if (!usable) return false;
    // Resizing a WebGL canvas waits for queued GPU work, so it is left until the shaders
    // have built; done any earlier it would stall the page for as long as they take.
    const { width, height } = this.size;
    if (gl.canvas.width !== width) gl.canvas.width = width;
    if (gl.canvas.height !== height) gl.canvas.height = height;
    const { program, uniform } = resources.planet;

    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(program);
    gl.uniform2f(uniform('uResolution'), gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(uniform('uReach'), REACH);
    gl.uniform1i(uniform('uGround'), 0);
    gl.uniform1i(uniform('uClouds'), 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, resources.maps.get(CLOUD_LAYER)!);
    gl.activeTexture(gl.TEXTURE0);

    for (const { planet, frame, alpha } of planets) {
      const { x, y, radius, light, lightDepth, time } = frame;
      const flat = Math.sqrt(1 - lightDepth * lightDepth);
      const [red = 0, green = 0, blue = 0] = planet.atmosphereColor.split(',').map(Number);
      const ring = RINGS[planet.kind];

      gl.bindTexture(gl.TEXTURE_2D, resources.maps.get(GROUND_LAYER[planet.kind])!);
      gl.uniform2f(uniform('uCenter'), x * pixelRatio, y * pixelRatio);
      gl.uniform1f(uniform('uRadius'), radius * pixelRatio);
      gl.uniform1f(uniform('uAlpha'), alpha);
      gl.uniform1f(uniform('uTurn'), (time * planet.spin) % 1);
      gl.uniform3f(uniform('uLight'), Math.cos(light) * flat, Math.sin(light) * flat, lightDepth);
      gl.uniform3f(uniform('uAtmosphere'), red / 255, green / 255, blue / 255);
      gl.uniform1f(uniform('uAir'), AIR_DENSITY[planet.kind]);
      gl.uniform1i(uniform('uHasClouds'), planet.kind === 'ocean' ? 1 : 0);
      gl.uniform1i(uniform('uRocky'), planet.kind === 'ocean' ? 0 : 1);
      gl.uniform4f(
        uniform('uRing'),
        ring?.radius ?? 0,
        ring?.width ?? 0,
        ring?.squash ?? 0,
        ring?.tilt ?? 0,
      );
      gl.uniform3f(
        uniform('uSegments'),
        ring?.segments ?? 0,
        ring?.fill ?? 1,
        time * (ring?.turnRate ?? 0),
      );
      const lamps = planet.kind === 'desert' ? artificialSunLamps(time, light, lightDepth) : [];
      gl.uniform1i(uniform('uLampCount'), lamps.length);
      if (lamps.length > 0) gl.uniform3fv(uniform('uLamps'), lamps.flat());
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    return true;
  }

  dispose(): void {
    this.events.abort();
    // Browsers allow only a few live contexts, so release this one with the page.
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.resources = null;
  }

  private build(): Resources {
    const { gl } = this;
    return {
      planet: createProgram(gl, PLANET_VERTEX, PLANET_FRAGMENT),
      painter: createProgram(gl, FULLSCREEN_VERTEX, SURFACE_FRAGMENT),
      waiting: [...Object.values(GROUND_LAYER), CLOUD_LAYER],
      maps: new Map(),
    };
  }

  // Moves preparation along by at most one surface map, so no single frame stalls for long.
  private prepare(resources: Resources): boolean {
    if (this.isPrepared) return true;
    try {
      const { painter, waiting } = resources;
      if (painter) {
        if (!painter.isReady()) return false;
        const layer = waiting.shift()!;
        resources.maps.set(layer, this.paint(painter, layer));
        if (waiting.length === 0) {
          this.gl.deleteProgram(painter.program);
          resources.painter = null;
        }
        return false;
      }
      this.isPrepared = resources.planet.isReady();
      return this.isPrepared;
    } catch (error) {
      console.error(error);
      this.resources = null;
      return false;
    }
  }

  // Renders one surface map on the GPU.
  private paint(painter: Program, layer: number): WebGLTexture {
    const { gl } = this;
    const width = this.textureWidth;
    const height = width / 2;
    const texture = gl.createTexture();
    const framebuffer = gl.createFramebuffer();

    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, width, height);
    gl.useProgram(painter.program);
    gl.uniform1i(painter.uniform('uLayer'), layer);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(framebuffer);

    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }
}
