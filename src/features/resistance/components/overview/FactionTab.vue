<script setup lang="ts">
import { computed } from 'vue';
import { FACTIONS } from '../../data/war/factions';
import { CHUAN_AFTER_HANDOVER, FACTION_PROFILE } from '../../data/news/introductions';
import type { Game } from '../../model/Game';
import type { NationId } from '../../model/types';

// The government and its allies first, then the enemy and those outside the war.
const ORDER: NationId[] = [
  'roc',
  'jinsui',
  'gui',
  'chuan',
  'dian',
  'ma',
  'ccp',
  'jap',
  'manchukuo',
  'wang',
  'neutral',
];

const props = defineProps<{ game: Game }>();

const hasWang = computed(() =>
  Array.from(props.game.provinces.values()).some(({ owner }) => owner === 'wang'),
);

const factions = computed(() => {
  const handedOver = props.game.nations.roc.capital?.locId === 'chongqing';
  const provinces = Array.from(props.game.provinces.values());

  // 汪's government appears once it is set up.
  const present = ORDER.filter(
    (id) => id !== 'wang' || props.game.war.puppetRegime || hasWang.value,
  );

  return present.map((id) => {
    return {
      id,
      name: FACTIONS[id].name,
      ...(id === 'chuan' && handedOver ? CHUAN_AFTER_HANDOVER : FACTION_PROFILE[id]),
      // The 中共 holds no counters, so its strength is that of its bands.
      troops:
        id === 'ccp'
          ? Object.values(props.game.war.bands).reduce((sum, band) => sum + band, 0)
          : provinces.reduce((sum, province) => sum + province.strengthOf(id), 0),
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
      <dl class="fields">
        <div v-for="leader in faction.leaders" :key="leader.role">
          <dt>{{ leader.role }}</dt>
          <dd>{{ leader.name }}</dd>
        </div>
        <div v-if="faction.id !== 'neutral'">
          <dt>兵力</dt>
          <dd>{{ faction.troops }} 萬</dd>
        </div>
      </dl>
      <p class="story">{{ faction.story }}</p>
    </article>
  </div>
</template>

<style scoped>
.factions {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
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

.swatch.faction-jap,
.swatch.faction-manchukuo,
.swatch.faction-wang {
  background: var(--hatch-swatch), var(--faction);
}

.fields {
  display: grid;
  gap: 2px;
  font-size: 0.8rem;
  line-height: 1.7;
}

.fields div {
  display: grid;
  grid-template-columns: 4.5em 1fr;
  gap: 8px;
}

.fields dt {
  color: var(--ui-text-dim);
}

.fields dd {
  font-weight: 600;
}

.story {
  border-top: 1px dashed var(--ui-border);
  padding-top: 8px;
  font-size: 0.84rem;
  line-height: 1.9;
}
</style>
