<script setup lang="ts">
import { computed } from 'vue';
import { dateLabel } from '../../data/war/calendar';
import { FACTIONS } from '../../data/war/factions';
import { SUPPLY_NAME } from '../../data/map/mapViews';
import { PROVINCE_INTRO, REGIONS } from '../../data/news/provinceIntros';
import { MANPOWER, TERRAIN_NAME, terrainOf } from '../../data/map/provinces';
import { PROVINCE_NAME } from '../../data/war/scenario';
import type { Game } from '../../model/Game';
import { supplyStatus } from '../../model/economy/supply';
import type { ProvinceId } from '../../model/types';
import ProvinceLocator from './ProvinceLocator.vue';

const props = defineProps<{ game: Game }>();
const picked = defineModel<ProvinceId>('province', { required: true });

const detail = computed(() => {
  const province = props.game.get(picked.value);
  const intro = PROVINCE_INTRO[province.id]!;
  const status = supplyStatus(props.game, province.id, props.game.supplied());
  return {
    name: province.name,
    owner: province.owner,
    facts: [
      { label: '控制方', value: FACTIONS[province.owner].name },
      { label: '地形', value: TERRAIN_NAME[terrainOf(province.id)] },
      // MANPOWER is in millions; Chinese counts in units of ten thousand.
      { label: '人口', value: `約 ${MANPOWER[province.id] * 100} 萬` },
      { label: '補給', value: SUPPLY_NAME[status] },
    ].filter(({ label }) => label !== '人口' || MANPOWER[province.id] > 0),
    land: intro.land,
    history: intro.history
      .filter(({ turn }) => turn <= props.game.turnNumber)
      .map(({ turn, text }) => ({ turn, date: dateLabel(turn), text })),
  };
});
</script>

<template>
  <div class="provinces">
    <nav class="index ui-scroll" aria-label="省份列表">
      <div v-for="region in REGIONS" :key="region.name" class="region">
        <h4 class="region-name">{{ region.name }}</h4>
        <button
          v-for="id in region.provinces"
          :key="id"
          type="button"
          class="pick ui-button"
          :aria-pressed="id === picked"
          @click="picked = id"
        >
          {{ PROVINCE_NAME[id] }}
        </button>
      </div>
    </nav>
    <article class="detail ui-scroll">
      <h3 class="name">{{ detail.name }}</h3>
      <dl class="facts">
        <div v-for="fact in detail.facts" :key="fact.label">
          <dt>{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>
      <p class="land">{{ detail.land }}</p>
      <template v-if="detail.history.length">
        <h4 class="chronicle-title">史實紀事</h4>
        <ol class="chronicle">
          <li v-for="entry in detail.history" :key="entry.text">
            <time>{{ entry.date }}</time>
            <span>{{ entry.text }}</span>
          </li>
        </ol>
      </template>
      <div class="map">
        <ProvinceLocator :picked="picked" @pick="picked = $event" />
      </div>
    </article>
  </div>
</template>

<style scoped>
.provinces {
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(150px, 230px) 1fr;
  grid-template-rows: minmax(0, 1fr);
  gap: 18px;
}

.index,
.detail {
  overflow-y: auto;
  padding-right: 6px;
}

.region {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 12px;
}

.region-name {
  flex-basis: 100%;
  font-size: 0.72rem;
  letter-spacing: 0.3em;
  color: var(--ui-text-dim);
}

.pick {
  padding: 3px 8px;
  font-size: 0.8rem;
}

.pick[aria-pressed='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper-card);
}

.detail {
  display: flex;
  flex-direction: column;
}

/* Kept at their own height, so the list scrolls with the text instead of squashing. */
.detail > * {
  flex: none;
}

/* The map takes whatever room the text leaves, and never less than it can be read at. */
.detail > .map {
  flex: 1 0 280px;
  min-height: 0;
  margin-top: 12px;
  position: relative;
}

.map > * {
  position: absolute;
  inset: 0;
}

.name {
  font-size: 1.35rem;
  font-weight: 900;
  letter-spacing: 0.3em;
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin: 6px 0 10px;
  font-size: 0.82rem;
}

.facts div {
  display: flex;
  gap: 8px;
}

.facts dt {
  color: var(--ui-text-dim);
}

.facts dd {
  font-weight: 600;
}

.land {
  max-width: 38em;
  font-size: 0.9rem;
  line-height: 2;
}

.chronicle-title {
  margin: 14px 0 6px;
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 4px;
  font-size: 0.85rem;
  letter-spacing: 0.35em;
}

.chronicle {
  list-style: none;
  max-width: 38em;
  font-size: 0.84rem;
  line-height: 1.8;
}

.chronicle li {
  display: grid;
  grid-template-columns: 11em 1fr;
  gap: 10px;
  padding: 3px 0;
}

.chronicle time {
  color: var(--ui-text-dim);
}

@media (max-width: 560px) {
  .provinces {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 2fr) minmax(0, 3fr);
  }

  .chronicle li {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
}
</style>
