<script setup lang="ts">
import { computed } from 'vue';
import { MAP_DATA } from '../../data/map/mapData';
import { DORMANT_MUNICIPALITY, PROVINCE_NAME } from '../../data/war/scenario';
import { isMunicipalityId } from '../../model/Province';
import type { ProvinceId } from '../../model/types';

const props = defineProps<{ picked: ProvinceId }>();
const emit = defineEmits<{ pick: [id: ProvinceId] }>();

// A city outside play is drawn as part of its province.
const areas = MAP_DATA.shapes.map(({ id, d }) => ({ d, id: DORMANT_MUNICIPALITY[id] ?? id }));

const name = computed(() => PROVINCE_NAME[props.picked]);
// Cities are too small to find by their colour alone, so a ring points them out.
const ring = computed(() =>
  isMunicipalityId(props.picked) ? MAP_DATA.shapes.find(({ id }) => id === props.picked)! : null,
);
</script>

<template>
  <svg
    class="locator"
    :viewBox="`0 0 ${MAP_DATA.W} ${MAP_DATA.H}`"
    role="img"
    :aria-label="`${name}在全國的位置`"
  >
    <path
      v-for="(area, index) in areas"
      :key="index"
      class="area"
      :class="{ picked: area.id === picked }"
      :d="area.d"
      @click="emit('pick', area.id)"
    />
    <circle v-if="ring" class="ring" :cx="ring.cx" :cy="ring.cy" r="17" />
  </svg>
</template>

<style scoped>
.locator {
  display: block;
  width: 100%;
  height: 100%;
}

.area {
  fill: var(--paper);
  stroke: var(--ink);
  stroke-width: 1.2;
  stroke-linejoin: round;
  cursor: pointer;
}

.area:hover {
  fill: color-mix(in srgb, var(--highlight) 45%, var(--paper));
}

.area.picked {
  fill: var(--seal);
}

.ring {
  fill: none;
  stroke: var(--seal);
  stroke-width: 4;
  pointer-events: none;
}
</style>
