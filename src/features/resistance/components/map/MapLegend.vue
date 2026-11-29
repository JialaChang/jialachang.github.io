<script setup lang="ts">
import { FACTIONS } from '../../data/war/factions';
import type { NationId } from '../../model/types';

const ids = Object.keys(FACTIONS) as NationId[];
const REGIONAL = ids.filter((id) => FACTIONS[id].regional);
const PUPPETS = ids.filter((id) => FACTIONS[id].side === 'japan' && id !== 'jap');
</script>

<template>
  <div class="legend-row"><span class="swatch faction-roc"></span>國民政府</div>
  <div class="regional">
    <div v-for="id in REGIONAL" :key="id" class="legend-row">
      <span class="swatch" :class="`faction-${id}`"></span>{{ FACTIONS[id].name }}
    </div>
  </div>
  <div class="legend-row"><span class="swatch swatch-jap faction-jap"></span>大日本帝國</div>
  <div class="regional">
    <div v-for="id in PUPPETS" :key="id" class="legend-row">
      <span class="swatch swatch-jap" :class="`faction-${id}`"></span>{{ FACTIONS[id].name }}
    </div>
  </div>
  <div class="legend-row"><span class="swatch faction-neutral"></span>中立地區</div>
  <div class="legend-row"><span class="badge-demo">12</span>駐軍數（單位：萬人）</div>
  <div class="legend-row"><span class="badge-demo cut-demo">12</span>紅虛框：補給斷絕</div>
  <div class="legend-row"><span class="swatch faction-ccp"></span>中共游擊隊（「游」）</div>
  <div class="legend-row"><span class="rail-demo"></span>鐵路（補給圖）</div>
  <div class="legend-row"><span class="anchor-demo">⚓</span>日軍登陸港口（補給圖）</div>
  <div class="legend-row"><span class="river-demo"></span>河流（地形圖）</div>
  <div class="legend-row"><span class="dot-demo"></span>院轄市</div>
  <div class="legend-row"><span class="star-demo">★</span>首都</div>
  <p class="credit">
    底圖改繪自 Wikimedia Commons<br />Lilauid《空白中華民國全圖》<br />（CC BY-SA 4.0）<br />地勢高程：NOAA
    ETOPO1<br />河流：Natural Earth
  </p>
</template>

<style scoped>
.legend-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.76rem;
  line-height: 22px;
}

.swatch,
.badge-demo,
.dot-demo,
.star-demo {
  flex: none;
  width: 18px;
  text-align: center;
}

.swatch {
  height: 12px;
  border: 1px solid var(--ink);
  background: var(--faction);
}

.swatch-jap {
  background: var(--hatch-swatch), var(--faction);
}

.regional {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 12px;
}

.badge-demo {
  height: 16px;
  background: var(--roc-bright);
  border: 1px solid var(--ink);
  color: var(--ink);
  font-weight: 900;
  font-size: 0.62rem;
  line-height: 14px;
}

.cut-demo {
  border: 2px dashed var(--seal);
  line-height: 12px;
}

.dot-demo {
  width: 10px;
  height: 10px;
  margin: 0 4px;
  border-radius: 50%;
  background: var(--paper);
  border: 2px solid var(--ink);
}

.rail-demo,
.river-demo {
  flex: none;
  width: 18px;
}

.rail-demo {
  height: 3px;
  background: repeating-linear-gradient(90deg, var(--rail) 0 3px, var(--paper) 3px 5px);
}

.river-demo {
  height: 2px;
  background: var(--river);
}

.anchor-demo {
  flex: none;
  width: 18px;
  text-align: center;
  color: var(--seal);
  font-size: 0.85rem;
}

.star-demo {
  color: var(--seal);
  font-size: 0.95rem;
}

.credit {
  margin-top: 4px;
  font-size: 0.62rem;
  line-height: 1.5;
  opacity: 0.8;
}
</style>
