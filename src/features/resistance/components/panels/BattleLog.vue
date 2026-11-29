<script setup lang="ts">
import type { LogEntry } from '../../composables/useResistanceGame';
import type { EventKind } from '../../model/types';

defineProps<{ entries: LogEntry[] }>();

const HIGHLIGHT: Partial<Record<EventKind, string>> = {
  battleWin: 'log-battle',
  battleLose: 'log-battle',
  capitalFell: 'log-capture',
  gameOver: 'log-capture',
  bulletin: 'log-news',
  decision: 'log-news',
  warning: 'log-warning',
};
</script>

<template>
  <ul class="battle-log ui-scroll">
    <li v-for="entry in entries" :key="entry.id" :class="HIGHLIGHT[entry.kind]">
      <span class="log-turn">第{{ entry.turn }}回合</span>{{ entry.text }}
    </li>
  </ul>
</template>

<style scoped>
.battle-log {
  flex: 1;
  min-height: 0;
  list-style: none;
  font-size: 0.84rem;
  line-height: 1.7;
}

li {
  padding: 6px 0;
  border-bottom: 1px dashed var(--ui-border);
  color: var(--ui-text-muted);
}

.log-turn {
  color: var(--ui-text-dim);
  margin-right: 6px;
  font-size: 0.78rem;
}

li.log-battle {
  color: #e2a08f;
}
li.log-capture {
  color: #ffd977;
}
li.log-warning {
  color: #ffd977;
  font-style: italic;
}
li.log-news {
  color: var(--paper);
  font-weight: 600;
}
</style>
