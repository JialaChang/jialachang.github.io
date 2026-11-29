<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue';
import { usePanZoom } from '@/composables/usePanZoom';
import gatePhoto from '../../assets/nanjing-gate-of-china.jpg';
import rallyPhoto from '../../assets/resist-japan-rally.jpg';
import rubblePhoto from '../../assets/rubble-defense.webp';
import chargePhoto from '../../assets/shanghai-street-charge.jpg';
import { MAP_DATA } from '../../data/map/mapData';
import type { MapView } from '../../data/map/mapViews';
import type { ProvinceId } from '../../model/types';
import MapKeys from './MapKeys.vue';

const PHOTOS = [
  { src: chargePhoto, corner: 'top-right' },
  { src: rallyPhoto, corner: 'top-left' },
  { src: rubblePhoto, corner: 'bottom-left' },
  { src: gatePhoto, corner: 'bottom-right' },
];

const props = defineProps<{
  view: MapView;
  // Sheet points the camera should take in, as the month is told; null for the whole map.
  focus?: { x: number; y: number }[] | null;
}>();
const emit = defineEmits<{
  select: [id: ProvinceId, all: boolean];
  overview: [];
  view: [view: MapView];
}>();

const viewport = useTemplateRef<HTMLElement>('viewport');
const sheet = useTemplateRef<HTMLElement>('sheet');
const sheetSize = { width: MAP_DATA.W, height: MAP_DATA.H };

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
} = usePanZoom(
  viewport,
  sheet,
  sheetSize,
  (target, event) => {
    const id = target?.closest('[data-province]')?.getAttribute('data-province');
    // Holding Ctrl (⌘ on a Mac) sends everything without asking.
    if (id) emit('select', id as ProvinceId, event.ctrlKey || event.metaKey);
  },
  // The map already has its own margins, and phones need to get close to the small cities.
  { minZoom: 1, maxZoom: 5, maxFitPadding: 0 },
);

// Close enough to read the badges, not so close that the neighbours drop out of sight.
const FOCUS_SPAN = { width: 380, height: 300 };

watch(
  () => props.focus,
  (points, before) => {
    if (!points || points.length === 0) {
      if (before) showAll();
      return;
    }
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const right = Math.max(...xs);
    const bottom = Math.max(...ys);
    // A margin round the points, so that the badges beside them stay in view.
    const width = Math.max(right - left, FOCUS_SPAN.width) * 1.3;
    const height = Math.max(bottom - top, FOCUS_SPAN.height) * 1.3;
    const x = (left + right) / 2 - width / 2;
    const y = (top + bottom) / 2 - height / 2;
    focusRect({ x, y, width, height });
  },
);

const showNames = ref(false);
</script>

<template>
  <section class="map-sheet">
    <div class="poster-backdrop" aria-hidden="true">
      <img
        v-for="photo in PHOTOS"
        :key="photo.corner"
        class="poster-photo"
        :class="photo.corner"
        :src="photo.src"
        alt=""
      />
    </div>
    <div
      ref="viewport"
      class="viewport"
      :class="{ dragging: isDragging }"
      @wheel.prevent="onWheel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerEnd"
      @pointercancel="onPointerEnd"
    >
      <div
        ref="sheet"
        class="sheet"
        :style="{ width: `${sheetSize.width}px`, height: `${sheetSize.height}px` }"
      >
        <slot :name-all="showNames" />
      </div>
    </div>
    <div class="cartouche" aria-hidden="true">
      <span class="cartouche-title">中華民國全圖・戰略要覽</span>
      <span class="seal">參謀本部</span>
    </div>
    <MapKeys
      class="map-keys-corner"
      :view="view"
      @overview="emit('overview')"
      @view="emit('view', $event)"
    />
    <div class="zoom">
      <button type="button" class="zoom-button ui-button" aria-label="放大" @click="zoomIn">
        ＋
      </button>
      <button type="button" class="zoom-button ui-button" aria-label="縮小" @click="zoomOut">
        －
      </button>
      <button type="button" class="zoom-button ui-button" @click="showAll">全圖</button>
      <button
        type="button"
        class="zoom-button ui-button"
        :aria-pressed="showNames"
        @click="showNames = !showNames"
      >
        地名
      </button>
    </div>
    <!-- Above the map's own controls, and outside the viewport so it never drags the map. -->
    <slot name="overlay" />
  </section>
</template>

<style scoped>
.map-sheet {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background:
    linear-gradient(160deg, rgba(255, 250, 230, 0.5), rgba(160, 140, 95, 0.22)), var(--paper);
  border: 1px solid #0c0a07;
  box-shadow:
    inset 0 0 0 6px rgba(58, 50, 38, 0.85),
    inset 0 0 0 8px var(--paper),
    inset 0 0 60px rgba(90, 70, 40, 0.35),
    0 10px 40px rgba(0, 0, 0, 0.6);
}

/* Old photographs "printed" into the paper: sepia, multiplied and faded towards the
   centre so they never compete with the map. */
.poster-backdrop {
  position: absolute;
  inset: 10px; /* stays inside the double frame */
  overflow: hidden;
  pointer-events: none;
}

/* Each keeps its own proportions, so the banner and the soldiers are never cropped. */
.poster-photo {
  position: absolute;
  width: 48%;
  height: auto;
  filter: grayscale(1) sepia(0.6) contrast(1.1) brightness(1.06);
  mix-blend-mode: multiply;
  opacity: 0.34;
}

/* The fades end inside the photo; reaching past its edges would leave a straight seam. */
.top-right {
  top: 0;
  right: 0;
  -webkit-mask-image: radial-gradient(140% 140% at 100% 0%, #000 52%, transparent 71%);
  mask-image: radial-gradient(140% 140% at 100% 0%, #000 52%, transparent 71%);
}

.top-left {
  top: 0;
  left: 0;
  -webkit-mask-image: radial-gradient(130% 130% at 0% 0%, #000 42%, transparent 76%);
  mask-image: radial-gradient(130% 130% at 0% 0%, #000 42%, transparent 76%);
}

.bottom-left {
  bottom: 0;
  left: 0;
  -webkit-mask-image: radial-gradient(130% 130% at 0% 100%, #000 42%, transparent 76%);
  mask-image: radial-gradient(130% 130% at 0% 100%, #000 42%, transparent 76%);
}

.bottom-right {
  bottom: 0;
  right: 0;
  -webkit-mask-image: radial-gradient(130% 130% at 100% 100%, #000 42%, transparent 76%);
  mask-image: radial-gradient(130% 130% at 100% 100%, #000 42%, transparent 76%);
}

.viewport {
  position: absolute;
  inset: 10px;
  overflow: hidden;
  cursor: grab;
  /* Every touch gesture is handled here: one finger pans, two pinch. */
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}

.viewport.dragging,
.viewport.dragging :deep(*) {
  cursor: grabbing;
}

.sheet {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
}

/* Vertical map title and red seal, set in the sea east of Taiwan. */
.cartouche {
  position: absolute;
  right: 22px;
  bottom: 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  pointer-events: none;
}

.cartouche-title {
  writing-mode: vertical-rl;
  font-weight: 600;
  font-size: 0.95rem;
  letter-spacing: 0.35em;
  color: var(--ink);
  background: var(--paper-card);
  border: 1px solid var(--ink);
  outline: 1px solid var(--ink);
  outline-offset: 2px;
  padding: 12px 5px;
}

.seal {
  writing-mode: vertical-rl;
  font-weight: 900;
  font-size: 0.78rem;
  letter-spacing: 0.2em;
  color: var(--seal);
  border: 2px solid var(--seal);
  padding: 5px 2px;
  transform: rotate(-3deg);
  opacity: 0.85;
}

.zoom-button[aria-pressed='true'] {
  --ui-surface: var(--ink);
  --ui-surface-hover: var(--ink);
  --ui-text: var(--paper);
}

.map-keys-corner {
  position: absolute;
  left: 22px;
  bottom: 22px;
}

.map-sheet > :deep(.overview) {
  position: absolute;
  inset: 18px;
  z-index: 5;
}

.zoom {
  --ui-surface: var(--paper-card);
  --ui-surface-hover: var(--paper);
  --ui-text: var(--ink);
  --ui-border: var(--ink);
  --ui-border-hover: var(--ink);
  position: absolute;
  top: 18px;
  left: 18px;
  display: flex;
  gap: 6px;
}

.zoom-button {
  min-width: 2rem;
  height: 2rem;
  padding: 0 8px;
  font-size: 0.8rem;
}

/* Short or narrow sheets have no spare sea for the title. */
@media (max-width: 980px), (max-height: 620px) {
  .cartouche {
    display: none;
  }
}

@media (max-width: 760px) {
  /* A tall sheet would shrink the photos to stamps, so they widen and stagger. */
  .poster-photo {
    width: 90%;
  }
  /* Clear of the zoom buttons, so the banner reads in full. */
  .top-left {
    top: 46px;
  }
  /* Away from the frame, these two have to fade above and below as well. */
  .top-right {
    top: 22%;
    -webkit-mask-image: radial-gradient(130% 66% at 100% 50%, #000 42%, transparent 76%);
    mask-image: radial-gradient(130% 66% at 100% 50%, #000 42%, transparent 76%);
  }
  .bottom-left {
    bottom: 22%;
    -webkit-mask-image: radial-gradient(130% 66% at 0% 50%, #000 42%, transparent 76%);
    mask-image: radial-gradient(130% 66% at 0% 50%, #000 42%, transparent 76%);
  }

  .map-keys-corner {
    left: 16px;
    bottom: 16px;
  }

  .map-sheet > :deep(.overview) {
    inset: 4px;
  }
}
</style>
