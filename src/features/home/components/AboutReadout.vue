<script setup lang="ts">
import SvgIcon from '@/components/SvgIcon.vue';
import { GATE } from '../system/targets';
import LeadLine from './LeadLine.vue';

const GITHUB_ICON =
  'M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.87-.39c.97.01 1.95.13 2.87.39 2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.73.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z';
</script>

<template>
  <div class="about">
    <LeadLine :text="GATE.description" />
    <dl>
      <dt class="label">站名</dt>
      <dd>Starle Web</dd>
      <dt class="label">作者</dt>
      <dd>Starle</dd>
      <dt class="label">通訊頻道</dt>
      <dd><SvgIcon :path="GITHUB_ICON" /> github.com/JialaChang</dd>
    </dl>
  </div>
</template>

<style scoped>
.about {
  display: grid;
  gap: 0.65rem;
}

dl,
dd {
  margin: 0;
}

dl {
  display: grid;
  grid-template-columns: auto 1fr;
}

dt,
dd {
  padding: 0.55rem 0;
  border-bottom: 1px solid var(--ui-accent-soft);
}

dt {
  padding-right: 1.25rem;
}

dd {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}
</style>
