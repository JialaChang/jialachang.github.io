<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import SystemCanvas from './components/SystemCanvas.vue';
import SystemTitle from './components/SystemTitle.vue';
import TargetDashboard from './components/TargetDashboard.vue';
import { useClock } from './composables/useClock';
import type { TargetId } from './system/targets';
import './home.css';

const selected = ref<TargetId | null>(null);
const highlighted = ref<TargetId | null>(null);
const { day } = useClock();

// Focus only returns to the hidden target list when the visitor came from it.
let openedFromList = false;
const title = useTemplateRef('title');
const dashboard = useTemplateRef('dashboard');
const linkX = () => dashboard.value?.left() ?? null;
const reserved = () => {
  const box = title.value?.box();
  return box ? [box] : [];
};

function open(target: TargetId, fromList: boolean): void {
  openedFromList = fromList;
  selected.value = target;
}

async function close(): Promise<void> {
  const target = selected.value;
  if (target === null) return;
  selected.value = null;
  if (!openedFromList) return;
  // The list is inert until this render, so it cannot take focus before it.
  await nextTick();
  title.value?.focusTarget(target);
}

useWindowEvent('keydown', (event) => {
  if (event.key === 'Escape') void close();
});
</script>

<template>
  <main class="observatory">
    <SystemCanvas
      :focus="selected"
      :highlighted="highlighted"
      :link-x="linkX"
      :reserved="reserved"
      @select="open($event, false)"
    />
    <SystemTitle
      ref="title"
      :selected="selected"
      @select="open($event, true)"
      @highlight="highlighted = $event"
    />
    <div class="legend" :class="{ hidden: selected !== null }">
      <span class="designation">ASTRAEA SYSTEM · 羲和星系 · 持續觀測第 {{ day }} 日</span>
      <span>點擊天體以鎖定目標</span>
    </div>
    <TargetDashboard ref="dashboard" :selected="selected" @close="close" />
  </main>
</template>

<style scoped>
.observatory {
  position: relative;
  width: 100%;
  height: 100vh;
  /* Dynamic viewport height keeps content in view when mobile address bars resize. */
  height: 100dvh;
  overflow: hidden;
}

.legend {
  position: absolute;
  right: 1rem;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 1.1rem);
  left: 1rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;

  font-size: 0.65rem;
  font-weight: 300;
  letter-spacing: 0.18em;
  color: var(--ui-text-dim);
  pointer-events: none;
  transition: opacity 0.6s ease;
}

.legend.hidden {
  opacity: 0;
}

@media (max-width: 719px) {
  .legend {
    justify-content: center;
  }

  .designation {
    display: none;
  }
}
</style>
