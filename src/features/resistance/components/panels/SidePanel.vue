<script setup lang="ts">
import { computed, ref } from 'vue';
import type { LogEntry } from '../../composables/useResistanceGame';
import type { Game } from '../../model/Game';
import type { ProvinceId } from '../../model/types';
import BattleLog from './BattleLog.vue';
import ProvinceInfo from './ProvinceInfo.vue';

const props = defineProps<{ game: Game; provinceId: ProvinceId | null; log: LogEntry[] }>();

const emit = defineEmits<{
  factions: [];
  province: [id: ProvinceId];
  cancelOrder: [fromId: ProvinceId, toId: ProvinceId];
}>();

// Only used on narrow screens, where the panel is a drawer.
const open = ref(false);

// The drawer would cover what is about to open.
function showFactions(): void {
  open.value = false;
  emit('factions');
}

function showProvince(id: ProvinceId): void {
  open.value = false;
  emit('province', id);
}
const provinceName = computed(() =>
  props.provinceId ? props.game.get(props.provinceId).name : '省份情報',
);
</script>

<template>
  <aside class="panel" :class="{ open }">
    <button type="button" class="handle" :aria-expanded="open" @click="open = !open">
      <span class="handle-name">{{ provinceName }}</span>
      <span class="handle-news">{{ log[0]?.text }}</span>
      <span class="handle-arrow" aria-hidden="true">▴</span>
    </button>

    <section class="panel-block panel-info ui-scroll">
      <h2 class="panel-heading">省份情報</h2>
      <ProvinceInfo
        :game="game"
        :province-id="provinceId"
        @factions="showFactions"
        @province="showProvince"
        @cancel-order="(from, to) => emit('cancelOrder', from, to)"
      />
    </section>

    <section class="panel-block panel-log">
      <h2 class="panel-heading">戰報</h2>
      <BattleLog :entries="log" />
    </section>
  </aside>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  min-height: 0;
}

.panel-block {
  border: 1px solid var(--ui-border);
  padding: 12px 14px;
  background: var(--ui-surface);
}

.panel-heading {
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.45em;
  color: var(--ui-text-dim);
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 6px;
  margin-bottom: 8px;
}

/* A fixed height keeps the battle log from jumping as provinces are selected. */
.panel-info {
  flex: 0 1 21rem;
  min-height: 6rem;
}

.panel-log {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  min-height: 7rem;
}

.handle {
  display: none;
}

@media (max-width: 760px) {
  .panel {
    position: fixed;
    inset: auto 0 0;
    z-index: 30;
    gap: 8px;
    height: var(--drawer-handle);
    padding: 0 10px;
    overflow: hidden;
    background: var(--table-raised);
    border-top: 1px solid var(--ui-border-hover);
    box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.5);
    transition: height 0.35s var(--ease-smooth);
  }

  .panel.open {
    height: 60dvh;
    padding-bottom: 10px;
  }

  .panel:not(.open) .panel-block {
    visibility: hidden;
  }

  .handle {
    flex: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-content: center;
    column-gap: 12px;
    height: var(--drawer-handle);
    border: 0;
    background: none;
    color: var(--ui-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .handle-name {
    font-weight: 900;
    letter-spacing: 0.25em;
  }

  .handle-news {
    grid-column: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 0.78rem;
    color: var(--ui-text-dim);
  }

  .handle-arrow {
    grid-area: 1 / 2 / 3;
    align-self: center;
    color: var(--ui-text-muted);
    transition: transform 0.25s var(--ease-smooth);
  }

  .panel.open .handle-arrow {
    transform: rotate(180deg);
  }
}
</style>
