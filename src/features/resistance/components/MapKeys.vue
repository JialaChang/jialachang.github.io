<script setup lang="ts">
import { computed } from 'vue';
import { MAP_VIEWS, type MapView } from '../data/mapViews';

const props = defineProps<{ view: MapView; named: boolean }>();
const emit = defineEmits<{ overview: []; control: []; names: [] }>();

const shown = computed(() => MAP_VIEWS.find(({ id }) => id === props.view)!);
</script>

<template>
  <div class="map-keys">
    <div v-if="shown.keys.length" class="card">
      <strong class="name">{{ shown.name }}</strong>
      <span v-for="key in shown.keys" :key="key.label" class="entry">
        <i class="swatch" :class="key.className"></i>{{ key.label }}
      </span>
      <button type="button" class="back ui-button" @click="emit('control')">返回控制圖</button>
    </div>
    <div class="row">
      <button type="button" class="key ui-button" @click="emit('overview')">總覽</button>
      <button type="button" class="key ui-button" :aria-pressed="named" @click="emit('names')">
        地名
      </button>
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

.key[aria-pressed='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper);
}

.row {
  display: flex;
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

.back {
  margin-top: 4px;
  padding: 3px 8px;
  font-size: 0.74rem;
}
</style>
