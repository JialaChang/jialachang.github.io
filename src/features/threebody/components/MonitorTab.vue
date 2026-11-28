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
  width: 85%;
  background: var(--ui-surface);
  border: 1px solid var(--ui-border);
  border-radius: 10px;
  padding: 1rem 1.1rem;
  margin-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  box-sizing: border-box;
}

.data-title {
  font-weight: 700;
  font-size: 0.95rem;
  letter-spacing: 0.08em;
  color: var(--ui-text);
  margin-bottom: 0.2rem;
}

.data-row {
  font-size: 0.85rem;
  color: var(--ui-text-dim);
}

.data-row span {
  float: right;
  color: var(--ui-text);
  font-family: var(--ui-font-mono);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
</style>
