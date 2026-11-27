<template>
  <main class="glass-panel">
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

  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--star-white) 6%, transparent),
    color-mix(in srgb, var(--star-white) 2%, transparent)
  );
  -webkit-backdrop-filter: blur(20px) saturate(140%);
  backdrop-filter: blur(20px) saturate(140%);
  border: 1px solid var(--glass-border);
  text-align: center;
  box-shadow:
    0 24px 60px rgb(0 0 0 / 0.45),
    inset 0 1px 0 rgb(255 255 255 / 0.1);
  /* `backwards` rather than `both`: a held end state would block later transitions. */
  animation: rise-in 0.9s var(--ease-spring) backwards;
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
