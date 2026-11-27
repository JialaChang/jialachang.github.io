<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { PAGE_PATHS } from '@/router/paths';
import PoemCard from './components/PoemCard.vue';
import { useCardCarousel } from './composables/useCardCarousel';
import { POEMS } from './data/poems';
import './poem.css';

const track = useTemplateRef<HTMLElement>('track');
const { isDragging, scrollToCard, onScroll, onPointerDown, onPointerMove, onPointerEnd } =
  useCardCarousel(track);

// Mouse clicks are already handled by the drag logic.
function onCardClick(event: MouseEvent, index: number): void {
  if ((event as PointerEvent).pointerType !== 'mouse') scrollToCard(index);
}
</script>

<template>
  <RouterLink :to="PAGE_PATHS.home" class="back-link">← 返回主頁</RouterLink>
  <h1>詩詞推薦</h1>

  <main
    ref="track"
    class="poem-track"
    :class="{ dragging: isDragging }"
    @scroll="onScroll"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
  >
    <PoemCard
      v-for="(poem, index) in POEMS"
      :key="poem.title"
      :poem="poem"
      @click="onCardClick($event, index)"
    />
  </main>

  <div class="scroll-hint">◂ 滾動或拖曳瀏覽 ▸</div>
</template>

<style scoped>
h1 {
  flex-shrink: 0;
  padding-bottom: 0.3rem;
  margin: clamp(1.5rem, 5vh, 3rem) 0 0;

  font-size: clamp(2.2rem, 6vh, 3.5rem);
  /* Pinned to 700: the shared font request also ships 900, which this page never used. */
  font-weight: 700;
  letter-spacing: 0.5rem;
  text-indent: 0.5rem; /* offsets the trailing letter-spacing so the title stays centred */
  color: var(--text-main);
  border-bottom: 0.25rem solid var(--text-main);
}

.back-link {
  z-index: 10;
  position: fixed;
  top: 1.25rem;
  left: 1.25rem;
  padding: 0.5rem 1.1rem;
  border-radius: 999px;

  background: rgba(255, 255, 255, 0.75);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(47, 79, 79, 0.25);

  font-size: 0.95rem;
  text-decoration: none;
  color: #708090;
  transition:
    color 0.3s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease,
    transform 0.3s ease;

  &:hover {
    color: var(--text-main);
    border-color: var(--text-main);
    box-shadow: 0 2px 10px rgba(47, 79, 79, 0.15);
    transform: scale(1.05);
  }

  &:active {
    transform: scale(0.95);
  }
}

.scroll-hint {
  flex-shrink: 0;
  margin-bottom: 1.25rem;
  font-size: 0.85rem;
  letter-spacing: 0.3rem;
  color: var(--text-main);
  opacity: 0.45;
}

.poem-track {
  /* Neighbours sit (card width - 2 x overlap) apart, leaving about 20% of each visible. */
  --card-w: min(40rem, 80vw);
  --overlap: calc(var(--card-w) * 0.4);

  display: flex;
  align-items: center;
  width: 100%;
  flex: 1;
  min-height: 0;
  box-sizing: border-box;

  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  /* Lets the first and last card reach the centre despite the negative margins. */
  padding-inline: calc((100vw - var(--card-w)) / 2 + var(--overlap));

  cursor: grab;
  scrollbar-width: none;
}

.poem-track::-webkit-scrollbar {
  display: none;
}

/* Snapping would fight the drag; it is restored on release. */
.poem-track.dragging {
  scroll-snap-type: none;
  cursor: grabbing;
  -webkit-user-select: none;
  user-select: none;
}

@media screen and (max-width: 768px) {
  h1 {
    font-size: 2rem;
    letter-spacing: 0.3rem;
    text-indent: 0.3rem;
    margin-top: 4.5rem; /* clears the back button */
  }

  .poem-track {
    --card-w: 85vw;
  }
}
</style>
