<script setup lang="ts">
import { useClock } from '../composables/useClock';

const expanded = defineModel<boolean>('expanded', { required: true });
const { time, date } = useClock();
</script>

<template>
  <div class="clock" :class="{ expanded }" @click="expanded = !expanded">
    <div class="time">{{ time }}</div>
    <div class="date">{{ date }}</div>
  </div>
</template>

<style scoped>
.clock {
  z-index: var(--layer-content);
  position: relative;
  margin-top: 1rem;
  font-family: 'Cascadia Mono', Consolas, 'Courier New', monospace;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
  text-align: center;
  cursor: pointer;
  transition: margin 1s var(--ease-glide);
  animation: rise-in 0.9s var(--ease-spring) backwards;

  .time {
    font-size: clamp(2.5rem, 10vw, 3.5rem);
    letter-spacing: 4px;
    transition:
      font-size 0.8s ease,
      color 0.8s ease,
      text-shadow 0.8s ease,
      transform 0.3s var(--ease-smooth);
  }

  /* font-size: 0 also removes the space the hidden date would take. */
  .date {
    font-size: 0;
    opacity: 0;
    letter-spacing: 3px;
    transition:
      opacity 0.5s ease,
      margin 0.5s ease,
      font-size 0.5s ease;
  }

  &.expanded {
    margin-top: 0;

    .time {
      font-size: clamp(3.5rem, 15vw, 8rem);
      color: var(--text-secondary);
      text-shadow: 0 0 20px var(--glow-blue);
    }

    .date {
      opacity: 1;
      font-size: clamp(1.2rem, 5vw, 2rem);
      margin: 2.5rem;
    }
  }

  &:hover .time {
    color: var(--text-primary);
  }

  &:not(.expanded):hover .time {
    text-shadow: 0 0 15px var(--glow-wblue);
    transform: scale(1.05);
  }

  &:active .time {
    transform: scale(0.96);
  }
}

/* Landscape phones. */
@media screen and (max-height: 650px) {
  .clock.expanded .date {
    margin: 1.25rem;
  }
}
</style>
