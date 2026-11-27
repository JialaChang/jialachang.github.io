<script setup lang="ts">
import { ref } from 'vue';
import { useTimers } from '@/composables/useTimers';
import { PAGE_PATHS } from '@/router/paths';
import GlassPanel from './GlassPanel.vue';

defineProps<{ collapsed: boolean }>();
const emit = defineEmits<{ titleClick: [] }>();

const NAV_ITEMS = [
  { label: '詩詞推薦', to: PAGE_PATHS.poem },
  { label: '三體模擬', to: PAGE_PATHS.threebody },
  { label: '抗戰到底', to: PAGE_PATHS.resistance },
];

// Outlasts the meteor shower the click triggers.
const GLOW_DURATION_MS = 6000;
const PRESS_DURATION_MS = 100;

const isGlowing = ref(false);
const isPressed = ref(false);
const timers = useTimers();

function onTitleClick(): void {
  isGlowing.value = true;
  isPressed.value = true;
  emit('titleClick');
  timers.setTimeout(() => (isPressed.value = false), PRESS_DURATION_MS);
  timers.setTimeout(() => (isGlowing.value = false), GLOW_DURATION_MS);
}
</script>

<template>
  <GlassPanel class="main-panel" :class="{ collapsed }">
    <div class="panel-inner">
      <header>
        <h1 :class="{ active: isGlowing, clicked: isPressed }" @click="onTitleClick">Starle Web</h1>
        <div class="subtitle">
          ✧ 寶劍鋒從磨礪出 ✧<br />
          ✧ 梅花香自苦寒來 ✧
        </div>
      </header>

      <nav>
        <RouterLink v-for="item in NAV_ITEMS" :key="item.to" :to="item.to" class="nav-item">
          {{ item.label }}
        </RouterLink>
      </nav>
    </div>
  </GlassPanel>
</template>

<style scoped>
/* grid-template-rows 1fr -> 0fr is what makes the height itself animatable. */
.glass-panel.main-panel {
  display: grid;
  grid-template-rows: 1fr;
  padding-block: 0;
  transition:
    opacity 1s var(--ease-spring),
    transform 1s var(--ease-spring),
    grid-template-rows 1s var(--ease-glide),
    margin 1s var(--ease-glide);
  will-change: opacity, transform;

  /* Releasing the height lets flex centring move the clock to the middle. */
  &.collapsed {
    opacity: 0;
    pointer-events: none;
    transform: translateY(50vh) scale(0.9);
    grid-template-rows: 0fr;
    margin-block: 0;

    .panel-inner {
      padding-block: 0;
    }
  }
}

.panel-inner {
  min-height: 0;
  overflow: hidden;
  padding-block: clamp(1.5rem, 3vw, 3rem);
  transition: padding 1s var(--ease-glide);
}

header,
.nav-item {
  animation: rise-in 0.9s var(--ease-spring) backwards;
}

.nav-item:nth-child(1) {
  animation-delay: 0.15s;
}
.nav-item:nth-child(2) {
  animation-delay: 0.25s;
}
.nav-item:nth-child(3) {
  animation-delay: 0.35s;
}

.nav-item {
  display: block;
  position: relative;
  overflow: hidden;
  margin: 1.5rem auto;
  padding: 0.75rem;
  border-radius: 3rem;
  background: var(--glass-navbg);
  border: 1px solid var(--glass-border);

  text-decoration: none;
  color: var(--text-primary);
  font-size: clamp(0.7rem, 5vw, 1.4rem);
  font-weight: 500;
  letter-spacing: clamp(4px, 1vw, 15px);

  transition:
    background 0.4s var(--ease-smooth),
    border-color 0.4s var(--ease-smooth),
    transform 0.4s var(--ease-smooth),
    box-shadow 0.4s var(--ease-smooth);

  /* Sheen that sweeps across on hover. */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      105deg,
      transparent 40%,
      color-mix(in srgb, var(--star-white) 12%, transparent) 50%,
      transparent 60%
    );
    transform: translateX(-100%);
    transition: transform 0.7s var(--ease-smooth);
    pointer-events: none;
  }

  &:hover,
  &:focus-visible {
    background: color-mix(in srgb, var(--star-white) 15%, transparent);
    border-color: color-mix(in srgb, var(--star-white) 25%, transparent);
    transform: translateY(-2px);
    box-shadow: 0 0 16px rgb(0 0 0 / 0.3);

    &::before {
      transform: translateX(100%);
    }
  }

  &:active {
    transform: translateY(0) scale(0.97);
  }

  &:focus-visible {
    outline: 2px solid var(--glow-blue);
    outline-offset: 2px;
  }
}

h1 {
  position: relative;
  display: inline-block;
  margin-block: 0 1rem;
  cursor: pointer;
  font-size: clamp(1.8rem, 8vw, 3rem);
  font-weight: 700;
  letter-spacing: 2px;
  text-shadow: 0 0 20px var(--glow-blue);
  transition:
    transform 0.4s var(--ease-spring),
    letter-spacing 0.5s var(--ease-smooth),
    text-shadow 0.5s var(--ease-smooth);

  &:hover {
    letter-spacing: 6px;
    text-shadow:
      0 0 12px var(--text-secondary),
      0 0 36px var(--glow-blue);
  }

  &.active {
    letter-spacing: 5px;
    text-shadow:
      0 0 12px var(--text-secondary),
      0 0 36px var(--glow-blue);
  }

  &:active,
  &.clicked {
    transform: scale(0.96);
  }

  &::before,
  &::after {
    content: '✧';
    position: absolute;
    top: 50%;
    transform: translateY(-50%);

    color: transparent;
    opacity: 0;

    background: linear-gradient(135deg, #3de7fd, #dd56ff);
    -webkit-background-clip: text;
    background-clip: text;
    filter: drop-shadow(0 0 5px rgb(255 255 255 / 0.2));
    transition:
      opacity 0.5s ease,
      transform 0.5s ease;
  }

  &::before {
    left: -4rem;
  }
  &::after {
    right: -4rem;
  }

  &.active::before,
  &.active::after {
    opacity: 1;
    transform: translateY(-50%) scale(1.2);
  }
}

.subtitle {
  font-family: var(--font-chinese);
  font-size: clamp(0.7rem, 3vw, 1.2rem);
  font-weight: 300;
  line-height: 1.9;
  margin-bottom: 1.5rem;
  letter-spacing: 3px;
  color: var(--text-secondary);
}

@media screen and (max-width: 768px) {
  .nav-item {
    margin: 1rem auto;
  }

  h1 {
    &::before {
      left: -2.2rem;
    }
    &::after {
      right: -2.2rem;
    }
  }
}

/* Landscape phones: save vertical space. */
@media screen and (max-height: 650px) {
  .panel-inner {
    padding-block: 1.25rem;
  }

  .nav-item {
    margin: 0.75rem auto;
    padding: 0.5rem;
  }

  h1 {
    margin-bottom: 0.5rem;
  }

  .subtitle {
    margin-bottom: 0.75rem;
    line-height: 1.6;
  }
}
</style>
