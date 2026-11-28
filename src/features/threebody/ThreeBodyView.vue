<script setup lang="ts">
import { useTemplateRef, watch } from 'vue';
import ArchiveTab from './components/ArchiveTab.vue';
import ControlBar from './components/ControlBar.vue';
import DrawerPanel from './components/DrawerPanel.vue';
import EndingCard from './components/EndingCard.vue';
import EraBadge from './components/EraBadge.vue';
import MonitorTab from './components/MonitorTab.vue';
import NarrationLine from './components/NarrationLine.vue';
import ParameterTab from './components/ParameterTab.vue';
import PrologueOverlay from './components/PrologueOverlay.vue';
import RoundCard from './components/RoundCard.vue';
import SettingsPanel from './components/SettingsPanel.vue';
import SolutionTab from './components/SolutionTab.vue';
import StarLabels from './components/StarLabels.vue';
import TitleBlock from './components/TitleBlock.vue';
import VoiceLines from './components/VoiceLines.vue';
import { usePrologue } from './composables/usePrologue';
import { useThreeBody } from './composables/useThreeBody';
import './threebody.css';

const canvasHost = useTemplateRef<HTMLElement>('canvasHost');
const starLabels = useTemplateRef('starLabels');
const {
  isPaused,
  drawer,
  toggleDrawer,
  activeTab,
  trailSeconds,
  showLabels,
  followedBody,
  toggleFollow,
  speed,
  cycleSpeed,
  form,
  readouts,
  story,
  beginStory,
  skipRound,
  restartStory,
  togglePause,
  applyForm,
  applySolution,
  setTrailSeconds,
} = useThreeBody(canvasHost, (points, hovered) => starLabels.value?.place(points, hovered));
const prologue = usePrologue();
const { isOpen: isPrologueOpen, lineIndex } = prologue;

watch(
  isPrologueOpen,
  (open) => {
    if (!open) beginStory();
  },
  { immediate: true },
);
</script>

<template>
  <div ref="canvasHost"></div>
  <div class="atmosphere" aria-hidden="true"></div>
  <div class="curtain" :class="{ drawn: story.dark }" aria-hidden="true"></div>
  <StarLabels
    v-show="showLabels && !isPrologueOpen && !story.dark && !story.filming"
    ref="starLabels"
    :followed="followedBody"
    @select="toggleFollow"
  />
  <TitleBlock
    :paused="isPaused"
    :number="story.number"
    :epoch="story.epoch"
    :progress="story.progress"
  />

  <Transition name="fade">
    <PrologueOverlay v-if="isPrologueOpen" :line-index="lineIndex" @close="prologue.close" />
  </Transition>

  <template v-if="!isPrologueOpen">
    <EraBadge
      v-show="!drawer && !story.dark && story.phase !== 'finished'"
      :climate="story.climate"
      :years="story.years"
      :still-star="story.stillStar"
    />

    <Transition name="fade">
      <RoundCard v-if="story.phase === 'dark'" :number="story.number" :opening="story.opening" />
    </Transition>

    <Transition name="fade">
      <VoiceLines
        v-if="story.voices && !story.dark && !drawer"
        :key="story.voices[0]?.text"
        :voices="story.voices"
      />
    </Transition>

    <EndingCard
      v-if="story.finale && story.summedUp"
      :record="story.finale"
      :records="story.records"
      @observe="toggleDrawer('observatory')"
      @restart="restartStory"
    />
    <NarrationLine v-else class="story-line" :text="story.dark ? null : story.line" />

    <ControlBar
      :paused="isPaused"
      :speed="speed"
      :can-skip="story.phase === 'running'"
      :drawer="drawer"
      :unlocked="story.unlocked"
      @skip="skipRound"
      @toggle-pause="togglePause"
      @cycle-speed="cycleSpeed"
      @toggle-drawer="toggleDrawer"
    />

    <SettingsPanel
      v-model:active-tab="activeTab"
      :open="drawer === 'observatory'"
      @close="drawer = null"
    >
      <template #values>
        <ParameterTab
          v-model:stars="form"
          v-model:show-labels="showLabels"
          :trail-seconds="trailSeconds"
          @trail-input="setTrailSeconds"
          @apply="applyForm"
        />
      </template>
      <template #solutions>
        <SolutionTab @select="applySolution" />
      </template>
      <template #monitor>
        <MonitorTab :readouts="readouts" />
      </template>
    </SettingsPanel>

    <DrawerPanel title="文明檔案" :open="drawer === 'archive'" @close="drawer = null">
      <ArchiveTab :records="story.records" />
    </DrawerPanel>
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

/* Falls between one universe and the next. */
.curtain {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background: var(--ui-curtain);
  opacity: 0;
  transition: opacity 0.7s ease;
}

.curtain.drawn {
  opacity: 1;
}

.story-line {
  position: fixed;
  right: 0;
  bottom: 5.5rem;
  left: 0;
  pointer-events: none;
}

.fade-leave-active {
  transition: opacity 0.8s ease;
}

.fade-leave-to {
  opacity: 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .curtain,
  .fade-leave-active {
    transition: none;
  }
}
</style>
