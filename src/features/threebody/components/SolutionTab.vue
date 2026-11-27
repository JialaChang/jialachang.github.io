<script setup lang="ts">
import { SPECIAL_SOLUTIONS, type Solution } from '../data/solutions';

const emit = defineEmits<{ select: [solution: Solution] }>();
</script>

<template>
  <div class="solution-list">
    <button
      v-for="solution in SPECIAL_SOLUTIONS"
      :key="solution.name"
      type="button"
      class="ui-button"
      @click="emit('select', solution)"
    >
      {{ solution.name }}
    </button>
  </div>
</template>

<style scoped>
.solution-list {
  display: flex;
  flex-direction: column;
  width: 80%;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

button {
  --ui-radius: 10px;
  padding: 0.85rem 1rem;
  font-size: 0.9rem;
  letter-spacing: 0.05em;
}
</style>
