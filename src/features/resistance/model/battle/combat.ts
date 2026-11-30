import type { Random } from '@/math/random';

export interface BattleInput {
  attackers: number;
  defenders: number;
  attackQuality: number;
  defenseQuality: number;
  // Terrain and river crossings combined.
  defenseBonus: number;
}

export interface BattleResult {
  attackerWon: boolean;
  attackerLoss: number;
  defenderLoss: number;
}

// Spread of the luck factor: one standard deviation moves the attack strength by about 28 %.
export const LUCK_SPREAD = 0.25;
export const RIVER_BONUS = 1.2;

const attackPower = ({ attackers, attackQuality }: BattleInput) => attackers * attackQuality;
const defensePower = ({ defenders, defenseQuality, defenseBonus }: BattleInput) =>
  defenders * defenseQuality * defenseBonus;

// Abramowitz and Stegun 7.1.26, accurate to about 1e-7, which is plenty for a percentage.
function normalCdf(x: number): number {
  const t = 1 / (1 + 0.3275911 * (Math.abs(x) / Math.SQRT2));
  const poly =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

function gaussian(random: Random): number {
  // 1 - random() keeps the logarithm away from zero.
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

export function winChance(input: BattleInput): number {
  if (input.defenders <= 0) return 1;
  if (input.attackers <= 0) return 0;
  const needed = Math.log(defensePower(input) / attackPower(input)) / LUCK_SPREAD;
  return 1 - normalCdf(needed);
}

export function resolveBattle(input: BattleInput, random: Random): BattleResult {
  const { attackers, defenders } = input;
  if (defenders <= 0) return { attackerWon: true, attackerLoss: 0, defenderLoss: 0 };

  const attack = attackPower(input) * Math.exp(LUCK_SPREAD * gaussian(random));
  const defense = defensePower(input);

  if (attack > defense) {
    // A narrow win costs the attacker more and lets more defenders get away.
    const closeness = defense / attack;
    const attackerLoss = Math.min(attackers - 1, Math.round(attackers * 0.5 * closeness));
    const survivors = Math.floor(defenders * 0.4 * closeness);
    return { attackerWon: true, attackerLoss, defenderLoss: defenders - survivors };
  }

  const closeness = attack / defense;
  return {
    attackerWon: false,
    attackerLoss: Math.min(attackers, Math.round(attackers * (0.6 - 0.2 * closeness))),
    defenderLoss: Math.min(defenders - 1, Math.round(defenders * 0.5 * closeness)),
  };
}
