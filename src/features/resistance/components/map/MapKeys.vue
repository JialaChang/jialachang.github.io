<script setup lang="ts">
import { computed } from 'vue';
import { MAP_VIEWS, type MapView } from '../../data/map/mapViews';

const props = defineProps<{ view: MapView }>();
const emit = defineEmits<{ overview: []; view: [view: MapView] }>();

const shown = computed(() => MAP_VIEWS.find(({ id }) => id === props.view)!);
</script>

<template>
  <div class="map-keys">
    <div v-if="shown.keys.length" class="card">
      <strong class="name">{{ shown.name }}</strong>
      <span v-for="key in shown.keys" :key="key.label" class="entry">
        <i class="swatch" :class="key.className"></i>{{ key.label }}
      </span>
    </div>
    <div class="row">
      <button type="button" class="key ui-button" @click="emit('overview')">總覽</button>
      <div class="views" role="group" aria-label="地圖檢視">
        <button
          v-for="option in MAP_VIEWS"
          :key="option.id"
          type="button"
          class="switch ui-button"
          :aria-pressed="option.id === view"
          @click="emit('view', option.id)"
        >
          {{ option.short }}
        </button>
      </div>
    </div>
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
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  color: var(--ink);
}

.key {
  height: 2.2rem;
  padding: 0 14px 0 18px; /* offsets the trailing letter-spacing */
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.3em;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: var(--paper-card);
  border: 1px solid var(--ink);
  outline: 1px solid var(--ink);
  outline-offset: 2px;
  padding: 10px 14px;
  font-size: 0.76rem;
}

.name {
  letter-spacing: 0.3em;
}

.entry {
  display: flex;
  align-items: center;
  gap: 8px;
}

.swatch {
  width: 18px;
  height: 12px;
  border: 1px solid var(--ink);
  background: var(--fill);
}

.views {
  display: flex;
}

.switch {
  height: 2.2rem;
  padding: 0 9px 0 11px; /* offsets the trailing letter-spacing */
  font-size: 0.8rem;
  letter-spacing: 0.15em;
}

.switch + .switch {
  margin-left: -1px;
}

.switch[aria-pressed='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper);
}
</style>
