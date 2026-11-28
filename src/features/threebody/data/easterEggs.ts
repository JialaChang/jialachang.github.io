// Nods to the novels. Quotations are checked against Chinese Wikiquote's page for 三體,
// which is itself unsourced; the exchanges are written for this page. A quotation is signed
// with who says it, or with the occasion where no single speaker could be confirmed.

export interface Utterance {
  text: string;
  speaker: string;
}

const CIVILISATION = { text: '給歲月以文明，而不是給文明以歲月。', speaker: '大低谷之後的警句' };

export const QUOTES = {
  // On first reaching the space age.
  space: [CIVILISATION],
  destroyed: [
    { text: '弱小和無知不是生存的障礙，傲慢才是。', speaker: '白 Ice' },
    { text: '蟲子從來就沒有被真正戰勝過。', speaker: '史強' },
  ],
  departed: [
    { text: '前進！前進！不擇手段地前進！', speaker: '維德' },
    { text: '宇宙就是一座黑暗森林。', speaker: '羅輯' },
  ],
  resolved: [CIVILISATION],
} satisfies Record<string, Utterance[]>;

// The game's announcement once its 192nd civilisation had proved there was no solution.
// Condensed from that passage of the first novel.
export const UNSOLVABLE: Utterance[] = [
  { speaker: '第 192 號文明', text: '三體問題不可解。' },
  { speaker: '第 192 號文明', text: '飛向宇宙，尋找新的家園。' },
];

export const DIALOGUES = {
  // The third chaotic era of one civilisation.
  longNight: [
    { speaker: '君王', text: '下一個恆紀元何時到來？' },
    { speaker: '史官', text: '臣只能記下太陽的升落，無法預言。' },
  ],
  tripleSun: [
    { speaker: '學者', text: '萬年曆又算錯了。' },
    { speaker: '君王', text: '那就燒掉它，重新再算。' },
  ],
  stillStar: [
    { speaker: '學者', text: '那顆飛星不動了。' },
    { speaker: '史官', text: '它沒有停，是正朝我們來。' },
  ],
  starEscaped: [
    { speaker: '學者', text: '天上少了一顆太陽。' },
    { speaker: '史官', text: '記下來。這是從未有過的事。' },
  ],
} satisfies Record<string, Utterance[]>;

// The warning of listener 1379, from the first novel.
export const WARNING: Utterance[] = ['不要回答！', '不要回答！！', '不要回答！！！'].map(
  (text) => ({
    speaker: '1379 號監聽員',
    text,
  }),
);
