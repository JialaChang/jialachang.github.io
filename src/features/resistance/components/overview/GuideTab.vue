<script setup lang="ts">
import MapLegend from '../MapLegend.vue';
import MoveGuide from '../MoveGuide.vue';
</script>

<template>
  <div class="guide">
    <section>
      <h3 class="heading">圖例</h3>
      <MapLegend />
    </section>
    <section>
      <h3 class="heading">行動指示</h3>
      <MoveGuide />
    </section>
  </div>
</template>

<style scoped>
.guide {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 340px));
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
</style>
