<script setup lang="ts">
import { SPECIAL_SOLUTIONS, type Solution } from '../data/solutions';

const emit = defineEmits<{ select: [solution: Solution] }>();
</script>

<template>
  <div class="solution-list ui-scroll">
    <button
      v-for="solution in SPECIAL_SOLUTIONS"
      :key="solution.name"
      type="button"
      class="ui-button"
      @click="emit('select', solution)"
    >
      <span class="name">{{ solution.name }}</span>
      <span class="description">{{ solution.description }}</span>
    </button>
  </div>
</template>

<style scoped>
.solution-list {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  min-height: 0;
  gap: 0.75rem;
  margin-top: 0.75rem;
  padding: 0.25rem 2rem;
}

button {
  --ui-radius: 10px;
  flex-direction: column;
  align-items: flex-start;
  flex-shrink: 0;
  gap: 0.3rem;
  padding: 0.75rem 1rem;
  text-align: left;
}

.name {
  font-size: 0.95rem;
  letter-spacing: 0.08em;
}

.description {
  color: var(--ui-text-dim);
  font-size: 0.75rem;
  line-height: 1.5;
}
</style>
