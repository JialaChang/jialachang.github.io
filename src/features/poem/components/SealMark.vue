<script setup lang="ts">
import { computed } from 'vue';
import { SEAL_GLYPH_BOX, SEAL_GLYPHS } from '../data/sealGlyphs';

// Paper left around the characters, in glyph box units.
const MARGIN = 10;

const props = defineProps<{ text: string }>();
const characters = computed(() => Array.from(props.text));
const width = SEAL_GLYPH_BOX + MARGIN * 2;
// One character makes a square seal; more stack downwards into a tall one.
const height = computed(() => characters.value.length * SEAL_GLYPH_BOX + MARGIN * 2);
</script>

<!-- 白文 seal: the characters are cut away, leaving paper showing through the cinnabar. -->
<template>
  <svg class="seal" :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="text">
    <rect class="stone" :width="width" :height="height" rx="5" />
    <path
      v-for="(character, index) in characters"
      :key="index"
      class="cut"
      :d="SEAL_GLYPHS[character]"
      :transform="`translate(${MARGIN} ${MARGIN + index * SEAL_GLYPH_BOX})`"
    />
  </svg>
</template>

<style scoped>
.seal {
  display: block;
}

.stone {
  fill: var(--cinnabar);
}

.cut {
  fill: none;
  stroke: var(--paper);
  stroke-width: 6.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
