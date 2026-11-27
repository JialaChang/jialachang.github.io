<script setup lang="ts">
import { computed } from 'vue';
import { CAPITALS } from '../data/mapData';
import type { Game } from '../model/Game';
import type { MunicipalityId, ProvinceId } from '../model/types';

const props = defineProps<{ game: Game; originId: ProvinceId; targetIds: ProvinceId[] }>();

// Municipalities have no separate provincial capital, so lines point at the city itself.
function hintPoint(id: ProvinceId): { x: number; y: number; name?: string } {
  const capital = CAPITALS[id as Exclude<ProvinceId, MunicipalityId>];
  if (capital) return capital;
  const { cx, cy } = props.game.get(id);
  return { x: cx, y: cy };
}

const origin = computed(() => hintPoint(props.originId));
const targets = computed(() => props.targetIds.map((id) => ({ id, ...hintPoint(id) })));
</script>

<template>
  <g>
    <template v-if="origin.name">
      <circle class="capital-target capital-origin" :cx="origin.x" :cy="origin.y" r="4.5" />
      <text class="capital-name capital-origin-name" :x="origin.x" :y="origin.y - 9">
        {{ origin.name }}
      </text>
    </template>

    <template v-for="target in targets" :key="target.id">
      <line class="move-hint" :x1="origin.x" :y1="origin.y" :x2="target.x" :y2="target.y" />
      <circle class="capital-target" :cx="target.x" :cy="target.y" r="4.5" />
      <text v-if="target.name" class="capital-name" :x="target.x" :y="target.y - 9">
        {{ target.name }}
      </text>
    </template>
  </g>
</template>

<style scoped>
.move-hint {
  stroke: var(--map-label);
  stroke-width: 1.7;
  stroke-dasharray: 7 5;
  fill: none;
  opacity: 0.95;
  pointer-events: none;
  animation: march 1.1s linear infinite;
}

@keyframes march {
  to {
    stroke-dashoffset: -24;
  }
}

.capital-target {
  fill: var(--map-label);
  stroke: var(--marker);
  stroke-width: 1.4;
  pointer-events: none;
}

.capital-name {
  font-family: var(--font-serif);
  font-size: 10px;
  font-weight: 600;
  fill: var(--map-label);
  paint-order: stroke;
  stroke: var(--label-halo);
  stroke-width: 2.4;
  pointer-events: none;
  text-anchor: middle;
}

.capital-origin {
  fill: var(--highlight);
}
.capital-origin-name {
  fill: var(--highlight);
  font-weight: 900;
}
</style>
