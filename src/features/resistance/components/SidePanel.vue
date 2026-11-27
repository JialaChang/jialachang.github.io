<script setup lang="ts">
import type { LogEntry } from '../composables/useResistanceGame';
import type { Game } from '../model/Game';
import type { ProvinceId } from '../model/types';
import BattleLog from './BattleLog.vue';
import MapLegend from './MapLegend.vue';
import ProvinceInfo from './ProvinceInfo.vue';

defineProps<{ game: Game; provinceId: ProvinceId | null; log: LogEntry[] }>();
</script>

<template>
  <aside class="panel">
    <details class="panel-block" open>
      <summary class="panel-heading">省份情報</summary>
      <ProvinceInfo :game="game" :province-id="provinceId" />
    </details>

    <details class="panel-block">
      <summary class="panel-heading">行動指示</summary>
      <ol class="howto">
        <li>點選己方且有駐軍的省份。</li>
        <li>虛線會指向可行動省份的省會。</li>
        <li>點選目標後以滑桿決定出兵數量。</li>
        <li>已行動的部隊該回合不能再行動。</li>
      </ol>
    </details>

    <details class="panel-block panel-log" open>
      <summary class="panel-heading">戰報</summary>
      <BattleLog :entries="log" />
    </details>

    <details class="panel-block" open>
      <summary class="panel-heading">圖例</summary>
      <MapLegend />
    </details>
  </aside>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.panel-block {
  border: 1px solid rgba(227, 217, 188, 0.22);
  padding: 14px 16px;
  background: rgba(227, 217, 188, 0.04);
}

.panel-heading {
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.45em;
  color: rgba(227, 217, 188, 0.6);
  border-bottom: 1px solid rgba(227, 217, 188, 0.18);
  padding-bottom: 8px;
  margin-bottom: 10px;
  cursor: pointer;
  list-style: none;
  user-select: none;
  position: relative;
  transition: color 0.15s ease;
}

.panel-heading::-webkit-details-marker {
  display: none;
}

.panel-heading:hover {
  color: rgba(227, 217, 188, 0.9);
}

/* Disclosure arrow. */
.panel-heading::after {
  content: '▾';
  position: absolute;
  right: 2px;
  top: 0;
  font-size: 0.8rem;
  transform: rotate(-90deg);
  transition: transform 0.18s ease;
}

details[open] > .panel-heading::after {
  transform: rotate(0deg);
}

details.panel-block:not([open]) > .panel-heading {
  border-bottom: none;
  padding-bottom: 0;
  margin-bottom: 0;
}

.howto {
  font-size: 0.84rem;
  line-height: 1.75;
  color: rgba(227, 217, 188, 0.75);
  padding-left: 1.4em;
}

.howto li + li {
  margin-top: 4px;
}

.panel-log[open] {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 140px;
}
</style>
