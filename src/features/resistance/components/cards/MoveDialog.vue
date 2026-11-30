<script setup lang="ts">
import { computed, ref } from 'vue';
import { sideOf } from '../../data/war/factions';
import { crossesRiver, TERRAIN_DEFENCE, TERRAIN_NAME, terrainOf } from '../../data/map/provinces';
import { RIVER_BONUS } from '../../model/battle/combat';
import type { Province } from '../../model/Province';

const props = defineProps<{
  from: Province;
  to: Province;
  // The government's troops that may go.
  available: number;
  chance: (troops: number) => number;
  strengths: { attack: number; defense: number };
}>();
const emit = defineEmits<{ confirm: [troops: number]; cancel: [] }>();

const troops = ref(props.available);
const isAttack = computed(() => sideOf(props.to.owner) !== 'resistance');
const percent = computed(() => Math.round(props.chance(troops.value) * 100));
// What weighs on the battle, one line each.
const factors = computed(() => {
  const terrain = terrainOf(props.to.id);
  const lines = [
    `戰力：我軍 ${props.strengths.attack.toFixed(2)}，守軍 ${props.strengths.defense.toFixed(2)}`,
    `地形：${TERRAIN_NAME[terrain]}，守方 ×${TERRAIN_DEFENCE[terrain]}`,
  ];
  if (crossesRiver(props.from.id, props.to.id)) lines.push(`渡河：守方 ×${RIVER_BONUS}`);
  return lines;
});

function setHalf(): void {
  troops.value = Math.max(1, Math.floor(props.available / 2));
}
</script>

<template>
  <div class="move-dialog">
    <div class="move-card">
      <h3 class="move-title">
        {{ from.name }} → {{ to.name }}{{ isAttack ? `（進攻，守軍 ${to.total} 萬）` : '（調動）' }}
      </h3>
      <div class="move-count-row">
        <span class="move-count">{{ troops }}</span>
        <span class="move-unit">萬人</span>
      </div>
      <div v-if="isAttack" class="move-odds">
        <span
          >預估勝算約 <strong>{{ percent }}%</strong></span
        >
      </div>
      <ul v-if="isAttack" class="move-factors muted">
        <li v-for="line in factors" :key="line">{{ line }}</li>
      </ul>
      <input
        v-model.number="troops"
        class="ui-range"
        type="range"
        min="1"
        :max="available"
        aria-label="出兵數量"
      />
      <div class="move-quick">
        <button type="button" class="ui-button" @click="troops = 1">1</button>
        <button type="button" class="ui-button" @click="setHalf">一半</button>
        <button type="button" class="ui-button" @click="troops = available">全部</button>
      </div>
      <div class="move-actions">
        <button type="button" class="ui-button" @click="emit('cancel')">取消</button>
        <button type="button" class="ui-button ui-button--solid" @click="emit('confirm', troops)">
          {{ isAttack ? '下令進攻' : '下令調動' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.move-dialog {
  position: fixed;
  inset: 0;
  background: rgba(10, 8, 5, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 55;
  padding: 20px;
}

.move-card {
  width: min(360px, 100%);
  background: var(--table-raised);
  border: 1px solid var(--ui-border-hover);
  box-shadow: 0 14px 50px rgba(0, 0, 0, 0.65);
  padding: 20px 22px;
}

.move-title {
  font-size: 1.02rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  margin-bottom: 14px;
  color: var(--paper);
}

.move-count-row {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  margin-bottom: 6px;
}

.move-count {
  font-size: 2.2rem;
  font-weight: 900;
  color: var(--gold);
}

.move-factors {
  list-style: none;
  margin-top: 4px;
  text-align: center;
  line-height: 1.7;
}

.move-odds {
  text-align: center;
  font-size: 0.86rem;
  color: var(--ui-text-muted);
}

.move-odds strong {
  color: var(--paper);
  font-size: 1.05rem;
}

.move-unit {
  color: var(--ui-text-dim);
  font-size: 0.85rem;
}

input {
  margin: 10px 0 14px;
}

.move-quick {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.move-quick button {
  flex: 1;
  font-size: 0.86rem;
  padding: 7px 0;
}

.move-actions {
  display: flex;
  gap: 10px;
}

.move-actions button {
  flex: 1;
  font-weight: 600;
  font-size: 0.95rem;
  letter-spacing: 0.2em;
  padding: 10px 0;
}
</style>
