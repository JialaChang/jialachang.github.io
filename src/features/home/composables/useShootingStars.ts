import { onMounted, ref } from 'vue';
import { useTimers } from '@/composables/useTimers';

export interface ShootingStar {
  id: number;
  top: string;
  left: string;
  duration: number;
}

const SHOWER_COUNT = 50;
const SHOWER_SPREAD_MS = 5000;

export function useShootingStars() {
  const shootingStars = ref<ShootingStar[]>([]);
  const timers = useTimers();
  let nextId = 0;

  function spawn(): void {
    const star: ShootingStar = {
      id: nextId++,
      top: `${Math.random() * 50}vh`,
      left: `${Math.random() * 90 + 10}vw`,
      duration: Math.random() * 2 + 1.5,
    };
    shootingStars.value.push(star);
    timers.setTimeout(() => {
      shootingStars.value = shootingStars.value.filter(({ id }) => id !== star.id);
    }, star.duration * 1000);
  }

  // Irregular bursts of 1-3 stars; the jitter keeps them from looking metronomic.
  function loop(): void {
    const amount = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < amount; i++) {
      const jitter = (Math.random() - 0.5) * 400;
      timers.setTimeout(spawn, Math.max(100, i * 400 + jitter));
    }
    timers.setTimeout(loop, Math.random() * 2000 + 4000);
  }

  function shower(): void {
    for (let i = 0; i < SHOWER_COUNT; i++) {
      timers.setTimeout(spawn, Math.random() * SHOWER_SPREAD_MS);
    }
  }

  onMounted(loop);

  return { shootingStars, shower };
}
