<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import type { MapView } from '../../data/map/mapViews';
import type { Game } from '../../model/Game';
import type { Posture } from '../../data/war/diplomacy';
import type { ProvinceId } from '../../model/types';
import DiplomacyTab from './DiplomacyTab.vue';
import FactionTab from './FactionTab.vue';
import GuideTab from './GuideTab.vue';
import MapViewTab from './MapViewTab.vue';
import ProvinceTab from './ProvinceTab.vue';
import SupplyTab from './SupplyTab.vue';
import { OVERVIEW_TABS, type OverviewTab } from './tabs';
import WarTab from './WarTab.vue';

defineProps<{ game: Game; mapView: MapView }>();
const tab = defineModel<OverviewTab>('tab', { required: true });
const province = defineModel<ProvinceId>('province', { required: true });
const emit = defineEmits<{ close: []; view: [view: MapView]; posture: [posture: Posture] }>();

const panel = useTemplateRef<HTMLElement>('panel');
onMounted(() => panel.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());

useWindowEvent('keydown', (event) => {
  if (event.key === 'Escape') emit('close');
});
</script>

<template>
  <div ref="panel" class="overview" role="dialog" aria-label="總覽">
    <header class="bar">
      <div class="tabs" role="tablist">
        <button
          v-for="{ id, name } in OVERVIEW_TABS"
          :key="id"
          type="button"
          role="tab"
          class="tab ui-button"
          :aria-selected="tab === id"
          @click="tab = id"
        >
          {{ name }}
        </button>
      </div>
      <button type="button" class="close ui-button" aria-label="關閉總覽" @click="emit('close')">
        ✕
      </button>
    </header>

    <div :key="tab" class="body ui-scroll" role="tabpanel">
      <FactionTab v-if="tab === 'factions'" :game="game" />
      <ProvinceTab v-else-if="tab === 'provinces'" v-model:province="province" :game="game" />
      <DiplomacyTab
        v-else-if="tab === 'diplomacy'"
        :game="game"
        @posture="emit('posture', $event)"
      />
      <SupplyTab v-else-if="tab === 'supply'" :game="game" @show="emit('view', 'supply')" />
      <MapViewTab v-else-if="tab === 'map'" :current="mapView" @pick="emit('view', $event)" />
      <WarTab v-else-if="tab === 'war'" :game="game" />
      <GuideTab v-else />
    </div>
  </div>
</template>

<style scoped>
.overview {
  --ui-surface: transparent;
  --ui-surface-hover: color-mix(in srgb, var(--ink) 10%, transparent);
  --ui-text: var(--ink);
  --ui-text-muted: color-mix(in srgb, var(--ink) 82%, transparent);
  --ui-text-dim: color-mix(in srgb, var(--ink) 66%, transparent);
  --ui-border: color-mix(in srgb, var(--ink) 35%, transparent);
  --ui-border-hover: var(--ink);
  --ui-accent: var(--seal);
  display: flex;
  flex-direction: column;
  color: var(--ink);
  background: var(--paper-card);
  border: 1px solid var(--ink);
  outline: 1px solid var(--ink);
  outline-offset: -5px;
  padding: 8px;
  box-shadow: 0 10px 36px rgba(0, 0, 0, 0.45);
}

.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 2px 6px;
  border-bottom: 1px solid var(--ink);
}

.tabs {
  flex: 1;
  min-width: 0;
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  /* Room for the focus ring, which the scrolling box would otherwise clip. */
  padding: 4px;
}

.tab {
  flex: none;
  padding: 4px 10px 4px 13px; /* offsets the trailing letter-spacing */
  font-size: 0.85rem;
  letter-spacing: 0.2em;
}

.tab[aria-selected='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper-card);
}

.close {
  flex: none;
  width: 2rem;
  height: 2rem;
  padding: 0;
}

.body {
  flex: 1;
  min-height: 0;
  padding: 12px 8px 6px;
}
</style>
