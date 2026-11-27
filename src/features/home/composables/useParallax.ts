import { ref } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import { useFrameThrottle } from '@/composables/useFrameThrottle';

// Pointer offset from the viewport centre. Stays at zero on touch devices.
export function useParallax() {
  const offset = ref({ x: 0, y: 0 });
  const isTouchDevice = window.matchMedia('(pointer: coarse), (hover: none)').matches;

  const update = useFrameThrottle((clientX: number, clientY: number) => {
    offset.value = { x: clientX - window.innerWidth / 2, y: clientY - window.innerHeight / 2 };
  });

  if (!isTouchDevice) {
    useWindowEvent('pointermove', (event) => update(event.clientX, event.clientY));
  }

  return { offset };
}
