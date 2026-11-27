<script setup lang="ts">
import { orbitPoint, PLANETS, type Planet } from '../system/starSystem';

defineProps<{ planet: Planet }>();

const TILT = -0.22;
const outermost = Math.max(...PLANETS.map((planet) => planet.orbitAu));
const orbits = PLANETS.map((planet) => {
  const radius = (planet.orbitAu / outermost) * 56;
  const [x, y] = orbitPoint(radius, planet.startAngle, TILT);
  return { id: planet.id, radius, x, y };
});
const degrees = (TILT * 180) / Math.PI;
</script>

<template>
  <svg viewBox="-60 -26 120 52" aria-hidden="true">
    <g v-for="orbit in orbits" :key="orbit.id" :class="{ current: orbit.id === planet.id }">
      <ellipse :rx="orbit.radius" :ry="orbit.radius * 0.34" :transform="`rotate(${degrees})`" />
      <circle :cx="orbit.x" :cy="orbit.y" r="1.8" />
      <circle v-if="orbit.id === planet.id" class="ring" :cx="orbit.x" :cy="orbit.y" r="4.5" />
    </g>
    <circle class="star" r="2.6" />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  flex-shrink: 0;
  width: 7.5rem;
}

ellipse,
.ring {
  fill: none;
  stroke: var(--ui-border);
  stroke-width: 0.6;
}

circle {
  fill: var(--ui-text-faint);
}

.current ellipse,
.current .ring {
  stroke: var(--ui-accent);
}

.current circle:not(.ring),
.star {
  fill: var(--ui-accent);
}

.current .ring {
  fill: none;
}
</style>
