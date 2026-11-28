<template>
  <div class="legend-row"><span class="swatch swatch-roc"></span>國民政府</div>
  <div class="legend-row"><span class="swatch swatch-jap"></span>大日本帝國（含滿洲國）</div>
  <div class="legend-row"><span class="badge-demo">12</span>駐軍數（單位：萬人）</div>
  <div class="legend-row"><span class="dot-demo"></span>院轄市</div>
  <div class="legend-row"><span class="star-demo">★</span>首都</div>
  <p class="credit">
    底圖改繪自 Wikimedia Commons<br />Lilauid《空白中華民國全圖》<br />（CC BY-SA 4.0）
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
}

.swatch-roc {
  background: var(--roc);
}
.swatch-jap {
  background: var(--hatch-swatch), var(--japan);
}

.badge-demo {
  height: 18px;
  border-radius: 50%;
  background: var(--marker);
  border: 2px solid var(--roc-bright);
  color: var(--map-label);
  font-weight: 900;
  font-size: 0.58rem;
  line-height: 14px;
}

.dot-demo {
  width: 10px;
  height: 10px;
  margin: 0 4px;
  border-radius: 50%;
  background: var(--paper);
  border: 2px solid var(--ink);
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
