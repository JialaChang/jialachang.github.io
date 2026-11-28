import { describe, expect, it } from 'vitest';
import { ClimateModel } from './climate';

const TICK = 0.1;
const SUN = [1, 0.02, 0.02];

function hold(model: ClimateModel, light: number[], seconds: number) {
  let climate = model.update(light, TICK);
  for (let t = TICK; t < seconds; t += TICK) climate = model.update(light, TICK);
  return climate;
}

describe('ClimateModel', () => {
  it('begins stable under a single steady sun', () => {
    expect(new ClimateModel().update(SUN, 0).era).toBe('stable');
  });

  it('ignores a brief disturbance but yields to a lasting one', () => {
    const model = new ClimateModel();
    model.update(SUN, 0);
    const crowded = [1, 0.8, 0.02];
    expect(model.update(crowded, TICK).era).toBe('stable');
    expect(hold(model, crowded, 2).era).toBe('chaotic');
    expect(model.update(SUN, TICK).era).toBe('chaotic');
    expect(hold(model, SUN, 3).era).toBe('stable');
  });

  it('tells two suns from three, and a frozen world when they are all far', () => {
    const model = new ClimateModel();
    model.update(SUN, 0);
    expect(hold(model, [3, 3, 0.02], 3).phenomenon).toBe('doubleSun');
    expect(hold(model, [3, 3, 3], 3).phenomenon).toBe('tripleSun');
    expect(hold(model, [9, 0.1, 0.1], 3).phenomenon).toBe('scorching');
    expect(hold(model, [0.02, 0.01, 0.01], 4).phenomenon).toBe('frozen');
  });
});
