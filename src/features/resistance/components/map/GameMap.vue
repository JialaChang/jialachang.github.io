<script setup lang="ts">
import { computed, ref } from 'vue';
import { ADJACENCY, MAP_DATA, MUNICIPALITY_LABEL_OFFSET } from '../../data/map/mapData';
import reliefMap from '../../assets/relief-etopo1.webp';
import { manpowerClass, supplyClass, type MapView } from '../../data/map/mapViews';
import { TERRAIN_NAME, terrainOf } from '../../data/map/provinces';
import { sideOf } from '../../data/war/factions';
import { DORMANT_MUNICIPALITY } from '../../data/war/scenario';
import { RIVER_PATHS } from '../../data/map/riverPaths';
import { PORTS, RAILWAYS } from '../../data/map/routes';
import type { Game } from '../../model/Game';
import { supplyStatus } from '../../model/economy/supply';
import type { NationId, Order, ProvinceId, ProvinceShape } from '../../model/types';
import { provinceBorderPath } from './provinceBorders';
import { starPath } from './starPath';
import ArmyBadge from './ArmyBadge.vue';
import { badgeRow } from './badgeLayout';
import CityNode from './CityNode.vue';
import MoveHints, { type HintLine } from './MoveHints.vue';

const props = defineProps<{
  game: Game;
  lastMove: { fromIds: ProvinceId[]; toId: ProvinceId } | null;
  // The other sides' orders for the month, shown before they are carried out.
  deployments: Order[];
  view: MapView;
  // Whether to name every province, as asked for or when the view is near enough.
  nameAll: boolean;
}>();

const shapes = new Map(MAP_DATA.shapes.map((shape) => [shape.id, shape]));
const shapeOf = (id: ProvinceId): ProvinceShape => shapes.get(id)!;

const targetIds = computed(() =>
  props.game.selectedId ? props.game.targetsOf(props.game.selectedId, 'roc') : [],
);
const targets = computed(() => new Set(targetIds.value));

// The player's own selection, or else the move being told of.
const hint = computed<HintLine[]>(() => {
  const selected = props.game.selectedId;
  if (selected) return targetIds.value.map((toId) => ({ fromId: selected, toId }));
  const last = props.lastMove;
  return last ? last.fromIds.map((fromId) => ({ fromId, toId: last.toId })) : [];
});

// What the government has ordered this month.
const ordered = computed<HintLine[]>(() =>
  props.game.orders.map(({ fromId, toId }) => ({ fromId, toId })),
);

const hostile = computed<HintLine[]>(() =>
  props.deployments
    .filter(({ faction }) => sideOf(faction) === 'japan')
    .map(({ fromId, toId }) => ({ fromId, toId })),
);
const friendly = computed<HintLine[]>(() =>
  props.deployments
    .filter(({ faction }) => sideOf(faction) !== 'japan')
    .map(({ fromId, toId }) => ({ fromId, toId })),
);

const hoveredId = ref<ProvinceId | null>(null);

function onPointer(event: PointerEvent): void {
  const under = (event.target as Element).closest('[data-province]');
  hoveredId.value = (under?.getAttribute('data-province') ?? null) as ProvinceId | null;
}

// Hint markers replace the names of the provinces they point between.
const hinted = computed(
  () =>
    new Set(
      [...hint.value, ...ordered.value, ...hostile.value, ...friendly.value].flatMap(
        ({ fromId, toId }) => [fromId, toId],
      ),
    ),
);
// Names would crowd the map, so they show only where the pointer is, unless all are wanted.
const isNamed = (id: ProvinceId) =>
  !hinted.value.has(id) && (props.nameAll || id === hoveredId.value);

// The terrain map says how each province fights, and adds its name when that is called for.
function labelOf(id: ProvinceId, name: string): string {
  if (props.view !== 'terrain') return name;
  const ground = TERRAIN_NAME[terrainOf(id)];
  return isNamed(id) ? `${name}・${ground}` : ground;
}

const supplied = computed(() => props.game.supplied());
const isCut = (id: ProvinceId) => supplyStatus(props.game, id, supplied.value) === 'cut';

// A counter greys once its troops have moved, while their orders are being given.
const spentIn = (id: ProvinceId) => (faction: NationId) =>
  props.game.committed(id, faction) > 0 && props.game.available(id, faction) === 0;

// In map order. A dormant municipality takes the colour of its host and ignores clicks.
const areas = computed(() =>
  MAP_DATA.shapes.map(({ id, d }) => {
    const hostId = DORMANT_MUNICIPALITY[id];
    const province = props.game.get(hostId ?? id);
    const faction = `faction-${province.owner}`;
    // On the terrain map the provinces are clear, so the relief shows through them.
    const shade = {
      control: null,
      terrain: 'clear',
      manpower: [manpowerClass(province.id), 'shaded'],
      supply: [supplyClass(supplyStatus(props.game, province.id, supplied.value)), 'shaded'],
    }[props.view];
    const classes = hostId
      ? ['dormant', faction, shade]
      : [
          faction,
          shade,
          {
            municipality: province.isMunicipality,
            selected: id === props.game.selectedId,
          },
        ];
    const occupied = props.view === 'control' && sideOf(province.owner) === 'japan';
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

// The relief covers the land only.
const landPath = MAP_DATA.shapes.map(({ d }) => d).join('');

// An anchor about 14 units tall: ring, shaft, stock and flukes.
const ANCHOR =
  'M0,-6.5m-1.7,0a1.7,1.7 0 1,0 3.4,0a1.7,1.7 0 1,0 -3.4,0M0,-4.8V6M-3,-2.2H3M-5,2.2Q-4.5,6.2 0,6.2Q4.5,6.2 5,2.2';

// Only the lines already running are drawn.
const railPath = computed(() =>
  RAILWAYS.filter(({ opens }) => opens <= props.game.turnNumber)
    .map(({ points }) => 'M' + points.map(([x, y]) => `${x},${y}`).join('L'))
    .join(''),
);
// Anchors mark the ports Japan lands from, while it holds them.
const ports = computed(() =>
  Object.entries(PORTS)
    .filter(
      ([id]) =>
        props.game.provinces.has(id as ProvinceId) &&
        sideOf(props.game.get(id as ProvinceId).owner) === 'japan',
    )
    .map(([id, [x, y]]) => ({ id, x, y })),
);
const riverPath = Object.values(RIVER_PATHS).join('');

const provinces = computed(() => Array.from(props.game.provinces.values()));

// 江蘇's counter would otherwise crowd 南京's, and 安徽's the name of its capital.
const NUDGE: Partial<Record<ProvinceId, [number, number]>> = {
  jiangsu: [-4, -16],
  anhui: [0, -5],
};
const cities = computed(() => provinces.value.filter((province) => province.isMunicipality));
// Where each province's name and counter are set.
const regions = computed(() =>
  provinces.value
    .filter((province) => !province.isMunicipality)
    .map((province) => {
      const { id, name, cx, cy } = province;
      const [dx, dy] = NUDGE[id] ?? [0, 0];
      const band = props.game.war.bands[id] ?? 0;
      const badges = badgeRow(province, cx + dx, 'middle');
      return { id, name, band, badges, x: cx + dx, y: cy + dy };
    }),
);

const seats = computed(() =>
  Object.values(props.game.nations).flatMap(({ id, capital }) => {
    if (!capital) return [];
    const { cx, cy } = shapeOf(capital.locId);
    return [{ nation: id, locId: capital.locId, path: starPath(cx, cy, 9, 3.7) }];
  }),
);
const capitalIds = computed(() => new Set(seats.value.map(({ locId }) => locId)));
</script>

<template>
  <svg
    class="game-map"
    :viewBox="`0 0 ${MAP_DATA.W} ${MAP_DATA.H}`"
    role="img"
    aria-label="中華民國一九三零年代省份地圖"
    @pointerover="onPointer"
    @pointerleave="hoveredId = null"
  >
    <defs>
      <clipPath id="land">
        <path :d="landPath" />
      </clipPath>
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
      <image
        v-if="view === 'terrain'"
        :href="reliefMap"
        :width="MAP_DATA.W"
        :height="MAP_DATA.H"
        preserveAspectRatio="none"
        clip-path="url(#land)"
      />
      <g>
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
      <path v-if="view === 'terrain'" class="river" :d="riverPath" />
      <template v-if="view === 'supply'">
        <path class="rail" :d="railPath" />
        <path class="rail-ties" :d="railPath" />
        <g
          v-for="port in ports"
          :key="port.id"
          class="port"
          :transform="`translate(${port.x} ${port.y})`"
        >
          <path class="port-halo" :d="ANCHOR" />
          <path class="port-mark" :d="ANCHOR" />
        </g>
      </template>
      <path v-if="game.selectedId" class="selection-outline" :d="shapeOf(game.selectedId).d" />
    </g>

    <g>
      <text
        v-for="province in regions"
        v-show="view === 'terrain' ? !hinted.has(province.id) : isNamed(province.id)"
        :key="province.id"
        class="province-label"
        :class="{ ground: view === 'terrain' }"
        :x="province.x"
        :y="province.y - 12"
      >
        {{ labelOf(province.id, province.name) }}
      </text>
    </g>

    <MoveHints v-if="friendly.length > 0" :game="game" :lines="friendly" planned />
    <MoveHints v-if="hostile.length > 0" :game="game" :lines="hostile" planned enemy />
    <MoveHints v-if="ordered.length > 0" :game="game" :lines="ordered" planned />
    <MoveHints v-if="hint.length > 0" :game="game" :lines="hint" />

    <g>
      <template v-for="province in regions" :key="province.id">
        <ArmyBadge
          v-for="badge in province.badges"
          :key="badge.faction"
          :x="badge.x"
          :y="province.y - 7"
          align="start"
          :army="badge.army"
          :owner="badge.faction"
          :cut="isCut(province.id)"
          :spent="spentIn(province.id)(badge.faction)"
        />
      </template>
      <template v-for="province in regions" :key="province.id">
        <g v-if="province.band" class="band faction-ccp">
          <rect :x="province.x - 17" :y="province.y + 13" width="34" height="15" />
          <text :x="province.x" :y="province.y + 21">游 {{ province.band }}</text>
        </g>
      </template>
      <CityNode
        v-for="city in cities"
        :key="city.id"
        :province="city"
        :selected="city.id === game.selectedId"
        :targetable="targets.has(city.id)"
        :is-capital="capitalIds.has(city.id)"
        :cut="isCut(city.id)"
        :spent="spentIn(city.id)"
      />
      <path v-for="seat in seats" :key="seat.nation" class="capital-star" :d="seat.path" />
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

/* Colours are mixed rather than filtered or faded, which would have the browser draw the map
   off screen on every redraw. */
.province {
  --shade: var(--faction);
  cursor: pointer;
  fill: color-mix(in srgb, var(--shade) 90%, var(--paper));
}

.province-border {
  fill: none;
  stroke: var(--ink);
  stroke-width: 1.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

.river {
  fill: none;
  stroke: var(--river);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

.rail,
.rail-ties {
  fill: none;
  stroke-linejoin: round;
  pointer-events: none;
}

/* The usual map symbol: a dark line crossed by short ties. */
.rail {
  stroke: var(--rail);
  stroke-width: 2;
}

.rail-ties {
  stroke: var(--rail-tie);
  stroke-width: 1.2;
  stroke-dasharray: 3 5;
}

.port-halo,
.port-mark {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

.port-halo {
  stroke: var(--paper);
  stroke-width: 4.2;
}

.port-mark {
  stroke: var(--seal);
  stroke-width: 1.6;
}

.province-label.ground {
  font-size: 14px;
  font-weight: 600;
}

/* Doubled so it outweighs the faction fill above, whatever order they come in. */
.province.shaded.shaded {
  --shade: var(--fill);
}

.hatch {
  fill: url('#occupied-hatch');
  pointer-events: none;
}

.hatch-line {
  stroke: var(--hatch);
  stroke-width: 2.2;
}

.province:hover,
.province.selected {
  fill: color-mix(in srgb, var(--shade) 84%, white);
}

/* Doubled so it outweighs the fills above, whatever order they come in. */
.province.clear.clear {
  fill: transparent;
}

/* A separate overlay keeps the outline above neighbouring fills, so its width stays even. */
.selection-outline {
  fill: none;
  stroke: var(--highlight);
  stroke-width: 4;
  stroke-linejoin: round;
  pointer-events: none;
  filter: drop-shadow(0 0 1.5px color-mix(in srgb, var(--ink) 70%, transparent));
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

.band {
  pointer-events: none;
}
.band rect {
  fill: var(--faction);
  stroke: var(--ink);
  stroke-width: 1;
  rx: 7;
}
.band text {
  fill: var(--paper);
  font-family: var(--font-serif);
  font-weight: 900;
  font-size: 11.5px;
  text-anchor: middle;
  dominant-baseline: central;
}

.capital-star {
  fill: var(--seal);
  stroke: var(--paper);
  stroke-width: 1.4;
  pointer-events: none;
}
</style>
