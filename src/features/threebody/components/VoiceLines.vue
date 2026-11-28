<script setup lang="ts">
import type { Utterance } from '../data/easterEggs';
import { REPLY_SECONDS } from '../story/StoryDirector';

defineProps<{ voices: readonly Utterance[] }>();
</script>

<!-- Quotations and exchanges, kept to the side so the narration is never talked over. -->
<template>
  <aside class="voices" aria-live="polite">
    <figure
      v-for="(voice, i) in voices"
      :key="voice.text"
      :class="{ continued: voice.speaker === voices[i - 1]?.speaker }"
      :style="{ animationDelay: `${i * REPLY_SECONDS}s` }"
    >
      <!-- Named once while the same one goes on speaking. -->
      <figcaption v-if="voice.speaker !== voices[i - 1]?.speaker">{{ voice.speaker }}</figcaption>
      <blockquote>{{ voice.text }}</blockquote>
    </figure>
  </aside>
</template>

<style scoped>
.voices {
  position: fixed;
  top: 10.5rem;
  right: 2.25rem;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.9rem;
  /* As wide as the longest line, so a sentence only breaks when the screen is too narrow. */
  width: max-content;
  max-width: calc(100vw - 2.5rem);
  text-align: right;
  text-shadow: var(--ui-narration-shadow);
  pointer-events: none;
}

figure {
  margin: 0;
  padding-right: 0.85rem;
  border-right: 2px solid var(--ui-accent);
  animation: ui-rise-in 0.8s var(--ease-smooth) backwards;
}

/* Closes up with the line before, so the two read as one speech. */
figure.continued {
  margin-top: -0.9rem;
}

figure.continued blockquote {
  margin: 0;
}

figcaption {
  color: var(--ui-accent);
  font-size: 0.75rem;
  letter-spacing: 0.3em;
}

blockquote {
  margin: 0.3rem 0 0;
  color: var(--ui-narration);
  font-size: 0.95rem;
  font-weight: 300;
  line-height: 1.7;
  letter-spacing: 0.1em;
  /* Never leaves a character or two alone on the last line. */
  text-wrap: balance;
}

/* No room at the side of a narrow screen: above the narration instead. */
@media screen and (max-width: 768px) {
  .voices {
    top: auto;
    right: auto;
    bottom: 11rem;
    left: 1.25rem;
    align-items: flex-start;
    text-align: left;
  }

  figure {
    padding: 0 0 0 0.85rem;
    border-right: none;
    border-left: 2px solid var(--ui-accent);
  }
}

@media (prefers-reduced-motion: reduce) {
  figure {
    animation: none;
  }
}
</style>
