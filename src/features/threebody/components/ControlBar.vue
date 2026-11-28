<script setup lang="ts">
import HomeLink from '@/components/HomeLink.vue';
import SvgIcon from '@/components/SvgIcon.vue';
import { ICONS } from '../data/icons';

defineProps<{ paused: boolean; observatoryOpen: boolean }>();
const emit = defineEmits<{ reset: []; togglePause: []; toggleSettings: [] }>();
</script>

<template>
  <div class="control-container">
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass"
      aria-label="重新開始"
      title="重新開始"
      @click="emit('reset')"
    >
      <SvgIcon :path="ICONS.reset" />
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
      class="ui-button ui-icon-button ui-glass"
      aria-label="觀測站"
      title="觀測站"
      :aria-expanded="observatoryOpen"
      @click="emit('toggleSettings')"
    >
      <SvgIcon :path="ICONS.settings" />
    </button>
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

button[aria-expanded='true'] {
  border-color: var(--ui-accent);
  color: var(--ui-accent);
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
}
</style>
