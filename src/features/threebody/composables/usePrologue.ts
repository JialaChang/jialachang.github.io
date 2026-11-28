import { onMounted, ref } from 'vue';
import { useTimers } from '@/composables/useTimers';
import { PROLOGUE_LINES } from '../data/narration';

const SEEN_KEY = 'threebody:prologue-seen';
const LINE_MS = 3600;

// Storage throws when it is disabled; the prologue then simply plays every visit.
function hasSeen(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

function markSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    return;
  }
}

export function usePrologue() {
  const isOpen = ref(!hasSeen());
  const lineIndex = ref(0);
  const timers = useTimers();

  function advance(): void {
    if (!isOpen.value || lineIndex.value >= PROLOGUE_LINES.length - 1) return;
    lineIndex.value++;
    timers.setTimeout(advance, LINE_MS);
  }

  function close(): void {
    isOpen.value = false;
    markSeen();
  }

  onMounted(() => {
    if (isOpen.value) timers.setTimeout(advance, LINE_MS);
  });

  return { isOpen, lineIndex, close };
}
