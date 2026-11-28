<script setup lang="ts">
import { computed } from 'vue';
import type { Game } from '../model/Game';
import type { ProvinceId } from '../model/types';

const props = defineProps<{ game: Game; provinceId: ProvinceId | null }>();

const info = computed(() => {
  if (!props.provinceId) return null;
  const province = props.game.get(props.provinceId);
  const status = province.acted ? '（本回合已行動）' : '（可行動）';
  return {
    name: province.name,
    owner: province.owner,
    ownerName: props.game.nations[province.owner].name,
    garrison: province.army > 0 ? `${province.army} 萬人 ${status}` : '無',
    neighbors: props.game
      .neighborsOf(province.id)
      .map((id) => props.game.get(id).name)
      .join('、'),
  };
});
</script>

<template>
  <div class="province-info">
    <template v-if="info">
      <div class="info-name">{{ info.name }}</div>
      <div>
        控制方：<span class="info-owner" :class="info.owner">{{ info.ownerName }}</span>
      </div>
      <div>駐軍：{{ info.garrison }}</div>
      <div class="muted">相鄰省份：{{ info.neighbors }}</div>
    </template>
    <p v-else class="muted">點選地圖上的省份以查看情報。</p>
  </div>
</template>

<style scoped>
.province-info {
  font-size: 0.92rem;
  line-height: 1.8;
}

.info-name {
  font-size: 1.25rem;
  font-weight: 900;
  letter-spacing: 0.3em;
}

.info-owner.roc {
  color: var(--roc-bright);
}
.info-owner.jap {
  color: var(--japan-bright);
}
</style>
