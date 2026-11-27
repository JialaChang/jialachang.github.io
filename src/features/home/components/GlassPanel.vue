<template>
  <main class="glass-panel ui-glass">
    <slot />
  </main>
</template>

<style scoped>
.glass-panel {
  z-index: var(--layer-content);
  position: relative;

  width: 80%;
  max-width: 450px;
  margin-block: 1.5rem;
  padding: clamp(1.5rem, 3vw, 3rem);
  border-radius: 2rem;

  text-align: center;
  /* `backwards` rather than `both`: a held end state would block later transitions. */
  animation: ui-rise-in 0.9s var(--ease-spring) backwards;
}

@media screen and (max-width: 768px) {
  .glass-panel {
    width: 80%;
    border-radius: 1.5rem;
  }
}

/* Landscape phones: save vertical space. */
@media screen and (max-height: 650px) {
  .glass-panel {
    margin-block: 1rem;
    padding-block: 1.25rem;
  }
}
</style>
