<script setup lang="ts">
import { ICONS } from '../data/icons';
import SvgIcon from './SvgIcon.vue';

defineProps<{ paused: boolean }>();
const emit = defineEmits<{ reset: []; togglePause: []; toggleSettings: []; home: [] }>();
</script>

<template>
  <div class="control-container">
    <button type="button" aria-label="重新開始" @click="emit('reset')">
      <SvgIcon :path="ICONS.reset" />
    </button>
    <button type="button" :aria-label="paused ? '繼續' : '暫停'" @click="emit('togglePause')">
      <SvgIcon :path="paused ? ICONS.play : ICONS.pause" />
    </button>
    <button type="button" aria-label="設定" @click="emit('toggleSettings')">
      <SvgIcon :path="ICONS.settings" />
    </button>
    <button type="button" aria-label="返回主頁" @click="emit('home')">
      <SvgIcon :path="ICONS.home" />
    </button>
  </div>
</template>

<style scoped>
.control-container {
  display: flex;
  align-self: flex-end;
  gap: 0.75rem;
}

button {
  display: grid;
  place-items: center;
  /* The size excludes the border; buttons default to border-box. */
  box-sizing: content-box;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border-radius: 50%;

  background: var(--panel-bg);
  border: 1px solid var(--panel-border);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);

  color: var(--text-dim);
  cursor: pointer;
  transition:
    color 0.2s ease,
    border-color 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

button:hover {
  color: var(--text-color);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}

button:active {
  transform: translateY(0) scale(0.92);
}

@media screen and (max-width: 768px) {
  .control-container {
    gap: 0.6rem;
  }

  button {
    width: 2.5rem;
    height: 2.5rem;
  }
}
</style>
