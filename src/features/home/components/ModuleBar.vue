<script setup lang="ts">
// One status row: a label with a bar of cells, or a single proportional bar.
withDefaults(
  defineProps<{ label: string; online: number; total: number; continuous?: boolean }>(),
  { continuous: false },
);
</script>

<template>
  <div class="modules">
    <span class="label">{{ label }}</span>
    <div v-if="continuous" class="track" aria-hidden="true">
      <i :style="{ width: `${(online / total) * 100}%` }" />
    </div>
    <div v-else class="cells" aria-hidden="true">
      <i v-for="index in total" :key="index" :class="{ online: index <= online }" />
    </div>
  </div>
</template>

<style scoped>
.modules {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  white-space: nowrap;
}

.cells,
.track {
  display: flex;
  flex: 1;
  gap: 2px;
  height: 6px;
}

.cells i {
  flex: 1;
  border: 1px solid var(--ui-accent-soft);
}

.track {
  background: var(--ui-accent-soft);
}

.cells i.online,
.track i {
  border: 0;
  background: var(--ui-accent);
  opacity: 0.75;
}
</style>
