<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { PLANETS } from '../system/starSystem';
import { targetInfo, type TargetId } from '../system/targets';
import AboutReadout from './AboutReadout.vue';
import OrbitMap from './OrbitMap.vue';
import PlanetReadout from './PlanetReadout.vue';
import StarReadout from './StarReadout.vue';

const props = defineProps<{ selected: TargetId | null }>();
const emit = defineEmits<{ close: [] }>();

const root = useTemplateRef<HTMLElement>('root');
const heading = useTemplateRef<HTMLElement>('heading');

// Keeps showing the last target while the panel slides away.
const shown = shallowRef<TargetId>(0);
const planet = computed(() => (typeof shown.value === 'number' ? PLANETS[shown.value]! : null));
const info = computed(() => targetInfo(shown.value));

watch(
  () => props.selected,
  async (selected, previous) => {
    if (selected === null) return;
    shown.value = selected;
    if (previous !== null) return;
    await nextTick();
    heading.value?.focus({ preventScroll: true });
  },
);

defineExpose({
  left: () => root.value?.getBoundingClientRect().left ?? null,
});
</script>

<template>
  <aside
    ref="root"
    class="dashboard ui-scroll"
    :class="{ open: selected !== null }"
    :inert="selected === null"
    aria-label="目標資料"
  >
    <div class="frame">
      <div class="body">
        <div class="head">
          <span
            >TARGET <b>{{ info.code }}</b></span
          >
          <span class="chip">LOCKED</span>
        </div>
        <div class="title">
          <div>
            <h2 ref="heading" tabindex="-1">{{ info.name }}</h2>
            <p class="classification">
              <em>{{ info.latinName }}</em> {{ info.classification }}
            </p>
          </div>
          <OrbitMap v-if="planet" :planet="planet" />
        </div>
        <PlanetReadout v-if="planet" :key="planet.id" :planet="planet" />
        <AboutReadout v-else-if="shown === 'gate'" />
        <StarReadout v-else />
        <div class="actions">
          <RouterLink v-if="planet" :to="planet.page.path" class="ui-button ui-button--solid">
            進入 {{ planet.page.title }} →
          </RouterLink>
          <a
            v-else-if="shown === 'gate'"
            href="https://github.com/JialaChang"
            class="ui-button ui-button--solid"
            target="_blank"
            rel="noopener"
          >
            前往 GitHub →
          </a>
          <button type="button" class="ui-button" @click="emit('close')">
            返回星系 <kbd>Esc</kbd>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.dashboard {
  position: absolute;
  z-index: 1;
  top: 50%;
  right: max(1rem, 2.5rem);
  width: min(25rem, 100% - 2rem);
  max-height: calc(100% - 3rem);

  opacity: 0;
  visibility: hidden;
  transform: translate(28px, -50%);
  transition:
    opacity 0.6s var(--ease-settle),
    transform 0.8s var(--ease-settle),
    visibility 0s linear 0.8s;
}

.dashboard.open {
  opacity: 1;
  visibility: visible;
  transform: translate(0, -50%);
  transition-delay: 0.35s, 0.35s, 0s;
}

/* A chamfered shell: the outer layer shows through as a one pixel border. */
.frame {
  --chamfer: 18px;
  padding: 1px;
  background: var(--ui-accent-soft);
  clip-path: polygon(
    var(--chamfer) 0,
    100% 0,
    100% calc(100% - var(--chamfer)),
    calc(100% - var(--chamfer)) 100%,
    0 100%,
    0 var(--chamfer)
  );
}

.body {
  display: grid;
  gap: 0.65rem;
  padding: 0.85rem 1.35rem 0.8rem;
  background:
    linear-gradient(var(--ui-accent) 0 0) top right / 4rem 2px no-repeat,
    linear-gradient(var(--ui-accent) 0 0) bottom left / 4rem 2px no-repeat,
    var(--panel);
}

/* The contents arrive one row after another. */
.body > :deep(*) {
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity 0.5s ease,
    transform 0.6s var(--ease-settle);
}

.open .body > :deep(*) {
  opacity: 1;
  transform: none;
}

.open .body > :deep(:nth-child(1)) {
  transition-delay: 0.4s;
}

.open .body > :deep(:nth-child(2)),
.open .body > :deep(:nth-child(3)) {
  transition-delay: 0.5s;
}

.open .body > :deep(:nth-child(4)) {
  transition-delay: 0.58s;
}

.open .body > :deep(:nth-child(5)) {
  transition-delay: 0.66s;
}

.open .body > :deep(:nth-child(6)) {
  transition-delay: 0.74s;
}

.open .body > :deep(:nth-child(7)) {
  transition-delay: 0.82s;
}

p {
  margin: 0;
}

b {
  font-weight: 400;
}

:deep(.label) {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 300;
  letter-spacing: 0.14em;
  color: var(--ui-text-dim);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 0.45rem;
  border-bottom: 1px solid var(--ui-accent-soft);
  font-size: 0.65rem;
  font-weight: 300;
  letter-spacing: 0.22em;
  color: var(--ui-text-dim);
}

.head b,
.chip {
  color: var(--ui-accent);
}

.chip {
  padding: 4px 7px;
  background: var(--ui-accent-soft);
  letter-spacing: 0.16em;
}

.chip::before {
  content: '';
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-right: 6px;
  background: var(--ui-accent);
  vertical-align: 1px;
  animation: blink 1.6s steps(2, start) infinite;
}

@keyframes blink {
  to {
    opacity: 0.2;
  }
}

.title {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  column-gap: 0.75rem;
  row-gap: 0.35rem;
}

h2 {
  margin: 0 0 0.35rem;
  outline: none;
  font-family: var(--font-serif);
  font-size: 1.75rem;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.2em;
}

.classification {
  font-family: var(--font-serif);
  letter-spacing: 0.08em;
}

.classification {
  font-size: 0.72rem;
  color: var(--ui-text-dim);
}

em {
  margin-right: 0.4rem;
  font-family: var(--font-display);
  font-size: 1rem;
}

/* Stays in view when a short screen makes the panel scroll. */
.actions {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin: -0.4rem -1.35rem;
  padding: 0.4rem 1.35rem;
  background: var(--panel);
}

.actions .ui-button {
  gap: 0.6rem;
  font-family: var(--font-serif);
  font-size: 0.82rem;
  letter-spacing: 0.15em;
}

kbd {
  padding: 2px 4px;
  border: 1px solid var(--ui-border);
  font-family: var(--font-mono);
  font-size: 0.65rem;
  color: var(--ui-text-faint);
}

/* Bottom sheet, leaving the planet visible above it. */
@media (max-width: 719px) {
  .dashboard {
    top: auto;
    right: 0.75rem;
    bottom: calc(env(safe-area-inset-bottom, 0px) + 0.75rem);
    left: 0.75rem;
    width: auto;
    max-height: 56%;
    transform: translateY(28px);
  }

  .dashboard.open {
    transform: none;
  }

  .body {
    padding: 0.85rem 1rem;
  }

  .actions {
    margin-inline: -1rem;
    padding-inline: 1rem;
  }

  h2 {
    font-size: 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dashboard,
  .dashboard.open,
  .body > :deep(*),
  .open .body > :deep(*) {
    transition: none;
  }

  .chip::before {
    animation: none;
  }
}
</style>
