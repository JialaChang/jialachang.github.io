import { onMounted, onUnmounted, ref, type Ref } from 'vue';
import type { Vector3 } from 'three';
import { useWindowEvent } from '@/composables/useWindowEvent';
import type { Solution } from '../data/solutions';
import { INITIAL_STATES, STARS } from '../data/stars';
import {
  DEFAULT_TRAIL_SECONDS,
  PLANET_INDEX,
  ThreeBodyScene,
  type ScreenPoint,
} from '../rendering/ThreeBodyScene';
import type { BodyState, Vec3 } from '../simulation/physics';
import { withPlanet } from '../story/StoryDirector';
import { isPauseKey } from './pauseKey';
import { useStory } from './useStory';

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
// The panel open at the side of the screen.
export type Drawer = 'observatory' | 'archive';

// Story seconds per real second.
const SPEEDS = [1, 2, 4] as const;

const MONITOR_INTERVAL_MS = 50;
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
  onStarsMoved: (points: ScreenPoint[], hovered: number | null) => void,
) {
  const isPaused = ref(false);
  const drawer = ref<Drawer | null>(null);
  const activeTab = ref<SettingsTab>('values');
  const trailSeconds = ref(DEFAULT_TRAIL_SECONDS);
  const showLabels = ref(true);
  const followedBody = ref<number | null>(null);
  const speed = ref<(typeof SPEEDS)[number]>(1);
  const form = ref<StarForm[]>(INITIAL_STATES.map(toForm));
  const readouts = ref<StarReadout[]>(
    STARS.map(() => ({ position: EMPTY_VECTOR, velocity: EMPTY_VECTOR })),
  );
  // Deliberately not reactive: proxying three.js objects is slow and breaks its internals.
  let scene: ThreeBodyScene | null = null;
  let lastMonitorUpdate = 0;
  let customUniverses = 0;
  // Whether the focus is being moved by keyboard rather than by pointer.
  let tabbing = false;
  const story = useStory((round, chosen) => {
    // A civilisation's story opens on its planet; a hand made universe is seen whole.
    scene?.load(round, !chosen);
    followedBody.value = chosen ? null : PLANET_INDEX;
    syncForm();
  });

  function onFrame(timestamp: number, seconds: number): void {
    story.frame(timestamp, seconds, speed.value);
    if (!scene) return;
    // The next civilisation waits until it can be seen.
    scene.held = story.director.phase === 'dark';
    if (scene.filming) followedBody.value = null;
    if (showLabels.value) onStarsMoved(scene.projectBodies(), scene.hovered);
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
    followedBody.value = index;
    scene?.follow(index);
  }

  // Picking the followed body again, or empty sky, lets go.
  function toggleFollow(index: number | null): void {
    // Nothing can be picked while it cannot be seen: a click on the dark screen between
    // civilisations would otherwise lose the planet just as the next one opens.
    if (scene?.filming || story.director.isDark) return;
    follow(index === followedBody.value ? null : index);
  }

  function toggleDrawer(name: Drawer): void {
    drawer.value = drawer.value === name ? null : name;
  }

  function syncForm(): void {
    if (scene) form.value = scene.snapshot().map(toForm);
  }

  // Starts a new universe from the stars in the form, with a planet beside the first.
  function applyForm(): void {
    const stars = form.value.map(({ mass, pos, vel }) => ({
      mass: parseField(mass, 1),
      pos: parseVector(pos),
      vel: parseVector(vel),
    }));
    story.director.stageCustom(withPlanet(stars, ++customUniverses));
    drawer.value = null;
    setPaused(false);
    story.refresh();
  }

  function applySolution({ stars }: Solution): void {
    form.value = stars.map(toForm);
    applyForm();
  }

  function cycleSpeed(): void {
    speed.value = SPEEDS[(SPEEDS.indexOf(speed.value) + 1) % SPEEDS.length]!;
    if (scene) scene.speed = speed.value;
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
      if (event.key === 'Tab') tabbing = true;
      if (event.key === 'Escape' && !drawer.value && !story.director.isDark) follow(null);

      // The prologue has its own button for the space bar.
      if (story.director.phase === 'idle') return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (!isPauseKey(event, target as HTMLInputElement | null, tabbing)) return;
      event.preventDefault();
      // Otherwise releasing the key would press a button that still has the focus.
      if (target !== document.body) target?.blur();
      setPaused(!isPaused.value);
    },
    { capture: true },
  );
  useWindowEvent('pointerdown', () => (tabbing = false), { capture: true });

  onMounted(() => {
    if (!host.value) return;
    scene = new ThreeBodyScene(host.value, STARS, story.director.round, onFrame, toggleFollow);
    syncForm();
    scene.start();
  });

  onUnmounted(() => {
    scene?.dispose();
    scene = null;
  });

  return {
    isPaused,
    drawer,
    toggleDrawer,
    activeTab,
    trailSeconds,
    showLabels,
    followedBody,
    toggleFollow,
    speed,
    cycleSpeed,
    form,
    readouts,
    story: story.view,
    beginStory: () => story.director.begin(),
    skipRound() {
      story.director.skip();
      setPaused(false);
      story.refresh();
    },
    restartStory() {
      story.director.restart();
      setPaused(false);
      story.refresh();
    },
    togglePause: () => setPaused(!isPaused.value),
    applyForm,
    applySolution,
    setTrailSeconds,
  };
}
