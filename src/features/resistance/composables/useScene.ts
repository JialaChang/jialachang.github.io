import { computed, ref, watch, type Ref } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import { SCENES } from '../data/scenes';
import type { Bulletin, BulletinId } from '../model/types';

// Holds back a piece of news until its scene, if it has one, has been seen.
export function useScene(
  news: Readonly<Ref<(Bulletin & { id: BulletinId }) | null>>,
  dismiss: () => void,
) {
  const playing = ref<BulletinId | null>(null);

  function close(): void {
    if (!playing.value) return;
    playing.value = null;
    // An event told only through its window has no news left to read.
    if (!news.value?.body) dismiss();
  }

  watch(
    () => news.value?.id,
    (id) => {
      playing.value = id && SCENES[id] ? id : null;
    },
    { immediate: true },
  );

  useWindowEvent('keydown', (event) => {
    if (event.key === 'Escape') close();
  });

  const scene = computed(() => (playing.value ? SCENES[playing.value]! : null));

  return { scene, close };
}
