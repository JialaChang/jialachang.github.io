<template>
  <div class="legend-row"><span class="swatch swatch-roc"></span>國民政府</div>
  <div class="legend-row"><span class="swatch swatch-jap"></span>大日本帝國（含滿洲國）</div>
  <div class="legend-row"><span class="badge-demo">12</span>駐軍數（單位：萬人）</div>
  <div class="legend-row"><span class="dot-demo"></span>院轄市</div>
  <div class="legend-row"><span class="star-demo">★</span>首都</div>
  <p class="muted credit">
    底圖改繪自 Wikimedia Commons Lilauid《空白中華民國全圖》（CC BY-SA 4.0）
  </p>
</template>

<style scoped>
.legend-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.86rem;
  padding: 4px 0;
  color: var(--ui-text-muted);
}

.swatch {
  width: 22px;
  height: 14px;
  border: 1px solid var(--ink);
  display: inline-block;
}

.swatch-roc {
  background: var(--roc);
}
.swatch-jap {
  background: var(--japan);
}

.badge-demo {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--marker);
  border: 2px solid var(--roc-bright);
  color: var(--map-label);
  font-weight: 900;
  font-size: 0.72rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.dot-demo {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--marker);
  border: 2px solid var(--map-label);
  display: inline-block;
  margin: 0 6px;
}

.star-demo {
  color: var(--gold);
  font-size: 0.95rem;
  margin: 0 4px;
}

.credit {
  margin-top: 10px;
  font-size: 0.72rem;
  line-height: 1.5;
}
</style>
