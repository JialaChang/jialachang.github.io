<script setup lang="ts">
import { computed } from 'vue';
import { ERA_NAMES, PHENOMENON_NAMES, STILL_STAR_NAME } from '../data/narration';
import type { Climate } from '../simulation/climate';

const props = defineProps<{ climate: Climate; years: number; stillStar: boolean }>();

// Temperatures shown at the two ends of the gauge, relative to a comfortable day.
const GAUGE = { cold: 0.3, hot: 1.9 };

const warmth = computed(() => {
  const share = (props.climate.temperature - GAUGE.cold) / (GAUGE.hot - GAUGE.cold);
  return Math.min(1, Math.max(0, share));
});
</script>

<template>
  <div class="era-badge" :class="climate.era">
    <p class="era" aria-live="polite">{{ ERA_NAMES[climate.era] }}</p>
    <div class="gauge" role="img" :aria-label="`氣溫 ${Math.round(warmth * 100)}%`">
      <i :style="{ left: `${warmth * 100}%` }"></i>
    </div>
    <p class="detail">
      <span v-if="climate.phenomenon" class="phenomenon">
        {{ PHENOMENON_NAMES[climate.phenomenon] }}
      </span>
      <span v-if="stillStar" class="omen">{{ STILL_STAR_NAME }}</span>
      <span class="year"
        >第 <b>{{ years }}</b> 年</span
      >
    </p>
  </div>
</template>

<style scoped>
.era-badge {
  --tone: var(--ui-era-stable);
  position: fixed;
  top: 2rem;
  right: 2.25rem;
  width: 10rem;
  text-align: right;
  pointer-events: none;
}

.era-badge.chaotic {
  --tone: var(--ui-era-chaotic);
}

.era {
  margin: 0;
  color: var(--tone);
  font-family: var(--ui-font-title);
  font-size: clamp(1.5rem, 3.5vw, 2.25rem);
  letter-spacing: 0.2em;
  text-shadow: var(--ui-narration-shadow);
  transition: color 0.4s var(--ease-smooth);
}

/* A scale from cold to hot with a marker on the present temperature. */
.gauge {
  position: relative;
  height: 3px;
  margin-top: 0.75rem;
  background: var(--ui-temperature);
}

.gauge i {
  position: absolute;
  top: -4px;
  width: 2px;
  height: 11px;
  background: var(--ui-text);
  translate: -50% 0;
  transition: left 0.2s linear;
}

.detail {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.25rem 0.75rem;
  white-space: nowrap;
  margin: 0.6rem 0 0;
  color: var(--ui-text-dim);
  font-size: 0.8rem;
  letter-spacing: 0.15em;
}

.phenomenon {
  color: var(--tone);
}

.omen {
  color: var(--ui-era-chaotic);
}

.year b {
  font-family: var(--ui-font-mono);
  font-weight: 400;
}

@media screen and (max-width: 768px) {
  .era-badge {
    top: 1.25rem;
    right: 1.25rem;
    width: 7.5rem;
  }
}
</style>
