import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue';
import { useFrameThrottle } from '@/composables/useFrameThrottle';
import { useWindowEvent } from '@/composables/useWindowEvent';
import type { Box } from '../rendering/overlays';
import { SystemRenderer } from '../rendering/SystemRenderer';
import { ResolutionGovernor } from '../system/resolution';
import type { TargetId } from '../system/targets';
import { useParallax } from './useParallax';

// Longer gaps, such as after a background tab, would make the camera jump.
const MAX_FRAME_SECONDS = 0.05;

export interface StarSystemOptions {
  focus: () => TargetId | null;
  highlighted: () => TargetId | null;
  linkX: () => number | null;
  reserved: () => Box[];
}

type CanvasRef = Readonly<Ref<HTMLCanvasElement | null>>;

export function useStarSystem(
  canvases: {
    deep: CanvasRef;
    bright: CanvasRef;
    far: CanvasRef;
    planets: CanvasRef;
    near: CanvasRef;
  },
  options: StarSystemOptions,
) {
  const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hovered = ref<TargetId | null>(null);
  const { offset } = useParallax();
  const resolution = new ResolutionGovernor();
  let renderer: SystemRenderer | null = null;
  let frame: number | null = null;
  let previous = 0;

  function draw(now: number): void {
    frame = null;
    if (!renderer) return;
    const interval = now - previous;
    previous = now;
    // Only a running loop measures drawing speed. Resizing clears the canvases, so it has to
    // come before this frame is drawn.
    if (animate && !renderer.isPreparing && resolution.sample(interval, window.devicePixelRatio)) {
      resize();
    }
    const delta = Math.min(MAX_FRAME_SECONDS, interval / 1000);
    const focus = options.focus();
    renderer.render({
      delta,
      animate,
      focus,
      highlighted: (focus === null ? hovered.value : null) ?? options.highlighted(),
      pointer: {
        x: offset.value.x / window.innerWidth,
        y: offset.value.y / window.innerHeight,
      },
      linkX: options.linkX(),
      reserved: options.reserved(),
    });
    if (animate || renderer.isPreparing) requestDraw();
  }

  // With reduced motion there is no loop, so every change has to ask for a frame.
  function requestDraw(): void {
    if (renderer && frame === null) frame = requestAnimationFrame(draw);
  }

  function resize(): void {
    const element = canvases.far.value;
    if (!element || !renderer) return;
    renderer.resize(
      { width: element.clientWidth, height: element.clientHeight },
      resolution.pixelRatio(window.devicePixelRatio),
    );
    requestDraw();
  }

  function repaintText(): void {
    renderer?.refreshText();
    requestDraw();
  }

  function targetAt(event: MouseEvent): TargetId | null {
    return renderer?.targetAt(event.offsetX, event.offsetY) ?? null;
  }

  onMounted(() => {
    const far = canvases.far.value?.getContext('2d');
    const near = canvases.near.value?.getContext('2d');
    const planets = canvases.planets.value;
    const deep = canvases.deep.value;
    const bright = canvases.bright.value?.getContext('2d');
    if (!far || !near || !planets || !deep || !bright) return;
    renderer = new SystemRenderer({ sky: { deep, bright }, far, near, planets }, requestDraw);
    previous = performance.now();
    resize();
    // Canvas text does not repaint by itself once the web fonts arrive.
    document.fonts.addEventListener('loadingdone', repaintText);
    void document.fonts.ready.then(repaintText);
  });

  onUnmounted(() => {
    document.fonts.removeEventListener('loadingdone', repaintText);
    renderer?.dispose();
    renderer = null;
    if (frame !== null) cancelAnimationFrame(frame);
  });

  watch([options.focus, options.highlighted, hovered], requestDraw, { flush: 'post' });
  useWindowEvent('resize', useFrameThrottle(resize));

  return { hovered, targetAt };
}
