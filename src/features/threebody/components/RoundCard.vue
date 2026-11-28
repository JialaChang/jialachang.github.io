<script setup lang="ts">
defineProps<{ number: number; opening: string }>();
</script>

<template>
  <section class="round-card" aria-live="polite">
    <h2>
      第 <span>{{ number }}</span> 號文明
    </h2>
    <p>{{ opening }}</p>
  </section>
</template>

<style scoped>
.round-card {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 1.5rem;
  text-align: center;
  pointer-events: none;
}

h2 {
  margin: 0;
  color: var(--ui-narration);
  font-family: var(--ui-font-title);
  font-size: clamp(1.75rem, 5vw, 3rem);
  font-weight: 400;
  letter-spacing: 0.3em;
  /* Waits for the stage to finish darkening. */
  animation: ui-rise-in 0.9s var(--ease-smooth) 0.2s backwards;
}

h2 span {
  font-family: var(--ui-font-mono);
}

p {
  margin: 1rem 0 0;
  color: var(--ui-text-dim);
  font-weight: 300;
  letter-spacing: 0.18em;
  animation: ui-rise-in 0.9s var(--ease-smooth) 0.7s backwards;
}

@media (prefers-reduced-motion: reduce) {
  h2,
  p {
    animation: none;
  }
}
</style>
