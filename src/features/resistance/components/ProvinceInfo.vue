<script setup lang="ts">
import { computed } from 'vue';
import { FACTIONS } from '../data/factions';
import { CHUAN_AFTER_HANDOVER, FACTION_INTRO, NEUTRAL_INTRO } from '../data/introductions';
import { MANPOWER, TERRAIN_NAME, terrainOf } from '../data/provinces';
import type { Game } from '../model/Game';
import type { NationId, ProvinceId } from '../model/types';

const props = defineProps<{ game: Game; provinceId: ProvinceId | null }>();

const info = computed(() => {
  if (!props.provinceId) return null;
  const province = props.game.get(props.provinceId);
  const ready = props.game.isResting(province.id) ? '（休整中，只能移動）' : '（可行動）';
  const status = province.acted ? '（本回合已行動）' : ready;
  const handedOver = props.game.nations.roc.capital?.locId === 'chongqing';
  const factionIntro = (owner: Exclude<NationId, 'neutral'>) =>
    owner === 'chuan' && handedOver ? CHUAN_AFTER_HANDOVER : FACTION_INTRO[owner];
  return {
    name: province.name,
    owner: province.owner,
    ownerName: FACTIONS[province.owner].name,
    intro: province.owner === 'neutral' ? NEUTRAL_INTRO[province.id] : factionIntro(province.owner),
    terrain: TERRAIN_NAME[terrainOf(province.id)],
    // MANPOWER is in millions; Chinese counts in units of ten thousand.
    population: MANPOWER[province.id] * 100,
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
        控制方：<span class="info-owner" :class="`faction-${info.owner}`">{{
          info.ownerName
        }}</span>
      </div>
      <div>地形：{{ info.terrain }}</div>
      <div v-if="info.population">人口：約 {{ info.population }} 萬</div>
      <div>駐軍：{{ info.garrison }}</div>
      <div class="muted">相鄰省份：{{ info.neighbors }}</div>
      <p v-if="info.intro" class="intro">{{ info.intro }}</p>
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

.intro {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed var(--ui-border);
  font-size: 0.84rem;
  color: var(--ui-text-muted);
}
</style>
