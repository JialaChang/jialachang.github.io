<script setup lang="ts">
import { computed } from 'vue';
import type { StarForm } from '../composables/useThreeBody';
import { STARS } from '../data/stars';

const stars = defineModel<StarForm[]>('stars', { required: true });
const showLabels = defineModel<boolean>('showLabels', { required: true });
const props = defineProps<{ trailSeconds: number }>();
const emit = defineEmits<{ trailInput: [seconds: number]; apply: [] }>();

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
  <div class="fields ui-scroll">
    <label class="toggle">
      <input v-model="showLabels" type="checkbox" />
      顯示星名
    </label>

    <div class="input-container">
      <label for="point-time-input">軌跡時長</label>
      <div class="range-wrapper">
        <input
          id="point-time-input"
          type="range"
          class="ui-range"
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
        <label :for="`star${index}-mass`">{{ STARS[index]?.name }} 質量</label>
        <input :id="`star${index}-mass`" v-model="star.mass" type="number" step="0.1" />
      </div>

      <div class="input-container">
        <label>{{ STARS[index]?.name }} 座標</label>
        <div class="vector-inputs">
          <input
            v-for="(axis, i) in AXES"
            :key="axis"
            v-model="star.pos[i]"
            type="number"
            step="0.1"
            :aria-label="`${STARS[index]?.name} 座標 ${axis}`"
          />
        </div>
      </div>

      <div class="input-container">
        <label>{{ STARS[index]?.name }} 初速</label>
        <div class="vector-inputs">
          <input
            v-for="(axis, i) in AXES"
            :key="axis"
            v-model="star.vel[i]"
            type="number"
            step="0.1"
            :aria-label="`${STARS[index]?.name} 初速 ${axis}`"
          />
        </div>
      </div>
    </template>

    <button type="button" class="ui-button apply" @click="emit('apply')">用這組參數開始</button>
  </div>
</template>

<style scoped>
.fields {
  display: flex;
  flex-direction: column;
  align-items: center;
  align-self: stretch;
  flex: 1;
  min-height: 0;
}

.apply {
  --ui-radius: 10px;
  flex-shrink: 0;
  margin: 1.25rem 0 0.25rem;
  letter-spacing: 0.15em;
}

.toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0.5rem 0 1rem;
  color: var(--ui-text-dim);
  font-size: 0.85rem;
  cursor: pointer;
}

.toggle input {
  accent-color: var(--ui-accent);
}

.input-container {
  display: flex;
  align-items: center;
  flex: 1 0 auto;
  justify-content: center;
  width: 85%;
  margin-top: 1rem;
}

.input-container label {
  margin-right: 1rem;
  font-size: 0.85rem;
  color: var(--ui-text-dim);
  white-space: nowrap;
}

.input-container input[type='number'] {
  width: 0;
  flex-grow: 1;
  height: 2rem;
  padding: 0 0.5rem;
  box-sizing: border-box;

  border: 1px solid var(--ui-border);
  background: var(--ui-surface);
  color: var(--ui-text);
  border-radius: 8px;
  font-family: var(--ui-font-mono);
  font-size: 0.8rem;
  text-align: center;
  font-variant-numeric: tabular-nums;

  outline: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.input-container input[type='number']:hover {
  border-color: var(--ui-border-hover);
}

.input-container input[type='number']:focus {
  border-color: var(--ui-accent);
  background: var(--ui-accent-soft);
  box-shadow: 0 0 0 3px var(--ui-accent-soft);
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

  background: var(--ui-tooltip);
  border: 1px solid var(--ui-border);
  color: var(--ui-text);
  padding: 2px 8px;
  border-radius: 6px;
  font-family: var(--ui-font-mono);
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  box-shadow: var(--ui-shadow-hover);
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
</style>
