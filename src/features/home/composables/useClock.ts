import { computed, ref } from 'vue';
import { useTimers } from '@/composables/useTimers';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
// Years are counted in the site's own era: AE 1 is the year of the repository's first commit.
const FOUNDING_YEAR = 2026;

const pad = (value: number) => String(value).padStart(2, '0');

export function useClock() {
  const now = ref(new Date());
  useTimers().setInterval(() => (now.value = new Date()), 1000);

  const time = computed(() => {
    const date = now.value;
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  });

  const date = computed(() => {
    const value = now.value;
    const year = String(value.getFullYear() - FOUNDING_YEAR + 1).padStart(4, '0');
    const monthDay = `${pad(value.getMonth() + 1)}.${pad(value.getDate())}`;
    return `AE ${year}.${monthDay}\u00a0\u00a0${WEEKDAYS[value.getDay()]}`;
  });

  return { time, date };
}
