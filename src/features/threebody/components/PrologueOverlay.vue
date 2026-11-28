<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import { PROLOGUE_LINES } from '../data/narration';
import NarrationLine from './NarrationLine.vue';

const props = defineProps<{ lineIndex: number }>();
const emit = defineEmits<{ close: [] }>();
const button = useTemplateRef<HTMLButtonElement>('button');

onMounted(() => button.value?.focus({ preventScroll: true }));

useWindowEvent('keydown', (event) => {
  if (event.key === 'Escape') emit('close');
});

const isLastLine = () => props.lineIndex === PROLOGUE_LINES.length - 1;
</script>

<template>
  <div class="prologue" @click="emit('close')">
    <NarrationLine :text="PROLOGUE_LINES[lineIndex] ?? null" />
    <button ref="button" type="button" class="ui-button">
      {{ isLastLine() ? '開始觀測' : '略過' }}
    </button>
  </div>
</template>

<style scoped>
.prologue {
  position: fixed;
  inset: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 1.5rem;
  padding-bottom: max(3rem, 9vh);
  background: var(--ui-prologue-shade);
  cursor: pointer;
}

button {
  min-width: 9rem;
  padding: 0.65rem 1.5rem;
  font-size: 0.9rem;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
}
</style>
