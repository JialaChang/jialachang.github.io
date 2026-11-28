import changshaPhoto from '../assets/scene-changsha-1942.webp';
import victoryPhoto from '../assets/scene-chongqing-victory-1945.webp';
import lugouPhoto from '../assets/scene-lugou-bridge-1937.webp';
import nanjingPhoto from '../assets/scene-nanjing-1937.webp';
import surrenderPhoto from '../assets/scene-nanjing-surrender-1945.webp';
import shanghaiPhoto from '../assets/scene-shanghai-1937.webp';
import taipeiPhoto from '../assets/scene-taipei-retrocession-1945.webp';
import wuhanPhoto from '../assets/scene-wuhan-1938.webp';
import type { BulletinId } from '../model/types';

// A great event, shown with a photograph and words that belong to it, before any news of it.
export interface Scene {
  photo: string;
  alt: string;
  title: string;
  // Left out for events the war brings about, which carry the month they happened.
  date?: string;
  // Quoted verbatim; check any change against a source.
  quote: string;
  source: string;
  // The player's answer, on the button that closes the window.
  reply: string;
}

export const SCENES: Partial<Record<BulletinId, Scene>> = {
  lugou: {
    photo: lugouPhoto,
    alt: '第二十九軍士兵在盧溝橋上據守沙包工事',
    title: '盧溝橋事變',
    date: '民國二十六年七月七日',
    quote:
      '如果戰端一開，那就是地無分南北，年無分老幼，無論何人，皆有守土抗戰之責任，皆應抱定犧牲一切之決心。',
    source: '蔣中正・廬山談話，七月十七日',
    reply: '守土到底',
  },
  shanghai: {
    photo: shanghaiPhoto,
    alt: '背著斗笠的中國士兵在瓦礫堆中據守',
    title: '淞滬會戰',
    date: '民國二十六年八月十三日',
    quote: '中國為日本無止境之侵略所逼迫，茲已不得不實行自衛，抵抗暴力。',
    source: '國民政府〈自衛抗戰聲明書〉，八月十四日',
    reply: '一寸山河一寸血',
  },
  nanjing: {
    photo: nanjingPhoto,
    alt: '日軍戰車逼近硝煙中的南京中華門',
    title: '南京淪陷',
    quote: '蓋抗戰雖不能必勝，而屈服即自促滅亡；與其屈服而亡，固毋寧抗戰而敗。',
    source: '蔣中正〈我軍退出南京告全國國民書〉',
    reply: '血債必償',
  },
  wuhan: {
    photo: wuhanPhoto,
    alt: '武漢會戰前列隊的德械師官兵',
    title: '武漢會戰',
    quote: '抗戰軍事勝負之關鍵，不在武漢一地之得失，而在保持我繼續抗戰持久之力量。',
    source: '蔣中正〈為國軍退出武漢告全國國民書〉',
    reply: '保衛大武漢',
  },
  changsha: {
    photo: changshaPhoto,
    alt: '開赴長沙前線的年輕士兵',
    title: '長沙會戰',
    quote: '身既死兮神以靈，魂魄毅兮為鬼雄。',
    source: '屈原《九歌・國殤》',
    reply: '不成功、便成仁',
  },
  nanjingRetaken: {
    photo: surrenderPhoto,
    alt: '一九四五年南京受降典禮的會場',
    title: '光復南京',
    quote: '待從頭，收拾舊山河，朝天闕。',
    source: '岳飛〈滿江紅〉',
    reply: '還我河山',
  },
  mainland: {
    photo: victoryPhoto,
    alt: '一九四五年重慶街頭夾道慶祝勝利的人群',
    title: '光復全境',
    quote: '劍外忽傳收薊北，初聞涕淚滿衣裳。',
    source: '杜甫〈聞官軍收河南河北〉',
    reply: '抗戰勝利',
  },
  taiwan: {
    photo: taipeiPhoto,
    alt: '臺北公會堂前掛著「臺灣光復」匾額的牌樓',
    title: '光復臺灣',
    quote: '四百萬人同一哭，去年今日割臺灣。',
    source: '丘逢甲〈春愁〉',
    reply: '重歸版圖',
  },
};
