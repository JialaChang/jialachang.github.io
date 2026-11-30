import { OUTER } from '../system/dysonSwarm';
import { orbitAngle, orbitPoint, PLANETS } from '../system/starSystem';
import { GATE, targetInfo, type TargetId } from '../system/targets';
import {
  focusAnchor,
  focusRadius,
  isInView,
  isNarrow,
  systemLayout,
  type SystemLayout,
  type Viewport,
} from '../system/viewport';
import { Background, type SkyLayers } from './background';
import { drawEnergyLink, drawJumpGate, gateReach } from './jumpGate';
import { MEGASTRUCTURES, type Layer } from './megastructures';
import { drawPlainPlanet } from './plainPlanet';
import { createAsteroids, drawAsteroids, drawBearingScale, drawOrbit } from './orbits';
import { PlanetLayer } from './gl/PlanetLayer';
import { drawTargetLabel, drawTargetLock, type Box } from './overlays';
import type { PlanetFrame } from './planetFrame';
import { PrimaryStar, type StarFrame } from './primaryStar';
import { TextSprites } from './textSprites';

const CAMERA_RATE = 2.8;
const POINTER_RATE = 2.5;
const HALT_RATE = 3;
const MIN_HIT_RADIUS = 22;
// Shift of the system, in pixels per viewport of pointer travel. It is what the visitor looks
// at, so it barely moves while the sky behind it slides further.
const SYSTEM_PARALLAX = 20;
// The swarm's size on screen when the star is selected, in focus radii.
const STAR_FILL = 1.6;

export interface FrameInput {
  // Seconds since the previous frame.
  delta: number;
  // False under reduced motion: nothing moves and the camera jumps straight to its target.
  animate: boolean;
  focus: TargetId | null;
  highlighted: TargetId | null;
  // Pointer offset from the centre, as a fraction of the viewport.
  pointer: { x: number; y: number };
  // Left edge of the dashboard, where the leader line ends.
  linkX: number | null;
  // Areas covered by the page's own text, which labels keep clear of.
  reserved: readonly Box[];
}

export interface Layers {
  sky: SkyLayers;
  // Orbits, the star and the far side of every structure.
  far: CanvasRenderingContext2D;
  // The near side of every structure, labels and the target lock.
  near: CanvasRenderingContext2D;
  planets: HTMLCanvasElement;
}

const contains = (box: Box | null | undefined, x: number, y: number) =>
  !!box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

export class SystemRenderer {
  private viewport: Viewport = { width: 0, height: 0 };
  private layout: SystemLayout = systemLayout(this.viewport);
  private time = 0;
  private orbitTime = 0;
  // Orbits ease to a halt under the pointer, so a planet cannot slip away from a click.
  private pace = 1;
  // zoom is stored as a logarithm so that easing it feels uniform at every magnification.
  private camera = { x: 0, y: 0, logZoom: 0, anchorX: 0, anchorY: 0 };
  private focusAmount = 0;
  // Outlives `focus`, so a deselected planet does not blink while the view zooms out.
  private lastFocus: TargetId | null = null;
  private readonly pointer = { x: 0, y: 0 };
  private readonly background: Background;
  // Follows the pointer like the sky does, but holds still while a target is under it.
  private readonly systemPointer = { x: 0, y: 0 };
  private readonly star = new PrimaryStar();
  private readonly asteroids = createAsteroids();
  private planetFrames: PlanetFrame[] = [];
  private readonly texts = new TextSprites();
  private gate = { x: 0, y: 0, radius: 0 };
  private starBody = { x: 0, y: 0, radius: 0 };
  private labels = new Map<TargetId, Box>();
  private readonly planetLayer: PlanetLayer | null;

  constructor(
    private readonly layers: Layers,
    onRestore: () => void,
  ) {
    this.background = new Background(layers.sky);
    this.planetLayer = PlanetLayer.create(layers.planets, onRestore);
  }

  resize(viewport: Viewport, pixelRatio: number): void {
    const isFirst = this.viewport.width === 0;
    this.viewport = viewport;
    this.texts.resize(pixelRatio);
    this.layout = systemLayout(viewport);
    for (const context of [this.layers.far, this.layers.near]) {
      context.canvas.width = viewport.width * pixelRatio;
      context.canvas.height = viewport.height * pixelRatio;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }
    this.planetLayer?.resize(viewport.width, viewport.height, pixelRatio);
    this.background.resize(viewport, pixelRatio);
    if (isFirst) [this.camera.anchorX, this.camera.anchorY] = this.layout.anchor;
  }

  // The target under a point, whether on its body or on its label.
  targetAt(x: number, y: number): TargetId | null {
    const planet = this.planetFrames.findIndex((frame, index) => {
      const reach = Math.max(MIN_HIT_RADIUS, frame.radius * 1.8);
      return Math.hypot(x - frame.x, y - frame.y) < reach || contains(this.labels.get(index), x, y);
    });
    if (planet !== -1) return planet;
    const { gate, starBody } = this;
    const onGate = Math.hypot(x - gate.x, y - gate.y) < Math.max(MIN_HIT_RADIUS, gate.radius * 1.5);
    if (onGate || contains(this.labels.get('gate'), x, y)) return 'gate';
    // Tested last, so a planet crossing in front of the star wins.
    const reach = Math.max(MIN_HIT_RADIUS, starBody.radius * 2.5);
    const onStar = Math.hypot(x - starBody.x, y - starBody.y) < reach;
    return onStar || contains(this.labels.get('star'), x, y) ? 'star' : null;
  }

  // True while another frame is needed even if nothing moves.
  get isPreparing(): boolean {
    return this.planetLayer?.isPreparing ?? false;
  }

  // Repaints cached text, for when a web font arrives after it was first drawn.
  refreshText(): void {
    this.texts.clear();
  }

  dispose(): void {
    this.planetLayer?.dispose();
  }

  render({ delta, animate, focus, highlighted, pointer, linkX, reserved }: FrameInput): void {
    const { viewport, camera, layout } = this;
    const { far, near } = this.layers;
    const { scale, tilt } = layout;
    if (animate) {
      this.time += delta;
      const halting = highlighted !== null;
      this.pace += ((halting ? 0 : 1) - this.pace) * (1 - Math.exp(-delta * HALT_RATE));
      // A selected planet also holds still for inspection.
      this.orbitTime += delta * (halting ? 0 : this.pace) * (1 - this.focusAmount);
      const follow = 1 - Math.exp(-delta * POINTER_RATE);
      this.pointer.x += (pointer.x - this.pointer.x) * follow;
      this.pointer.y += (pointer.y - this.pointer.y) * follow;
      // Easing with the same pace as the orbits keeps the hovered target from sliding away.
      this.systemPointer.x += (pointer.x - this.systemPointer.x) * follow * this.pace;
      this.systemPointer.y += (pointer.y - this.systemPointer.y) * follow * this.pace;
    }
    if (focus !== null) this.lastFocus = focus;

    const orbits = PLANETS.map((planet) => {
      const radius = scale * planet.orbitAu * 0.93;
      const angle = orbitAngle(planet, this.orbitTime);
      return { radius, angle, position: orbitPoint(radius, angle, tilt) };
    });

    const gatePosition = orbitPoint(scale * GATE.distance, GATE.angle, tilt);
    // The star is the origin, which is also where the overview looks.
    let target: [number, number] = [0, 0];
    if (focus === 'gate') target = gatePosition;
    else if (typeof focus === 'number') target = orbits[focus]!.position;
    this.moveCamera(focus, target, animate ? 1 - Math.exp(-delta * CAMERA_RATE) : 1);

    const zoom = Math.exp(camera.logZoom);
    // A locked target holds still, so it stays aligned with the dashboard.
    const shift = SYSTEM_PARALLAX * (1 - this.focusAmount);
    const originX = camera.anchorX - this.systemPointer.x * shift;
    const originY = camera.anchorY - this.systemPointer.y * shift * 0.7;
    const toScreen = ([x, y]: [number, number]): [number, number] => [
      originX + (x - camera.x) * zoom,
      originY + (y - camera.y) * zoom,
    ];
    const othersAlpha = 1 - this.focusAmount * 0.92;
    const [starX, starY] = toScreen([0, 0]);
    const plane = { x: starX, y: starY, tilt };

    const alphaOf = (target: TargetId) => (target === this.lastFocus ? 1 : othersAlpha);

    far.clearRect(0, 0, viewport.width, viewport.height);
    near.clearRect(0, 0, viewport.width, viewport.height);
    this.background.draw(this.time, zoom, this.pointer);

    drawBearingScale(far, plane, scale, zoom, 1 - this.focusAmount, this.texts.write);
    drawAsteroids(far, plane, this.asteroids, {
      scale,
      zoom,
      time: this.orbitTime,
      alpha: othersAlpha,
      viewport,
    });
    orbits.forEach(({ radius, angle }, index) => {
      drawOrbit(far, plane, {
        radius: radius * zoom,
        angle,
        highlighted: highlighted === index,
        alpha: index === this.lastFocus ? 1 - this.focusAmount * 0.75 : othersAlpha,
        viewport,
      });
    });

    const [gateX, gateY] = toScreen(gatePosition);
    const gate = { x: gateX, y: gateY, zoom, scale, time: this.time, starX, starY };
    // Two thirds of the half-height, so labels and the lock ring fit round the ellipse.
    this.gate = { x: gateX, y: gateY, radius: (scale * GATE.size * zoom) / 1.5 };
    far.globalAlpha = alphaOf('gate');
    drawEnergyLink(far, gate);
    if (isInView(viewport, gateX, gateY, gateReach(gate))) drawJumpGate(far, gate);
    far.globalAlpha = 1;

    this.planetFrames = PLANETS.map((planet, index) => {
      const [x, y] = toScreen(orbits[index]!.position);
      return {
        x,
        y,
        radius: planet.radius * layout.planetScale * zoom,
        light: Math.atan2(starY - y, starX - x),
        // Planets on the near side of the orbit are lit more from behind.
        lightDepth: 0.35 - 0.3 * Math.sin(orbits[index]!.angle),
        time: this.time,
      };
    });
    // Positive angles are on the near side of the orbit, in front of the star.
    const isFront = (index: number) => Math.sin(orbits[index]!.angle) > 0;
    const visible = PLANETS.map((_, index) => index)
      .filter((index) => {
        const { x, y, radius } = this.planetFrames[index]!;
        // Generous enough to include the megastructures around the disc.
        return isInView(viewport, x, y, radius * 5);
      })
      .sort((a, b) => Math.sin(orbits[a]!.angle) - Math.sin(orbits[b]!.angle));
    const drawStructures = (context: CanvasRenderingContext2D, indices: number[], layer: Layer) => {
      for (const index of indices) {
        context.globalAlpha = alphaOf(index);
        MEGASTRUCTURES[PLANETS[index]!.kind](context, this.planetFrames[index]!, layer);
      }
      context.globalAlpha = 1;
    };

    const star = { x: starX, y: starY, zoom, scale, time: this.time };
    drawStructures(
      far,
      visible.filter((index) => !isFront(index)),
      'back',
    );
    const starRadius = this.star.radius(star);
    this.starBody = { x: starX, y: starY, radius: starRadius };
    // Planet and gate close-ups usually leave the star and its swarm far off screen.
    if (isInView(viewport, starX, starY, this.star.reach(star))) {
      far.globalAlpha = alphaOf('star');
      this.star.drawCollectors(far, star, false);
      this.star.drawBody(far, star);
      this.star.drawCollectors(far, star, true);
      far.globalAlpha = 1;
    }
    drawStructures(far, visible.filter(isFront), 'back');

    const draws = visible.map((index) => ({
      planet: PLANETS[index]!,
      frame: this.planetFrames[index]!,
      alpha: alphaOf(index),
    }));
    // Plain discs stand in until the shaders are ready, or for good without WebGL 2.
    if (!this.planetLayer?.draw(draws)) for (const draw of draws) drawPlainPlanet(far, draw);

    drawStructures(near, visible, 'front');

    // Labels go on top of every body so none of them is hidden.
    this.drawLabels(highlighted, focus, star, reserved);

    if (focus !== null && this.focusAmount > 0.05) {
      drawTargetLock(
        near,
        { code: targetInfo(focus).code, reading: targetInfo(focus).reading },
        this.lockAnchor(focus, star),
        this.time,
        this.focusAmount,
        isNarrow(viewport) ? null : linkX,
        isNarrow(viewport),
      );
    }
  }

  // The circle the lock-on instrument closes around.
  private lockAnchor(target: TargetId, star: StarFrame) {
    if (target === 'gate') return this.gate;
    if (target !== 'star') return this.planetFrames[target]!;
    // The star is locked together with its swarm.
    return { x: star.x, y: star.y, radius: this.swarmReach(star) / STAR_FILL };
  }

  private swarmReach({ scale, zoom }: StarFrame): number {
    return scale * OUTER * zoom ** 0.6;
  }

  private drawLabels(
    highlighted: TargetId | null,
    focus: TargetId | null,
    star: StarFrame,
    reserved: readonly Box[],
  ): void {
    this.labels.clear();
    const alpha = 1 - this.focusAmount;
    if (alpha <= 0.02) return;
    const discs = this.planetFrames.map(({ x, y, radius }) => ({
      left: x - radius,
      right: x + radius,
      top: y - radius,
      bottom: y + radius,
    }));
    const draw = (id: TargetId, anchor: typeof this.gate, clearance?: number) => {
      const { name, caption } = targetInfo(id);
      // Each label keeps clear of the title, the planets and the labels placed before it.
      const avoid = [
        ...reserved,
        ...discs.filter((_, index) => index !== id),
        ...this.labels.values(),
      ];
      const box = drawTargetLabel(this.layers.near, { title: name, caption }, anchor, {
        highlighted: highlighted === id && focus === null,
        alpha,
        viewport: this.viewport,
        star,
        time: this.time,
        write: this.texts.write,
        clearance,
        avoid,
      });
      this.labels.set(id, box);
    };

    PLANETS.forEach((_, index) => draw(index, this.planetFrames[index]!));
    draw('gate', this.gate);
    // The star's label comes last: its leader runs out past the swarm, to whichever corner
    // is free of the other names and planets.
    draw('star', this.starBody, this.swarmReach(star) * 0.78);
  }

  private moveCamera(focus: TargetId | null, target: [number, number], ease: number): void {
    const { camera, viewport, layout } = this;
    const [anchorX, anchorY] = focus === null ? layout.anchor : focusAnchor(viewport);
    let zoom = 1;
    if (focus === 'gate') zoom = (focusRadius(viewport) * 1.5) / (layout.scale * GATE.size);
    else if (focus === 'star') {
      // The star and swarm grow more slowly than distances do, hence the root.
      zoom = ((focusRadius(viewport) * STAR_FILL) / (layout.scale * OUTER)) ** (1 / 0.6);
    } else if (focus !== null) {
      zoom = focusRadius(viewport) / (PLANETS[focus]!.radius * layout.planetScale);
    }

    camera.x += (target[0] - camera.x) * ease;
    camera.y += (target[1] - camera.y) * ease;
    camera.logZoom += (Math.log(zoom) - camera.logZoom) * ease;
    camera.anchorX += (anchorX - camera.anchorX) * ease;
    camera.anchorY += (anchorY - camera.anchorY) * ease;
    this.focusAmount += ((focus === null ? 0 : 1) - this.focusAmount) * ease;
  }
}
