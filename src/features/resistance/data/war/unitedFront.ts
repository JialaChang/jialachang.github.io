import type { BulletinId, ProvinceId, WarlordId } from '../../model/types';

// An army joins the united front once its trust in the government reaches this, and stays in.
export const JOIN_AT = 50;
// An army drawn to the other side this far goes over to it.
export const DEFECT_AT = 100;

interface Ally {
  // Trust in the government at the outbreak of war, out of JOIN_AT.
  start: number;
  // The land it is supplied from.
  home: ProvinceId[];
  joins: BulletinId;
}

export const ALLIES: Record<WarlordId, Ally> = {
  // 李宗仁 and 白崇禧 answered the call within weeks.
  gui: { start: 35, home: ['guangxi'], joins: 'guiJoins' },
  chuan: { start: 25, home: ['sichuan'], joins: 'chuanJoins' },
  // Moves once Japan is at the border, which it is from the start in 綏遠.
  jinsui: { start: 20, home: ['shanxi'], joins: 'jinsuiJoins' },
  dian: { start: 15, home: ['yunnan'], joins: 'dianJoins' },
  // Far from the fighting and wary of the government.
  ma: { start: 10, home: ['ningxia', 'gansu', 'qinghai'], joins: 'maJoins' },
};

// 中共 weighs the same things, and comes in through the same door.
export const CCP_FRONT = { start: 20, joins: 'ccpJoins' as BulletinId };

export const MONTHLY_RISE = 2;
// For each month Japan stands on the army's border.
export const BORDER_RISE = 6;
// Once, the first time Japan attacks its land.
export const ATTACKED_RISE = 20;
// What a piece of news adds to every army's trust.
export const NEWS_RISE: Partial<Record<BulletinId, number>> = {
  lugou: 10,
  nanjing: 15,
  shanghai: 10,
  taierzhuang: 10,
};

// Each month, the pull of the other side on an army outside the front.
export const LEAN_PUPPETS = 3;
export const LEAN_BORDER = 1;
