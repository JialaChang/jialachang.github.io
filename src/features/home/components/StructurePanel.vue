<script setup lang="ts">
import { computed } from 'vue';
import { useTelemetry } from '../composables/useTelemetry';
import type { Telemetry } from '../system/starSystem';
import TelemetryChart from './TelemetryChart.vue';

const props = defineProps<{ name: string; note: string; telemetry: Telemetry }>();

const { readings } = useTelemetry(() => props.telemetry);
const reading = computed(() => props.telemetry.format(readings.value.at(-1)!));
</script>

<template>
  <section class="structure" aria-label="巨構">
    <header>
      <span>{{ name }}</span>
      <span class="reading">{{ telemetry.label }} {{ reading }}</span>
    </header>
    <TelemetryChart :readings="readings" :min="telemetry.min" :max="telemetry.max" />
    <!-- Status rows of the structure. -->
    <slot />
    <p>{{ note }}</p>
  </section>
</template>

<style scoped>
.structure {
  display: grid;
  gap: 0.35rem;
  padding: 0.5rem 0.7rem;
  border-left: 2px solid var(--ui-accent);
  background: var(--ui-accent-faint);
  font-family: var(--font-serif);
}

header {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
}

.reading {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-variant-numeric: tabular-nums;
  color: var(--ui-accent);
  white-space: nowrap;
}

p {
  margin: 0;
  font-size: 0.7rem;
  line-height: 1.5;
  color: var(--ui-text-dim);
}
</style>
