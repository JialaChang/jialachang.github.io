import type { NationId } from '../../model/types';

export interface FactionProfile {
  leaders: { role: string; name: string }[];
  story: string;
}

export const FACTION_PROFILE: Record<NationId, FactionProfile> = {
  roc: {
    leaders: [
      { role: '政治領袖', name: '林森' },
      { role: '軍事主官', name: '蔣中正' },
    ],
    story:
      '孫中山領導革命，肇建民國。國父辭世十二年，北伐雖成，地方軍系仍各據一方，財力與軍工遠遜強鄰。盧溝橋的槍聲傳上廬山，退讓已到盡頭。以空間換時間的長路就在眼前，這個國家能撐多久？',
  },
  jinsui: {
    leaders: [
      { role: '政治領袖', name: '閻錫山' },
      { role: '軍事主官', name: '傅作義' },
    ],
    story:
      '自辛亥以來，閻錫山把山西經營得自成天地：窄軌鐵路出不了省界，兵工廠造得出自家槍炮。多年來他在各方之間周旋自保，如今敵軍壓向長城，已無可周旋。表裡山河，擋得住鐵蹄嗎？',
  },
  gui: {
    leaders: [
      { role: '政治領袖', name: '李宗仁' },
      { role: '軍事主官', name: '白崇禧' },
    ],
    story:
      '廣西地瘠民貧，卻寓兵於團，全省皆可成軍。李、白二人曾與中央兵戎相見，如今國難當頭，毅然率部北上。素稱善戰的八桂子弟，此去千里，幾人能還？',
  },
  chuan: {
    leaders: [
      { role: '政治領袖', name: '劉湘' },
      { role: '軍事主官', name: '鄧錫侯' },
    ],
    story:
      '多年防區混戰剛剛落幕，劉湘才坐穩天府之國。川軍草鞋單衣、槍械雜舊，出川抗敵的誓言卻已立下。若戰局西移，這片盆地將是全國最後的依靠。',
  },
  dian: {
    leaders: [
      { role: '政治領袖', name: '龍雲' },
      { role: '軍事主官', name: '盧漢' },
    ],
    story:
      '龍雲坐鎮西南邊陲，與中央若即若離。戰事一起，他仍允諾出兵，六十軍徒步出滇。群山之外便是緬甸與越南，一旦海岸盡失，這裡就是中國通向世界的門戶。',
  },
  ma: {
    leaders: [
      { role: '政治領袖', name: '馬鴻逵、馬步芳' },
      { role: '軍事主官', name: '馬步青' },
    ],
    story:
      '荒漠與高原之間，馬氏諸將各守一方，以宗族、信仰與騎兵維繫權柄。中原烽火看似遙遠，河西走廊卻是援華物資東來的咽喉。西北安危，繫於這幾支馬隊。',
  },
  ccp: {
    leaders: [
      { role: '政治領袖', name: '毛澤東' },
      { role: '軍事主官', name: '朱德' },
    ],
    story:
      '長征之後，紅軍僅餘數萬，困守陝北黃土。盧溝橋事起，昔日的敵手改編為八路軍與新四軍，轉身潛入敵後。所得番號不多，所行之路卻長。戰爭終了時，誰的根扎得更深？',
  },
  manchukuo: {
    leaders: [
      { role: '政治領袖', name: '溥儀' },
      { role: '軍事主官', name: '于芷山' },
    ],
    story:
      '九一八之後不足半年，「滿洲國」在長春掛牌，遜帝溥儀先稱執政，後又登基。龍袍之下，詔書由關東軍擬就；收編的舊部扛起日式步槍，看守自己淪陷的家鄉。這些槍口，究竟會朝向哪一邊？',
  },
  wang: {
    leaders: [
      { role: '政治領袖', name: '汪兆銘' },
      { role: '軍事主官', name: '鮑文樾' },
    ],
    story:
      '昔日總理遺囑的起草人，如今出走重慶，在南京另立「國民政府」。青天白日旗上添了一條寫著「和平反共建國」的黃幡，旗下軍隊成分龐雜。他自稱以和平救國，史書又將如何落筆？',
  },
  jap: {
    leaders: [
      { role: '政治領袖', name: '近衛文麿' },
      { role: '軍事主官', name: '杉山元' },
    ],
    story:
      '近衛內閣上台僅月餘，軍部已把事變推向全面戰爭。陸軍自信速戰速決，增兵一批接一批渡海西去。帝國的鋼鐵冠絕東亞，國力卻經不起久耗：這場戰爭要由誰來結束？',
  },
  neutral: {
    leaders: [
      { role: '蒙古', name: '喬巴山' },
      { role: '新疆', name: '盛世才' },
      { role: '西藏', name: '熱振活佛（攝政）' },
    ],
    story:
      '戰火之外並不太平。草原上正掀起清洗，盛世才在邊疆倚蘇自固，拉薩靜觀中原變局。三地尚未入局，棋盤早已延伸到這裡。',
  },
};

// Replaces the 川軍's profile once the government has taken over its heartland.
export const CHUAN_AFTER_HANDOVER: FactionProfile = {
  leaders: [{ role: '軍事主官', name: '鄧錫侯' }],
  story:
    '劉湘已病逝漢口，遺言猶在：敵軍一日不退出國境，川軍一日誓不還鄉。重慶、四川改隸中央，出川子弟仍轉戰各地。',
};
