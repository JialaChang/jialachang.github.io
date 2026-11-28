<script setup lang="ts">
import { EPOCHS } from '../data/epochs';
import { OUTCOME_NAMES } from '../data/narration';
import { isFinale, type ChronicleRecord } from '../story/chronicle';
import { outcomeKey } from '../story/narrate';

defineProps<{ records: ChronicleRecord[] }>();
</script>

<template>
  <p v-if="!records.length" class="empty">尚無紀錄</p>
  <!-- Newest first. -->
  <ol v-else class="archive ui-scroll">
    <li
      v-for="record in [...records].reverse()"
      :key="record.number"
      :class="{ finale: isFinale(record.outcome) }"
    >
      <p class="title">
        <span>第 {{ record.number }} 號文明</span>
        <span class="years">{{ record.years }} 年</span>
      </p>
      <p class="fate">
        {{ EPOCHS[record.peak]?.name }} ·
        {{ OUTCOME_NAMES[record.outcome ? outcomeKey(record.outcome) : 'skipped'] }}
      </p>
    </li>
  </ol>
</template>

<style scoped>
.empty {
  margin-top: 2rem;
  color: var(--ui-text-dim);
  font-size: 0.85rem;
  letter-spacing: 0.2em;
}

.archive {
  align-self: stretch;
  min-height: 0;
  margin: 0.75rem 0 0;
  padding: 0 2rem;
  list-style: none;
}

li {
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--ui-border);
}

li.finale .fate {
  color: var(--ui-accent);
}

p {
  margin: 0;
}

.title {
  display: flex;
  justify-content: space-between;
  font-size: 0.9rem;
  letter-spacing: 0.1em;
}

.years {
  color: var(--ui-text-dim);
  font-family: var(--ui-font-mono);
  font-size: 0.75rem;
}

.fate {
  margin-top: 0.3rem;
  color: var(--ui-text-dim);
  font-size: 0.8rem;
}
</style>
