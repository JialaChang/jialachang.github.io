<script setup lang="ts">
import type { Game } from '../../model/Game';

defineProps<{ game: Game }>();
const emit = defineEmits<{ show: [] }>();
</script>

<template>
  <div class="supply">
    <section>
      <h3 class="heading">補給規則</h3>
      <ul class="rules">
        <li>我方由首都、預備首都與各軍根據地供給，沿己方或盟軍的土地傳遞。</li>
        <li>日軍由港口、遼寧與境外登陸處供給，只能循鐵路與長江、珠江航道延伸。</li>
        <li>離開鐵路與航道一省以外，補給即告斷絕。</li>
        <li>鐵路與航道一旦落入我方之手，日軍便無法通過。</li>
        <li>補給中斷：戰力八折，每月減員一成，不能徵兵。</li>
      </ul>
      <button type="button" class="show ui-button" @click="emit('show')">在地圖上查看</button>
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
</style>
