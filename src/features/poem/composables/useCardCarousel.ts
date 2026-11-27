import { nextTick, onMounted, ref, type Ref } from 'vue';
import { useFrameThrottle } from '@/composables/useFrameThrottle';
import { useTimers } from '@/composables/useTimers';
import { useWindowEvent } from '@/composables/useWindowEvent';

const WHEEL_COOLDOWN_MS = 400;
// Filters out the tiny deltas trackpads emit while resting.
const WHEEL_MIN_DELTA = 4;
// Pointer travel below this counts as a click rather than a drag.
const CLICK_SLOP_PX = 5;

export function useCardCarousel(track: Readonly<Ref<HTMLElement | null>>) {
  const isDragging = ref(false);
  const timers = useTimers();
  let isCoolingDown = false;
  let dragStartX = 0;
  let dragStartScroll = 0;

  const cards = (): HTMLElement[] =>
    track.value ? (Array.from(track.value.children) as HTMLElement[]) : [];

  const cardCenter = (card: HTMLElement) => card.offsetLeft + card.offsetWidth / 2;

  function nearestIndex(): number {
    const element = track.value;
    if (!element) return 0;
    const center = element.scrollLeft + element.clientWidth / 2;
    const distances = cards().map((card) => Math.abs(cardCenter(card) - center));
    return distances.indexOf(Math.min(...distances));
  }

  function scrollToCard(index: number): void {
    const list = cards();
    const target = list[Math.max(0, Math.min(list.length - 1, index))];
    target?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  // Fans the cards out by their distance from the centre. Styles are written directly
  // to the elements because this runs on every scroll frame.
  function updateArc(): void {
    const element = track.value;
    if (!element) return;
    const list = cards();
    const center = element.scrollLeft + element.clientWidth / 2;
    // One unit is the pitch between neighbours, which is smaller than a card (they overlap).
    const [first, second] = list;
    const pitch = first && second ? second.offsetLeft - first.offsetLeft : element.clientWidth;

    for (const card of list) {
      const t = (cardCenter(card) - center) / pitch;
      const distance = Math.abs(t);
      const scale = 1 - Math.min(distance * 0.1, 0.3);

      card.style.transform = `translateY(${t * t * 14}px) rotate(${t * 8}deg) scale(${scale})`;
      card.style.opacity = String(1 - Math.min(distance * 0.12, 0.4));
      card.style.zIndex = String(100 - Math.round(distance * 2));
    }
  }

  const onScroll = useFrameThrottle(updateArc);

  function onPointerDown(event: PointerEvent): void {
    // Touch devices already get native scrolling with snap.
    if (event.pointerType !== 'mouse' || !track.value) return;

    isDragging.value = true;
    dragStartX = event.clientX;
    dragStartScroll = track.value.scrollLeft;
    track.value.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent): void {
    if (!isDragging.value || !track.value) return;
    track.value.scrollLeft = dragStartScroll - (event.clientX - dragStartX);
  }

  async function onPointerEnd(event: PointerEvent): Promise<void> {
    if (!isDragging.value) return;
    isDragging.value = false;
    // Scroll snapping must be back on before the smooth scroll starts, or it cancels it.
    await nextTick();

    if (Math.abs(event.clientX - dragStartX) < CLICK_SLOP_PX) {
      const clicked = document.elementFromPoint(event.clientX, event.clientY);
      const index = cards().findIndex((card) => card.contains(clicked));
      if (index !== -1) {
        scrollToCard(index);
        return;
      }
    }
    scrollToCard(nearestIndex());
  }

  useWindowEvent(
    'wheel',
    (event) => {
      if (event.ctrlKey) return; // keep Ctrl+wheel zoom
      event.preventDefault();
      if (isCoolingDown || Math.abs(event.deltaY) < WHEEL_MIN_DELTA) return;

      isCoolingDown = true;
      scrollToCard(nearestIndex() + Math.sign(event.deltaY));
      timers.setTimeout(() => (isCoolingDown = false), WHEEL_COOLDOWN_MS);
    },
    { passive: false },
  );

  useWindowEvent('keydown', (event) => {
    if (event.key === 'ArrowRight') scrollToCard(nearestIndex() + 1);
    if (event.key === 'ArrowLeft') scrollToCard(nearestIndex() - 1);
  });

  useWindowEvent('resize', updateArc);
  onMounted(updateArc);

  return { isDragging, scrollToCard, onScroll, onPointerDown, onPointerMove, onPointerEnd };
}
