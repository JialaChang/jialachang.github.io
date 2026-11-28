<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';

defineProps<{ caption: string }>();
const emit = defineEmits<{ skip: [] }>();

const button = useTemplateRef<HTMLButtonElement>('button');
// Focus leaves the controls underneath, so a key press cannot reach them.
onMounted(() => button.value?.focus({ preventScroll: true }));
</script>

<template>
  <!-- Covers the page, so nothing can be moved while the scene plays. -->
  <div class="scene-caption">
    <p class="date">{{ caption }}</p>
    <button ref="button" type="button" class="skip ui-button" @click="emit('skip')">略過</button>
  </div>
</template>

<style scoped>
.scene-caption {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 14px;
  padding: 0 20px 48px;
}

.date {
  padding: 6px 20px 6px 24px;
  font-size: 1.25rem;
  font-weight: 900;
  letter-spacing: 0.25em;
  color: var(--ink);
  background: var(--paper-card);
  border: 1px solid var(--ink);
  outline: 1px solid var(--ink);
  outline-offset: 2px;
  animation: rise 0.7s 0.4s var(--ease-smooth) both;
}

.skip {
  --ui-surface: var(--paper-card);
  --ui-surface-hover: var(--paper);
  --ui-text: var(--ink);
  --ui-border: var(--ink);
  --ui-border-hover: var(--ink);
  padding: 4px 18px 4px 22px;
  font-size: 0.8rem;
  letter-spacing: 0.3em;
}

/* Clear of the drawer's handle. */
@media (max-width: 760px) {
  .scene-caption {
    padding-bottom: calc(var(--drawer-handle) + 16px);
  }

  .date {
    font-size: 1rem;
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}
</style>
