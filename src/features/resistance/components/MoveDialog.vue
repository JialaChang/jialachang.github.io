<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Province } from '../model/Province';

const props = defineProps<{ from: Province; to: Province }>();
const emit = defineEmits<{ confirm: [troops: number]; cancel: [] }>();

const troops = ref(props.from.army);
const isAttack = computed(() => props.to.owner !== props.from.owner);

function setHalf(): void {
  troops.value = Math.max(1, Math.floor(props.from.army / 2));
}
</script>

<template>
  <div class="move-dialog">
    <div class="move-card">
      <h3 class="move-title">
        {{ from.name }} → {{ to.name }}{{ isAttack ? `（進攻，守軍 ${to.army} 萬）` : '（調動）' }}
      </h3>
      <div class="move-count-row">
        <span class="move-count">{{ troops }}</span>
        <span class="move-unit">萬人</span>
      </div>
      <input v-model.number="troops" type="range" min="1" :max="from.army" aria-label="出兵數量" />
      <div class="move-quick">
        <button type="button" @click="troops = 1">1</button>
        <button type="button" @click="setHalf">一半</button>
        <button type="button" @click="troops = from.army">全部</button>
      </div>
      <div class="move-actions">
        <button type="button" class="btn-ghost" @click="emit('cancel')">取消</button>
        <button type="button" class="btn-solid" @click="emit('confirm', troops)">
          {{ isAttack ? '進攻' : '出發' }}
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
  z-index: 40;
  padding: 20px;
}

.move-card {
  width: min(360px, 100%);
  background: #201c15;
  border: 1px solid rgba(227, 217, 188, 0.35);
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

.move-unit {
  color: rgba(227, 217, 188, 0.6);
  font-size: 0.85rem;
}

input[type='range'] {
  width: 100%;
  accent-color: var(--gold);
  margin: 10px 0 14px;
}

.move-quick {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.move-quick button {
  flex: 1;
  font-family: inherit;
  font-size: 0.86rem;
  padding: 7px 0;
  background: none;
  border: 1px solid rgba(227, 217, 188, 0.35);
  color: var(--paper);
  cursor: pointer;
}

.move-quick button:hover {
  background: rgba(227, 217, 188, 0.12);
}

.move-actions {
  display: flex;
  gap: 10px;
}

.move-actions button {
  flex: 1;
  font-family: inherit;
  font-weight: 600;
  font-size: 0.95rem;
  letter-spacing: 0.2em;
  padding: 10px 0;
  cursor: pointer;
}

.move-actions .btn-ghost {
  background: none;
  border: 1px solid rgba(227, 217, 188, 0.35);
  color: rgba(227, 217, 188, 0.75);
}

.move-actions .btn-solid {
  background: var(--paper);
  border: none;
  color: var(--table);
}

.move-actions .btn-solid:hover {
  background: #fff3d6;
}
</style>
