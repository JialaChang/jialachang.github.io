<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import type { Scene } from '../../data/news/scenes';

defineProps<{ scene: Scene; date?: string }>();
const emit = defineEmits<{ close: [] }>();

const button = useTemplateRef<HTMLButtonElement>('button');
onMounted(() => button.value?.focus({ preventScroll: true }));
</script>

<template>
  <!-- A window over the middle of the page; the war stays in view around it. -->
  <div class="super-event">
    <article class="window ui-scroll" role="dialog" :aria-label="scene.title">
      <header class="bar">
        <h2 class="title">{{ scene.title }}</h2>
        <p class="date">{{ scene.date ?? date }}</p>
      </header>
      <figure class="frame">
        <img class="photo" :src="scene.photo" :alt="scene.alt" />
        <figcaption class="quote">
          <p>「{{ scene.quote }}」</p>
          <p class="source">——{{ scene.source }}</p>
        </figcaption>
      </figure>
      <button ref="button" type="button" class="close ui-button" @click="emit('close')">
        {{ scene.reply }}
      </button>
    </article>
  </div>
</template>

<style scoped>
.super-event {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 12px;
  pointer-events: none;
}

.window {
  pointer-events: auto;
  width: min(680px, 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 10px 10px 14px;
  background: var(--table-raised);
  border: 1px solid var(--ui-border-hover);
  outline: 4px solid var(--blackout);
  box-shadow: 0 24px 80px 12px rgba(0, 0, 0, 0.75);
  animation: surface 0.9s ease both;
}

.bar {
  align-self: stretch;
  text-align: center;
  border-bottom: 1px solid var(--ui-border);
  padding-bottom: 8px;
}

.title {
  padding-left: 0.4em; /* offsets the trailing letter-spacing */
  font-size: 1.7rem;
  font-weight: 900;
  letter-spacing: 0.4em;
}

.date {
  font-size: 0.76rem;
  letter-spacing: 0.35em;
  color: var(--ui-text-dim);
}

.frame {
  position: relative;
  align-self: stretch;
  overflow: hidden;
}

/* One height for every event, whatever the shape of its print. The tones are baked into the
   files, and the photo gets its own layer, so the slow push-in stays smooth. */
.photo {
  display: block;
  width: 100%;
  height: min(470px, calc(100dvh - 270px));
  min-height: 180px;
  object-fit: contain;
  background: var(--blackout);
  will-change: transform;
  animation: approach 16s ease-out both;
}

/* Words of the time, set into the foot of the photograph. */
.quote {
  position: absolute;
  inset: auto 0 0;
  padding: 56px 18px 12px;
  text-align: right;
  font-weight: 600;
  line-height: 1.8;
  text-wrap: balance;
  background: linear-gradient(transparent, rgba(8, 6, 4, 0.72) 40%, rgba(8, 6, 4, 0.9));
  animation: surface 1.8s 0.9s ease both;
}

.source {
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--ui-text-muted);
}

.close {
  padding: 6px 34px 6px 39px;
  letter-spacing: 0.4em;
}

/* A narrow photograph has no room for the words, so they go beneath it. */
@media (max-width: 560px) {
  .photo {
    height: auto;
    max-height: 42dvh;
  }

  .quote {
    position: static;
    padding: 10px 4px 0;
    text-align: left;
    background: none;
    font-size: 0.92rem;
  }
}

@keyframes surface {
  from {
    opacity: 0;
  }
}

@keyframes approach {
  to {
    transform: scale(1.07);
  }
}
</style>
