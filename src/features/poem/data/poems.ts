export interface Poem {
  title: string;
  author: string;
  // Dynasty name carved on the seal; every character needs an entry in sealGlyphs.
  seal: string;
  lines: string[];
}

export const POEMS: Poem[] = [
  {
    title: '示兒',
    author: '陸游',
    seal: '宋',
    lines: ['死去元知萬事空，但悲不見九州同', '王師北定中原日，家祭無忘告乃翁'],
  },
  {
    title: '虞美人',
    author: '李煜',
    seal: '南唐',
    lines: [
      '春花秋月何時了，往事知多少',
      '小樓昨夜又東風，故國不堪回首明月中',
      '雕欄玉砌應猶在，只是朱顏改',
      '問君能有幾多愁，恰似一江春水向東流',
    ],
  },
  {
    title: '過零丁洋',
    author: '文天祥',
    seal: '宋',
    lines: [
      '辛苦遭逢起一經，干戈寥落四周星',
      '山河破碎風飄絮，身世浮沉雨打萍',
      '惶恐灘頭說惶恐，零丁洋裡嘆零丁',
      '人生自古誰無死，留取丹心照汗青',
    ],
  },
  {
    title: '錦瑟',
    author: '李商隱',
    seal: '唐',
    lines: [
      '錦瑟無端五十弦，一弦一柱思華年',
      '莊生曉夢迷蝴蝶，望帝春心託杜鵑',
      '滄海月明珠有淚，藍田日暖玉生煙',
      '此情可待成追憶，只是當時已惘然',
    ],
  },
];
