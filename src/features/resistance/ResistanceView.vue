<!--
  抗戰到底・一九三七 (Resist to the End, 1937)

  In memory of the 89th anniversary of the Marco Polo Bridge Incident (1937-07-07 to 2026-07-07).

  Province borders come from the Wikimedia Commons map "空白中華民國全圖.svg" by Lilauid
  (CC BY-SA 4.0): vector paths were extracted per province, the nine Northeast provinces merged
  back into the three of the 1930s, Hainan folded into Guangdong, municipalities kept as separate
  shapes, a mislabelled Chahar fixed and coordinates simplified into MAP_DATA. The adapted map is
  likewise CC BY-SA 4.0.
-->
<script setup lang="ts">
import { ref } from 'vue';
import GameScreen from './components/GameScreen.vue';
import './resistance.css';

// Counts the games played this visit; each one gets a screen of its own.
const round = ref(0);
</script>

<template>
  <GameScreen :key="round" @restart="round++" />
</template>
