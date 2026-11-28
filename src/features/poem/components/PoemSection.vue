<script setup lang="ts">
import { computed } from 'vue';
import type { Poem } from '../data/poems';
import { toColumns } from '../data/poemColumns';
import { POEM_FONT_PX, type Placement } from '../sheet/layout';
import SealMark from './SealMark.vue';

const props = defineProps<{ poem: Poem; placement: Placement }>();
const columns = computed(() => toColumns(props.poem.lines));
const position = computed(() => ({
  left: `${props.placement.x}px`,
  top: `${props.placement.y}px`,
  fontSize: `${POEM_FONT_PX * props.placement.scale}px`,
}));
</script>

<!-- Written in vertical-rl: every block below is one column, right to left. -->
<template>
  <section class="poem-section" :style="position" :data-poem="poem.title">
    <h2 class="title">{{ poem.title }}</h2>
    <p class="body">
      <span v-for="(column, index) in columns" :key="index" class="column">{{ column }}</span>
    </p>
    <p class="signature">
      <span class="author">{{ poem.author }}</span>
      <SealMark class="stamp" :text="poem.seal" />
    </p>
  </section>
</template>

<style scoped>
/* The em metrics here are mirrored by estimateBounds in sheet/layout.ts. */
.poem-section {
  position: absolute;
  width: max-content;
  height: max-content;
  padding: 0 0.5em;

  writing-mode: vertical-rl;
  line-height: 2.2; /* the column pitch, since lines run vertically */
  letter-spacing: 0.32em;
  color: var(--ink);
}

.title {
  margin: 0 0 0 0.6em;
  font-size: 1.2em;
  font-weight: 700;
  letter-spacing: 0.4em;
}

.body {
  margin: 0;
  padding-top: 1.6em; /* the poem starts a little below its title */
}

.column {
  display: block;
}

.signature {
  margin: 0 0.8em 0 0;
  padding-top: 4.5em;
  font-size: 0.8em;
  color: var(--ink-light);
}

/* The seal sits below the name, its height following from the number of characters. */
.stamp {
  display: inline-block;
  width: 2.1em;
  height: auto;
  margin-top: 0.4em;
  vertical-align: middle;
}
</style>
