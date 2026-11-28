<script setup lang="ts">
import { computed } from 'vue';
import { ADJACENCY, MAP_DATA, MUNICIPALITY_LABEL_OFFSET } from '../data/mapData';
import { viewClass, type MapView } from '../data/mapViews';
import { DORMANT_MUNICIPALITY } from '../data/scenario';
import type { Scene } from '../data/scenes';
import type { Move } from '../model/ai';
import type { Game } from '../model/Game';
import type { ProvinceId, ProvinceShape } from '../model/types';
import { provinceBorderPath } from './provinceBorders';
import { starPath } from './starPath';
import ArmyBadge from './ArmyBadge.vue';
import CityNode from './CityNode.vue';
import MoveHints from './MoveHints.vue';
import SceneLayer from './SceneLayer.vue';

const props = defineProps<{
  game: Game;
  lastMove: Move | null;
  scene: Scene | null;
  view: MapView;
}>();

const shapes = new Map(MAP_DATA.shapes.map((shape) => [shape.id, shape]));
const shapeOf = (id: ProvinceId): ProvinceShape => shapes.get(id)!;

const targetIds = computed(() =>
  props.game.selectedId ? props.game.targetsOf(props.game.selectedId) : [],
);
const targets = computed(() => new Set(targetIds.value));

// The player's own selection, or else the move the computer just made.
const hint = computed(() => {
  if (props.game.selectedId) return { originId: props.game.selectedId, targetIds: targetIds.value };
  if (props.lastMove) return { originId: props.lastMove.fromId, targetIds: [props.lastMove.toId] };
  return null;
});

// Hint markers replace the names of the provinces they point between.
const hiddenLabels = computed(
  () => new Set(hint.value ? [hint.value.originId, ...hint.value.targetIds] : []),
);

// In map order. A dormant municipality takes the colour of its host and ignores clicks.
const areas = computed(() =>
  MAP_DATA.shapes.map(({ id, d }) => {
    const hostId = DORMANT_MUNICIPALITY[id];
    const province = props.game.get(hostId ?? id);
    const faction = `faction-${province.owner}`;
    const shade = props.view === 'control' ? null : [viewClass(props.view, province.id), 'shaded'];
    const classes = hostId
      ? ['dormant', faction, shade]
      : [
          faction,
          shade,
          {
            municipality: province.isMunicipality,
            selected: id === props.game.selectedId,
            acted: province.acted && props.game.isActing(province.owner) && province.army > 0,
          },
        ];
    const occupied = props.view === 'control' && province.owner === 'jap';
    return { id, d, classes, clickable: !hostId, occupied };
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
    return [{ nation: id, locId: capital.locId, path: starPath(cx, cy, 9, 3.7) }];
  }),
);
const capitalIds = computed(() => new Set(seats.value.map(({ locId }) => locId)));

// Names that would otherwise sit on a neighbouring city, moved clear of it.
const LABEL_NUDGE: Partial<Record<ProvinceId, [number, number]>> = { anhui: [-14, 12] };

// Names sit above the province's middle, leaving room for the troop counter at their lower right.
const anchors = computed(
  () =>
    new Map(
      regions.value.map(({ id, cx, cy }) => {
        const [dx, dy] = LABEL_NUDGE[id] ?? [0, 0];
        return [id, { x: cx + dx, y: cy + dy }];
      }),
    ),
);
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
        :x="anchors.get(province.id)!.x"
        :y="anchors.get(province.id)!.y - 12"
      >
        {{ province.name }}
      </text>
    </g>

    <MoveHints v-if="hint" :game="game" :origin-id="hint.originId" :target-ids="hint.targetIds" />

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
          :x="anchors.get(province.id)!.x + 2"
          :y="anchors.get(province.id)!.y - 7"
          :army="province.army"
          :owner="province.owner"
        />
      </template>
      <path v-for="seat in seats" :key="seat.nation" class="capital-star" :d="seat.path" />
    </g>

    <SceneLayer v-if="scene" :key="scene.caption" :scene="scene" />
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

.province {
  fill: var(--faction);
}

/* Doubled so it outweighs the faction fill above, whatever order they come in. */
.province.shaded.shaded {
  fill: var(--fill);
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
