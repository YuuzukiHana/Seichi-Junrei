import { REGION_ORDER } from '../types/travel';
import type {
  DayPlan,
  PassComparisonOption,
  RegionId,
  Season,
  TransportLeg,
  TransportMode,
} from '../types/travel';

/**
 * 成人普通车票价，单位为整数日元。
 * 票价核对日为 2026-12-26。计算过程只依赖传入的数据，不访问网络或系统时钟。
 * 单程票优先采用通常期指定席价格，普通列车及自由席另行标注。
 * 本次交付按内联契约进行静态检查，未在本机运行编译器及浏览器。
 */
export const RAIL_FARE_AS_OF = '2026-12-26';

export const RAIL_SOURCES = {
  national: 'https://japanrailpass.net/en/purchase/price/',
  nationalRevision: 'https://japanrailpass.net/assets/pdf/JRP_Price_Changes_En.pdf',
  nationalValidity: 'https://japanrailpass.net/en/about_jrp/route/',
  premium: 'https://japanrailpass.net/en/use/special-ticket/index.html',
  premiumTable:
    'https://japanrailpass.net/assets/pdf/special-ticket/en/price_for_all_sections_new.pdf',
  revision2027: 'https://global.jr-central.co.jp/en/news/_pdf/2026/0008.pdf',
  exRevision: 'https://smart-ex.jp/topics/detail/?id=887',
  ex21: 'https://smart-ex.jp/product/hayatoku21/',
  ex21Prices: 'https://smart-ex.jp/product/hayatoku21/pdf/hayatoku21_fares_from_260313.pdf',
  hokkaido: 'https://www.jrhokkaido.co.jp/global/english/ticket/railpass/',
  hokkaidoFares: 'https://www.jrhokkaido.co.jp/fare/pdf/02.pdf',
  hokkaidoDiscount: 'https://www.jrhokkaido.co.jp/ekinet_jrticket/page.html',
  hokkaidoTerms: 'https://www.jrhokkaido.co.jp/CM/Otoku/007047/',
  east: 'https://www.jreast.co.jp/en/multi/pass/eastpass.html',
  eastSouth: 'https://www.jreast.co.jp/en/multi/pass/easthokkaido.html',
  tohokuSouth: 'https://www.jreast.co.jp/en/multi/pass/tohokuhokkaido.html',
  eastRevision: 'https://www.jreast.co.jp/e/press/pdf/0128_pass_en.pdf',
  eastDiscountNotice: 'https://media.jreast.co.jp/articles/6353',
  arch: 'https://www.westjr.co.jp/travel-information/en/tickets-passes/other/hokuriku-arch-pass/',
  wide: 'https://www.westjr.co.jp/travel-information/en/tickets-passes/jrwest-rail-pass/kansai_wide/',
  kansaiHokuriku:
    'https://www.westjr.co.jp/travel-information/en/tickets-passes/jrwest-rail-pass/kansai_hokuriku/',
  kansaiHiroshima:
    'https://www.westjr.co.jp/travel-information/en/tickets-passes/jrwest-rail-pass/kansai_hiroshima/',
  sanyo: 'https://www.westjr.co.jp/travel-information/en/tickets-passes/jrwest-rail-pass/sanyo_sanin/',
  west: 'https://www.westjr.co.jp/travel-information/en/tickets-passes/jrwest-rail-pass/all/',
  cross: 'https://www.westjr.co.jp/travel-information/en/tickets-passes/other/ssnk/',
  westRevision:
    'https://www.westjr.co.jp/press/article/items/260128_00_press_Hounitiryoko_kakujyu_2.pdf',
  shikoku:
    'https://www.jr-shikoku.co.jp/global/sc/news/pdf/20261029_all-shikoku-rail-pass.pdf',
  shikokuTerms: 'https://shikoku-railwaytrip.com/pdf/railpass/terms_all_tw.pdf',
  shikokuFees: 'https://www.jr-shikoku.co.jp/02_information/kippu_info/tokkyu.shtm',
  shikoku2027:
    'https://www.jr-shikoku.co.jp/03_news/press/assets/2026/12/11/20261211%2006%20%20.pdf',
  kyushu: 'https://www.jrkyushu.co.jp/english/railpass/railpass.html',
  kyushuOnline: 'https://www.jrkyushu.co.jp/english/kyushurailpass/',
  kyushuNotice: 'https://www.jrkyushu.co.jp/english/pdf/261205_olb_servicesuspension.pdf',
  kyushuFaq: 'https://www.jrkyushu.co.jp/english/faq/rp.html',
  nagasaki: 'https://www.jrkyushu.co.jp/pdf/JR_kippu_018_web.pdf',
  nagasakiBooking: 'https://www.jrkyushu.co.jp/railway/netyoyaku/route/nagasaki/',
  kumamoto: 'https://www.jrkyushu.co.jp/pdf/JR_kippu_023_web.pdf',
  matsuyamaDiscount:
    'https://tickets.jr-odekake.net/shohindb/view/consumer/tokutoku/detail.html?arrArea=11&depArea=05&shnId=126000035',
  hokurikuDiscount:
    'https://tickets.jr-odekake.net/shohindb/view/consumer/tokutoku/detail.html?staticShnId=100022863',
  nozomi: 'https://jr-group.jp/nozomi-ryokin/',
  sakura: 'https://jr-group.jp/sakura-ryokin/',
  hikari: 'https://jr-group.jp/hikari-ryokin/',
  hayabusa: 'https://jr-group.jp/hayabusa-ryokin/',
  toki: 'https://jr-group.jp/toki-ryokin/',
  hakutaka: 'https://jr-group.jp/hakutaka-ryokin/',
  kagayaki: 'https://jr-group.jp/kagayaki-ryokin/',
  thunderbird: 'https://jr-group.jp/thunderbird-ryokin/',
  shirasagi: 'https://jr-group.jp/shirasagi-ryokin/',
  hida: 'https://jr-group.jp/hida-ryokin/',
  shiokaze: 'https://jr-group.jp/shiokaze-ryokin/',
  osakaKyoto: 'https://jr-shinkansen.net/articles/osaka-kyoto/',
  kyotoLocal: 'https://www.jorudan.co.jp/norikae/route/新大阪_京都.html',
  okayamaHakata: 'https://jr-shinkansen.net/articles/okayama-hakata/',
  okayamaTakamatsu: 'https://transit.yahoo.co.jp/search/result/岡山-高松(香川県)',
  okayamaKojima: 'https://www.jorudan.co.jp/norikae/route/岡山_児島.html',
  kojimaMatsuyama: 'https://www.jorudan.co.jp/norikae/route/児島_松山（愛媛）.html',
  kumamotoFare: 'https://jr-shinkansen.net/articles/hakata-kumamoto/',
  kamakura: 'https://ekitan.com/rail-company/2/fare/sf-2590/st-1865',
  otaru: 'https://ekitan.com/rail-company/1/fare/sf-200/st-94',
  hakodateLiner:
    'https://www.navitime.co.jp/transfer/searchlist?dnvStationCode=00006537&orvStationCode=00007485',
  aomori: 'https://transit.yahoo.co.jp/search/result/青森-新青森',
  hokuhoku: 'https://www.hokuhoku.co.jp/pdf/unchin2026/unchin.pdf',
  tokimeki:
    'https://www.echigo-tokimeki.co.jp/userfiles/elfinder/information/fare01_20260314.pdf',
  kanazawaYuzawa: 'https://transit.yahoo.co.jp/search/result/金沢-越後湯沢',
  seikan: 'https://www.seikan-ferry.co.jp/fare/',
  tsugaru: 'https://www.tsugarukaikyo.co.jp/service/fare/hakodate-aomori/',
  naoshima: 'https://shikokukisen.com/takamatsu-miyanoura/',
  heartland: 'https://heartlandferry.jp/faretable/',
  miyajima: 'https://jr-miyajimaferry.co.jp/fare/',
} as const;

export type RailPassFamily =
  | 'national'
  | 'hokkaido'
  | 'east'
  | 'east-south'
  | 'tohoku-south'
  | 'arch'
  | 'wide'
  | 'kansai-hokuriku'
  | 'kansai-hiroshima'
  | 'sanyo'
  | 'west'
  | 'sanyo-kyushu'
  | 'shikoku'
  | 'north-kyushu'
  | 'all-kyushu';

export type RegionalRailPassFamily = Exclude<RailPassFamily, 'national'>;

export type RailFarePeriod = 'current' | 'spring-2027' | 'july-2027';

export type RailStrategyId = 'national' | 'regional' | 'single' | 'advance';

export interface RailPassProduct {
  id: string;
  family: RailPassFamily;
  kind: 'national' | 'regional';
  name: string;
  validDays: number;
  priceJpy: number;
  alternatePriceJpy: number | null;
  alternateChannel: string | null;
  regions: readonly RegionId[];
  coverage: string;
  exclusions: readonly string[];
  purchaseMethod: string;
  reservationLimit: number | null;
  sourceUrl: string;
}

export interface RailAdvanceFare {
  name: string;
  priceJpy: number;
  daysBefore: number;
  sourceUrl: string;
  availability: 'published' | 'through-march-2027' | 'before-july-2027';
  note: string;
}

export interface RailCorridorFare {
  id: string;
  from: string;
  to: string;
  regions: readonly [RegionId, RegionId];
  mode: TransportMode;
  lineName: string;
  fareJpy: number;
  summerFareJpy?: number;
  july2027IncreaseJpy?: number;
  regionalPasses: readonly RegionalRailPassFamily[];
  partialFareJpy?: Partial<Record<RegionalRailPassFamily, number>>;
  partialJuly2027IncreaseJpy?: Partial<Record<RegionalRailPassFamily, number>>;
  nationalCovered: boolean;
  nationalOutsideJpy?: number;
  mandatoryJpy?: number;
  premiumJpy?: number;
  premiumService?: boolean;
  northKyushuExpressJpy?: number;
  advance?: RailAdvanceFare;
  reservationRequired?: boolean;
  oneWayOnly?: boolean;
  sourceUrl: string;
  note: string;
}

export interface RailPassInput {
  activeRegions: RegionId[];
  totalDays: number;
  includeHokkaidoNorth: boolean;
  includeKyushu: boolean;
  includeShikoku: boolean;
  includeFerry: boolean;
  customSingleFareJpy?: number;
}

export type RailTripFeature =
  | 'base'
  | 'transfer'
  | 'north'
  | 'nagasaki'
  | 'ehime'
  | 'islands'
  | 'ferry';

export interface RailTripLeg {
  id: string;
  day: number;
  originalDay: number;
  region: RegionId;
  from: string;
  to: string;
  lineName: string;
  mode: TransportMode;
  costJpy: number;
  originalCostJpy: number;
  corridor: RailCorridorFare | null;
  feature: RailTripFeature;
  source: 'itinerary' | 'estimate' | 'added' | 'unallocated';
  passCovered: boolean;
  premiumService: boolean;
  reservedSeat: boolean;
  note: string;
}

export interface RailItinerarySnapshot extends RailPassInput {
  legs: readonly RailTripLeg[];
  sourceDays: number;
  transportTotalJpy: number;
  railTotalJpy: number;
  ferryTotalJpy: number;
  otherTotalJpy: number;
  invalidFareCount: number;
  adjustedDayCount: number;
}

export interface RailLegEdit {
  costJpy?: number;
  day?: number;
  excluded?: boolean;
  disableAdvance?: boolean;
}

export interface RailAddedLeg {
  id: string;
  corridorId: string;
  day: number;
  reverse: boolean;
}

export interface RailPassOptions {
  season?: Season;
  period?: RailFarePeriod;
  imported?: RailItinerarySnapshot | null;
  allowEarlyBird?: boolean;
  advanceDays?: number;
  switchToIncludedTrains?: boolean;
  nationalAgency?: boolean;
  hokkaidoAtStation?: boolean;
  edits?: Readonly<Record<string, RailLegEdit>>;
  additions?: readonly RailAddedLeg[];
}

export interface RailPassPurchase {
  id: string;
  product: RailPassProduct;
  startDay: number;
  endDay: number;
  priceJpy: number;
  coveredFareJpy: number;
  savedJpy: number;
  rideCount: number;
  reservedSeatCount: number;
  legIds: string[];
}

export interface RailLegPayment {
  leg: RailTripLeg;
  passPurchaseId: string | null;
  passName: string | null;
  paidJpy: number;
  outsideJpy: number;
  surchargeJpy: number;
  advanceSavingJpy: number;
  advanceName: string | null;
  usedReservation: boolean;
  explanation: string;
}

export interface RailPassStrategy extends PassComparisonOption {
  id: RailStrategyId;
  singleFareJpy: number;
  savingsJpy: number;
  differenceJpy: number;
  passCostJpy: number;
  uncoveredJpy: number;
  surchargeJpy: number;
  advanceSavingsJpy: number;
  applicable: boolean;
  purchases: RailPassPurchase[];
  items: RailLegPayment[];
}

const HK: RegionId = 'hokkaido';
const TH: RegionId = 'tohoku';
const KT: RegionId = 'kanto';
const CB: RegionId = 'chubu';
const KS: RegionId = 'kansai';
const CS: RegionId = 'chugoku-shikoku';
const KY: RegionId = 'kyushu';

type ProductRate = readonly [days: number, price: number, alternatePrice?: number];

interface ProductSeries {
  family: RailPassFamily;
  name: string;
  regions: readonly RegionId[];
  coverage: string;
  exclusions: readonly string[];
  purchaseMethod: string;
  rates: readonly ProductRate[];
  sourceUrl: string;
  alternateChannel?: string;
  reservationLimit?: number;
}

function productSeries(config: ProductSeries): RailPassProduct[] {
  return config.rates.map(([validDays, priceJpy, alternatePriceJpy]) => ({
    id: `${config.family}-${validDays}`,
    family: config.family,
    kind: config.family === 'national' ? 'national' as const : 'regional' as const,
    name: `${config.name} ${validDays} 日`,
    validDays,
    priceJpy,
    alternatePriceJpy: alternatePriceJpy ?? null,
    alternateChannel: config.alternateChannel ?? null,
    regions: config.regions,
    coverage: config.coverage,
    exclusions: config.exclusions,
    purchaseMethod: config.purchaseMethod,
    reservationLimit: config.reservationLimit ?? null,
    sourceUrl: config.sourceUrl,
  }));
}

const WEST_BOOKING = 'JR-WEST 网上订票或指定旅行社';
const EAST_BOOKING = 'JR-EAST Train Reservation 或指定售票处';
const KYUSHU_BOOKING = 'JR 九州车站柜台或指定旅行社';
const WEST_TOKAIDO_RULE = '不含新大阪以东的东海道新干线，京都往返新大阪可改乘 JR 京都线。';
const PRIVATE_RULE = '私铁、地铁、路面电车及非指定渡轮通常另付。';

export const RAIL_PASS_PRODUCTS: readonly RailPassProduct[] = [
  ...productSeries({
    family: 'national',
    name: '全国 JR Pass 普通车',
    regions: [HK, TH, KT, CB, KS, CS, KY],
    coverage: '全国 JR 在来线、适用新干线及特急普通车，另含 JR 西日本宫岛渡轮。',
    exclusions: [
      'Nozomi／Mizuho 每次乘车须另购专用利用券，或改乘适用的光号、樱号等。',
      '不含普通私铁、青函渡轮、直岛渡轮、利尻礼文渡轮及卧铺附加费用。',
      '宫岛入岛访问税另付。官网直售价目前维持原价，海外代理自 2026-10-01 调价。',
    ],
    purchaseMethod: 'JAPAN RAIL PASS Reservation 官网直购',
    rates: [[7, 50000, 53000], [14, 80000, 84000], [21, 100000, 105000]],
    alternateChannel: '海外代理',
    sourceUrl: RAIL_SOURCES.national,
  }),
  ...productSeries({
    family: 'hokkaido',
    name: '北海道铁路周游券',
    regions: [HK],
    coverage: 'JR 北海道在来线，含北斗、宗谷、鄂霍次克等特急普通车指定席。',
    exclusions: [
      '不含北海道新干线、道南渔火铁道、地铁、路面电车及离岛渡轮。',
      '预购和北海道车站现场购买相差 1,000 日元。全车指定席列车请提前取座席券。',
    ],
    purchaseMethod: '境外预购或 JR-EAST Train Reservation',
    rates: [[5, 22000, 23000], [7, 28000, 29000], [10, 37000, 38000]],
    alternateChannel: '北海道车站',
    sourceUrl: RAIL_SOURCES.hokkaido,
  }),
  ...productSeries({
    family: 'east',
    name: 'JR 东日本铁路周游券',
    regions: [KT, TH, CB],
    coverage: 'JR 东日本全线及指定合作线路，含东北、上越新干线和北越急行。',
    exclusions: [
      '北陆新干线西至上越妙高，北海道新干线及东海道新干线另付。',
      '2026-03-14 起按新版东日本全区产品计算。',
    ],
    purchaseMethod: EAST_BOOKING,
    rates: [[5, 35000], [10, 50000]],
    sourceUrl: RAIL_SOURCES.east,
  }),
  ...productSeries({
    family: 'east-south',
    name: 'JR 东日本－南北海道铁路周游券',
    regions: [KT, TH, CB, HK],
    coverage: '东京、东北、上越及北海道新干线至新函馆北斗，延伸至函馆、札幌、小樽。',
    exclusions: [
      '不含稚内、网走等道北道东区间，亦不含东海道新干线及道南渔火铁道。',
      '北越急行等非 JR 区间须按本券适用线路另查。',
    ],
    purchaseMethod: EAST_BOOKING,
    rates: [[6, 40000]],
    sourceUrl: RAIL_SOURCES.eastSouth,
  }),
  ...productSeries({
    family: 'tohoku-south',
    name: 'JR 东北－南北海道铁路周游券',
    regions: [TH, HK],
    coverage: '仙台、盛冈、新青森至新函馆北斗、函馆、札幌和小樽的指定区域。',
    exclusions: ['不含东京至东北区域外路段、旭川、稚内及网走。', PRIVATE_RULE],
    purchaseMethod: EAST_BOOKING,
    rates: [[6, 32000]],
    sourceUrl: RAIL_SOURCES.tohokuSouth,
  }),
  ...productSeries({
    family: 'arch',
    name: '北陆拱形铁路周游券',
    regions: [KT, CB, KS],
    coverage: '东京经长野、金泽、敦贺至京都、大阪，含适用的北陆新干线和雷鸟号。',
    exclusions: [
      '不含东京至京都的东海道新干线，也不含新大阪至博多的山阳新干线。',
      '上越新干线仅限东京至高崎的适用区间，越后汤泽须另计。',
    ],
    purchaseMethod: 'JR 东日本或 JR 西日本网上订票',
    rates: [[7, 35000]],
    sourceUrl: RAIL_SOURCES.arch,
  }),
  ...productSeries({
    family: 'wide',
    name: '关西广域铁路周游券',
    regions: [KS, CS],
    coverage: '关西、冈山、高松、城崎温泉、白滨等指定区域，山阳新干线新大阪至冈山。',
    exclusions: [
      WEST_TOKAIDO_RULE,
      '冈山以西山阳新干线、松山及直岛渡轮不在完整覆盖范围。',
    ],
    purchaseMethod: WEST_BOOKING,
    rates: [[5, 12000]],
    sourceUrl: RAIL_SOURCES.wide,
  }),
  ...productSeries({
    family: 'kansai-hokuriku',
    name: '关西＆北陆地区铁路周游券',
    regions: [KS, CB, CS],
    coverage: '关西、冈山、福井、金泽、富山，北陆新干线敦贺至上越妙高。',
    exclusions: [WEST_TOKAIDO_RULE, '不含上越妙高至东京、冈山以西的山阳新干线及高松方向券外区间。'],
    purchaseMethod: WEST_BOOKING,
    rates: [[7, 19000]],
    sourceUrl: RAIL_SOURCES.kansaiHokuriku,
  }),
  ...productSeries({
    family: 'kansai-hiroshima',
    name: '关西＆广岛地区铁路周游券',
    regions: [KS, CS],
    coverage: '关西至广岛指定区域，含新大阪至广岛山阳新干线及 JR 宫岛渡轮。',
    exclusions: [WEST_TOKAIDO_RULE, '广岛以西及宫岛访问税另付。'],
    purchaseMethod: WEST_BOOKING,
    rates: [[5, 17000]],
    sourceUrl: RAIL_SOURCES.kansaiHiroshima,
  }),
  ...productSeries({
    family: 'sanyo',
    name: '山阳＆山阴地区铁路周游券',
    regions: [KS, CS, KY],
    coverage: '关西、山阳、山阴、博多及指定濑户大桥线区域，含 JR 宫岛渡轮。',
    exclusions: [WEST_TOKAIDO_RULE, '不含博多以南的九州新干线及宫岛访问税。'],
    purchaseMethod: WEST_BOOKING,
    rates: [[7, 23000]],
    sourceUrl: RAIL_SOURCES.sanyo,
  }),
  ...productSeries({
    family: 'west',
    name: 'JR 西日本全地区铁路周游券',
    regions: [KS, CB, CS, KY],
    coverage: 'JR 西日本指定全区，山阳新干线新大阪至博多、北陆新干线敦贺至上越妙高。',
    exclusions: [
      WEST_TOKAIDO_RULE,
      '不把博多以南的 JR 九州线路及四国全岛视作券内。宫岛访问税另付。',
    ],
    purchaseMethod: WEST_BOOKING,
    rates: [[7, 26000]],
    sourceUrl: RAIL_SOURCES.west,
  }),
  ...productSeries({
    family: 'sanyo-kyushu',
    name: '山阳山阴＆北部九州铁路周游券',
    regions: [KS, CS, KY],
    coverage: '新大阪至博多山阳新干线、北部九州至熊本、西九州新干线及指定在来线。',
    exclusions: [WEST_TOKAIDO_RULE, '熊本以南的九州新干线、非指定渡轮及宫岛访问税另付。'],
    purchaseMethod: WEST_BOOKING,
    rates: [[7, 26000]],
    sourceUrl: RAIL_SOURCES.cross,
  }),
  ...productSeries({
    family: 'shikoku',
    name: 'ALL SHIKOKU 四国铁路周游券',
    regions: [CS],
    coverage: '儿岛以南 JR 四国、土佐黑潮铁道及指定合作轨道，含普通车指定席。',
    exclusions: [
      '不含冈山至儿岛、Sunrise 濑户号、伊予铁道、巴士及直岛渡轮。',
      '2026-12-01 起新版为 3 日及 7 日券。自动售票机取指定席券最多 6 次，此后可到窗口办理。',
    ],
    purchaseMethod: '指定旅行社、JR-WEST 网上订票或指定兑换点',
    rates: [[3, 15000], [7, 23000]],
    sourceUrl: RAIL_SOURCES.shikoku,
  }),
  ...productSeries({
    family: 'north-kyushu',
    name: 'JR 北九州铁路周游券',
    regions: [KY],
    coverage: '福冈、佐贺、长崎、大分、熊本等指定区域，含西九州新干线及博多至熊本。',
    exclusions: [
      '不含博多至小仓的山阳新干线及熊本以南的九州新干线。',
      '免费指定席限 6 次，海鸥号与接力特急连续乘坐合计一次。超出后另购指定席特急券。',
      '2026-12-04 起官网暂停新购，采用车站及指定旅行社票价。',
    ],
    purchaseMethod: KYUSHU_BOOKING,
    rates: [[3, 15000, 14000], [5, 17000, 16000]],
    alternateChannel: '官网暂停新购价',
    reservationLimit: 6,
    sourceUrl: RAIL_SOURCES.kyushu,
  }),
  ...productSeries({
    family: 'all-kyushu',
    name: 'JR 全九州铁路周游券',
    regions: [KY],
    coverage: 'JR 九州全区指定列车，含博多至鹿儿岛中央及西九州新干线，普通车指定席不限次数。',
    exclusions: [
      '不含博多至小仓山阳新干线、私铁、地铁及一般渡轮。',
      '部分观光列车另付特别费用。官网新购暂停期间采用车站及指定旅行社票价。',
    ],
    purchaseMethod: KYUSHU_BOOKING,
    rates: [[3, 22000, 21000], [5, 24000, 23000], [7, 26000, 25000]],
    alternateChannel: '官网暂停新购价',
    sourceUrl: RAIL_SOURCES.kyushu,
  }),
];

const SOUTH: readonly RegionalRailPassFamily[] = [
  'hokkaido', 'east-south', 'tohoku-south',
];
const NORTH: readonly RegionalRailPassFamily[] = ['hokkaido'];
const EAST: readonly RegionalRailPassFamily[] = ['east', 'east-south'];
const TOHOKU: readonly RegionalRailPassFamily[] = [
  'east', 'east-south', 'tohoku-south',
];
const STRAIT: readonly RegionalRailPassFamily[] = ['east-south', 'tohoku-south'];
const HOKURIKU: readonly RegionalRailPassFamily[] = [
  'arch', 'kansai-hokuriku', 'west',
];
const KANSAI: readonly RegionalRailPassFamily[] = [
  'arch', 'wide', 'kansai-hokuriku', 'kansai-hiroshima', 'sanyo', 'west', 'sanyo-kyushu',
];
const OKAYAMA: readonly RegionalRailPassFamily[] = [
  'wide', 'kansai-hokuriku', 'kansai-hiroshima', 'sanyo', 'west', 'sanyo-kyushu',
];
const HIROSHIMA: readonly RegionalRailPassFamily[] = [
  'kansai-hiroshima', 'sanyo', 'west', 'sanyo-kyushu',
];
const SANYO: readonly RegionalRailPassFamily[] = ['sanyo', 'west', 'sanyo-kyushu'];
const KYUSHU_NORTH: readonly RegionalRailPassFamily[] = [
  'north-kyushu', 'all-kyushu', 'sanyo-kyushu',
];

type FareDetails = Partial<
  Omit<
    RailCorridorFare,
    'id' | 'from' | 'to' | 'regions' | 'mode' | 'lineName' |
    'fareJpy' | 'regionalPasses' | 'sourceUrl' | 'note'
  >
>;

function corridor(
  id: string,
  from: string,
  to: string,
  regions: readonly [RegionId, RegionId],
  mode: TransportMode,
  lineName: string,
  fareJpy: number,
  regionalPasses: readonly RegionalRailPassFamily[],
  sourceUrl: string,
  note: string,
  details: FareDetails = {},
): RailCorridorFare {
  return {
    id,
    from,
    to,
    regions,
    mode,
    lineName,
    fareJpy,
    regionalPasses,
    nationalCovered: mode !== 'ferry',
    reservationRequired: mode === 'shinkansen' || mode === 'limited-express',
    sourceUrl,
    note,
    ...details,
  };
}

function advance(
  name: string,
  priceJpy: number,
  daysBefore: number,
  sourceUrl: string,
  note: string,
  availability: RailAdvanceFare['availability'] = 'published',
): RailAdvanceFare {
  return { name, priceJpy, daysBefore, sourceUrl, note, availability };
}

function ex21(priceJpy: number): RailAdvanceFare {
  return advance(
    'SmartEX 早特 21',
    priceJpy,
    21,
    RAIL_SOURCES.ex21Prices,
    '限对应直达列车和配额，最晚乘车前 21 日 23:30 预订，部分高峰日不发售。',
    'before-july-2027',
  );
}

function northernAdvance(priceJpy: number): RailAdvanceFare {
  return advance(
    'えきねっと 特急トクだ値 1',
    priceJpy,
    1,
    RAIL_SOURCES.hokkaidoDiscount,
    '采用公布的浮动优惠价格区间上端，最晚前一日预订，限对应列车及剩余席位。',
  );
}

export const RAIL_CORRIDOR_FARES: readonly RailCorridorFare[] = [
  corridor(
    'tokyo-hakata', '东京', '博多', [KT, KY], 'shinkansen',
    '东海道・山阳新干线 Nozomi', 23810, [],
    RAIL_SOURCES.nozomi, '通常期普通车指定席。全国券可改乘光号及樱号，经新大阪换乘。',
    {
      premiumService: true, premiumJpy: 8140, july2027IncreaseJpy: 880,
      advance: ex21(17920),
      partialFareJpy: { west: 14720, sanyo: 14720, 'sanyo-kyushu': 14720 },
      partialJuly2027IncreaseJpy: { west: 700, sanyo: 700, 'sanyo-kyushu': 700 },
    },
  ),
  corridor(
    'tokyo-hiroshima', '东京', '广岛', [KT, CS], 'shinkansen',
    '东海道・山阳新干线 Nozomi', 19760, [],
    RAIL_SOURCES.nozomi, '区域券覆盖新大阪以西时，东海道区间仍需购票。',
    {
      premiumService: true, premiumJpy: 6500, july2027IncreaseJpy: 860,
      advance: ex21(15390),
      partialFareJpy: { west: 14720, sanyo: 14720, 'sanyo-kyushu': 14720, 'kansai-hiroshima': 14720 },
      partialJuly2027IncreaseJpy: { west: 700, sanyo: 700, 'sanyo-kyushu': 700, 'kansai-hiroshima': 700 },
    },
  ),
  corridor(
    'tokyo-okayama', '东京', '冈山', [KT, CS], 'shinkansen',
    '东海道・山阳新干线 Nozomi', 17770, [],
    RAIL_SOURCES.nozomi, '通常期指定席。西日本券仅能抵扣其适用的山阳区间。',
    {
      premiumService: true, premiumJpy: 5930, july2027IncreaseJpy: 760,
      advance: ex21(14250),
      partialFareJpy: {
        wide: 14720, 'kansai-hokuriku': 14720, 'kansai-hiroshima': 14720,
        sanyo: 14720, west: 14720, 'sanyo-kyushu': 14720,
      },
      partialJuly2027IncreaseJpy: {
        wide: 700, 'kansai-hokuriku': 700, 'kansai-hiroshima': 700,
        sanyo: 700, west: 700, 'sanyo-kyushu': 700,
      },
    },
  ),
  corridor(
    'tokyo-osaka', '东京', '新大阪', [KT, KS], 'shinkansen',
    '东海道新干线 Nozomi', 14720, [],
    RAIL_SOURCES.nozomi, '区域券不覆盖东海道新干线。全国券可改乘光号。',
    { premiumService: true, premiumJpy: 4960, july2027IncreaseJpy: 700, advance: ex21(12980) },
  ),
  corridor(
    'tokyo-kyoto', '东京', '京都', [KT, KS], 'shinkansen',
    '东海道新干线 Nozomi', 14170, [],
    RAIL_SOURCES.nozomi, '北陆拱形券仅适用于经北陆的路线。',
    { premiumService: true, premiumJpy: 4960, july2027IncreaseJpy: 700, advance: ex21(12430) },
  ),
  corridor(
    'tokyo-nagoya', '东京', '名古屋', [KT, CB], 'shinkansen',
    '东海道新干线 Nozomi', 11300, [],
    RAIL_SOURCES.nozomi, '通常期普通车指定席。',
    { premiumService: true, premiumJpy: 4180, july2027IncreaseJpy: 580, advance: ex21(10370) },
  ),
  corridor(
    'nagoya-kyoto', '名古屋', '京都', [CB, KS], 'shinkansen',
    '东海道新干线 Nozomi', 5910, [],
    RAIL_SOURCES.nozomi, '通常期普通车指定席。',
    { premiumService: true, premiumJpy: 2530, july2027IncreaseJpy: 270 },
  ),
  corridor(
    'nagoya-osaka', '名古屋', '新大阪', [CB, KS], 'shinkansen',
    '东海道新干线 Nozomi', 6680, [],
    RAIL_SOURCES.nozomi, '可改乘适用全国券的光号。',
    { premiumService: true, premiumJpy: 2530, july2027IncreaseJpy: 270 },
  ),
  corridor(
    'nagoya-hakata', '名古屋', '博多', [CB, KY], 'shinkansen',
    '东海道・山阳新干线 Nozomi', 19310, [],
    RAIL_SOURCES.nozomi, '西日本券覆盖山阳段时，补购名古屋至新大阪。',
    {
      premiumService: true, premiumJpy: 6500, july2027IncreaseJpy: 450,
      advance: ex21(14640),
      partialFareJpy: { sanyo: 6680, west: 6680, 'sanyo-kyushu': 6680 },
      partialJuly2027IncreaseJpy: { sanyo: 270, west: 270, 'sanyo-kyushu': 270 },
    },
  ),
  corridor(
    'tokyo-kamakura', '东京', '镰仓', [KT, KT], 'local-rail',
    'JR 横须贺线', 1040, EAST,
    RAIL_SOURCES.kamakura, '普通车纸票，IC 票价为 1,034 日元。江之电另计。',
    { reservationRequired: false },
  ),
  corridor(
    'osaka-kyoto', '新大阪', '京都', [KS, KS], 'local-rail',
    'JR 京都线新快速', 580, KANSAI,
    RAIL_SOURCES.kyotoLocal, '约 25 分钟，普通车无需预约。新干线是另一种票价。',
    { reservationRequired: false },
  ),
  corridor(
    'osaka-kyoto-bullet', '新大阪', '京都', [KS, KS], 'shinkansen',
    '东海道新干线 Hikari／Kodama 自由席', 1450, [],
    RAIL_SOURCES.osakaKyoto, '光号或回声号自由席。通常期指定席 2,870 日元。',
    { reservationRequired: false },
  ),
  corridor(
    'osaka-okayama', '新大阪', '冈山', [KS, CS], 'shinkansen',
    '山阳新干线 Sakura', 6140, OKAYAMA,
    RAIL_SOURCES.sakura, '樱号通常期指定席。改乘 Nozomi 时全国券加价 2,530 日元。',
    { premiumJpy: 2530 },
  ),
  corridor(
    'osaka-hiroshima', '新大阪', '广岛', [KS, CS], 'shinkansen',
    '山阳新干线 Sakura', 10420, HIROSHIMA,
    RAIL_SOURCES.sakura, '关西广域及关西北陆券仅覆盖至冈山。',
    { premiumJpy: 4170, partialFareJpy: { wide: 6140, 'kansai-hokuriku': 6140 } },
  ),
  corridor(
    'osaka-hakata', '新大阪', '博多', [KS, KY], 'shinkansen',
    '山阳新干线 Sakura', 15280, SANYO,
    RAIL_SOURCES.sakura, '樱号通常期指定席。全国券乘樱号无需另付专用利用券。',
    {
      premiumJpy: 4960,
      partialFareJpy: { wide: 12630, 'kansai-hokuriku': 12630, 'kansai-hiroshima': 9100 },
    },
  ),
  corridor(
    'okayama-hiroshima', '冈山', '广岛', [CS, CS], 'shinkansen',
    '山阳新干线 Sakura', 6140, HIROSHIMA,
    RAIL_SOURCES.sakura, '樱号通常期指定席。关西广域券不覆盖本段。',
    { premiumJpy: 2530 },
  ),
  corridor(
    'okayama-hakata', '冈山', '博多', [CS, KY], 'shinkansen',
    '山阳新干线 Sakura', 12630, SANYO,
    RAIL_SOURCES.okayamaHakata, '樱号指定席。Nozomi／Mizuho 指定席通常期 13,370 日元。',
    { premiumJpy: 4960, partialFareJpy: { 'kansai-hiroshima': 9100 } },
  ),
  corridor(
    'hiroshima-hakata', '广岛', '博多', [CS, KY], 'shinkansen',
    '山阳新干线 Sakura', 9100, SANYO,
    RAIL_SOURCES.sakura, '樱号普通车指定席。',
    { premiumJpy: 4170 },
  ),
  corridor(
    'kyoto-hakata', '京都', '博多', [KS, KY], 'shinkansen',
    '东海道・山阳新干线 Nozomi', 16780, [],
    RAIL_SOURCES.nozomi, '京都至新大阪属于东海道新干线，西日本券持有人可改走 JR 京都线。',
    {
      premiumService: true, premiumJpy: 5390, july2027IncreaseJpy: 400,
      partialFareJpy: { west: 3080, sanyo: 3080, 'sanyo-kyushu': 3080 },
      partialJuly2027IncreaseJpy: { west: 120, sanyo: 120, 'sanyo-kyushu': 120 },
    },
  ),
  corridor(
    'hakata-kumamoto', '博多', '熊本', [KY, KY], 'shinkansen',
    '九州新干线 Sakura', 5840, KYUSHU_NORTH,
    RAIL_SOURCES.kumamoto, '九州网络早特 7 浮动价格为 3,900 至 4,800 日元。',
    {
      premiumJpy: 2890,
      northKyushuExpressJpy: 3420,
      advance: advance(
        '九州网络早特 7', 4800, 7, RAIL_SOURCES.kumamoto,
        '采用公布价格区间上端，须提前 7 日预订指定列车。',
      ),
    },
  ),
  corridor(
    'hakata-nagasaki', '博多', '长崎', [KY, KY], 'shinkansen',
    '接力海鸥特急＋西九州新干线 Kamome', 6490, KYUSHU_NORTH,
    RAIL_SOURCES.nagasaki, '在武雄温泉同站换乘，通常期普通车指定席，北九州券连续换乘计一次。',
    {
      northKyushuExpressJpy: 3190,
      advance: advance(
        '海鸥网络早特 7', 3400, 7, RAIL_SOURCES.nagasakiBooking,
        '限配额和指定车次，购票后不能自由变更。另有早特 3 和一般网络票。',
      ),
    },
  ),
  corridor(
    'hakata-kagoshima', '博多', '鹿儿岛中央', [KY, KY], 'shinkansen',
    '九州新干线 Sakura', 11950, ['all-kyushu'],
    RAIL_SOURCES.sakura, '全九州券覆盖全段。北九州券仅至熊本，跨界另购车票。',
    {
      premiumJpy: 5150,
      partialFareJpy: { 'north-kyushu': 7970, 'sanyo-kyushu': 7970 },
    },
  ),
  corridor(
    'hakata-kokura', '博多', '小仓', [KY, KY], 'shinkansen',
    '山阳新干线 Sakura', 3460, SANYO,
    RAIL_SOURCES.sakura, '本段由 JR 西日本运营，单独的 JR 九州周游券不可乘。',
  ),
  corridor(
    'okayama-takamatsu', '冈山', '高松', [CS, CS], 'local-rail',
    'JR 濑户大桥线 Marine Liner', 1660,
    ['wide', 'sanyo', 'sanyo-kyushu'],
    RAIL_SOURCES.okayamaTakamatsu, '快速列车普通车自由席。四国券北界为儿岛。',
    {
      reservationRequired: false,
      partialFareJpy: { shikoku: 510, west: 1090, 'kansai-hokuriku': 1090 },
    },
  ),
  corridor(
    'okayama-kojima', '冈山', '儿岛', [CS, CS], 'local-rail',
    'JR 濑户大桥线普通车', 510, OKAYAMA,
    RAIL_SOURCES.okayamaKojima, '普通列车基本车资。四国券从儿岛开始有效。',
    { reservationRequired: false },
  ),
  corridor(
    'okayama-matsuyama', '冈山', '松山', [CS, CS], 'limited-express',
    '特急 Shiokaze 潮风号', 7350, [],
    RAIL_SOURCES.shiokaze, '通常期指定席。2027-03-13 起全车指定席。四国券需另付冈山至儿岛。',
    {
      partialFareJpy: {
        shikoku: 1800, west: 6800, 'kansai-hokuriku': 6800,
        wide: 6800, 'kansai-hiroshima': 6800, sanyo: 6800, 'sanyo-kyushu': 6800,
      },
      advance: advance(
        'e5489 トク割 WEB', 5900, 1, RAIL_SOURCES.matsuyamaDiscount,
        '最晚前一日购买，当前公布乘车期至 2027-03-31。',
        'through-march-2027',
      ),
    },
  ),
  corridor(
    'kojima-matsuyama', '儿岛', '松山', [CS, CS], 'limited-express',
    '特急 Shiokaze 潮风号', 6800, ['shikoku'],
    RAIL_SOURCES.kojimaMatsuyama, '通常期指定席，四国铁路周游券适用。',
  ),
  corridor(
    'kyoto-kanazawa', '京都', '金泽', [KS, CB], 'limited-express',
    'Thunderbird 雷鸟号＋北陆新干线', 7720, HOKURIKU,
    RAIL_SOURCES.thunderbird, '在敦贺换乘。早特价格由 3,550 日元电子票和 1,960 日元在来线车资组成。',
    {
      advance: advance(
        '北陆・关西无纸票早特 7', 5510, 7, RAIL_SOURCES.hokurikuDiscount,
        '含在来线基本车资，限对应列车，当前公布乘车期至 2027-03-31。',
        'through-march-2027',
      ),
    },
  ),
  corridor(
    'osaka-kanazawa', '大阪', '金泽', [KS, CB], 'limited-express',
    'Thunderbird 雷鸟号＋北陆新干线', 9410, HOKURIKU,
    RAIL_SOURCES.thunderbird, '大阪站出发，在敦贺换乘，普通车指定席。',
    {
      advance: advance(
        '北陆・关西无纸票早特 7', 6710, 7, RAIL_SOURCES.hokurikuDiscount,
        '包括 4,400 日元电子票和 2,310 日元在来线车资。',
        'through-march-2027',
      ),
    },
  ),
  corridor(
    'nagoya-kanazawa', '名古屋', '金泽', [CB, CB], 'limited-express',
    'Shirasagi 白鹭号＋北陆新干线', 9080, [],
    RAIL_SOURCES.shirasagi, '经米原、敦贺换乘，跨 JR 东海及 JR 西日本。',
  ),
  corridor(
    'nagoya-gero', '名古屋', '下吕', [CB, CB], 'limited-express',
    'JR 高山本线特急 Hida', 4700, [],
    RAIL_SOURCES.hida, '普通车指定席，JR 西日本区域券不覆盖整段。',
  ),
  corridor(
    'nagoya-takayama', '名古屋', '高山', [CB, CB], 'limited-express',
    'JR 高山本线特急 Hida', 6140, [],
    RAIL_SOURCES.hida, '普通车指定席，前往白川乡的巴士应另付。',
  ),
  corridor(
    'gifu-takayama', '岐阜', '高山', [CB, CB], 'limited-express',
    'JR 高山本线特急 Hida', 5030, [],
    RAIL_SOURCES.hida, '普通车指定席，不含樽见铁道。',
  ),
  corridor(
    'kanazawa-toyama', '金泽', '富山', [CB, CB], 'shinkansen',
    '北陆新干线 Tsurugi', 3390, HOKURIKU,
    RAIL_SOURCES.hakutaka, '通常期普通车指定席，自由席为 2,860 日元。',
  ),
  corridor(
    'tokyo-kanazawa', '东京', '金泽', [KT, CB], 'shinkansen',
    '北陆新干线 Kagayaki', 14600, ['arch'],
    RAIL_SOURCES.kagayaki, '光辉号全车指定席，东日本与西日本的运营边界为上越妙高。',
    {
      partialFareJpy: { east: 6250, west: 9660, 'kansai-hokuriku': 9660 },
    },
  ),
  corridor(
    'kanazawa-joetsu', '金泽', '上越妙高', [CB, CB], 'shinkansen',
    '北陆新干线 Hakutaka 自由席', 5720, HOKURIKU,
    RAIL_SOURCES.hakutaka, '自由席票价，通常期指定席 6,250 日元。',
    { reservationRequired: false },
  ),
  corridor(
    'joetsu-yuzawa', '上越妙高', '越后汤泽', [CB, CB], 'local-rail',
    '越后心跳铁道＋北越急行＋JR', 2150, ['east'],
    RAIL_SOURCES.hokuhoku, '经直江津、犀潟和六日町。全国券仍需支付两段非 JR 铁路费用。',
    {
      nationalOutsideJpy: 1710,
      reservationRequired: false,
    },
  ),
  corridor(
    'kanazawa-yuzawa', '金泽', '越后汤泽', [CB, CB], 'shinkansen',
    '北陆新干线＋越后心跳铁道＋北越急行', 7870, [],
    RAIL_SOURCES.hokuhoku, '按金泽至上越妙高自由席 5,720 日元与后续分段票 2,150 日元相加。可在分界站拆段使用多张券。',
    {
      nationalOutsideJpy: 1710,
      partialFareJpy: { east: 5720, west: 2150, arch: 2150, 'kansai-hokuriku': 2150 },
      reservationRequired: false,
    },
  ),
  corridor(
    'kanazawa-yuzawa-takasaki', '金泽', '越后汤泽', [CB, CB], 'shinkansen',
    '北陆新干线＋上越新干线，经高崎', 14860, [],
    RAIL_SOURCES.kanazawaYuzawa, '经高崎换乘的全 JR 自由席路线。与经直江津的路线择一计费。',
    { reservationRequired: false },
  ),
  corridor(
    'tokyo-yuzawa', '东京', '越后汤泽', [KT, CB], 'shinkansen',
    '上越新干线 Toki／Tanigawa', 6900, EAST,
    RAIL_SOURCES.toki, '通常期普通车指定席。',
  ),
  corridor(
    'omiya-yuzawa', '大宫', '越后汤泽', [KT, CB], 'shinkansen',
    '上越新干线 Toki／Tanigawa', 6360, EAST,
    RAIL_SOURCES.toki, '经大宫转东北新干线可减少折返。',
  ),
  corridor(
    'tokyo-sendai', '东京', '仙台', [KT, TH], 'shinkansen',
    '东北新干线 Hayabusa', 11630, EAST,
    RAIL_SOURCES.hayabusa, '通常期隼号指定席，全车指定席。',
  ),
  corridor(
    'tokyo-morioka', '东京', '盛冈', [KT, TH], 'shinkansen',
    '东北新干线 Hayabusa', 15450, EAST,
    RAIL_SOURCES.hayabusa, '2026 年运价调整后的通常期指定席。',
  ),
  corridor(
    'sendai-morioka', '仙台', '盛冈', [TH, TH], 'shinkansen',
    '东北新干线 Hayabusa', 6900, TOHOKU,
    RAIL_SOURCES.hayabusa, '通常期隼号指定席。',
  ),
  corridor(
    'sendai-aomori', '仙台', '新青森', [TH, TH], 'shinkansen',
    '东北新干线 Hayabusa', 11640, TOHOKU,
    RAIL_SOURCES.hayabusa, '通常期隼号指定席。',
  ),
  corridor(
    'tokyo-aomori', '东京', '新青森', [KT, TH], 'shinkansen',
    '东北新干线 Hayabusa', 18110, EAST,
    RAIL_SOURCES.hayabusa, '2026-03-14 起通常期纸票，普通电子票为 17,910 日元。',
    { partialFareJpy: { 'tohoku-south': 11630 } },
  ),
  corridor(
    'omiya-aomori', '大宫', '新青森', [KT, TH], 'shinkansen',
    '东北新干线 Hayabusa', 17370, EAST,
    RAIL_SOURCES.hayabusa, '通常期隼号指定席。',
  ),
  corridor(
    'aomori-local', '新青森', '青森', [TH, TH], 'local-rail',
    'JR 奥羽本线', 199, TOHOKU,
    RAIL_SOURCES.aomori, 'IC 基本车资。青森站至渡轮码头的接驳另计。',
    { reservationRequired: false },
  ),
  corridor(
    'aomori-hokuto', '新青森', '新函馆北斗', [TH, HK], 'shinkansen',
    '北海道新干线 Hayabusa／Hayate', 8050, STRAIT,
    RAIL_SOURCES.hokkaidoDiscount, '通过青函隧道，北海道铁路周游券不覆盖本段。',
  ),
  corridor(
    'tokyo-hokuto', '东京', '新函馆北斗', [KT, HK], 'shinkansen',
    '东北・北海道新干线 Hayabusa', 24200, ['east-south'],
    RAIL_SOURCES.hokkaidoDiscount, '2026 年调整后普通车指定席，基本电子票 24,000 日元。',
    { partialFareJpy: { east: 8050, 'tohoku-south': 11630 } },
  ),
  corridor(
    'hokuto-hakodate', '新函馆北斗', '函馆', [HK, HK], 'local-rail',
    'JR 函馆本线 Hakodate Liner', 470, SOUTH,
    RAIL_SOURCES.hakodateLiner, '函馆市区与新干线车站之间的普通车接驳。',
    { reservationRequired: false },
  ),
  corridor(
    'hakodate-sapporo', '函馆', '札幌', [HK, HK], 'limited-express',
    'JR 特急 Hokuto 北斗号', 9770, SOUTH,
    RAIL_SOURCES.hokkaidoFares, '全车指定席。预购优惠按公布区间上端测算。',
    { advance: northernAdvance(8790) },
  ),
  corridor(
    'hokuto-sapporo', '新函馆北斗', '札幌', [HK, HK], 'limited-express',
    'JR 特急 Hokuto 北斗号', 9770, SOUTH,
    RAIL_SOURCES.hokkaidoFares, '札幌至新函馆北斗，换乘新干线时使用。',
    { advance: northernAdvance(8790) },
  ),
  corridor(
    'sapporo-otaru', '札幌', '小樽', [HK, HK], 'local-rail',
    'JR 函馆本线普通／快速', 800, SOUTH,
    RAIL_SOURCES.otaru, '普通车自由席，不含付费指定席。',
    { reservationRequired: false },
  ),
  corridor(
    'sapporo-asahikawa', '札幌', '旭川', [HK, HK], 'limited-express',
    'JR 特急 Lilac／Kamui', 5440, NORTH,
    RAIL_SOURCES.hokkaidoDiscount, '普通车指定席，南北海道区域券不覆盖至旭川。',
    { advance: northernAdvance(4340) },
  ),
  corridor(
    'sapporo-noboribetsu', '札幌', '登别', [HK, HK], 'limited-express',
    'JR 特急 Hokuto／Suzuran', 4890, SOUTH,
    RAIL_SOURCES.hokkaidoFares, '普通车指定席，登别站至温泉街巴士另付。',
  ),
  corridor(
    'sapporo-wakkanai', '札幌', '稚内', [HK, HK], 'limited-express',
    'JR 特急 Soya 宗谷号', 11420, NORTH,
    RAIL_SOURCES.hokkaidoDiscount, '公布的早鸟价格区间为 6,270 至 10,270 日元。宗谷岬巴士另付。',
    { advance: northernAdvance(10270) },
  ),
  corridor(
    'asahikawa-wakkanai', '旭川', '稚内', [HK, HK], 'limited-express',
    'JR 特急 Sarobetsu／Soya', 9220, NORTH,
    RAIL_SOURCES.hokkaidoDiscount, '普通车指定席，冬季留意降雪停运。',
    { advance: northernAdvance(8290) },
  ),
  corridor(
    'sapporo-abashiri', '札幌', '网走', [HK, HK], 'limited-express',
    'JR 特急 Okhotsk 鄂霍次克号', 10870, NORTH,
    RAIL_SOURCES.hokkaidoDiscount, '公布的早鸟价格区间为 5,430 至 9,780 日元。',
    { advance: northernAdvance(9780) },
  ),
  corridor(
    'asahikawa-abashiri', '旭川', '网走', [HK, HK], 'limited-express',
    'JR 特急 Okhotsk', 8890, NORTH,
    RAIL_SOURCES.hokkaidoDiscount, '普通车指定席。',
    { advance: northernAdvance(7990) },
  ),
  corridor(
    'sapporo-kushiro', '札幌', '钏路', [HK, HK], 'limited-express',
    'JR 特急 Ozora 大空号', 10320, NORTH,
    RAIL_SOURCES.hokkaidoFares, '普通车指定席，南北海道区域券不覆盖道东。',
  ),
  corridor(
    'seikan', '青森', '函馆', [TH, HK], 'ferry',
    '青函渡轮 Seikan Ferry', 2700, [],
    RAIL_SOURCES.seikan, '成人普通旅客单程，10 月至次年 5 月 2,700 日元，6 至 9 月 3,200 日元。码头接驳另计。',
    { nationalCovered: false, summerFareJpy: 3200, reservationRequired: false },
  ),
  corridor(
    'tsugaru', '青森', '函馆', [TH, HK], 'ferry',
    '津轻海峡渡轮 Standard', 3160, [],
    RAIL_SOURCES.tsugaru, '另一家运营商。2027-03-31 前 A／B／C 期为 3,160／3,720／4,150 日元，4 月起为 4,000／4,500／5,500 日元。按所选时期的 A 期基准计算。',
    { nationalCovered: false, reservationRequired: false },
  ),
  corridor(
    'takamatsu-naoshima', '高松', '直岛', [CS, CS], 'ferry',
    '四国汽船 高松港－宫浦港普通渡轮', 680, [],
    RAIL_SOURCES.naoshima, '成人步行旅客普通渡轮单程，高速客船另售。',
    { nationalCovered: false, reservationRequired: false },
  ),
  corridor(
    'takamatsu-naoshima-fast', '高松', '直岛', [CS, CS], 'ferry',
    '四国汽船 高松港－宫浦港高速客船', 1590, [],
    RAIL_SOURCES.naoshima, '成人高速客船单程，注意大风停航及班次调整。',
    { nationalCovered: false, reservationRequired: false },
  ),
  corridor(
    'wakkanai-rishiri', '稚内', '利尻岛', [HK, HK], 'ferry',
    'Heart Land Ferry 稚内－鸳泊', 3590, [],
    RAIL_SOURCES.heartland, '二等成人单程。已公布至 2027 年 3 月的票价，后续燃油调整金需再查。',
    { nationalCovered: false, reservationRequired: false },
  ),
  corridor(
    'wakkanai-rebun', '稚内', '礼文岛', [HK, HK], 'ferry',
    'Heart Land Ferry 稚内－香深', 3950, [],
    RAIL_SOURCES.heartland, '二等成人单程。风浪可能影响离岛行程。',
    { nationalCovered: false, reservationRequired: false },
  ),
  corridor(
    'rishiri-rebun', '利尻岛', '礼文岛', [HK, HK], 'ferry',
    'Heart Land Ferry 鸳泊／沓形－香深', 1800, [],
    RAIL_SOURCES.heartland, '二等成人单程。两岛之间的直达船须核对乘船日期及港口。',
    { nationalCovered: false, reservationRequired: false },
  ),
  corridor(
    'miyajima-in', '宫岛口', '宫岛', [CS, CS], 'ferry',
    'JR 西日本宫岛渡轮・入岛', 300, HIROSHIMA,
    RAIL_SOURCES.miyajima, '船费 200 日元及入岛访问税 100 日元，持适用周游券仍需支付访问税。',
    {
      nationalCovered: true, mandatoryJpy: 100, oneWayOnly: true,
      reservationRequired: false,
    },
  ),
  corridor(
    'miyajima-out', '宫岛', '宫岛口', [CS, CS], 'ferry',
    'JR 西日本宫岛渡轮・离岛', 200, HIROSHIMA,
    RAIL_SOURCES.miyajima, '离岛方向不再收取访问税。仅适用 JR 西日本运营的航班。',
    { nationalCovered: true, oneWayOnly: true, reservationRequired: false },
  ),
];

const FARE_BY_ID = new Map<string, RailCorridorFare>(
  RAIL_CORRIDOR_FARES.map((fare): [string, RailCorridorFare] => [fare.id, fare]),
);

const RAIL_MODES = new Set<TransportMode>([
  'shinkansen', 'limited-express', 'local-rail', 'scenic-rail', 'sleeper-train',
]);

const PRIVATE_OPERATOR =
  /江之电|江ノ電|江之電|江ノ島電鉄|enoden|小田急|odakyu|京阪|京阪電車|京阪电车|keihan|阪急|hankyu|阪神電車|阪神电车|近鉄|近铁|kintetsu|南海電鉄|南海电铁|nankai|樽見|樽见|tarumi|津軽鉄道|津轻铁道|伊予鉄|伊予铁|iyotetsu|道南いさりび|道南渔火|東京メトロ|东京地铁|地下鉄|地铁|地下鐵|地下铁|私鉄|私铁|metro|subway|京王電鉄|京王电铁|西武鉄道|西武铁道|秩父鉄道|秩父铁道|長崎電気軌道|长崎电气轨道|松大汽船/i;

const PREMIUM_PATTERN = /nozomi|mizuho|のぞみ|みずほ|希望号|希望號|瑞穗号|瑞穂号|瑞穗號/i;
const NORTH_PATTERN = /稚内|稚內|宗谷|网走|網走|利尻|礼文|禮文|wakkanai|abashiri|rebun|rishiri|soya\b/i;
const NAGASAKI_PATTERN = /长崎|長崎|nagasaki/i;
const EHIME_PATTERN = /松山|爱媛|愛媛|今治|道后温泉|道後温泉|matsuyama|ehime|imabari/i;

const STATION_ALIASES: Record<string, readonly string[]> = {
  东京: ['東京', 'tokyo', 'tōkyō'],
  新大阪: ['shin-osaka', 'shinosaka', 'shinōsaka'],
  大阪: ['osaka', 'ōsaka'],
  京都: ['kyoto', 'kyōto'],
  名古屋: ['nagoya'],
  镰仓: ['鎌倉', 'kamakura'],
  博多: ['hakata', '福冈博多', '福岡博多'],
  熊本: ['kumamoto'],
  长崎: ['長崎', 'nagasaki'],
  鹿儿岛中央: ['鹿児島中央', '鹿兒島中央', 'kagoshimachuo', 'kagoshimachūō'],
  小仓: ['小倉', 'kokura'],
  冈山: ['岡山', 'okayama'],
  广岛: ['広島', '廣島', 'hiroshima'],
  高松: ['takamatsu'],
  儿岛: ['児島', '兒島', 'kojima'],
  松山: ['matsuyama', '伊予松山'],
  直岛: ['直島', 'naoshima', '宮浦', '宫浦', 'miyanoura'],
  宫岛口: ['宮島口', 'miyajimaguchi'],
  宫岛: ['宮島', 'miyajima'],
  金泽: ['金沢', '金澤', 'kanazawa'],
  富山: ['toyama'],
  高山: ['takayama'],
  下吕: ['下呂', 'gero'],
  岐阜: ['gifu'],
  上越妙高: ['joetsumyoko', 'jōetsumyōkō'],
  越后汤泽: ['越後湯沢', '越後湯澤', 'echigoyuzawa'],
  大宫: ['大宮', 'omiya', 'ōmiya'],
  仙台: ['sendai'],
  盛冈: ['盛岡', 'morioka'],
  新青森: ['shinaomori'],
  青森: ['aomori'],
  新函馆北斗: ['新函館北斗', 'shinhakodatehokuto'],
  函馆: ['函館', 'hakodate'],
  札幌: ['sapporo'],
  旭川: ['asahikawa'],
  小樽: ['otaru'],
  稚内: ['稚內', 'wakkanai'],
  网走: ['網走', 'abashiri'],
  钏路: ['釧路', 'kushiro'],
  登别: ['登別', 'noboribetsu'],
  利尻岛: ['利尻島', '利尻', '鴛泊', '鸳泊', '沓形', 'rishiri', 'oshidomari'],
  礼文岛: ['礼文島', '禮文島', '礼文', '禮文', '香深', 'rebun', 'kafuka'],
};

function cleanStation(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/^\s*jr\s*/i, '')
    .replace(/[\s・·‐‑–—-]/g, '')
    .replace(/(?:station|駅前|车站|車站|駅|站|港|码头|碼頭)$/i, '');
}

const STATION_INDEX = new Map<string, string>();
for (const [name, aliases] of Object.entries(STATION_ALIASES)) {
  STATION_INDEX.set(cleanStation(name), name);
  for (const alias of aliases) STATION_INDEX.set(cleanStation(alias), name);
}

function station(value: string): string {
  const key = cleanStation(value);
  return STATION_INDEX.get(key) ?? key;
}

function money(value: number): number {
  return Number.isFinite(value)
    ? Math.max(0, Math.min(1000000000, Math.round(value)))
    : 0;
}

function integer(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function normalizeRegions(regions: readonly RegionId[]): RegionId[] {
  const selected = new Set(regions);
  return REGION_ORDER.filter((region) => selected.has(region));
}

function requiredCorridor(id: string): RailCorridorFare {
  const fare = FARE_BY_ID.get(id);
  if (!fare) throw new Error(`未登记的铁路区间 ${id}`);
  return fare;
}

export function isRailTransport(mode: TransportMode): boolean {
  return RAIL_MODES.has(mode);
}

export function getRailPassPrice(
  product: RailPassProduct,
  options: RailPassOptions = {},
): number {
  if (
    product.alternatePriceJpy !== null &&
    (
      (product.family === 'national' && options.nationalAgency) ||
      (product.family === 'hokkaido' && options.hokkaidoAtStation)
    )
  ) {
    return product.alternatePriceJpy;
  }
  return product.priceJpy;
}

export function getRailCorridorPrice(
  fare: RailCorridorFare,
  options: RailPassOptions = {},
): number {
  if (fare.id === 'tsugaru' && options.period && options.period !== 'current') {
    return 4000;
  }
  const base =
    options.season === 'summer' && fare.summerFareJpy !== undefined
      ? fare.summerFareJpy
      : fare.fareJpy;
  return base + (options.period === 'july-2027' ? fare.july2027IncreaseJpy ?? 0 : 0);
}

export function isAdvanceFareAvailable(
  offer: RailAdvanceFare,
  period: RailFarePeriod = 'current',
): boolean {
  if (offer.availability === 'through-march-2027') return period === 'current';
  if (offer.availability === 'before-july-2027') return period !== 'july-2027';
  return true;
}

export function identifyRailCorridor(
  leg: Pick<TransportLeg, 'from' | 'to' | 'mode' | 'lineName' | 'note'>,
): RailCorridorFare | null {
  const from = station(leg.from);
  const to = station(leg.to);
  if (!from || !to || from === to) return null;
  const matches = RAIL_CORRIDOR_FARES.filter((fare) => {
    const direction =
      (fare.from === from && fare.to === to) ||
      (!fare.oneWayOnly && fare.from === to && fare.to === from);
    if (!direction) return false;
    if (leg.mode === 'ferry') return fare.mode === 'ferry';
    return isRailTransport(leg.mode) && fare.mode !== 'ferry';
  });
  if (matches.length === 0) return null;

  const line = `${leg.lineName} ${leg.note}`;
  if (matches.some((fare) => fare.id === 'kanazawa-yuzawa')) {
    if (/高崎|takasaki|上越新幹線|上越新干线/i.test(line)) {
      return requiredCorridor('kanazawa-yuzawa-takasaki');
    }
    if (/直江津|上越妙高|北越急行|ほくほく|hokuhoku|心跳铁道|トキめき/i.test(line)) {
      return requiredCorridor('kanazawa-yuzawa');
    }
    return null;
  }
  if (matches.some((fare) => fare.id === 'seikan')) {
    return requiredCorridor(/津轻海峡|津軽海峡|tsugaru/i.test(line) ? 'tsugaru' : 'seikan');
  }
  if (matches.some((fare) => fare.id === 'takamatsu-naoshima')) {
    return requiredCorridor(
      /高速|express|fast/i.test(line) ? 'takamatsu-naoshima-fast' : 'takamatsu-naoshima',
    );
  }
  if (matches.some((fare) => fare.id === 'osaka-kyoto')) {
    return requiredCorridor(
      leg.mode === 'shinkansen' || /新幹線|新干线|shinkansen/i.test(leg.lineName)
        ? 'osaka-kyoto-bullet'
        : 'osaka-kyoto',
    );
  }

  const first = matches[0];
  if (!first) return null;
  if (first.mode === 'ferry') {
    if (
      first.id.startsWith('miyajima') &&
      !/jr|西日本旅客鉄道/i.test(leg.lineName)
    ) {
      return null;
    }
    return first;
  }
  if (leg.mode === 'sleeper-train') return null;
  if (
    first.mode === 'shinkansen' &&
    leg.mode === 'local-rail' &&
    !/新幹線|新干线|shinkansen/i.test(leg.lineName)
  ) {
    return null;
  }
  return first;
}

function detectFeature(leg: TransportLeg): RailTripFeature {
  const endpoints = `${leg.from} ${leg.to}`;
  const route = `${endpoints} ${leg.lineName}`;
  if (NORTH_PATTERN.test(route)) return leg.mode === 'ferry' ? 'islands' : 'north';
  if (leg.mode === 'ferry') return 'ferry';
  if (NAGASAKI_PATTERN.test(endpoints)) return 'nagasaki';
  if (EHIME_PATTERN.test(endpoints)) return 'ehime';
  return 'base';
}

function importedEligibility(leg: TransportLeg, fare: RailCorridorFare | null): boolean {
  if (!leg.passCovered) return false;
  if (leg.mode === 'ferry') {
    return !!fare?.nationalCovered && /jr|西日本旅客鉄道/i.test(leg.lineName);
  }
  if (!isRailTransport(leg.mode) || leg.mode === 'sleeper-train') return false;
  if (PRIVATE_OPERATOR.test(leg.lineName)) return false;
  if (
    !fare &&
    /北越急行|ほくほく|心跳铁道|トキめき|越后汤泽.*金泽|金泽.*越后汤泽/i.test(
      `${leg.lineName} ${leg.from} ${leg.to}`,
    )
  ) {
    return false;
  }
  return true;
}

function detectPremium(leg: TransportLeg, fare: RailCorridorFare | null): boolean {
  if (leg.mode !== 'shinkansen' && fare?.mode !== 'shinkansen') return false;
  if (PREMIUM_PATTERN.test(leg.lineName)) return true;
  if (/hikari|kodama|sakura|tsubame|ひかり|こだま|さくら|つばめ|光号|樱号|回声号/i.test(leg.lineName)) {
    return false;
  }
  return !!fare?.premiumService;
}

function projectDay(day: number, oldDays: number, newDays: number): number {
  if (oldDays <= 1 || newDays <= 1) return 1;
  return integer(1 + ((day - 1) * (newDays - 1)) / (oldDays - 1), 1, newDays);
}

export function scanRailItinerary(days: readonly DayPlan[]): RailItinerarySnapshot {
  const ordered = days
    .map((plan, index) => ({
      plan,
      index,
      day: Number.isFinite(plan.day) && plan.day >= 1 ? Math.round(plan.day) : index + 1,
    }))
    .sort((a, b) => a.day - b.day || a.index - b.index);

  const regions = new Set<RegionId>();
  const legs: RailTripLeg[] = [];
  let includeHokkaidoNorth = false;
  let includeKyushu = false;
  let includeShikoku = false;
  let includeFerry = false;
  let transportTotalJpy = 0;
  let railTotalJpy = 0;
  let ferryTotalJpy = 0;
  let invalidFareCount = 0;
  let adjustedDayCount = 0;

  const lastDay = ordered.reduce((max, entry) => Math.max(max, entry.day), 0);
  const sourceSpan = Math.max(lastDay, ordered.length, 1);
  const totalDays = integer(sourceSpan, 7, 35);

  for (const entry of ordered) {
    const { plan, index } = entry;
    regions.add(plan.region);
    const day = sourceSpan > 35 ? projectDay(entry.day, sourceSpan, 35) : entry.day;
    if (day !== plan.day) adjustedDayCount += 1;
    const baseText = `${plan.baseCity} ${plan.title} ${plan.subtitle}`;
    if (plan.region === HK && NORTH_PATTERN.test(baseText)) includeHokkaidoNorth = true;
    if (plan.region === KY && NAGASAKI_PATTERN.test(baseText)) includeKyushu = true;
    if (plan.region === CS && EHIME_PATTERN.test(baseText)) includeShikoku = true;

    for (let i = 0; i < plan.transports.length; i += 1) {
      const leg = plan.transports[i]!;
      const raw = leg.costJpy;
      if (!Number.isFinite(raw) || raw < 0) invalidFareCount += 1;
      const costJpy = money(raw);
      const fare = identifyRailCorridor(leg);
      const feature = detectFeature(leg);
      const eligible = importedEligibility(leg, fare);
      const reservedSeat =
        !/自由席|non[- ]?reserved|unreserved/i.test(leg.lineName) &&
        (leg.reservationRequired === true ||
          leg.mode === 'shinkansen' ||
          leg.mode === 'limited-express');

      if (feature === 'north' || feature === 'islands') includeHokkaidoNorth = true;
      if (feature === 'nagasaki') includeKyushu = true;
      if (feature === 'ehime') includeShikoku = true;
      if (leg.mode === 'ferry') includeFerry = true;

      transportTotalJpy += costJpy;
      if (isRailTransport(leg.mode)) railTotalJpy += costJpy;
      if (leg.mode === 'ferry') ferryTotalJpy += costJpy;

      legs.push({
        id: `itinerary-${index}-${i}`,
        day,
        originalDay: entry.day,
        region: plan.region,
        from: leg.from,
        to: leg.to,
        lineName: leg.lineName,
        mode: leg.mode,
        costJpy,
        originalCostJpy: costJpy,
        corridor: fare,
        feature,
        source: 'itinerary',
        passCovered: eligible,
        premiumService: detectPremium(leg, fare),
        reservedSeat,
        note: leg.note,
      });
    }
  }

  return {
    activeRegions: normalizeRegions(Array.from(regions)),
    totalDays,
    includeHokkaidoNorth,
    includeKyushu,
    includeShikoku,
    includeFerry,
    legs,
    sourceDays: ordered.length,
    transportTotalJpy,
    railTotalJpy,
    ferryTotalJpy,
    otherTotalJpy: transportTotalJpy - railTotalJpy - ferryTotalJpy,
    invalidFareCount,
    adjustedDayCount,
  };
}

const HUBS: Record<RegionId, string> = {
  kanto: '东京',
  kyushu: '博多',
  'chugoku-shikoku': '冈山',
  kansai: '新大阪',
  chubu: '金泽',
  tohoku: '新青森',
  hokkaido: '札幌',
};

const TO_TOKYO: Record<RegionId, readonly string[]> = {
  kanto: [],
  kyushu: ['tokyo-hakata'],
  'chugoku-shikoku': ['tokyo-okayama'],
  kansai: ['tokyo-osaka'],
  chubu: ['tokyo-kanazawa'],
  tohoku: ['tokyo-aomori'],
  hokkaido: ['hokuto-sapporo', 'tokyo-hokuto'],
};

const TO_OSAKA: Partial<Record<RegionId, readonly string[]>> = {
  kanto: ['tokyo-osaka'],
  kyushu: ['osaka-hakata'],
  'chugoku-shikoku': ['osaka-okayama'],
  kansai: [],
};

function transferRoute(from: RegionId, to: RegionId, ferry: boolean): string[] {
  if (from === to) return [];
  if (to === KY) return ['tokyo-hakata'];
  if (to === CS) return from === KY ? ['okayama-hakata'] : ['tokyo-okayama'];
  if (to === KS) return [...(TO_OSAKA[from] ?? [])];
  if (to === CB) {
    if (from === KT) return ['tokyo-kanazawa'];
    return [...(TO_OSAKA[from] ?? []), 'osaka-kyoto', 'kyoto-kanazawa'];
  }
  if (to === TH) {
    if (from === CB) {
      return ['kanazawa-joetsu', 'joetsu-yuzawa', 'omiya-yuzawa', 'omiya-aomori'];
    }
    return [...TO_TOKYO[from], 'tokyo-aomori'];
  }
  if (to === HK) {
    if (from === TH && ferry) return ['aomori-local', 'seikan', 'hakodate-sapporo'];
    const approach = from === TH
      ? ['aomori-hokuto']
      : [...TO_TOKYO[from], 'tokyo-hokuto'];
    return [...approach, 'hokuto-hakodate', 'hakodate-sapporo'];
  }
  return [...TO_TOKYO[from]];
}

function makeFareLeg(
  id: string,
  fare: RailCorridorFare,
  reverse: boolean,
  day: number,
  region: RegionId,
  feature: RailTripFeature,
  source: 'estimate' | 'added',
  options: RailPassOptions,
): RailTripLeg {
  const costJpy = getRailCorridorPrice(fare, options);
  const isReverse = reverse && !fare.oneWayOnly;
  return {
    id,
    day,
    originalDay: day,
    region,
    from: isReverse ? fare.to : fare.from,
    to: isReverse ? fare.from : fare.to,
    lineName: fare.lineName,
    mode: fare.mode,
    costJpy,
    originalCostJpy: costJpy,
    corridor: fare,
    feature,
    source,
    passCovered: fare.nationalCovered || fare.regionalPasses.length > 0,
    premiumService: !!fare.premiumService,
    reservedSeat: !!fare.reservationRequired,
    note: fare.note,
  };
}

function manualSchedule(input: RailPassInput, options: RailPassOptions): RailTripLeg[] {
  const selected = normalizeRegions(input.activeRegions);
  if (!selected.length) return [];
  const totalDays = integer(input.totalDays, 7, 35);
  const blocks: RailTripLeg[][] = [];
  const counters = new Map<string, number>();
  let current = HUBS[selected[0]!];

  function append(region: RegionId, ids: readonly string[], feature: RailTripFeature): void {
    if (!ids.length) return;
    const block: RailTripLeg[] = [];
    for (const id of ids) {
      const fare = requiredCorridor(id);
      const reverse = fare.to === current && !fare.oneWayOnly;
      if (fare.from !== current && !reverse) {
        throw new Error(`线路衔接错误 ${current} → ${fare.from}／${fare.to}`);
      }
      const countKey = `${region}-${feature}-${id}`;
      const count = (counters.get(countKey) ?? 0) + 1;
      counters.set(countKey, count);
      const leg = makeFareLeg(
        `estimate-${countKey}-${count}`, fare, reverse, 1, region, feature, 'estimate', options,
      );
      block.push(leg);
      current = leg.to;
    }
    blocks.push(block);
  }

  for (let i = 0; i < selected.length; i += 1) {
    const region = selected[i]!;
    const previous = selected[i - 1];
    const next = selected[i + 1];

    if (previous) {
      const route = transferRoute(previous, region, input.includeFerry);
      if (region === HK && route.length > 1) {
        append(region, route.slice(0, -1), 'transfer');
        append(region, route.slice(-1), 'transfer');
      } else if (region === TH && previous === CB) {
        append(region, route.slice(0, 2), 'transfer');
        append(region, route.slice(2), 'transfer');
      } else {
        append(region, route, 'transfer');
      }
    }

    if (region === KT) {
      append(KT, ['tokyo-kamakura', 'tokyo-kamakura'], 'base');
    } else if (region === KY) {
      append(KY, ['hakata-kumamoto', 'hakata-kumamoto'], 'base');
      if (input.includeKyushu) {
        append(KY, ['hakata-nagasaki'], 'nagasaki');
        append(KY, ['hakata-nagasaki'], 'nagasaki');
      }
    } else if (region === CS) {
      append(CS, ['okayama-takamatsu'], 'base');
      if (input.includeFerry) {
        append(CS, ['takamatsu-naoshima', 'takamatsu-naoshima'], 'ferry');
      }
      append(CS, ['okayama-takamatsu'], 'base');
      if (input.includeShikoku) {
        append(CS, ['okayama-matsuyama'], 'ehime');
        append(CS, ['okayama-matsuyama'], 'ehime');
      }
    } else if (region === KS) {
      if (next !== CB || selected.length === 1) {
        append(KS, ['osaka-kyoto', 'osaka-kyoto'], 'base');
      }
    } else if (region === CB) {
      append(CB, ['kanazawa-toyama', 'kanazawa-toyama'], 'base');
    } else if (region === TH) {
      if (selected.length === 1 || i === 0) {
        append(TH, ['sendai-aomori'], 'base');
        append(TH, ['sendai-aomori'], 'base');
      } else if (next !== HK || !input.includeFerry) {
        append(TH, ['aomori-local', 'aomori-local'], 'base');
      }
    } else if (region === HK) {
      if (selected.length === 1) {
        append(HK, ['hakodate-sapporo'], 'base');
        append(HK, ['hakodate-sapporo'], 'base');
      }
      append(HK, ['sapporo-otaru', 'sapporo-otaru'], 'base');
      if (input.includeHokkaidoNorth) {
        append(HK, ['sapporo-wakkanai'], 'north');
        if (input.includeFerry) {
          append(HK, ['wakkanai-rishiri'], 'islands');
          append(HK, ['rishiri-rebun'], 'islands');
          append(HK, ['wakkanai-rebun'], 'islands');
        }
        append(HK, ['sapporo-wakkanai'], 'north');
        append(HK, ['sapporo-abashiri'], 'north');
        append(HK, ['sapporo-abashiri'], 'north');
      }
    }
  }

  const last = selected[selected.length - 1]!;
  if (selected[0] === KT && last !== KT) {
    append(last, TO_TOKYO[last], 'transfer');
  }

  const result: RailTripLeg[] = [];
  for (let i = 0; i < blocks.length; i += 1) {
    const day = blocks.length <= 1
      ? 1
      : 1 + Math.round((i * (totalDays - 1)) / (blocks.length - 1));
    for (const leg of blocks[i]!) {
      result.push({ ...leg, day, originalDay: day });
    }
  }
  return result;
}

function featureEnabled(leg: RailTripLeg, input: RailPassInput): boolean {
  if (leg.mode === 'ferry' && !input.includeFerry) return false;
  if ((leg.feature === 'north' || leg.feature === 'islands') && !input.includeHokkaidoNorth) {
    return false;
  }
  if (leg.feature === 'nagasaki' && !input.includeKyushu) return false;
  if (leg.feature === 'ehime' && !input.includeShikoku) return false;
  return true;
}

function shouldSupplement(leg: RailTripLeg, snapshot: RailItinerarySnapshot): boolean {
  if (leg.feature === 'transfer') return false;
  if (!snapshot.activeRegions.includes(leg.region)) return true;
  if (leg.feature === 'north') return !snapshot.includeHokkaidoNorth;
  if (leg.feature === 'nagasaki') return !snapshot.includeKyushu;
  if (leg.feature === 'ehime') return !snapshot.includeShikoku;
  if (leg.feature === 'ferry') return !snapshot.includeFerry;
  if (leg.feature === 'islands') {
    return !snapshot.includeFerry || !snapshot.includeHokkaidoNorth;
  }
  return false;
}

function allocateAmount(weights: readonly number[], amount: number): number[] {
  const total = weights.reduce((sum, value) => sum + value, 0);
  if (!weights.length) return [];
  let cumulative = 0;
  let allocated = 0;
  return weights.map((weight, index) => {
    cumulative += weight;
    const next = index === weights.length - 1
      ? amount
      : Math.round(amount * (total > 0 ? cumulative / total : (index + 1) / weights.length));
    const value = next - allocated;
    allocated = next;
    return value;
  });
}

function calibrateSingleTotal(
  legs: readonly RailTripLeg[],
  targetJpy: number,
): RailTripLeg[] {
  if (!legs.length) {
    if (targetJpy === 0) return [];
    return [{
      id: 'unallocated-total',
      day: 1,
      originalDay: 1,
      region: KT,
      from: '自定义',
      to: '全程交通',
      lineName: '未分配至具体区间的交通费',
      mode: 'bus',
      costJpy: targetJpy,
      originalCostJpy: targetJpy,
      feature: 'base',
      source: 'unallocated',
      corridor: null,
      passCovered: false,
      premiumService: false,
      reservedSeat: false,
      note: '未提供区间信息，不能直接认定为可用周游券抵扣的车资。',
    }];
  }

  const fixed = legs.map((leg) => leg.passCovered
    ? Math.min(leg.costJpy, leg.corridor?.mandatoryJpy ?? 0)
    : leg.costJpy);
  const variable = legs.map((leg, index) => leg.costJpy - fixed[index]!);
  const fixedTotal = fixed.reduce((sum, value) => sum + value, 0);
  const variableTotal = variable.reduce((sum, value) => sum + value, 0);

  if (variableTotal === 0 || targetJpy < fixedTotal) {
    const apportioned = allocateAmount(
      variableTotal === 0 ? legs.map((leg) => leg.costJpy) : fixed,
      targetJpy,
    );
    return legs.map((leg, index) => ({ ...leg, costJpy: apportioned[index]! }));
  }

  const apportioned = allocateAmount(variable, targetJpy - fixedTotal);
  return legs.map((leg, index) => ({
    ...leg,
    costJpy: fixed[index]! + apportioned[index]!,
  }));
}

export function buildRailTrip(
  input: RailPassInput,
  options: RailPassOptions = {},
): RailTripLeg[] {
  const totalDays = integer(input.totalDays, 7, 35);
  const active = new Set(normalizeRegions(input.activeRegions));
  const manual = manualSchedule(input, options);
  const snapshot = options.imported;
  let legs: RailTripLeg[];

  if (snapshot) {
    legs = snapshot.legs
      .filter((leg) => active.has(leg.region) && featureEnabled(leg, input))
      .map((leg) => ({
        ...leg,
        day: projectDay(leg.day, snapshot.totalDays, totalDays),
      }));
    for (const leg of manual) {
      if (shouldSupplement(leg, snapshot)) legs.push(leg);
    }
  } else {
    legs = manual;
  }

  for (const extra of options.additions ?? []) {
    const fare = FARE_BY_ID.get(extra.corridorId);
    if (!fare) continue;
    const reverse = extra.reverse && !fare.oneWayOnly;
    const region = reverse ? fare.regions[1] : fare.regions[0];
    legs.push(makeFareLeg(
      extra.id, fare, reverse, integer(extra.day, 1, totalDays),
      region, 'base', 'added', options,
    ));
  }

  legs = legs
    .filter((leg) => !options.edits?.[leg.id]?.excluded)
    .map((leg) => {
      const edit = options.edits?.[leg.id];
      return {
        ...leg,
        costJpy: edit?.costJpy !== undefined && Number.isFinite(edit.costJpy)
          ? money(edit.costJpy)
          : leg.costJpy,
        day: edit?.day !== undefined
          ? integer(edit.day, 1, totalDays)
          : integer(leg.day, 1, totalDays),
      };
    })
    .sort((a, b) => a.day - b.day);

  if (
    input.customSingleFareJpy !== undefined &&
    Number.isFinite(input.customSingleFareJpy) &&
    input.customSingleFareJpy >= 0
  ) {
    return calibrateSingleTotal(legs, money(input.customSingleFareJpy));
  }
  return legs;
}

interface CashPrice {
  amount: number;
  offer: RailAdvanceFare | null;
}

function cashPrice(leg: RailTripLeg, options: RailPassOptions): CashPrice {
  const offer = leg.corridor?.advance;
  const lead = integer(options.advanceDays ?? 21, 0, 365) + leg.day - 1;
  const usable =
    options.allowEarlyBird !== false &&
    !options.edits?.[leg.id]?.disableAdvance &&
    leg.passCovered &&
    !!offer &&
    offer.priceJpy < leg.costJpy &&
    lead >= offer.daysBefore &&
    isAdvanceFareAvailable(offer, options.period ?? 'current');

  if (usable && offer) return { amount: offer.priceJpy, offer };
  return { amount: leg.costJpy, offer: null };
}

interface PassQuote {
  due: number;
  withoutReservation: number;
  surcharge: number;
  reason: string;
  usesReservation: boolean;
}

function noCoverage(amount: number): PassQuote {
  return {
    due: amount,
    withoutReservation: amount,
    surcharge: 0,
    reason: '本券不抵扣此段',
    usesReservation: false,
  };
}

const LOCAL_COVERAGE: readonly {
  stations: readonly string[];
  families: readonly RegionalRailPassFamily[];
}[] = [
  {
    stations: ['札幌', '小樽', '函馆', '新函馆北斗', '登别', '苫小牧', '南千岁', '新千岁机场'],
    families: SOUTH,
  },
  {
    stations: ['札幌', '小樽', '旭川', '稚内', '网走', '钏路', '富良野', '美瑛', '北见', '带广'],
    families: NORTH,
  },
  {
    stations: ['东京', '品川', '横滨', '镰仓', '大宫', '上野', '新宿', '涩谷', '池袋', '秋叶原', '千叶'],
    families: EAST,
  },
  {
    stations: ['仙台', '盛冈', '新青森', '青森', '八户', '秋田', '弘前', '花卷', '新花卷'],
    families: TOHOKU,
  },
  {
    stations: ['京都', '大阪', '新大阪', '神户', '奈良', '宇治', '天王寺', '关西机场'],
    families: KANSAI,
  },
  {
    stations: ['博多', '长崎', '熊本', '佐贺', '武雄温泉', '嬉野温泉', '大分', '别府'],
    families: KYUSHU_NORTH,
  },
  {
    stations: ['松山', '高松', '今治', '高知', '德岛', '丸龟', '儿岛'],
    families: ['shikoku'],
  },
];

function inferredRegionalCoverage(leg: RailTripLeg, family: RegionalRailPassFamily): boolean {
  if (leg.corridor || leg.mode === 'shinkansen' || leg.mode === 'ferry') return false;
  if (!/jr|旅客鉄道|旅客铁道/i.test(leg.lineName)) return false;
  const from = station(leg.from);
  const to = station(leg.to);
  if (!from || !to || from === to) return false;
  return LOCAL_COVERAGE.some((area) =>
    area.families.includes(family) &&
    area.stations.includes(from) &&
    area.stations.includes(to),
  );
}

function quoteFor(
  product: RailPassProduct,
  leg: RailTripLeg,
  cash: number,
  options: RailPassOptions,
): PassQuote {
  const fare = leg.corridor;
  if (!leg.passCovered || cash <= 0) return noCoverage(cash);

  let outside = 0;
  let surcharge = 0;
  let reason = '券内普通车';
  const mandatory = fare?.mandatoryJpy ?? 0;

  if (product.family === 'national') {
    if (fare && !fare.nationalCovered) return noCoverage(cash);
    if (!fare && !isRailTransport(leg.mode)) return noCoverage(cash);
    outside = fare?.nationalOutsideJpy ?? 0;
    if (outside > 0) reason = '非 JR 接续区间另付';
    if (leg.premiumService) {
      if (options.switchToIncludedTrains) {
        reason = '改乘适用全国券的光号、樱号或回声号';
      } else if (fare?.premiumJpy !== undefined) {
        surcharge = fare.premiumJpy;
        reason = '全国券另购 Nozomi／Mizuho 专用利用券';
      } else {
        return noCoverage(cash);
      }
    }
    if (mandatory > 0) reason = '船费由券抵扣，访问税另付';
  } else {
    const family = product.family;
    const full = fare?.regionalPasses.includes(family) || inferredRegionalCoverage(leg, family);
    if (!full) {
      const partial = fare?.partialFareJpy?.[family];
      if (partial === undefined) return noCoverage(cash);
      outside = partial;
      if (options.period === 'july-2027') {
        outside += fare?.partialJuly2027IncreaseJpy?.[family] ?? 0;
      }
      reason = '区域券覆盖部分区间，余段另购车票';
    } else if (leg.premiumService) {
      reason = '适用区域券内的新干线，无全国券专用加价';
    } else if (mandatory > 0) {
      reason = '船费由券抵扣，访问税另付';
    } else if (!fare) {
      reason = '按 JR 线路及两端车站匹配区域';
    }
  }

  const due = outside + mandatory + surcharge;
  if (due >= cash) return noCoverage(cash);

  const usesReservation =
    product.reservationLimit !== null &&
    leg.reservedSeat &&
    (leg.mode === 'shinkansen' || leg.mode === 'limited-express');

  let withoutReservation = due;
  if (usesReservation) {
    const extra = fare?.northKyushuExpressJpy;
    withoutReservation = extra === undefined ? cash : Math.min(cash, due + extra);
  }

  return { due, withoutReservation, surcharge, reason, usesReservation };
}

interface Candidate {
  id: string;
  product: RailPassProduct;
  price: number;
  start: number;
  end: number;
  lastIndex: number;
  upperGain: number;
  quotes: readonly PassQuote[];
}

interface Holding {
  candidate: Candidate;
  remaining: number;
}

interface Assignment {
  candidate: Candidate;
  quote: PassQuote;
  paid: number;
  usedReservation: boolean;
}

interface Decision {
  cost: number;
  passCount: number;
  assignment: Assignment | null;
  next: Decision | null;
}

const END_DECISION: Decision = {
  cost: 0,
  passCount: 0,
  assignment: null,
  next: null,
};

const IMPOSSIBLE_DECISION: Decision = {
  cost: Number.POSITIVE_INFINITY,
  passCount: Number.POSITIVE_INFINITY,
  assignment: null,
  next: null,
};

function preferDecision(candidate: Decision, current: Decision): boolean {
  if (candidate.cost !== current.cost) return candidate.cost < current.cost;
  if (candidate.passCount !== current.passCount) return candidate.passCount < current.passCount;
  return false;
}

/**
 * 按每段实际发生的日期求解。
 * 状态保存仍然有效的不同券种及其剩余指定席次数。
 * 同一券种不能在有效期重叠时重复启用，不同券种可以在同一天使用。
 * 一段联程票只使用一张券，已拆分的独立区间可分别匹配不同周游券。
 */
function optimizePurchases(
  legs: readonly RailTripLeg[],
  cash: readonly CashPrice[],
  products: readonly RailPassProduct[],
  options: RailPassOptions,
): Array<Assignment | null> {
  const n = legs.length;
  if (!n) return [];

  const openings: Candidate[][] = Array.from({ length: n }, () => []);
  const suffix = new Array<number>(n + 1).fill(0);
  const quoteCache = new Map<RailPassFamily, PassQuote[]>();
  const days = Array.from(new Set(legs.map((leg) => leg.day)));

  for (let i = n - 1; i >= 0; i -= 1) {
    suffix[i] = suffix[i + 1]! + cash[i]!.amount;
  }

  for (const product of products) {
    const price = getRailPassPrice(product, options);
    let quotes = quoteCache.get(product.family);
    if (!quotes) {
      quotes = legs.map((leg, index) => quoteFor(product, leg, cash[index]!.amount, options));
      quoteCache.set(product.family, quotes);
    }

    for (const start of days) {
      const end = start + product.validDays - 1;
      let potential = 0;
      let lastIndex = -1;
      const openAt: number[] = [];

      for (let i = 0; i < n; i += 1) {
        const leg = legs[i]!;
        if (leg.day < start) continue;
        if (leg.day > end) break;
        const saving = cash[i]!.amount - quotes[i]!.due;
        if (saving <= 0) continue;
        potential += saving;
        lastIndex = i;
        if (leg.day === start) openAt.push(i);
      }

      if (!openAt.length) continue;
      const candidate: Candidate = {
        id: `${product.id}@${start}`,
        product,
        price,
        start,
        end,
        lastIndex,
        upperGain: potential - price,
        quotes,
      };
      for (const index of openAt) openings[index]!.push(candidate);
    }
  }

  for (const list of openings) {
    list.sort((a, b) =>
      b.upperGain - a.upperGain ||
      a.price - b.price ||
      a.product.validDays - b.product.validDays ||
      a.id.localeCompare(b.id),
    );
  }

  const memo = new Map<string, Decision>();

  function solve(index: number, holdings: readonly Holding[], mustBuy: boolean): Decision {
    if (index >= n) return mustBuy ? IMPOSSIBLE_DECISION : END_DECISION;
    const active = holdings.filter((entry) => entry.candidate.lastIndex >= index);
    const key = `${index}|${mustBuy ? 1 : 0}|${active
      .map((entry) => `${entry.candidate.id}:${entry.remaining}`)
      .sort()
      .join(',')}`;
    const cached = memo.get(key);
    if (cached) return cached;

    const ordinaryCash = cash[index]!.amount;
    let bestPaid = ordinaryCash;
    let ordinaryUse: Assignment | null = null;

    for (const holding of active) {
      const candidate = holding.candidate;
      const quote = candidate.quotes[index]!;
      const availablePrice = quote.usesReservation ? quote.withoutReservation : quote.due;
      if (availablePrice < bestPaid) {
        bestPaid = availablePrice;
        ordinaryUse = {
          candidate,
          quote,
          paid: availablePrice,
          usedReservation: false,
        };
      }
    }

    const tail = solve(index + 1, active, mustBuy);
    let best: Decision = {
      cost: bestPaid + tail.cost,
      passCount: tail.passCount,
      assignment: ordinaryUse,
      next: tail,
    };

    for (let h = 0; h < active.length; h += 1) {
      const holding = active[h]!;
      const candidate = holding.candidate;
      const quote = candidate.quotes[index]!;
      if (!quote.usesReservation || holding.remaining <= 0 || quote.due >= bestPaid) continue;
      const updated = active.slice();
      updated[h] = { candidate, remaining: holding.remaining - 1 };
      const future = solve(index + 1, updated, mustBuy);
      const choice: Decision = {
        cost: quote.due + future.cost,
        passCount: future.passCount,
        assignment: { candidate, quote, paid: quote.due, usedReservation: true },
        next: future,
      };
      if (preferDecision(choice, best)) best = choice;
    }

    for (const candidate of openings[index]!) {
      if (active.some((entry) => entry.candidate.product.family === candidate.product.family)) {
        continue;
      }
      if (candidate.upperGain <= 0 && (!mustBuy || best.cost <= suffix[index]!)) continue;

      const quote = candidate.quotes[index]!;
      if (quote.due >= bestPaid) continue;

      const limit = candidate.product.reservationLimit;
      const addPurchase = (paid: number, usesSeat: boolean): void => {
        if (paid >= bestPaid) return;
        const remaining = limit === null ? -1 : limit - (usesSeat ? 1 : 0);
        const future = solve(
          index + 1,
          [...active, { candidate, remaining }],
          false,
        );
        const choice: Decision = {
          cost: candidate.price + paid + future.cost,
          passCount: 1 + future.passCount,
          assignment: { candidate, quote, paid, usedReservation: usesSeat },
          next: future,
        };
        if (preferDecision(choice, best)) best = choice;
      };

      if (quote.usesReservation) {
        addPurchase(quote.due, true);
        if (quote.withoutReservation < bestPaid) {
          addPurchase(quote.withoutReservation, false);
        }
      } else {
        addPurchase(quote.due, false);
      }
    }

    memo.set(key, best);
    return best;
  }

  if (!openings.some((list) => list.length > 0)) {
    return Array.from({ length: n }, () => null);
  }

  let decision: Decision | null = solve(0, [], true);
  if (!Number.isFinite(decision.cost)) return Array.from({ length: n }, () => null);
  const assignments: Array<Assignment | null> = [];
  for (let i = 0; i < n; i += 1) {
    assignments.push(decision?.assignment ?? null);
    decision = decision?.next ?? null;
  }
  return assignments;
}

function selfPaidReason(leg: RailTripLeg): string {
  if (leg.mode === 'ferry' && !leg.passCovered) return '渡轮单独购票';
  if (leg.mode === 'sleeper-train') return '卧铺票价未拆分，保留全额';
  if (!isRailTransport(leg.mode) && leg.mode !== 'ferry') return '非铁路交通单独计费';
  if (!leg.passCovered) return '行程标注为自付或属于券外线路';
  if (!leg.corridor) return '未匹配完整区间，按行程金额计费';
  return '有效期外、券外区间或单买更合算';
}

const STRATEGY_NAMES: Record<RailStrategyId, string> = {
  national: '全国 JR Pass',
  regional: '区域周游券组合',
  single: '全程原价单买',
  advance: '单买＋早鸟',
};

function formatYen(value: number): string {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`;
}

function settleStrategy(
  id: RailStrategyId,
  legs: readonly RailTripLeg[],
  prices: readonly CashPrice[],
  assignments: readonly (Assignment | null)[],
  singleFareJpy: number,
): RailPassStrategy {
  const purchases = new Map<string, RailPassPurchase>();
  const items: RailLegPayment[] = [];
  let uncoveredJpy = 0;
  let surchargeJpy = 0;
  let advanceSavingsJpy = 0;

  for (let i = 0; i < legs.length; i += 1) {
    const leg = legs[i]!;
    const assignment = assignments[i];
    const cash = prices[i]!;
    if (assignment) {
      const { candidate, quote, paid, usedReservation } = assignment;
      let purchase = purchases.get(candidate.id);

      if (!purchase) {
        purchase = {
          id: candidate.id,
          product: candidate.product,
          startDay: candidate.start,
          endDay: candidate.end,
          priceJpy: candidate.price,
          coveredFareJpy: 0,
          savedJpy: -candidate.price,
          rideCount: 0,
          reservedSeatCount: 0,
          legIds: [],
        };
        purchases.set(candidate.id, purchase);
      }

      purchase.rideCount += 1;
      purchase.legIds.push(leg.id);
      purchase.coveredFareJpy += leg.costJpy - paid;
      purchase.savedJpy += cash.amount - paid;
      if (usedReservation) purchase.reservedSeatCount += 1;

      const surcharge = Math.min(paid, quote.surcharge);
      const outside = paid - surcharge;
      uncoveredJpy += outside;
      surchargeJpy += surcharge;

      let explanation = quote.reason;
      if (quote.usesReservation && !usedReservation && paid > quote.due) {
        explanation = '保留免费指定席次数，基本车资由券抵扣，另购特急券';
      }
      items.push({
        leg,
        passPurchaseId: candidate.id,
        passName: candidate.product.name,
        paidJpy: paid,
        outsideJpy: outside,
        surchargeJpy: surcharge,
        advanceSavingJpy: 0,
        advanceName: null,
        usedReservation,
        explanation,
      });
    } else {
      const saved = leg.costJpy - cash.amount;
      uncoveredJpy += cash.amount;
      advanceSavingsJpy += saved;
      items.push({
        leg,
        passPurchaseId: null,
        passName: null,
        paidJpy: cash.amount,
        outsideJpy: cash.amount,
        surchargeJpy: 0,
        advanceSavingJpy: saved,
        advanceName: cash.offer?.name ?? null,
        usedReservation: false,
        explanation: cash.offer
          ? `${cash.offer.name}，提前 ${cash.offer.daysBefore} 日`
          : id === 'single' ? '按原始单程票价' : selfPaidReason(leg),
      });
    }
  }

  const purchased = Array.from(purchases.values()).sort(
    (a, b) => a.startDay - b.startDay || a.product.name.localeCompare(b.product.name),
  );
  const passCostJpy = purchased.reduce((sum, purchase) => sum + purchase.priceJpy, 0);
  const totalCostJpy = passCostJpy + uncoveredJpy + surchargeJpy;
  const differenceJpy = singleFareJpy - totalCostJpy;
  const applicable =
    (id !== 'national' && id !== 'regional') || purchased.length > 0;

  const coverage = purchased.length
    ? purchased.map((purchase) =>
      `D${purchase.startDay}–D${purchase.endDay} ${purchase.product.name}`,
    ).join(' · ')
    : id === 'national' || id === 'regional'
      ? '没有可抵扣的区间，沿用单买费用'
      : id === 'advance'
        ? `${items.filter((item) => item.advanceSavingJpy > 0).length} 段采用限量优惠票`
        : `全部 ${legs.length} 段按原始票价`;

  const pros: string[] = [];
  const cons: string[] = [];
  if (differenceJpy > 0) pros.push(`相比原价单买节省 ${formatYen(differenceJpy)}`);
  if (advanceSavingsJpy > 0) pros.push(`券外早鸟优惠合计 ${formatYen(advanceSavingsJpy)}`);
  if (purchased.length) {
    pros.push(`${purchased.length} 张周游券，抵扣 ${purchased.reduce((sum, p) => sum + p.rideCount, 0)} 段`);
    cons.push('按连续自然日生效，需核对购买资格及座席预约。');
  }
  if (id === 'single') pros.push('不依赖周游券资格及早鸟配额。');
  if (id === 'advance' || advanceSavingsJpy > 0) cons.push('部分优惠票限制车次、配额及变更。');
  if (differenceJpy < 0) cons.push(`比原价单买多付 ${formatYen(-differenceJpy)}`);
  if (surchargeJpy > 0) cons.push(`专用利用券合计 ${formatYen(surchargeJpy)}`);
  if (!applicable) cons.push('所选交通没有找到可抵扣的对应周游券。');

  return {
    id,
    name: STRATEGY_NAMES[id],
    coverage,
    totalCostJpy,
    recommended: false,
    pros,
    cons,
    singleFareJpy,
    savingsJpy: Math.max(0, differenceJpy),
    differenceJpy,
    passCostJpy,
    uncoveredJpy,
    surchargeJpy,
    advanceSavingsJpy,
    applicable,
    purchases: purchased,
    items,
  };
}

/**
 * 以相同的交通段和单买口径比较各方案。
 * 默认比较四项，关闭早鸟后比较三项。
 * customSingleFareJpy 是全部交通的单买总额，优先保留固定自付项，
 * 剩余金额按可抵扣路段原价比例分配，最后一段吸收日元取整差额。
 */
export function calculatePassStrategies(
  input: RailPassInput,
  options: RailPassOptions = {},
): RailPassStrategy[] {
  const legs = buildRailTrip(input, options);
  const singleFareJpy = legs.reduce((sum, leg) => sum + leg.costJpy, 0);
  const standard: CashPrice[] = legs.map((leg) => ({ amount: leg.costJpy, offer: null }));
  const discounted = legs.map((leg) => cashPrice(leg, options));
  const noPass: Array<Assignment | null> = legs.map(() => null);

  const national = optimizePurchases(
    legs,
    discounted,
    RAIL_PASS_PRODUCTS.filter((product) => product.kind === 'national'),
    options,
  );
  const regional = optimizePurchases(
    legs,
    discounted,
    RAIL_PASS_PRODUCTS.filter((product) => product.kind === 'regional'),
    options,
  );

  const strategies: RailPassStrategy[] = [
    settleStrategy('single', legs, standard, noPass, singleFareJpy),
    settleStrategy('regional', legs, discounted, regional, singleFareJpy),
    settleStrategy('national', legs, discounted, national, singleFareJpy),
  ];
  if (options.allowEarlyBird !== false) {
    strategies.push(settleStrategy('advance', legs, discounted, noPass, singleFareJpy));
  }

  const tieOrder: Record<RailStrategyId, number> = {
    single: 0,
    advance: 1,
    regional: 2,
    national: 3,
  };

  strategies.sort((a, b) =>
    a.totalCostJpy - b.totalCostJpy ||
    Number(b.applicable) - Number(a.applicable) ||
    a.purchases.length - b.purchases.length ||
    tieOrder[a.id] - tieOrder[b.id],
  );

  const winner = strategies.find((strategy) => strategy.applicable);
  if (winner) winner.recommended = true;
  return strategies;
}
