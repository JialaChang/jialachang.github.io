<script setup lang="ts">
import HomeLink from '@/components/HomeLink.vue';
import { NATION_NAME } from '../data/scenario';
import type { NationId } from '../model/types';

defineProps<{ faction: NationId; turn: number; ended: boolean }>();
const emit = defineEmits<{ endTurn: [] }>();
</script>

<template>
  <header class="topbar">
    <h1 class="title">抗戰到底<span class="title-year">・一九三七</span></h1>
    <div class="turn-box">
      <span class="turn-label turn-prompt">當前行動方</span>
      <span class="turn-faction" :class="faction">{{ NATION_NAME[faction] }}</span>
      <span class="turn-label">第 {{ turn }} 回合</span>
      <button
        type="button"
        class="end-turn-btn ui-button ui-button--solid"
        :disabled="ended"
        @click="emit('endTurn')"
      >
        結束回合
      </button>
    </div>
    <HomeLink class="home-btn ui-button" />
  </header>
</template>

<style scoped>
.topbar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  padding: 9px 20px;
  border-bottom: 1px solid var(--ui-border);
}

.title {
  font-weight: 900;
  font-size: 1.35rem;
  letter-spacing: 0.3em;
  white-space: nowrap;
  color: var(--paper);
}

.title-year {
  font-weight: 400;
  font-size: 0.9rem;
  letter-spacing: 0.2em;
  color: var(--ui-text-dim);
}

.turn-box {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 0.9rem;
  white-space: nowrap;
  justify-self: center;
}

.turn-label {
  color: var(--ui-text-dim);
  letter-spacing: 0.1em;
}

.turn-faction {
  font-weight: 900;
  font-size: 1rem;
  letter-spacing: 0.2em;
  padding: 2px 8px 2px 12px;
  border: 1.5px solid currentColor;
}

.turn-faction.roc {
  color: var(--roc-bright);
}
.turn-faction.jap {
  color: var(--japan-bright);
}

.end-turn-btn,
.home-btn {
  font-size: 0.88rem;
  font-weight: 600;
  letter-spacing: 0.25em;
  white-space: nowrap;
  padding: 6px 12px 6px 16px; /* offsets the trailing letter-spacing */
}

.home-btn {
  justify-self: end;
}

/* Two rows: title and home button, then the turn info centred below. */
@media (max-width: 980px) {
  .topbar {
    grid-template-columns: 1fr auto;
    gap: 8px 12px;
    padding: 8px 12px;
  }
  .turn-box {
    grid-column: 1 / -1;
    grid-row: 2;
    justify-content: center;
  }
}

@media (max-width: 760px) {
  .title {
    font-size: 1.15rem;
    letter-spacing: 0.15em;
  }
  .title-year,
  .turn-prompt {
    display: none;
  }
}
</style>
