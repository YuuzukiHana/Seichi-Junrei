import * as React from 'react';
import { createPortal } from 'react-dom';
import { REGION_META, REGION_ORDER } from '../../types/travel';
import type { RegionId, Season, Spot } from '../../types/travel';
import type { CollectedStamp } from '../../types/stamps';

type GalleryTab = 'ocean' | 'campus' | 'aquarium' | 'culture';
type LightMode = 'auto' | 'day' | 'night';
type OceanFacet = 'station' | 'cape' | 'rail' | 'island';
type CultureFacet = 'landmark' | 'books' | 'records' | 'museum';
type Facet = OceanFacet | CultureFacet;
type RegionFilter = RegionId | 'all';

export interface OceanAndCampusModalProps {
  open: boolean;
  initialTab?: GalleryTab;
  season: Season;
  allPois: Spot[];
  collectedStamps: Record<string, CollectedStamp>;
  onClose: () => void;
  onAddSpotToDay: (poiId: string) => void;
  onSelectSpot: (spot: Spot) => void;
}

interface TabMeta {
  id: GalleryTab;
  label: string;
  title: string;
  chapter: string;
}

interface OceanGuide {
  water: string;
  facets: OceanFacet[];
  light: string;
  caution: string;
}

interface CoastRule {
  match: RegExp;
  water: string;
  facets: OceanFacet[];
  light: string;
  caution?: string;
}

interface CampusGuide {
  school: string;
  walk: string;
  admission: string;
}

interface CampusRule extends CampusGuide {
  match: RegExp;
  exclude?: RegExp;
}

interface AquariumGuide {
  stars: string;
  pairing: string;
  shelter: string;
}

interface AquariumRule extends AquariumGuide {
  match: RegExp;
}

interface CultureGuide {
  facets: CultureFacet[];
  recommendation: string;
}

interface CultureRule {
  match: RegExp;
  facet: CultureFacet;
  recommendation: string;
}

interface SpotIndex {
  spot: Spot;
  ocean: OceanGuide | null;
  campus: CampusGuide | null;
  aquarium: AquariumGuide | null;
  culture: CultureGuide | null;
  searchText: string;
}

interface GalleryFilters {
  query: string;
  region: RegionFilter;
  facet: Facet | 'all';
  unstamped: boolean;
}

interface NearbySpot {
  spot: Spot;
  distanceKm: number;
  sharedWork: boolean;
}

type GalleryIndex = Record<GalleryTab, SpotIndex[]>;

const TABS: readonly TabMeta[] = [
  {
    id: 'ocean',
    label: '看海',
    title: '日本四海看海殿堂',
    chapter: '01',
  },
  {
    id: 'campus',
    label: '校园',
    title: '日本名校校园巡礼',
    chapter: '02',
  },
  {
    id: 'aquarium',
    label: '水族馆',
    title: '四大海生物水族馆',
    chapter: '03',
  },
  {
    id: 'culture',
    label: '文化',
    title: '经典地标与文化漫游',
    chapter: '04',
  },
];

const FACET_NAMES: Record<Facet, string> = {
  station: '海边无人车站',
  cape: '绝景海岬断崖',
  rail: '海滨铁道与大桥',
  island: '离岛蓝海日落',
  landmark: '经典地标',
  books: '书店文具',
  records: '黑胶动漫',
  museum: '博物馆与美术馆',
};

const OCEAN_FACETS: readonly OceanFacet[] = [
  'station',
  'cape',
  'rail',
  'island',
];

const CULTURE_FACETS: readonly CultureFacet[] = [
  'landmark',
  'books',
  'records',
  'museum',
];

const DEFAULT_FILTERS: GalleryFilters = {
  query: '',
  region: 'all',
  facet: 'all',
  unstamped: false,
};

const CHARACTER_FOLD: Readonly<Record<string, string>> = {
  學: '学',
  國: '国',
  東: '东',
  亞: '亚',
  島: '岛',
  嶼: '屿',
  灘: '滩',
  館: '馆',
  橋: '桥',
  濱: '滨',
  浜: '滨',
  邊: '边',
  辺: '边',
  灣: '湾',
  鐵: '铁',
  鉄: '铁',
  電: '电',
  線: '线',
  車: '车',
  驛: '駅',
  驫: '骉',
  轟: '轰',
  龍: '龙',
  竜: '龙',
  飛: '飞',
  體: '体',
  禮: '礼',
  濑: '濑',
  瀬: '濑',
  瀨: '濑',
  戸: '户',
  內: '内',
  廣: '广',
  広: '广',
  溫: '温',
  門: '门',
  閣: '阁',
  總: '总',
  総: '总',
  長: '长',
  時: '时',
  計: '计',
  見: '见',
  稲: '稻',
  畳: '叠',
  疊: '叠',
  楊: '杨',
  蔭: '荫',
  並: '并',
  鄉: '乡',
  郷: '乡',
  講: '讲',
  園: '园',
  場: '场',
  會: '会',
  區: '区',
  樂: '乐',
  楽: '乐',
  書: '书',
  術: '术',
  藝: '艺',
  芸: '艺',
  紀: '纪',
  資: '资',
  歷: '历',
  歴: '历',
  遊: '游',
  海: '海',
  陽: '阳',
  銀: '银',
  葉: '叶',
  蔦: '茑',
  澀: '涩',
  渋: '涩',
  涉: '涩',
  淺: '浅',
  鮮: '鲜',
  塔: '塔',
  臺: '台',
  膠: '胶',
  辦: '办',
  動: '动',
  畫: '画',
  畵: '画',
  異: '异',
  風: '风',
  觀: '观',
  観: '观',
  來: '来',
  臨: '临',
  際: '际',
  燈: '灯',
  峽: '峡',
  碼: '码',
  頭: '头',
  棧: '栈',
  桟: '栈',
  漁: '渔',
  離: '离',
  無: '无',
  濤: '涛',
  藍: '蓝',
  寫: '写',
  氣: '气',
  開: '开',
  閉: '闭',
  隱: '隐',
  隠: '隐',
  實: '实',
  澤: '泽',
  沢: '泽',
  釧: '钏',
  網: '网',
  樺: '桦',
  函: '函',
  駒: '驹',
  櫻: '樱',
  桜: '樱',
  龜: '龟',
  亀: '龟',
  町: '町',
  澆: '浇',
  貝: '贝',
  魚: '鱼',
  鯨: '鲸',
  鯊: '鲨',
  鳥: '鸟',
  鶴: '鹤',
  關: '关',
  関: '关',
  轉: '转',
  連: '连',
  船: '船',
  餘: '余',
  據: '据',
  對: '对',
  産: '产',
  產: '产',
  廳: '厅',
  庁: '厅',
  堡: '堡',
  劇: '剧',
  劍: '剑',
  圖: '图',
  図: '图',
};

const CHARACTER_PATTERN = new RegExp(
  `[${Object.keys(CHARACTER_FOLD).join('')}]`,
  'g',
);

function fold(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ōôóò]/g, 'o')
    .replace(/[ūûúù]/g, 'u')
    .replace(/[āâáà]/g, 'a')
    .replace(/[ēêéè]/g, 'e')
    .replace(/[īîíì]/g, 'i')
    .replace(CHARACTER_PATTERN, (character) => (
      CHARACTER_FOLD[character] ?? character
    ))
    .replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff々ー]+/g, '');
}

function searchable(...values: Array<string | undefined>): string {
  return values
    .filter((value): value is string => Boolean(value))
    .map(fold)
    .filter(Boolean)
    .join('|');
}

function uniqueStrings(values: Array<string | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .filter((value): value is string => Boolean(value?.trim()))
        .map((value) => value.trim()),
    ),
  );
}

const COAST_RULES: readonly CoastRule[] = [
  {
    match: /朝里(?!川温泉|川滑雪|川スキー)|asaristation|asarieki|otaruasari/,
    water: '日本海',
    facets: ['station'],
    light: '上午从站外公共道路望向石狩湾，侧光能分出海水与雪岸的层次。',
    caution: '海风会把雪吹上站台。留在安全线内，拍列车时不要进入道口。',
  },
  {
    match: /骉木|轰木|とどろき駅|todorokistation|gonotodoroki/,
    water: '日本海',
    facets: ['station', 'rail'],
    light: '傍晚看五能线贴着海岸经过，提前把日落与返程列车时间排在一起。',
    caution: '五能线沿岸容易受强风影响。先查运行信息，再决定是否下车停留。',
  },
  {
    match: /青海川|おうみがわ|omigawastation|oumigawastation|aomigawa/,
    water: '日本海',
    facets: ['station'],
    light: '下午至日落前，选择远离轨道的一侧，等夕光落到站台外的海面。',
    caution: '海浪可能越过近岸礁石。只在开放的站台和公共道路停留。',
  },
  {
    match: /下滩|しもなだ|shimonada/,
    water: '濑户内海',
    facets: ['station'],
    light: '日落前约一小时抵达，先拍蓝色海面，再等站棚与长椅变成剪影。',
    caution: '站台空间有限。给候车旅客留出通道，提前核对予赞线返程班次。',
  },
  {
    match: /宗谷岬|そうやみさき|soyacape|capesoya|soyam isaki/.source === ''
      ? /宗谷岬/
      : /宗谷岬|そうやみさき|soyacape|capesoya|soyamisaki/,
    water: '宗谷海峡 · 日本海与鄂霍次克海',
    facets: ['cape'],
    light: '清晨或黄昏用低角度光线拍最北端纪念碑，能见度高时再远眺海峡。',
    caution: '岬角迎风无遮挡。先确认稚内往返巴士，遇强风预警就缩短户外停留。',
  },
  {
    match: /野寒布岬|野寒布|ノシャップ岬|のしゃっぷ|noshappu/,
    water: '日本海',
    facets: ['cape'],
    light: '向西的海岸适合等日落，晴朗时可把利尻山的轮廓收进画面。',
    caution: '礁岸容易被浪花打湿。留在展望设施与护栏以内。',
  },
  {
    match: /纳沙布岬|納沙布岬|ノサップ岬|nosappu/,
    water: '太平洋 · 根室海峡',
    facets: ['cape'],
    light: '清晨适合看朝阳，海雾较厚时转拍灯塔和近处礁岸。',
    caution: '晨间低温、浓雾与横风可能同时出现，出发前确认道路状况。',
  },
  {
    match: /立待岬|たちまち岬|tachimachi/,
    water: '津轻海峡',
    facets: ['cape'],
    light: '晴天上午看函馆山脚与海峡，午后侧光适合拍岩壁。',
    caution: '冬季进出道路可能限制通行，先核对开放范围，勿翻越围栏。',
  },
  {
    match: /神威岬|カムイ岬|かむいみさき|kamui(?:cape|misaki)|capekamui/,
    water: '日本海',
    facets: ['cape'],
    light: '晴天接近正午时俯看礁石间的积丹蓝，偏振镜可减轻水面反光。',
    caution: '岬端步道会因强风或积雪关闭。入口关闭时就在开放展望区看海。',
  },
  {
    match: /积丹岬|積丹岬|岛武意海岸|shakotan|shimamuikaigan/,
    water: '日本海',
    facets: ['cape'],
    light: '晴天上午至午后早段，清澈海水和浅色礁石的反差最明显。',
    caution: '下行台阶遇雨容易打滑，冬季先查看步道与巴士开放情况。',
  },
  {
    match: /白滨千叠敷|南纪白滨|南紀白滨|白滨.*千叠敷|shirahamasenjojiki|三段壁/,
    water: '太平洋',
    facets: ['cape'],
    light: '傍晚的斜光能照出千叠敷岩层的纹理，日落前在高处找好机位。',
    caution: '太平洋长涌浪可能突然爬上岩台。遵守封闭线，不到临水岩缘。',
  },
  {
    match: /能取岬|のとろみさき|notorocape|capenotoro|notoromisaki/,
    water: '鄂霍次克海',
    facets: ['cape'],
    light: '清晨与午后都适合拍灯塔和草坡。冬天可从陆上观察流冰分布。',
    caution: '流冰位置随风变化。不要踏上浮冰，积雪时保持远离崖缘。',
  },
  {
    match: /龙飞崎|龙飞岬|龙飞埼|たっぴ|tappi(?:saki|zaki|cape|misaki)|capetappi/,
    water: '津轻海峡',
    facets: ['cape'],
    light: '上午观察海峡与对岸山形，黄昏再拍灯塔和海面的光带。',
    caution: '津轻半岛北端常有强横风。冬季核实道路、巴士及步道通行情况。',
  },
  {
    match: /稻村(?:ヶ|ケ|が)?崎|inamuragasaki/,
    water: '太平洋 · 相模湾',
    facets: ['rail'],
    light: '日落前从海滨公园看江之岛，能见度高时还有机会看见富士山。',
    caution: '沿海公路车流密集。使用人行横道，浪高时撤离低处海滩。',
  },
  {
    match: /江[之ノの]?电|江[之ノの]?岛电铁|enoden|镰仓高校前|鎌倉高校前|鎌仓高校前|kamakurakokomae|七里[ヶケが]?滨/,
    water: '太平洋 · 相模湾',
    facets: ['rail'],
    light: '上午适合拍列车和明亮海面，傍晚可在海滨步道等车窗与夕阳同框。',
    caution: '不要在道口、车道或居民门前架设脚架，等候列车请站在人行区域。',
  },
  {
    match: /雨晴海岸|雨晴駅|雨晴站|amaharashi|氷见线|冰见线/,
    water: '日本海 · 富山湾',
    facets: ['rail'],
    light: '日出前后看女岩与立山连峰。清晨空气通透时，雪山更容易显出轮廓。',
    caution: '海岸湿滑，拍摄冰见线只使用正式通道和开放展望台。',
  },
  {
    match: /明石海峡|明石大桥|akashikaikyo|akashibridge|舞子公园/,
    water: '濑户内海',
    facets: ['rail'],
    light: '日落后保留一段蓝调时间，让大桥灯光与海面一起进入画面。',
    caution: '海峡风力强，桥上步道和观景设施可能临时限制开放。',
  },
  {
    match: /濑户大桥|setoohashi|setoohasi|greatsetobridge|濑户中央/,
    water: '濑户内海',
    facets: ['rail'],
    light: '午后从岸上看桥梁和岛群，黄昏可等跨海列车穿过桥身。',
    caution: '大桥区间可能因强风影响列车运行，跨海换乘要留出余量。',
  },
  {
    match: /直岛|なおしま|naoshima/,
    water: '濑户内海',
    facets: ['island'],
    light: '上午沿海岸看海与户外艺术，下午回到宫浦港一带等柔和侧光。',
    caution: '美术馆预约时段要和船班一起安排。恶劣天气下以末班船公告为准。',
  },
  {
    match: /小豆岛|しょうどしま|shodoshima|shoudoshima|天使之路|エンジェルロード/,
    water: '濑户内海',
    facets: ['island'],
    light: '上午看蓝海与橄榄树，傍晚去西侧海岸。天使之路需另外核对潮汐。',
    caution: '潮水上涨前离开沙洲。岛上巴士间隔较长，先锁定回港时间。',
  },
  {
    match: /友[之ヶケがノの]?岛|ともがしま|tomogashima/,
    water: '濑户内海 · 纪淡海峡',
    facets: ['island'],
    light: '早班船登岛，上午看林间光线，中午从开放展望区俯看海峡。',
    caution: '加太往返船容易受风浪影响。确认返航安排，废墟区域遵守围栏标识。',
  },
  {
    match: /礼文(?:岛|町|港)?|れぶん|rebun/,
    water: '日本海',
    facets: ['island'],
    light: '上午沿开放步道远眺利尻山，午后观察海雾与山坡的层次。',
    caution: '先核对稚内方向船班，低云、强风或步道关闭时留在港区活动。',
  },
  {
    match: /利尻(?:岛|富士|町|山)?|りしり|rishiri/,
    water: '日本海',
    facets: ['island'],
    light: '清晨山顶云量往往较少，日落前可选择西侧岸线看山海剪影。',
    caution: '岛上交通和离岛船班都受天气影响，返程当天不安排紧凑转乘。',
  },
  {
    match: /江[之ノの]?岛(?!电铁)|えのしま|enoshima(?!electric)/,
    water: '太平洋 · 相模湾',
    facets: ['island'],
    light: '午后沿岛上参道散步，日落前到开放展望区看相模湾和富士山方向。',
    caution: '岩屋和稚儿之渊一带会受高浪影响，海况不佳时留在岛上高处。',
  },
  {
    match: /青函(?:渡轮|フェリー|航路)|津轻海峡|seikanferry|tsugarustrait/,
    water: '津轻海峡',
    facets: [],
    light: '白天在允许开放的甲板或舷窗边看海峡，日落航班可拍港口灯光。',
    caution: '大风时遵守甲板关闭通知，开航前核对船公司运行信息。',
  },
  {
    match: /五能线|リゾートしらかみ|gonoline|resortshirakami|深浦海岸/,
    water: '日本海',
    facets: ['rail'],
    light: '下午乘车可看沿岸斜光，日落时段需按实际车次与行驶方向安排。',
    caution: '强风、积雪可能影响沿海区间，出发当天再查运行状态。',
  },
  {
    match: /根府川|nebukawa|热海海岸|熱海海岸/,
    water: '太平洋 · 相模湾',
    facets: ['rail'],
    light: '早晨的海面明亮，沿海列车和坡地站台适合在柔和侧光下拍摄。',
    caution: '站台拍摄注意列车通过，山坡道路只走指定人行区域。',
  },
  {
    match: /海芝浦|umishibaura/,
    water: '太平洋 · 东京湾',
    facets: ['station', 'rail'],
    light: '午后到黄昏看海湾和工业港轮廓，提前确认鹤见线返程列车。',
    caution: '车站邻近企业受限区域，仅在允许公众进入的范围内活动。',
  },
  {
    match: /梅津寺|baishinji/,
    water: '濑户内海',
    facets: ['rail'],
    light: '下午沿海步道看伊予滩，落日前等沿海列车经过。',
    caution: '海堤遇浪容易湿滑，站台与海滩之间使用正式出入口。',
  },
  {
    match: /大三东|おおみさき駅|omisakistation/,
    water: '有明海',
    facets: ['station', 'rail'],
    light: '按潮汐选择海面较近的时段，清晨可看车站与有明海的柔光。',
    caution: '海堤与站台相邻，留在安全线和护栏内，切勿走上滩涂。',
  },
  {
    match: /千绵駅|千綿駅|千绵站|千綿站|chiwatastation/,
    water: '大村湾',
    facets: ['station', 'rail'],
    light: '午后至日落前看大村湾，逆光时可把木造站舍作为前景。',
    caution: '只在开放候车区和公共道路拍摄，提前查好大村线班次。',
  },
  {
    match: /东寻坊|東尋坊|东尋坊|tojinbo|toujinbou/,
    water: '日本海',
    facets: ['cape'],
    light: '下午的斜光适合观察柱状岩壁，日落前退回平坦的展望区域。',
    caution: '断崖边缘缺少连续护栏，湿滑、强风时切勿靠近岩缘。',
  },
  {
    match: /襟裳岬|えりも岬|erimomisaki|capeerimo/,
    water: '太平洋',
    facets: ['cape'],
    light: '上午利用侧光观察延伸到海里的礁石，天晴时海岸纵深更明显。',
    caution: '当地常有强风，优先选择有遮挡的展望设施。',
  },
];

const WATER_BY_PLACE: ReadonlyArray<readonly [RegExp, string]> = [
  [/津轻海峡|青函|函馆|函館|龙飞|松前町|大间崎|大間崎|下北半岛|hakodate|tsugaru/, '津轻海峡'],
  [/鄂霍次克|オホーツク|网走|纹别|紋別|能取|斜里町|宇登吕|ウトロ|知床五湖|北见枝幸|abashiri|okhotsk/, '鄂霍次克海'],
  [/宗谷岬|宗谷海峡/, '宗谷海峡 · 日本海与鄂霍次克海'],
  [/濑户内|伊予滩|大阪湾|纪淡海峡|紀淡海峡|明石海峡|播磨滩|广岛湾|安艺滩|周防滩|備讃濑户|备赞濑户|setouchi|setoinlandsea/, '濑户内海'],
  [/直岛|小豆岛|淡路岛|友[之ヶケが]?岛|男木岛|女木岛|大久野岛|严岛|厳岛|宫岛|宮岛|松山市|今治|尾道|倉敷|仓敷|高松|玉野市|坂出|宇野港|广岛市|神户|神戸|兵库县明石|明石市|大阪市|香川县|香川県|爱媛县|愛媛県|冈山县|岡山県|しまなみ海道|岛波海道|kobe|takamatsu|onomichi/, '濑户内海'],
  [/日本海|石狩湾|富山湾|若狭湾|佐渡|小樽|余市|积丹|積丹|稚内|稚內|留萌|礼文|利尻|五能线|深浦|鰺ヶ泽|鲹泽|秋田|山形县|山形県|酒田|新潟|柏崎|糸鱼川|富山|高冈|高岡|石川|能登|福井|敦贺|敦賀|舞鹤|天桥立|京丹后|京丹後|城崎|竹野|香住|鸟取|岛根|出云|出雲|松江|隐岐|玄界滩|otaru|niigata|toyama|wakkanai/, '日本海'],
  [/相模湾|镰仓|鎌倉|藤泽|藤沢|江[ノ之の]?岛|湘南|逗子|叶山町|小田原|热海|熱海|kamakura|fujisawa/, '太平洋 · 相模湾'],
  [/东京湾|横滨港|横滨市|横須賀|横须贺|木更津|千叶港|台场|お台场|tokyobay|yokohama/, '太平洋 · 东京湾'],
  [/有明海|岛原市|太良町|大牟田/, '有明海'],
  [/大村湾|东彼杵|ハウステンボス/, '大村湾'],
  [/东シナ海|东海沿岸|东中国海|长崎港|長崎港|长崎市|佐世保|五岛列岛|天草|那霸|那覇|恩纳村|恩納村|本部町|美ら海|nagasaki|nagashima/, '东海'],
  [/太平洋|根室海峡|钏路|釧路|苫小牧|室兰|室蘭|日高|十胜|十勝|根室|八户|八戸|岩手|宫城|宮城|仙台|三陆|三陸|福岛县|福岛県|茨城|千叶|神奈川|静冈|静岡|伊豆|骏河湾|駿河湾|爱知|愛知|名古屋|三重|伊势湾|伊勢湾|和歌山|白滨|串本|高知|德岛|徳岛|宫崎|宮崎|熊野滩|伊豆诸岛|伊豆诸島|pacific/, '太平洋'],
];

const MARINE_TITLE = /海岸|海滨|海边|海滩|海水浴|沙滩|砂滨|海角|海岬|岬角|海峡|海港|渔港|港湾|港町|港口|海面|海景|看海|望海|观海|临海|滨海|沿海|海沿い|海の见える|海が见える|海を望む|海上|海崖|海蚀|海蝕|海洋公园|海风公园|海堤|防波堤|海原|水平线|夕日海岸|离岛|海岛|岛屿|群岛|海水公园|海浜公園|砂丘|太平洋|日本海|濑户内海|鄂霍次克|オホーツク|相模湾|东京湾|大阪湾|富山湾|石狩湾|波止场|滨边|埠头|码头|栈桥|フェリー|渡轮|渡船|邮轮港|観光港|观光港|汽船|客船码头|海底隧道|海中道路|海中公园|海岸线|beach|seaside|coast(?:al|line)?|oceanview|seaview|seacliff|seafront|waterfront|ferryterminal|seastation|oceanstation/;

const MARINE_SCENE = /看海|望海|海を望|海が见|海の见|海边|海滨|海岸|海滩|沙滩|沿海|海景|海峡|海风|海浪|海面|海天一色|海上日落|海上日出|海平面|临海|大海|波打ち际|水平线|远眺海|眺望海|岛上日落|海港|海湾|濑户内海|鄂霍次克海|太平洋|日本海|オホーツク海|海沿い|海と空|海のそば/;

const ISLAND_TITLE = /离岛|海岛|群岛|岛屿|岛巡|跳岛|岛めぐり|岛巡り|佐渡岛?|隐岐|屋久岛|与那国岛|宫古岛|宮古岛|石垣岛|八丈岛|小笠原|伊豆大岛|青ヶ岛|神津岛|大久野岛|男木岛|女木岛|丰岛町|豊岛町|淡路岛|严岛|厳岛|宫岛口|宮岛口|宫岛桟桥|宮岛栈桥|角岛|壹岐|壱岐|对马岛|対马岛|对马市|对馬市|军舰岛|軍艦岛|端岛|竹富岛|西表岛|渡嘉敷岛|座间味岛|座間味岛|小豆岛|直岛|礼文岛|利尻岛|天卖岛|天売岛|烧尻岛|焼尻岛|island|archipelago/;

const CAPE_TITLE = /岬|海角|海崖|海蚀|海蝕|海岸断崖|断崖绝壁|断崖絶壁|海岸绝壁|海岸絶壁|灯塔|灯台|岬公园|海岸岩壁|海岸悬崖|海岬展望|cape(?:[a-z]+)?|lighthouse|seacliff/;

const STATION_TITLE = /无人站|无人駅|无人车站|海边车站|海边駅|海滨站|海の见える駅|海が见える駅|车站|駅|站(?:台|舍|前|\||$)|station|eki(?:\||$)/;

const RAIL_TITLE = /五能线|江[之ノの]?电|海岸铁道|海滨铁路|海滨铁道|海边铁道|沿海铁路|沿海铁道|海岸铁路|海沿いの铁道|海上铁道|观光列车|海上大桥|跨海大桥|海峡大桥|海上桥梁|跨海桥|海滨电车|海滨列车|海边列车|濑户大桥|角岛大桥|来岛海峡|しまなみ海道|岛波海道|レインボーブリッジ|彩虹大桥|关门桥|余部铁桥|余部桥梁|余部クリスタルタワー|釜石线|三陆铁道|冰见线|氷见线|予赞线|予讃线|山阴本线|山陰本线|海岸本线|seasiderail|coastalrail|oceanrail|seabridge/;

const COASTAL_PORT = /(?:小樽|青森|函馆|稚内|横滨|神户|大阪|长崎|新潟|高松|宫浦|宮浦|宇野|土庄|别府|別府|名古屋|博多|苫小牧|钏路|御崎|加太|久里滨|竹芝|大洗|鹿儿岛|鹿児岛|轮岛|轮渡)港/;

const INLAND_WATER = /湖畔|湖岸|湖滨|湖上|内陆湖|淡水湖|琵琶湖|支笏湖|洞爷湖|洞爺湖|十和田湖|河口湖|山中湖|芦之湖|芦ノ湖|中禅寺湖|水库|水庫|ダム湖|渓谷|溪谷|湖水浴/;

function resolveWater(
  spot: Spot,
  title: string,
  place: string,
  scene: string,
): string {
  for (const source of [title, place, scene]) {
    for (const [pattern, water] of WATER_BY_PLACE) {
      if (pattern.test(source)) return water;
    }
  }

  if (spot.region === 'kanto') return '太平洋沿岸';

  const location = spot.prefecture.trim()
    || spot.city.trim()
    || REGION_META[spot.region].nameZh;

  return `${location}沿岸`;
}

function findOceanGuide(
  spot: Spot,
  title: string,
  place: string,
  scene: string,
  isAquarium: boolean,
): OceanGuide | null {
  const explicitSea = /看海|海岸|海滩|海滨|海边|海岬|海上步道|海滨公园|海景展望/.test(title);

  if (isAquarium && !explicitSea) return null;

  const known = COAST_RULES.filter((rule) => rule.match.test(title));
  const firstRule = known[0];
  const coastInName = MARINE_TITLE.test(title)
    || COASTAL_PORT.test(title);
  const coastInScene = MARINE_SCENE.test(scene);
  const namedCape = CAPE_TITLE.test(title);
  const namedIsland = ISLAND_TITLE.test(title);
  const namedRail = RAIL_TITLE.test(title);
  const station = STATION_TITLE.test(title);
  const inlandWater = INLAND_WATER.test(title);
  const oceanId = /(?:^|[-_.])(?:ocean|sea|seaside|coast|coastal|beach|cape|island|seaview|seastation|oceanview)(?:[-_.]|$)/i.test(spot.id);
  const islandPlace = /直岛町|小豆岛町|土庄町|礼文町|利尻町|利尻富士町|佐渡市|与那国町|竹富町/.test(place);

  const scenicCategory = spot.category === 'nature'
    || spot.category === 'transit'
    || spot.category === 'suzuran'
    || spot.category === 'pilgrimage'
    || Boolean(spot.secondaryCategories?.some((category) => (
      category === 'nature'
      || category === 'transit'
      || category === 'suzuran'
    )));

  const islandWork = spot.works.some((work) => work.tags.includes('island'));

  const supportedScene = coastInScene && (
    scenicCategory
    || station
    || islandWork
    || /展望|公园|公園|观景|栈道|夕阳|日落|日出|港|岛|崎|岩壁|断崖|山顶|山頂|步道|遊歩道|游歩道/.test(title)
  );

  const coastalSenjojiki = /千叠敷/.test(title)
    && /和歌山|白滨|青森|深浦/.test(place);

  const isMarine = Boolean(firstRule)
    || oceanId
    || namedIsland
    || namedCape
    || namedRail
    || coastalSenjojiki
    || islandPlace
    || coastInName
    || supportedScene;

  if (!isMarine) return null;

  if (
    inlandWater
    && !firstRule
    && !explicitSea
    && !/太平洋|日本海|濑户内海|海峡|鄂霍次克/.test(title)
  ) {
    return null;
  }

  const facets = new Set<OceanFacet>();

  for (const rule of known) {
    for (const facet of rule.facets) facets.add(facet);
  }

  const explicitUnstaffed = /无人站|无人车站|无人駅|无人的车站|无人的駅/.test(
    `${title}|${scene}`,
  );

  if (
    station
    && (
      explicitUnstaffed
      || /海边车站|海边站|海の见える駅|海が见える駅|海滨车站|海岸车站|海边駅|seastation|seas idestation/.test(title)
      || (!namedRail && !firstRule && (coastInName || coastInScene || oceanId))
    )
  ) {
    facets.add('station');
  }

  if (
    namedCape
    || coastalSenjojiki
    || /断崖|绝壁|絶壁|悬崖|海岸岩层|海岸岩盤|海蚀崖/.test(title)
  ) {
    facets.add('cape');
  }

  if (
    namedRail
    || (
      /铁路|铁道|列车|电车|铁桥|大桥|桥梁|沿线|railway|railroad|bridge/.test(title)
      && (coastInName || coastInScene || oceanId || Boolean(firstRule))
    )
  ) {
    facets.add('rail');
  }

  if (
    namedIsland
    || islandPlace
    || (
      /离岛|海岛|跳岛|岛上|岛内|岛屿|渡海登岛/.test(scene)
      && !/半岛/.test(title)
    )
  ) {
    facets.add('island');
  }

  const water = firstRule?.water ?? resolveWater(spot, title, place, scene);

  let light = firstRule?.light ?? '';

  if (!light && facets.has('station')) {
    light = '提前核对列车时刻，在开放候车区选择侧光，给海面与列车保留足够空间。';
  } else if (!light && facets.has('cape')) {
    light = '上午或午后用侧光观察岩壁，晴天接近正午时更容易看到海水的颜色。';
  } else if (!light && facets.has('island')) {
    light = '上午看海水和浅滩，日落前转向西侧海岸。先安排回港时间。';
  } else if (!light && facets.has('rail')) {
    light = '日落前后可拍列车和桥梁剪影，白天从岸上的公共观景区看海。';
  } else if (!light && /日本海/.test(water)) {
    light = '西向海岸适合在日落前后看光带，白天则可观察海水与礁石的层次。';
  } else if (!light && /鄂霍次克/.test(water)) {
    light = '清晨观察水平线，午后从高处看海岸曲线。云量较大时可拍近处浪花。';
  } else if (!light && /濑户内海/.test(water)) {
    light = '清晨或傍晚的斜光能分出岛群远近，日落后还可看港口亮灯。';
  } else if (!light && /津轻海峡/.test(water)) {
    light = '能见度高的上午适合远眺海峡，傍晚适合拍船舶和港口灯光。';
  } else if (!light) {
    light = '先看海岸朝向，东向适合日出，西向适合黄昏。晴天午间可观察海水颜色。';
  }

  return {
    water,
    facets: Array.from(facets),
    light,
    caution: firstRule?.caution ?? '',
  };
}

const CAMPUS_RULES: readonly CampusRule[] = [
  {
    match: /东京大学|东京大(?:学)?本乡|东大本乡|东大赤门|安田讲堂|安田讲堂前|本乡キャンパス|本乡校区|三四郎池|赤门(?:$|\|)|赤門|utokyo|tokyouniversity|universityoftokyo|yasudaauditorium|akamon|hongocampus/,
    exclude: /驹场|驹場|柏校区|柏キャンパス|komaba|kashiwacampus/,
    school: '东京大学 · 本乡',
    walk: '赤门外观 → 正门 → 银杏大道 → 安田讲堂 → 三四郎池。',
    admission: '把赤门安排为校外观赏点。校内沿当天允许公众通行的道路散步，讲堂与教学楼不作常规入内安排。',
  },
  {
    match: /京都大学|(?:^|\||[^东])京大(?:学|综合|綜合|总合|博物馆|时计台|校园|正门|本部|吉田|总长|咖喱|$|\|)|百周年时计台|百周年纪念时计台|百万遍|总长咖喱|总长カレー|吉田キャンパス|吉田校区|kyotouniversity|kyotouniv|kyodai|hyakumanben|yoshidacampus/,
    exclude: /宇治校区|宇治キャンパス|桂校区|桂キャンパス|ujicampus|katsuracampus/,
    school: '京都大学 · 吉田',
    walk: '百万遍路口 → 京都大学综合博物馆 → 正门 → 百周年时计台，午餐可顺路找总长咖喱。',
    admission: '沿允许通行的室外道路看校园建筑。博物馆另查门票与休馆日，总长咖喱按餐厅当天营业和供应情况安排。',
  },
  {
    match: /北海道大学|(?:^|\||[^东北])北大(?:札幌|总合|综合|博物馆|正门|白杨|校园|银杏|ポプラ|$|\|)|白杨林荫道|白杨树大道|白杨并木|ポプラ并木|イチョウ并木|北海道大(?:学)?札幌|hokkaidouniversity|hokkaidouniv|hokudai|sapporocampus|poplaravenue/,
    exclude: /函馆校区|函馆キャンパス|hakodatecampus/,
    school: '北海道大学 · 札幌',
    walk: '札幌站北口 → 正门 → 中央草坪 → 北海道大学综合博物馆 → 白杨林荫道南端。',
    admission: '公共步道和综合博物馆常设展示适合安排免费参观。白杨林按现场开放范围观赏，冬季绕开积雪封闭路段。',
  },
  {
    match: /早稻田大学|早稻田校园|早稻田校区|早稻田(?:$|\|)|早大(?:本部|校园|校区|博物馆|$|\|)|大隈讲堂|大隈庭园|坪内博士|会津八一|户山キャンパス|waseda|okumaauditorium/,
    exclude: /所泽校区|所泽キャンパス|tokorozawacampus/,
    school: '早稻田大学',
    walk: '大隈讲堂外观 → 早稻田校园主路 → 会津八一纪念博物馆 → 坪内博士纪念演剧博物馆。',
    admission: '校园散步以开放道路为主，两座校内博物馆可优先查免费展览与校历。考试和校庆期间留意临时限制。',
  },
  {
    match: /庆应义塾|慶應義塾|慶応義塾|三田キャンパス|三田校区|keio(?:university|univ|campus)/,
    school: '庆应义塾大学',
    walk: '从校门确认当天开放区域，沿主路看近代校舍与图书馆外观，再返回公共交通站。',
    admission: '室外参观遵守校园公告，图书馆阅览区与教学空间需要单独确认入内资格。',
  },
  {
    match: /同志社大学|今出川キャンパス|今出川校区|doshisha/,
    school: '同志社大学',
    walk: '从今出川一带进入开放校区，沿公共道路看红砖校舍和礼拜堂外观，再接京都御苑。',
    admission: '校园建筑以外观为主。讲座、礼拜与考试期间尊重校方的访客安排。',
  },
];

const GENERAL_CAMPUS: CampusGuide = {
  school: '大学校园',
  walk: '校门导览图 → 对外开放的主路 → 标志建筑外观 → 校园公共绿地，按现场指引返回车站。',
  admission: '先确认校外访客政策。公共道路可优先安排，教室、研究楼、食堂和图书馆分别遵守入内规定。',
};

const CAMPUS_WORDS = /大学(?!芋|いも|薯|站前商店)|学院大学|大学校|大学本部|校园巡礼|校园散步|校园建筑|大学校园|校区|キャンパス|university|univcampus|collegecampus|campus/;

function findCampusGuide(
  spot: Spot,
  title: string,
  place: string,
  scene: string,
): CampusGuide | null {
  const direct = CAMPUS_RULES.find((rule) => (
    rule.match.test(title) && !rule.exclude?.test(title)
  ));

  if (direct) return direct;

  const campusId = /(?:^|[-_.])(?:campus|university|univ|college|kyodai|hokudai|utokyo|waseda)(?:[-_.]|$)/i.test(spot.id);

  const landmark = /校门|时计台|讲堂|校舍|校史馆|综合博物馆|总合博物馆|白杨林|银杏大道|百周年|学生食堂|学食|校园|カフェテリア/.test(title);

  const sceneOnCampus = /大学校内|大学校园|大学本部|大学校区|校园内|校内参观|キャンパス内|大学构内|大学構内/.test(scene);

  if (!CAMPUS_WORDS.test(title) && !campusId && !sceneOnCampus && !landmark) {
    return null;
  }

  if (landmark || sceneOnCampus || campusId) {
    const contextual = CAMPUS_RULES.find((rule) => (
      rule.match.test(scene) && !rule.exclude?.test(`${title}|${scene}`)
    ));
    if (contextual) return contextual;

    if (/京都市|左京区|京都府/.test(place) && /时计台|百周年|百万遍|总长咖喱/.test(title)) {
      return CAMPUS_RULES.find((rule) => rule.school.includes('京都大学')) ?? GENERAL_CAMPUS;
    }

    if (/札幌/.test(place) && /白杨|ポプラ|大学综合博物馆|大学总合博物馆/.test(title)) {
      return CAMPUS_RULES.find((rule) => rule.school.includes('北海道大学')) ?? GENERAL_CAMPUS;
    }
  }

  if (
    CAMPUS_WORDS.test(title)
    || campusId
    || sceneOnCampus
    || /大学校园|校园巡礼|大学参观/.test(scene)
  ) {
    return GENERAL_CAMPUS;
  }

  return null;
}

const AQUARIUM_RULES: readonly AquariumRule[] = [
  {
    match: /海游馆|大阪海游|かいゆうかん|kaiyukan|osakaaquarium/,
    stars: '鲸鲨、鳐鱼与环太平洋大水槽',
    pairing: '从大阪港站步行到天保山，海游馆和天保山摩天轮可排在同一段行程。',
    shelter: '主体展线在室内。下雨时先看大水槽，再按海风和能见度决定是否坐摩天轮。',
  },
  {
    match: /新江[之ノの]?岛水族馆|江[之ノの]?岛水族馆|えのすい|enosui|enoshimaaquarium|newenoshima/,
    stars: '相模湾沙丁鱼群、水母与海洋哺乳动物',
    pairing: '片濑江之岛站 → 水族馆 → 片濑海岸，可与江之电和湘南取景地串游。',
    shelter: '把相模湾大水槽和水母展区留给雨天，海岸、岩屋和户外表演视风浪调整。',
  },
  {
    match: /名古屋港水族馆|名古屋水族馆|なごやこう水族馆|nagoyaaquarium|nagoyapublicaquarium|portofnagoya/,
    stars: '白鲸、企鹅与海豚',
    pairing: '名古屋港站出发，把水族馆与港区步道、花园码头放在同一条线路。',
    shelter: '北馆和南馆可以分段参观。大雨时优先室内展示，再看当天表演场次与开放区域。',
  },
  {
    match: /墨田水族馆|隅田水族馆|すみだ水族馆|sumidaaquarium|sumidasuizokukan/,
    stars: '麦哲伦企鹅、花园鳗与水母',
    pairing: '与东京晴空塔、押上和浅草方向取景地联动，水族馆就在晴空街道商业设施内。',
    shelter: '阴雨或低云遮挡塔顶视野时，先在馆内看企鹅与水母，再决定是否登塔。',
  },
  {
    match: /阳光水族馆|池袋水族馆|サンシャイン水族馆|sunshineaquarium|sunshinecityaquarium/,
    stars: '企鹅、水母与热带鱼群',
    pairing: '池袋站 → Animate 池袋总店 → Sunshine City，适合与乙女路及动漫商店合并。',
    shelter: '主馆适合雨天漫游。屋顶企鹅展示位于户外区域，强风降雨时查看开放公告。',
  },
  {
    match: /小樽水族馆|おたる水族馆|otaruaquarium|otarus uizokukan|otarus uizoku/,
    stars: '海豹、海狮、企鹅与北方海域鱼类',
    pairing: '可从小樽站搭巴士前往祝津，天气允许时接日和山灯塔和小樽港。',
    shelter: '冬季以本馆室内展示为主。海兽公园及户外活动存在季节限制，雪天先核对巴士。',
  },
  {
    match: /美丽海水族馆|美麗海水族馆|美ら海水族馆|冲绳美丽海|沖縄美ら海|churaumi/,
    stars: '鲸鲨、鬼蝠魟与黑潮大水槽',
    pairing: '海洋博公园内步行串联水族馆和海滨展望区，晴天再去备濑福木林道。',
    shelter: '以黑潮之海和室内珊瑚展区为主。台风期间优先核对闭馆及交通公告。',
  },
  {
    match: /京都水族馆|kyotoaquarium/,
    stars: '日本大鲵、水母与企鹅',
    pairing: '从梅小路京都西站出发，水族馆、梅小路公园和京都铁道博物馆可以连走。',
    shelter: '雨天优先室内水槽与水母展区，户外通道留出步行和收伞时间。',
  },
  {
    match: /神户须磨|神户須磨|须磨海洋世界|須磨シーワールド|kobesumaseaworld|sumaaquarium/,
    stars: '虎鲸、海豚与濑户内海生物',
    pairing: '可从须磨海滨公园一带安排水族馆和海滨散步，再搭车回神户市区。',
    shelter: '先浏览室内展示，按降雨与风力决定是否参加户外场次，现场核对表演时间。',
  },
  {
    match: /八景岛|シーパラダイス|hakkeijima|seaparadise/,
    stars: '海豚、企鹅与大型鱼群',
    pairing: '海滨线沿岸可与横滨港区串联，岛上不同场馆之间留出步行时间。',
    shelter: '优先选择室内馆舍。跨馆和进出岛需要户外步行，风雨大时核对开放范围。',
  },
  {
    match: /海之中道海洋世界|マリンワールド海の中道|marineworlduminonakamichi/,
    stars: '九州近海鱼群、海豚与海狮',
    pairing: '与海之中道海滨公园、博多湾沿岸组成福冈近郊一日线路。',
    shelter: '大部分水槽可以在室内观赏。遇强风时优先铁路交通，另查渡船运行状态。',
  },
  {
    match: /品川水族馆|しながわ水族馆|shinagawaaquarium/,
    stars: '东京湾鱼类、海底隧道与海豚',
    pairing: '从大森海岸一带步行入馆，天气转好后可接品川区民公园。',
    shelter: '以室内隧道水槽和东京湾展示为主，户外场次按当天公告安排。',
  },
  {
    match: /アクアパーク品川|aquaparkshinagawa|maxellaquapark/,
    stars: '水母、热带鱼与海豚',
    pairing: '品川站高轮口附近，可与车站周边商店和东京南部线路联动。',
    shelter: '以室内光影展区和水槽为核心，适合雨天或长距离换乘之间停留。',
  },
  {
    match: /加茂水族馆|クラゲドリーム馆|kamoaquarium/,
    stars: '多种水母与大型水母水槽',
    pairing: '从鹤冈方向到海岸，可把水母展示与日本海日落安排在同一天。',
    shelter: '室内水母展示适合雨雪天，沿海巴士和返程班次需提前确认。',
  },
];

const AQUARIUM_WORDS = /水族馆|水族园|水族馆舍|海生馆|海洋馆|海洋生物馆|海洋生物博物馆|海洋世界|海洋公园水族|海游馆|水族展示|海豚馆|海兽馆|すいぞくかん|アクアリウム|アクアパーク|シーワールド|うみの杜|うみたまご|海きらら|海響馆|海响馆|サケのふるさと|aquarium|suizokukan|suizokuen|marinemuseum|seaworld/;

function findAquariumGuide(
  spot: Spot,
  title: string,
  scene: string,
): AquariumGuide | null {
  const direct = AQUARIUM_RULES.find((rule) => rule.match.test(title));
  if (direct) return direct;

  const aquariumId = /(?:^|[-_.])(?:aquarium|aquaria|suizokukan|suizokuen|oceanarium)(?:[-_.]|$)/i.test(spot.id);
  const onSite = /水族馆内|水族园内|水族馆大水槽|海洋馆内|水族馆主馆|水族馆展区|馆内水母|馆内企鹅|水族馆巡礼/.test(scene);

  if (!AQUARIUM_WORDS.test(title) && !aquariumId && !onSite) {
    return null;
  }

  const contextual = AQUARIUM_RULES.find((rule) => rule.match.test(scene));
  if (contextual && onSite) return contextual;

  const animals = uniqueStrings(
    searchable(spot.animeScene, spot.tips, spot.bestTime)
      .match(/鲸鲨|虎鲸|白鲸|海豚|企鹅|水母|海豹|海狮|海獭|海獺|花园鳗|鳐鱼|鲨鱼|沙丁鱼|珊瑚|热带鱼|日本大鲵|海龟|海马|海牛|曼波鱼/g)
      ?? [],
  );

  return {
    stars: animals.length > 0
      ? animals.join('、')
      : '入馆先查看物种导览和当天饲育解说，按喂食场次安排重点水槽。',
    pairing: spot.works.length > 0
      ? `可接续《${spot.works[0]?.titleZh ?? spot.nameZh}》的周边取景地，按馆内场次确定离馆时间。`
      : `从${spot.city || spot.prefecture}的公共交通站出发，将馆内参观与附近的城市散步连在一起。`,
    shelter: '雨雪天优先室内水槽、常设展和饲育解说。户外区域、表演及返程交通以当日公告为准。',
  };
}

const CULTURE_RULES: readonly CultureRule[] = [
  {
    match: /东京晴空塔|东京天空树|东京天空樹|东京天空塔|晴空塔|スカイツリー|skytree/,
    facet: 'landmark',
    recommendation: '先查云底高度与能见度，晴天可选日落前登塔。低云时改在晴空街道和墨田水族馆停留。',
  },
  {
    match: /shibuyasky|涩谷sky|涩谷天空|涩谷展望|涩谷スクランブルスクエア|shibuyascramble/,
    facet: 'landmark',
    recommendation: '日落时段先确认预约余量。屋顶有随身物品与风雨限制，可把室内展望区留作天气备选。',
  },
  {
    match: /浅草寺|浅草雷门|雷门|仲见世|sensoji|kaminarimon/,
    facet: 'landmark',
    recommendation: '清晨从雷门走到本堂，商店营业后再回仲见世通。参拜通道保持畅通，拍摄留意现场标志。',
  },
  {
    match: /清水寺|清水の舞台|清水舞台|kiyomizudera|kiyomizutemple/,
    facet: 'landmark',
    recommendation: '早到清水坂，再接三年坂和二年坂。雨天石阶湿滑，夜间特别参观单独查询开放日。',
  },
  {
    match: /伏见稻荷|千本鸟居|千本鳥居|fushimiinari|senbontorii/,
    facet: 'landmark',
    recommendation: '从楼门经过本殿进入千本鸟居。时间有限可在奥社奉拜所附近折返，登山另留体力和饮水。',
  },
  {
    match: /金阁寺|鹿苑寺|kinkakuji|goldenpavilion/,
    facet: 'landmark',
    recommendation: '优先到镜湖池一侧观赏倒影，按单向参观路线前进。雨后和雪天留意步道防滑。',
  },
  {
    match: /大阪城|大阪城公园|大坂城|osakacastle|osakajo/,
    facet: 'landmark',
    recommendation: '公园散步和天守阁分开计时。先沿护城河看城墙，再按排队情况决定是否入馆。',
  },
  {
    match: /东京铁塔|东京塔|东京タワー|tokyotower/,
    facet: 'landmark',
    recommendation: '芝公园适合看塔身全景，黄昏可接增上寺外观与亮灯时刻。展望台另查门票和开放时间。',
  },
  {
    match: /秋叶原|アキバ|akihabara|akiba(?:records|figure|shop|vinyl)/,
    facet: 'records',
    recommendation: '先按唱片、手办和中古商品分区。购买黑胶时检查盘面、内页与侧标，手办留意封条和配件。',
  },
  {
    match: /アニメイト|安利美特|animate(?:ikebukuro|shop|flagship|tokyo|$|\|)|池袋animate|池袋乙女路|乙女ロード|otomeroad/,
    facet: 'records',
    recommendation: '先看楼层导览和活动入场规则，再按作品找商品。池袋店可与乙女路、Sunshine City 串游。',
  },
  {
    match: /代官山茑屋|代官山t(?:site|サイト)|代官山书店|daikanyamatsutaya|daikanyamatsite/,
    facet: 'books',
    recommendation: '从代官山站步行到 T-SITE，分别浏览建筑、摄影和文学书架。书页与店内陈列拍摄先问店员。',
  },
  {
    match: /银座伊东屋|银座伊藤屋|伊东屋|itoya|伊東屋/,
    facet: 'books',
    recommendation: '先看纸品、笔具与手帐所在楼层，再到试写区比较笔尖。大型纸张和墨水注意返程收纳。',
  },
  {
    match: /上野博物馆|东京国立博物馆|国立科学博物馆|国立西洋美术馆|东京都美术馆|上野の森美术馆|东京文化会馆|uenomuseum|tokyonationalmuseum|kahaku|nmwa/,
    facet: 'museum',
    recommendation: '以一座馆的常设展为核心，再选一场特展。各馆休馆日可能不同，留出上野公园内步行时间。',
  },
  {
    match: /地中美术馆|直岛地中|chichuartmuseum|chichumuseum/,
    facet: 'museum',
    recommendation: '先确定预约入场时间，再反推宫浦港船班与岛内接驳。馆内摄影和随身物品遵守现场规定。',
  },
  {
    match: /神保町|神田古书|jimbocho|jinbocho/,
    facet: 'books',
    recommendation: '按文学、艺术和古籍分街区浏览，独立古书店的营业日各异，购书时注意书况与重量。',
  },
  {
    match: /茑屋书店|茑屋书房|tsutaya|纪伊国屋|紀伊國屋|kinokuniya|丸善书店|丸善ジュンク堂|ジュンク堂|junkudo/,
    facet: 'books',
    recommendation: '先用店内检索确定楼层和库存，再顺路浏览地方出版物、杂志与纸品。',
  },
  {
    match: /diskunion|ディスクユニオン|towerrecords|タワーレコード|hmvrecord|recofan|唱片行|黑胶唱片|黑胶店|レコード店/,
    facet: 'records',
    recommendation: '中古唱片先核对版本、盘面等级和附件。试听与拍照按店规进行，另留时间整理防折包装。',
  },
];

const LANDMARK_WORDS = /经典地标|历史地标|城市地标|名胜古迹|世界遗产|世界遺产|重要文化财|重要文化財|神社|神宫|神宮|大社|稻荷社|鸟居|寺院|寺庙|寺庙群|天守阁|城迹|城跡|城址|城郭|城堡|皇居|御所|离宫|離宮|古城|雷门|展望塔|展望台|展望室|电视塔|铁塔|纪念塔|钟楼|钟塔|时计台|历史街区|历史建筑|传统街区|灯笼街|五重塔|楼门|庭园|寺(?:$|\||境内|本堂|参道|山门|庭园|公园)|城(?:$|\||公园|天守|本丸|遗址)|landmark|castle|shrine|temple|pagoda|observationdeck|observatory|palace/;

const BOOK_WORDS = /书店|书屋|书房|书局|古书|古本屋|古本市|藏书|图书馆|绘本馆|文具|文房具|文具屋|文具店|纸品店|纸店|和纸店|手帐店|钢笔店|书籍|本屋|蔵书|茑屋|伊东屋|loft文具|ロフト文具|世界堂|鸠居堂|鳩居堂|丸善|纪伊国屋|キノクニヤ|bookstore|bookshop|bookseller|stationery|stationaryshop|tsutaya|kinokuniya|itoya|library/;

const RECORD_WORDS = /黑胶|唱片|唱碟|音像店|中古碟|手办|模型店|动漫店|动漫周边|动漫商店|动漫街|漫画店|中古玩具|角色商品|周边店|二次元|同人店|同人志|扭蛋|扭蛋店|胶囊玩具|游戏中心|游戏厅|乐器店|音乐商店|アニメイト|アニメショップ|フィギュア|レコード|ディスクユニオン|まんだらけ|駿河屋|骏河屋|らしんばん|タワーレコード|ゲーマーズ|メロンブックス|ガシャポン|ガチャガチャ|ガチャポン|vinyl|recordstore|recordshop|towerrecords|diskunion|animegoods|animeshop|animateikebukuro|figurestore|mandarake|surugaya|otakushop|gamersshop/;

const MUSEUM_WORDS = /博物馆|美术馆|科学馆|纪念馆|资料馆|艺术馆|文学馆|历史馆|展示馆|文化馆|民俗馆|民艺馆|工艺馆|宝物馆|铁道馆|现代艺术|画廊|艺术中心|美术展|写真展|展览馆|展览中心|天文馆|ミュージアム|ギャラリー|アートセンター|museum|artgallery|artcentre|artcenter|gallery|planetarium/;

const GENERAL_CULTURE_TIPS: Record<CultureFacet, string> = {
  landmark: '先确认参观入口、最后入场时间与摄影限制，热门地标可把外观散步安排在开门前后。',
  books: '书店与文具店适合留一段自由浏览时间。确认库存、楼层和营业日，再安排附近咖啡店。',
  records: '进店先查楼层和作品分区，中古商品核对品相与配件。购买前留意店内拍摄规定。',
  museum: '优先确定常设展与特展的入场方式，核对休馆日和最后入场时间，馆内拍摄以展厅标志为准。',
};

function findCultureGuide(
  spot: Spot,
  title: string,
  scene: string,
  isAquarium: boolean,
): CultureGuide | null {
  const facets = new Set<CultureFacet>();
  const matches = CULTURE_RULES.filter((rule) => rule.match.test(title));

  for (const rule of matches) facets.add(rule.facet);

  if (LANDMARK_WORDS.test(title)) facets.add('landmark');
  if (BOOK_WORDS.test(title)) facets.add('books');
  if (RECORD_WORDS.test(title)) facets.add('records');
  if (MUSEUM_WORDS.test(title) && !isAquarium) facets.add('museum');

  if (/上野公园|上野恩赐公园|上野恩賜公园/.test(title) && MUSEUM_WORDS.test(scene)) {
    facets.add('museum');
  }

  if (/池袋|秋叶原|中野百老汇|中野ブロードウェイ/.test(title) && RECORD_WORDS.test(scene)) {
    facets.add('records');
  }

  if (/银座|代官山|神保町/.test(title) && BOOK_WORDS.test(scene)) {
    facets.add('books');
  }

  if (/(?:^|[-_.])(?:culture|landmark|heritage|historic)(?:[-_.]|$)/i.test(spot.id) && facets.size === 0) {
    facets.add('landmark');
  }

  if (/(?:^|[-_.])(?:books|bookstore|stationery)(?:[-_.]|$)/i.test(spot.id)) {
    facets.add('books');
  }

  if (/(?:^|[-_.])(?:vinyl|records|figures|animegoods)(?:[-_.]|$)/i.test(spot.id)) {
    facets.add('records');
  }

  if (/(?:^|[-_.])(?:museum|gallery)(?:[-_.]|$)/i.test(spot.id) && !isAquarium) {
    facets.add('museum');
  }

  const list = Array.from(facets);
  const primary = list[0];

  if (!primary) return null;

  return {
    facets: list,
    recommendation: matches[0]?.recommendation ?? GENERAL_CULTURE_TIPS[primary],
  };
}

function buildGalleryIndex(allPois: Spot[]): GalleryIndex {
  const index: GalleryIndex = {
    ocean: [],
    campus: [],
    aquarium: [],
    culture: [],
  };

  for (const spot of allPois) {
    const title = searchable(spot.nameZh, spot.nameJa, spot.id);
    const place = searchable(spot.prefecture, spot.city);
    const scene = searchable(
      spot.animeScene,
      spot.suzuranMeta?.motif,
      spot.suzuranMeta?.chapter,
    );

    const aquarium = findAquariumGuide(spot, title, scene);
    const campus = findCampusGuide(spot, title, place, scene);
    const ocean = findOceanGuide(spot, title, place, scene, aquarium !== null);
    const culture = findCultureGuide(spot, title, scene, aquarium !== null);

    if (!ocean && !campus && !aquarium && !culture) continue;

    const workText = spot.works
      .map((work) => searchable(work.titleZh, work.titleJa, work.workId))
      .join('|');

    const facetText = [
      ...(ocean?.facets ?? []),
      ...(culture?.facets ?? []),
    ].map((facet) => FACET_NAMES[facet]);

    const entry: SpotIndex = {
      spot,
      ocean,
      campus,
      aquarium,
      culture,
      searchText: [
        title,
        place,
        scene,
        workText,
        searchable(
          REGION_META[spot.region].nameZh,
          REGION_META[spot.region].nameJa,
          spot.access,
          spot.tips,
          spot.bestTime,
          spot.suzuranMeta?.storyDate,
          ocean?.water,
          campus?.school,
          campus?.walk,
          aquarium?.stars,
          aquarium?.pairing,
          ...facetText,
        ),
      ].join('|'),
    };

    if (ocean) index.ocean.push(entry);
    if (campus) index.campus.push(entry);
    if (aquarium) index.aquarium.push(entry);
    if (culture) index.culture.push(entry);
  }

  return index;
}

function matchesFacet(
  entry: SpotIndex,
  tab: GalleryTab,
  facet: Facet | 'all',
): boolean {
  if (facet === 'all') return true;

  if (tab === 'ocean') {
    return Boolean(entry.ocean?.facets.some((item) => item === facet));
  }

  if (tab === 'culture') {
    return Boolean(entry.culture?.facets.some((item) => item === facet));
  }

  return true;
}

function geographicDistanceKm(first: Spot, second: Spot): number {
  const radians = Math.PI / 180;
  const latitudeDelta = (second.lat - first.lat) * radians;
  const longitudeDelta = (second.lng - first.lng) * radians;

  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(first.lat * radians)
      * Math.cos(second.lat * radians)
      * Math.sin(longitudeDelta / 2) ** 2;

  return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

function validCoordinates(spot: Spot): boolean {
  return Number.isFinite(spot.lat)
    && Number.isFinite(spot.lng)
    && Math.abs(spot.lat) <= 90
    && Math.abs(spot.lng) <= 180
    && (spot.lat !== 0 || spot.lng !== 0);
}

function buildAquariumPairings(
  aquariums: SpotIndex[],
  allPois: Spot[],
): Map<string, NearbySpot> {
  const result = new Map<string, NearbySpot>();

  const candidates = allPois.filter((spot) => (
    validCoordinates(spot)
    && (
      spot.works.length > 0
      || spot.category === 'pilgrimage'
      || spot.category === 'suzuran'
      || Boolean(spot.secondaryCategories?.includes('pilgrimage'))
    )
  ));

  const aquariumIds = new Set(aquariums.map((entry) => entry.spot.id));

  for (const entry of aquariums) {
    const aquarium = entry.spot;

    if (!validCoordinates(aquarium)) continue;

    const workIds = new Set(aquarium.works.map((work) => work.workId));
    let best: NearbySpot | undefined;

    for (const candidate of candidates) {
      if (
        candidate.id === aquarium.id
        || aquariumIds.has(candidate.id)
        || candidate.region !== aquarium.region
        || Math.abs(candidate.lat - aquarium.lat) > 0.09
        || Math.abs(candidate.lng - aquarium.lng) > 0.14
      ) {
        continue;
      }

      const distanceKm = geographicDistanceKm(aquarium, candidate);
      const sharedWork = candidate.works.some((work) => workIds.has(work.workId));

      if (distanceKm > (sharedWork ? 8 : 4)) continue;

      if (
        !best
        || (sharedWork && !best.sharedWork)
        || (sharedWork === best.sharedWork && distanceKm < best.distanceKm)
      ) {
        best = { spot: candidate, distanceKm, sharedWork };
      }
    }

    if (best) result.set(aquarium.id, best);
  }

  return result;
}

function oceanWarning(
  guide: OceanGuide,
  spot: Spot,
  season: Season,
): string {
  const notes: string[] = [];
  const north = spot.region === 'hokkaido'
    || spot.region === 'tohoku'
    || /日本海|津轻海峡|鄂霍次克/.test(guide.water);

  if (guide.caution) {
    notes.push(guide.caution);
  } else if (guide.facets.includes('island')) {
    notes.push('先查渡轮运行与末班船。海况恶化时提前回港，避免滞留。');
  } else if (guide.facets.includes('cape')) {
    notes.push('强风和涌浪会影响岬角步道，远离崖缘及湿滑礁石。');
  } else if (guide.facets.includes('station') || guide.facets.includes('rail')) {
    notes.push('海风可能影响列车运行。站在安全线内，只从公共通道取景。');
  } else {
    notes.push('出发前查看风浪和潮汐，浪高时远离海堤、礁石与防波堤。');
  }

  if (season === 'winter') {
    notes.push(
      north
        ? '冬季防阵风、路面结冰和吹雪。'
        : '冬季临海体感偏冷，日落前准备好防风外层。',
    );
  } else {
    notes.push('夏季留意台风、雷雨和远处传来的长涌浪。');
  }

  if (spot.nightViewMeta?.windWarning.trim()) {
    notes.push(spot.nightViewMeta.windWarning.trim());
  }

  return uniqueStrings(notes).join(' ');
}

function googleMapsLink(spot: Spot): string {
  const original = spot.googleMapsUrl.trim();

  if (/^https?:\/\/[^\s]+$/i.test(original)) {
    return original;
  }

  const query = validCoordinates(spot)
    ? `${spot.lat},${spot.lng}`
    : `${spot.prefecture} ${spot.city} ${spot.nameJa || spot.nameZh}`;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function seaSearchLink(spot: Spot, guide: OceanGuide): string {
  const place = (spot.nameJa || spot.nameZh)
    .replace(/[「」『』"“”]/g, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .trim();

  const terms = ['海況', '波浪', '高波', '強風', '波', '天気'];

  if (guide.facets.includes('island')) terms.push('欠航', '運航');
  if (guide.facets.includes('cape')) terms.push('通行止め', '閉鎖');
  if (guide.facets.includes('rail') || guide.facets.includes('station')) {
    terms.push('運休', '遅延');
  }

  const query = `${place || spot.city} (${terms.join(' OR ')}) lang:ja`;

  return `https://x.com/search?q=${encodeURIComponent(query)}&src=typed_query&f=live`;
}

function currentJapanHour(): number {
  return (new Date().getUTCHours() + 9) % 24;
}

function isJapanNight(hour: number, season: Season): boolean {
  return season === 'winter'
    ? hour < 7 || hour >= 17
    : hour < 5 || hour >= 19;
}

function useJapanHour(): number {
  const [hour, setHour] = React.useState(currentJapanHour);

  React.useEffect(() => {
    const refresh = () => setHour(currentJapanHour());
    const timer = window.setInterval(refresh, 60_000);

    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return hour;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} 分钟`;

  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  return remainder > 0
    ? `${hours} 小时 ${remainder} 分`
    : `${hours} 小时`;
}

function formatStampTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

const ICON_PATHS = {
  ocean: 'M2 7c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 12c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2',
  campus: 'M3 9 12 3l9 6H3ZM5 10v8m5-8v8m4-8v8m5-8v8M3 19h18M2 22h20M12 3V1',
  aquarium: 'M3 12c4-6 10-7 15-2l4-4v12l-4-4c-5 5-11 4-15-2ZM8 10.5h.01M12 7.5l-1-3 5 3M12 16.5l-1 3 5-3',
  culture: 'M3 5c3-1 6-.5 9 2 3-2.5 6-3 9-2v15c-3-1-6-.5-9 2-3-2.5-6-3-9-2V5ZM12 7v15M6 9h3m6 0h3M6 13h3m6 0h3',
  close: 'M5 5l14 14M19 5 5 19',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15.5 15.5 21 21',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  check: 'm4 12 5 5L20 6',
  plus: 'M12 5v14M5 12h14',
  arrow: 'M5 19 19 5M6 5h13v13',
  chevron: 'm6 9 6 6 6-6',
  up: 'M12 20V4m-7 7 7-7 7 7',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon: 'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  stamp: 'M5 16h14l1 4H4l1-4ZM7 16v-3c0-2 3-2 3-4 0-1-1-2-1-3a3 3 0 1 1 6 0c0 1-1 2-1 3 0 2 3 2 3 4v3M5 22h14',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6ZM9 3v15m6-12v15',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 8l-3 5-5 3 3-5 5-3ZM12 1v2m0 18v2',
  snow: 'M12 2v20M3.5 7l17 10M3.5 17l17-10M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M7 19l1-4-4-1M17 5l-1 4 4 1',
  wind: 'M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h5a3 3 0 1 1-3 3',
  route: 'M6 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM18 22a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM6 8v2a2 2 0 0 0 2 2h8a2 2 0 0 1 2 2v2',
  ticket: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4V5ZM15 5v3m0 3v2m0 3v3',
  rain: 'M6 15a4 4 0 0 1-.5-8 6.5 6.5 0 0 1 12.4 1A3.5 3.5 0 0 1 18 15M8 17l-1 3m5-3-1 4m5-4-1 3',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9L12 3Z',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v6M12 7h.01',
  filter: 'M3 5h18M6 12h12M9 19h6',
  building: 'M4 21h16M6 21V4h12v17M9 8h2m2 0h2m-6 4h2m2 0h2m-5 9v-5h4v5',
} as const;

type IconName = keyof typeof ICON_PATHS;

function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

interface SeaPalette {
  sky: string;
  horizon: string;
  far: string;
  mountain: string;
  waterTop: string;
  waterBottom: string;
  swell: string;
  wave: string;
  foreground: string;
  foam: string;
  rock: string;
  rockLight: string;
  tower: string;
  accent: string;
  sun: string;
  glow: string;
}

const SEA_PALETTES: Record<Season, Record<'day' | 'night', SeaPalette>> = {
  winter: {
    day: {
      sky: '#759cbe',
      horizon: '#e3edf0',
      far: '#9caec7',
      mountain: '#627e9e',
      waterTop: '#597fa3',
      waterBottom: '#213e68',
      swell: '#42698f',
      wave: '#34547e',
      foreground: '#1e3963',
      foam: '#f2f9ff',
      rock: '#223b55',
      rockLight: '#49647c',
      tower: '#233e58',
      accent: '#ab5352',
      sun: '#fff3d4',
      glow: '#fff4d4',
    },
    night: {
      sky: '#101d3b',
      horizon: '#536989',
      far: '#42546e',
      mountain: '#283d5b',
      waterTop: '#344e75',
      waterBottom: '#0d1836',
      swell: '#263f67',
      wave: '#1a3157',
      foreground: '#0d1d3c',
      foam: '#b9d7ed',
      rock: '#0b182b',
      rockLight: '#253954',
      tower: '#0c1c30',
      accent: '#774349',
      sun: '#f6efd8',
      glow: '#ffdf9d',
    },
  },
  summer: {
    day: {
      sky: '#65c8d8',
      horizon: '#f6eecb',
      far: '#78b8b9',
      mountain: '#397e88',
      waterTop: '#2bc1cb',
      waterBottom: '#006c91',
      swell: '#17a4b9',
      wave: '#058ba8',
      foreground: '#006987',
      foam: '#e0fff5',
      rock: '#164651',
      rockLight: '#357782',
      tower: '#173b49',
      accent: '#b95d46',
      sun: '#fff1ae',
      glow: '#fff2b8',
    },
    night: {
      sky: '#0b2940',
      horizon: '#367c8a',
      far: '#286574',
      mountain: '#164852',
      waterTop: '#1c8798',
      waterBottom: '#073e5d',
      swell: '#11677e',
      wave: '#0b536e',
      foreground: '#07374e',
      foam: '#9be6e3',
      rock: '#092732',
      rockLight: '#17505b',
      tower: '#082330',
      accent: '#8d4d45',
      sun: '#fff0cd',
      glow: '#ffe1a0',
    },
  },
};

const WAVE_BACK = 'M-120 179Q-84 167-45 179T34 179T113 179T192 179T271 179T350 179T429 179T508 179T587 179T666 179T745 179T824 179T903 179T982 179T1061 179T1140 179T1219 179T1298 179T1377 179T1456 179T1535 179T1614 179V284H-120Z';

const WAVE_MIDDLE = 'M-120 209C-78 190-46 216 0 205S74 191 118 205 195 220 240 205 311 191 358 204 436 221 480 205 555 188 598 204 676 219 720 204 794 189 838 205 915 220 960 204 1034 188 1078 205 1156 221 1200 204 1274 188 1318 205 1396 220 1440 204 1514 188 1558 205 1630 221 1680 204V284H-120Z';

const WAVE_FRONT = 'M-140 235Q-109 216-72 231T0 235Q37 216 74 231T146 235Q183 216 220 231T292 235Q329 216 366 231T438 235Q475 216 512 231T584 235Q621 216 658 231T730 235Q767 216 804 231T876 235Q913 216 950 231T1022 235Q1059 216 1096 231T1168 235Q1205 216 1242 231T1314 235Q1351 216 1388 231T1460 235Q1497 216 1534 231T1606 235V284H-140Z';

function SeaIllustration({
  season,
  night,
}: {
  season: Season;
  night: boolean;
}) {
  const uid = `ocg-sea-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const palette = SEA_PALETTES[season][night ? 'night' : 'day'];
  const winter = season === 'winter';

  const fill = (name: string) => `url(#${uid}-${name})`;

  return (
    <svg
      className="ocg-art"
      viewBox="0 0 1440 260"
      width="1440"
      height="260"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.sky} />
          <stop offset="100%" stopColor={palette.horizon} />
        </linearGradient>

        <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.waterTop} />
          <stop offset="100%" stopColor={palette.waterBottom} />
        </linearGradient>

        <radialGradient id={`${uid}-halo`}>
          <stop offset="0%" stopColor={palette.sun} stopOpacity=".7" />
          <stop offset="40%" stopColor={palette.sun} stopOpacity=".22" />
          <stop offset="100%" stopColor={palette.sun} stopOpacity="0" />
        </radialGradient>

        <linearGradient id={`${uid}-beam`} x1="0" y1=".5" x2="1" y2=".5">
          <stop offset="0%" stopColor={palette.glow} stopOpacity="0" />
          <stop offset="65%" stopColor={palette.glow} stopOpacity=".16" />
          <stop offset="100%" stopColor={palette.glow} stopOpacity=".74" />
        </linearGradient>

        <linearGradient id={`${uid}-reflection`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.sun} stopOpacity=".7" />
          <stop offset="100%" stopColor={palette.sun} stopOpacity=".08" />
        </linearGradient>

        <mask id={`${uid}-moon`}>
          <rect width="1440" height="260" fill="#ffffff" />
          <circle cx="1140" cy="54" r="22" fill="#000000" />
        </mask>

        <path
          id={`${uid}-gull`}
          d="M0 5q7-8 14 0 6-10 15-7"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </defs>

      <rect width="1440" height="161" fill={fill('sky')} />

      {night && (
        <g fill={palette.foam}>
          {Array.from({ length: 58 }, (_, index) => {
            const x = (index * 173 + 29) % 1438;
            const y = (index * 37 + 11) % 117;
            const radius = index % 8 === 0 ? 1.65 : 0.85;

            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r={radius}
                opacity={0.35 + (index % 5) * 0.12}
              />
            );
          })}
          <path d="M1020 28v13m-6.5-6.5h13M1365 86v10m-5-5h10M935 65v8m-4-4h8" stroke={palette.foam} strokeWidth="1.2" opacity=".75" />
        </g>
      )}

      <g className="ocg-celestial">
        <circle
          cx="1125"
          cy="65"
          r={night ? 63 : 83}
          fill={fill('halo')}
        />
        {night ? (
          <circle
            cx="1125"
            cy="65"
            r="23"
            fill={palette.sun}
            mask={fill('moon')}
          />
        ) : (
          <>
            <circle cx="1125" cy="65" r="26" fill={palette.sun} />
            <circle cx="1125" cy="65" r="31" fill="none" stroke={palette.sun} strokeWidth="1.2" opacity=".42" />
          </>
        )}
      </g>

      <g
        className="ocg-clouds"
        fill="none"
        stroke={night ? palette.foam : '#ffffff'}
        strokeLinecap="round"
        opacity={night ? 0.12 : 0.48}
      >
        <path d="M426 60q16-6 36-3 8-12 25-8 10-20 33-8 22 3 26 12 21-3 43 3" strokeWidth="2.4" />
        <path d="M454 65q63-5 109 0m13-2 27-1M760 90q25-5 42-4 11-14 31-8 17-9 33 4l49 3" strokeWidth="1.5" />
        <path d="M862 35q19-4 35-3 14-9 25-6 17-10 36 3 17-2 40 3m-105 6 71-1" strokeWidth="2" />
        <path d="M1161 107q14-5 36-4 20-7 39 0l17 1m66-62 57 2" strokeWidth="1.6" />
      </g>

      <path
        d="M0 139 65 128 108 133 145 113 164 115 201 97 238 109 261 105 288 113 322 92 341 87 383 108 415 95 451 103 474 95 517 115 555 112 593 94 625 101 656 82 673 83 710 112 737 104 781 127 806 113 833 118 868 105 891 110 917 102 946 113 977 109 1011 121 1042 112 1070 130 1092 121 1111 135 1162 129 1197 141 1244 127 1287 140 1324 123 1358 136 1390 115 1440 127V166H0Z"
        fill={palette.far}
        opacity=".8"
      />

      {winter && (
        <g fill={palette.foam} opacity={night ? 0.52 : 0.82}>
          <path d="m287 113 35-21 19-5 42 21-28-9-9 6-11-7-10 5-8-4Z" />
          <path d="m615 100 41-18 17 1 37 29-35-16-5-5-8 6-9-7-17 8Z" />
          <path d="m847 113 21-8 23 5 26-8 29 11-27-4-8 5-15-3-10 4Z" />
        </g>
      )}

      <path
        d="M0 128q45-14 87-6l60-7 36 13 46-3 53 11 43-12 42 2 37-7 42 19 63-5 53 7 33-13 47 2 35-14 33 2 49 19 37 5 21-9 39 5 34-10 45 13 40-7 39 6 36 12 44-3 28 7 72-3 45 9H0Z"
        fill={palette.mountain}
        opacity=".94"
      />

      <path
        d="M935 148q16-8 37-6l15-6 14 2 15-3 20 8 29 5ZM1082 150q10-5 24-5l17-5 30 6 21 4ZM1256 151l43-15 46-6 39-10 56 7v29Z"
        fill={palette.mountain}
      />

      {!night && (
        <g stroke={palette.tower} strokeWidth="2" opacity=".76">
          <use href={`#${uid}-gull`} transform="translate(1010 74) rotate(-5)" />
          <use href={`#${uid}-gull`} transform="translate(1054 58) scale(.72) rotate(4)" />
          <use href={`#${uid}-gull`} transform="translate(980 92) scale(.54)" />
          <use href={`#${uid}-gull`} transform="translate(1213 40) scale(.55) rotate(-8)" />
        </g>
      )}

      <rect y="150" width="1440" height="112" fill={fill('water')} />

      <path
        d="M0 151q100-2 200 0t200 0t200 0t200 0t200 0t200 0t240 0"
        stroke={palette.foam}
        strokeWidth="1.8"
        opacity=".52"
        fill="none"
      />

      <g className="ocg-celestial">
        <path
          d="M1117 152h18l5 4h-29Zm-14 9h45l-4 3h-46Zm-9 7h69l-8 4h-68Zm13 9h43l12 4h-66Zm-25 10h91l-4 4h-81Zm-3 11h45l-9 3h-42Zm56 1h37l10 3h-44Z"
          fill={fill('reflection')}
          opacity=".85"
        />
      </g>

      <g fill="none" stroke={palette.foam} strokeLinecap="round">
        {Array.from({ length: 34 }, (_, index) => {
          const x = (index * 97 + 19) % 1427;
          const y = 154 + (index * 13) % 42;
          const length = 10 + (index * 11) % 50;

          return (
            <path
              key={index}
              d={`M${x} ${y}q${length * 0.42} -2 ${length} 0`}
              strokeWidth={index % 4 === 0 ? 1.5 : 0.8}
              opacity={0.15 + (index % 4) * 0.09}
            />
          );
        })}
      </g>

      <g className="ocg-swell-back">
        <path d={WAVE_BACK} fill={palette.swell} opacity=".9" />
        <path
          d={WAVE_BACK}
          stroke={palette.foam}
          strokeWidth="2.1"
          strokeLinejoin="round"
          fill="none"
          opacity=".64"
        />
      </g>

      <g>
        <path
          d="M1160 194 1174 185 1192 181 1203 169 1218 168 1225 157 1242 154 1252 143 1269 144 1281 137 1302 140 1315 134 1339 137 1354 127 1371 130 1386 119 1400 120 1415 114 1440 120V225H1190Z"
          fill={palette.rock}
        />
        <path
          d="m1190 185 14-14 15-1 8-12 16-2 13-11 10 2-18 13-3 10-14 5-10 17Zm105-39 23-10 20 3 15-9 18 2 17-11 24-3-23 12-8 13-29 4-8 14-23 3Z"
          fill={palette.rockLight}
          opacity=".94"
        />
        <path
          d="m1264 151-17 23-19 11m80-36-11 18-20 8m93-29-24 19-17 4m84-41-13 17-5 18"
          fill="none"
          stroke={palette.foam}
          strokeOpacity=".23"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {winter && (
          <path
            d="m1193 181 10-12 14-1 9-11 17-3 9-11 17 1 13-7 18 3 15-6 24 3 15-10 15 3 17-11 14 1 15-6 25 6v8l-24-7-14 7-14-2-18 12-16-3-13 10-26-3-12 5-19-2-15 7-14-2-7 9-19 4-8 11-15 1-6 7Z"
            fill={palette.foam}
            opacity=".92"
          />
        )}
      </g>

      <g>
        <path d="M1319 141v-30l26-15 28 16v23l-19 4-15 6Z" fill={palette.tower} />
        <path d="m1314 112 31-20 34 20-4 5-30-17-28 17Z" fill={palette.accent} />
        <path d="M1326 117h10v12h-10Zm20 0h11v13h-11Z" fill={night ? palette.glow : palette.horizon} opacity=".88" />
        <path d="M1341 143v-16h9v13Z" fill={palette.rock} />
        <path d="M1370 96V82h7v20" fill={palette.tower} />
        {winter && (
          <path d="m1315 111 30-20 34 21-4 2-30-18-27 18Z" fill={palette.foam} />
        )}
      </g>

      <g>
        {night && (
          <g className="ocg-beacon">
            <path d="M1284 70 913 10 916 125 1284 78Z" fill={fill('beam')} />
            <path d="M1284 70 905 45 910 88 1284 77Z" fill={fill('beam')} opacity=".62" />
          </g>
        )}

        <path d="M1259 152 1271 87h26l11 68Z" fill={palette.tower} />
        <path d="M1266 150 1275 89h12l3 62Z" fill={night ? '#8c9eaa' : '#f3f1e8'} />
        <path d="M1272 108h18l2 15h-23Z" fill={palette.accent} />
        <path d="M1289 90h8l10 62h-12Z" fill={palette.rockLight} opacity=".68" />
        <path d="M1275 152v-14a6 6 0 0 1 12 0v14Z" fill={palette.rock} />
        <path d="M1279 98h4v6h-4Zm-3 29h5v6h-5Z" fill={night ? palette.glow : palette.tower} />
        <path d="M1265 87h38l-4 5h-30Z" fill={palette.tower} />
        <path d="M1265 82h38v5h-38Z" fill={palette.tower} />
        <path d="M1272 82V63h24v19Z" fill={palette.tower} />
        <path d="M1276 65h16v14h-16Z" fill={night ? palette.glow : palette.sun} />
        <path d="M1284 64v17m-11-9h22" stroke={palette.tower} strokeWidth="1.8" />
        <path d="M1267 64 1284 49l17 15Z" fill={palette.accent} />
        <path d="M1284 50V39m-4 4h8" stroke={palette.tower} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M1265 87V76h38v11m-31-11v10m24-10v10" stroke={palette.tower} strokeWidth="1.8" fill="none" />
        <path d="M1254 150h59v7h-59Z" fill={palette.tower} />
        {winter && (
          <path d="m1266 64 18-16 17 16-5 1-12-11-13 11Zm-12 85h60v4h-60Z" fill={palette.foam} />
        )}
        <circle className="ocg-lantern" cx="1284" cy="72" r="12" fill={palette.glow} opacity={night ? 0.3 : 0.12} />
      </g>

      <g className="ocg-swell-middle">
        <path d={WAVE_MIDDLE} fill={palette.wave} />
        <path d={WAVE_MIDDLE} fill="none" stroke={palette.foam} strokeWidth="2.6" opacity=".88" />
        <path
          d="M38 206q36-13 70-1m31 6 28 2m114-8q31-8 53-1m178 3q36-12 72-4m181 0q33-8 51-2m168 2q31-8 63 0m157 6q37-16 72-4m159-3q34-12 69 3"
          fill="none"
          stroke={palette.foam}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity=".62"
        />
      </g>

      <g fill={palette.foam} opacity=".87">
        <path d="M1161 195q8-12 18-6-1-7 7-8 5-1 7 4 7-2 10 3l15 1-9 5-21-2-11 6Z" />
        <circle cx="1180" cy="179" r="2.5" />
        <circle cx="1194" cy="175" r="1.8" />
        <circle cx="1171" cy="182" r="1.3" />
        <path d="M1369 191q8-9 16-5 3-8 12-6l12 7 15 1-12 5-16-5-12 4Z" />
      </g>

      <g className="ocg-swell-front">
        <path d={WAVE_FRONT} fill={palette.foreground} />
        <path d={WAVE_FRONT} fill="none" stroke={palette.foam} strokeWidth="3" strokeLinecap="round" opacity=".88" />
        <path
          d="M24 240q26-7 52 2m107-4q32-5 55 3m83-2q30-8 64 4m93-1q25-6 54 1m86-7q31-7 61 4m73-2q29-6 60 4m83-3q24-5 54 3m93-5q28-4 58 4m84-2q37-7 68 4m80-2q30-9 53 0m98-1q31-8 65 1"
          fill="none"
          stroke={palette.foam}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity=".5"
        />
      </g>

      {winter && (
        <g fill={palette.foam} className="ocg-snow">
          {Array.from({ length: 50 }, (_, index) => {
            const x = (index * 137 + 13) % 1450;
            const y = (index * 47 + 5) % 225;
            return (
              <circle
                key={index}
                className="ocg-snowflake"
                cx={x}
                cy={y}
                r={index % 7 === 0 ? 2.6 : 1.25}
                opacity={0.35 + (index % 5) * 0.12}
                style={{
                  animationDelay: `${-(index % 11) * 0.7}s`,
                  animationDuration: `${5 + (index % 6)}s`,
                }}
              />
            );
          })}
        </g>
      )}
    </svg>
  );
}

function GalleryHero({
  tab,
  season,
  titleId,
  onClose,
  closeRef,
}: {
  tab: TabMeta;
  season: Season;
  titleId: string;
  onClose: () => void;
  closeRef: React.RefObject<HTMLButtonElement>;
}) {
  const hour = useJapanHour();
  const [mode, setMode] = React.useState<LightMode>('auto');
  const automaticNight = isJapanNight(hour, season);
  const night = mode === 'auto' ? automaticNight : mode === 'night';

  const modes: ReadonlyArray<{
    id: LightMode;
    label: string;
    icon: IconName;
  }> = [
    { id: 'auto', label: '日本时间', icon: 'time' },
    { id: 'day', label: '昼', icon: 'sun' },
    { id: 'night', label: '夜', icon: 'moon' },
  ];

  return (
    <header
      className="ocg-hero"
      data-night={night ? 'true' : 'false'}
    >
      <SeaIllustration season={season} night={night} />

      <div className="ocg-hero-veil" />

      <div className="ocg-hero-copy">
        <div className="ocg-kicker">
          <Icon name={season === 'winter' ? 'snow' : 'sun'} size={15} />
          <span>{season === 'winter' ? '冬日 · 靛蓝雪浪' : '盛夏 · 积丹蓝'}</span>
          <span className="ocg-kicker-divider" />
          <span className="ocg-chapter">VOL. {tab.chapter}</span>
        </div>

        <h2 id={titleId}>{tab.title}</h2>

        <div
          className="ocg-light-switch"
          role="group"
          aria-label="海景时段"
        >
          {modes.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={mode === option.id}
              className="ocg-light-button"
              onClick={() => setMode(option.id)}
              title={
                option.id === 'auto'
                  ? season === 'winter'
                    ? '按日本时间切换，冬季 07:00 至 17:00 为昼景'
                    : '按日本时间切换，夏季 05:00 至 19:00 为昼景'
                  : option.id === 'day'
                    ? '切换到白昼海景'
                    : '切换到夜晚海景'
              }
            >
              <Icon name={option.icon} size={13} />
              <span>{option.label}</span>
            </button>
          ))}
        </div>

        <span className="ocg-sr-only" aria-live="polite">
          {season === 'winter' ? '冬季' : '夏季'}
          {night ? '夜晚灯塔与海浪' : '白昼灯塔与海浪'}
        </span>
      </div>

      <button
        type="button"
        ref={closeRef}
        className="ocg-close"
        onClick={onClose}
        aria-label="关闭漫游馆"
        title="关闭"
      >
        <Icon name="close" size={21} />
      </button>
    </header>
  );
}

function GuideLine({
  icon,
  title,
  children,
  caution = false,
}: {
  icon: IconName;
  title: string;
  children: React.ReactNode;
  caution?: boolean;
}) {
  return (
    <div className={`ocg-guide-line${caution ? ' ocg-guide-caution' : ''}`}>
      <dt>
        <Icon name={icon} size={16} />
        <span>{title}</span>
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

function PracticalLine({
  label,
  value,
}: {
  label: string;
  value: string | undefined;
}) {
  if (!value?.trim()) return null;

  return (
    <div className="ocg-practical-line">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function SpotGuide({
  entry,
  tab,
  season,
  nearby,
  onSelectSpot,
}: {
  entry: SpotIndex;
  tab: GalleryTab;
  season: Season;
  nearby: NearbySpot | undefined;
  onSelectSpot: (spot: Spot) => void;
}) {
  const { spot, ocean, campus, aquarium, culture } = entry;

  return (
    <div className="ocg-guide">
      <dl>
        {tab === 'ocean' && ocean && (
          <>
            <GuideLine icon="sun" title="看海光线">
              {ocean.light}
            </GuideLine>
            <GuideLine icon="wind" title="风浪提醒" caution>
              {oceanWarning(ocean, spot, season)}
            </GuideLine>
          </>
        )}

        {tab === 'campus' && campus && (
          <>
            <GuideLine icon="route" title="散步动线">
              {campus.walk}
            </GuideLine>
            <GuideLine icon="ticket" title="免费参观">
              {campus.admission}
            </GuideLine>
          </>
        )}

        {tab === 'aquarium' && aquarium && (
          <>
            <GuideLine icon="aquarium" title="明星生物">
              {aquarium.stars}
            </GuideLine>
            <GuideLine icon="route" title="圣地联动">
              {aquarium.pairing}
            </GuideLine>
            <GuideLine icon="rain" title="雨雪 Plan B">
              {aquarium.shelter}
            </GuideLine>
          </>
        )}

        {tab === 'culture' && culture && (
          <>
            <GuideLine icon="compass" title="漫游建议">
              {culture.recommendation}
            </GuideLine>
            {spot.animeScene.trim() && (
              <GuideLine icon="star" title="现场看点">
                {spot.animeScene}
              </GuideLine>
            )}
          </>
        )}
      </dl>

      {tab === 'aquarium' && nearby && (
        <button
          type="button"
          className="ocg-nearby"
          onClick={() => onSelectSpot(nearby.spot)}
        >
          <Icon name="pin" size={16} />
          <span className="ocg-nearby-text">
            <span className="ocg-nearby-label">
              {nearby.sharedWork ? '同作品取景地' : '附近巡礼点'}
              {' · '}
              {nearby.distanceKm < 0.1
                ? '直线不足 100 米'
                : `直线约 ${nearby.distanceKm.toFixed(1)} km`}
            </span>
            <strong>{nearby.spot.nameZh || nearby.spot.nameJa}</strong>
          </span>
          <Icon name="arrow" size={15} />
        </button>
      )}
    </div>
  );
}

function SpotBadges({
  entry,
  tab,
  season,
}: {
  entry: SpotIndex;
  tab: GalleryTab;
  season: Season;
}) {
  const { spot, ocean, campus, culture } = entry;

  let labels: string[] = [];

  if (tab === 'ocean' && ocean) {
    labels = [
      ocean.water,
      ...ocean.facets.map((facet) => FACET_NAMES[facet]),
    ];
  } else if (tab === 'campus' && campus) {
    labels = [campus.school];
  } else if (tab === 'aquarium') {
    labels = ['水族馆', season === 'winter' ? '雨雪天备选' : '雨天避暑'];
  } else if (tab === 'culture' && culture) {
    labels = culture.facets.map((facet) => FACET_NAMES[facet]);
  }

  const seasonal = spot.seasonSuitability
    && spot.seasonSuitability !== 'all'
    && spot.seasonSuitability !== season;

  return (
    <div className="ocg-badges">
      {labels.map((label, index) => (
        <span
          key={label}
          className={`ocg-badge${index === 0 ? ' ocg-badge-primary' : ''}`}
        >
          {index === 0 && <Icon name={tab} size={13} />}
          {label}
        </span>
      ))}
      {seasonal && (
        <span className="ocg-badge ocg-badge-season">
          {spot.seasonSuitability === 'winter' ? '冬季更合适' : '夏季更合适'}
        </span>
      )}
    </div>
  );
}

function SpotCard({
  entry,
  tab,
  season,
  stamp,
  nearby,
  onAddSpotToDay,
  onSelectSpot,
}: {
  entry: SpotIndex;
  tab: GalleryTab;
  season: Season;
  stamp: CollectedStamp | undefined;
  nearby: NearbySpot | undefined;
  onAddSpotToDay: (poiId: string) => void;
  onSelectSpot: (spot: Spot) => void;
}) {
  const { spot, ocean } = entry;
  const [added, setAdded] = React.useState(false);
  const cardId = React.useId();
  const title = spot.nameZh || spot.nameJa;
  const place = uniqueStrings([spot.prefecture, spot.city]).join(' · ');
  const workTitles = uniqueStrings(
    spot.works.map((work) => work.titleZh || work.titleJa),
  );

  React.useEffect(() => {
    if (!added) return undefined;

    const timer = window.setTimeout(() => setAdded(false), 2200);

    return () => window.clearTimeout(timer);
  }, [added]);

  const addToDay = () => {
    if (added) return;
    onAddSpotToDay(spot.id);
    setAdded(true);
  };

  const duration = spot.recommendedDurationMin;
  const cost = spot.estimatedCostJpy;

  return (
    <article className="ocg-card" aria-labelledby={cardId}>
      <div className="ocg-card-body">
        <div className="ocg-card-top">
          <div className="ocg-place">
            <Icon name="pin" size={14} />
            <span>
              {REGION_META[spot.region].nameZh}
              {place && ` · ${place}`}
            </span>
          </div>

          {stamp && (
            <span
              className="ocg-stamp"
              title={`${stamp.season === 'winter' ? '冬季' : '夏季'}集章 · ${formatStampTime(stamp.collectedAt)}`}
            >
              <Icon name="stamp" size={14} />
              已集章
            </span>
          )}
        </div>

        <h3 id={cardId}>{title}</h3>

        {spot.nameJa && spot.nameJa !== spot.nameZh && (
          <p className="ocg-japanese" lang="ja">{spot.nameJa}</p>
        )}

        <SpotBadges entry={entry} tab={tab} season={season} />

        {(spot.bestTime.trim() || duration !== undefined || cost !== undefined) && (
          <div className="ocg-metrics">
            {spot.bestTime.trim() && (
              <div className="ocg-best-time">
                <Icon name="time" size={15} />
                <span>{spot.bestTime}</span>
              </div>
            )}

            {(
              (duration !== undefined && duration > 0)
              || (cost !== undefined && cost >= 0)
            ) && (
              <div className="ocg-small-metrics">
                {duration !== undefined && duration > 0 && (
                  <span>停留 {formatDuration(duration)}</span>
                )}
                {cost !== undefined && cost >= 0 && (
                  <span>
                    {cost === 0
                      ? '预计花费 ¥0'
                      : `预算 ¥${cost.toLocaleString('ja-JP')}`}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        <SpotGuide
          entry={entry}
          tab={tab}
          season={season}
          nearby={nearby}
          onSelectSpot={onSelectSpot}
        />

        {workTitles.length > 0 && (
          <div className="ocg-works">
            <span className="ocg-works-heading">关联作品</span>
            {workTitles.map((work) => (
              <span className="ocg-work" key={work}>《{work}》</span>
            ))}
          </div>
        )}

        <details className="ocg-practical">
          <summary>
            <span>
              <Icon name="info" size={16} />
              交通、开放时间与旅行贴士
            </span>
            <Icon name="chevron" size={16} className="ocg-detail-chevron" />
          </summary>

          <div className="ocg-practical-content">
            <dl>
              <PracticalLine label="交通方式" value={spot.access} />
              <PracticalLine label="开放时间" value={spot.openingHours} />
              <PracticalLine label="休息日" value={spot.closedDays} />
              <PracticalLine label="最佳时段" value={spot.bestTime} />
              {tab !== 'culture' && (
                <PracticalLine label="现场看点" value={spot.animeScene} />
              )}
              <PracticalLine label="旅行贴士" value={spot.tips} />
              <PracticalLine label="备选安排" value={spot.planB} />
              {spot.suzuranMeta && (
                <>
                  <PracticalLine
                    label="铃兰章节"
                    value={spot.suzuranMeta.chapter}
                  />
                  <PracticalLine
                    label="场景意象"
                    value={spot.suzuranMeta.motif}
                  />
                </>
              )}
              {stamp && (
                <>
                  <PracticalLine
                    label="集章日期"
                    value={`${formatStampTime(stamp.collectedAt)} · ${stamp.season === 'winter' ? '冬季' : '夏季'}`}
                  />
                  <PracticalLine label="当天天气" value={stamp.weatherTag} />
                  <PracticalLine label="旅行手记" value={stamp.diaryNote} />
                </>
              )}
            </dl>
          </div>
        </details>
      </div>

      <footer className="ocg-card-footer">
        <div className="ocg-links">
          <a
            href={googleMapsLink(spot)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`在 Google Maps 查看${title}`}
          >
            <Icon name="map" size={15} />
            Google Maps
            <Icon name="arrow" size={12} />
          </a>

          {tab === 'ocean' && ocean && (
            <>
              <a
                href={seaSearchLink(spot, ocean)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`在 X 检索${title}的实时海况`}
                title="按最新时间检索当地日语动态"
              >
                X 实时海况
                <Icon name="arrow" size={12} />
              </a>

              <a
                href="https://www.jma.go.jp/bosai/warning/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="查看日本气象厅天气预警"
              >
                气象预警
                <Icon name="arrow" size={12} />
              </a>
            </>
          )}
        </div>

        <div className="ocg-card-actions">
          <button
            type="button"
            className="ocg-secondary-action"
            onClick={() => onSelectSpot(spot)}
            aria-label={`查看${title}详情`}
          >
            查看详情
          </button>

          <button
            type="button"
            className={`ocg-add-action${added ? ' ocg-added' : ''}`}
            onClick={addToDay}
            aria-disabled={added}
            aria-label={added ? `${title}已加入当前日程` : `将${title}加入当前日程`}
          >
            <Icon name={added ? 'check' : 'plus'} size={17} />
            <span aria-live="polite">
              {added ? '已加入日程' : '加入当前日程'}
            </span>
          </button>
        </div>
      </footer>
    </article>
  );
}

function GalleryContent({
  initialTab = 'ocean',
  season,
  allPois,
  collectedStamps,
  onClose,
  onAddSpotToDay,
  onSelectSpot,
}: Omit<OceanAndCampusModalProps, 'open'>) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const tabListRef = React.useRef<HTMLDivElement>(null);
  const backdropPressed = React.useRef(false);

  const uid = `ocg-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const titleId = `${uid}-title`;
  const panelId = `${uid}-panel`;
  const searchId = `${uid}-search`;

  const [tab, setTab] = React.useState<GalleryTab>(initialTab);
  const [showTop, setShowTop] = React.useState(false);

  const [filtersByTab, setFiltersByTab] = React.useState<Record<GalleryTab, GalleryFilters>>(
    () => ({
      ocean: { ...DEFAULT_FILTERS },
      campus: { ...DEFAULT_FILTERS },
      aquarium: { ...DEFAULT_FILTERS },
      culture: { ...DEFAULT_FILTERS },
    }),
  );

  const gallery = React.useMemo(() => buildGalleryIndex(allPois), [allPois]);

  const stamps = React.useMemo(() => {
    const map = new Map<string, CollectedStamp>();

    for (const stamp of Object.values(collectedStamps)) {
      const existing = map.get(stamp.poiId);

      if (!existing || stamp.collectedAt > existing.collectedAt) {
        map.set(stamp.poiId, stamp);
      }
    }

    return map;
  }, [collectedStamps]);

  const aquariumPairings = React.useMemo(
    () => buildAquariumPairings(gallery.aquarium, allPois),
    [gallery, allPois],
  );

  const activeTab = TABS.find((item) => item.id === tab) ?? {
    id: 'ocean' as GalleryTab,
    title: '日本四海看海殿堂',
    label: '看海',
    chapter: '01',
  };

  const filters = filtersByTab[tab];
  const tabEntries = gallery[tab];

  const availableFacets: readonly Facet[] = tab === 'ocean'
    ? OCEAN_FACETS
    : tab === 'culture'
      ? CULTURE_FACETS
      : [];

  const regionCounts = React.useMemo(() => {
    const counts = new Map<RegionId, number>();

    for (const entry of tabEntries) {
      const region = entry.spot.region;
      counts.set(region, (counts.get(region) ?? 0) + 1);
    }

    return counts;
  }, [tabEntries]);

  const scopedEntries = React.useMemo(() => {
    const words = filters.query
      .trim()
      .split(/\s+/)
      .map(fold)
      .filter(Boolean);

    return tabEntries.filter((entry) => {
      if (filters.region !== 'all' && entry.spot.region !== filters.region) {
        return false;
      }

      if (filters.unstamped && stamps.has(entry.spot.id)) return false;

      return words.every((word) => entry.searchText.includes(word));
    });
  }, [tabEntries, filters.query, filters.region, filters.unstamped, stamps]);

  const shownEntries = React.useMemo(
    () => scopedEntries.filter((entry) => matchesFacet(entry, tab, filters.facet)),
    [scopedEntries, tab, filters.facet],
  );

  const facetCounts = React.useMemo(() => {
    const counts = new Map<Facet, number>();

    for (const facet of availableFacets) {
      let total = 0;

      for (const entry of scopedEntries) {
        if (matchesFacet(entry, tab, facet)) total += 1;
      }

      counts.set(facet, total);
    }

    return counts;
  }, [availableFacets, scopedEntries, tab]);

  const collectedCount = React.useMemo(
    () => tabEntries.reduce(
      (count, entry) => count + (stamps.has(entry.spot.id) ? 1 : 0),
      0,
    ),
    [tabEntries, stamps],
  );

  const isFiltered = filters.query.length > 0
    || filters.region !== 'all'
    || filters.facet !== 'all'
    || filters.unstamped;

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return undefined;

    const previousFocus = document.activeElement;
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingRight;
    const scrollbarWidth = Math.max(
      0,
      window.innerWidth - document.documentElement.clientWidth,
    );

    const bodyPadding = Number.parseFloat(
      window.getComputedStyle(body).paddingRight,
    ) || 0;

    body.style.overflow = 'hidden';

    if (scrollbarWidth > 0 && document.documentElement.clientWidth > 0) {
      body.style.paddingRight = `${bodyPadding + scrollbarWidth}px`;
    }

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }

    closeRef.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPadding;

      if (
        previousFocus instanceof HTMLElement
        && previousFocus.isConnected
        && (
          document.activeElement === document.body
          || dialog.contains(document.activeElement)
          || document.activeElement === previousFocus
        )
      ) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const scrollToFilters = React.useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }

    setShowTop(false);
  }, []);

  const changeTab = (nextTab: GalleryTab) => {
    setTab(nextTab);
    scrollToFilters();
  };

  const updateFilters = (changes: Partial<GalleryFilters>) => {
    setFiltersByTab((current) => ({
      ...current,
      [tab]: {
        ...current[tab],
        ...changes,
      },
    }));

    scrollToFilters();
  };

  const resetFilters = () => {
    setFiltersByTab((current) => ({
      ...current,
      [tab]: { ...DEFAULT_FILTERS },
    }));

    scrollToFilters();
  };

  const selectSpot = (spot: Spot) => {
    onClose();
    onSelectSpot(spot);
  };

  const handleTabKey = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index;

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (index + 1) % TABS.length;
        break;
      case 'ArrowLeft':
        nextIndex = (index - 1 + TABS.length) % TABS.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = TABS.length - 1;
        break;
      default:
        return;
    }

    const nextTab = TABS[nextIndex];

    if (!nextTab) return;

    event.preventDefault();
    changeTab(nextTab.id);

    tabListRef.current
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      .item(nextIndex)
      ?.focus({ preventScroll: true });
  };

  const handleDialogKey = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),summary,[tabindex]',
      ),
    ).filter((element) => (
      element.tabIndex >= 0
      && !element.hasAttribute('hidden')
      && element.getAttribute('aria-hidden') !== 'true'
      && !element.closest('[inert]')
    ));

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const alternativeTab = TABS.find(
    (item) => item.id !== tab && gallery[item.id].length > 0,
  );

  return (
    <dialog
      ref={dialogRef}
      className="ocg-root"
      data-season={season}
      data-tab={tab}
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={handleDialogKey}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        backdropPressed.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        backdropPressed.current = false;
      }}
      onClick={(event) => {
        event.stopPropagation();

        if (
          event.target === event.currentTarget
          && (backdropPressed.current || event.detail === 0)
        ) {
          onClose();
        }

        backdropPressed.current = false;
      }}
    >
      <style>{GALLERY_STYLES}</style>

      <div className="ocg-sheet">
        <GalleryHero
          tab={activeTab}
          season={season}
          titleId={titleId}
          onClose={onClose}
          closeRef={closeRef}
        />

        <div
          className="ocg-tabs"
          role="tablist"
          aria-label="漫游主题"
          ref={tabListRef}
        >
          {TABS.map((item, index) => (
            <button
              key={item.id}
              id={`${uid}-tab-${item.id}`}
              type="button"
              role="tab"
              className="ocg-tab"
              aria-selected={tab === item.id}
              aria-controls={panelId}
              aria-label={`${item.title}，${gallery[item.id].length} 处`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => changeTab(item.id)}
              onKeyDown={(event) => handleTabKey(event, index)}
            >
              <Icon name={item.id} size={20} className="ocg-tab-icon" />
              <span className="ocg-tab-name">{item.label}</span>
              <span className="ocg-tab-count">{gallery[item.id].length}</span>
            </button>
          ))}
        </div>

        <div
          ref={scrollRef}
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${uid}-tab-${tab}`}
          className="ocg-content"
          tabIndex={0}
          onScroll={(event) => {
            const next = event.currentTarget.scrollTop > 360;
            setShowTop((value) => value === next ? value : next);
          }}
        >
          <div className="ocg-content-inner">
            <section className="ocg-filter-area" aria-label="景点筛选">
              <div className="ocg-control-row">
                <div className="ocg-search-box">
                  <label htmlFor={searchId}>
                    <Icon name="search" size={17} />
                    <span>搜索</span>
                  </label>

                  <input
                    ref={searchRef}
                    id={searchId}
                    type="search"
                    inputMode="search"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="搜索中日文景点名称、城市、海域或作品"
                    value={filters.query}
                    onChange={(event) => updateFilters({
                      query: event.currentTarget.value,
                    })}
                  />

                  {filters.query && (
                    <button
                      type="button"
                      className="ocg-search-clear"
                      aria-label="清空搜索"
                      onClick={() => {
                        updateFilters({ query: '' });
                        searchRef.current?.focus();
                      }}
                    >
                      <Icon name="close" size={15} />
                    </button>
                  )}
                </div>

                <div className="ocg-region-box">
                  <Icon name="pin" size={16} className="ocg-region-pin" />

                  <select
                    aria-label="按地区筛选"
                    value={filters.region}
                    onChange={(event) => {
                      const nextRegion = event.currentTarget.value;
                      if (nextRegion === 'all') {
                        updateFilters({ region: 'all' });
                        return;
                      }

                      const region = REGION_ORDER.find((id) => id === nextRegion);
                      if (region) updateFilters({ region });
                    }}
                  >
                    <option value="all">全部地区</option>
                    {REGION_ORDER.map((region) => (
                      <option
                        key={region}
                        value={region}
                        disabled={
                          (regionCounts.get(region) ?? 0) === 0
                          && filters.region !== region
                        }
                      >
                        {REGION_META[region].nameZh}
                        {` (${regionCounts.get(region) ?? 0})`}
                      </option>
                    ))}
                  </select>

                  <Icon name="chevron" size={15} className="ocg-region-arrow" />
                </div>
              </div>

              {availableFacets.length > 0 && (
                <div
                  className="ocg-facets"
                  role="group"
                  aria-label={tab === 'ocean' ? '看海类型' : '文化类型'}
                >
                  <button
                    type="button"
                    className="ocg-facet ocg-facet-all"
                    aria-pressed={filters.facet === 'all'}
                    onClick={() => updateFilters({ facet: 'all' })}
                  >
                    <span>{tab === 'ocean' ? '全部看海' : '全部文化'}</span>
                    <span className="ocg-facet-count">
                      {scopedEntries.length}
                    </span>
                  </button>

                  {availableFacets.map((facet) => (
                    <button
                      key={facet}
                      type="button"
                      className="ocg-facet"
                      aria-pressed={filters.facet === facet}
                      onClick={() => updateFilters({ facet })}
                    >
                      <span>{FACET_NAMES[facet]}</span>
                      <span className="ocg-facet-count">
                        {facetCounts.get(facet) ?? 0}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="ocg-result-bar">
                <div
                  className="ocg-result-count"
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <strong>{shownEntries.length}</strong>
                  <span>处</span>
                  <span className="ocg-result-divider" />
                  <span>本馆已集 {collectedCount}/{tabEntries.length}</span>
                </div>

                <div className="ocg-filter-actions">
                  <button
                    type="button"
                    className="ocg-unstamped"
                    aria-pressed={filters.unstamped}
                    onClick={() => updateFilters({
                      unstamped: !filters.unstamped,
                    })}
                  >
                    <span className="ocg-checkbox">
                      {filters.unstamped && <Icon name="check" size={12} />}
                    </span>
                    只看未集章
                  </button>

                  <button
                    type="button"
                    className="ocg-reset"
                    onClick={resetFilters}
                    disabled={!isFiltered}
                    aria-label="重置本馆筛选条件"
                  >
                    <Icon name="reset" size={14} />
                    重置
                  </button>
                </div>
              </div>
            </section>

            {shownEntries.length > 0 ? (
              <>
                <div className="ocg-grid">
                  {shownEntries.map((entry) => (
                    <SpotCard
                      key={`${tab}-${entry.spot.id}`}
                      entry={entry}
                      tab={tab}
                      season={season}
                      stamp={stamps.get(entry.spot.id)}
                      nearby={aquariumPairings.get(entry.spot.id)}
                      onAddSpotToDay={onAddSpotToDay}
                      onSelectSpot={selectSpot}
                    />
                  ))}
                </div>

                <div className="ocg-end">
                  <div className="ocg-end-mark">
                    <span />
                    <Icon name={tab} size={18} />
                    <span />
                  </div>

                  <p>
                    {tab === 'ocean'
                      ? '海况检索来自公开动态。出发前请核对气象厅预警和交通公告。'
                      : tab === 'campus'
                        ? '校园是日常教学场所，参观前请核对访客规定与校历。'
                        : tab === 'aquarium'
                          ? '生物展示、饲育解说和户外活动以各馆当天公告为准。'
                          : '特展预约、营业时间与店内摄影规定以现场公告为准。'}
                  </p>

                  {shownEntries.length > 2 && (
                    <button
                      type="button"
                      onClick={scrollToFilters}
                      className="ocg-back-link"
                    >
                      <Icon name="up" size={15} />
                      返回筛选
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="ocg-empty">
                <div className="ocg-empty-icon">
                  <Icon name={tab} size={32} />
                </div>

                <h3>
                  {tabEntries.length === 0
                    ? '当前景点库中没有这个主题的地点'
                    : filters.unstamped
                      && collectedCount === tabEntries.length
                      && tabEntries.length > 0
                      ? '本馆的印章已经集齐'
                      : '没有符合当前条件的地点'}
                </h3>

                <p>
                  {tabEntries.length === 0
                    ? '可以切换到其他漫游馆，继续安排旅行。'
                    : '清空搜索或放宽地区和类型条件，看看其他地点。'}
                </p>

                {tabEntries.length > 0 ? (
                  <button type="button" onClick={resetFilters}>
                    <Icon name="reset" size={16} />
                    清除筛选
                  </button>
                ) : alternativeTab ? (
                  <button
                    type="button"
                    onClick={() => changeTab(alternativeTab.id)}
                  >
                    <Icon name={alternativeTab.id} size={17} />
                    去看{alternativeTab.label}
                  </button>
                ) : (
                  <button type="button" onClick={onClose}>
                    关闭漫游馆
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {showTop && (
          <button
            type="button"
            className="ocg-floating-top"
            aria-label="返回景点筛选区"
            title="返回筛选"
            onClick={() => {
              scrollToFilters();
              searchRef.current?.focus({ preventScroll: true });
            }}
          >
            <Icon name="up" size={19} />
          </button>
        )}
      </div>
    </dialog>
  );
}

export function OceanAndCampusModal({
  open,
  initialTab = 'ocean',
  ...props
}: OceanAndCampusModalProps) {
  if (!open || typeof document === 'undefined' || !document.body) {
    return null;
  }

  return createPortal(
    <GalleryContent
      key={initialTab}
      initialTab={initialTab}
      {...props}
    />,
    document.body,
  );
}

const GALLERY_STYLES = `
.ocg-root {
  --ocg-ink: #19363f;
  --ocg-muted: #61747a;
  --ocg-subtle: #74868b;
  --ocg-accent: #086b76;
  --ocg-accent-hover: #065662;
  --ocg-accent-deep: #094654;
  --ocg-accent-soft: #e4f3f1;
  --ocg-accent-line: #bfdfdb;
  --ocg-paper: #f4f7f5;
  --ocg-panel: #ffffff;
  --ocg-line: #dce6e3;
  --ocg-line-soft: #e8eeeb;
  --ocg-stamp: #a6413e;
  --ocg-warning: #925022;
  --ocg-heading-font: "Noto Serif SC", "Songti SC", "STSong", "Yu Mincho", "SimSun", serif;
  --ocg-body-font: "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  width: 100%;
  height: 100%;
  height: 100dvh;
  min-width: 0;
  min-height: 0;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: clamp(12px, 3vw, 32px);
  border: 0;
  background: rgba(8, 27, 36, .58);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  color: var(--ocg-ink);
  color-scheme: light;
  font-family: var(--ocg-body-font);
  font-size: 14px;
  font-weight: 400;
  line-height: 1.6;
  letter-spacing: 0;
  text-align: left;
  overflow: hidden;
  overscroll-behavior: contain;
  isolation: isolate;
  -webkit-font-smoothing: antialiased;
  -webkit-text-size-adjust: 100%;
}

.ocg-root[data-season="winter"] {
  --ocg-ink: #20374f;
  --ocg-muted: #60748a;
  --ocg-subtle: #6e8298;
  --ocg-accent: #345d88;
  --ocg-accent-hover: #294b72;
  --ocg-accent-deep: #203e60;
  --ocg-accent-soft: #e8eff8;
  --ocg-accent-line: #cedcec;
  --ocg-paper: #f3f6fa;
  --ocg-line: #dce4ef;
  --ocg-line-soft: #e9eef5;
}

.ocg-root:not([open]) {
  display: none;
}

.ocg-root[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}

.ocg-root::backdrop {
  background: transparent;
}

.ocg-root,
.ocg-root *,
.ocg-root *::before,
.ocg-root *::after {
  box-sizing: border-box;
}

.ocg-root :where(h2, h3, p, dl, dt, dd, figure) {
  margin: 0;
  padding: 0;
}

.ocg-root :where(button, input, select) {
  margin: 0;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  text-transform: none;
}

.ocg-root button {
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.ocg-root button:disabled {
  cursor: default;
}

.ocg-root a {
  color: inherit;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}

.ocg-root :where(button, a, summary, select, input):focus-visible {
  outline: 3px solid var(--ocg-accent);
  outline-offset: 3px;
}

.ocg-root :where(button, a, summary, input, select) {
  min-width: 0;
}

.ocg-root svg:not(.ocg-art) {
  flex: 0 0 auto;
  display: block;
  vertical-align: middle;
  pointer-events: none;
}

.ocg-root ::selection {
  background: var(--ocg-accent-line);
  color: var(--ocg-ink);
}

.ocg-root .ocg-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
  border: 0;
}

.ocg-sheet {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(1100px, 100%);
  height: min(970px, 100%);
  max-width: 100%;
  max-height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--ocg-paper);
  border-radius: 25px;
  border: 1px solid rgba(255, 255, 255, .55);
  box-shadow: 0 32px 100px rgba(6, 26, 37, .29), 0 5px 20px rgba(7, 31, 44, .14);
  animation: ocg-enter .26s cubic-bezier(.2, .72, .18, 1) both;
}

.ocg-hero {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: clamp(178px, 20vw, 217px);
  padding: 24px clamp(24px, 3.8vw, 44px);
  overflow: hidden;
  isolation: isolate;
  color: #ffffff;
  background: #0d6576;
}

.ocg-root[data-season="winter"] .ocg-hero {
  background: #28466b;
}

.ocg-root .ocg-hero[data-night="true"] {
  background: #102c43;
}

.ocg-art {
  position: absolute;
  z-index: -3;
  top: 0;
  right: 0;
  display: block;
  width: auto;
  max-width: none;
  height: 100%;
  max-height: none;
  overflow: visible;
  pointer-events: none;
  user-select: none;
}

.ocg-hero-veil {
  position: absolute;
  z-index: -2;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(5, 58, 72, .93) 0%, rgba(7, 69, 81, .79) 28%, rgba(5, 69, 82, .34) 54%, rgba(6, 54, 70, .02) 78%),
    linear-gradient(0deg, rgba(4, 45, 58, .12), transparent 48%);
}

.ocg-root[data-season="winter"] .ocg-hero-veil {
  background:
    linear-gradient(90deg, rgba(24, 49, 83, .94) 0%, rgba(28, 55, 87, .8) 28%, rgba(34, 61, 91, .31) 55%, rgba(15, 36, 61, .02) 78%),
    linear-gradient(0deg, rgba(16, 34, 64, .1), transparent 50%);
}

.ocg-root .ocg-hero[data-night="true"] .ocg-hero-veil {
  background: linear-gradient(90deg, rgba(8, 26, 48, .94), rgba(11, 35, 58, .68) 35%, rgba(10, 33, 52, .05) 75%);
}

.ocg-hero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  width: 68%;
  max-width: 670px;
}

.ocg-kicker {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  max-width: 100%;
  color: rgba(255, 255, 255, .92);
  font-size: 12px;
  line-height: 1.5;
  letter-spacing: .085em;
  font-weight: 500;
}

.ocg-kicker-divider {
  display: block;
  width: 19px;
  height: 1px;
  background: rgba(255, 255, 255, .62);
}

.ocg-chapter {
  font-size: 10px;
  font-weight: 650;
  letter-spacing: .18em;
  font-variant-numeric: tabular-nums;
}

.ocg-root .ocg-hero h2 {
  margin: 8px 0 18px;
  color: #fffdf5;
  max-width: 100%;
  font-family: var(--ocg-heading-font);
  font-size: clamp(28px, 3.6vw, 40px);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: .045em;
  text-wrap: balance;
  overflow-wrap: anywhere;
  text-shadow: 0 2px 12px rgba(4, 28, 43, .23);
}

.ocg-light-switch {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, .37);
  background: rgba(13, 42, 57, .28);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.ocg-root .ocg-light-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 28px;
  padding: 4px 11px;
  border-radius: 999px;
  color: #ffffff;
  font-size: 12px;
  line-height: 1.3;
  font-weight: 550;
  white-space: nowrap;
  transition: color .16s ease, background-color .16s ease;
}

.ocg-root .ocg-light-button[aria-pressed="true"] {
  background: #fffdf5;
  color: var(--ocg-accent-deep);
  box-shadow: 0 1px 4px rgba(5, 24, 33, .12);
}

.ocg-root .ocg-light-button:focus-visible,
.ocg-root .ocg-close:focus-visible {
  outline-color: #ffffff;
  outline-offset: 3px;
}

.ocg-root .ocg-close {
  position: absolute;
  top: 18px;
  right: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, .62);
  color: #ffffff;
  background: rgba(10, 43, 57, .48);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 3px 12px rgba(5, 29, 43, .1);
  transition: background-color .18s ease, transform .18s ease;
}

.ocg-swell-back {
  animation: ocg-swell-back 10s ease-in-out infinite alternate;
  will-change: transform;
}

.ocg-swell-middle {
  animation: ocg-swell-middle 7.8s ease-in-out infinite alternate;
  will-change: transform;
}

.ocg-swell-front {
  animation: ocg-swell-front 6.2s ease-in-out infinite alternate;
  will-change: transform;
}

.ocg-beacon {
  transform-origin: 1284px 74px;
  transform-box: view-box;
  animation: ocg-beacon 8s ease-in-out infinite alternate;
}

.ocg-lantern {
  animation: ocg-lantern 3.6s ease-in-out infinite;
}

.ocg-clouds {
  animation: ocg-clouds 25s ease-in-out infinite alternate;
}

.ocg-snowflake {
  animation-name: ocg-snow;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.ocg-tabs {
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  min-width: 0;
  padding: 0 16px;
  background: var(--ocg-panel);
  border-bottom: 1px solid var(--ocg-line);
  box-shadow: 0 2px 5px rgba(25, 54, 68, .025);
  z-index: 2;
}

.ocg-root .ocg-tab {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 64px;
  padding: 9px 5px;
  gap: 9px;
  color: var(--ocg-muted);
  font-size: 15px;
  font-weight: 550;
  line-height: 1.35;
  transition: color .18s ease, background-color .18s ease;
}

.ocg-tab::after {
  content: "";
  position: absolute;
  right: 15%;
  bottom: -1px;
  left: 15%;
  height: 3px;
  border-radius: 4px 4px 0 0;
  transform: scaleX(0);
  transform-origin: center;
  background: var(--ocg-accent);
  transition: transform .22s ease;
}

.ocg-root .ocg-tab[aria-selected="true"] {
  color: var(--ocg-accent);
  font-weight: 700;
}

.ocg-tab[aria-selected="true"]::after {
  transform: scaleX(1);
}

.ocg-tab-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ocg-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 23px;
  min-height: 21px;
  padding: 1px 6px;
  border-radius: 20px;
  background: var(--ocg-paper);
  color: var(--ocg-muted);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ocg-tab[aria-selected="true"] .ocg-tab-count {
  background: var(--ocg-accent-soft);
  color: var(--ocg-accent);
}

.ocg-root .ocg-tab:focus-visible {
  outline-offset: -4px;
  border-radius: 8px;
}

.ocg-content {
  position: relative;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  scrollbar-color: var(--ocg-accent-line) transparent;
  scroll-padding-top: 12px;
  outline: none;
}

.ocg-content:focus-visible {
  outline: 2px solid var(--ocg-accent);
  outline-offset: -3px;
}

.ocg-content::-webkit-scrollbar {
  width: 7px;
}

.ocg-content::-webkit-scrollbar-track {
  background: transparent;
}

.ocg-content::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 10px;
  background: var(--ocg-accent-line);
  background-clip: padding-box;
}

.ocg-content-inner {
  width: 100%;
  min-width: 0;
  padding: 22px clamp(16px, 2.5vw, 30px) 26px;
  overflow-wrap: anywhere;
}

.ocg-filter-area {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 13px;
  margin-bottom: 16px;
}

.ocg-control-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(170px, 215px);
  align-items: stretch;
  gap: 12px;
  min-width: 0;
}

.ocg-search-box,
.ocg-region-box {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  min-height: 46px;
  border: 1px solid var(--ocg-line);
  border-radius: 12px;
  background: var(--ocg-panel);
  color: var(--ocg-ink);
  transition: border-color .16s ease, box-shadow .16s ease;
}

.ocg-search-box {
  padding: 0 10px 0 14px;
}

.ocg-search-box:focus-within,
.ocg-region-box:focus-within {
  border-color: var(--ocg-accent);
  box-shadow: 0 0 0 3px var(--ocg-accent-soft);
}

.ocg-search-box label {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  color: var(--ocg-muted);
  font-size: 13px;
  font-weight: 500;
  cursor: text;
}

.ocg-root .ocg-search-box input {
  flex: 1 1 0;
  width: 0;
  max-width: 100%;
  min-width: 0;
  padding: 9px 2px;
  border: 0;
  outline: 0;
  border-radius: 0;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  color: var(--ocg-ink);
  font-size: 15px;
  line-height: 1.5;
  box-shadow: none;
}

.ocg-search-box input::-webkit-search-decoration,
.ocg-search-box input::-webkit-search-cancel-button {
  -webkit-appearance: none;
  appearance: none;
}

.ocg-root .ocg-search-clear {
  display: flex;
  flex: 0 0 auto;
  justify-content: center;
  align-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--ocg-paper);
  color: var(--ocg-muted);
}

.ocg-region-box {
  gap: 0;
}

.ocg-root .ocg-region-box select {
  position: relative;
  z-index: 1;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  min-height: 44px;
  padding: 9px 32px 9px 37px;
  border-radius: 12px;
  border: 0;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  outline: 0;
  cursor: pointer;
  font-size: 13px;
  font-weight: 550;
  text-overflow: ellipsis;
  color: var(--ocg-ink);
}

.ocg-region-box option {
  color: var(--ocg-ink);
  background: #ffffff;
}

.ocg-region-box option:disabled {
  color: #9aa8b4;
}

.ocg-region-pin,
.ocg-region-arrow {
  position: absolute;
  z-index: 0;
  color: var(--ocg-muted);
  pointer-events: none;
}

.ocg-region-pin {
  left: 13px;
}

.ocg-region-arrow {
  right: 12px;
}

.ocg-facets {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 8px;
  min-width: 0;
}

.ocg-root .ocg-facet {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 0;
  min-height: 38px;
  padding: 7px 13px;
  border: 1px solid var(--ocg-line);
  border-radius: 999px;
  background: var(--ocg-panel);
  color: var(--ocg-muted);
  font-size: 13px;
  line-height: 1.45;
  font-weight: 550;
  transition: background-color .16s ease, color .16s ease, border-color .16s ease;
}

.ocg-facet > span:first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ocg-root .ocg-facet[aria-pressed="true"] {
  color: #ffffff;
  background: var(--ocg-accent);
  border-color: var(--ocg-accent);
  box-shadow: 0 3px 8px rgba(16, 78, 88, .12);
}

.ocg-facet-count {
  flex: 0 0 auto;
  min-width: 17px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  opacity: .82;
  font-variant-numeric: tabular-nums;
}

.ocg-result-bar,
.ocg-result-count,
.ocg-filter-actions {
  display: flex;
  align-items: center;
  min-width: 0;
}

.ocg-result-bar {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  min-height: 30px;
}

.ocg-result-count {
  flex-wrap: wrap;
  gap: 4px;
  color: var(--ocg-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.ocg-result-count strong {
  color: var(--ocg-accent-deep);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -.02em;
}

.ocg-result-divider {
  width: 1px;
  height: 11px;
  margin: 0 6px;
  background: var(--ocg-line);
}

.ocg-filter-actions {
  gap: 17px;
  flex-wrap: wrap;
}

.ocg-root .ocg-unstamped,
.ocg-root .ocg-reset {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 31px;
  color: var(--ocg-muted);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.ocg-root .ocg-unstamped[aria-pressed="true"] {
  color: var(--ocg-accent);
}

.ocg-checkbox {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border: 1px solid #aabbbd;
  border-radius: 5px;
  background: var(--ocg-panel);
  color: #ffffff;
}

.ocg-unstamped[aria-pressed="true"] .ocg-checkbox {
  border-color: var(--ocg-accent);
  background: var(--ocg-accent);
}

.ocg-root .ocg-reset:disabled {
  opacity: .46;
}

.ocg-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: 17px;
  width: 100%;
  min-width: 0;
}

.ocg-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  border-radius: 18px;
  border: 1px solid var(--ocg-line);
  background: var(--ocg-panel);
  box-shadow: 0 3px 9px rgba(30, 56, 66, .035);
  overflow-wrap: anywhere;
  transition: border-color .2s ease, box-shadow .2s ease;
  content-visibility: auto;
  contain-intrinsic-size: auto 476px;
}

.ocg-card:only-child {
  grid-column: 1 / -1;
}

.ocg-card-body {
  flex: 1 1 auto;
  min-width: 0;
  padding: 20px 21px 0;
}

.ocg-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 9px;
  min-width: 0;
  margin-bottom: 8px;
}

.ocg-place {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
  padding: 3px 0;
  color: var(--ocg-muted);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.55;
}

.ocg-place svg {
  margin-top: 2px;
}

.ocg-place span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ocg-stamp {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 25px;
  padding: 2px 7px;
  border: 1px solid #c77a73;
  border-radius: 5px;
  color: var(--ocg-stamp);
  background: #fff8f6;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: .035em;
  transform: rotate(-4deg);
  transform-origin: center;
  white-space: nowrap;
}

.ocg-root .ocg-card h3 {
  color: var(--ocg-ink);
  font-family: var(--ocg-heading-font);
  font-size: clamp(20px, 2.2vw, 24px);
  font-weight: 700;
  letter-spacing: .015em;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.ocg-root .ocg-japanese {
  margin-top: 4px;
  color: var(--ocg-muted);
  font-size: 12px;
  line-height: 1.6;
  letter-spacing: .035em;
  overflow-wrap: anywhere;
}

.ocg-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
  margin: 13px 0 0;
}

.ocg-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  min-height: 25px;
  padding: 4px 9px;
  border-radius: 7px;
  border: 1px solid var(--ocg-line-soft);
  background: var(--ocg-paper);
  color: var(--ocg-muted);
  font-size: 11px;
  font-weight: 550;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.ocg-badge-primary {
  background: var(--ocg-accent-soft);
  border-color: var(--ocg-accent-soft);
  color: var(--ocg-accent);
  font-weight: 650;
}

.ocg-badge-season {
  color: #865120;
  background: #fbf3e2;
  border-color: #f0e4c8;
}

.ocg-metrics {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
  margin-top: 14px;
  color: var(--ocg-muted);
  font-size: 12px;
  line-height: 1.6;
}

.ocg-best-time {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  max-width: 100%;
  color: var(--ocg-ink);
}

.ocg-best-time svg {
  margin-top: 2px;
  color: var(--ocg-accent);
}

.ocg-best-time span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ocg-small-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  min-width: 0;
  font-variant-numeric: tabular-nums;
}

.ocg-small-metrics span + span {
  position: relative;
}

.ocg-small-metrics span + span::before {
  content: "";
  display: inline-block;
  width: 3px;
  height: 3px;
  margin: 0 9px 3px 0;
  border-radius: 50%;
  background: var(--ocg-subtle);
}

.ocg-guide {
  min-width: 0;
  margin-top: 15px;
  padding: 14px 15px;
  background: var(--ocg-paper);
  border: 1px solid var(--ocg-line-soft);
  border-radius: 12px;
}

.ocg-guide dl {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.ocg-guide-line {
  min-width: 0;
}

.ocg-guide-line dt {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
  color: var(--ocg-accent);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.6;
}

.ocg-guide-line dd {
  min-width: 0;
  color: var(--ocg-ink);
  font-size: 13px;
  line-height: 1.82;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.ocg-guide-caution dt {
  color: var(--ocg-warning);
}

.ocg-root .ocg-nearby {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-width: 0;
  margin-top: 13px;
  padding: 10px 11px;
  border: 1px solid var(--ocg-accent-line);
  border-radius: 10px;
  background: var(--ocg-panel);
  color: var(--ocg-accent);
  text-align: left;
}

.ocg-nearby-text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
  overflow-wrap: anywhere;
}

.ocg-nearby-label {
  color: var(--ocg-muted);
  font-size: 11px;
  line-height: 1.5;
}

.ocg-nearby-text strong {
  font-size: 13px;
  line-height: 1.5;
}

.ocg-works {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 3px;
  min-width: 0;
  margin-top: 13px;
  font-size: 12px;
  line-height: 1.7;
}

.ocg-works-heading {
  margin-right: 4px;
  color: var(--ocg-muted);
  font-weight: 500;
}

.ocg-work {
  min-width: 0;
  max-width: 100%;
  color: var(--ocg-accent);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.ocg-practical {
  min-width: 0;
  margin-top: 13px;
  border-top: 1px solid var(--ocg-line-soft);
}

.ocg-practical summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
  min-height: 45px;
  padding: 8px 0;
  cursor: pointer;
  color: var(--ocg-muted);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.5;
  list-style: none;
  touch-action: manipulation;
}

.ocg-practical summary::-webkit-details-marker {
  display: none;
}

.ocg-practical summary::marker {
  content: "";
}

.ocg-practical summary > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.ocg-detail-chevron {
  transition: transform .18s ease;
}

.ocg-practical[open] .ocg-detail-chevron {
  transform: rotate(180deg);
}

.ocg-practical[open] summary {
  color: var(--ocg-accent);
}

.ocg-practical-content {
  padding-bottom: 10px;
}

.ocg-practical-content dl {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ocg-practical-line {
  display: grid;
  grid-template-columns: 5.3em minmax(0, 1fr);
  gap: 8px;
  min-width: 0;
  font-size: 12px;
  line-height: 1.75;
}

.ocg-practical-line dt {
  color: var(--ocg-muted);
  font-weight: 550;
}

.ocg-practical-line dd {
  min-width: 0;
  color: var(--ocg-ink);
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.ocg-card-footer {
  margin-top: auto;
  padding: 0 21px 20px;
  min-width: 0;
}

.ocg-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 15px;
  min-width: 0;
  padding: 4px 0 12px;
}

.ocg-root .ocg-links a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  min-height: 28px;
  border-radius: 4px;
  color: var(--ocg-accent);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.ocg-card-actions {
  display: grid;
  grid-template-columns: minmax(0, .9fr) minmax(0, 1.35fr);
  gap: 10px;
  min-width: 0;
}

.ocg-root .ocg-secondary-action,
.ocg-root .ocg-add-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 9px 10px;
  border-radius: 11px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  transition: background-color .17s ease, border-color .17s ease, transform .17s ease;
}

.ocg-root .ocg-secondary-action {
  color: var(--ocg-accent);
  background: var(--ocg-panel);
  border: 1px solid var(--ocg-accent-line);
}

.ocg-root .ocg-add-action {
  color: #ffffff;
  background: var(--ocg-accent);
  border: 1px solid var(--ocg-accent);
}

.ocg-root .ocg-add-action.ocg-added {
  background: #28765a;
  border-color: #28765a;
  cursor: default;
}

.ocg-add-action span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ocg-end {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  margin-top: 28px;
  padding: 0 22px 12px;
  text-align: center;
}

.ocg-end-mark {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ocg-accent);
}

.ocg-end-mark span {
  display: block;
  width: 28px;
  height: 1px;
  background: var(--ocg-accent-line);
}

.ocg-root .ocg-end p {
  max-width: 620px;
  color: var(--ocg-muted);
  font-size: 12px;
  line-height: 1.75;
}

.ocg-root .ocg-back-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 32px;
  color: var(--ocg-accent);
  font-size: 12px;
  font-weight: 550;
}

.ocg-root .ocg-floating-top {
  position: absolute;
  right: 18px;
  bottom: 19px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid var(--ocg-accent-line);
  background: var(--ocg-panel);
  color: var(--ocg-accent);
  box-shadow: 0 5px 18px rgba(16, 56, 72, .17);
  animation: ocg-enter .18s ease both;
}

.ocg-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 250px;
  padding: 36px 20px;
  border: 1px dashed var(--ocg-accent-line);
  border-radius: 18px;
  background: var(--ocg-panel);
  text-align: center;
}

.ocg-empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  color: var(--ocg-accent);
  background: var(--ocg-accent-soft);
}

.ocg-root .ocg-empty h3 {
  margin-top: 16px;
  color: var(--ocg-ink);
  font-family: var(--ocg-heading-font);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.5;
}

.ocg-root .ocg-empty p {
  margin-top: 7px;
  max-width: 400px;
  color: var(--ocg-muted);
  font-size: 13px;
  line-height: 1.7;
}

.ocg-root .ocg-empty button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 42px;
  margin-top: 19px;
  padding: 9px 18px;
  border-radius: 11px;
  background: var(--ocg-accent);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
}

@keyframes ocg-enter {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes ocg-swell-back {
  from { transform: translate(-23px, 0); }
  to { transform: translate(24px, 2px); }
}

@keyframes ocg-swell-middle {
  from { transform: translate(29px, 1px); }
  to { transform: translate(-30px, -2px); }
}

@keyframes ocg-swell-front {
  from { transform: translate(-22px, 2px); }
  to { transform: translate(30px, -2px); }
}

@keyframes ocg-beacon {
  0% { transform: rotate(-7deg); opacity: .42; }
  50% { opacity: .95; }
  100% { transform: rotate(8deg); opacity: .58; }
}

@keyframes ocg-lantern {
  0%, 100% { opacity: .18; }
  50% { opacity: .45; }
}

@keyframes ocg-clouds {
  from { transform: translateX(-12px); }
  to { transform: translateX(18px); }
}

@keyframes ocg-snow {
  0% { transform: translate(6px, -22px); }
  75% { opacity: .8; }
  100% { transform: translate(-19px, 34px); opacity: .15; }
}

@media (hover: hover) and (pointer: fine) {
  .ocg-root .ocg-close:hover {
    background: rgba(8, 35, 48, .72);
    transform: rotate(5deg);
  }

  .ocg-root .ocg-light-button:not([aria-pressed="true"]):hover {
    background: rgba(255, 255, 255, .16);
  }

  .ocg-root .ocg-tab:hover {
    color: var(--ocg-accent);
  }

  .ocg-root .ocg-facet:not([aria-pressed="true"]):hover {
    border-color: var(--ocg-accent-line);
    background: var(--ocg-accent-soft);
    color: var(--ocg-accent);
  }

  .ocg-card:hover {
    border-color: var(--ocg-accent-line);
    box-shadow: 0 7px 22px rgba(27, 62, 77, .075);
  }

  .ocg-root .ocg-secondary-action:hover,
  .ocg-root .ocg-nearby:hover {
    background: var(--ocg-accent-soft);
    border-color: var(--ocg-accent);
  }

  .ocg-root .ocg-add-action:not(.ocg-added):hover,
  .ocg-root .ocg-empty button:hover {
    background: var(--ocg-accent-hover);
    border-color: var(--ocg-accent-hover);
  }

  .ocg-root .ocg-links a:hover,
  .ocg-root .ocg-back-link:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .ocg-root .ocg-reset:not(:disabled):hover,
  .ocg-root .ocg-unstamped:hover,
  .ocg-root .ocg-practical summary:hover {
    color: var(--ocg-accent);
  }

  .ocg-root .ocg-floating-top:hover {
    border-color: var(--ocg-accent);
    background: var(--ocg-accent-soft);
  }
}

@media (max-width: 915px) {
  .ocg-root {
    padding: 16px;
  }

  .ocg-sheet {
    border-radius: 20px;
  }

  .ocg-grid {
    gap: 13px;
  }

  .ocg-card-body {
    padding: 17px 17px 0;
  }

  .ocg-card-footer {
    padding: 0 17px 17px;
  }

  .ocg-root .ocg-tab {
    min-height: 58px;
  }

  .ocg-root .ocg-facet {
    padding-inline: 10px;
    gap: 5px;
    font-size: 12px;
  }

  .ocg-links {
    column-gap: 12px;
  }

  .ocg-guide {
    padding: 12px 13px;
  }
}

@media (max-width: 780px) {
  .ocg-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .ocg-content-inner {
    padding: 18px 17px 22px;
  }

  .ocg-hero {
    min-height: 172px;
    padding: 19px 25px;
  }

  .ocg-tabs {
    padding-inline: 8px;
  }

  .ocg-root .ocg-tab {
    gap: 6px;
  }

  .ocg-root .ocg-card h3 {
    font-size: 22px;
  }

  .ocg-guide-line dd {
    font-size: 14px;
  }

  .ocg-card-body {
    padding: 19px 20px 0;
  }

  .ocg-card-footer {
    padding: 0 20px 19px;
  }

  .ocg-facets {
    gap: 7px;
  }
}

@media (max-width: 660px) {
  .ocg-root {
    padding: 0;
    background: var(--ocg-paper);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  .ocg-sheet {
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .ocg-hero {
    min-height: calc(156px + env(safe-area-inset-top, 0px));
    padding-top: calc(17px + env(safe-area-inset-top, 0px));
    padding-bottom: 16px;
    padding-left: max(19px, env(safe-area-inset-left, 0px));
    padding-right: max(16px, env(safe-area-inset-right, 0px));
  }

  .ocg-hero-copy {
    width: 74%;
  }

  .ocg-hero-veil {
    background: linear-gradient(90deg, rgba(5, 57, 71, .94), rgba(8, 66, 78, .74) 43%, rgba(7, 54, 68, .1) 81%);
  }

  .ocg-root[data-season="winter"] .ocg-hero-veil {
    background: linear-gradient(90deg, rgba(23, 46, 80, .95), rgba(28, 54, 83, .75) 43%, rgba(15, 36, 61, .08) 81%);
  }

  .ocg-root .ocg-hero[data-night="true"] .ocg-hero-veil {
    background: linear-gradient(90deg, rgba(8, 26, 48, .96), rgba(11, 35, 58, .7) 44%, rgba(10, 33, 52, .03) 81%);
  }

  .ocg-root .ocg-hero h2 {
    margin: 7px 0 13px;
    font-size: clamp(22px, 5.75vw, 29px);
    line-height: 1.4;
    letter-spacing: .025em;
  }

  .ocg-kicker {
    gap: 6px;
    font-size: 11px;
    letter-spacing: .055em;
  }

  .ocg-kicker-divider {
    width: 13px;
  }

  .ocg-chapter {
    font-size: 9px;
  }

  .ocg-root .ocg-light-button {
    min-height: 28px;
    padding: 4px 9px;
    gap: 4px;
    font-size: 11px;
  }

  .ocg-root .ocg-close {
    top: calc(13px + env(safe-area-inset-top, 0px));
    right: max(13px, env(safe-area-inset-right, 0px));
    width: 39px;
    height: 39px;
  }

  .ocg-tabs {
    padding-inline: max(5px, env(safe-area-inset-left, 0px)) max(5px, env(safe-area-inset-right, 0px));
  }

  .ocg-root .ocg-tab {
    min-height: 56px;
    padding: 8px 2px;
    gap: 6px;
    font-size: 14px;
  }

  .ocg-tab-count {
    min-width: 19px;
    min-height: 18px;
    padding: 1px 4px;
    font-size: 10px;
  }

  .ocg-control-row {
    grid-template-columns: minmax(0, 1fr) minmax(0, 146px);
    gap: 8px;
  }

  .ocg-content-inner {
    padding-top: 15px;
    padding-right: max(14px, env(safe-area-inset-right, 0px));
    padding-left: max(14px, env(safe-area-inset-left, 0px));
    padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  }

  .ocg-filter-area {
    gap: 11px;
    margin-bottom: 12px;
  }

  .ocg-search-box,
  .ocg-region-box {
    min-height: 44px;
    border-radius: 11px;
  }

  .ocg-search-box {
    gap: 6px;
    padding: 0 7px 0 11px;
  }

  .ocg-search-box label {
    gap: 5px;
    font-size: 12px;
  }

  .ocg-root .ocg-search-box input {
    font-size: 16px;
    padding: 8px 0;
  }

  .ocg-root .ocg-region-box select {
    min-height: 42px;
    padding: 9px 26px 9px 30px;
    font-size: 12px;
  }

  .ocg-region-pin {
    left: 10px;
  }

  .ocg-region-arrow {
    right: 9px;
  }

  .ocg-facets {
    display: grid;
    grid-template-columns: minmax(0, .78fr) repeat(2, minmax(0, 1.3fr));
    gap: 6px;
  }

  .ocg-root .ocg-facet {
    min-height: 39px;
    gap: 4px;
    padding: 7px 4px;
    border-radius: 10px;
    font-size: 12px;
    line-height: 1.45;
  }

  .ocg-root .ocg-facet-all {
    grid-row: span 2;
    flex-direction: column;
    gap: 3px;
    font-weight: 650;
  }

  .ocg-facet-all .ocg-facet-count {
    font-size: 17px;
    font-weight: 700;
    line-height: 1.3;
  }

  .ocg-facet-count {
    min-width: 13px;
    font-size: 10px;
  }

  .ocg-result-count {
    gap: 3px;
    font-size: 11px;
  }

  .ocg-result-count strong {
    font-size: 18px;
  }

  .ocg-result-divider {
    margin-inline: 5px;
  }

  .ocg-filter-actions {
    gap: 12px;
  }

  .ocg-root .ocg-unstamped,
  .ocg-root .ocg-reset {
    min-height: 30px;
    gap: 4px;
    font-size: 11px;
  }

  .ocg-grid {
    gap: 13px;
  }

  .ocg-card {
    border-radius: 16px;
  }

  .ocg-card-body {
    padding: 17px 17px 0;
  }

  .ocg-card-footer {
    padding: 0 17px 17px;
  }

  .ocg-root .ocg-card h3 {
    font-size: 21px;
  }

  .ocg-badges {
    gap: 5px;
    margin-top: 12px;
  }

  .ocg-badge {
    padding: 4px 8px;
  }

  .ocg-guide {
    margin-top: 13px;
    padding: 13px;
  }

  .ocg-guide-line dd {
    font-size: 13px;
    line-height: 1.8;
  }

  .ocg-practical-line {
    grid-template-columns: 4.7em minmax(0, 1fr);
  }

  .ocg-links {
    gap: 4px 13px;
  }

  .ocg-root .ocg-links a {
    min-height: 30px;
  }

  .ocg-card-actions {
    gap: 8px;
  }

  .ocg-root .ocg-secondary-action,
  .ocg-root .ocg-add-action {
    min-height: 46px;
    font-size: 14px;
    padding-inline: 7px;
  }

  .ocg-root .ocg-floating-top {
    right: max(12px, env(safe-area-inset-right, 0px));
    bottom: calc(15px + env(safe-area-inset-bottom, 0px));
    width: 40px;
    height: 40px;
  }

  .ocg-end {
    padding-inline: 15px;
    padding-bottom: 20px;
  }
}

@media (max-width: 490px) {
  .ocg-root .ocg-tab {
    gap: 4px;
  }

  .ocg-root .ocg-tab .ocg-tab-icon {
    display: none;
  }

  .ocg-tab::after {
    right: 11%;
    left: 11%;
  }

  .ocg-root .ocg-hero h2 {
    font-size: clamp(21px, 5.8vw, 27px);
  }

  .ocg-hero-copy {
    width: 76%;
  }

  .ocg-celestial {
    transform: translateX(80px);
    transform-box: view-box;
  }

  .ocg-control-row {
    grid-template-columns: minmax(0, 1fr) minmax(0, 135px);
  }

  .ocg-region-box .ocg-region-pin {
    display: none;
  }

  .ocg-root .ocg-region-box select {
    padding-left: 12px;
    padding-right: 25px;
  }

  .ocg-card-top {
    margin-bottom: 7px;
  }

  .ocg-place {
    font-size: 11px;
  }

  .ocg-root .ocg-card h3 {
    font-size: 20px;
  }

  .ocg-root .ocg-japanese {
    font-size: 12px;
  }
}

@media (max-width: 390px) {
  .ocg-hero {
    min-height: calc(151px + env(safe-area-inset-top, 0px));
    padding-left: max(17px, env(safe-area-inset-left, 0px));
    padding-right: max(13px, env(safe-area-inset-right, 0px));
  }

  .ocg-hero-copy {
    width: 75%;
  }

  .ocg-root .ocg-hero h2 {
    letter-spacing: .012em;
  }

  .ocg-content-inner {
    padding-right: max(12px, env(safe-area-inset-right, 0px));
    padding-left: max(12px, env(safe-area-inset-left, 0px));
  }

  .ocg-control-row {
    grid-template-columns: minmax(0, 1fr) minmax(0, 128px);
  }

  .ocg-facets {
    grid-template-columns: minmax(0, .76fr) repeat(2, minmax(0, 1.32fr));
    gap: 5px;
  }

  .ocg-root .ocg-facet {
    gap: 3px;
    padding-inline: 3px;
  }

  .ocg-card-body {
    padding: 16px 15px 0;
  }

  .ocg-card-footer {
    padding: 0 15px 16px;
  }

  .ocg-guide {
    padding: 12px;
  }

  .ocg-links {
    column-gap: 11px;
  }

  .ocg-root .ocg-links a {
    font-size: 11px;
    gap: 3px;
  }

  .ocg-filter-actions {
    gap: 10px;
  }

  .ocg-result-bar {
    column-gap: 8px;
  }
}

@media (max-width: 350px) {
  .ocg-hero {
    min-height: calc(143px + env(safe-area-inset-top, 0px));
    padding-left: max(14px, env(safe-area-inset-left, 0px));
  }

  .ocg-root .ocg-hero h2 {
    font-size: 19px;
  }

  .ocg-hero-copy {
    width: 79%;
  }

  .ocg-art {
    right: -13px;
  }

  .ocg-kicker {
    gap: 5px;
    font-size: 10px;
  }

  .ocg-root .ocg-light-button {
    padding-inline: 7px;
    font-size: 10px;
  }

  .ocg-root .ocg-tab {
    font-size: 13px;
    min-height: 51px;
    gap: 3px;
  }

  .ocg-tab-count {
    min-width: 17px;
    padding-inline: 3px;
  }

  .ocg-control-row {
    grid-template-columns: minmax(0, 1fr) minmax(0, 116px);
  }

  .ocg-search-box label span {
    display: none;
  }

  .ocg-root .ocg-facet {
    font-size: 11px;
    line-height: 1.4;
    padding-inline: 2px;
  }

  .ocg-facet-count {
    min-width: 10px;
    font-size: 10px;
  }

  .ocg-card-actions {
    grid-template-columns: minmax(0, .87fr) minmax(0, 1.35fr);
  }

  .ocg-root .ocg-secondary-action,
  .ocg-root .ocg-add-action {
    gap: 3px;
    font-size: 13px;
  }

  .ocg-root .ocg-card h3 {
    font-size: 19px;
  }

  .ocg-links {
    column-gap: 9px;
  }

  .ocg-result-count {
    font-size: 10px;
  }

  .ocg-filter-actions {
    gap: 9px;
  }

  .ocg-result-divider {
    margin-inline: 3px;
  }
}

@media (max-height: 620px) {
  .ocg-hero {
    min-height: calc(123px + env(safe-area-inset-top, 0px));
    padding-top: calc(12px + env(safe-area-inset-top, 0px));
    padding-bottom: 12px;
  }

  .ocg-root .ocg-hero h2 {
    margin: 4px 0 8px;
    font-size: clamp(20px, 3.5vw, 27px);
  }

  .ocg-root .ocg-tab {
    min-height: 49px;
  }

  .ocg-content-inner {
    padding-top: 12px;
  }

  .ocg-art {
    -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000000 15%);
    mask-image: linear-gradient(90deg, transparent 0%, #000000 15%);
  }
}

@media (max-height: 460px) {
  .ocg-root {
    padding: 0;
  }

  .ocg-sheet {
    border: 0;
    border-radius: 0;
  }

  .ocg-hero {
    min-height: calc(85px + env(safe-area-inset-top, 0px));
    padding: calc(8px + env(safe-area-inset-top, 0px)) max(17px, env(safe-area-inset-right, 0px)) 8px max(17px, env(safe-area-inset-left, 0px));
  }

  .ocg-kicker {
    display: none;
  }

  .ocg-root .ocg-hero h2 {
    font-size: 20px;
    line-height: 1.3;
    margin: 0 0 6px;
  }

  .ocg-light-switch {
    padding: 2px;
  }

  .ocg-root .ocg-light-button {
    min-height: 24px;
    font-size: 10px;
    padding: 3px 8px;
  }

  .ocg-root .ocg-close {
    top: calc(10px + env(safe-area-inset-top, 0px));
    right: max(12px, env(safe-area-inset-right, 0px));
    width: 37px;
    height: 37px;
  }

  .ocg-root .ocg-tab {
    min-height: 44px;
    font-size: 13px;
  }

  .ocg-content-inner {
    padding-top: 12px;
  }

  .ocg-filter-area {
    gap: 8px;
  }

  .ocg-root .ocg-facet {
    min-height: 35px;
  }
}

@media (max-height: 330px) {
  .ocg-hero {
    min-height: 58px;
    padding-block: 8px;
  }

  .ocg-hero-copy {
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 15px;
    width: calc(100% - 55px);
  }

  .ocg-root .ocg-hero h2 {
    margin: 0;
    font-size: 18px;
  }

  .ocg-root .ocg-tab {
    min-height: 40px;
  }

  .ocg-root .ocg-close {
    top: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ocg-root *,
  .ocg-root *::before,
  .ocg-root *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}

@media (forced-colors: active) {
  .ocg-sheet,
  .ocg-card,
  .ocg-search-box,
  .ocg-region-box,
  .ocg-root .ocg-facet,
  .ocg-root .ocg-add-action,
  .ocg-root .ocg-secondary-action {
    border: 1px solid CanvasText;
  }

  .ocg-root .ocg-tab[aria-selected="true"],
  .ocg-root .ocg-facet[aria-pressed="true"],
  .ocg-root .ocg-light-button[aria-pressed="true"] {
    outline: 2px solid Highlight;
    outline-offset: -3px;
  }

  .ocg-root .ocg-hero h2,
  .ocg-kicker {
    color: CanvasText;
  }
}
`;
