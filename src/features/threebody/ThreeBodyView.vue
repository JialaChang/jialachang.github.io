<script setup lang="ts">
import { useTemplateRef } from 'vue';
import ControlBar from './components/ControlBar.vue';
import MonitorTab from './components/MonitorTab.vue';
import ParameterTab from './components/ParameterTab.vue';
import PrologueOverlay from './components/PrologueOverlay.vue';
import SettingsPanel from './components/SettingsPanel.vue';
import SolutionTab from './components/SolutionTab.vue';
import StarLabels from './components/StarLabels.vue';
import TitleBlock from './components/TitleBlock.vue';
import { usePrologue } from './composables/usePrologue';
import { useThreeBody } from './composables/useThreeBody';
import './threebody.css';

const canvasHost = useTemplateRef<HTMLElement>('canvasHost');
const starLabels = useTemplateRef('starLabels');
const {
  isPaused,
  isSettingsOpen,
  activeTab,
  trailSeconds,
  showLabels,
  followedStar,
  toggleFollow,
  form,
  readouts,
  togglePause,
  reset,
  applySolution,
  setTrailSeconds,
} = useThreeBody(canvasHost, (points) => starLabels.value?.place(points));
const prologue = usePrologue();
const { isOpen: isPrologueOpen, lineIndex } = prologue;
</script>

<template>
  <div ref="canvasHost"></div>
  <div class="atmosphere" aria-hidden="true"></div>
  <StarLabels
    v-show="showLabels && !isPrologueOpen"
    ref="starLabels"
    :followed="followedStar"
    @select="toggleFollow"
  />
  <TitleBlock :paused="isPaused" />

  <Transition name="fade">
    <PrologueOverlay v-if="isPrologueOpen" :line-index="lineIndex" @close="prologue.close" />
  </Transition>

  <template v-if="!isPrologueOpen">
    <ControlBar
      :paused="isPaused"
      :observatory-open="isSettingsOpen"
      @reset="reset"
      @toggle-pause="togglePause"
      @toggle-settings="isSettingsOpen = !isSettingsOpen"
    />

    <SettingsPanel
      v-model:active-tab="activeTab"
      :open="isSettingsOpen"
      @close="isSettingsOpen = false"
    >
      <template #values>
        <ParameterTab
          v-model:stars="form"
          v-model:show-labels="showLabels"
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
  </template>
</template>

<style scoped>
/* A vignette over the render. */
.atmosphere {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background: var(--ui-vignette);
}

.fade-leave-active {
  transition: opacity 0.8s ease;
}

.fade-leave-to {
  opacity: 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .fade-leave-active {
    transition: none;
  }
}
</style>
