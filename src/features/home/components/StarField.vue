<script setup lang="ts">
import { computed } from 'vue';
import { useParallax } from '../composables/useParallax';
import type { ShootingStar } from '../composables/useShootingStars';

defineProps<{ shootingStars: ShootingStar[] }>();

const STAR_COUNT = 100;
const STAR_SPEED = 0.02;
const NEBULA_SPEED = 0.01;

// One element with many box-shadows is far cheaper than one element per star.
const starShadows = Array.from({ length: STAR_COUNT }, () => {
  const x = Math.random() * 100;
  const y = Math.random() * 100;
  const size = Math.random() * 1 + 0.3;
  const opacity = Math.random() * 0.5 + 0.5;
  return `${x}vw ${y}vh ${size}px 0px rgba(255, 255, 255, ${opacity})`;
}).join(', ');

const { offset } = useParallax();

// Layers move against the pointer, nearer ones faster, to fake depth.
const shift = (speed: number) =>
  `translate3d(${-offset.value.x * speed}px, ${-offset.value.y * speed}px, 0)`;

const starTransform = computed(() => shift(STAR_SPEED));
const nebulaTransform = computed(() => shift(NEBULA_SPEED));
</script>

<template>
  <div class="nebula" :style="{ transform: nebulaTransform }"></div>
  <div class="stars" :style="{ boxShadow: starShadows, transform: starTransform }"></div>
  <div>
    <div
      v-for="star in shootingStars"
      :key="star.id"
      class="shooting-star"
      :style="{ top: star.top, left: star.left, animationDuration: `${star.duration}s` }"
    ></div>
  </div>
</template>

<style scoped>
.nebula {
  z-index: var(--layer-background);
  position: absolute;
  /* Oversized so the parallax shift never exposes an edge. */
  inset: -2%;

  background:
    radial-gradient(circle at 30% 30%, rgb(125 0 155 / 0.7) 0%, transparent 100%),
    radial-gradient(circle at 70% 70%, rgb(0 150 168 / 0.7) 0%, transparent 100%),
    radial-gradient(circle at 50% 50%, rgb(20 0 40) 0%, transparent 50%);
  filter: contrast(1.1);
  mix-blend-mode: screen;
  opacity: 0.7;
  pointer-events: none;
}

.stars {
  z-index: var(--layer-background);
  position: absolute;
  inset: 0 auto auto 0;
  width: 1.5px;
  height: 1.5px;
  pointer-events: none;
}

.shooting-star {
  z-index: var(--layer-background);
  position: absolute;
  height: 2px;
  background: linear-gradient(-45deg, #ffffff, rgb(0 212 255 / 0));
  filter: drop-shadow(0 0 6px #ffffff);
  pointer-events: none;
  animation:
    tail 3s linear infinite,
    shoot 3s linear infinite;

  /* Pivot on the head: a growing width would otherwise move the centre and bend the path. */
  transform-origin: left center;
  will-change: transform;
  backface-visibility: hidden;
  transform: translate3d(0, 0, 0);
}

@keyframes tail {
  0% {
    width: 0;
  }
  50% {
    width: clamp(100px, 20vw, 250px);
  }
  100% {
    width: clamp(150px, 30vw, 400px);
  }
}

@keyframes shoot {
  0% {
    transform: rotate(135deg) translateX(0);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  100% {
    transform: rotate(135deg) translateX(120vh);
    opacity: 0;
  }
}
</style>
