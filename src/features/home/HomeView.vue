<script setup lang="ts">
import { ref } from 'vue';
import AboutSection from './components/AboutSection.vue';
import ClockWidget from './components/ClockWidget.vue';
import MainPanel from './components/MainPanel.vue';
import StarField from './components/StarField.vue';
import { useFullPagePaging } from './composables/useFullPagePaging';
import { useShootingStars } from './composables/useShootingStars';
import './home.css';

const PAGE_COUNT = 2;

const { currentPage } = useFullPagePaging(PAGE_COUNT);
const { shootingStars, shower } = useShootingStars();
const clockExpanded = ref(false);
</script>

<template>
  <div class="main-wrapper" :style="{ transform: `translate3d(0, -${currentPage * 100}vh, 0)` }">
    <section id="main" class="page-section">
      <StarField :shooting-stars="shootingStars" />
      <ClockWidget v-model:expanded="clockExpanded" />
      <MainPanel :collapsed="clockExpanded" @title-click="shower" />
    </section>

    <section id="about" class="page-section">
      <AboutSection />
    </section>
  </div>
</template>

<style scoped>
.main-wrapper {
  width: 100%;
  height: 100%;
  position: absolute;
  transition: transform 1.2s var(--ease-glide);
}

.page-section {
  display: flex;
  position: relative;
  width: 100vw;
  height: 100vh;
  /* Dynamic viewport height keeps content centred when mobile address bars resize. */
  height: 100dvh;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  overflow: hidden;
  will-change: transform;
}
</style>
