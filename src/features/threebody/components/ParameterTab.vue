<script setup lang="ts">
import { computed } from 'vue';
import type { StarForm } from '../composables/useThreeBody';
import { STARS } from '../data/stars';

const stars = defineModel<StarForm[]>('stars', { required: true });
const props = defineProps<{ trailSeconds: number }>();
const emit = defineEmits<{ trailInput: [seconds: number] }>();

const MAX_TRAIL_SECONDS = 60;
const THUMB_SIZE_PX = 16;
const AXES = ['X', 'Y', 'Z'];

// The thumb centre travels a thumb-width less than the track, hence the pixel correction.
const tooltipLeft = computed(() => {
  const ratio = props.trailSeconds / MAX_TRAIL_SECONDS;
  return `calc(${ratio * 100}% + ${THUMB_SIZE_PX / 2 - ratio * THUMB_SIZE_PX}px)`;
});

function onTrailInput(event: Event): void {
  emit('trailInput', Number((event.target as HTMLInputElement).value));
}
</script>

<template>
  <div class="input-container">
    <label for="point-time-input">軌跡時長</label>
    <div class="range-wrapper">
      <input
        id="point-time-input"
        type="range"
        min="0"
        :max="MAX_TRAIL_SECONDS"
        step="1"
        :value="trailSeconds"
        @input="onTrailInput"
      />
      <span class="range-tooltip" :style="{ left: tooltipLeft }">{{ trailSeconds }}</span>
    </div>
  </div>

  <template v-for="(star, index) in stars" :key="index">
    <div class="input-container">
      <label :for="`star${index}-mass`">{{ STARS[index]?.name }}質量</label>
      <input :id="`star${index}-mass`" v-model="star.mass" type="number" step="0.1" />
    </div>

    <div class="input-container">
      <label>{{ STARS[index]?.name }}座標</label>
      <div class="vector-inputs">
        <input
          v-for="(axis, i) in AXES"
          :key="axis"
          v-model="star.pos[i]"
          type="number"
          step="0.1"
          :aria-label="`${STARS[index]?.name}座標 ${axis}`"
        />
      </div>
    </div>

    <div class="input-container">
      <label>{{ STARS[index]?.name }}初速</label>
      <div class="vector-inputs">
        <input
          v-for="(axis, i) in AXES"
          :key="axis"
          v-model="star.vel[i]"
          type="number"
          step="0.1"
          :aria-label="`${STARS[index]?.name}初速 ${axis}`"
        />
      </div>
    </div>
  </template>
</template>

<style scoped>
.input-container {
  display: flex;
  align-items: center;
  flex: 1 1;
  justify-content: center;
  width: 70%;
  margin-top: 1rem;
}

.input-container label {
  margin-right: 1rem;
  font-size: 0.85rem;
  color: var(--text-dim);
  white-space: nowrap;
}

.input-container input {
  width: 0;
  flex-grow: 1;
  height: 2rem;
  padding: 0 0.5rem;
  box-sizing: border-box;

  border: 1px solid var(--input-border);
  background: var(--input-color);
  color: var(--text-input);
  border-radius: 8px;
  font-family: inherit;
  font-size: 0.85rem;
  text-align: center;
  font-variant-numeric: tabular-nums;

  outline: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.input-container input:hover {
  border-color: rgba(255, 255, 255, 0.3);
}

.input-container input:focus {
  border-color: var(--accent);
  background: rgba(124, 158, 255, 0.08);
  box-shadow: 0 0 0 3px rgba(124, 158, 255, 0.18);
}

.input-container .vector-inputs {
  display: flex;
  gap: 6px;
  flex: 1 1;
}

.input-container .vector-inputs input {
  width: 0;
  flex-grow: 1;
}

.range-wrapper {
  position: relative;
  flex-grow: 1;
  display: flex;
  align-items: center;
  width: 0;
}

.range-wrapper .range-tooltip {
  position: absolute;
  top: -1.75rem;
  left: 0;
  transform: translateX(-50%);

  background: rgba(13, 17, 30, 0.85);
  border: 1px solid var(--input-border);
  color: var(--text-color);
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: bold;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
  pointer-events: none;

  opacity: 0;
  transition: opacity 0.2s ease;
}

.range-wrapper:hover .range-tooltip,
input[type='range']:active + .range-tooltip {
  opacity: 1;
}

input[type='number']::-webkit-inner-spin-button,
input[type='number']::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type='number'] {
  appearance: textfield;
}

input[type='range'] {
  -webkit-appearance: none;
  appearance: none;
  background: transparent;
  border: none;
  outline: none;
  padding: 0;
  box-shadow: none;
}
input[type='range']::-webkit-slider-runnable-track {
  width: 100%;
  height: 5px;
  cursor: pointer;
  background: var(--input-border);
  border-radius: 3px;
}
input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
  margin-top: -5.5px;
  height: 16px;
  width: 16px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent-glow);
  cursor: pointer;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
}
input[type='range']::-webkit-slider-thumb:hover {
  transform: scale(1.15);
  box-shadow: 0 0 14px var(--accent-glow);
}
input[type='range']::-moz-range-track {
  width: 100%;
  height: 5px;
  cursor: pointer;
  background: var(--input-border);
  border-radius: 3px;
}
input[type='range']::-moz-range-thumb {
  height: 16px;
  width: 16px;
  border: none;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent-glow);
  cursor: pointer;
}

@media screen and (max-width: 768px) {
  .input-container {
    width: 85%;
  }
}
</style>
