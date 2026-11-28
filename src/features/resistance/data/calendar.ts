// One turn is a month, from July 1937 to the surrender in August 1945.
export const FINAL_TURN = 98;

const START_YEAR = 1937;
const START_MONTH = 7;
const ROC_EPOCH = 1911;

const DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

// Written the way dates were printed at the time, such as 二十六 or 十二.
export function chineseNumber(n: number): string {
  if (n < 10) return DIGITS[n]!;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${tens > 1 ? DIGITS[tens] : ''}十${ones ? DIGITS[ones] : ''}`;
}

export function dateOf(turn: number): { year: number; month: number } {
  const months = START_MONTH - 1 + (turn - 1);
  return { year: START_YEAR + Math.floor(months / 12), month: (months % 12) + 1 };
}

export function dateLabel(turn: number): string {
  const { year, month } = dateOf(turn);
  return `民國${chineseNumber(year - ROC_EPOCH)}年${chineseNumber(month)}月`;
}
