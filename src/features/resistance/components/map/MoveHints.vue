<script setup lang="ts">
import { computed, useId } from 'vue';
import type { Game } from '../../model/Game';
import type { ProvinceId } from '../../model/types';
import { cityPoint } from './cityPoint';

export interface HintLine {
  fromId: ProvinceId;
  toId: ProvinceId;
}

const props = defineProps<{ game: Game; lines: HintLine[]; planned?: boolean; enemy?: boolean }>();

const hintPoint = (id: ProvinceId) => cityPoint(props.game, id);
const arrowId = `arrow-${useId()}`;
// Lines stop short of the target's marker, so that the arrowhead is not hidden under it.
const STOP_SHORT = 7;

const drawn = computed(() =>
  props.lines.map((line) => {
    const from = hintPoint(line.fromId);
    const target = hintPoint(line.toId);
    const length = Math.hypot(target.x - from.x, target.y - from.y) || 1;
    const keep = Math.max(length - STOP_SHORT, 0) / length;
    const to = { x: from.x + (target.x - from.x) * keep, y: from.y + (target.y - from.y) * keep };
    return { ...line, from, to };
  }),
);
const origins = computed(() => [...new Set(props.lines.map(({ fromId }) => fromId))]);
const targets = computed(() => [...new Set(props.lines.map(({ toId }) => toId))]);
</script>

<template>
  <g>
    <template v-for="id in origins" :key="`from-${id}`">
      <circle
        class="capital-target capital-origin"
        :cx="hintPoint(id).x"
        :cy="hintPoint(id).y"
        r="4.5"
      />
      <text
        v-if="hintPoint(id).name"
        class="capital-name capital-origin-name"
        :x="hintPoint(id).x"
        :y="hintPoint(id).y - 9"
      >
        {{ hintPoint(id).name }}
      </text>
    </template>

    <defs v-if="planned">
      <marker
        :id="arrowId"
        class="arrowhead"
        :class="{ enemy }"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="5"
        markerHeight="5"
        orient="auto-start-reverse"
      >
        <path d="M0 0 L10 5 L0 10 z" />
      </marker>
    </defs>
    <template v-for="(line, index) in drawn" :key="`line-${index}`">
      <line class="move-halo" :x1="line.from.x" :y1="line.from.y" :x2="line.to.x" :y2="line.to.y" />
      <line
        class="move-hint"
        :class="{ planned, enemy }"
        :x1="line.from.x"
        :y1="line.from.y"
        :x2="line.to.x"
        :y2="line.to.y"
        :marker-end="planned ? `url(#${arrowId})` : undefined"
      />
    </template>

    <template v-for="id in targets" :key="`to-${id}`">
      <circle class="capital-target" :cx="hintPoint(id).x" :cy="hintPoint(id).y" r="4.5" />
      <text
        v-if="hintPoint(id).name"
        class="capital-name"
        :x="hintPoint(id).x"
        :y="hintPoint(id).y - 9"
      >
        {{ hintPoint(id).name }}
      </text>
    </template>
  </g>
</template>

<style scoped>
.move-halo {
  stroke: var(--label-halo);
  stroke-width: 5;
  pointer-events: none;
}

.move-hint {
  stroke: var(--ink);
  stroke-width: 2;
  stroke-dasharray: 7 5;
  fill: none;
  opacity: 0.95;
  pointer-events: none;
  animation: march 1.1s linear infinite;
}

.move-hint.planned {
  stroke: var(--plan-line);
  stroke-width: 2.4;
  /* One dash and gap to every 12 units, which the march animation moves through twice. */
  stroke-dasharray: 8 4;
  animation-duration: 0.9s;
}
.move-hint.planned.enemy {
  stroke: var(--plan-line-enemy);
}

.arrowhead path {
  fill: var(--plan-line);
}
.arrowhead.enemy path {
  fill: var(--plan-line-enemy);
}

@media (prefers-reduced-motion: reduce) {
  .move-hint {
    animation: none;
  }
}

@keyframes march {
  to {
    stroke-dashoffset: -24;
  }
}

.capital-target {
  fill: var(--paper);
  stroke: var(--ink);
  stroke-width: 1.4;
  pointer-events: none;
}

.capital-name {
  font-family: var(--font-serif);
  font-size: 14px;
  font-weight: 600;
  fill: var(--ink);
  paint-order: stroke;
  stroke: var(--label-halo);
  stroke-width: 3;
  stroke-linejoin: round;
  pointer-events: none;
  text-anchor: middle;
}

.capital-origin {
  fill: var(--highlight);
}
.capital-origin-name {
  fill: var(--seal);
  font-weight: 900;
}
</style>
