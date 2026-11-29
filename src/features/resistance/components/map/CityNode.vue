<script setup lang="ts">
import { computed } from 'vue';
import { MUNICIPALITY_LABEL_OFFSET } from '../../data/map/mapData';
import type { Province } from '../../model/Province';
import type { MunicipalityId, NationId } from '../../model/types';
import ArmyBadge from './ArmyBadge.vue';
import { badgeRow } from './badgeLayout';

const props = defineProps<{
  province: Province;
  selected: boolean;
  targetable: boolean;
  isCapital: boolean;
  cut: boolean;
  spent: (faction: NationId) => boolean;
}>();

const offset = computed(() => {
  const [dx, dy] = MUNICIPALITY_LABEL_OFFSET[props.province.id as MunicipalityId];
  return { dx, dy };
});

const anchor = computed<'start' | 'middle' | 'end'>(() => {
  const { dx } = offset.value;
  if (dx > 5) return 'start';
  return dx < -5 ? 'end' : 'middle';
});

// Reading outwards from the city, the name comes first and then its troops.
const counters = computed(() => {
  const { cx, cy, name } = props.province;
  const { dx, dy } = offset.value;
  // Chinese characters are as wide as the type is tall.
  const width = name.length * (props.isCapital ? 16 : 15);
  const leftwards = anchor.value === 'end';
  const reach = anchor.value === 'middle' ? width / 2 : width;
  const x = cx + dx + (leftwards ? -reach - 3 : reach + 3);
  return {
    y: cy + dy - 10,
    badges: badgeRow(props.province, x, leftwards ? 'end' : 'start'),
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
    <ArmyBadge
      v-for="badge in counters.badges"
      :key="badge.faction"
      :x="badge.x"
      :y="counters.y"
      align="start"
      :army="badge.army"
      :owner="badge.faction"
      :cut="cut"
      :spent="spent(badge.faction)"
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

.city-node:hover .city-dot {
  stroke-width: 2.8;
}

.sel-ring {
  display: none;
  fill: none;
  stroke: var(--highlight);
  stroke-width: 2.6;
  pointer-events: none;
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
