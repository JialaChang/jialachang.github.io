<script setup lang="ts">
import { computed, ref } from 'vue';
import { chineseNumber, dateLabel, dateOf } from '../../data/war/calendar';
import { niceTicks } from './chartScale';

const props = defineProps<{
  title: string;
  turns: number[];
  series: { name: string; className: string; values: number[] }[];
  // The most the values can ever reach, when there is such a limit.
  ceiling?: number;
}>();

const WIDTH = 360;
const HEIGHT = 150;
const PLOT = { left: 30, right: 318, top: 8, bottom: 128 };
// A first year on the axis keeps the early months from stretching across the whole plot.
const SHORTEST_SPAN = 12;

const lastTurn = computed(() => Math.max(SHORTEST_SPAN, props.turns.at(-1) ?? 1));
const ticks = computed(() =>
  niceTicks(props.ceiling ?? Math.max(...props.series.flatMap(({ values }) => values))),
);

const x = (turn: number) =>
  PLOT.left + ((turn - 1) / (lastTurn.value - 1)) * (PLOT.right - PLOT.left);
const y = (value: number) => PLOT.bottom - (value / ticks.value.at(-1)!) * (PLOT.bottom - PLOT.top);

const lines = computed(() =>
  props.series.map(({ name, className, values }) => {
    const points = values.map((value, i) => ({ x: x(props.turns[i]!), y: y(value) }));
    return {
      name,
      className,
      path: points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(''),
      end: points.at(-1)!,
      latest: values.at(-1)!,
    };
  }),
);

// Direct labels at the line ends, pushed apart when the lines finish close together.
const labels = computed(() => {
  const sorted = [...lines.value].sort((a, b) => a.end.y - b.end.y);
  let floor = -Infinity;
  return sorted.map((line) => {
    const at = Math.max(line.end.y, floor);
    floor = at + 12;
    return { ...line, labelY: at };
  });
});

// One mark per January, thinned out once the years crowd each other.
const years = computed(() => {
  const januaries = [];
  for (let turn = 1; turn <= lastTurn.value; turn++) {
    const { year, month } = dateOf(turn);
    if (month === 1) januaries.push({ turn, label: `${chineseNumber(year - 1911)}年` });
  }
  const every = januaries.length > 5 ? 2 : 1;
  return januaries.filter((_, i) => i % every === 0);
});

const hovered = ref<number | null>(null);
const readout = computed(() => {
  const i = hovered.value;
  if (i === null || props.turns[i] === undefined) return null;
  return {
    x: x(props.turns[i]!),
    date: dateLabel(props.turns[i]!),
    rows: props.series.map(({ name, className, values }) => ({
      name,
      className,
      value: values[i]!,
      y: y(values[i]!),
    })),
  };
});

function onPointer(event: PointerEvent): void {
  const box = (event.currentTarget as Element).getBoundingClientRect();
  const at = ((event.clientX - box.left) / box.width) * WIDTH;
  let nearest = 0;
  props.turns.forEach((turn, i) => {
    if (Math.abs(x(turn) - at) < Math.abs(x(props.turns[nearest]!) - at)) nearest = i;
  });
  hovered.value = nearest;
}

// Arrow keys walk the months, for those not using a pointer.
function step(by: number): void {
  const last = props.turns.length - 1;
  hovered.value = Math.max(0, Math.min(last, (hovered.value ?? last) + by));
}
</script>

<template>
  <figure class="trend">
    <figcaption class="caption">
      <span class="title">{{ title }}</span>
      <span v-if="series.length > 1" class="legend">
        <span v-for="line in series" :key="line.name" :class="line.className">
          <i></i>{{ line.name }}
        </span>
      </span>
    </figcaption>
    <div class="plot">
      <svg
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        tabindex="0"
        role="img"
        :aria-label="`${title}：${lines.map((l) => `${l.name} ${l.latest}`).join('，')}`"
        @pointermove="onPointer"
        @pointerdown="onPointer"
        @pointerleave="hovered = null"
        @blur="hovered = null"
        @keydown.left.stop.prevent="step(-1)"
        @keydown.right.stop.prevent="step(1)"
      >
        <g v-for="tick in ticks" :key="tick">
          <line class="grid" :x1="PLOT.left" :x2="PLOT.right" :y1="y(tick)" :y2="y(tick)" />
          <text class="axis value-axis" :x="PLOT.left - 5" :y="y(tick) + 3">{{ tick }}</text>
        </g>
        <text
          v-for="year in years"
          :key="year.turn"
          class="axis year-axis"
          :x="x(year.turn)"
          :y="PLOT.bottom + 14"
        >
          {{ year.label }}
        </text>

        <line
          v-if="readout"
          class="crosshair"
          :x1="readout.x"
          :x2="readout.x"
          :y1="PLOT.top"
          :y2="PLOT.bottom"
        />
        <g v-for="line in lines" :key="line.name" :class="line.className">
          <path class="line" :d="line.path" />
          <circle class="dot" :cx="line.end.x" :cy="line.end.y" r="4" />
        </g>
        <text
          v-for="label in labels"
          :key="label.name"
          class="end-label"
          :x="label.end.x + 8"
          :y="label.labelY + 4"
        >
          {{ label.latest }}
        </text>
        <template v-if="readout">
          <circle
            v-for="row in readout.rows"
            :key="row.name"
            class="dot"
            :class="row.className"
            :cx="readout.x"
            :cy="row.y"
            r="4"
          />
        </template>
      </svg>
      <div
        v-if="readout"
        class="tooltip"
        :class="{ flipped: readout.x > WIDTH / 2 }"
        :style="{ left: `${(readout.x / WIDTH) * 100}%` }"
      >
        <span class="when">{{ readout.date }}</span>
        <span v-for="row in readout.rows" :key="row.name" class="row" :class="row.className">
          <i></i><strong>{{ row.value }}</strong
          >{{ row.name }}
        </span>
      </div>
    </div>
  </figure>
</template>

<style scoped>
.caption {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 0.82rem;
}

.title {
  font-weight: 900;
  letter-spacing: 0.15em;
}

.legend {
  display: flex;
  gap: 12px;
}

.legend span,
.row {
  display: flex;
  align-items: center;
  gap: 5px;
}

.series-ours {
  --series: var(--chart-ours);
}

.series-japan {
  --series: var(--chart-japan);
}

/* A short stroke keys each series, matching the lines. */
i {
  width: 14px;
  height: 3px;
  background: var(--series);
}

.plot {
  position: relative;
}

svg {
  display: block;
  width: 100%;
  overflow: visible;
  touch-action: pan-y;
}

.grid {
  stroke: var(--ui-border);
  stroke-width: 0.6;
}

.axis {
  font-size: 9.5px;
  fill: var(--ui-text-dim);
  font-variant-numeric: lining-nums tabular-nums;
}

.value-axis {
  text-anchor: end;
}

.year-axis {
  text-anchor: middle;
}

.line {
  fill: none;
  stroke: var(--series);
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.dot {
  fill: var(--series);
  stroke: var(--paper-card);
  stroke-width: 2;
}

.end-label {
  font-size: 11px;
  font-weight: 900;
  fill: var(--ink);
  font-variant-numeric: lining-nums tabular-nums;
}

.crosshair {
  stroke: var(--ink);
  stroke-width: 0.8;
}

.tooltip {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-left: 10px;
  padding: 5px 9px;
  background: var(--paper);
  border: 1px solid var(--ink);
  font-size: 0.74rem;
  white-space: nowrap;
  pointer-events: none;
}

.tooltip.flipped {
  transform: translateX(calc(-100% - 20px));
}

.when {
  color: var(--ui-text-dim);
}
</style>
