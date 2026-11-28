<script setup lang="ts">
import SvgIcon from '@/components/SvgIcon.vue';
import type { SettingsTab } from '../composables/useThreeBody';
import { ICONS } from '../data/icons';
import DrawerPanel from './DrawerPanel.vue';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const activeTab = defineModel<SettingsTab>('activeTab', { required: true });

const TABS: { id: SettingsTab; title: string }[] = [
  { id: 'values', title: '參數調整' },
  { id: 'solutions', title: '特殊解' },
  { id: 'monitor', title: '數據監測' },
];
</script>

<template>
  <DrawerPanel title="觀測站" :open="open" @close="emit('close')">
    <div class="tab-header">
      <button
        v-for="tab in TABS"
        :key="tab.id"
        type="button"
        :class="{ show: tab.id === activeTab }"
        :aria-label="tab.title"
        @click="activeTab = tab.id"
      >
        <SvgIcon :path="ICONS[tab.id]" />
      </button>
    </div>

    <div
      v-for="tab in TABS"
      :key="tab.id"
      class="tab-pane ui-scroll"
      :class="{ active: tab.id === activeTab }"
    >
      <h3>{{ tab.title }}</h3>
      <slot :name="tab.id" />
    </div>
  </DrawerPanel>
</template>

<style scoped>
.tab-header {
  display: flex;
  gap: 0.4rem;
  margin: 0.75rem 0 0.5rem;
  padding: 0.3rem;

  background: var(--ui-surface);
  border: 1px solid var(--ui-border);
  border-radius: 999px;
}

.tab-header > button {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 2.25rem;
  padding: 0;
  border: none;
  border-radius: 999px;

  background: none;
  color: inherit;
  cursor: pointer;
  opacity: 0.4;
  transition:
    opacity 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.1s ease;
}

.tab-header > button:hover {
  opacity: 0.8;
}

.tab-header > button:active {
  transform: scale(0.95);
}

.tab-header > button.show {
  opacity: 1;
  background: var(--ui-accent-soft);
  color: var(--ui-accent);
  box-shadow: 0 0 12px var(--ui-accent-glow);
}

.tab-pane {
  display: none;
  width: 100%;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  align-items: center;
  padding-bottom: 1.5rem;
}

.tab-pane.active {
  display: flex;
}

h3 {
  color: var(--ui-text-dim);
  margin: 0.75rem 0 0.25rem;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.35em;
  text-indent: 0.35em;
}
</style>
