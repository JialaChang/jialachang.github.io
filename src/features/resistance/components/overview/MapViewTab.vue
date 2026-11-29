<script setup lang="ts">
import { MAP_VIEWS, type MapView } from '../../data/map/mapViews';

defineProps<{ current: MapView }>();
const emit = defineEmits<{ pick: [view: MapView] }>();
</script>

<template>
  <div class="views">
    <button
      v-for="view in MAP_VIEWS"
      :key="view.id"
      type="button"
      class="view ui-button"
      :aria-pressed="view.id === current"
      @click="emit('pick', view.id)"
    >
      <strong>{{ view.name }}</strong>
      <span>{{ view.description }}</span>
    </button>
  </div>
</template>

<style scoped>
.views {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 10px;
}

.view {
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 14px;
  text-align: left;
  line-height: 1.7;
}

.view strong {
  font-size: 1rem;
  letter-spacing: 0.25em;
}

.view span {
  font-size: 0.8rem;
}

.view[aria-pressed='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper-card);
}
</style>
