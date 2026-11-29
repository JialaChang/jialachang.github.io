<script setup lang="ts">
import MapLegend from '../map/MapLegend.vue';
import MoveGuide from '../map/MoveGuide.vue';
</script>

<template>
  <div class="guide">
    <section class="main">
      <h3 class="heading">規則要點</h3>
      <MoveGuide />
    </section>
    <section class="legend">
      <h3 class="heading">圖例</h3>
      <MapLegend />
    </section>
  </div>
</template>

<style scoped>
.guide {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 230px;
  align-items: start;
  gap: 24px;
}

.heading {
  font-size: 0.9rem;
  letter-spacing: 0.4em;
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 4px;
  margin-bottom: 8px;
}

/* Too narrow for two columns, so the legend goes underneath. */
@media (max-width: 760px) {
  .guide {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
