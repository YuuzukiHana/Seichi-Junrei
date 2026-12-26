import type { StampDesignId } from './stamps';

export type Season = 'winter' | 'summer';

export type RegionId =
  | 'hokkaido'
  | 'tohoku'
  | 'kanto'
  | 'chubu'
  | 'kansai'
  | 'chugoku-shikoku'
  | 'kyushu';

export type SpotCategory =
  | 'pilgrimage'
  | 'nature'
  | 'sweets'
  | 'ferris-wheel'
  | 'night-view'
  | 'private-onsen'
  | 'transit'
  | 'suzuran';

export type SpecialThemeId =
  | 'ferris-wheel'
  | 'night-view'
  | 'sweets-parfait'
  | 'private-onsen'
  | 'suzuran';

export type WorkTier = 1 | 2 | 3 | 4 | 5;

export type WorkTag =
  | 'yuri'
  | 'band'
  | 'sweets'
  | 'gourmet'
  | 'kyoto'
  | 'kyoani'
  | 'literature'
  | 'galgame'
  | 'scenic'
  | 'camping'
  | 'island'
  | 'suzuran'
  | 'music'
  | 'romance'
  | 'mystery'
  | 'cinema';

export type TrainLiveryId =
  | 'shinkansen'
  | 'enoden'
  | 'tarumi'
  | 'tsugaru-stove'
  | 'nagasaki-tram'
  | 'sunrise-sleeper'
  | 'hokuto-hokkaido'
  | 'keihan-uji';

export type ViewId =
  | 'hero-atlas'
  | 'itinerary-studio'
  | 'works-wall'
  | 'suzuran-feature'
  | 'collections'
  | 'stamps-logistics';

export type CollectionTabId =
  | 'ferris-wheel'
  | 'night-view'
  | 'sweets-parfait'
  | 'private-onsen';

export interface SpotWorkRef {
  workId: string;
  titleZh: string;
  titleJa?: string;
  tier: WorkTier;
  tags: WorkTag[];
}

export interface FerrisWheelMeta {
  heightMeters: number;
  rideMinutes: number;
  nightRating: 1 | 2 | 3 | 4 | 5;
  gondolaNotes: string;
  lightingPalette: string;
}

export interface NightViewMeta {
  isJapanTop3: boolean;
  elevationMeters: number;
  ropewayOrAccess: string;
  bestSeasonNote: string;
  windWarning: string;
}

export interface SweetsMeta {
  signatureDish: string;
  avgBudgetJpy: number;
  queueWarning: string;
  pairingWork?: string;
}

export interface OnsenMeta {
  privateBathType: 'in-room-rotenburo' | 'reservable-kashikiri' | 'both';
  priceRangeJpy: string;
  bookingNotes: string;
  springQuality: string;
  highlight: string;
}

export interface SuzuranSpotMeta {
  chapter: string;
  storyDate: string;
  excerptQuote: string;
  motif: string;
}

export interface Spot {
  id: string;
  nameZh: string;
  nameJa: string;
  region: RegionId;
  prefecture: string;
  city: string;
  lat: number;
  lng: number;
  category: SpotCategory;
  secondaryCategories?: SpotCategory[];
  specialThemes?: SpecialThemeId[];
  works: SpotWorkRef[];
  animeScene: string;
  bestTime: string;
  access: string;
  openingHours: string;
  closedDays: string;
  tips: string;
  planB: string;
  stampDesignId: StampDesignId;
  googleMapsUrl: string;
  recommendedDurationMin?: number;
  estimatedCostJpy?: number;
  seasonSuitability?: 'winter' | 'summer' | 'all';
  isEasterEgg?: boolean;
  ferrisWheelMeta?: FerrisWheelMeta;
  nightViewMeta?: NightViewMeta;
  sweetsMeta?: SweetsMeta;
  onsenMeta?: OnsenMeta;
  suzuranMeta?: SuzuranSpotMeta;
}

export interface WorkCatalogEntry {
  id: string;
  titleZh: string;
  titleJa: string;
  tier: WorkTier;
  tags: WorkTag[];
  regions: RegionId[];
  primaryCities: string[];
  spotIds: string[];
  synopsisNote: string;
  hasVerifiedRealLocations: boolean;
  thematicEasterEggNote?: string;
}

export type TransportMode =
  | 'shinkansen'
  | 'limited-express'
  | 'local-rail'
  | 'scenic-rail'
  | 'sleeper-train'
  | 'ferry'
  | 'tram'
  | 'bus'
  | 'taxi'
  | 'walk'
  | 'ropeway';

export interface TransportLeg {
  from: string;
  to: string;
  mode: TransportMode;
  lineName: string;
  durationMin: number;
  costJpy: number;
  passCovered: boolean;
  reservationRequired?: boolean;
  note: string;
}

export interface HotelStay {
  nameZh: string;
  nameJa: string;
  area: string;
  isPrivateOnsen: boolean;
  privateBathType?: 'in-room-rotenburo' | 'reservable-kashikiri' | 'both';
  priceRangeJpy: string;
  estimatedNightJpy: number;
  bookingTip: string;
  poiId?: string;
}

export interface DaySpotItem {
  poiId: string;
  timeSlot: string;
  stayMinutes: number;
  highlight: string;
  mealOrDessertNote?: string;
  customNote?: string;
}

export interface LuggageForwardingNote {
  fromCity: string;
  toHotelArea: string;
  carrier: 'Yamato Takkyubin';
  estimatedJpy: number;
  tip: string;
}

export interface DayPlan {
  day: number;
  season: Season;
  /** Local civil date in Japan. Absent on undated templates and legacy plans. */
  dateISO?: string;
  dateLabel: string;
  title: string;
  subtitle: string;
  region: RegionId;
  baseCity: string;
  trainLivery: TrainLiveryId;
  paceSummary: string;
  weatherSeasonalNote: string;
  spots: DaySpotItem[];
  transports: TransportLeg[];
  hotel: HotelStay;
  luggageForwarding?: LuggageForwardingNote;
  dayPlanB: string;
  estimatedDailyCostJpy: number;
}

export interface PassComparisonOption {
  name: string;
  coverage: string;
  totalCostJpy: number;
  recommended: boolean;
  pros: string[];
  cons: string[];
}

export interface RecommendedTicketItem {
  name: string;
  priceJpy: number;
  validDays: string;
  usageDays: string;
  purchaseMethod: string;
}

export interface BookingDeadlineItem {
  daysBefore: number;
  item: string;
  channel: string;
  dayNumber: number;
  criticalNote: string;
}

export interface TakkyubinLeg {
  sendDay: number;
  receiveDay: number;
  fromCity: string;
  toCity: string;
  estimatedJpy: number;
  reason: string;
}

export interface BudgetBreakdownItem {
  category: 'rail-ferry' | 'daily-hotel' | 'private-onsen' | 'food-sweets' | 'tickets-misc';
  labelZh: string;
  amountJpy: number;
  note: string;
}

export interface SeasonLogistics {
  season: Season;
  dateWindow: string;
  strategySummary: string;
  passComparisons: PassComparisonOption[];
  recommendedTicketList: RecommendedTicketItem[];
  bookingCalendar: BookingDeadlineItem[];
  luggageStrategy: TakkyubinLeg[];
  budgetBreakdown: BudgetBreakdownItem[];
  totalBudgetJpy: number;
}

export interface SuzuranLocationExtract {
  id: string;
  poiId: string;
  nameZh: string;
  nameJa: string;
  region: RegionId;
  prefecture: string;
  chapter: string;
  storyDate: string;
  transportNote: string;
  atmosphere: string;
  excerptQuote: string;
}

export interface SuzuranExtract {
  titleJa: string;
  titleZh: string;
  sourcePath: string;
  lastRevised: string;
  protagonists: { name: string; role: string }[];
  coreMotifs: string[];
  fictionalHomeport: { name: string; note: string };
  realLocations: SuzuranLocationExtract[];
  literaryTimeline: { order: number; date: string; place: string; event: string }[];
}

export interface RegionMeta {
  id: RegionId;
  nameZh: string;
  nameJa: string;
  shortDesc: string;
  center: [number, number];
  zoom: number;
  winterColor: string;
  summerColor: string;
  defaultLivery: TrainLiveryId;
}

export const REGION_META: Record<RegionId, RegionMeta> = {
  hokkaido: {
    id: 'hokkaido',
    nameZh: '北海道',
    nameJa: '北海道',
    shortDesc: '支笏湖、樽前山、小樽运河、札幌摩天轮、函馆夜景与《铃兰》宗谷岬终章',
    center: [43.22, 142.25],
    zoom: 7,
    winterColor: '#6da9d8',
    summerColor: '#3f9d8c',
    defaultLivery: 'hokuto-hokkaido',
  },
  tohoku: {
    id: 'tohoku',
    nameZh: '东北',
    nameJa: '東北',
    shortDesc: '青森青函渡轮、五能线海岸列车、津轻暖炉列车、太宰治斜阳馆与花卷银河铁道',
    center: [40.25, 140.95],
    zoom: 7,
    winterColor: '#8aa9c7',
    summerColor: '#4e8f77',
    defaultLivery: 'tsugaru-stove',
  },
  kanto: {
    id: 'kanto',
    nameZh: '关东',
    nameJa: '関東',
    shortDesc: '东京乐队与百合圣地、秩父与奥秩父、镰仓江之岛海岸与横滨港摩天轮',
    center: [35.75, 139.55],
    zoom: 9,
    winterColor: '#5c7fa8',
    summerColor: '#2f82b8',
    defaultLivery: 'enoden',
  },
  chubu: {
    id: 'chubu',
    nameZh: '中部 · 北陆',
    nameJa: '中部・北陸',
    shortDesc: '岐阜《小市民》甜品、樽见铁道、大垣《声之形》、下吕私汤、白川乡与金泽',
    center: [36.15, 137.15],
    zoom: 8,
    winterColor: '#768db2',
    summerColor: '#5a9467',
    defaultLivery: 'tarumi',
  },
  kansai: {
    id: 'kansai',
    nameZh: '关西',
    nameJa: '関西',
    shortDesc: '京都宇治川抹茶芭菲、京阿尼圣地群、鸭川纳凉床、神户摩耶山夜景与友之岛',
    center: [34.82, 135.62],
    zoom: 9,
    winterColor: '#677fa1',
    summerColor: '#3d8b68',
    defaultLivery: 'keihan-uji',
  },
  'chugoku-shikoku': {
    id: 'chugoku-shikoku',
    nameZh: '中国 · 四国',
    nameJa: '中国・四国',
    shortDesc: '爱媛松山道后温泉私汤、《对我垂涎欲滴的非人少女》与濑户内海直岛/小豆岛渡轮',
    center: [34.15, 133.45],
    zoom: 8,
    winterColor: '#5d8ca3',
    summerColor: '#2788a8',
    defaultLivery: 'sunrise-sleeper',
  },
  kyushu: {
    id: 'kyushu',
    nameZh: '九州',
    nameJa: '九州',
    shortDesc: '长崎教会群与稻佐山三大夜景、佐贺嬉野私汤、熊本人吉与复古路面电车',
    center: [32.85, 130.35],
    zoom: 8,
    winterColor: '#6d829e',
    summerColor: '#3c8599',
    defaultLivery: 'nagasaki-tram',
  },
};

export const REGION_ORDER: RegionId[] = [
  'kanto',
  'kyushu',
  'chugoku-shikoku',
  'kansai',
  'chubu',
  'tohoku',
  'hokkaido',
];
