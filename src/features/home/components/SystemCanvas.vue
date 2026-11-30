<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useStarSystem } from '../composables/useStarSystem';
import type { Box } from '../rendering/overlays';
import type { TargetId } from '../system/targets';

const props = defineProps<{
  focus: TargetId | null;
  highlighted: TargetId | null;
  linkX: () => number | null;
  // Areas covered by the page's own text, which labels keep clear of.
  reserved: () => Box[];
}>();
const emit = defineEmits<{ select: [target: TargetId] }>();

const { hovered, targetAt } = useStarSystem(
  {
    deep: useTemplateRef<HTMLCanvasElement>('deep'),
    bright: useTemplateRef<HTMLCanvasElement>('bright'),
    far: useTemplateRef<HTMLCanvasElement>('far'),
    planets: useTemplateRef<HTMLCanvasElement>('planets'),
    near: useTemplateRef<HTMLCanvasElement>('near'),
  },
  {
    focus: () => props.focus,
    highlighted: () => props.highlighted,
    linkX: () => props.linkX(),
    reserved: () => props.reserved(),
  },
);

function onPointerMove(event: PointerEvent): void {
  hovered.value = targetAt(event);
}

function onClick(event: MouseEvent): void {
  const target = targetAt(event);
  if (target !== null) emit('select', target);
}
</script>

<template>
  <div
    class="system-canvas"
    :class="{ pointing: hovered !== null && hovered !== focus }"
    role="img"
    aria-label="ASTRAEA 星系：橙色主星羲和、三顆行星與一座躍遷門"
    @pointermove="onPointerMove"
    @pointerleave="hovered = null"
    @click="onClick"
  >
    <!-- Two sky layers the compositor can slide without repainting them. -->
    <canvas ref="deep" class="sky"></canvas>
    <canvas ref="bright" class="sky"></canvas>
    <canvas ref="far"></canvas>
    <canvas ref="planets"></canvas>
    <canvas ref="near"></canvas>
  </div>
</template>

<style scoped>
.system-canvas,
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

canvas {
  display: block;
  /* The stack is hit-tested as one surface. */
  pointer-events: none;
}

.system-canvas {
  background: var(--void);
}

.sky {
  will-change: transform;
}

.pointing {
  cursor: pointer;
}
</style>
