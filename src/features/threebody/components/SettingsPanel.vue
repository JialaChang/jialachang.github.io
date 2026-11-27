<script setup lang="ts">
import type { SettingsTab } from '../composables/useThreeBody';
import { ICONS } from '../data/icons';
import SvgIcon from './SvgIcon.vue';

defineProps<{ open: boolean }>();
const activeTab = defineModel<SettingsTab>('activeTab', { required: true });

const TABS: { id: SettingsTab; title: string }[] = [
  { id: 'values', title: '參數調整' },
  { id: 'solutions', title: '特殊解' },
  { id: 'monitor', title: '數據監測' },
];
</script>

<template>
  <div class="setting-panel" :class="{ show: open }">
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
      class="tab-pane"
      :class="{ active: tab.id === activeTab }"
    >
      <h4>{{ tab.title }}</h4>
      <slot :name="tab.id" />
    </div>
  </div>
</template>

<style scoped>
.setting-panel {
  display: none;
  width: 100%;
  height: 80vh;
  border-radius: 1.5rem;

  background: var(--panel-bg);
  border: 1px solid var(--panel-border);
  -webkit-backdrop-filter: blur(20px) saturate(140%);
  backdrop-filter: blur(20px) saturate(140%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 24px 60px rgba(0, 0, 0, 0.45);

  flex-direction: column;
  align-items: center;
  overflow: hidden;
}

.setting-panel.show {
  display: flex;
  animation: panel-in 0.28s cubic-bezier(0.2, 0.8, 0.3, 1);
}

@keyframes panel-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
}

.tab-header {
  display: flex;
  gap: 0.4rem;
  margin: 1.25rem 0 0.5rem;
  padding: 0.3rem;

  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--input-border);
  border-radius: 999px;
}

.tab-header > button {
  display: grid;
  place-items: center;
  width: 3.5rem;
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
  background: var(--accent-soft);
  color: var(--accent);
  box-shadow: 0 0 12px var(--accent-glow);
}

.tab-pane {
  display: none;
  width: 100%;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  align-items: center;
  overflow-y: auto;
  padding-bottom: 1.5rem;

  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}

.tab-pane.active {
  display: flex;
}

/* Fallback for browsers without scrollbar-width / scrollbar-color. */
.tab-pane::-webkit-scrollbar {
  width: 6px;
}

.tab-pane::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 3px;
}

.tab-pane::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}

h4 {
  color: var(--text-dim);
  margin: 0.75rem 0 0.25rem;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.35em;
  text-indent: 0.35em;
}

@media screen and (max-width: 768px) {
  .setting-panel {
    height: 80vh;
    border-radius: 1.25rem;
  }
}
</style>
