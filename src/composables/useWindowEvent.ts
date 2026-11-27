import { onMounted, onUnmounted } from 'vue';

export function useWindowEvent<K extends keyof WindowEventMap>(
  type: K,
  listener: (event: WindowEventMap[K]) => void,
  options?: AddEventListenerOptions,
): void {
  onMounted(() => window.addEventListener(type, listener, options));
  onUnmounted(() => window.removeEventListener(type, listener, options));
}
