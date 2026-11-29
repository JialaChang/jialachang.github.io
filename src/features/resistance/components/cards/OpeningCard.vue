<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { useWindowEvent } from '@/composables/useWindowEvent';
import flag from '../../assets/flag-roc.svg';
import speechPhoto from '../../assets/opening-speech.webp';

const emit = defineEmits<{ close: [] }>();

const button = useTemplateRef<HTMLButtonElement>('button');
onMounted(() => button.value?.focus({ preventScroll: true }));

useWindowEvent('keydown', (event) => {
  if (event.key === 'Escape') emit('close');
});
</script>

<template>
  <!-- Out of the dark: the flag, the speaker, the words, then the way in. -->
  <section class="opening" aria-label="開場">
    <img class="flag" :src="flag" alt="中華民國國旗" />
    <img class="photo" :src="speechPhoto" alt="蔣中正在講臺上握拳發表演說" />
    <!-- Quoted verbatim from the 廬山談話; check any change against a source. -->
    <blockquote class="quote">
      <p>
        「如果戰端一開，那就是地無分南北，年無分老幼，無論何人，皆有守土抗戰之責任，皆應抱定犧牲一切之決心。」
      </p>
      <footer class="source">——蔣中正・廬山談話，民國二十六年七月十七日</footer>
    </blockquote>
    <button ref="button" type="button" class="enter ui-button" @click="emit('close')">
      共赴國難
    </button>
  </section>
</template>

<style scoped>
.opening {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: safe center;
  gap: 18px;
  padding: 20px;
  overflow-y: auto;
  background: var(--blackout);
}

.flag {
  flex: none;
  display: block;
  width: clamp(96px, 16dvh, 150px);
  /* Dimmed, so it sits in the same light as the old print. */
  filter: saturate(0.82) brightness(0.88);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.6);
  animation: emerge 1.6s 0.3s ease both;
}

.photo {
  display: block;
  width: min(900px, 100%);
  max-height: 54dvh;
  object-fit: contain;
  /* The print dissolves into the dark at its edges. */
  mask-image: radial-gradient(ellipse 72% 75% at 50% 45%, black 58%, transparent 100%);
  animation: emerge 2.4s 1.5s ease both;
}

.quote {
  max-width: 34em;
  text-align: center;
  font-size: 1.12rem;
  font-weight: 600;
  line-height: 2;
  letter-spacing: 0.08em;
  text-wrap: balance;
  animation: emerge 2s 3.1s ease both;
}

.source {
  margin-top: 6px;
  font-size: 0.8rem;
  font-weight: 400;
  color: var(--ui-text-muted);
}

.enter {
  flex: none;
  padding: 8px 36px 8px 41px;
  letter-spacing: 0.4em;
  animation: emerge 1.2s 4.6s ease both;
}

@keyframes emerge {
  from {
    opacity: 0;
  }
}

@media (max-width: 560px) {
  .quote {
    font-size: 0.95rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .flag,
  .photo,
  .quote,
  .enter {
    animation: none;
  }
}
</style>
