<script setup lang="ts">
import { computed } from 'vue';
import { ADJACENCY, MAP_DATA, MUNICIPALITY_LABEL_OFFSET } from '../data/mapData';
import { DORMANT_MUNICIPALITY, INITIAL_ARMIES } from '../data/scenario';
import type { Game } from '../model/Game';
import type { ProvinceId, ProvinceShape } from '../model/types';
import { provinceBorderPath } from './provinceBorders';
import { starPath } from './starPath';
import ArmyBadge from './ArmyBadge.vue';
import CityNode from './CityNode.vue';
import MoveHints from './MoveHints.vue';

const props = defineProps<{ game: Game }>();
const emit = defineEmits<{ select: [id: ProvinceId] }>();

const shapes = new Map(MAP_DATA.shapes.map((shape) => [shape.id, shape]));
const shapeOf = (id: ProvinceId): ProvinceShape => shapes.get(id)!;

const targetIds = computed(() =>
  props.game.selectedId ? props.game.neighborsOf(props.game.selectedId) : [],
);
const targets = computed(() => new Set(targetIds.value));

// Hint markers replace the names of the selected province and its neighbours.
const hiddenLabels = computed(
  () => new Set(props.game.selectedId ? [props.game.selectedId, ...targetIds.value] : []),
);

// In map order. A dormant municipality takes the colour of its host and ignores clicks.
const areas = computed(() =>
  MAP_DATA.shapes.map(({ id, d }) => {
    const hostId = DORMANT_MUNICIPALITY[id];
    const province = props.game.get(hostId ?? id);
    const classes = hostId
      ? ['dormant', province.owner]
      : [
          province.owner,
          {
            municipality: province.isMunicipality,
            selected: id === props.game.selectedId,
            acted:
              province.acted && province.owner === props.game.currentNation && province.army > 0,
          },
        ];
    return { id, d, classes, clickable: !hostId };
  }),
);

// Drawn above every fill, since municipalities would otherwise cover half of a border.
// Dormant municipalities have no outline of their own, so borders stay intact around them.
const borderPath = provinceBorderPath(
  MAP_DATA.shapes.filter(({ id }) => !(id in MUNICIPALITY_LABEL_OFFSET)),
  MAP_DATA.shapes
    .filter(({ id }) => id in MUNICIPALITY_LABEL_OFFSET && !(id in DORMANT_MUNICIPALITY))
    // A municipality borders nothing but the province it lies in.
    .map(({ id, d }) => ({ d, hostId: ADJACENCY[id][0]! })),
);

const provinces = computed(() => Array.from(props.game.provinces.values()));
const regions = computed(() => provinces.value.filter((province) => !province.isMunicipality));

const seats = computed(() =>
  Object.values(props.game.nations).flatMap(({ id, capital }) => {
    if (!capital) return [];
    const { cx, cy } = shapeOf(capital.locId);
    // A garrison badge takes precedence over the star.
    const garrisoned = (props.game.provinces.get(capital.locId)?.army ?? 0) > 0;
    return [{ nation: id, locId: capital.locId, path: starPath(cx, cy, 7, 2.9), garrisoned }];
  }),
);
const capitalIds = computed(() => new Set(seats.value.map(({ locId }) => locId)));

// Labels sit higher where the opening setup puts a badge underneath.
const labelY = (id: ProvinceId, cy: number) => cy - (INITIAL_ARMIES[id] ? 16 : 0);
</script>

<template>
  <svg
    class="game-map"
    :viewBox="`0 0 ${MAP_DATA.W} ${MAP_DATA.H}`"
    role="img"
    aria-label="中華民國一九三零年代省份地圖"
  >
    <g>
      <path
        v-for="area in areas"
        :key="area.id"
        class="province"
        :class="area.classes"
        :d="area.d"
        @click="area.clickable && emit('select', area.id)"
      />
      <path class="province-border" :d="borderPath" />
      <path v-if="game.selectedId" class="selection-outline" :d="shapeOf(game.selectedId).d" />
    </g>

    <g>
      <text
        v-for="province in regions"
        v-show="!hiddenLabels.has(province.id)"
        :key="province.id"
        class="province-label"
        :x="province.cx"
        :y="labelY(province.id, province.cy)"
        font-size="14"
      >
        {{ province.name }}
      </text>
    </g>

    <MoveHints
      v-if="game.selectedId"
      :game="game"
      :origin-id="game.selectedId"
      :target-ids="targetIds"
    />

    <g>
      <template v-for="province in provinces" :key="province.id">
        <CityNode
          v-if="province.isMunicipality"
          :province="province"
          :selected="province.id === game.selectedId"
          :targetable="targets.has(province.id)"
          :is-capital="capitalIds.has(province.id)"
          @click="emit('select', province.id)"
        />
        <ArmyBadge
          v-else
          :x="province.cx"
          :y="province.cy + 8"
          :army="province.army"
          :owner="province.owner"
        />
      </template>
      <path
        v-for="seat in seats"
        v-show="!seat.garrisoned"
        :key="seat.nation"
        class="capital-star"
        :d="seat.path"
      />
    </g>
  </svg>
</template>

<style scoped>
.game-map {
  width: 100%;
  height: auto;
  display: block;
}

.province {
  cursor: pointer;
  transition: filter 0.12s ease;
}

.province-border {
  fill: none;
  stroke: var(--ink);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

.province.roc {
  fill: var(--roc);
}
.province.jap {
  fill: var(--japan);
}

.province:hover {
  filter: brightness(1.18);
}

/* Troops here have already moved this turn. */
.province.acted {
  filter: saturate(0.55) brightness(0.9);
}
.province.acted:hover {
  filter: saturate(0.55) brightness(1);
}

.province.selected {
  filter: brightness(1.12);
}

/* A separate overlay keeps the outline above neighbouring fills, so its width stays even. */
.selection-outline {
  fill: none;
  stroke: var(--highlight);
  stroke-width: 3.5;
  stroke-linejoin: round;
  pointer-events: none;
  filter: drop-shadow(0 0 5px color-mix(in srgb, var(--highlight) 75%, transparent));
}

.province.municipality {
  stroke: var(--ink);
  stroke-width: 0.9;
  stroke-linejoin: round;
}

.province.dormant {
  pointer-events: none;
}

.province-label {
  font-family: var(--font-serif);
  font-weight: 600;
  fill: var(--map-label);
  paint-order: stroke;
  stroke: var(--label-halo);
  stroke-width: 2.4;
  pointer-events: none;
  text-anchor: middle;
}

.capital-star {
  fill: var(--highlight);
  stroke: var(--marker);
  stroke-width: 1.2;
  pointer-events: none;
}
</style>
