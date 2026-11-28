<script setup lang="ts">
import { computed } from 'vue';
import { MAP_DATA } from '../data/mapData';
import type { Scene, ScenePoint } from '../data/scenes';

const props = defineProps<{ scene: Scene }>();

const shapes = new Map(MAP_DATA.shapes.map((shape) => [shape.id, shape]));

function place({ at, offset: [dx, dy] = [0, 0] }: ScenePoint) {
  const { cx, cy } = shapes.get(at)!;
  return { x: cx + dx, y: cy + dy };
}

const lit = computed(() => props.scene.lit.map((id) => shapes.get(id)!));
const flash = computed(() => place(props.scene.flash));
const arrows = computed(() =>
  props.scene.arrows.map(({ from, to }) => ({ from: place(from), to: place(to) })),
);
</script>

<template>
  <g class="scene">
    <defs>
      <mask
        id="scene-spotlight"
        maskUnits="userSpaceOnUse"
        x="-600"
        y="-600"
        width="2400"
        height="2200"
      >
        <rect x="-600" y="-600" width="2400" height="2200" fill="white" />
        <path v-for="shape in lit" :key="shape.id" :d="shape.d" fill="black" />
      </mask>
      <marker
        id="scene-arrowhead"
        viewBox="0 0 10 10"
        refX="5"
        refY="5"
        markerWidth="3.6"
        markerHeight="3.6"
        orient="auto"
      >
        <path class="arrowhead" d="M0 0L10 5L0 10Z" />
      </marker>
    </defs>

    <rect class="shade" x="-600" y="-600" width="2400" height="2200" mask="url(#scene-spotlight)" />
    <path v-for="shape in lit" :key="shape.id" class="lit" :d="shape.d" />

    <!-- Each arrow draws itself, then its head appears. -->
    <g
      v-for="(arrow, index) in arrows"
      :key="index"
      class="advance"
      :style="{ '--delay': `${0.7 + index * 0.45}s` }"
    >
      <line
        class="shaft"
        pathLength="1"
        :x1="arrow.from.x"
        :y1="arrow.from.y"
        :x2="arrow.to.x"
        :y2="arrow.to.y"
      />
      <line
        class="head"
        :x1="arrow.from.x"
        :y1="arrow.from.y"
        :x2="arrow.to.x"
        :y2="arrow.to.y"
        marker-end="url(#scene-arrowhead)"
      />
    </g>

    <g class="flash">
      <circle
        v-for="ring in 3"
        :key="ring"
        class="ring"
        :style="{ animationDelay: `${1.5 + ring * 0.4}s` }"
        :cx="flash.x"
        :cy="flash.y"
        r="26"
      />
      <circle class="spark" :cx="flash.x" :cy="flash.y" r="6" />
      <text
        class="place"
        :x="flash.x + scene.flash.nameOffset[0]"
        :y="flash.y + scene.flash.nameOffset[1]"
      >
        {{ scene.flash.name }}
      </text>
    </g>
  </g>
</template>

<style scoped>
.scene {
  pointer-events: none;
}

.shade {
  fill: var(--scene-shade);
  animation: appear 0.8s ease both;
}

.lit {
  fill: none;
  stroke: var(--highlight);
  stroke-width: 1.8;
  stroke-linejoin: round;
  animation: appear 0.8s ease both;
}

.shaft,
.head {
  stroke: var(--seal);
  stroke-width: 4.5;
  stroke-linecap: round;
}

.shaft {
  stroke-dasharray: 1;
  animation: draw 0.8s var(--delay) ease-in both;
}

/* An invisible line that only carries the arrowhead. */
.head {
  stroke-opacity: 0;
  animation: appear 0.2s calc(var(--delay) + 0.75s) ease both;
}

.arrowhead {
  fill: var(--seal);
}

.ring {
  fill: none;
  stroke: var(--seal);
  stroke-width: 2.4;
  transform-box: fill-box;
  transform-origin: center;
  animation: ripple 1.4s ease-out infinite both;
}

.spark {
  fill: var(--highlight);
  stroke: var(--seal);
  stroke-width: 2.4;
  transform-box: fill-box;
  transform-origin: center;
  animation: flicker 0.5s 1.7s ease-in-out infinite alternate both;
}

.place {
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 900;
  letter-spacing: 0.15em;
  text-anchor: middle;
  fill: var(--seal);
  stroke: var(--paper-card);
  stroke-width: 5;
  stroke-linejoin: round;
  paint-order: stroke;
  animation: appear 0.6s 1.9s ease both;
}

@keyframes appear {
  from {
    opacity: 0;
  }
}

@keyframes draw {
  from {
    stroke-dashoffset: 1;
  }
}

@keyframes ripple {
  from {
    opacity: 0.9;
    transform: scale(0.2);
  }
  to {
    opacity: 0;
    transform: scale(1.5);
  }
}

@keyframes flicker {
  from {
    opacity: 0.7;
    transform: scale(0.8);
  }
  to {
    transform: scale(1.35);
  }
}
</style>
