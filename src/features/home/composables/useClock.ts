import { computed, ref } from 'vue';
import { useTimers } from '@/composables/useTimers';
import { dayOfEra } from '../system/epoch';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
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
    const monthDay = `${pad(value.getMonth() + 1)}.${pad(value.getDate())}`;
    return `${value.getFullYear()}.${monthDay}\u00a0\u00a0${WEEKDAYS[value.getDay()]}`;
  });

  const day = computed(() => dayOfEra(now.value));

  return { time, date, day };
}
