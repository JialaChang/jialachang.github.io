<script setup lang="ts">
import { computed } from 'vue';
import { orbitalPeriodDays, type Planet } from '../system/starSystem';
import FactGrid from './FactGrid.vue';
import ModuleBar from './ModuleBar.vue';
import LeadLine from './LeadLine.vue';
import StructurePanel from './StructurePanel.vue';

const props = defineProps<{ planet: Planet }>();

const facts = computed(() => [
  { label: '半長軸', value: props.planet.orbitAu.toFixed(2), unit: 'AU' },
  { label: '公轉', value: orbitalPeriodDays(props.planet.orbitAu).toFixed(0), unit: '日' },
  { label: '自轉', value: props.planet.dayLength.replace(' h', ''), unit: 'h' },
  { label: '地表', value: props.planet.temperature.replace(' °C', ''), unit: '°C' },
]);
</script>

<template>
  <div class="readout">
    <LeadLine :text="planet.page.description" />
    <FactGrid :facts="facts" />
    <section class="atmosphere" aria-label="大氣組成">
      <header class="label">
        <span>大氣組成</span>
        <span>{{ planet.pressure }}</span>
      </header>
      <div class="mixture" aria-hidden="true">
        <i v-for="part in planet.atmosphere" :key="part.gas" :style="{ flexGrow: part.share }" />
      </div>
      <ul>
        <li v-for="part in planet.atmosphere" :key="part.gas">{{ part.gas }} {{ part.share }}%</li>
      </ul>
    </section>
    <StructurePanel
      :name="planet.structure.name"
      :note="planet.structure.note"
      :telemetry="planet.telemetry"
    >
      <ModuleBar
        :label="`${planet.structure.modules.label} ${planet.structure.modules.online}/${planet.structure.modules.total}`"
        :online="planet.structure.modules.online"
        :total="planet.structure.modules.total"
      />
    </StructurePanel>
  </div>
</template>

<style scoped>
.readout {
  display: grid;
  gap: 0.65rem;
}

.atmosphere {
  display: grid;
  gap: 0.3rem;
}

.atmosphere header {
  display: flex;
  justify-content: space-between;
}

.mixture {
  display: flex;
  gap: 2px;
  height: 5px;
  background: var(--ui-border);
}

.mixture i {
  flex-basis: 2px;
  background: var(--ui-accent);
}

.mixture i:nth-child(2) {
  opacity: 0.55;
}

.mixture i:nth-child(3) {
  opacity: 0.3;
}

ul {
  display: flex;
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
}
</style>
