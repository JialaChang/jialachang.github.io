import { onMounted, onUnmounted, ref, type Ref } from 'vue';
import type { Vector3 } from 'three';
import { useTimers } from '@/composables/useTimers';
import { useWindowEvent } from '@/composables/useWindowEvent';
import type { Solution } from '../data/solutions';
import { INITIAL_STATES, STARS } from '../data/stars';
import {
  DEFAULT_TRAIL_SECONDS,
  ThreeBodyScene,
  type ScreenPoint,
} from '../rendering/ThreeBodyScene';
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

export function useThreeBody(
  host: Readonly<Ref<HTMLElement | null>>,
  onStarsMoved: (points: ScreenPoint[]) => void,
) {
  const isPaused = ref(false);
  const isSettingsOpen = ref(false);
  const activeTab = ref<SettingsTab>('values');
  const trailSeconds = ref(DEFAULT_TRAIL_SECONDS);
  const showLabels = ref(true);
  const followedStar = ref<number | null>(null);
  const form = ref<StarForm[]>(INITIAL_STATES.map(toForm));
  const readouts = ref<StarReadout[]>(
    STARS.map(() => ({ position: EMPTY_VECTOR, velocity: EMPTY_VECTOR })),
  );
  const timers = useTimers();
  // Deliberately not reactive: proxying three.js objects is slow and breaks its internals.
  let scene: ThreeBodyScene | null = null;
  let lastMonitorUpdate = 0;

  function onFrame(timestamp: number): void {
    if (scene && showLabels.value) onStarsMoved(scene.projectStars());
    updateMonitor(timestamp);
  }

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

  function follow(index: number | null): void {
    followedStar.value = index;
    scene?.follow(index);
  }

  const toggleFollow = (index: number) => follow(followedStar.value === index ? null : index);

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
    followedStar.value = null;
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

  // Escape closes the drawer first. Listening in the capture phase reads its state before
  // the drawer's own listener changes it.
  useWindowEvent(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && !isSettingsOpen.value) follow(null);
    },
    { capture: true },
  );

  onMounted(() => {
    if (!host.value) return;
    scene = new ThreeBodyScene(host.value, STARS, INITIAL_STATES, onFrame, toggleFollow);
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
    showLabels,
    followedStar,
    toggleFollow,
    form,
    readouts,
    togglePause: () => setPaused(!isPaused.value),
    reset,
    applySolution,
    setTrailSeconds,
  };
}
