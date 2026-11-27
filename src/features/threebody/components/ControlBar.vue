<script setup lang="ts">
import HomeLink from '@/components/HomeLink.vue';
import SvgIcon from '@/components/SvgIcon.vue';
import { ICONS } from '../data/icons';

defineProps<{ paused: boolean }>();
const emit = defineEmits<{ reset: []; togglePause: []; toggleSettings: [] }>();
</script>

<template>
  <div class="control-container">
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass"
      aria-label="重新開始"
      @click="emit('reset')"
    >
      <SvgIcon :path="ICONS.reset" />
    </button>
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass"
      :aria-label="paused ? '繼續' : '暫停'"
      @click="emit('togglePause')"
    >
      <SvgIcon :path="paused ? ICONS.play : ICONS.pause" />
    </button>
    <button
      type="button"
      class="ui-button ui-icon-button ui-glass"
      aria-label="設定"
      @click="emit('toggleSettings')"
    >
      <SvgIcon :path="ICONS.settings" />
    </button>
    <HomeLink class="ui-button ui-icon-button ui-glass">
      <SvgIcon :path="ICONS.home" />
    </HomeLink>
  </div>
</template>

<style scoped>
.control-container {
  --ui-blur: 12px;
  --ui-shadow: 0 4px 16px rgb(0 0 0 / 0.25);
  display: flex;
  align-self: flex-end;
  gap: 0.75rem;
}

@media screen and (max-width: 768px) {
  .control-container {
    --ui-icon-button-size: 2.5rem;
    gap: 0.6rem;
  }
}
</style>
