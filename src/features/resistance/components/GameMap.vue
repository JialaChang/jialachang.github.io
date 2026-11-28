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
    return { id, d, classes, clickable: !hostId, occupied: province.owner === 'jap' };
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
    return [{ nation: id, locId: capital.locId, path: starPath(cx, cy, 9, 3.7), garrisoned }];
  }),
);
const capitalIds = computed(() => new Set(seats.value.map(({ locId }) => locId)));

// Labels sit higher where the opening setup puts a badge underneath.
const labelY = (id: ProvinceId, cy: number) => cy + (INITIAL_ARMIES[id] ? -12 : 6);
</script>

<template>
  <svg
    class="game-map"
    :viewBox="`0 0 ${MAP_DATA.W} ${MAP_DATA.H}`"
    role="img"
    aria-label="中華民國一九三零年代省份地圖"
  >
    <defs>
      <!-- Ruled lines mark occupied land, so the two sides differ by more than colour. -->
      <pattern
        id="occupied-hatch"
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <line class="hatch-line" x1="0" y1="0" x2="0" y2="7" />
      </pattern>
    </defs>

    <g>
      <!-- Faded as one group: paths fading singly would darken where a city overlaps. -->
      <g class="fills">
        <template v-for="area in areas" :key="area.id">
          <path
            class="province"
            :class="area.classes"
            :d="area.d"
            :data-province="area.clickable ? area.id : undefined"
          />
          <path v-if="area.occupied" class="hatch" :d="area.d" />
        </template>
      </g>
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
        />
        <ArmyBadge
          v-else
          :x="province.cx"
          :y="province.cy + 10"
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
  height: 100%;
  display: block;
  overflow: visible;
}

.fills {
  opacity: 0.9;
}

.province {
  cursor: pointer;
  transition: filter 0.12s ease;
}

.province-border {
  fill: none;
  stroke: var(--ink);
  stroke-width: 1.1;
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

.hatch {
  fill: url('#occupied-hatch');
  pointer-events: none;
}

.hatch-line {
  stroke: var(--hatch);
  stroke-width: 2.2;
}

.province:hover {
  filter: brightness(1.1);
}

/* Troops here have already moved this turn. */
.province.acted {
  filter: saturate(0.35) brightness(0.88);
}
.province.acted:hover {
  filter: saturate(0.35) brightness(0.96);
}

.province.selected {
  filter: brightness(1.12);
}

/* A separate overlay keeps the outline above neighbouring fills, so its width stays even. */
.selection-outline {
  fill: none;
  stroke: var(--highlight);
  stroke-width: 4;
  stroke-linejoin: round;
  pointer-events: none;
  filter: drop-shadow(0 0 2px var(--ink)) drop-shadow(0 0 3px var(--ink));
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
  font-size: 18px;
  font-weight: 900;
  letter-spacing: 0.08em;
  fill: var(--ink);
  paint-order: stroke;
  stroke: var(--label-halo);
  stroke-width: 3.2;
  stroke-linejoin: round;
  pointer-events: none;
  text-anchor: middle;
}

.capital-star {
  fill: var(--seal);
  stroke: var(--paper);
  stroke-width: 1.4;
  pointer-events: none;
}
</style>
