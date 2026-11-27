<script setup lang="ts">
// The line that introduces a target, set apart above its readings.
defineProps<{ text: string }>();
</script>

<template>
  <p class="lead">{{ text }}</p>
</template>

<style scoped>
.lead {
  margin: 0;
  padding-block: 0.6rem;
  border-block: 1px solid var(--ui-border);
  font-family: var(--font-serif);
  font-size: 0.85rem;
  line-height: 1.7;
  letter-spacing: 0.12em;
}
</style>
