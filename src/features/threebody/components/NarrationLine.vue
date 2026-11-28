<script setup lang="ts">
defineProps<{ text: string | null }>();
</script>

<template>
  <div class="narration" aria-live="polite">
    <Transition name="line" mode="out-in" appear>
      <p v-if="text" :key="text">{{ text }}</p>
    </Transition>
  </div>
</template>

<style scoped>
.narration {
  display: flex;
  justify-content: center;
  min-height: 4rem;
  padding: 0 1.5rem;
  text-align: center;
}

p {
  margin: 0;
  color: var(--ui-narration);
  font-size: clamp(1.05rem, 2.4vw, 1.5rem);
  font-weight: 300;
  line-height: 1.8;
  letter-spacing: 0.18em;
  text-shadow: var(--ui-narration-shadow);
  text-wrap: balance;
}

.line-enter-active,
.line-leave-active {
  transition:
    opacity 0.7s ease,
    filter 0.7s ease;
}

.line-enter-from,
.line-leave-to {
  opacity: 0;
  filter: blur(6px);
}

@media (prefers-reduced-motion: reduce) {
  .line-enter-active,
  .line-leave-active {
    transition: none;
  }
}
</style>
