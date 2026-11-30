import { describe, expect, it } from 'vitest';
import { createRandom } from '@/math/random';
import { resolveBattle, winChance, type BattleInput } from './combat';

const even: BattleInput = {
  attackers: 10,
  defenders: 10,
  attackQuality: 1,
  defenseQuality: 1,
  defenseBonus: 1,
};

describe('combat', () => {
  it('gives an even fight even odds', () => {
    expect(winChance(even)).toBeCloseTo(0.5, 3);
  });

  it('makes mountains and rivers harder to take', () => {
    expect(winChance({ ...even, attackers: 15, defenseBonus: 1.5 })).toBeLessThan(
      winChance({ ...even, attackers: 15 }),
    );
    expect(winChance({ ...even, defenseBonus: 1.2 })).toBeLessThan(0.5);
  });

  it('favours better-armed troops', () => {
    expect(winChance({ ...even, attackQuality: 1.6 })).toBeGreaterThan(0.95);
  });

  it('matches the odds it reports', () => {
    const random = createRandom(1);
    const input = { ...even, attackers: 12 };
    const wins = Array.from({ length: 4000 }, () => resolveBattle(input, random)).filter(
      ({ attackerWon }) => attackerWon,
    ).length;

    expect(wins / 4000).toBeCloseTo(winChance(input), 1);
  });

  it('repeats the same battle for the same seed', () => {
    const a = resolveBattle(even, createRandom(42));
    const b = resolveBattle(even, createRandom(42));

    expect(a).toEqual(b);
  });

  it('never kills more troops than were there', () => {
    const random = createRandom(3);
    for (let i = 0; i < 500; i++) {
      const input = { ...even, attackers: 1 + (i % 9), defenders: 1 + (i % 7) };
      const { attackerLoss, defenderLoss } = resolveBattle(input, random);
      expect(attackerLoss).toBeLessThanOrEqual(input.attackers);
      expect(defenderLoss).toBeLessThanOrEqual(input.defenders);
      expect(attackerLoss).toBeGreaterThanOrEqual(0);
      expect(defenderLoss).toBeGreaterThanOrEqual(0);
    }
  });
});
