<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useClock } from '../composables/useClock';
import { PLANETS } from '../system/starSystem';
import type { Box } from '../rendering/overlays';
import { GATE, STAR, type TargetId } from '../system/targets';

// Room kept between the title and any label on the canvas.
const MARGIN = 8;

defineProps<{ selected: TargetId | null }>();
const emit = defineEmits<{ select: [target: TargetId]; highlight: [target: TargetId | null] }>();

const entries: { id: TargetId; text: string }[] = [
  ...PLANETS.map(({ page, name }, id) => ({ id, text: `${page.title} · ${name}` })),
  { id: 'gate', text: `${GATE.title} · ${GATE.name}` },
  { id: 'star', text: `主星 · ${STAR.name}` },
];

const { time, date } = useClock();
const buttons = useTemplateRef<HTMLButtonElement[]>('buttons');
const observed = useTemplateRef('observed');
const heading = useTemplateRef('heading');

defineExpose({
  // The visible title, which canvas labels keep clear of. The hidden list below it still takes
  // up layout space, so the header's own box would be too tall.
  box(): Box | null {
    const rects = [observed.value, heading.value].map((element) =>
      element?.getBoundingClientRect(),
    );
    if (!rects[0] || !rects[1]) return null;
    const [a, b] = rects as DOMRect[];
    return {
      left: Math.min(a.left, b.left) - MARGIN,
      top: Math.min(a.top, b.top) - MARGIN,
      right: Math.max(a.right, b.right) + MARGIN,
      bottom: Math.max(a.bottom, b.bottom) + MARGIN,
    };
  },
  focusTarget(target: TargetId) {
    const index = entries.findIndex(({ id }) => id === target);
    buttons.value?.[index]?.focus({ preventScroll: true });
  },
});
</script>

<template>
  <header class="system-title" :class="{ hidden: selected !== null }" :inert="selected !== null">
    <div ref="observed" class="observed">觀測時間 {{ time }} · {{ date }}</div>
    <h1 ref="heading">Starle Web</h1>
    <!-- The canvas is the visible navigation; this serves keyboards and screen readers. -->
    <nav aria-label="頁面">
      <button
        v-for="entry in entries"
        :key="entry.id"
        ref="buttons"
        type="button"
        class="ui-button"
        @click="emit('select', entry.id)"
        @focus="emit('highlight', entry.id)"
        @blur="emit('highlight', null)"
      >
        {{ entry.text }}
      </button>
    </nav>
  </header>
</template>

<style scoped>
.system-title {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + clamp(1.25rem, 5vh, 3rem));
  left: max(1rem, 4vw);
  display: grid;
  gap: 0.9rem;
  /* Planets passing underneath stay clickable. */
  pointer-events: none;
  animation: ui-rise-in 1.4s var(--ease-settle) backwards;
  transition:
    opacity 0.8s var(--ease-settle),
    transform 0.8s var(--ease-settle);
}

.hidden {
  opacity: 0;
  transform: translateX(-14px);
}

.observed {
  font-size: 0.75rem;
  font-weight: 300;
  letter-spacing: 0.2em;
  color: var(--ui-text-dim);
  font-variant-numeric: tabular-nums;
}

h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.6rem, min(7vw, 11vh), 5rem);
  font-style: italic;
  font-weight: 400;
  line-height: 0.95;
  letter-spacing: -0.01em;
}

nav {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  clip-path: inset(50%);
}

nav:has(:focus-visible) {
  clip-path: none;
  pointer-events: auto;
}

button {
  font-family: var(--font-serif);
  letter-spacing: 0.15em;
}

@media (max-width: 719px) {
  .observed {
    font-size: 0.65rem;
  }
}
</style>
