import type { Bulletin, BulletinId } from '../../model/types';
import { chineseNumber } from '../war/calendar';
import { LANDING_TROOPS } from '../war/campaigns';
import { EVENT_BULLETINS } from './eventBulletins';

export const MASTHEAD = '戰時號外';
// A decision reaches the player as a confidential telegram rather than as news.
export const TELEGRAM_MASTHEAD = '密電';

const JOINED_EFFECT = '此後中央軍與其部隊可互相進出轄區。';

export const BULLETINS: Record<BulletinId, Bulletin> = {
  ...EVENT_BULLETINS,
  // Its words are written when it breaks; see Game.notify.
  landing: { headline: '敵艦集結外海', body: '' },
  lugou: {
    date: '民國二十六年七月八日',
    headline: '日軍夜襲盧溝橋',
    body: '駐華日軍藉口士兵失蹤，要求入宛平城搜查，遭拒後開炮轟城。我第二十九軍奮起抵抗。',
  },
  shanghai: {
    date: '民國二十六年八月十四日',
    headline: '滬戰爆發',
    body: '敵軍在滬挑釁，我軍奮起應戰。敵海陸空大舉增援，戰況空前激烈。',
    effect: `日軍${chineseNumber(LANDING_TROOPS)}萬將於本月自海上進攻上海。`,
  },
  pingxing: {
    date: '民國二十六年九月二十六日',
    headline: '平型關告捷',
    body: '第二戰區所屬第八路軍，於晉北平型關伏擊敵軍，斬獲甚眾，士氣大振。',
    effect: '敵後游擊展開：華北淪陷區的日方徵兵減半。',
  },
  nanjing: {
    headline: '首都淪陷',
    body: '我軍苦戰後撤出南京。敵軍入城後大肆屠戮，軍民死難無數，中外震駭。',
  },
  taierzhuang: {
    date: '民國二十七年四月八日',
    headline: '台兒莊大捷',
    body: '我第五戰區將士血戰旬餘，擊潰敵軍精銳，舉國歡騰。',
    effect: '三個月內我軍在山東、江蘇作戰，戰力提高三成。',
  },
  huayuankou: {
    headline: '花園口決堤之議',
    body: '敵軍逼近鄭州，武漢危急。有建議掘開花園口黃河大堤，以水阻敵。',
    choices: [
      {
        id: 'breach',
        label: '決堤阻敵',
        effect: '日軍一年內無法進入河南；河南兵源盡失，安徽、江蘇減半。',
      },
      { id: 'hold', label: '不予決堤', effect: '維持現狀。' },
    ],
  },
  breach: {
    headline: '黃河決口',
    body: '我軍掘開花園口大堤，豫、皖、蘇四十四縣淪為澤國，百姓流離，死難者眾。',
  },
  dayawan: {
    date: '民國二十七年十月十三日',
    headline: '敵軍登陸大亞灣',
    body: '敵艦大批駛抵粵東，強行登陸，進逼廣州。',
    effect: `日軍${chineseNumber(LANDING_TROOPS)}萬將於本月登陸廣東。`,
  },
  wang: {
    date: '民國二十九年三月三十一日',
    headline: '汪逆組織偽府',
    body: '汪兆銘在南京成立偽政府，甘為敵寇傀儡，全國聲討。',
    effect: '汪偽政權接管淪陷的南京、江蘇；關內淪陷區的日方徵兵加倍。',
  },
  hundred: {
    date: '民國二十九年八月二十一日',
    headline: '華北我軍出擊',
    body: '第八路軍於華北各鐵路沿線發動攻勢，破壞敵軍交通，攻拔據點多處。',
    effect: '游擊增強：華北淪陷區的日方徵兵降至四分之一。',
  },
  indochina: {
    date: '民國二十九年九月二十二日',
    headline: '日軍進駐越北',
    body: '法國屈從日方要求，日軍開入越南北部，滇越交通斷絕。',
    effect: '此後日軍可自越南進犯廣西、雲南。',
  },
  pacific: {
    date: '民國三十年十二月九日',
    headline: '我正式對日宣戰',
    body: '太平洋戰事爆發。國民政府今日對日宣戰，並對德、義宣戰。',
    effect: '日本本土增援減半；美援到來，我軍戰力提高。',
  },
  burma: {
    date: '民國三十一年五月',
    headline: '滇緬路斷，空運繼起',
    body: '敵軍陷臘戌，滇緬公路中斷。盟軍飛越喜馬拉雅山運送物資。',
    effect: '日軍自緬甸進犯滇西；此後須守住雲南，美援才能繼續。',
  },
  ichigo: {
    date: '民國三十三年四月',
    headline: '敵軍大舉南犯',
    body: '敵軍進攻豫中，意在打通南北交通線，戰火蔓延。',
    effect: '日軍增兵三十萬。',
  },
  surrender: {
    date: '民國三十四年八月十五日',
    headline: '日本投降',
    body: '日本接受波茨坦宣言。八年抗戰，終告勝利，舉國歡騰。',
  },
  // Every army's joining carries the same consequence.
  guiJoins: {
    headline: '桂系共赴國難',
    body: '李宗仁、白崇禧捐棄前嫌，聽命中央，桂軍開赴前線。',
    effect: JOINED_EFFECT,
  },
  chuanJoins: {
    headline: '川軍出川抗戰',
    body: '劉湘通電請纓，川軍分路出川，開赴前線。',
    effect: JOINED_EFFECT,
  },
  jinsuiJoins: {
    headline: '晉綏軍併力抗敵',
    body: '敵軍壓境，閻錫山就任第二戰區司令長官，晉綏軍與中央協同作戰。',
    effect: JOINED_EFFECT,
  },
  dianJoins: {
    headline: '滇軍出滇抗敵',
    body: '龍雲動員滇省子弟，滇軍開赴前線，與中央協同作戰。',
    effect: JOINED_EFFECT,
  },
  maJoins: {
    headline: '西北諸馬響應抗戰',
    body: '馬氏諸將遣騎兵東出，與中央協同作戰。',
    effect: JOINED_EFFECT,
  },
  ccpJoins: {
    headline: '中共宣布共赴國難',
    body: '中共發表宣言，取消蘇維埃政府，紅軍改編為國軍，開赴前線抗日。',
    effect: '中共加入統一戰線，敵後游擊隨之展開。',
  },
  xinjiang: {
    date: '民國三十一年九月',
    headline: '新疆轉向中央',
    body: '新疆督辦盛世才與蘇聯疏遠，轉向中央。軍政漸歸重慶，西北通道自此打開。',
    effect: '新疆併入我方轄區，中央軍進駐四萬。',
  },
  wuhan: { headline: '武漢會戰' },
  changsha: { headline: '長沙會戰' },
  nanjingRetaken: { headline: '光復南京' },
  mainland: { headline: '光復全境' },
  taiwan: { headline: '光復臺灣' },
};
