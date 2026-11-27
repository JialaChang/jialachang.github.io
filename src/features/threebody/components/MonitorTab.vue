<script setup lang="ts">
import type { StarReadout } from '../composables/useThreeBody';
import { STARS } from '../data/stars';

defineProps<{ readouts: StarReadout[] }>();

const toHex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
</script>

<template>
  <div
    v-for="(star, index) in STARS"
    :key="star.name"
    class="data-card"
    :style="{ borderLeft: `4px solid ${toHex(star.color)}` }"
  >
    <div class="data-title">{{ star.name }}</div>
    <div class="data-row">
      Pos: <span>{{ readouts[index]?.position }}</span>
    </div>
    <div class="data-row">
      Vel: <span>{{ readouts[index]?.velocity }}</span>
    </div>
  </div>
</template>

<style scoped>
.data-card {
  width: 70%;
  background: var(--input-color);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  padding: 1rem 1.1rem;
  margin-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  box-sizing: border-box;
}

.data-title {
  font-weight: 400;
  font-size: 1rem;
  letter-spacing: 0.08em;
  color: var(--text-color);
  margin-bottom: 0.2rem;
}

.data-row {
  font-size: 0.85rem;
  color: var(--text-dim);
}

.data-row span {
  float: right;
  color: var(--text-color);
  font-family: Consolas, 'SF Mono', monospace;
  font-variant-numeric: tabular-nums;
}
</style>
