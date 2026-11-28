<template>
  <h2 class="heading">行動指示</h2>
  <ol class="steps">
    <li>點選己方且有駐軍的省份。</li>
    <li>虛線會指向可行動省份的省會。</li>
    <li>點選目標後以滑桿決定出兵數量。</li>
    <li>已行動的部隊該回合不能再行動。</li>
  </ol>
</template>

<style scoped>
.heading {
  font-size: 0.82rem;
  letter-spacing: 0.35em;
  border-bottom: 1px solid var(--ink);
  padding-bottom: 5px;
  margin-bottom: 6px;
}

.steps {
  font-size: 0.78rem;
  line-height: 1.8;
  padding-left: 1.4em;
}
</style>
