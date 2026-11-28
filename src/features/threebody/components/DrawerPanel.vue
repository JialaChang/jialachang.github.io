<script setup lang="ts">
import { useWindowEvent } from '@/composables/useWindowEvent';
import SvgIcon from '@/components/SvgIcon.vue';
import { ICONS } from '../data/icons';

const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();

useWindowEvent('keydown', (event) => {
  if (event.key === 'Escape' && props.open) emit('close');
});
</script>

<template>
  <aside class="drawer ui-glass" :class="{ show: open }" :aria-label="title">
    <div class="panel-header">
      <h2>{{ title }}</h2>
      <button
        type="button"
        class="ui-button close-button"
        :aria-label="`關閉${title}`"
        @click="emit('close')"
      >
        <SvgIcon :path="ICONS.close" />
      </button>
    </div>
    <slot />
  </aside>
</template>

<style scoped>
.drawer {
  /* Opaque enough to read without blurring the moving scene on every frame. */
  background: var(--ui-panel);
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  position: fixed;
  top: 1rem;
  right: 1rem;
  /* Stops above the control bar so its buttons stay reachable. */
  bottom: 6rem;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: min(24rem, calc(100vw - 2rem));
  overflow: hidden;
  border-radius: 1.25rem;

  visibility: hidden;
  opacity: 0;
  translate: calc(100% + 1rem) 0;
  transition:
    translate 0.45s var(--ui-ease-release),
    opacity 0.3s var(--ease-smooth),
    visibility 0.45s;
}

.drawer.show {
  visibility: visible;
  opacity: 1;
  translate: 0 0;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  align-self: stretch;
  padding: 1rem 1rem 0 1.5rem;
}

h2 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.35em;
}

.close-button {
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border-color: transparent;
  background: transparent;
}

@media (prefers-reduced-motion: reduce) {
  .drawer {
    translate: none;
    transition: none;
  }
}
</style>
