<script setup lang="ts">
import { useTemplateRef } from 'vue';
import ControlBar from './components/ControlBar.vue';
import MonitorTab from './components/MonitorTab.vue';
import ParameterTab from './components/ParameterTab.vue';
import SettingsPanel from './components/SettingsPanel.vue';
import SolutionTab from './components/SolutionTab.vue';
import { useThreeBody } from './composables/useThreeBody';
import './threebody.css';

const canvasHost = useTemplateRef<HTMLElement>('canvasHost');
const {
  isPaused,
  isSettingsOpen,
  activeTab,
  trailSeconds,
  form,
  readouts,
  togglePause,
  reset,
  applySolution,
  setTrailSeconds,
} = useThreeBody(canvasHost);
</script>

<template>
  <div ref="canvasHost"></div>

  <div class="ui-container">
    <ControlBar
      :paused="isPaused"
      @reset="reset"
      @toggle-pause="togglePause"
      @toggle-settings="isSettingsOpen = !isSettingsOpen"
    />

    <SettingsPanel v-model:active-tab="activeTab" :open="isSettingsOpen">
      <template #values>
        <ParameterTab
          v-model:stars="form"
          :trail-seconds="trailSeconds"
          @trail-input="setTrailSeconds"
        />
      </template>
      <template #solutions>
        <SolutionTab @select="applySolution" />
      </template>
      <template #monitor>
        <MonitorTab :readouts="readouts" />
      </template>
    </SettingsPanel>
  </div>
</template>

<style scoped>
.ui-container {
  z-index: 1;
  position: fixed;
  top: 2rem;
  right: 2rem;

  width: 35vw;
  height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
}

@media screen and (max-width: 768px) {
  .ui-container {
    top: 1rem;
    right: 1rem;
    width: calc(100vw - 2rem);
    height: auto;
    gap: 1rem;
  }
}
</style>
