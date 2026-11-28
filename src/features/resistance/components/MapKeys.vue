<script setup lang="ts">
import { ref } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import MapLegend from './MapLegend.vue';
import MoveGuide from './MoveGuide.vue';

type Card = 'legend' | 'guide';

// One card at a time, so the map is never buried under both.
const shown = ref<Card | null>(null);

function toggle(card: Card): void {
  shown.value = shown.value === card ? null : card;
}

useWindowEvent('keydown', (event) => {
  if (event.key === 'Escape') shown.value = null;
});
</script>

<template>
  <div class="map-keys">
    <div v-if="shown" class="card ui-scroll">
      <MapLegend v-if="shown === 'legend'" />
      <MoveGuide v-else />
    </div>
    <button
      type="button"
      class="key ui-button"
      :aria-expanded="shown === 'legend'"
      @click="toggle('legend')"
    >
      圖例
    </button>
    <button
      type="button"
      class="key key-guide ui-button"
      aria-label="行動指示"
      :aria-expanded="shown === 'guide'"
      @click="toggle('guide')"
    >
      ？
    </button>
  </div>
</template>

<style scoped>
.map-keys {
  --ui-surface: var(--paper-card);
  --ui-surface-hover: var(--paper);
  --ui-text: var(--ink);
  --ui-border: var(--ink);
  --ui-border-hover: var(--ink);
  display: flex;
  gap: 6px;
  color: var(--ink);
}

.key {
  height: 2rem;
  padding: 0 10px 0 13px; /* offsets the trailing letter-spacing */
  font-size: 0.8rem;
  letter-spacing: 0.2em;
}

.key-guide {
  width: 2rem;
  padding: 0;
  letter-spacing: 0;
}

.key[aria-expanded='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper-card);
}

.card {
  --ui-border-hover: var(--ink);
  position: absolute;
  left: 0;
  bottom: calc(100% + 10px);
  width: max-content;
  max-width: min(300px, 78vw);
  max-height: 50vh;
  background: var(--paper-card);
  border: 1px solid var(--ink);
  outline: 1px solid var(--ink);
  outline-offset: 2px;
  padding: 10px 14px;
}
</style>
