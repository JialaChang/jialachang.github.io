<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue';
import HomeLink from '@/components/HomeLink.vue';
import { FINAL_TURN } from '../../data/war/calendar';
import type { Game } from '../../model/Game';

const props = defineProps<{ game: Game }>();
const emit = defineEmits<{ restart: []; close: [] }>();

const won = computed(() => props.game.result?.outcome === 'victory');

const card = useTemplateRef<HTMLElement>('card');
onMounted(() => card.value?.querySelector('button')?.focus({ preventScroll: true }));
</script>

<template>
  <div class="end-backdrop">
    <section ref="card" class="end-card" role="dialog" aria-modal="true" aria-label="戰果">
      <h2 class="title" :class="{ lost: !won }">{{ won ? '抗戰勝利' : '首都失守' }}</h2>
      <p v-if="game.result?.rating" class="rating">{{ game.result.rating }}</p>
      <dl class="figures">
        <div>
          <dt>戰事止於</dt>
          <dd>{{ game.date }}（第 {{ game.turnNumber }}／{{ FINAL_TURN }} 回合）</dd>
        </div>
        <div>
          <dt>守住省市</dt>
          <dd>{{ game.holdings.held }}／{{ game.holdings.total }}</dd>
        </div>
      </dl>
      <div class="actions">
        <button type="button" class="ui-button ui-button--solid" @click="emit('restart')">
          再戰
        </button>
        <button type="button" class="ui-button" @click="emit('close')">檢視地圖</button>
        <HomeLink class="ui-button" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.end-backdrop {
  position: fixed;
  inset: 0;
  z-index: 45;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(10, 8, 5, 0.65);
}

.end-card {
  width: min(420px, 100%);
  padding: 26px 24px 22px;
  text-align: center;
  background: var(--table-raised);
  border: 1px solid var(--ui-border-hover);
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.7);
}

.title {
  font-size: 1.9rem;
  font-weight: 900;
  letter-spacing: 0.4em;
  padding-left: 0.4em; /* offsets the trailing letter-spacing */
  color: var(--gold);
}

.title.lost {
  color: var(--japan-bright);
}

.rating {
  display: inline-block;
  margin-top: 12px;
  padding: 3px 12px 3px 18px;
  border: 1.5px solid currentColor;
  font-weight: 900;
  letter-spacing: 0.4em;
}

.figures {
  margin: 18px 0;
  padding: 10px 0;
  border-block: 1px solid var(--ui-border);
  font-size: 0.9rem;
  line-height: 2;
}

.figures div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.figures dt {
  color: var(--ui-text-dim);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  font-size: 0.9rem;
  letter-spacing: 0.15em;
}
</style>
