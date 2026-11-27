<script setup lang="ts">
import { computed } from 'vue';
import { MUNICIPALITY_LABEL_OFFSET } from '../data/mapData';
import type { Province } from '../model/Province';
import type { MunicipalityId } from '../model/types';
import ArmyBadge from './ArmyBadge.vue';

const props = defineProps<{
  province: Province;
  selected: boolean;
  targetable: boolean;
  isCapital: boolean;
}>();

const offset = computed(() => {
  const [dx, dy] = MUNICIPALITY_LABEL_OFFSET[props.province.id as MunicipalityId];
  return { dx, dy };
});

const anchor = computed(() => {
  const { dx } = offset.value;
  if (dx > 5) return 'start';
  return dx < -5 ? 'end' : 'middle';
});
</script>

<template>
  <g
    class="city-node"
    :class="[
      province.owner,
      { selected, targetable, capital: isCapital, 'has-army': province.army > 0 },
    ]"
  >
    <!-- Invisible circle that enlarges the click target. -->
    <circle
      class="city-hit"
      :cx="province.cx + offset.dx / 2"
      :cy="province.cy + offset.dy / 2"
      r="24"
    />
    <circle class="sel-ring" :cx="province.cx" :cy="province.cy" r="15" />
    <line
      class="city-leader"
      :x1="province.cx"
      :y1="province.cy"
      :x2="province.cx + offset.dx * 0.82"
      :y2="province.cy + offset.dy * 0.82"
    />
    <circle class="city-dot" :cx="province.cx" :cy="province.cy" r="4" />
    <text
      class="city-label"
      :x="province.cx + offset.dx"
      :y="province.cy + offset.dy + 3.5"
      :text-anchor="anchor"
    >
      {{ province.name }}
    </text>
    <ArmyBadge
      city
      :x="province.cx"
      :y="province.cy"
      :army="province.army"
      :owner="province.owner"
    />
  </g>
</template>

<style scoped>
.city-node {
  cursor: pointer;
}

.city-hit {
  fill: transparent;
  pointer-events: all;
}

.city-leader {
  stroke: rgba(244, 236, 214, 0.75);
  stroke-width: 1;
  pointer-events: none;
}

.city-dot {
  fill: #1c1811;
  stroke: #f4ecd6;
  stroke-width: 1.6;
  pointer-events: none;
}

.city-node.has-army .city-dot {
  display: none;
}

.city-label {
  font-family: 'Noto Serif TC', 'Songti TC', serif;
  font-weight: 600;
  font-size: 11px;
  fill: #f4ecd6;
  paint-order: stroke;
  stroke: rgba(20, 16, 10, 0.6);
  stroke-width: 2.6;
  pointer-events: none;
}

.city-node:hover .city-dot,
.city-node:hover .city-label {
  filter: brightness(1.25);
}

.sel-ring {
  display: none;
  fill: none;
  stroke: #e8c547;
  stroke-width: 2.6;
  pointer-events: none;
  filter: drop-shadow(0 0 4px rgba(232, 197, 71, 0.8));
}

.city-node.selected .sel-ring {
  display: block;
}

.city-node.selected .city-dot {
  stroke: #e8c547;
  stroke-width: 2.4;
}

.city-node.selected .city-label {
  fill: #e8c547;
}

.city-node.targetable .city-dot {
  stroke: #fff6dd;
  stroke-width: 2.2;
}

.city-node.targetable .city-label {
  fill: #fff6dd;
}

/* A seat of government: the star replaces the dot and the name turns gold. */
.city-node.capital .city-dot {
  display: none;
}
.city-node.capital .city-label {
  fill: #e8c547;
  font-weight: 900;
  font-size: 12.5px;
}
</style>
