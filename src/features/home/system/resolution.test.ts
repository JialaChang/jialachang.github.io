import { describe, expect, it } from 'vitest';
import { ResolutionGovernor } from './resolution';

// Feeds frames of one length for a while and reports how often the ratio changed.
function run(governor: ResolutionGovernor, interval: number, seconds: number, ratio = 2): number {
  let changes = 0;
  for (let time = 0; time < seconds * 1000; time += interval) {
    if (governor.sample(interval, ratio)) changes++;
  }
  return changes;
}

describe('resolution governor', () => {
  it('renders at the screen ratio, up to 2', () => {
    const governor = new ResolutionGovernor();
    expect(governor.pixelRatio(1)).toBe(1);
    expect(governor.pixelRatio(3)).toBe(2);
  });

  it('keeps full resolution while frames arrive on time', () => {
    const governor = new ResolutionGovernor();
    expect(run(governor, 1000 / 60, 20)).toBe(0);
    expect(governor.pixelRatio(2)).toBe(2);
  });

  it('lowers the ratio once when frames stay slow', () => {
    const governor = new ResolutionGovernor();
    expect(run(governor, 1000 / 50, 20)).toBe(1);
    expect(governor.pixelRatio(2)).toBe(1.5);
  });

  it('notices frames that alternate between one and two refreshes', () => {
    const governor = new ResolutionGovernor();
    for (let i = 0; i < 600; i++) governor.sample(i % 4 === 0 ? 33.4 : 16.7, 2);
    expect(governor.pixelRatio(2)).toBe(1.5);
  });

  it('ignores a slow start and short bursts', () => {
    const governor = new ResolutionGovernor();
    run(governor, 100, 2);
    for (let i = 0; i < 5; i++) {
      run(governor, 1000 / 30, 2);
      run(governor, 1000 / 60, 2);
    }
    expect(governor.pixelRatio(2)).toBe(2);
  });

  it('ignores the gaps left by a hidden tab', () => {
    const governor = new ResolutionGovernor();
    expect(run(governor, 1000, 60)).toBe(0);
  });

  it('does not judge screens that gain nothing from a lower ratio', () => {
    const governor = new ResolutionGovernor();
    expect(run(governor, 1000 / 30, 20, 1)).toBe(0);
    expect(governor.pixelRatio(2)).toBe(2);
  });
});
