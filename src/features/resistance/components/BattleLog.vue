<script setup lang="ts">
import type { LogEntry } from '../composables/useResistanceGame';
import type { EventKind } from '../model/types';

defineProps<{ entries: LogEntry[] }>();

const HIGHLIGHT: Partial<Record<EventKind, string>> = {
  battleWin: 'log-battle',
  battleLose: 'log-battle',
  capitalFell: 'log-capture',
  gameOver: 'log-capture',
};
</script>

<template>
  <ul class="battle-log">
    <li v-for="entry in entries" :key="entry.id" :class="HIGHLIGHT[entry.kind]">
      <span class="log-turn">第{{ entry.turn }}回合</span>{{ entry.text }}
    </li>
  </ul>
</template>

<style scoped>
.battle-log {
  list-style: none;
  overflow-y: auto;
  max-height: 260px;
  font-size: 0.84rem;
  line-height: 1.7;
  scrollbar-width: thin;
  scrollbar-color: rgba(227, 217, 188, 0.35) rgba(227, 217, 188, 0.06);
}

/* Fallback for browsers without scrollbar-width / scrollbar-color. */
.battle-log::-webkit-scrollbar {
  width: 6px;
}
.battle-log::-webkit-scrollbar-track {
  background: rgba(227, 217, 188, 0.06);
}
.battle-log::-webkit-scrollbar-thumb {
  background: rgba(227, 217, 188, 0.3);
  border-left: 1px solid rgba(23, 20, 15, 0.6);
}
.battle-log::-webkit-scrollbar-thumb:hover {
  background: rgba(227, 217, 188, 0.5);
}

li {
  padding: 6px 0;
  border-bottom: 1px dashed rgba(227, 217, 188, 0.14);
  color: rgba(227, 217, 188, 0.85);
}

.log-turn {
  color: rgba(227, 217, 188, 0.4);
  margin-right: 6px;
  font-size: 0.78rem;
}

li.log-battle {
  color: #e2a08f;
}
li.log-capture {
  color: #ffd977;
}
</style>
