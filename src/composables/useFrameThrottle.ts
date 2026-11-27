import { onUnmounted } from 'vue';

// Runs the callback at most once per frame; calls made while one is pending are dropped.
export function useFrameThrottle<Args extends unknown[]>(callback: (...args: Args) => void) {
  let frame: number | null = null;

  onUnmounted(() => {
    if (frame !== null) cancelAnimationFrame(frame);
  });

  return (...args: Args): void => {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      callback(...args);
    });
  };
}
