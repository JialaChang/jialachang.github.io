<script setup lang="ts">
import type { NationId } from '../model/types';

defineProps<{ x: number; y: number; army: number; owner: NationId; city?: boolean }>();
</script>

<template>
  <g v-show="army > 0" class="army-badge" :class="[owner, { 'city-badge': city }]">
    <circle :cx="x" :cy="y" :r="city ? 11 : 14" />
    <text :x="x" :y="y + 1">{{ army }}</text>
  </g>
</template>

<style scoped>
.army-badge {
  pointer-events: none;
}

.army-badge circle {
  fill: var(--marker);
  stroke-width: 2.6;
}

.army-badge.roc circle {
  stroke: var(--roc-bright);
}
.army-badge.jap circle {
  stroke: var(--japan-bright);
}

.army-badge text {
  fill: var(--map-label);
  font-family: var(--font-serif);
  font-weight: 900;
  font-size: 15px;
  text-anchor: middle;
  dominant-baseline: central;
}

.city-badge circle {
  stroke-width: 2.2;
}
</style>
