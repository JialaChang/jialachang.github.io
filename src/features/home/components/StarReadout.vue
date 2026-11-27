<script setup lang="ts">
import { builtShare, SWARM_SIZE, TRUSSES } from '../system/dysonSwarm';
import { STAR } from '../system/targets';
import FactGrid from './FactGrid.vue';
import ModuleBar from './ModuleBar.vue';
import LeadLine from './LeadLine.vue';
import StructurePanel from './StructurePanel.vue';

const facts = [
  { label: '質量', value: STAR.mass.toFixed(2), unit: 'M☉' },
  { label: '半徑', value: STAR.radius.toFixed(2), unit: 'R☉' },
  { label: '光度', value: STAR.luminosity.toFixed(2), unit: 'L☉' },
  { label: '表面', value: String(STAR.temperature), unit: 'K' },
];

const online = SWARM_SIZE - STAR.swarm.offline;
const rings = TRUSSES.map(({ name, gap }) => ({
  name,
  percent: Math.round(builtShare(gap) * 100),
}));
</script>

<template>
  <div class="readout">
    <LeadLine :text="STAR.description" />
    <FactGrid :facts="facts" />
    <StructurePanel name="戴森集能陣列" :note="STAR.swarm.note" :telemetry="STAR.swarm.telemetry">
      <ModuleBar
        :label="`集能板 ${online}/${SWARM_SIZE}`"
        :online="online"
        :total="SWARM_SIZE"
        continuous
      />
      <ModuleBar
        v-for="ring in rings"
        :key="ring.name"
        :label="`${ring.name}桁架 ${ring.percent}%`"
        :online="ring.percent"
        :total="100"
        continuous
      />
    </StructurePanel>
  </div>
</template>

<style scoped>
.readout {
  display: grid;
  gap: 0.65rem;
}
</style>
