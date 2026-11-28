<script setup lang="ts">
import { useWindowEvent } from '@/composables/useWindowEvent';
import SvgIcon from '@/components/SvgIcon.vue';
import type { SettingsTab } from '../composables/useThreeBody';
import { ICONS } from '../data/icons';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const activeTab = defineModel<SettingsTab>('activeTab', { required: true });

useWindowEvent('keydown', (event) => {
  if (event.key === 'Escape') emit('close');
});

const TABS: { id: SettingsTab; title: string }[] = [
  { id: 'values', title: '參數調整' },
  { id: 'solutions', title: '特殊解' },
  { id: 'monitor', title: '數據監測' },
];
</script>

<template>
  <aside class="setting-panel ui-glass" :class="{ show: open }" aria-label="觀測站">
    <div class="panel-header">
      <h2>觀測站</h2>
      <button
        type="button"
        class="ui-button close-button"
        aria-label="關閉觀測站"
        @click="emit('close')"
      >
        <SvgIcon :path="ICONS.close" />
      </button>
    </div>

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
  </aside>
</template>

<style scoped>
.setting-panel {
  /* Opaque enough to read without blurring the moving scene on every frame. */
  background: var(--ui-panel);
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  position: fixed;
  top: 1rem;
  right: 1rem;
  /* Stops above the control bar so its buttons stay reachable. */
  bottom: 6rem;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: min(24rem, calc(100vw - 2rem));
  overflow: hidden;
  border-radius: 1.25rem;

  visibility: hidden;
  opacity: 0;
  translate: calc(100% + 1rem) 0;
  transition:
    translate 0.45s var(--ui-ease-release),
    opacity 0.3s var(--ease-smooth),
    visibility 0.45s;
}

.setting-panel.show {
  visibility: visible;
  opacity: 1;
  translate: 0 0;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  align-self: stretch;
  padding: 1rem 1rem 0 1.5rem;
}

h2 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.35em;
}

.close-button {
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border-color: transparent;
  background: transparent;
}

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

@media (prefers-reduced-motion: reduce) {
  .setting-panel {
    translate: none;
    transition: none;
  }
}
</style>
