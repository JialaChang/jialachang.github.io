import type { BulletinId, ProvinceId, WarlordId } from '../model/types';

// An army joins the united front when its leader's willingness reaches this.
export const JOIN_AT = 100;

interface Ally {
  // Willingness at the outbreak of war, out of JOIN_AT.
  start: number;
  // The land it is supplied from.
  home: ProvinceId[];
  joins: BulletinId;
}

export const ALLIES: Record<WarlordId, Ally> = {
  // 李宗仁 and 白崇禧 answered the call within weeks.
  gui: { start: 85, home: ['guangxi'], joins: 'guiJoins' },
  chuan: { start: 70, home: ['sichuan'], joins: 'chuanJoins' },
  // Moves once Japan is at the border, which it is from the start in 綏遠.
  jinsui: { start: 50, home: ['shanxi'], joins: 'jinsuiJoins' },
  dian: { start: 40, home: ['yunnan'], joins: 'dianJoins' },
  // Far from the fighting and wary of the government.
  ma: { start: 30, home: ['ningxia', 'gansu', 'qinghai'], joins: 'maJoins' },
};

export const MONTHLY_RISE = 5;
// For each month Japan stands on the army's border.
export const BORDER_RISE = 15;
// Once, the first time Japan attacks its land.
export const ATTACKED_RISE = 40;
// What a piece of news adds to every army's willingness.
export const NEWS_RISE: Partial<Record<BulletinId, number>> = {
  nanjing: 20,
  shanghai: 10,
  taierzhuang: 10,
};
