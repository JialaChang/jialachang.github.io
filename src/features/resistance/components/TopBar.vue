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
      <span class="turn-label">當前行動方</span>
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
  padding: 14px 24px;
  border-bottom: 1px solid var(--ui-border);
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
  color: var(--ui-text-dim);
}

.turn-box {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 0.9rem;
  justify-self: center;
}

.turn-label {
  color: var(--ui-text-dim);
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
  color: var(--roc-bright);
}
.turn-faction.jap {
  color: var(--japan-bright);
}

.end-turn-btn,
.home-btn {
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.25em;
  padding: 8px 16px 8px 20px; /* offsets the trailing letter-spacing */
}

.home-btn {
  justify-self: end;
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
