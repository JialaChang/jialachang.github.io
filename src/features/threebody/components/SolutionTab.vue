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
  background: var(--input-color);
  border: 1px solid var(--input-border);
  color: var(--text-color);
  padding: 0.85rem 1rem;
  border-radius: 10px;
  cursor: pointer;
  font-family: inherit;
  font-size: 0.9rem;
  letter-spacing: 0.05em;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.15s ease;
}

button:hover {
  background: var(--accent-soft);
  border-color: var(--accent-glow);
  box-shadow: 0 0 16px rgba(124, 158, 255, 0.15);
  transform: translateY(-1px);
}

button:active {
  transform: translateY(0) scale(0.98);
}
</style>
