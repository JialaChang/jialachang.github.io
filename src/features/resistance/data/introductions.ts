import type { NationId, ProvinceId } from '../model/types';

export const FACTION_INTRO: Record<Exclude<NationId, 'neutral'>, string> = {
  roc: '蔣介石任軍事委員會委員長，統籌全國抗戰。首都南京，戰事吃緊時西遷。',
  jinsui: '閻錫山統率，經營山西多年，據山西、綏遠。抗戰初期閻任第二戰區司令長官。',
  gui: '以李宗仁、白崇禧為首，素稱善戰。李宗仁任第五戰區司令長官。',
  chuan: '劉湘主政四川，據四川、西康、重慶。全面抗戰爆發後，率川軍出川參戰。',
  dian: '龍雲主政雲南。滇軍出省參戰，雲南也是西南對外通道的門戶。',
  ma: '馬步芳、馬鴻逵分據青海、寧夏，馬步青駐守甘肅河西。以騎兵見長，抗戰期間曾派騎兵東出參戰。',
  jap: '一九三一年起侵佔東北，扶植滿洲國；一九三七年發動全面侵華。',
};

// Replaces the introduction once the government has taken over the 川軍's heartland.
export const CHUAN_AFTER_HANDOVER = '重慶、四川已改隸中央，川軍繼續出川作戰。';

// Neutral land has no faction in common, so each is introduced by itself.
export const NEUTRAL_INTRO: Partial<Record<ProvinceId, string>> = {
  menggu: '外蒙古在蘇聯扶持下自成政權，中央政令不及。',
  xinjiang: '盛世才主政，親近蘇聯。',
  xizang: '由西藏地方政府自行治理。',
};
