<script setup lang="ts">
import { computed } from 'vue';
import { sideOf } from '../../data/factions';
import type { Game } from '../../model/Game';
import { supplyStatus, type SupplyStatus } from '../../model/supply';
import { SUPPLY_NAME } from '../../data/mapViews';

const props = defineProps<{ game: Game }>();
const emit = defineEmits<{ show: [] }>();

const lists = computed(() => {
  const supplied = props.game.supplied();
  const provinces = Array.from(props.game.provinces.values());
  const named = (side: 'resistance' | 'japan', status: SupplyStatus) =>
    provinces
      .filter(
        ({ id, owner }) =>
          sideOf(owner) === side && supplyStatus(props.game, id, supplied) === status,
      )
      .map(({ name }) => name)
      .join('、') || '無';
  return [
    { side: 'resistance' as const, title: '我方' },
    { side: 'japan' as const, title: '日方' },
  ].map(({ side, title }) => ({
    title,
    cut: named(side, 'cut'),
    blocked: named(side, 'blocked'),
  }));
});
</script>

<template>
  <div class="supply">
    <section>
      <h3 class="heading">補給規則</h3>
      <ul class="rules">
        <li>我方由首都、預備首都與各軍根據地補給。</li>
        <li>日軍由港口、遼寧與境外登陸處補給。</li>
        <li>補給只能經己方或盟軍的土地傳遞。</li>
        <li>敵軍佔有省內院轄市時，該省不能徵兵，補給也過不去。</li>
        <li>斷補給：戰力八折，每月減員一成，不能徵兵。</li>
      </ul>
      <button type="button" class="show ui-button" @click="emit('show')">在地圖上查看</button>
    </section>
    <section>
      <div v-for="list in lists" :key="list.title" class="side">
        <h3 class="heading">{{ list.title }}</h3>
        <p class="line">{{ SUPPLY_NAME.cut }}：{{ list.cut }}</p>
        <p class="line">{{ SUPPLY_NAME.blocked }}：{{ list.blocked }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.supply {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  align-items: start;
  gap: 24px;
}

.heading {
  font-size: 0.9rem;
  letter-spacing: 0.4em;
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 4px;
  margin-bottom: 8px;
}

.rules {
  padding-left: 1.4em;
  font-size: 0.82rem;
  line-height: 1.8;
}

.show {
  margin-top: 12px;
  padding: 6px 14px;
  font-size: 0.82rem;
  letter-spacing: 0.2em;
}

.side {
  margin-bottom: 14px;
}

.line {
  font-size: 0.82rem;
  line-height: 1.8;
}
</style>
