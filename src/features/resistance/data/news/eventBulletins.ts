import type { Bulletin } from '../../model/types';

// Decisions, scenes from civilian life and news the player brings about, in the plain voice of
// the other bulletins and short enough to set in columns. Check facts against a source before
// changing them; figures that sources disagree on are left out.
export const EVENT_BULLETINS = {
  sovietPact: {
    date: '民國二十六年八月二十一日',
    headline: '中蘇訂約',
    body: '中蘇互不侵犯條約於南京簽字。蘇方允售飛機火炮，我抗戰得一外援。',
    effect: '蘇援軍械起運：中央軍增兵四萬。',
  },
  airDay: {
    date: '民國二十六年八月十四日',
    headline: '筧橋空戰告捷',
    body: '敵機來襲杭州，我空軍升空迎擊。高志航率隊於筧橋上空擊落敵機，首開紀錄。',
  },
  warehouse: {
    headline: '八百壯士守四行',
    body: '我軍西撤，謝晉元團副率四百餘人堅守蘇州河畔四行倉庫。隔河市民爭送食物，女童軍冒險獻旗。',
  },
  treasures: {
    headline: '故宮文物西遷',
    body: '故宮南遷文物自南京啟運，分三路西去。沿途冒敵機轟炸，押運人員誓與古物共存亡。',
  },
  lianda: {
    date: '民國二十七年四月二十六日',
    headline: '聯大師生抵昆明',
    body: '平津三校師生自長沙徒步入滇，翻山越嶺兩月有餘，抵達昆明。聯合大學即將復課。',
  },
  leaflets: {
    date: '民國二十七年五月十九日',
    headline: '我機遠征日本',
    body: '我機兩架飛臨日本九州上空，散發傳單，勸其人民反戰，全隊安返。',
  },
  wangTelegram: {
    date: '民國二十七年十二月二十九日',
    headline: '汪兆銘通電主和',
    body: '汪兆銘出走河內，發表通電主張對日議和。中央斥其背叛，開除黨籍。',
  },
  overseas: {
    date: '民國二十八年二月',
    headline: '南僑機工回國',
    body: '南洋華僑機工首批回國，赴滇緬公路駕車運輸。各地僑胞踴躍捐輸。',
    effect: '僑匯與運力並至：中央軍增兵二萬。',
  },
  airRaids: {
    date: '民國二十八年五月',
    headline: '敵機狂炸重慶',
    body: '敵機連日狂炸重慶，死傷慘重。市民入防空洞躲避，警報解除即清理瓦礫，照常營業。',
  },
  zhangZizhong: {
    date: '民國二十九年五月十六日',
    headline: '張自忠殉國',
    body: '第三十三集團軍總司令張自忠渡襄河督戰，身陷重圍，力戰殉國。',
  },
  flyingTigers: {
    date: '民國三十年十二月二十日',
    headline: '飛虎隊首戰告捷',
    body: '美籍志願航空隊在昆明上空迎擊敵機，首戰告捷。民眾呼為「飛虎隊」。',
  },
  newTreaties: {
    date: '民國三十二年一月十一日',
    headline: '不平等條約廢除',
    body: '中美、中英新約簽字，廢除領事裁判權及租界。百年不平等條約就此解除。',
  },
  madameSpeech: {
    date: '民國三十二年二月十八日',
    headline: '蔣夫人訪美演說',
    body: '蔣夫人在美國國會發表演說，陳述我國艱苦抗戰實情，全場起立鼓掌。',
  },
  inflation: {
    headline: '後方物價飛漲',
    body: '後方物價飛漲，法幣購買力日跌。公教人員與官兵生活困苦，囤積居奇者眾。',
  },
  youthArmy: {
    date: '民國三十三年十月',
    headline: '十萬青年十萬軍',
    body: '政府號召知識青年從軍，「一寸河山一寸血」。各地學生踴躍報名。',
    effect: '青年軍編成：中央軍增兵十萬。',
  },
  refugees: {
    headline: '難民潮',
    body: '戰火蔓延，各地民眾扶老攜幼向後方逃難，道旁盡是挑擔推車之人。',
  },
  comforts: {
    headline: '民眾踴躍勞軍',
    body: '前線大捷消息傳來，後方民眾燃放爆竹慶祝，紛紛捐款、趕製軍鞋勞軍。',
    effect: '各地獻金勞軍：中央軍增兵三萬。',
  },
  wuhanRetaken: {
    headline: '光復漢口',
    body: '我軍攻入漢口，武漢三鎮重光。市民湧上街頭，夾道歡迎國軍。',
  },
  starvation: {
    headline: '前線斷糧',
    body: '多地交通斷絕，糧彈無法運達。前線將士以野菜充飢，傷兵缺醫少藥。',
  },
  changshaFire: {
    headline: '焚城之議',
    body: '敵軍逼近湘北，長沙危急。上峰有令，城若不守，應予焚毀，以免資敵。',
    choices: [
      { id: 'burn', label: '焚城清野', effect: '一年內日軍無法在湖南徵兵；湖南兵源減半。' },
      { id: 'keep', label: '留城固守', effect: '維持現狀。' },
    ],
  },
  changshaBurnt: {
    headline: '文夕大火',
    body: '長沙全城起火，數日不熄，房屋大半焚毀，未及撤離的民眾死傷慘重。',
  },
  yichang: {
    headline: '宜昌搶運',
    body: '大批器材人員滯留宜昌，川江水位將落。民生公司請示：船隻有限，應先運何者？',
    choices: [
      { id: 'troops', label: '先運部隊', effect: '中央軍立即增兵十萬；兩年內徵兵減少一成。' },
      { id: 'industry', label: '先運工廠', effect: '工廠內遷後方復工，維持現狀。' },
    ],
  },
  expedition: {
    headline: '出兵緬甸之議',
    body: '敵軍進攻緬甸，滇緬公路危急。盟國請我出兵，是否派遣遠征軍入緬？',
    choices: [
      {
        id: 'dispatch',
        label: '遠征入緬',
        effect: '雲南抽調至多八萬；緬甸日軍受挫，兵力減半，一年內無力增兵。',
      },
      { id: 'guard', label: '固守滇境', effect: '維持現狀。' },
    ],
  },
  landTax: {
    headline: '田賦徵實之議',
    body: '物價飛漲，軍糧採購困難。財政部門建議田賦改徵實物，惟農民負擔加重。',
    choices: [
      { id: 'cash', label: '仍收法幣', effect: '兩年內中央徵兵減少一成。' },
      { id: 'kind', label: '改徵實物', effect: '兩年內地方軍徵兵減少一成五。' },
    ],
  },
  famine: {
    headline: '河南災情緊急',
    body: '河南大旱繼以蝗災，餓殍遍野。地方請求減免徵糧，軍方稱軍糧不可缺。',
    choices: [
      { id: 'levy', label: '照常徵糧', effect: '河南半年內無兵可徵。' },
      { id: 'relief', label: '停徵賑濟', effect: '本月我方全面停止徵兵。' },
    ],
  },
  leaveNanjing: {
    headline: '遷都之議',
    body: '敵軍逼近京畿，南京危在旦夕。中樞應否及早西遷，以圖長期抗戰？',
    choices: [
      {
        id: 'relocate',
        label: '移駐武漢',
        effect: '政府即遷武漢；新兵改在武漢集結，南京不再是補給中心。',
      },
      {
        id: 'stand',
        label: '留京固守',
        effect: '政府留駐南京；城破則倉促撤離，半年內中央軍徵兵減少三成。',
      },
    ],
  },
  leaveHankou: {
    headline: '遷都之議',
    body: '敵軍分路進逼武漢，大武漢勢難久守。政府應否西遷重慶？',
    choices: [
      {
        id: 'relocate',
        label: '西遷重慶',
        effect: '政府即遷重慶，四川改隸中央；新兵改在重慶集結，漢口不再是補給中心。',
      },
      {
        id: 'stand',
        label: '坐鎮武漢',
        effect: '政府留駐漢口；城破則倉促撤離，半年內中央軍徵兵減少三成。',
      },
    ],
  },
  stilwell: {
    headline: '統帥權之爭',
    body: '美方要求由史迪威統率全部中國軍隊。允之則軍權旁落，拒之恐影響外援。',
    choices: [
      { id: 'yield', label: '交付指揮權', effect: '美援戰力加倍；中央軍抽調至多十萬赴緬。' },
      { id: 'recall', label: '要求撤換', effect: '美援中斷三個月。' },
    ],
  },
} satisfies Record<string, Bulletin>;
