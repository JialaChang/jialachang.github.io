import { ref } from 'vue';
import { useStepInput } from '@/composables/useStepInput';

// Matches the wrapper transition.
const PAGE_COOLDOWN_MS = 1200;

export function useFullPagePaging(totalPages: number) {
  const currentPage = ref(0);

  useStepInput(
    (direction) => {
      const next = currentPage.value + direction;
      if (next < 0 || next >= totalPages) return false;
      currentPage.value = next;
      return true;
    },
    {
      cooldownMs: PAGE_COOLDOWN_MS,
      keys: { next: 'ArrowDown', previous: 'ArrowUp' },
      swipe: true,
    },
  );

  return { currentPage };
}
