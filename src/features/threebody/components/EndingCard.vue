<script setup lang="ts">
import { computed } from 'vue';
import { EPOCHS } from '../data/epochs';
import { OUTCOME_LINES, OUTCOME_NAMES } from '../data/narration';
import type { ChronicleRecord } from '../story/chronicle';
import { outcomeKey } from '../story/narrate';

const props = defineProps<{ record: ChronicleRecord; records: ChronicleRecord[] }>();
const emit = defineEmits<{ observe: []; restart: [] }>();

// Everything every civilisation lived through, the skipped ones included.
const totalYears = computed(() => props.records.reduce((sum, { years }) => sum + years, 0));
</script>

<template>
  <section v-if="record.outcome" class="ending ui-glass">
    <h2>{{ OUTCOME_NAMES[outcomeKey(record.outcome)] }}</h2>
    <p>{{ OUTCOME_LINES[outcomeKey(record.outcome)] }}</p>
    <p class="count">
      歷經 <span>{{ record.number }}</span> 號文明
    </p>
    <p class="detail">
      累計 <span>{{ totalYears.toLocaleString('zh-TW') }}</span> 年 · 最後一輪抵達{{
        EPOCHS[record.peak]?.name
      }}
    </p>
    <div class="actions">
      <button type="button" class="ui-button" @click="emit('observe')">前往觀測站</button>
      <button type="button" class="ui-button" @click="emit('restart')">重新開始紀錄</button>
    </div>
  </section>
</template>

<style scoped>
.ending {
  position: fixed;
  bottom: 6.5rem;
  left: 50%;
  z-index: 1;
  box-sizing: border-box;
  width: min(28rem, calc(100vw - 2rem));
  padding: 1.1rem 1.5rem;
  border-radius: 1.25rem;
  background: var(--ui-panel);
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  text-align: center;
  translate: -50% 0;
  animation: ui-rise-in 0.8s var(--ease-smooth) backwards;
}

h2 {
  margin: 0;
  color: var(--ui-accent);
  font-family: var(--ui-font-title);
  font-size: 1.75rem;
  font-weight: 400;
  letter-spacing: 0.3em;
}

p {
  margin: 0.6rem 0 0;
  font-weight: 300;
  line-height: 1.8;
}

.count {
  margin-top: 0.8rem;
  font-family: var(--ui-font-title);
  font-size: 1.5rem;
  letter-spacing: 0.2em;
}

.count span {
  color: var(--ui-accent);
  font-family: var(--ui-font-mono);
  font-size: 1.5em;
}

.detail {
  margin-top: 0.2rem;
  color: var(--ui-text-dim);
  font-size: 0.85rem;
  letter-spacing: 0.15em;
}

.detail span {
  font-family: var(--ui-font-mono);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 0.9rem;
}

button {
  letter-spacing: 0.2em;
}

@media (prefers-reduced-motion: reduce) {
  .ending {
    animation: none;
  }
}
</style>
