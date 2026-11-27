<script setup lang="ts">
import { PAGE_PATHS } from '@/router/paths';
import { NATION_NAME } from '../data/scenario';
import type { NationId } from '../model/types';

defineProps<{ faction: NationId; turn: number; ended: boolean }>();
const emit = defineEmits<{ endTurn: [] }>();
</script>

<template>
  <header class="topbar">
    <h1 class="title">抗戰到底<span class="title-year">・一九三七</span></h1>
    <div class="turn-box">
      <span class="turn-label">當前行動方</span>
      <span class="turn-faction" :class="faction">{{ NATION_NAME[faction] }}</span>
      <span class="turn-label">第 {{ turn }} 回合</span>
      <button type="button" class="end-turn-btn" :disabled="ended" @click="emit('endTurn')">
        結束回合
      </button>
    </div>
    <RouterLink class="home-btn" :to="PAGE_PATHS.home">返回主頁</RouterLink>
  </header>
</template>

<style scoped>
.topbar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  padding: 14px 24px;
  border-bottom: 1px solid rgba(227, 217, 188, 0.18);
}

.title {
  font-weight: 900;
  font-size: 1.55rem;
  letter-spacing: 0.35em;
  color: var(--paper);
}

.title-year {
  font-weight: 400;
  font-size: 1rem;
  letter-spacing: 0.25em;
  color: rgba(227, 217, 188, 0.55);
}

.turn-box {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 0.9rem;
  justify-self: center;
}

.turn-label {
  color: rgba(227, 217, 188, 0.55);
  letter-spacing: 0.1em;
}

.turn-faction {
  font-weight: 900;
  font-size: 1.05rem;
  letter-spacing: 0.2em;
  padding: 4px 14px;
  border: 1.5px solid currentColor;
}

.turn-faction.roc {
  color: #7fa8d4;
}
.turn-faction.jap {
  color: #d97b6b;
}

.end-turn-btn {
  font-family: inherit;
  font-weight: 600;
  font-size: 0.9rem;
  letter-spacing: 0.25em;
  padding: 8px 20px 8px 24px; /* offsets the trailing letter-spacing */
  color: var(--table);
  background: var(--paper);
  border: none;
  cursor: pointer;
  transition: background 0.15s ease;
}

.end-turn-btn:hover {
  background: #fff3d6;
}
.end-turn-btn:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}

.home-btn {
  justify-self: end;
  font-family: inherit;
  font-weight: 600;
  font-size: 0.9rem;
  letter-spacing: 0.25em;
  padding: 8px 16px 8px 20px; /* offsets the trailing letter-spacing */
  color: rgba(227, 217, 188, 0.75);
  background: none;
  border: 1px solid rgba(227, 217, 188, 0.35);
  text-decoration: none;
  transition:
    color 0.15s ease,
    background 0.15s ease;
}

.home-btn:hover {
  color: var(--paper);
  background: rgba(227, 217, 188, 0.12);
}

.home-btn:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}

/* Two rows: title and home button, then the turn info centred below. */
@media (max-width: 980px) {
  .topbar {
    grid-template-columns: 1fr auto;
  }
  .turn-box {
    grid-column: 1 / -1;
    grid-row: 2;
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>
