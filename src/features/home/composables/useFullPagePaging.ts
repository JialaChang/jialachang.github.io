import { ref } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import { useTimers } from '@/composables/useTimers';

// Matches the wrapper transition, so one gesture cannot skip several pages.
const PAGE_COOLDOWN_MS = 1200;
const SWIPE_THRESHOLD_PX = 50;

export function useFullPagePaging(totalPages: number) {
  const currentPage = ref(0);
  const timers = useTimers();
  let isScrolling = false;
  let touchStartY = 0;

  function goToPage(direction: 1 | -1): void {
    const next = currentPage.value + direction;
    if (isScrolling || next < 0 || next >= totalPages) return;

    currentPage.value = next;
    isScrolling = true;
    timers.setTimeout(() => (isScrolling = false), PAGE_COOLDOWN_MS);
  }

  useWindowEvent(
    'wheel',
    (event) => {
      event.preventDefault();
      goToPage(event.deltaY > 0 ? 1 : -1);
    },
    { passive: false },
  );

  // The page sets `touch-action: none`, so swipes have to be handled by hand.
  useWindowEvent(
    'touchstart',
    (event) => {
      touchStartY = event.touches[0]?.clientY ?? 0;
    },
    { passive: true },
  );
  useWindowEvent('touchmove', (event) => event.preventDefault(), { passive: false });
  useWindowEvent(
    'touchend',
    (event) => {
      const touch = event.changedTouches[0];
      if (!touch) return;
      const deltaY = touchStartY - touch.clientY;
      if (Math.abs(deltaY) >= SWIPE_THRESHOLD_PX) goToPage(deltaY > 0 ? 1 : -1);
    },
    { passive: true },
  );

  return { currentPage };
}
