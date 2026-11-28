import { computed, ref, watch, type Ref } from 'vue';
import { useTimers } from '@/composables/useTimers';
import { useWindowEvent } from '@/composables/useWindowEvent';
import { SCENES } from '../data/scenes';
import type { BulletinId } from '../model/types';

// Leaves the page time to appear before the map starts to move.
const LEAD_MS = 700;
const PLAY_MS = 4600;

// Storage throws when it is disabled; the scenes then simply play in every game.
function hasSeen(key: string): boolean {
  try {
    return sessionStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

function markSeen(key: string): void {
  try {
    sessionStorage.setItem(key, '1');
  } catch {
    return;
  }
}

// Holds back a piece of news while its scene plays, once per session.
export function useScene(news: Readonly<Ref<{ id: BulletinId } | null>>) {
  const { setTimeout } = useTimers();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const playing = ref<BulletinId | null>(null);
  // False during the lead-in, before the map has anything to show.
  const staged = ref(false);
  // Timers from an earlier or skipped scene find the run changed and do nothing.
  let run = 0;

  function end(): void {
    run++;
    playing.value = null;
    staged.value = false;
  }

  watch(
    () => news.value?.id,
    (id) => {
      end();
      if (!id || !SCENES[id] || reduceMotion.matches) return;
      const key = `resistance:scene:${id}`;
      if (hasSeen(key)) return;
      markSeen(key);
      playing.value = id;
      const current = run;
      setTimeout(() => {
        if (current === run) staged.value = true;
      }, LEAD_MS);
      setTimeout(() => {
        if (current === run) end();
      }, LEAD_MS + PLAY_MS);
    },
    { immediate: true },
  );

  useWindowEvent('keydown', (event) => {
    if (event.key === 'Escape' && playing.value) end();
  });

  const scene = computed(() => (playing.value ? SCENES[playing.value]! : null));

  return { scene, staged, skip: end };
}
