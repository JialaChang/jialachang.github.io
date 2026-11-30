<script setup lang="ts">
import { computed } from 'vue';
import { FACTIONS } from '../../data/war/factions';
import { SUPPLY_NAME } from '../../data/map/mapViews';
import { MANPOWER, TERRAIN_NAME, terrainOf } from '../../data/map/provinces';
import { threatsTo } from '../../model/abroad/borderFronts';
import type { Game } from '../../model/Game';
import { supplyStatus } from '../../model/economy/supply';
import type { ProvinceId } from '../../model/types';

const props = defineProps<{ game: Game; provinceId: ProvinceId | null }>();
const emit = defineEmits<{
  factions: [];
  province: [id: ProvinceId];
  cancelOrder: [fromId: ProvinceId, toId: ProvinceId];
}>();

const info = computed(() => {
  if (!props.provinceId) return null;
  const province = props.game.get(props.provinceId);
  const garrisons = province.garrisons().map(([id, { army }]) => ({
    id,
    text: `${FACTIONS[id].name} ${army} 萬`,
  }));
  // What the government has ordered out of here this month.
  const orders = props.game.orders
    .filter(({ fromId }) => fromId === province.id)
    .map(({ toId, troops }) => ({
      toId,
      text: `${props.game.isAttack('roc', toId) ? '進攻' : '調往'}${props.game.get(toId).name} ${troops} 萬`,
    }));
  const supply = supplyStatus(props.game, province.id, props.game.supplied());
  return {
    id: province.id,
    supply: supply === 'neutral' ? '' : SUPPLY_NAME[supply],
    cut: supply === 'cut',
    band: props.game.war.bands[province.id] ?? 0,
    name: province.name,
    owner: province.owner,
    ownerName: FACTIONS[province.owner].name,
    terrain: TERRAIN_NAME[terrainOf(province.id)],
    // MANPOWER is in millions; Chinese counts in units of ten thousand.
    population: MANPOWER[province.id] * 100,
    garrisons,
    orders,
    // Only worth warning of while the province can still be attacked.
    threats: props.game.holds(province.id)
      ? threatsTo(props.game.war.fronts, province.id)
          .map(({ name, troops }) => `${name} ${troops} 萬`)
          .join('、')
      : '',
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
      <div>駐軍：{{ info.garrisons.length ? '' : '無' }}</div>
      <ul v-if="info.garrisons.length" class="garrisons">
        <li v-for="garrison in info.garrisons" :key="garrison.id" :class="`faction-${garrison.id}`">
          {{ garrison.text }}
        </li>
      </ul>
      <div v-if="info.orders.length">本月命令：</div>
      <ul v-if="info.orders.length" class="garrisons">
        <li v-for="order in info.orders" :key="order.toId" class="order">
          {{ order.text }}
          <button
            type="button"
            class="cancel ui-button"
            @click="emit('cancelOrder', info.id, order.toId)"
          >
            取消
          </button>
        </li>
      </ul>
      <div v-if="info.threats" class="threat faction-jap">邊境敵軍：{{ info.threats }}</div>
      <div v-if="info.supply" :class="{ 'threat faction-jap': info.cut }">
        補給：{{ info.supply }}
      </div>
      <div v-if="info.band">游擊隊：{{ info.band }} 萬</div>
      <div class="actions">
        <button type="button" class="more ui-button" @click="emit('province', info.id)">
          省份介紹
        </button>
        <button type="button" class="more ui-button" @click="emit('factions')">勢力介紹</button>
      </div>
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

.garrisons {
  list-style: none;
  padding-left: 1em;
}

.garrisons li {
  color: var(--faction-bright);
}

.threat {
  color: var(--faction-bright);
}

.order {
  color: var(--ink);
}

.cancel {
  margin-left: 8px;
  padding: 0 8px;
  font-size: 0.8rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.more {
  padding: 3px 12px 3px 15px;
  font-size: 0.78rem;
  letter-spacing: 0.2em;
}
</style>
