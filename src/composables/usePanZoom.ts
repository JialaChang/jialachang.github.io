import { onMounted, onUnmounted, ref, type Ref } from 'vue';
import { useFrameThrottle } from './useFrameThrottle';
import { useWindowEvent } from './useWindowEvent';
import {
  clampCamera,
  fitRect,
  interpolate,
  panBy,
  zoomAt,
  type Camera,
  type Point,
  type Rect,
  type Size,
} from '@/math/camera';

// Pointer travel below this counts as a click rather than a drag.
const CLICK_SLOP_PX = 5;
const FIT_PADDING_RATIO = 0.05;
// On a narrow screen the relative maximum would leave the text too small to read.
const MIN_MAX_SCALE = 1.5;
const BUTTON_ZOOM = 1.4;
const KEY_PAN_PX = 80;
const FLIGHT_MS = 500;
const WHEEL_RATE = 0.0015;
// Trackpad pinches arrive as Ctrl+wheel with much smaller deltas.
const PINCH_RATE = 0.01;
const WHEEL_MAX_DELTA = 100;
const WHEEL_LINE_PX = 16;
// How long after the last movement the sheet is redrawn sharp.
const SETTLE_MS = 150;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export interface PanZoomOptions {
  // Relative to the scale that shows the whole sheet.
  minZoom?: number;
  maxZoom?: number;
  // Room around a fitted rect, enough on wide screens to keep it clear of the controls.
  maxFitPadding?: number;
}

export function usePanZoom(
  viewport: Readonly<Ref<HTMLElement | null>>,
  sheet: Readonly<Ref<HTMLElement | null>>,
  sheetSize: Size,
  onTap: (target: Element | null) => void,
  { minZoom = 0.8, maxZoom = 2.5, maxFitPadding = 64 }: PanZoomOptions = {},
) {
  const isDragging = ref(false);
  // The scale relative to showing the whole sheet, in tenths so it seldom changes.
  const zoom = ref(1);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Not reactive: it changes every frame and is written straight to the sheet.
  let camera: Camera = { x: 0, y: 0, scale: 1 };
  let hasMoved = false;
  let flight: number | null = null;

  const pointers = new Map<number, Point>();
  let tapStart: Point | null = null;

  const viewportSize = (): Size => ({
    width: viewport.value?.clientWidth ?? 0,
    height: viewport.value?.clientHeight ?? 0,
  });

  function fitToViewport(rect: Rect): Camera {
    const size = viewportSize();
    const padding = Math.min(maxFitPadding, size.width * FIT_PADDING_RATIO);
    return fitRect(rect, size, padding);
  }

  const wholeSheet = () => fitToViewport({ x: 0, y: 0, ...sheetSize });

  function scaleLimits() {
    const fit = wholeSheet().scale;
    return { min: fit * minZoom, max: Math.max(fit * maxZoom, MIN_MAX_SCALE) };
  }

  let settling: number | undefined;
  const settle = () => sheet.value?.style.removeProperty('will-change');
  onUnmounted(() => window.clearTimeout(settling));

  function render(): void {
    if (!sheet.value) return;
    // While moving, the sheet is its own layer, so the browser slides and scales a picture of
    // it instead of redrawing it every frame.
    sheet.value.style.willChange = 'transform';
    window.clearTimeout(settling);
    settling = window.setTimeout(settle, SETTLE_MS);
    sheet.value.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})`;
    zoom.value = Math.round((camera.scale / wholeSheet().scale) * 10) / 10;
  }

  const scheduleRender = useFrameThrottle(render);

  function stopFlight(): void {
    if (flight !== null) cancelAnimationFrame(flight);
    flight = null;
  }

  // Every direct input goes through here: it interrupts any flight and stays on the sheet.
  function moveTo(next: Camera): void {
    stopFlight();
    hasMoved = true;
    camera = clampCamera(next, viewportSize(), sheetSize);
    scheduleRender();
  }

  function flyTo(target: Camera): void {
    stopFlight();
    const from = camera;
    const to = clampCamera(target, viewportSize(), sheetSize);
    if (reduceMotion.matches) {
      camera = to;
      scheduleRender();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(Math.max((now - start) / FLIGHT_MS, 0), 1);
      camera = interpolate(from, to, easeInOut(t), viewportSize());
      render();
      flight = t < 1 ? requestAnimationFrame(step) : null;
    };
    flight = requestAnimationFrame(step);
  }

  function showAll(): void {
    flyTo(wholeSheet());
    // Back at the overview, a resize may fit the sheet again.
    hasMoved = false;
  }

  function focusRect(rect: Rect): void {
    const size = viewportSize();
    const fitted = fitToViewport(rect);
    const centre = { x: size.width / 2, y: size.height / 2 };
    hasMoved = true;
    flyTo(zoomAt(fitted, 1, centre, scaleLimits()));
  }

  function zoomFromCentre(factor: number): void {
    const size = viewportSize();
    const centre = { x: size.width / 2, y: size.height / 2 };
    hasMoved = true;
    flyTo(zoomAt(camera, factor, centre, scaleLimits()));
  }

  const zoomIn = () => zoomFromCentre(BUTTON_ZOOM);
  const zoomOut = () => zoomFromCentre(1 / BUTTON_ZOOM);

  function localPoint(event: MouseEvent): Point {
    const rect = viewport.value?.getBoundingClientRect();
    return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) };
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !viewport.value) return;
    stopFlight();
    viewport.value.setPointerCapture(event.pointerId);
    const point = localPoint(event);
    pointers.set(event.pointerId, point);
    // A second finger turns the gesture into a pinch, never a tap.
    tapStart = pointers.size === 1 ? point : null;
  }

  function onPointerMove(event: PointerEvent): void {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const point = localPoint(event);
    // The stored position is left behind until the slop is passed, so no travel is lost.
    if (tapStart && distance(point, tapStart) < CLICK_SLOP_PX) return;
    tapStart = null;
    isDragging.value = true;

    const other = Array.from(pointers).find(([id]) => id !== event.pointerId)?.[1];
    pointers.set(event.pointerId, point);

    if (!other) {
      moveTo(panBy(camera, point.x - previous.x, point.y - previous.y));
      return;
    }
    if (pointers.size > 2) return;
    const before = midpoint(previous, other);
    const after = midpoint(point, other);
    const spread = distance(previous, other);
    const factor = spread > 0 ? distance(point, other) / spread : 1;
    const panned = panBy(camera, after.x - before.x, after.y - before.y);
    moveTo(zoomAt(panned, factor, after, scaleLimits()));
  }

  function onPointerEnd(event: PointerEvent): void {
    if (!pointers.delete(event.pointerId) || pointers.size > 0) return;
    isDragging.value = false;
    if (tapStart && event.type === 'pointerup') {
      // Pointer capture retargets the event, so look up what is really under the pointer.
      onTap(document.elementFromPoint(event.clientX, event.clientY));
    }
    tapStart = null;
  }

  function onWheel(event: WheelEvent): void {
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : WHEEL_LINE_PX;
    const delta = Math.max(-WHEEL_MAX_DELTA, Math.min(WHEEL_MAX_DELTA, event.deltaY * unit));
    const factor = Math.exp(-delta * (event.ctrlKey ? PINCH_RATE : WHEEL_RATE));
    moveTo(zoomAt(camera, factor, localPoint(event), scaleLimits()));
  }

  // Arrow keys move the view, so the sheet slides the opposite way.
  const keyActions: Record<string, () => void> = {
    ArrowLeft: () => moveTo(panBy(camera, KEY_PAN_PX, 0)),
    ArrowRight: () => moveTo(panBy(camera, -KEY_PAN_PX, 0)),
    ArrowUp: () => moveTo(panBy(camera, 0, KEY_PAN_PX)),
    ArrowDown: () => moveTo(panBy(camera, 0, -KEY_PAN_PX)),
    '+': zoomIn,
    '=': zoomIn,
    '-': zoomOut,
    '0': showAll,
  };

  useWindowEvent('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // keep browser shortcuts
    if (event.target instanceof HTMLInputElement) return; // a slider needs its arrow keys
    const action = keyActions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  });

  function showAllNow(): void {
    stopFlight();
    camera = wholeSheet();
    render();
  }

  // Watches the viewport itself: it can change size without the window doing so.
  const resizeObserver = new ResizeObserver(() => {
    if (!hasMoved) {
      showAllNow();
      return;
    }
    const size = viewportSize();
    const centre = { x: size.width / 2, y: size.height / 2 };
    moveTo(zoomAt(camera, 1, centre, scaleLimits()));
  });

  onMounted(() => {
    showAllNow();
    if (viewport.value) resizeObserver.observe(viewport.value);
  });
  onUnmounted(() => {
    resizeObserver.disconnect();
    stopFlight();
  });

  return {
    isDragging,
    zoom,
    onPointerDown,
    onPointerMove,
    onPointerEnd,
    onWheel,
    zoomIn,
    zoomOut,
    showAll,
    focusRect,
  };
}
