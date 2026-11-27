import { computed, ref } from 'vue';
import { useTimers } from '@/composables/useTimers';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
// Dates are shown in the Republic of China (Minguo) calendar.
const ROC_YEAR_OFFSET = 1911;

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
    const year = value.getFullYear() - ROC_YEAR_OFFSET;
    const monthDay = `${pad(value.getMonth() + 1)}.${pad(value.getDate())}`;
    return `${year}.${monthDay}\u00a0\u00a0${WEEKDAYS[value.getDay()]}`;
  });

  return { time, date };
}
