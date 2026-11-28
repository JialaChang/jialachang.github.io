<script setup lang="ts">
import { computed } from 'vue';
import { FACTIONS } from '../../data/factions';
import { CHUAN_AFTER_HANDOVER, FACTION_INTRO, NEUTRAL_INTRO } from '../../data/introductions';
import type { Game } from '../../model/Game';
import type { NationId } from '../../model/types';

// The government and its allies first, then the enemy and those outside the war.
const ORDER: NationId[] = ['roc', 'jinsui', 'gui', 'chuan', 'dian', 'ma', 'jap', 'neutral'];

const props = defineProps<{ game: Game }>();

const factions = computed(() => {
  const handedOver = props.game.nations.roc.capital?.locId === 'chongqing';
  const provinces = Array.from(props.game.provinces.values());

  return ORDER.map((id) => {
    const held = provinces.filter(({ owner }) => owner === id);
    const intros =
      id === 'neutral'
        ? held.flatMap(({ id: province, name }) => {
            const intro = NEUTRAL_INTRO[province];
            return intro ? [`${name}：${intro}`] : [];
          })
        : [id === 'chuan' && handedOver ? CHUAN_AFTER_HANDOVER : FACTION_INTRO[id]];
    return {
      id,
      name: FACTIONS[id].name,
      intros,
      provinces: held.map(({ name }) => name).join('、'),
      count: held.length,
      troops: held.reduce((sum, { army }) => sum + army, 0),
    };
  });
});
</script>

<template>
  <div class="factions">
    <article v-for="faction in factions" :key="faction.id" class="faction">
      <h3 class="name">
        <span class="swatch" :class="`faction-${faction.id}`"></span>{{ faction.name }}
      </h3>
      <p v-for="intro in faction.intros" :key="intro" class="intro">{{ intro }}</p>
      <dl v-if="faction.id !== 'neutral'" class="figures">
        <div>
          <dt>兵力</dt>
          <dd>{{ faction.troops }} 萬</dd>
        </div>
        <div>
          <dt>省市</dt>
          <dd>{{ faction.count }}</dd>
        </div>
      </dl>
      <p class="provinces">{{ faction.provinces || '已無據地' }}</p>
    </article>
  </div>
</template>

<style scoped>
.factions {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 10px;
}

.faction {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px solid var(--ui-border);
  padding: 10px 12px;
}

.name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  font-weight: 900;
  letter-spacing: 0.2em;
}

.swatch {
  width: 16px;
  height: 12px;
  border: 1px solid var(--ink);
  background: var(--faction);
}

.swatch.faction-jap {
  background: var(--hatch-swatch), var(--faction);
}

.intro {
  font-size: 0.82rem;
  line-height: 1.8;
}

.figures {
  display: flex;
  gap: 18px;
  font-size: 0.82rem;
  border-top: 1px dashed var(--ui-border);
  padding-top: 6px;
}

.figures div {
  display: flex;
  gap: 6px;
}

.figures dt {
  color: var(--ui-text-dim);
}

.figures dd {
  font-weight: 900;
}

.provinces {
  font-size: 0.76rem;
  line-height: 1.7;
  color: var(--ui-text-dim);
}
</style>
