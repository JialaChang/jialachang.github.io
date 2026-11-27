<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ readings: number[]; min: number; max: number }>();

const WIDTH = 100;
const HEIGHT = 46;
const PADDING = 4;

const points = computed(() =>
  props.readings.map((value, index) => {
    const x = (index / (props.readings.length - 1)) * (WIDTH - PADDING) + PADDING / 2;
    const ratio = (value - props.min) / (props.max - props.min);
    const y = HEIGHT - PADDING - ratio * (HEIGHT - PADDING * 2);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  }),
);

const line = computed(() => `M${points.value.join('L')}`);
const area = computed(() => `${line.value}V${HEIGHT}H${PADDING / 2}Z`);
// A zero-length stroke with round caps stays circular although the chart is stretched.
const latest = computed(() => `M${points.value.at(-1)}h0`);
</script>

<template>
  <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" preserveAspectRatio="none" aria-hidden="true">
    <path v-for="row in 3" :key="row" class="grid" :d="`M0 ${(HEIGHT / 4) * row}H${WIDTH}`" />
    <path class="area" :d="area" />
    <path class="line" :d="line" />
    <path class="latest" :d="latest" />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
  height: 46px;
}

path {
  fill: none;
  vector-effect: non-scaling-stroke;
}

.grid {
  stroke: var(--ui-border);
  opacity: 0.5;
}

.area {
  fill: var(--ui-accent);
  opacity: 0.08;
}

.line {
  stroke: var(--ui-accent);
  stroke-width: 1.2;
}

.latest {
  stroke: var(--ui-accent);
  stroke-width: 5;
  stroke-linecap: round;
}
</style>
