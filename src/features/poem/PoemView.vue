<script setup lang="ts">
import { useTemplateRef } from 'vue';
import HomeLink from '@/components/HomeLink.vue';
import PoemSection from './components/PoemSection.vue';
import { usePanZoom } from './composables/usePanZoom';
import { POEMS } from './data/poems';
import { estimateBounds, POEM_PLACEMENTS, SHEET } from './sheet/layout';
import './poem.css';

const placed = POEMS.flatMap((poem) => {
  const placement = POEM_PLACEMENTS[poem.title];
  return placement ? [{ poem, placement }] : [];
});

const viewport = useTemplateRef<HTMLElement>('viewport');
const sheet = useTemplateRef<HTMLElement>('sheet');
const {
  isDragging,
  onPointerDown,
  onPointerMove,
  onPointerEnd,
  onWheel,
  zoomIn,
  zoomOut,
  showAll,
  focusRect,
} = usePanZoom(viewport, sheet, SHEET, (target) => {
  const title = target?.closest<HTMLElement>('[data-poem]')?.dataset.poem;
  const found = placed.find(({ poem }) => poem.title === title);
  if (found) focusRect(estimateBounds(found.poem, found.placement));
});

const sheetStyle = { width: `${SHEET.width}px`, height: `${SHEET.height}px` };
</script>

<template>
  <HomeLink class="back-link ui-button" />
  <h1 class="title-slip">詩詞推薦</h1>

  <main
    ref="viewport"
    class="viewport"
    :class="{ dragging: isDragging }"
    @wheel.prevent="onWheel"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
  >
    <div ref="sheet" class="poem-sheet" :style="sheetStyle">
      <PoemSection
        v-for="{ poem, placement } in placed"
        :key="poem.title"
        :poem="poem"
        :placement="placement"
      />
    </div>
  </main>

  <p class="hint">拖曳展閱，滾輪遠近</p>

  <div class="controls">
    <button type="button" class="control ui-button" aria-label="放大" @click="zoomIn">＋</button>
    <button type="button" class="control ui-button" aria-label="縮小" @click="zoomOut">－</button>
    <button type="button" class="control ui-button" @click="showAll">全覽</button>
  </div>
</template>

<style scoped>
.back-link {
  --ui-surface: var(--paper);
  --ui-surface-hover: var(--paper-slip);
  z-index: 10;
  position: fixed;
  top: 1.25rem;
  left: 1.25rem;
  padding: 0.35rem 0.8rem;
  font-size: 0.9rem;
  letter-spacing: 0.1em;
}

/* 題簽: the label slip pasted at the head of a scroll. */
.title-slip {
  z-index: 10;
  position: fixed;
  top: 1.25rem;
  right: 1.25rem;
  margin: 0;
  padding: 0.9rem 0.45rem;

  writing-mode: vertical-rl;
  background: var(--paper-slip);
  border: 1px solid var(--ui-border);
  outline: 1px solid var(--ui-border);
  outline-offset: 3px;

  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.35em;
  color: var(--ink);
}

.viewport {
  position: fixed;
  inset: 0;
  overflow: hidden;

  cursor: grab;
  /* Every touch gesture is handled here: one finger pans, two pinch. */
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}

.viewport.dragging {
  cursor: grabbing;
}

.hint {
  position: fixed;
  bottom: 1.1rem;
  left: 50%;
  margin: 0;
  padding: 0.2rem 0.6rem 0.2rem 1rem;
  transform: translateX(-50%);

  background: var(--paper);
  font-size: 0.85rem;
  letter-spacing: 0.4em;
  white-space: nowrap;
  color: var(--ink-light);
  pointer-events: none;
}

.controls {
  z-index: 10;
  position: fixed;
  right: 1.25rem;
  bottom: 1.1rem;
  display: flex;
  gap: 0.4rem;
}

.control {
  --ui-surface: var(--paper);
  --ui-surface-hover: var(--paper-slip);
  min-width: 2.5rem;
  height: 2.5rem;
  padding: 0 0.7rem;
  font-size: 0.95rem;
}

@media screen and (max-width: 768px) {
  .title-slip {
    font-size: 1rem;
  }

  /* Stacked above the controls, which take the bottom edge. */
  .hint {
    bottom: 4.4rem;
  }
}
</style>
