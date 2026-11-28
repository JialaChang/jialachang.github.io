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

// The troop counter follows the name, on the side facing away from the city.
const counter = computed(() => {
  const { cx, cy, name } = props.province;
  const { dx, dy } = offset.value;
  // Chinese characters are as wide as the type is tall.
  const width = name.length * (props.isCapital ? 16 : 15);
  const leftwards = anchor.value === 'end';
  const reach = anchor.value === 'middle' ? width / 2 : width;
  return {
    x: cx + dx + (leftwards ? -reach - 3 : reach + 3),
    y: cy + dy - 10,
    leftwards,
  };
});
</script>

<template>
  <g
    class="city-node"
    :class="[`faction-${province.owner}`, { selected, targetable, capital: isCapital }]"
    :data-province="province.id"
  >
    <!-- Invisible circle that enlarges the click target. -->
    <circle
      class="city-hit"
      :cx="province.cx + offset.dx / 2"
      :cy="province.cy + offset.dy / 2"
      r="24"
    />
    <circle class="sel-ring" :cx="province.cx" :cy="province.cy" r="17" />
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
    <ArmyBadge v-bind="counter" :army="province.army" :owner="province.owner" />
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

.city-node .army-badge {
  pointer-events: auto;
}

.city-leader {
  stroke: var(--ink);
  stroke-width: 1;
  pointer-events: none;
}

.city-dot {
  fill: var(--paper);
  stroke: var(--ink);
  stroke-width: 1.8;
  pointer-events: none;
}

.city-label {
  font-family: var(--font-serif);
  font-weight: 600;
  font-size: 15px;
  fill: var(--ink);
  paint-order: stroke;
  stroke: var(--label-halo);
  stroke-width: 3;
  stroke-linejoin: round;
  pointer-events: none;
}

.city-node:hover .city-dot,
.city-node:hover .city-label {
  filter: brightness(1.25);
}

.sel-ring {
  display: none;
  fill: none;
  stroke: var(--highlight);
  stroke-width: 2.6;
  pointer-events: none;
  filter: drop-shadow(0 0 2px var(--ink));
}

.city-node.selected .sel-ring {
  display: block;
}

.city-node.selected .city-dot {
  stroke: var(--seal);
  stroke-width: 2.4;
}

.city-node.selected .city-label {
  fill: var(--seal);
  font-weight: 900;
}

.city-node.targetable .city-dot {
  stroke-width: 2.4;
}

/* A seat of government: the star replaces the dot and the name turns seal red. */
.city-node.capital .city-dot {
  display: none;
}
.city-node.capital .city-label {
  fill: var(--seal);
  font-weight: 900;
  font-size: 16px;
}
</style>
