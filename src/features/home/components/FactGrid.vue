<script setup lang="ts">
defineProps<{ facts: readonly { label: string; value: string; unit: string }[] }>();
</script>

<template>
  <dl>
    <div v-for="fact in facts" :key="fact.label">
      <dt class="label">{{ fact.label }}</dt>
      <dd>
        {{ fact.value }}<small>{{ fact.unit }}</small>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1px;
  margin: 0;
  border-block: 1px solid var(--ui-accent-soft);
  background: var(--ui-accent-soft);
}

dl div {
  display: grid;
  gap: 0.15rem;
  min-width: 0;
  padding: 0.4rem 0.5rem;
  background: var(--void);
}

dd {
  margin: 0;
  font-size: 1rem;
  font-weight: 300;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

dd small {
  margin-left: 0.2em;
  font-size: 0.65rem;
  color: var(--ui-text-dim);
}
</style>
