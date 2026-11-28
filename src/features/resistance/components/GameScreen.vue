<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue';
import EndCard from './EndCard.vue';
import EventCard from './EventCard.vue';
import GameMap from './GameMap.vue';
import MapSheet from './MapSheet.vue';
import MoveDialog from './MoveDialog.vue';
import OverviewPanel from './overview/OverviewPanel.vue';
import type { OverviewTab } from './overview/tabs';
import SceneCaption from './SceneCaption.vue';
import SidePanel from './SidePanel.vue';
import TopBar from './TopBar.vue';
import { useResistanceGame } from '../composables/useResistanceGame';
import { useScene } from '../composables/useScene';
import { MAP_DATA } from '../data/mapData';
import type { MapView } from '../data/mapViews';

const {
  game,
  log,
  inspectedId,
  pendingProvinces,
  selectProvince,
  confirmMove,
  cancelMove,
  endTurn,
  chance,
  replaying,
  lastMove,
  bulletin,
  dismissBulletin,
  choose,
} = useResistanceGame();

const emit = defineEmits<{ restart: [] }>();

const mapView = ref<MapView>('control');
const overviewOpen = ref(false);
// Remembered, so the panel reopens where it was left.
const overviewTab = ref<OverviewTab>('factions');

function openOverview(tab?: OverviewTab): void {
  if (tab) overviewTab.value = tab;
  overviewOpen.value = true;
}

function showView(view: MapView): void {
  mapView.value = view;
  overviewOpen.value = false;
}

const { scene, staged, skip } = useScene(bulletin);
// A scene needs the map to itself.
watch(scene, (playing) => {
  if (playing) overviewOpen.value = false;
});
const mapSheet = useTemplateRef<InstanceType<typeof MapSheet>>('mapSheet');

// The view closes in once the scene is under way, and draws back when it is over.
watch(staged, (shown) => {
  if (!shown || !scene.value) {
    mapSheet.value?.showAll();
    return;
  }
  const { cx, cy } = MAP_DATA.shapes.find(({ id }) => id === scene.value!.flash.at)!;
  const [width, height] = scene.value.view;
  mapSheet.value?.focusRect({ x: cx - width / 2, y: cy - height / 2, width, height });
});
// The result can be put aside to look over the final map.
const resultHidden = ref(false);
</script>

<template>
  <TopBar
    :phase="game.phase"
    :replaying="replaying"
    :date="game.date"
    :turn="game.turnNumber"
    :ended="game.ended"
    @end-turn="endTurn"
    @restart="emit('restart')"
  />

  <main class="layout">
    <MapSheet
      ref="mapSheet"
      :view="mapView"
      @select="selectProvince"
      @overview="openOverview()"
      @control="mapView = 'control'"
    >
      <GameMap :game="game" :last-move="lastMove" :scene="staged ? scene : null" :view="mapView" />
      <template #overlay>
        <OverviewPanel
          v-if="overviewOpen"
          v-model:tab="overviewTab"
          :game="game"
          :map-view="mapView"
          @view="showView"
          @close="overviewOpen = false"
        />
      </template>
    </MapSheet>
    <SidePanel
      :game="game"
      :province-id="inspectedId"
      :log="log"
      @factions="openOverview('factions')"
    />
  </main>

  <!-- Keyed so each piece of news arrives as a new sheet. -->
  <SceneCaption v-if="scene" :caption="scene.caption" @skip="skip" />

  <EventCard
    v-if="bulletin && !scene"
    :key="bulletin.id"
    :bulletin="bulletin"
    @close="dismissBulletin"
    @choose="choose"
  />

  <EndCard
    v-if="game.ended && !bulletin && !resultHidden"
    :game="game"
    @restart="emit('restart')"
    @close="resultHidden = true"
  />

  <MoveDialog
    v-if="pendingProvinces"
    :from="pendingProvinces.from"
    :to="pendingProvinces.to"
    :chance="chance"
    :strengths="game.strengths(pendingProvinces.from.id, pendingProvinces.to.id)"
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
