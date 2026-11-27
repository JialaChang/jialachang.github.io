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
  fill: #1c1811;
  stroke-width: 2.6;
}

.army-badge.roc circle {
  stroke: #6fa3dd;
}
.army-badge.jap circle {
  stroke: #e0705a;
}

.army-badge text {
  fill: #fff8e4;
  font-family: 'Noto Serif TC', serif;
  font-weight: 900;
  font-size: 15px;
  text-anchor: middle;
  dominant-baseline: central;
}

.city-badge circle {
  stroke-width: 2.2;
}
</style>
