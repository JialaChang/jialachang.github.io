import { onMounted, onUnmounted, ref, type Ref } from 'vue';
import type { Vector3 } from 'three';
import { useTimers } from '@/composables/useTimers';
import type { Solution } from '../data/solutions';
import { INITIAL_STATES, STARS } from '../data/stars';
import { DEFAULT_TRAIL_SECONDS, ThreeBodyScene } from '../rendering/ThreeBodyScene';
import type { BodyState, Vec3 } from '../simulation/physics';

// Number inputs yield an empty string while the field is blank or half typed.
type FieldValue = number | string;

export interface StarForm {
  mass: FieldValue;
  pos: FieldValue[];
  vel: FieldValue[];
}

export interface StarReadout {
  position: string;
  velocity: string;
}

export type SettingsTab = 'values' | 'solutions' | 'monitor';

const MONITOR_INTERVAL_MS = 50;
// Lets one frame render the reset state before motion resumes.
const RESUME_DELAY_MS = 100;
const EMPTY_VECTOR = '0.000, 0.000, 0.000';

const toForm = ({ mass, pos, vel }: BodyState): StarForm => ({
  mass,
  pos: [...pos],
  vel: [...vel],
});

const parseField = (value: FieldValue | undefined, fallback: number) =>
  parseFloat(String(value)) || fallback;

const parseVector = (values: FieldValue[]): Vec3 => [
  parseField(values[0], 0),
  parseField(values[1], 0),
  parseField(values[2], 0),
];

const formatVector = ({ x, y, z }: Vector3) => `${x.toFixed(3)}, ${y.toFixed(3)}, ${z.toFixed(3)}`;

export function useThreeBody(host: Readonly<Ref<HTMLElement | null>>) {
  const isPaused = ref(false);
  const isSettingsOpen = ref(false);
  const activeTab = ref<SettingsTab>('values');
  const trailSeconds = ref(DEFAULT_TRAIL_SECONDS);
  const form = ref<StarForm[]>(INITIAL_STATES.map(toForm));
  const readouts = ref<StarReadout[]>(
    STARS.map(() => ({ position: EMPTY_VECTOR, velocity: EMPTY_VECTOR })),
  );
  const timers = useTimers();
  // Deliberately not reactive: proxying three.js objects is slow and breaks its internals.
  let scene: ThreeBodyScene | null = null;
  let lastMonitorUpdate = 0;

  function updateMonitor(timestamp: number): void {
    if (!scene || activeTab.value !== 'monitor') return;
    if (timestamp - lastMonitorUpdate < MONITOR_INTERVAL_MS) return;
    lastMonitorUpdate = timestamp;

    readouts.value = scene.readMotion().map(({ position, velocity }) => ({
      position: formatVector(position),
      velocity: formatVector(velocity),
    }));
  }

  function setPaused(paused: boolean): void {
    isPaused.value = paused;
    if (scene) scene.paused = paused;
  }

  function syncForm(): void {
    if (scene) form.value = scene.snapshot().map(toForm);
  }

  function reset(): void {
    if (!scene) return;
    scene.paused = true;
    scene.reset(
      form.value.map(({ mass, pos, vel }) => ({
        mass: parseField(mass, 1),
        pos: parseVector(pos),
        vel: parseVector(vel),
      })),
    );
    syncForm();
    isSettingsOpen.value = false;
    timers.setTimeout(() => setPaused(false), RESUME_DELAY_MS);
  }

  function applySolution({ stars }: Solution): void {
    form.value = stars.map(toForm);
    reset();
  }

  function setTrailSeconds(seconds: number): void {
    trailSeconds.value = seconds;
    scene?.setTrailSeconds(seconds);
  }

  onMounted(() => {
    if (!host.value) return;
    scene = new ThreeBodyScene(host.value, STARS, INITIAL_STATES, updateMonitor);
    syncForm();
    scene.start();
  });

  onUnmounted(() => {
    scene?.dispose();
    scene = null;
  });

  return {
    isPaused,
    isSettingsOpen,
    activeTab,
    trailSeconds,
    form,
    readouts,
    togglePause: () => setPaused(!isPaused.value),
    reset,
    applySolution,
    setTrailSeconds,
  };
}
