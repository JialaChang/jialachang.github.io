<script setup lang="ts">
import { EPOCHS } from '../data/epochs';

defineProps<{
  paused: boolean;
  number: number;
  epoch: number;
  // Share of the way to the last epoch.
  progress: number;
}>();
</script>

<template>
  <header class="title-block">
    <h1>三體</h1>
    <p class="subtitle" lang="en">Trisolaris</p>
    <p class="status" :class="{ paused }">
      {{ paused ? '時間靜止' : '觀測中' }} · 第 <span>{{ number }}</span> 號文明
    </p>
    <div
      class="progress"
      role="progressbar"
      aria-label="文明發展"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(progress * 100)"
    >
      <!-- One cell per epoch to be reached; each fills between its threshold and the next. -->
      <i
        v-for="(next, i) in EPOCHS.slice(1)"
        :key="next.name"
        :style="{
          '--fill': Math.min(
            1,
            Math.max(
              0,
              (progress * EPOCHS.at(-1)!.from - EPOCHS[i]!.from) / (next.from - EPOCHS[i]!.from),
            ),
          ),
        }"
      ></i>
    </div>
    <p class="epoch">{{ EPOCHS[epoch]?.name }}</p>
  </header>
</template>

<style scoped>
.title-block {
  position: fixed;
  top: 2rem;
  left: 2.25rem;
  pointer-events: none;
}

h1 {
  margin: 0;
  font-family: var(--ui-font-title);
  font-size: clamp(2.75rem, 6.5vw, 4.5rem);
  /* The face ships one weight; a synthesised bold would clog its strokes. */
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: 0.2em;
  text-shadow: var(--ui-narration-shadow);
}

.subtitle {
  margin: 0.25rem 0 0;
  color: var(--ui-text-dim);
  font-size: clamp(0.85rem, 1.6vw, 1.1rem);
  font-weight: 300;
  letter-spacing: 0.45em;
  text-transform: uppercase;
}

.status {
  display: flex;
  align-items: center;
  gap: 0.35em;
  margin: 1.25rem 0 0;
  padding-top: 0.75rem;
  border-top: 1px solid var(--ui-border);
  color: var(--ui-text-dim);
  font-size: 0.8rem;
  letter-spacing: 0.15em;
}

.status::before {
  content: '';
  width: 6px;
  height: 6px;
  margin-right: 0.35em;
  border-radius: 50%;
  background: var(--ui-accent);
  box-shadow: 0 0 8px var(--ui-accent);
  animation: pulse 2.4s ease-in-out infinite;
}

.status.paused::before {
  background: var(--ui-text-dim);
  box-shadow: none;
  animation: none;
}

.status span {
  font-family: var(--ui-font-mono);
}

.progress {
  display: flex;
  gap: 4px;
  margin-top: 0.75rem;
}

.progress i {
  flex: 1;
  height: 3px;
  background: linear-gradient(
    to right,
    var(--ui-accent) calc(var(--fill) * 100%),
    var(--ui-border) calc(var(--fill) * 100%)
  );
}

.epoch {
  margin: 0.5rem 0 0;
  font-size: 0.85rem;
  letter-spacing: 0.3em;
}

@keyframes pulse {
  50% {
    opacity: 0.3;
  }
}

@media screen and (max-width: 768px) {
  .title-block {
    top: 1.25rem;
    left: 1.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .status::before {
    animation: none;
  }
}
</style>
