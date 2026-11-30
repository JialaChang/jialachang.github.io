<script setup lang="ts">
import { computed } from 'vue';
import { FACTIONS } from '../../data/war/factions';
import { PROVINCE_NAME } from '../../data/war/scenario';
import { JOIN_AT } from '../../data/war/unitedFront';
import { BORDER_FRONTS } from '../../model/abroad/borderFronts';
import type { Game } from '../../model/Game';
import { dateLabel } from '../../data/war/calendar';
import { POSTURE_HOLD, POSTURE_NAME, type Posture } from '../../data/war/diplomacy';
import type { ProvinceId } from '../../model/types';
import { WARLORD_IDS } from '../../model/politics/unitedFront';

const props = defineProps<{ game: Game }>();
const emit = defineEmits<{ posture: [posture: Posture] }>();

const armies = computed(() =>
  WARLORD_IDS.map((id) => ({
    id,
    name: FACTIONS[id].name,
    willingness: props.game.war.front.willingness[id],
    joined: props.game.war.front.joined.has(id),
    gone: props.game.war.front.defected.has(id),
  })),
);

const postures: Posture[] = ['resist', 'talks'];
// No posture is taken at first; once one is, the other waits until the six months are up.
const lockedUntil = computed(() =>
  props.game.ended || props.game.canChangePosture()
    ? null
    : dateLabel(props.game.war.postureSince + POSTURE_HOLD),
);

const ccp = computed(() => ({
  joined: props.game.war.front.joined.has('ccp'),
  willingness: props.game.war.front.willingness.ccp,
}));

const bands = computed(() =>
  (Object.entries(props.game.war.bands) as [ProvinceId, number][])
    .map(([id, band]) => `${PROVINCE_NAME[id]} ${band} 萬`)
    .join('、'),
);

const aid = computed(() => {
  const { war } = props.game;
  if (!war.aid) return '尚無外援。';
  if (!war.aidNeedsYunnan) return '美援經滇緬公路到來，我軍戰力提高。';
  return props.game.holds('yunnan') ? '駝峰空運維持中，須守住雲南。' : '雲南失守，美援中斷。';
});

const fronts = computed(() =>
  BORDER_FRONTS.map(({ id, name }) => {
    const strength = props.game.war.fronts[id];
    return {
      name,
      text: strength === undefined ? '尚無敵蹤' : `集結 ${Math.floor(strength)} 萬`,
    };
  }),
);
</script>

<template>
  <div class="diplomacy">
    <section>
      <h3 class="heading">抗日民族統一戰線</h3>
      <p class="note">
        信任達 50
        即加入，加入後不再退出。日軍進逼、重大戰事會提高信任；未加入者若遭日方拉攏過深，將連人帶地投向偽政權。
      </p>
      <div v-for="army in armies" :key="army.id" class="army">
        <span class="army-name"
          ><i class="swatch" :class="`faction-${army.id}`"></i>{{ army.name }}</span
        >
        <meter class="meter" min="0" :max="JOIN_AT" :value="army.willingness"></meter>
        <span class="state">{{
          army.joined ? '已加入' : army.gone ? '已叛降' : `信任 ${army.willingness}`
        }}</span>
      </div>
      <div class="army">
        <span class="army-name"><i class="swatch faction-ccp"></i>中共</span>
        <meter class="meter" min="0" :max="JOIN_AT" :value="ccp.willingness"></meter>
        <span class="state">{{ ccp.joined ? '已加入' : `信任 ${ccp.willingness}` }}</span>
      </div>
    </section>
    <section>
      <h3 class="heading">對日態度</h3>
      <p class="note">
        日方意志越高，增兵與進攻越猛；我方決心影響徵兵。議和能削弱日方攻勢，卻會磨損我方決心。選定後須維持至少六個月。
      </p>
      <div class="army">
        <span class="army-name"><i class="swatch faction-jap"></i>日方意志</span>
        <meter class="meter" min="0" max="100" :value="game.war.japanResolve"></meter>
        <span class="state">{{ game.war.japanResolve }}</span>
      </div>
      <div class="army">
        <span class="army-name"><i class="swatch faction-roc"></i>我方決心</span>
        <meter class="meter" min="0" max="100" :value="game.war.rocResolve"></meter>
        <span class="state">{{ game.war.rocResolve }}</span>
      </div>
      <div class="postures">
        <button
          v-for="posture in postures"
          :key="posture"
          type="button"
          class="posture ui-button"
          :aria-pressed="game.war.posture === posture"
          :disabled="game.war.posture === posture || !game.canChangePosture()"
          @click="emit('posture', posture)"
        >
          {{ POSTURE_NAME[posture] }}
        </button>
      </div>
      <p v-if="lockedUntil" class="note">須維持至{{ lockedUntil }}，屆時方可改變。</p>
      <h3 class="heading">中共敵後游擊</h3>
      <p class="note">{{ bands || '敵後尚無游擊隊。' }}</p>
      <h3 class="heading">外援</h3>
      <p class="note">{{ aid }}</p>
      <h3 class="heading">西南邊境</h3>
      <p v-for="front in fronts" :key="front.name" class="note">
        {{ front.name }}：{{ front.text }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.diplomacy {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  align-items: start;
  gap: 24px;
}

.heading {
  font-size: 0.9rem;
  letter-spacing: 0.3em;
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 4px;
  margin-bottom: 8px;
}

.note {
  font-size: 0.82rem;
  line-height: 1.8;
  margin-bottom: 10px;
}

.army {
  display: grid;
  grid-template-columns: 6.5em 1fr 5.5em;
  align-items: center;
  gap: 10px;
  font-size: 0.82rem;
  line-height: 2.1;
}

.army-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.swatch {
  width: 16px;
  height: 12px;
  border: 1px solid var(--ink);
  background: var(--faction);
}

.meter {
  width: 100%;
}

.state {
  text-align: right;
}

.postures {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}

.posture {
  flex: 1;
  font-size: 0.82rem;
}

/* The posture in force, marked like the open tab above. */
.posture[aria-pressed='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper-card);
  font-weight: 700;
}
</style>
