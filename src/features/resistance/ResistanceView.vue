<!--
  抗戰到底・一九三七 (Resist to the End, 1937)

  In memory of the 89th anniversary of the Marco Polo Bridge Incident (1937-07-07 to 2026-07-07).

  Province borders come from the Wikimedia Commons map "空白中華民國全圖.svg" by Lilauid
  (CC BY-SA 4.0): vector paths were extracted per province, the nine Northeast provinces merged
  back into the three of the 1930s, Hainan folded into Guangdong, municipalities kept as separate
  shapes, a mislabelled Chahar fixed and coordinates simplified into MAP_DATA. The adapted map is
  likewise CC BY-SA 4.0.
-->
<script setup lang="ts">
import GameMap from './components/GameMap.vue';
import MapSheet from './components/MapSheet.vue';
import MoveDialog from './components/MoveDialog.vue';
import SidePanel from './components/SidePanel.vue';
import TopBar from './components/TopBar.vue';
import { useResistanceGame } from './composables/useResistanceGame';
import './resistance.css';

const {
  game,
  log,
  inspectedId,
  pendingProvinces,
  selectProvince,
  confirmMove,
  cancelMove,
  endTurn,
} = useResistanceGame();
</script>

<template>
  <TopBar
    :faction="game.currentNation"
    :turn="game.turnNumber"
    :ended="game.ended"
    @end-turn="endTurn"
  />

  <main class="layout">
    <MapSheet @select="selectProvince">
      <GameMap :game="game" />
    </MapSheet>
    <SidePanel :game="game" :province-id="inspectedId" :log="log" />
  </main>

  <MoveDialog
    v-if="pendingProvinces"
    :from="pendingProvinces.from"
    :to="pendingProvinces.to"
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
