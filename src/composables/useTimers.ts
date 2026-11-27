import { onUnmounted } from 'vue';

// Timers that die with the component, so a route change cannot leave callbacks running.
export function useTimers() {
  const timeouts = new Set<number>();
  const intervals = new Set<number>();

  function setTimeout(callback: () => void, delay: number): void {
    const id = window.setTimeout(() => {
      timeouts.delete(id);
      callback();
    }, delay);
    timeouts.add(id);
  }

  function setInterval(callback: () => void, delay: number): void {
    intervals.add(window.setInterval(callback, delay));
  }

  onUnmounted(() => {
    timeouts.forEach((id) => window.clearTimeout(id));
    intervals.forEach((id) => window.clearInterval(id));
  });

  return { setTimeout, setInterval };
}
