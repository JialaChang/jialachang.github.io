<script setup lang="ts">
import type { Poem } from '../data/poems';

defineProps<{ poem: Poem }>();
</script>

<template>
  <article class="poem-card">
    <h2 class="poem-title">
      <span class="title-text">{{ poem.title }}</span>
      <span class="divider"></span>
      <span class="author">&nbsp;&nbsp;{{ poem.author }}</span>
    </h2>
    <p>
      <template v-for="(line, index) in poem.lines" :key="line">
        <br v-if="index > 0" />{{ line }}
      </template>
    </p>
  </article>
</template>

<style scoped>
.poem-card {
  position: relative;
  flex: 0 0 var(--card-w);
  margin-inline: calc(-1 * var(--overlap)); /* stacks neighbouring cards */
  box-sizing: border-box;
  max-height: 100%;
  overflow-y: auto;
  scroll-snap-align: center;

  padding: clamp(2rem, 6vh, 4rem);
  border-radius: 8px;

  background-color: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  border-left: 5px solid var(--ui-text);
  border-right: 5px solid var(--ui-text);
  text-align: center;

  /* transform and opacity are driven by the scroll position, so they must not transition. */
  transition:
    box-shadow 0.3s ease,
    border-color 0.3s ease;
  animation: fade-in 1s ease-out backwards;
  will-change: transform, opacity;
}

.poem-card:nth-child(2) {
  animation-delay: 0.1s;
}
.poem-card:nth-child(3) {
  animation-delay: 0.2s;
}
.poem-card:nth-child(4) {
  animation-delay: 0.3s;
}
.poem-card:nth-child(5) {
  animation-delay: 0.4s;
}

.poem-card:hover {
  box-shadow: 0 10px 20px color-mix(in srgb, var(--ui-text) 70%, transparent);
}

.poem-card::after {
  content: '◈';
  display: block;
  margin-top: 1.5rem;
  color: var(--ui-text);
  opacity: 0.5;
  font-size: 1.5em;
}

h2 {
  margin-block: 0 2rem;
  font-size: 1.7rem;
  font-weight: 700;
  color: var(--text-poem);
}

.poem-title {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  letter-spacing: 0.5rem;
}

.poem-title span:not(.divider) {
  flex: 1;
}

.poem-title .title-text {
  text-align: right;
}

.poem-title .author {
  text-align: left;
  font-size: 0.9em;
  opacity: 0.8;
}

.poem-title .divider {
  flex: 0 0 45px;
  height: 1px;
  background-color: var(--ui-text);
}

p {
  margin-block: 1.5rem 0;
  font-size: 1.3rem;
  font-weight: 400;
  letter-spacing: 0.3rem;
  line-height: clamp(2.8rem, 7vh, 4rem);
}

/* Fade only: opacity returns to the arc calculation once the animation ends. */
@keyframes fade-in {
  from {
    opacity: 0;
  }
}

@media screen and (max-width: 768px) {
  .poem-card {
    padding: 1.75rem 1.25rem;
  }

  h2 {
    font-size: 1.4rem;
  }

  p {
    font-size: 1.1rem;
    letter-spacing: 0.2rem;
    line-height: 2.6rem;
  }
}
</style>
