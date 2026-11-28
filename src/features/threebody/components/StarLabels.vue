<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { PLANET_NAME, STARS } from '../data/stars';
import type { ScreenPoint } from '../rendering/ThreeBodyScene';

defineProps<{ followed: number | null }>();
// In the order the scene lists its bodies.
const NAMES = [...STARS.map(({ name }) => name), PLANET_NAME];
const emit = defineEmits<{ select: [index: number] }>();
const labels = useTemplateRef<HTMLElement[]>('labels');

// Written straight to the DOM: this runs every frame, too often for reactive state.
function place(points: ScreenPoint[], hovered: number | null): void {
  labels.value?.forEach((label) => {
    const index = Number(label.dataset.index);
    const point = points[index];
    if (!point) return;
    label.classList.toggle('hovered', index === hovered);
    // Anchored on the upper right of the disc, so the name never covers the surface.
    const reach = point.radius * Math.SQRT1_2;
    label.style.transform = `translate(${point.x + reach}px, ${point.y - reach}px)`;
    label.style.visibility = point.visible ? 'visible' : 'hidden';
  });
}

defineExpose({ place });
</script>

<template>
  <div class="star-labels">
    <span
      v-for="(name, index) in NAMES"
      :key="name"
      ref="labels"
      class="star-label"
      :data-index="index"
    >
      <button
        type="button"
        :class="{ followed: followed === index }"
        :aria-label="`${followed === index ? '停止跟隨' : '跟隨'} ${name}`"
        :title="followed === index ? '停止跟隨' : '跟隨'"
        @click="emit('select', index)"
      >
        {{ name }}
      </button>
    </span>
  </div>
</template>

<style scoped>
.star-labels {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.star-label {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
}

/* Offset from the star, joined to it by a short leader line. The padding widens the target,
   since the name moves with its star. */
button {
  position: absolute;
  bottom: 0.25rem;
  left: 0.7rem;
  padding: 0.5rem;
  border: none;
  background: none;
  white-space: nowrap;
  color: var(--ui-text-dim);
  font: inherit;
  font-size: 0.75rem;
  letter-spacing: 0.25em;
  text-shadow: var(--ui-narration-shadow);
  cursor: pointer;
  pointer-events: auto;
  transition: color 0.2s var(--ease-smooth);
}

button:hover,
button:focus-visible,
button.followed,
.hovered button {
  color: var(--ui-accent);
}

button:focus-visible {
  outline: 1px solid var(--ui-accent);
}

button::before {
  content: '';
  position: absolute;
  top: calc(100% - 0.5rem);
  right: calc(100% - 0.5rem);
  width: 1.1rem;
  height: 1px;
  background: var(--ui-border-hover);
  transform: rotate(-35deg);
  transform-origin: right;
}

button:hover::before,
button:focus-visible::before,
button.followed::before,
.hovered button::before {
  background: var(--ui-accent);
}
</style>
