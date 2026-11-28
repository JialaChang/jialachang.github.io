import type { ProvinceId } from '../model/types';

export interface ProvinceIntro {
  // Land and people.
  land: string;
  // What happened there, each shown once its month comes.
  history: { turn: number; text: string }[];
}

export const REGIONS: { name: string; provinces: ProvinceId[] }[] = [
  {
    name: '華北',
    provinces: [
      'hebei',
      'beiping',
      'tianjin',
      'shanxi',
      'shandong',
      'qingdao',
      'henan',
      'chahar',
      'suiyuan',
      'rehe',
    ],
  },
  {
    name: '華東',
    provinces: ['jiangsu', 'nanjing', 'shanghai', 'anhui', 'zhejiang', 'fujian', 'taiwan'],
  },
  { name: '華中', provinces: ['hubei', 'hankou', 'hunan', 'jiangxi'] },
  { name: '華南', provinces: ['guangdong', 'guangxi'] },
  { name: '西南', provinces: ['sichuan', 'chongqing', 'guizhou', 'yunnan', 'xikang', 'xizang'] },
  { name: '西北', provinces: ['shaanxi', 'gansu', 'ningxia', 'qinghai', 'xinjiang'] },
  { name: '東北與蒙古', provinces: ['liaoning', 'jilin', 'heilongjiang', 'menggu'] },
];

// Written in the literary prose of the period; the cities read as scenes. Check facts against
// a source before changing them.
export const PROVINCE_INTRO: Partial<Record<ProvinceId, ProvinceIntro>> = {
  hebei: {
    land: '古冀州之域，燕趙故地，慷慨悲歌之風千載不絕。明清兩代為京畿屏藩，直隸之名沿用至北伐告成。塘沽停戰以後，冀東化為異域，華北門戶洞開。',
    history: [{ turn: 3, text: '保定陷落，敵循平漢、津浦兩線南下。' }],
  },
  beiping: {
    land: '燕雲舊都，歷遼、金、元、明、清五朝，紫禁城的琉璃瓦仍映著夕照。一九二八年，國都南遷，北京改稱北平。宮闕空鎖，學府林立；長城之外的軍隊卻一日近似一日。城中人照舊遛鳥聽戲，彷彿只要不去談它，戰爭便永遠停在盧溝橋的那一頭。',
    history: [{ turn: 1, text: '七日夜，盧溝橋槍聲驟起；二十九日，故都淪陷。' }],
  },
  tianjin: {
    land: '永樂年間設衛築城，扼海河咽喉，拱衛京師。庚子以後，九國租界沿河割據，洋行、紗廠、軍營犬牙交錯。這座城市早已習慣在外國旗幟之間討生活；可當華北駐屯軍的操演聲越過租界鐵柵，就連最精明的商人也開始清點船票。',
    history: [{ turn: 1, text: '敵機轟炸南開學府，津門旋陷。' }],
  },
  shanxi: {
    land: '表裡山河，自古為形勝之地。晉商票號一度匯通天下，鼎革之後，閻錫山閉境自治，造械修路，獨成一局。今敵騎臨於雁門，數十年經營，存亡繫於一役。',
    history: [
      { turn: 3, text: '八路軍伏敵於平型關。' },
      { turn: 5, text: '忻口血戰經旬，太原終告不守。' },
    ],
  },
  shandong: {
    land: '齊魯舊邦，孔孟遺澤所在，泰岱雄峙其間。膠澳見奪於德，繼陷於日，五四之怒由此而起；濟南慘案，血痕未乾。地當南北要衝，兵鋒所向，首當其衝。',
    history: [
      { turn: 6, text: '濟南棄守。' },
      { turn: 10, text: '台兒莊大捷，敵鋒受挫。' },
    ],
  },
  qingdao: {
    land: '昔日漁村，德人築港造城，紅瓦連山。歐戰烽起，易手於日；華府會議之後，方得歸還。主權雖復，紗廠與資本猶握於東鄰之手。海風和煦，浴場喧鬧如常，但港外的灰色艦影從未真正離去。誰才是這座城市的主人？',
    history: [
      { turn: 6, text: '守軍盡毀日資紗廠，撤離市區。' },
      { turn: 7, text: '敵軍重佔青島。' },
    ],
  },
  henan: {
    land: '天下之中，夏商以降，群雄逐鹿於此。黃河屢決屢徙，生民苦之久矣。今平漢、隴海兩路交會鄭州，得失所繫，不止一省。',
    history: [
      { turn: 12, text: '開封陷落。花園口堤決，黃水南泛。' },
      { turn: 61, text: '大旱經年，餓殍載道。' },
      { turn: 82, text: '敵大舉進犯豫中。' },
    ],
  },
  chahar: {
    land: '長城以北，草原接天，張家口扼庫倫商道，皮貨駝鈴盛極一時。德王倚日人之勢，另立蒙古軍政府。塞上半壁已非漢幟，張垣孤懸。',
    history: [{ turn: 2, text: '張家口陷落。' }],
  },
  suiyuan: {
    land: '陰山之下，敕勒舊川；黃河九曲，獨富河套。民國二十五年，傅作義克百靈廟，挫偽軍之鋒。邊塞烽煙未息，大敵又至。',
    history: [
      { turn: 4, text: '歸綏、包頭相繼淪陷。' },
      { turn: 33, text: '傅作義反攻五原，克之。' },
    ],
  },
  rehe: {
    land: '清帝秋獮避暑之地，承德宮苑猶存。民國二十二年，榆關既失，全省旬日而陷，長城諸口血戰經月，終歸偽滿。',
    history: [],
  },
  jiangsu: {
    land: '江淮之間，運河貫通南北，蘇湖財賦甲於天下。開埠以來，絲廠紗機日興，國府倚為根本。京畿腹心，無險可恃。',
    history: [
      { turn: 6, text: '敵軍西犯，省會鎮江陷落。' },
      { turn: 11, text: '徐州棄守。' },
    ],
  },
  nanjing: {
    land: '鍾山龍蟠，石頭虎踞。六朝金粉散盡，國民政府於一九二七年定鼎於此，要在舊城牆內造出一個新中國。林蔭大道通向簇新的部會大樓，中山陵的石階俯瞰全城。然而下游不過三百公里便是上海，長江上游弋著別國的軍艦。首都的燈火還能亮多久？',
    history: [
      { turn: 6, text: '十三日首都陷落，敵縱兵屠城。' },
      { turn: 33, text: '汪兆銘於此組織偽府。' },
    ],
  },
  shanghai: {
    land: '一八四三年開埠，灘塗之上崛起遠東第一大港。租界與華界一街之隔，銀行、舞廳、紗廠與棚戶共處一城。一二八的彈痕尚未填平，外灘的鐘聲依舊準點敲響。冒險家們相信這裡什麼都能買到，包括和平。他們很快就會知道價錢。',
    history: [
      { turn: 2, text: '淞滬戰起。' },
      { turn: 4, text: '謝晉元率孤軍死守四行倉庫。' },
      { turn: 5, text: '國軍西撤，租界淪為孤島。' },
      { turn: 54, text: '敵軍開入租界，孤島沉沒。' },
    ],
  },
  anhui: {
    land: '江淮分野，黃山峙於南，淮水橫其北。徽商足跡半天下，淮軍名將出合肥。兵燹水患相尋，民力久疲；長江天塹，繫京師上游安危。',
    history: [
      { turn: 12, text: '省會安慶陷落。' },
      { turn: 43, text: '皖南事變起，新四軍軍部覆沒。' },
    ],
  },
  zhejiang: {
    land: '吳越舊壤，南宋偏安於臨安，絲茶之利冠東南。近代甬商雄視滬上，亦為當政者桑梓所在。杭州灣口，門戶虛掩。',
    history: [
      { turn: 5, text: '浙江大學舉校西遷。' },
      { turn: 6, text: '杭州陷落。' },
      { turn: 59, text: '敵發動浙贛攻勢，盡毀機場。' },
    ],
  },
  fujian: {
    land: '八閩多山，面海為生，泉州帆影曾通萬國。子弟遠渡南洋，僑匯歲歲不絕。二十二年閩變旋起旋滅。海疆與臺澎一水相望，敵艦朝發夕至。',
    history: [
      { turn: 11, text: '廈門陷落。' },
      { turn: 46, text: '福州一度失守。' },
    ],
  },
  taiwan: {
    land: '鄭氏開臺，清廷建省。甲午師敗，乙未割讓，義軍血戰數月而終不能守。四十餘年間，鐵路蔗廠遍於西部；今皇民化令下，島民言語姓氏皆在更易之列。',
    history: [
      { turn: 78, text: '《開羅宣言》申明臺灣應歸還中華民國。' },
      { turn: 88, text: '盟軍機群大舉空襲全島。' },
    ],
  },
  hubei: {
    land: '荊楚之地，雲夢遺澤，江漢匯流。辛亥首義起於武昌，帝制遂傾。上扼三峽，下控九江，天下有事，此地必爭。',
    history: [
      { turn: 36, text: '宜昌陷落。' },
      { turn: 71, text: '鄂西鏖兵，石牌要塞屹立不失。' },
    ],
  },
  hankou: {
    land: '九省通衢，商賈輻輳。開埠以來，租界沿江而築；北伐軍興，民眾收回英界，舉世側目。煙囪與桅杆擠滿江岸，鐵路自此北上幽燕。倘若東南不守，無數的官員、學生、難民與希望將溯江而來。這座商埠，擔得起一個國家的重量嗎？',
    history: [
      { turn: 6, text: '中樞機關雲集武漢。' },
      { turn: 16, text: '國軍撤守，武漢淪陷。' },
      { turn: 90, text: '盟機大舉轟炸漢口敵營。' },
    ],
  },
  hunan: {
    land: '瀟湘之域，屈賈傷心地，亦惟楚有材之鄉。曾左以書生治兵，無湘不成軍之語流傳至今。稻米豐足，粵漢路貫其中，西南屏障，繫於洞庭之南。',
    history: [
      { turn: 17, text: '文夕大火，長沙古城半成焦土。' },
      { turn: 27, text: '第一次長沙會戰。' },
      { turn: 54, text: '三戰長沙，國軍告捷。' },
      { turn: 77, text: '常德血戰，城破復克。' },
      { turn: 84, text: '衡陽守軍孤城苦撐四十七日。' },
      { turn: 98, text: '敵使抵芷江乞降。' },
    ],
  },
  jiangxi: {
    land: '吳頭楚尾，贛水北流入鄱陽，景德窯火千年不熄。贛南群山曾為赤幟所據，兵戈連年，瘡痍未復。',
    history: [
      { turn: 16, text: '萬家嶺一役，重創敵軍。' },
      { turn: 21, text: '南昌陷落。' },
    ],
  },
  guangdong: {
    land: '嶺南濱海，廣州通商千載。鴉片戰起於此，革命亦發軔於此，黃花崗上忠骨猶在。僑胞遍寰宇；南海門戶，亦敵艦所窺。',
    history: [{ turn: 16, text: '敵自大亞灣登陸，廣州旋陷。' }],
  },
  guangxi: {
    land: '百越故地，峰林如劍。金田一呼，天下震動。李、白諸人整軍經武，寓兵於團，貧瘠之省，隱然一方勁旅。',
    history: [
      { turn: 29, text: '南寧陷落。' },
      { turn: 30, text: '崑崙關大捷。' },
      { turn: 89, text: '桂林、柳州相繼失守。' },
      { turn: 97, text: '國軍收復桂林。' },
    ],
  },
  sichuan: {
    land: '蜀道之難，難於上青天。李冰鑿堰，遂成天府。鼎革以來防區割裂，混戰連年，至中央軍入川，政令始通。進可東出夔門，退足以立國。',
    history: [
      { turn: 3, text: '川軍徒步出川。' },
      { turn: 7, text: '劉湘病逝漢口。' },
      { turn: 79, text: '民工以血肉之力趕築成都機場。' },
    ],
  },
  chongqing: {
    land: '巴國舊都，兩江環抱，一八九一年開埠。石階自碼頭層層攀上山巔，濃霧經冬不散，挑夫的號子穿街過巷。在南京的地圖上，它遠得近乎邊陲。可是群山與三峽橫亙在前；當一切都失去時，人們才會想起這座霧中之城。',
    history: [
      { turn: 5, text: '國府宣告移駐重慶。' },
      { turn: 23, text: '五三、五四大轟炸，全城烈焰。' },
      { turn: 48, text: '大隧道窒息慘案。' },
      { turn: 98, text: '毛澤東飛抵重慶議和。' },
    ],
  },
  guizhou: {
    land: '夜郎故國，地無三里平。清代改土歸流，苗漢雜處。瘠苦甲於諸省，自紅軍過境，中央政令隨追兵而至。西南腹地，道路所繫。',
    history: [
      { turn: 31, text: '浙江大學輾轉遷抵遵義。' },
      { turn: 90, text: '敵鋒直指獨山，黔中震動。' },
    ],
  },
  yunnan: {
    land: '南詔大理舊疆，高原深谷，部族繁多。滇越鐵路通車，法人勢力溯軌而上；護國一役，滇軍首揭義旗。天高地遠，自成格局。',
    history: [
      { turn: 10, text: '西南聯合大學開課於昆明。' },
      { turn: 18, text: '滇緬公路通車。' },
      { turn: 59, text: '敵抵怒江，惠通橋斷。' },
      { turn: 87, text: '遠征軍克松山、騰衝。' },
    ],
  },
  xikang: {
    land: '川藏之交，橫斷千仞。清末趙爾豐改土歸流，經營未竟而鼎革。建省之議延宕多年，劉文輝據康區而守之。',
    history: [{ turn: 19, text: '西康建省，劉文輝任主席。' }],
  },
  xizang: {
    land: '雪域高原，吐蕃舊地，政教合一。一九〇四年，英軍兵臨拉薩。十三世達賴圓寂，攝政掌事，與中樞若即若離。',
    history: [{ turn: 32, text: '第十四世達賴喇嘛於拉薩坐床。' }],
  },
  shaanxi: {
    land: '關中四塞，周秦漢唐帝業所基。千年王氣西沉，旱饉兵禍相仍。西安事變甫定，天下大勢為之一轉。',
    history: [
      { turn: 3, text: '陝甘寧邊區政府立於延安。' },
      { turn: 10, text: '平津諸校西遷，合組西北聯大。' },
    ],
  },
  gansu: {
    land: '隴右要地，河西走廊綿亙千里，漢唐經略西域，皆由此出。敦煌遺書流散四海。地瘠民困，然西通大漠，實為孤國之後路。',
    history: [{ turn: 4, text: '蘇援軍械循西北公路東運。' }],
  },
  ningxia: {
    land: '西夏故都所在，賀蘭山屏於西，渠田受黃河之利，號塞上江南。民國十八年建省，馬鴻逵治之，政出一門。',
    history: [],
  },
  qinghai: {
    land: '古稱西海，江河發源之地，牧野蒼茫。民國十八年建省，馬氏以宗族騎兵控馭四境，中樞鞭長莫及。',
    history: [{ turn: 3, text: '青海騎兵東出抗敵。' }],
  },
  xinjiang: {
    land: '漢置都護，清末建省。天山橫亙，綠洲星散。民變相尋，盛世才乘亂而起，引蘇聯為援，中樞號令不出星星峽。',
    history: [{ turn: 4, text: '經新疆之援華通道啟用。' }],
  },
  liaoning: {
    land: '白山黑水之南，清室龍興之地。奉系經營，兵工鐵路稱雄關外。九一八夜半炮起，瀋陽一夕易幟，今為敵之大陸基石。',
    history: [],
  },
  jilin: {
    land: '長白毓秀，松江蜿蜒，大豆木材行銷海外。偽滿定都長春，易名新京，傀儡衣冠，登堂稱制。林海深處，槍聲未絕。',
    history: [{ turn: 32, text: '抗聯將領楊靖宇戰死濛江。' }],
  },
  heilongjiang: {
    land: '極北寒疆，瑷琿約後，江左盡失。九一八變起，馬占山血戰嫩江橋，孤軍無援。沃野千里，盡入敵手。',
    history: [{ turn: 16, text: '抗聯八女戰士寧死不屈，投江殉難。' }],
  },
  menggu: {
    land: '大漠南北，昔日鐵騎西征之源。辛亥以還，庫倫自立；蘇聯扶植之下，人民共和國儼然成局，中樞徒擁虛名。',
    history: [{ turn: 23, text: '蘇蒙軍與敵戰於諾門罕。' }],
  },
};
