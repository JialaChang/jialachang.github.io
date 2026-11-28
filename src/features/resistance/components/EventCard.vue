<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue';
import { MASTHEAD, TELEGRAM_MASTHEAD } from '../data/bulletins';
import type { Bulletin, ChoiceId } from '../model/types';

const props = defineProps<{ bulletin: Bulletin }>();
const emit = defineEmits<{ close: []; choose: [choice: ChoiceId] }>();

const masthead = computed(() => (props.bulletin.choices ? TELEGRAM_MASTHEAD : MASTHEAD));

const sheet = useTemplateRef<HTMLElement>('sheet');
// Focus moves onto the card, so a key press cannot reach the controls it covers.
onMounted(() => sheet.value?.querySelector('button')?.focus({ preventScroll: true }));
</script>

<template>
  <div class="event-backdrop">
    <article
      ref="sheet"
      class="sheet ui-scroll"
      :class="{ telegram: bulletin.choices }"
      role="dialog"
      aria-modal="true"
      :aria-label="bulletin.headline"
    >
      <!-- Mastheads of the time read from right to left. -->
      <h2 class="masthead" :aria-label="masthead">
        <span v-for="(character, index) in masthead" :key="index" aria-hidden="true">
          {{ character }}
        </span>
      </h2>
      <p class="date">{{ bulletin.date }}</p>

      <div class="columns">
        <h3 class="headline">{{ bulletin.headline }}</h3>
        <p class="body">{{ bulletin.body }}</p>
      </div>

      <div v-if="bulletin.choices" class="choices">
        <button
          v-for="choice in bulletin.choices"
          :key="choice.id"
          type="button"
          class="choice ui-button"
          @click="emit('choose', choice.id)"
        >
          <strong>{{ choice.label }}</strong>
          <span>{{ choice.effect }}</span>
        </button>
      </div>
      <template v-else>
        <p v-if="bulletin.effect" class="effect">〔{{ bulletin.effect }}〕</p>
        <button type="button" class="close ui-button" @click="emit('close')">繼續</button>
      </template>
    </article>
  </div>
</template>

<style scoped>
.event-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(10, 8, 5, 0.65);
}

.sheet {
  --ui-surface: transparent;
  --ui-surface-hover: color-mix(in srgb, var(--ink) 10%, transparent);
  --ui-text: var(--ink);
  --ui-border: var(--ink);
  --ui-border-hover: var(--ink);
  width: min(430px, 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  padding: 20px 24px;
  color: var(--ink);
  background:
    linear-gradient(165deg, rgba(255, 250, 230, 0.55), rgba(150, 128, 85, 0.25)), var(--paper);
  border: 1px solid var(--ink);
  outline: 3px double var(--ink);
  outline-offset: -9px;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.7);
  animation: arrive 0.35s var(--ease-smooth);
}

@keyframes arrive {
  from {
    opacity: 0;
    transform: translateY(14px) rotate(-1.2deg);
  }
}

.masthead {
  display: flex;
  flex-direction: row-reverse;
  justify-content: center;
  gap: 0.45em;
  padding-top: 6px;
  font-size: 2rem;
  font-weight: 900;
  line-height: 1.2;
}

.telegram .masthead {
  color: var(--seal);
}

.date {
  border-block: 1px solid var(--ink);
  padding: 3px 0;
  text-align: center;
  font-size: 0.78rem;
  letter-spacing: 0.25em;
}

/* Vertical columns, the headline rightmost. */
.columns {
  writing-mode: vertical-rl;
  align-self: center;
  height: 13.5em;
  max-width: 100%;
}

.headline {
  font-size: 1.5rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  line-height: 1.5;
  border-left: 3px double var(--ink);
  padding-left: 8px;
  margin-left: 12px;
}

.body {
  font-size: 1rem;
  line-height: 1.9;
  letter-spacing: 0.06em;
}

.effect {
  border-top: 1px dashed var(--ink);
  padding-top: 8px;
  font-size: 0.84rem;
  line-height: 1.7;
  text-align: center;
}

.close {
  align-self: center;
  margin-bottom: 4px;
  padding: 6px 28px 6px 32px;
  font-weight: 600;
  letter-spacing: 0.3em;
}

.choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 4px;
}

.choice {
  flex-direction: column;
  gap: 3px;
  line-height: 1.6;
}

.choice strong {
  letter-spacing: 0.25em;
}

.choice span {
  font-size: 0.78rem;
}
</style>
