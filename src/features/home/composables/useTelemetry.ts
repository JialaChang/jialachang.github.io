import { ref, watch } from 'vue';
import { useTimers } from '@/composables/useTimers';
import { nextReading, type Telemetry } from '../system/starSystem';

const SAMPLES = 64;
const INTERVAL_MS = 320;

export function useTelemetry(telemetry: () => Telemetry) {
  const readings = ref<number[]>([]);

  const next = (value: number) => nextReading(value, telemetry(), Math.random);

  // Starts with a full history so the chart is never empty.
  watch(
    telemetry,
    ({ base }) => {
      let value = base;
      readings.value = Array.from({ length: SAMPLES }, () => (value = next(value)));
    },
    { immediate: true },
  );

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    useTimers().setInterval(() => {
      readings.value = [...readings.value.slice(1), next(readings.value.at(-1)!)];
    }, INTERVAL_MS);
  }

  return { readings };
}
