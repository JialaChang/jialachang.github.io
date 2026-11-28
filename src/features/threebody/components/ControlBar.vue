<script setup lang="ts">
import HomeLink from '@/components/HomeLink.vue';
import SvgIcon from '@/components/SvgIcon.vue';
import { ICONS } from '../data/icons';

import type { Drawer } from '../composables/useThreeBody';

defineProps<{
  paused: boolean;
  speed: number;
  canSkip: boolean;
  drawer: Drawer | null;
  // The observatory appears once a civilisation has succeeded.
  unlocked: boolean;
}>();
const emit = defineEmits<{
  skip: [];
  togglePause: [];
  cycleSpeed: [];
  toggleDrawer: [drawer: Drawer];
}>();
</script>

<template>
  <div class="control-container">
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass"
      aria-label="跳過這一輪"
      title="跳過這一輪"
      :disabled="!canSkip"
      @click="emit('skip')"
    >
      <SvgIcon :path="ICONS.skip" />
    </button>
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass"
      :aria-label="paused ? '繼續' : '暫停'"
      :title="paused ? '繼續' : '暫停'"
      @click="emit('togglePause')"
    >
      <SvgIcon :path="paused ? ICONS.play : ICONS.pause" />
    </button>
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass speed"
      :aria-label="`播放速度 ${speed} 倍`"
      title="播放速度"
      @click="emit('cycleSpeed')"
    >
      {{ speed }}×
    </button>
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass"
      aria-label="文明檔案"
      title="文明檔案"
      :aria-expanded="drawer === 'archive'"
      @click="emit('toggleDrawer', 'archive')"
    >
      <SvgIcon :path="ICONS.archive" />
    </button>
    <Transition name="unlock">
      <button
        v-if="unlocked"
        type="button"
        class="ui-button ui-icon-button ui-glass"
        aria-label="觀測站"
        title="觀測站"
        :aria-expanded="drawer === 'observatory'"
        @click="emit('toggleDrawer', 'observatory')"
      >
        <SvgIcon :path="ICONS.settings" />
      </button>
    </Transition>
    <HomeLink class="ui-button ui-icon-button ui-glass" title="返回主頁">
      <SvgIcon :path="ICONS.home" />
    </HomeLink>
  </div>
</template>

<style scoped>
.control-container {
  --ui-shadow: 0 4px 16px rgb(0 0 0 / 0.25);
  position: fixed;
  bottom: 1.75rem;
  left: 50%;
  z-index: 2;
  display: flex;
  gap: 0.75rem;
  translate: -50% 0;
  animation: ui-rise-in 0.6s var(--ease-smooth) backwards;
}

/* Blurring what lies behind would be redone on every frame of the scene. */
.ui-glass {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}

.speed {
  font-family: var(--ui-font-mono);
  font-size: 0.95rem;
}

button[aria-expanded='true'] {
  border-color: var(--ui-accent);
  color: var(--ui-accent);
}

.unlock-enter-active {
  transition:
    opacity 1.2s ease,
    transform 1.2s var(--ui-ease-release);
}

.unlock-enter-from {
  opacity: 0;
  transform: scale(0.4);
}

@media screen and (max-width: 768px) {
  .control-container {
    --ui-icon-button-size: 2.5rem;
    bottom: 1rem;
    gap: 0.6rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .control-container {
    animation: none;
  }

  .unlock-enter-active {
    transition: none;
  }
}
</style>
