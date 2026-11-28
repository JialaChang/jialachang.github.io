<script setup lang="ts">
import { computed } from 'vue';
import { FACTIONS } from '../data/factions';
import { MANPOWER, TERRAIN_NAME, terrainOf } from '../data/provinces';
import { threatsTo } from '../model/borderFronts';
import type { Game } from '../model/Game';
import type { ProvinceId } from '../model/types';

const props = defineProps<{ game: Game; provinceId: ProvinceId | null }>();
const emit = defineEmits<{ factions: [] }>();

const info = computed(() => {
  if (!props.provinceId) return null;
  const province = props.game.get(props.provinceId);
  const ready = props.game.isResting(province.id) ? '（休整中，只能移動）' : '（可行動）';
  const status = province.acted ? '（本回合已行動）' : ready;
  return {
    name: province.name,
    owner: province.owner,
    ownerName: FACTIONS[province.owner].name,
    terrain: TERRAIN_NAME[terrainOf(province.id)],
    // MANPOWER is in millions; Chinese counts in units of ten thousand.
    population: MANPOWER[province.id] * 100,
    garrison: province.army > 0 ? `${province.army} 萬人 ${status}` : '無',
    // Only worth warning of while the province can still be attacked.
    threats: props.game.holds(province.id)
      ? threatsTo(props.game.war.fronts, province.id)
          .map(({ name, troops }) => `${name} ${troops} 萬`)
          .join('、')
      : '',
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
        控制方：<span class="info-owner" :class="`faction-${info.owner}`">{{
          info.ownerName
        }}</span>
      </div>
      <div>地形：{{ info.terrain }}</div>
      <div v-if="info.population">人口：約 {{ info.population }} 萬</div>
      <div>駐軍：{{ info.garrison }}</div>
      <div v-if="info.threats" class="threat faction-jap">邊境敵軍：{{ info.threats }}</div>
      <div class="muted">相鄰省份：{{ info.neighbors }}</div>
      <button type="button" class="more ui-button" @click="emit('factions')">勢力介紹</button>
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

.info-owner {
  color: var(--faction-bright);
}

.threat {
  color: var(--faction-bright);
}

.more {
  margin-top: 10px;
  padding: 3px 12px 3px 15px;
  font-size: 0.78rem;
  letter-spacing: 0.2em;
}
</style>
