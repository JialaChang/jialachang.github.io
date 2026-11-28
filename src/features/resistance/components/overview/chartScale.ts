// A round number at or above the largest value, and the gridlines up to it.
export function niceTicks(largest: number, count = 4): number[] {
  const rough = Math.max(largest, 1) / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].find((m) => m * magnitude >= rough)! * magnitude);
  const ticks = [0];
  while (ticks.at(-1)! < largest || ticks.length < 2) ticks.push(ticks.at(-1)! + step);
  return ticks;
}
