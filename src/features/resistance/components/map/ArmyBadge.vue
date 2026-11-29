<script setup lang="ts">
import { computed } from 'vue';
import { badgeWidth } from './badgeLayout';
import type { NationId } from '../../model/types';

const props = defineProps<{
  // The counter's left edge, middle or right edge, as `align` says.
  x: number;
  y: number;
  army: number;
  owner: NationId;
  align: 'start' | 'middle' | 'end';
  // Cut off from supplies, shown by a broken border.
  cut?: boolean;
  // Has moved this turn.
  spent?: boolean;
}>();

const HEIGHT = 17;

const SHIFT = { start: 0, middle: 0.5, end: 1 };

const width = computed(() => badgeWidth(props.army));
const left = computed(() => props.x - width.value * SHIFT[props.align]);
</script>

<template>
  <g v-show="army > 0" class="army-badge" :class="[`faction-${owner}`, { cut, spent }]">
    <rect :x="left" :y="y" :width="width" :height="HEIGHT" />
    <text :x="left + width / 2" :y="y + HEIGHT / 2 + 0.5">{{ army }}</text>
  </g>
</template>

<style scoped>
.army-badge {
  pointer-events: none;
}

.army-badge rect {
  fill: var(--faction-bright);
  stroke: var(--ink);
  stroke-width: 1.2;
}

.army-badge.spent rect {
  fill: color-mix(in srgb, var(--faction-bright) 40%, var(--spent));
}

.army-badge.cut rect {
  stroke: var(--seal);
  stroke-width: 2;
  stroke-dasharray: 3 2;
}

.army-badge text {
  fill: var(--ink);
  font-family: var(--font-serif);
  font-weight: 900;
  font-size: 14.5px;
  font-variant-numeric: lining-nums tabular-nums;
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
