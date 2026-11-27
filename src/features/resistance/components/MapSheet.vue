<script setup lang="ts">
import gatePhoto from '../assets/nanjing-gate-of-china.jpg';
import rallyPhoto from '../assets/resist-japan-rally.jpg';
import rubblePhoto from '../assets/rubble-defense.webp';
import chargePhoto from '../assets/shanghai-street-charge.jpg';

const PHOTOS = [
  { src: chargePhoto, corner: 'top-right' },
  { src: rallyPhoto, corner: 'top-left' },
  { src: rubblePhoto, corner: 'bottom-left' },
  { src: gatePhoto, corner: 'bottom-right' },
];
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
    <div class="map-container">
      <slot />
    </div>
    <div class="cartouche" aria-hidden="true">
      <span class="cartouche-title">中華民國全圖・戰略要覽</span>
      <span class="seal">參謀本部</span>
    </div>
  </section>
</template>

<style scoped>
.map-sheet {
  position: relative;
  background:
    linear-gradient(160deg, rgba(255, 250, 230, 0.5), rgba(160, 140, 95, 0.22)), var(--paper);
  border: 1px solid #0c0a07;
  box-shadow:
    inset 0 0 0 6px rgba(58, 50, 38, 0.85),
    inset 0 0 0 8px var(--paper),
    inset 0 0 60px rgba(90, 70, 40, 0.35),
    0 10px 40px rgba(0, 0, 0, 0.6);
  padding: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 520px;
}

/* Old photographs "printed" into the paper: sepia, multiplied and faded towards the
   centre so they never compete with the map. */
.poster-backdrop {
  position: absolute;
  inset: 10px; /* stays inside the double frame */
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.poster-photo {
  position: absolute;
  width: 48%;
  height: 56%;
  object-fit: cover;
  filter: grayscale(1) sepia(0.6) contrast(1.08) brightness(1.1);
  mix-blend-mode: multiply;
  opacity: 0.32;
}

.top-right {
  top: 0;
  right: 0;
  -webkit-mask-image: radial-gradient(130% 130% at 100% 0%, #000 28%, transparent 74%);
  mask-image: radial-gradient(130% 130% at 100% 0%, #000 28%, transparent 74%);
}

.top-left {
  top: 0;
  left: 0;
  -webkit-mask-image: radial-gradient(130% 130% at 0% 0%, #000 28%, transparent 74%);
  mask-image: radial-gradient(130% 130% at 0% 0%, #000 28%, transparent 74%);
}

.bottom-left {
  bottom: 0;
  left: 0;
  -webkit-mask-image: radial-gradient(130% 130% at 0% 100%, #000 28%, transparent 74%);
  mask-image: radial-gradient(130% 130% at 0% 100%, #000 28%, transparent 74%);
}

.bottom-right {
  bottom: 0;
  right: 0;
  -webkit-mask-image: radial-gradient(130% 130% at 100% 100%, #000 28%, transparent 74%);
  mask-image: radial-gradient(130% 130% at 100% 100%, #000 28%, transparent 74%);
}

.map-container {
  width: 100%;
  max-width: 1080px;
  position: relative;
  z-index: 1;
}

/* Vertical map title and red seal. */
.cartouche {
  position: absolute;
  top: 34px;
  right: 34px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  pointer-events: none;
}

.cartouche-title {
  writing-mode: vertical-rl;
  font-weight: 600;
  font-size: 1.02rem;
  letter-spacing: 0.5em;
  color: var(--ink);
  border: 1px solid var(--ink);
  padding: 14px 6px;
  background: rgba(255, 250, 230, 0.45);
}

.seal {
  writing-mode: vertical-rl;
  font-weight: 900;
  font-size: 0.85rem;
  letter-spacing: 0.2em;
  color: var(--seal);
  border: 2px solid var(--seal);
  padding: 6px 3px;
  transform: rotate(-3deg);
  opacity: 0.85;
}

@media (max-width: 980px) {
  .cartouche {
    display: none;
  }
}
</style>
