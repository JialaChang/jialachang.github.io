<script setup lang="ts">
import { computed } from 'vue';
import { BULLETINS } from '../../data/news/bulletins';
import { dateLabel } from '../../data/war/calendar';
import type { Game } from '../../model/Game';
import TrendChart from './TrendChart.vue';

const props = defineProps<{ game: Game }>();

const turns = computed(() => props.game.history.map(({ turn }) => turn));

const troops = computed(() => [
  { name: '我方', className: 'series-ours', values: props.game.history.map((s) => s.resistance) },
  { name: '日軍', className: 'series-japan', values: props.game.history.map((s) => s.japan) },
]);

const land = computed(() => [
  { name: '我方', className: 'series-ours', values: props.game.history.map((s) => s.held) },
]);

// Newest first, as in the battle log.
const timeline = computed(() =>
  props.game.chronicle
    .map(({ turn, id }) => ({
      id,
      date: BULLETINS[id].date ?? dateLabel(turn),
      headline: BULLETINS[id].headline,
    }))
    .reverse(),
);
</script>

<template>
  <div class="war">
    <div class="charts">
      <TrendChart title="兵力（萬）" :turns="turns" :series="troops" />
      <TrendChart
        :title="`守住省市（共 ${game.holdings.total}）`"
        :turns="turns"
        :series="land"
        :ceiling="game.holdings.total"
      />
      <details class="table">
        <summary>數字表</summary>
        <table>
          <thead>
            <tr>
              <th>月份</th>
              <th>我方（萬）</th>
              <th>日軍（萬）</th>
              <th>省市</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in [...game.history].reverse()" :key="entry.turn">
              <td>{{ dateLabel(entry.turn) }}</td>
              <td>{{ entry.resistance }}</td>
              <td>{{ entry.japan }}</td>
              <td>{{ entry.held }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>

    <section>
      <h3 class="heading">大事記</h3>
      <ol class="timeline">
        <li v-for="item in timeline" :key="item.id">
          <span class="date">{{ item.date }}</span>
          <span class="headline">{{ item.headline }}</span>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.war {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  align-items: start;
  gap: 24px;
}

.charts {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.heading {
  font-size: 0.9rem;
  letter-spacing: 0.4em;
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 4px;
  margin-bottom: 8px;
}

.timeline {
  list-style: none;
  border-left: 1px solid var(--ink);
  margin-left: 4px;
}

.timeline li {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 0 0 12px 16px;
}

.timeline li::before {
  content: '';
  position: absolute;
  left: -4px;
  top: 6px;
  width: 7px;
  height: 7px;
  background: var(--seal);
}

.date {
  font-size: 0.72rem;
  color: var(--ui-text-dim);
}

.headline {
  font-size: 0.9rem;
  font-weight: 600;
}

.table summary {
  cursor: pointer;
  font-size: 0.8rem;
  letter-spacing: 0.2em;
}

.table table {
  width: 100%;
  margin-top: 6px;
  border-collapse: collapse;
  font-size: 0.76rem;
  font-variant-numeric: lining-nums tabular-nums;
}

.table th,
.table td {
  border-bottom: 1px solid var(--ui-border);
  padding: 3px 4px;
  text-align: right;
}

.table th:first-child,
.table td:first-child {
  text-align: left;
}
</style>
