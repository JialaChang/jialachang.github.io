import { describe, expect, it } from 'vitest';
import { collectorPoint, createSwarm } from './dysonSwarm';

describe('Dyson swarm', () => {
  const swarm = createSwarm();

  it('is the same on every call', () => {
    expect(createSwarm()).toEqual(swarm);
  });

  it('keeps every collector between the star and the inner planet', () => {
    for (const { radius } of swarm) {
      expect(radius).toBeGreaterThan(0.1);
      expect(radius).toBeLessThan(0.32);
    }
  });

  it('moves inner collectors faster', () => {
    const sorted = [...swarm].sort((a, b) => a.radius - b.radius);
    expect(sorted[0]!.speed).toBeGreaterThan(sorted.at(-1)!.speed);
  });

  it('puts about half the swarm in front of the star', () => {
    const front = swarm.filter((collector) => collectorPoint(collector, 3).front).length;
    expect(front / swarm.length).toBeGreaterThan(0.4);
    expect(front / swarm.length).toBeLessThan(0.6);
  });
});
