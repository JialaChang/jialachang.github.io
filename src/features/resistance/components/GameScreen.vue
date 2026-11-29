<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import EndCard from './cards/EndCard.vue';
import EventCard from './cards/EventCard.vue';
import GameMap from './map/GameMap.vue';
import { dateLabel } from '../data/war/calendar';
import MapSheet from './map/MapSheet.vue';
import { cityPoint } from './map/cityPoint';
import MoveDialog from './cards/MoveDialog.vue';
import OverviewPanel from './overview/OverviewPanel.vue';
import type { OverviewTab } from './overview/tabs';
import SidePanel from './panels/SidePanel.vue';
import SuperEvent from './cards/SuperEvent.vue';
import TopBar from './panels/TopBar.vue';
import { useResistanceGame } from '../composables/useResistanceGame';
import { useScene } from '../composables/useScene';
import { useSkipKeys } from '../composables/useSkipKeys';
import type { MapView } from '../data/map/mapViews';
import type { ProvinceId } from '../model/types';

const {
  game,
  log,
  inspectedId,
  pendingProvinces,
  selectProvince,
  confirmMove,
  cancelMove,
  cancelOrder,
  endTurn,
  chance,
  replaying,
  turn,
  stage,
  deployments,
  focus,
  lastMove,
  bulletin,
  dismissBulletin,
  choose,
  setPosture,
} = useResistanceGame();

const emit = defineEmits<{ restart: [] }>();
// The result can be put aside to look over the final map.
const resultHidden = ref(false);

const mapView = ref<MapView>('control');
const focusPoints = computed(() => focus.value?.map((id) => cityPoint(game, id)) ?? null);
const overviewOpen = ref(false);
// Remembered, so the panel reopens where it was left.
const overviewTab = ref<OverviewTab>('factions');

// The province being read about; the one last inspected, unless another is picked.
const readingId = ref<ProvinceId>('nanjing');

function openOverview(tab?: OverviewTab, province = inspectedId.value): void {
  if (tab) overviewTab.value = tab;
  if (province) readingId.value = province;
  overviewOpen.value = true;
}

function showView(view: MapView): void {
  mapView.value = view;
  overviewOpen.value = false;
}

const { scene, close: closeScene } = useScene(bulletin, dismissBulletin);
// Space or Esc puts away the news on top; a decision has to be made.
useSkipKeys(() => {
  if (scene.value) closeScene();
  else if (bulletin.value && !bulletin.value.choices) dismissBulletin();
  else return false;
  return true;
});

// News takes over the screen, so the panel gets out of its way.
watch(scene, (playing) => {
  if (playing) overviewOpen.value = false;
});
</script>

<template>
  <TopBar
    :replaying="replaying"
    :deploying="stage === 'deploy'"
    :date="dateLabel(turn)"
    :turn="turn"
    :ended="game.ended && !replaying"
    :waiting="bulletin !== null"
    @end-turn="endTurn"
    @restart="emit('restart')"
  />

  <main class="layout">
    <MapSheet
      :view="mapView"
      :focus="focusPoints"
      @select="selectProvince"
      @overview="openOverview()"
      @view="mapView = $event"
    >
      <template #default="{ nameAll }">
        <GameMap
          :game="game"
          :last-move="lastMove"
          :deployments="deployments"
          :view="mapView"
          :name-all="nameAll"
        />
      </template>
      <template #overlay>
        <OverviewPanel
          v-if="overviewOpen"
          v-model:tab="overviewTab"
          v-model:province="readingId"
          :game="game"
          :map-view="mapView"
          @view="showView"
          @close="overviewOpen = false"
          @posture="setPosture"
        />
      </template>
    </MapSheet>
    <SidePanel
      :game="game"
      :province-id="inspectedId"
      :log="log"
      @factions="openOverview('factions')"
      @province="openOverview('provinces', $event)"
      @cancel-order="cancelOrder"
    />
  </main>

  <SuperEvent
    v-if="scene"
    :key="scene.title"
    :scene="scene"
    :date="bulletin?.date"
    @close="closeScene"
  />

  <!-- Keyed so each piece of news arrives as a new sheet. -->
  <EventCard
    v-if="bulletin?.body && !scene"
    :key="bulletin.id"
    :bulletin="bulletin"
    @close="dismissBulletin"
    @choose="choose"
  />

  <EndCard
    v-if="game.ended && !replaying && !bulletin && !resultHidden"
    :game="game"
    @restart="emit('restart')"
    @close="resultHidden = true"
  />

  <MoveDialog
    v-if="pendingProvinces"
    :from="pendingProvinces.from"
    :to="pendingProvinces.to"
    :available="game.available(pendingProvinces.from.id, 'roc')"
    :chance="chance"
    :strengths="game.strengths(pendingProvinces.from.id, pendingProvinces.to.id, 'roc')"
    @confirm="confirmMove"
    @cancel="cancelMove"
  />
</template>

<style scoped>
.layout {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  grid-template-rows: minmax(0, 1fr);
  gap: 14px;
  padding: 14px 20px 18px;
}

@media (max-width: 980px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 232px;
    gap: 10px;
    padding: 10px;
  }
}

/* The panel becomes a bottom drawer, so only its handle takes room here. */
@media (max-width: 760px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
    padding: 8px 8px calc(var(--drawer-handle) + 8px);
  }
}
</style>
