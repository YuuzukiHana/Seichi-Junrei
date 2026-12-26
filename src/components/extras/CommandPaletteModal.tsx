/// <reference types="vite/client" />

import * as React from 'react';
import { createPortal } from 'react-dom';
import {
  buildSpotExternalLinks,
  buildWorkExternalLinks,
  CURATED_PILGRIMAGE_PORTALS,
  CURATED_WORK_OFFICIAL_LINKS,
} from '../../data/external-links';
import type { ExternalLinkItem } from '../../data/external-links';
import { CANONICAL_WORK_LIST } from '../../data/work-ids';
import type { CanonicalWorkDef } from '../../data/work-ids';
import { REGION_META } from '../../types/travel';
import type {
  DayPlan,
  RegionId,
  Season,
  Spot,
  SpotCategory,
  WorkCatalogEntry,
  WorkTag,
  WorkTier,
  ViewId,
} from '../../types/travel';
import type { TravelStoreState } from '../../types/store';

/**
 * 将组件常驻挂载在应用根节点，以便关闭状态下仍可响应 Ctrl+K 和 ⌘+K。
 *
 * 接入采用 React 18、Vite 的静态 glob 转换，以及提供 getState 和 subscribe
 * 的旅行状态容器。数据模块与状态容器按契约字段识别，支持分地区文件和聚合导出。
 *
 * [Vite Glob Import](https://vite.dev/guide/features.html#glob-import)
 *
 * 本轮依据内联契约完成静态复核，未执行本机 TypeScript 编译或浏览器尺寸测试。
 */

export type CommandPaletteTool =
  | 'photo'
  | 'rail'
  | 'constellation'
  | 'packing'
  | 'collage'
  | 'passcalc'
  | 'sweets'
  | 'cinema';

export interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onOpenTool?: (tool: CommandPaletteTool) => void;
  onOpenStampModal?: (spot: Spot) => void;
  onLocateSpot?: (spot: Spot) => void;
}

interface TravelStoreApi {
  getState: () => TravelStoreState;
  subscribe: (listener: () => void) => () => void;
}

interface PaletteSources {
  store: TravelStoreApi | null;
  spots: Spot[];
  works: Map<string, WorkCatalogEntry>;
  days: Record<Season, DayPlan[]>;
}

type GroupId = 'spots' | 'works' | 'days' | 'commands' | 'portals';
type FilterId = GroupId | 'all';

type CommandAction =
  | { type: 'season'; value: Season }
  | { type: 'time'; value: 'day' | 'night' }
  | { type: 'view'; value: ViewId }
  | { type: 'tool'; value: CommandPaletteTool };

interface CommandDefinition {
  title: string;
  description: string;
  aliases: string;
  action: CommandAction;
}

type Target =
  | { group: 'spots'; spot: Spot }
  | { group: 'works'; work: CanonicalWorkDef }
  | { group: 'days'; day: DayPlan }
  | { group: 'commands'; command: CommandDefinition }
  | { group: 'portals'; link: ExternalLinkItem };

interface SearchEntry {
  key: string;
  title: string;
  description: string;
  names: string[];
  fields: string[];
  target: Target;
  links: ExternalLinkItem[];
}

interface ParsedQuery {
  active: boolean;
  terms: string[];
  combined: string;
  dayNumber: number | null;
  numericQuery: number | null;
}

interface ResultSection {
  group: GroupId;
  start: number;
  entries: SearchEntry[];
}

interface SearchResult {
  entries: SearchEntry[];
  sections: ResultSection[];
  counts: Record<GroupId, number>;
  matchingTotal: number;
}

const SOURCE_MODULES = import.meta.glob<Record<string, unknown>>(
  [
    '../../data/**/*.{ts,tsx,json}',
    '../../{store,stores,state}/**/*.{ts,tsx}',
    '../../{store,stores,state,travelStore,useTravelStore,travel-store}.{ts,tsx}',
    '../../hooks/{useTravelStore,travelStore,travel-store}.{ts,tsx}',
    '../../lib/{store,travelStore,useTravelStore,travel-store}.{ts,tsx}',
    '!../../data/external-links.ts',
    '!../../data/work-ids.ts',
    '!../../**/*.{test,spec,stories}.{ts,tsx}',
    '!../../**/*.d.ts',
    '!../../**/__tests__/**',
  ],
  { eager: true },
);

const GROUPS: ReadonlyArray<{
  id: GroupId;
  short: string;
  title: string;
}> = [
  { id: 'spots', short: '圣地', title: '圣地与旅行地点' },
  { id: 'works', short: '作品', title: '动画与小说作品' },
  { id: 'days', short: '日程', title: '冬夏日程' },
  { id: 'commands', short: '命令', title: '快捷命令' },
  { id: 'portals', short: '门户', title: '巡礼地图与交通实况' },
];

const GROUP_TITLES: Record<GroupId, string> = {
  spots: '圣地与旅行地点',
  works: '动画与小说作品',
  days: '冬夏日程',
  commands: '快捷命令',
  portals: '巡礼地图与交通实况',
};

const CATEGORY_LABELS: Record<SpotCategory, string> = {
  pilgrimage: '圣地巡礼',
  nature: '自然风景',
  sweets: '甜品',
  'ferris-wheel': '摩天轮',
  'night-view': '夜景',
  'private-onsen': '私汤温泉',
  transit: '交通',
  suzuran: '铃兰文学线',
};

const CATEGORY_TERMS: Record<SpotCategory, string> = {
  pilgrimage: '圣地 聖地 巡礼 取景地 舞台探訪 动画 动漫 原型',
  nature: '自然 风景 景色 海岸 山川 湖泊 公园 自然景観',
  sweets: '甜品 甜点 点心 芭菲 巴菲 蛋糕 咖啡 スイーツ パフェ 喫茶店',
  'ferris-wheel': '摩天轮 摩天輪 観覧車 游乐园 ferris wheel',
  'night-view': '夜景 夜色 夜景展望台 夜景スポット night view',
  'private-onsen': '私汤 私湯 温泉 露天风吕 貸切風呂 露天風呂 onsen',
  transit: '交通 车站 车站站台 鉄道 駅 港口 渡轮 渡船 列车',
  suzuran: '铃兰 鈴蘭 スズラン 余白 文学 小说 suzuran',
};

const TAG_LABELS: Record<WorkTag, string> = {
  yuri: '百合',
  band: '乐队',
  sweets: '甜品',
  gourmet: '美食',
  kyoto: '京都',
  kyoani: '京阿尼',
  literature: '文学',
  galgame: '视觉小说',
  scenic: '风景',
  camping: '露营',
  island: '岛屿',
  suzuran: '铃兰',
  music: '音乐',
  romance: '恋爱',
  mystery: '推理',
  cinema: '电影',
};

const TAG_TERMS: Record<WorkTag, string> = {
  yuri: '百合 ガールズラブ GL',
  band: '乐队 樂隊 バンド 少女乐队',
  sweets: '甜品 甜点 スイーツ パフェ 芭菲',
  gourmet: '美食 グルメ 饮食 料理',
  kyoto: '京都 宇治',
  kyoani: '京阿尼 京都动画 京都アニメーション 京アニ',
  literature: '文学 小说 小説 轻小说 文库',
  galgame: '视觉小说 游戏 美少女游戏 ノベルゲーム',
  scenic: '风景 自然 景色 風景',
  camping: '露营 露營 キャンプ',
  island: '岛屿 离岛 島 離島 海岛',
  suzuran: '铃兰 鈴蘭 スズラン 余白',
  music: '音乐 音樂 音楽 吹奏乐',
  romance: '恋爱 恋愛 爱情 青春',
  mystery: '推理 悬疑 ミステリー',
  cinema: '电影 映画 剧场版 劇場版',
};

const TIER_NAMES: Record<WorkTier, string> = {
  1: '第一档',
  2: '第二档',
  3: '第三档',
  4: '第四档',
  5: '第五档',
};

const SEASON_NAMES: Record<Season, string> = {
  winter: '冬季',
  summer: '夏季',
};

const SEASON_TERMS: Record<Season, string> = {
  winter: '冬季 冬天 冬 冬日 winter 雪季',
  summer: '夏季 夏天 夏 夏日 summer 暑期',
};

const WORK_ALIASES: Partial<Record<string, string>> = {
  'mygo': 'MyGO 迷子 少女乐队 邦邦 バンドリ 高松灯 高松燈 千早爱音',
  'adachi-shimamura': '安岛 安達 島村 安达 岛村 あだしま',
  'bocchi-the-rock': '孤独摇滚 波奇酱 ぼざろ 结束乐队 結束バンド BTR',
  'liz-bluebird': '利兹 青鸟 莉兹与青鸟 リズ 青い鳥',
  'kamiina-botan': '上伊那牡丹 上伊那ぼたん 百合之花',
  'suzuran': '铃兰 余白 スズラン 宗谷岬',
  'yagakimi': '终将 やが君 终将成为你',
  'kimi-no-na-wa': '你的名字 君の名は 新海诚 新海誠',
  'tsuki-ga-kirei': '月色真美 月がきれい 川越',
  'wata-tabe': '非人少女 わたたべ 伊予',
  'cho-kaguyahime': '超辉夜姬 超时空辉夜姬 かぐや姫',
  'kokosake': '心叫 ここさけ 秩父',
  'koe-no-katachi': '声之形 聲之形 聲の形 大垣',
  'kimi-no-iro': '你的颜色 きみの色 长崎',
  'iroduku': '多彩世界 色づく 長崎',
  'shoshimin': '小市民 小市民系列 小市民シリーズ 米泽穗信 米澤穂信',
  'hibimeshi': '时光流逝饭菜依旧美味 时光饭 日々は過ぎれど飯うまし',
  'hachimoku-seasons': '八目迷 夏日隧道 通往夏天的隧道 再见的出口 夏へのトンネル',
  'yuru-camp': '摇曳露营 ゆるキャン 露营 Laid Back Camp',
  'kimi-tsuzuru': '与你编缀的泡沫 君と綴るうたかた ゆあま',
  'girls-band-cry': 'GBC ガルクラ 少女乐队的呐喊 刺团 トゲナシトゲアリ',
  'tamako-market': '玉子市场 玉子爱情故事 たまこラブストーリー',
  'tatami-galaxy': '四叠半 四畳半 森见登美彦',
  'sasakoi': '恋语轻唱 ささ恋',
  'summer-pockets': '夏日口袋 サマポケ 鸟白岛 鳥白島 Key',
  'kase-san': '加濑同学 加瀬さん',
  'mono-girls': 'mono女孩 あfろ 单反相机',
  'tenki-no-ko': '天气之子 新海诚 新海誠',
  'suzume': '铃芽之旅 铃芽户缔 新海诚 新海誠',
  'k-on': '轻音 K ON けいおん 放课后茶会',
  'lycoris-recoil': '莉可丽丝 莉可丽丝 recoil リコリコ',
  'hibike-euphonium': '吹响上低音号 吹响悠风号 京吹 上低音号 ユーフォ 久美子',
  'anohana': '未闻花名 あの花 面码 めんま',
  'sora-no-aosa': '天空之蓝 空青 秩父',
  'aobuta': '青猪 青ブタ 兔女郎学姐',
  'byousoku-5cm': '秒速五厘米 秒速5厘米 新海诚',
  'hasunosora': '莲之空 蓮ノ空 Love Live ラブライブ',
  'shigatsu': '四谎 四月は君の嘘 四月是你的谎言',
  'hyouka': '冰菓 氷菓 古典部 高山',
  'mikkakan-no-koufuku': '三秋缒 三秋縋 三日间的幸福',
  'kimi-no-hanashi': '三秋缒 三秋縋 义忆 你的故事 君の話',
  'sakura-no-shiro': '樱花之城 樱花小镇 さくらのまち 三秋缒 三秋縋 桜の城',
  'ave-mujica': '母鸡卡 Ave Mujica バンドリ',
  'yorukura': '夜水母 水母 夜クラ JELEE',
  'white-album-2': '白色相簿 白色相簿2 WA2',
  'project-sekai': '世界计划 プロセカ PJSK',
  'dazai-shayokan': '斜阳馆 斜陽館 太宰治 青森 津轻',
  'miyazawa-ginga': '宫泽贤治 宮沢賢治 银河铁道之夜 銀河鉄道の夜 花卷',
  'kawabata-yukiguni': '川端康成 雪国 越后汤泽 越後湯沢',
};

const COMMANDS: readonly CommandDefinition[] = [
  {
    title: '切换冬季',
    description: '旅行季节',
    aliases: '冬季 冬天 冬 雪景 winter season',
    action: { type: 'season', value: 'winter' },
  },
  {
    title: '切换夏季',
    description: '旅行季节',
    aliases: '夏季 夏天 夏 盛夏 summer season',
    action: { type: 'season', value: 'summer' },
  },
  {
    title: '切换日间',
    description: '显示模式',
    aliases: '日间 白天 日景 明亮 浅色 light day daytime',
    action: { type: 'time', value: 'day' },
  },
  {
    title: '切换夜景',
    description: '显示模式',
    aliases: '夜景 夜间 晚上 夜晚 深色 暗色 dark night',
    action: { type: 'time', value: 'night' },
  },
  {
    title: '巡礼地图',
    description: '打开视图',
    aliases: '首页 主地图 地图 圣地地图 日本地图 atlas map hero',
    action: { type: 'view', value: 'hero-atlas' },
  },
  {
    title: '行程计划',
    description: '打开视图',
    aliases: '日程 行程 编辑 计划 路线 行程编排 itinerary studio',
    action: { type: 'view', value: 'itinerary-studio' },
  },
  {
    title: '作品索引',
    description: '打开视图',
    aliases: '全部动画 小说 动漫 作品 作品库 catalog works wall',
    action: { type: 'view', value: 'works-wall' },
  },
  {
    title: '铃兰专题',
    description: '打开视图',
    aliases: '铃兰盛放于余白 スズラン 文学 小说 suzuran feature',
    action: { type: 'view', value: 'suzuran-feature' },
  },
  {
    title: '主题收藏',
    description: '打开视图',
    aliases: '收藏集 摩天轮 夜景 甜品 芭菲 温泉 私汤 collections',
    action: { type: 'view', value: 'collections' },
  },
  {
    title: '印章与后勤',
    description: '打开视图',
    aliases: '集章 盖章 印章 日记 预算 预约 行李 交通票券 stamps logistics',
    action: { type: 'view', value: 'stamps-logistics' },
  },
  {
    title: '摄影助手',
    description: '实战工具',
    aliases: 'photo 摄影 拍照 照片 机位 构图 取景 photography camera',
    action: { type: 'tool', value: 'photo' },
  },
  {
    title: '铁道助手',
    description: '实战工具',
    aliases: 'rail 铁路 火车 列车 车站 时刻表 乘车 铁道 JR train',
    action: { type: 'tool', value: 'rail' },
  },
  {
    title: '星座观测',
    description: '实战工具',
    aliases: 'constellation 星空 星座 观星 天文 夜空 星图',
    action: { type: 'tool', value: 'constellation' },
  },
  {
    title: '行李清单',
    description: '实战工具',
    aliases: 'packing 打包 收纳 行囊 旅行准备 装备 清单',
    action: { type: 'tool', value: 'packing' },
  },
  {
    title: '旅行拼贴',
    description: '实战工具',
    aliases: 'collage 拼图 拼贴 相片 照片 海报 纪念 明信片',
    action: { type: 'tool', value: 'collage' },
  },
  {
    title: '周游券计算器',
    description: '实战工具',
    aliases: 'passcalc JR Pass 票价 回本 交通费 铁路通票 周游券 计算',
    action: { type: 'tool', value: 'passcalc' },
  },
  {
    title: '甜品探索',
    description: '实战工具',
    aliases: 'sweets 甜点 芭菲 甜品 咖啡厅 蛋糕 パフェ スイーツ',
    action: { type: 'tool', value: 'sweets' },
  },
  {
    title: '巡礼电影院',
    description: '实战工具',
    aliases: 'cinema 电影 放映 影院 视频 动画 影像 剧场',
    action: { type: 'tool', value: 'cinema' },
  },
];

const PLATFORM_LABELS: Record<ExternalLinkItem['platform'], string> = {
  'google-maps': '地点导航',
  x: '社交动态',
  youtube: '巡礼影像',
  instagram: '实景照片',
  tabelog: '餐饮评分',
  official: '官方入口',
  'pilgrimage-db': '巡礼资料',
};

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function')
  );
}

function isTravelStore(value: unknown): value is TravelStoreApi {
  if (
    !isObjectLike(value) ||
    typeof value['getState'] !== 'function' ||
    typeof value['subscribe'] !== 'function'
  ) {
    return false;
  }

  const state: unknown = value['getState']();

  return (
    isObjectLike(state) &&
    typeof state['setSeason'] === 'function' &&
    typeof state['setSelectedDay'] === 'function' &&
    typeof state['setSelectedPoiId'] === 'function' &&
    typeof state['setActiveView'] === 'function' &&
    typeof state['setMapFilters'] === 'function' &&
    typeof state['toggleTimeOfDay'] === 'function' &&
    isObjectLike(state['itineraries']) &&
    Array.isArray(state['itineraries']['winter']) &&
    Array.isArray(state['itineraries']['summer'])
  );
}

function isSpot(value: unknown): value is Spot {
  return (
    isObjectLike(value) &&
    typeof value['id'] === 'string' &&
    typeof value['nameZh'] === 'string' &&
    typeof value['nameJa'] === 'string' &&
    typeof value['city'] === 'string' &&
    typeof value['prefecture'] === 'string' &&
    typeof value['region'] === 'string' &&
    typeof value['category'] === 'string' &&
    typeof value['lat'] === 'number' &&
    typeof value['lng'] === 'number' &&
    typeof value['googleMapsUrl'] === 'string' &&
    Array.isArray(value['works'])
  );
}

function isCatalogEntry(value: unknown): value is WorkCatalogEntry {
  return (
    isObjectLike(value) &&
    typeof value['id'] === 'string' &&
    typeof value['titleZh'] === 'string' &&
    typeof value['titleJa'] === 'string' &&
    typeof value['tier'] === 'number' &&
    Array.isArray(value['tags']) &&
    Array.isArray(value['regions']) &&
    Array.isArray(value['primaryCities']) &&
    Array.isArray(value['spotIds']) &&
    typeof value['synopsisNote'] === 'string'
  );
}

function isDayPlan(value: unknown): value is DayPlan {
  return (
    isObjectLike(value) &&
    typeof value['day'] === 'number' &&
    (value['season'] === 'winter' || value['season'] === 'summer') &&
    typeof value['title'] === 'string' &&
    typeof value['baseCity'] === 'string' &&
    typeof value['dateLabel'] === 'string' &&
    typeof value['region'] === 'string' &&
    Array.isArray(value['spots']) &&
    Array.isArray(value['transports']) &&
    isObjectLike(value['hotel'])
  );
}

function discoverSources(): PaletteSources {
  const spots = new Map<string, Spot>();
  const works = new Map<string, WorkCatalogEntry>();
  const staticDays: Record<Season, Map<number, DayPlan>> = {
    winter: new Map<number, DayPlan>(),
    summer: new Map<number, DayPlan>(),
  };
  const visited = new WeakSet<object>();
  let store: TravelStoreApi | null = null;

  function visit(value: unknown): void {
    if (!isObjectLike(value) || visited.has(value)) {
      return;
    }

    visited.add(value);

    if (isTravelStore(value)) {
      if (store === null) {
        store = {
          getState: () => value.getState(),
          subscribe: (listener) => value.subscribe(listener),
        };
      }
      return;
    }

    if (isSpot(value)) {
      spots.set(value.id, value);
      return;
    }

    if (isCatalogEntry(value)) {
      works.set(value.id, value);
      return;
    }

    if (isDayPlan(value)) {
      staticDays[value.season].set(value.day, value);
      return;
    }

    if (typeof value === 'function') {
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        visit(item);
      }
      return;
    }

    if (value instanceof Map || value instanceof Set) {
      value.forEach((item: unknown) => visit(item));
      return;
    }

    const prototype: unknown = Object.getPrototypeOf(value);

    if (prototype === null || prototype === Object.prototype) {
      for (const child of Object.values(value)) {
        visit(child);
      }
    }
  }

  const files = Object.entries(SOURCE_MODULES).sort(([a], [b]) => {
    const storeA = /(?:store|state)/i.test(a) ? 0 : 1;
    const storeB = /(?:store|state)/i.test(b) ? 0 : 1;
    return storeA - storeB || a.localeCompare(b);
  });

  for (const [, moduleExports] of files) {
    for (const exported of Object.values(moduleExports)) {
      visit(exported);
    }
  }

  return {
    store,
    spots: Array.from(spots.values()),
    works,
    days: {
      winter: Array.from(staticDays.winter.values()).sort((a, b) => a.day - b.day),
      summer: Array.from(staticDays.summer.values()).sort((a, b) => a.day - b.day),
    },
  };
}

let cachedSources: PaletteSources | null = null;

function getSources(): PaletteSources {
  if (!cachedSources) {
    cachedSources = discoverSources();
  }
  return cachedSources;
}

function subscribeToNothing(): () => void {
  return () => undefined;
}

function useTravelField<
  K extends 'season' | 'timeOfDay' | 'itineraries' | 'reducedMotion',
>(
  store: TravelStoreApi | null,
  key: K,
): TravelStoreState[K] | undefined {
  const getSnapshot = React.useCallback(
    () => store?.getState()[key],
    [store, key],
  );

  return React.useSyncExternalStore(
    store?.subscribe ?? subscribeToNothing,
    getSnapshot,
    getSnapshot,
  );
}

function isNightMode(time: unknown): boolean {
  return /night|dark|evening|夜/i.test(String(time ?? 'day'));
}

function normalizeText(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (character) =>
      String.fromCharCode(character.charCodeAt(0) - 0x60),
    )
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
}

function normalizedFields(values: readonly (string | undefined)[]): string[] {
  const result = new Set<string>();

  for (const value of values) {
    if (!value) {
      continue;
    }

    const full = normalizeText(value);

    if (full) {
      result.add(full);
    }

    for (const part of value.split(/[\s、，,・/|·]+/u)) {
      const token = normalizeText(part);
      if (token) {
        result.add(token);
      }
    }
  }

  return Array.from(result);
}

function regionTerms(regionId: RegionId): string[] {
  const region = REGION_META[regionId];
  return [regionId, region.nameZh, region.nameJa];
}

function tierTerms(tier: WorkTier): string[] {
  return [
    TIER_NAMES[tier],
    `${tier}档`,
    `第${tier}档`,
    `tier${tier}`,
    `T${tier}`,
  ];
}

function tagTerms(tags: readonly WorkTag[]): string[] {
  return tags.flatMap((tag) => [tag, TAG_LABELS[tag], TAG_TERMS[tag]]);
}

function chineseNumber(value: number): string {
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

  if (!Number.isInteger(value) || value < 0 || value >= 100) {
    return String(value);
  }

  if (value < 10) {
    return digits[value] ?? String(value);
  }

  const tens = Math.floor(value / 10);
  const units = value % 10;
  const first = tens === 1 ? '' : (digits[tens] ?? '');
  const last = units === 0 ? '' : (digits[units] ?? '');

  return `${first}十${last}`;
}

function parseChineseNumber(value: string): number | null {
  for (let number = 1; number < 100; number += 1) {
    if (chineseNumber(number) === value) {
      return number;
    }
  }
  return null;
}

function parseQuery(raw: string): ParsedQuery {
  let text = raw
    .normalize('NFKC')
    .toLowerCase()
    .trim()
    .replace(/\b(?:tier|t)\s*([1-5])\b/g, 'tier$1')
    .replace(/第\s*([1-5一二三四五])\s*[档檔]/g, '第$1档')
    .replace(/([1-5一二三四五])\s*檔/g, '$1档');

  let dayNumber: number | null = null;

  const numericDay =
    /(?:day|d)\s*0*([1-9]\d?)(?!\d)(?:\s*[天日])?|(?:第\s*)?0*([1-9]\d?)\s*[天日]/i.exec(
      text,
    );

  if (numericDay) {
    dayNumber = Number(numericDay[1] ?? numericDay[2]);
    text = text.replace(numericDay[0], ' ');
  } else {
    const chineseDay = /第\s*([一二三四五六七八九十]+)\s*[天日]/u.exec(text);

    if (chineseDay?.[1]) {
      const parsed = parseChineseNumber(chineseDay[1]);
      if (parsed !== null) {
        dayNumber = parsed;
        text = text.replace(chineseDay[0], ' ');
      }
    }
  }

  const numericQuery = /^\d{1,2}$/.test(text.trim())
    ? Number(text.trim())
    : null;

  const terms = Array.from(
    new Set(
      text
        .split(/[\s,，、/|]+/u)
        .map(normalizeText)
        .filter((term) => term.length > 0),
    ),
  );

  return {
    active: terms.length > 0 || dayNumber !== null,
    terms,
    combined: normalizeText(text),
    dayNumber,
    numericQuery,
  };
}

function makeEntry(
  key: string,
  title: string,
  description: string,
  target: Target,
  nameVariants: readonly (string | undefined)[],
  keywords: readonly (string | undefined)[],
  links: ExternalLinkItem[] = [],
): SearchEntry {
  return {
    key,
    title,
    description,
    target,
    names: normalizedFields([title, ...nameVariants]),
    fields: normalizedFields([
      description,
      GROUP_TITLES[target.group],
      ...keywords,
    ]),
    links,
  };
}

function fuzzyScore(field: string, term: string): number {
  if (
    term.length < 2 ||
    term.length > 24 ||
    field.length < term.length ||
    field.length > 150
  ) {
    return 0;
  }

  let previous = -1;
  let first = -1;
  let gaps = 0;

  for (const character of term) {
    const next = field.indexOf(character, previous + 1);

    if (next < 0) {
      return 0;
    }

    if (first < 0) {
      first = next;
    } else {
      gaps += next - previous - 1;
    }

    if (gaps > Math.max(4, term.length * 2)) {
      return 0;
    }

    previous = next + character.length - 1;
  }

  return Math.max(1, 31 - gaps * 2 - Math.min(first, 10));
}

function matchField(field: string, term: string, primary: boolean): number {
  if (field === term) {
    return primary ? 180 : 104;
  }
  if (field.startsWith(term)) {
    return primary ? 137 : 85;
  }
  if (field.includes(term)) {
    return primary ? 112 :  sixtyNine();
  }

  const fuzzy = fuzzyScore(field, term);
  return primary ? fuzzy : Math.floor(fuzzy * 0.7);
}

function sixtyNine(): number {
  return 69;
}

function scoreEntry(entry: SearchEntry, query: ParsedQuery): number {
  if (!query.active) {
    return 0;
  }

  const { target } = entry;

  if (
    query.dayNumber !== null &&
    (target.group !== 'days' || target.day.day !== query.dayNumber)
  ) {
    return -1;
  }

  if (
    query.numericQuery !== null &&
    target.group === 'days' &&
    target.day.day !== query.numericQuery
  ) {
    return -1;
  }

  let score = 0;

  if (query.dayNumber !== null) {
    score += 360;
  }

  if (query.numericQuery !== null && target.group === 'days') {
    score += 310;
  }

  if (query.combined && entry.names.includes(query.combined)) {
    score += 210;
  }

  for (const term of query.terms) {
    let best = 0;

    for (const name of entry.names) {
      best = Math.max(best, matchField(name, term, true));

      if (best === 180) {
        break;
      }
    }

    if (best < 104) {
      for (const field of entry.fields) {
        best = Math.max(best, matchField(field, term, false));

        if (best >= 104) {
          break;
        }
      }
    }

    if (best === 0) {
      return -1;
    }

    score += best;
  }

  if (target.group === 'commands' && query.combined) {
    const action = target.command.action;
    const title = normalizeText(target.command.title);
    if (
      title === query.combined ||
      ((action.type === 'season' || action.type === 'time') &&
        title === `切换${query.combined}`)
    ) {
      score += 240;
    }
  }

  return score;
}

function buildStaticIndex(sources: PaletteSources): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const associatedSpots = new Map<string, Spot[]>();
  const workDefinitions = new Map(
    CANONICAL_WORK_LIST.map((work) => [work.id, work] as const),
  );

  for (const spot of sources.spots) {
    const workKeywords: string[] = [];
    const workTitles: string[] = [];

    for (const reference of spot.works) {
      const definition = workDefinitions.get(reference.workId);
      const linked = associatedSpots.get(reference.workId);

      if (linked) {
        linked.push(spot);
      } else {
        associatedSpots.set(reference.workId, [spot]);
      }

      workTitles.push(reference.titleZh);
      workKeywords.push(
        reference.workId,
        reference.titleZh,
        reference.titleJa ?? definition?.titleJa ?? '',
        definition?.titleZh ?? '',
        WORK_ALIASES[reference.workId] ?? '',
        ...tierTerms(reference.tier),
        ...tagTerms(reference.tags),
      );
    }

    const categories = Array.from(
      new Set<SpotCategory>([
        spot.category,
        ...(spot.secondaryCategories ?? []),
      ]),
    );

    const categoryKeywords = categories.flatMap((category) => [
      category,
      CATEGORY_LABELS[category],
      CATEGORY_TERMS[category],
    ]);

    const location = Array.from(
      new Set([spot.prefecture, spot.city].filter(Boolean)),
    ).join(' · ');

    const description = [
      location,
      CATEGORY_LABELS[spot.category],
      workTitles.join(' / '),
    ]
      .filter(Boolean)
      .join(' · ');

    entries.push(
      makeEntry(
        `spot:${spot.id}`,
        spot.nameZh,
        description,
        { group: 'spots', spot },
        [spot.nameJa, spot.id],
        [
          'POI 地点 地图 定位 景点',
          spot.nameZh,
          spot.nameJa,
          spot.city,
          spot.prefecture,
          ...regionTerms(spot.region),
          ...categoryKeywords,
          ...(spot.specialThemes ?? []),
          ...workKeywords,
          spot.animeScene,
          spot.sweetsMeta?.signatureDish,
          spot.sweetsMeta?.pairingWork,
          spot.onsenMeta?.springQuality,
          spot.suzuranMeta?.chapter,
          spot.isEasterEgg ? '彩蛋 隐藏地点 Easter egg' : '',
          spot.seasonSuitability && spot.seasonSuitability !== 'all'
            ? SEASON_TERMS[spot.seasonSuitability]
            : '',
        ],
        buildSpotExternalLinks(spot),
      ),
    );
  }

  for (const definition of CANONICAL_WORK_LIST) {
    const catalog = sources.works.get(definition.id);
    const linked = associatedSpots.get(definition.id) ?? [];
    const cities = Array.from(
      new Set([
        ...(catalog?.primaryCities ?? []),
        ...linked.map((spot) => spot.city),
      ]),
    );

    const regions = Array.from(
      new Set([
        ...(catalog?.regions ?? []),
        ...linked.map((spot) => spot.region),
      ]),
    );

    const title =
      definition.titleZh === definition.titleJa
        ? definition.titleZh
        : `${definition.titleZh} / ${definition.titleJa}`;

    const description = [
      TIER_NAMES[definition.tier],
      definition.tags.map((tag) => TAG_LABELS[tag]).join(' · '),
      cities.join('、'),
    ]
      .filter(Boolean)
      .join(' · ');

    entries.push(
      makeEntry(
        `work:${definition.id}`,
        title,
        description,
        { group: 'works', work: definition },
        [
          definition.id,
          definition.titleZh,
          definition.titleJa,
          catalog?.titleZh,
          catalog?.titleJa,
          WORK_ALIASES[definition.id],
        ],
        [
          '作品 动画 动漫 小说 作品墙 anime novel',
          ...tierTerms(definition.tier),
          ...tagTerms(definition.tags),
          ...cities,
          ...regions.flatMap(regionTerms),
          catalog?.synopsisNote,
          catalog?.thematicEasterEggNote,
          CURATED_WORK_OFFICIAL_LINKS[definition.id]?.note,
        ],
        buildWorkExternalLinks(catalog ?? definition),
      ),
    );
  }

  for (const link of CURATED_PILGRIMAGE_PORTALS) {
    let hostname = '';

    try {
      hostname = new URL(link.url).hostname;
    } catch {
      hostname = '';
    }

    entries.push(
      makeEntry(
        `portal:${link.url}`,
        link.label,
        link.note ?? PLATFORM_LABELS[link.platform],
        { group: 'portals', link },
        [hostname],
        [
          '外链 外部链接 门户 网站 网站导航 官方',
          link.platform,
          PLATFORM_LABELS[link.platform],
          link.platform === 'pilgrimage-db'
            ? '圣地巡礼 聖地巡礼 舞台探訪 地图 取景地'
            : '',
          /JR|铁道|电车|列车|铁道|缆车/.test(link.label)
            ? '交通 铁路 铁道 列车 实况 运行情报 運行情報 train rail'
            : '',
          /渡轮|Ferry|海运/.test(link.label)
            ? '交通 渡轮 渡船 轮渡 船班 フェリー ferry 运航'
            : '',
          link.label.includes('舞台めぐり') ? 'butaimeguri 舞台巡礼' : '',
        ],
      ),
    );
  }

  return entries;
}

function buildDayIndex(
  itineraries: Record<Season, DayPlan[]>,
  activeSeason: Season,
  spotsById: Map<string, Spot>,
): SearchEntry[] {
  const result: SearchEntry[] = [];
  const seasons: Season[] =
    activeSeason === 'winter' ? ['winter', 'summer'] : ['summer', 'winter'];

  for (const season of seasons) {
    const days = [...itineraries[season]].sort((a, b) => a.day - b.day);

    for (const day of days) {
      const padded = String(day.day).padStart(2, '0');
      const dayNames: string[] = [];
      const cities = new Set<string>([day.baseCity]);

      for (const item of day.spots) {
        const spot = spotsById.get(item.poiId);

        if (spot) {
          cities.add(spot.city);
          dayNames.push(
            spot.nameZh,
            spot.nameJa,
            spot.prefecture,
            ...spot.works.flatMap((work) => [
              work.titleZh,
              work.titleJa ?? '',
            ]),
          );
        }

        dayNames.push(
          item.highlight,
          item.mealOrDessertNote ?? '',
          item.customNote ?? '',
        );
      }

      for (const leg of day.transports) {
        dayNames.push(leg.from, leg.to, leg.lineName);
      }

      const title = `${SEASON_NAMES[season]} · Day ${padded} · ${day.title}`;
      const description = [
        day.dateLabel,
        day.baseCity,
        day.subtitle,
        `${day.spots.length} 处地点`,
      ]
        .filter(Boolean)
        .join(' · ');

      result.push(
        makeEntry(
          `day:${season}:${day.day}`,
          title,
          description,
          { group: 'days', day },
          [
            day.title,
            day.baseCity,
            `Day${day.day}`,
            `Day${padded}`,
            `D${day.day}`,
            `D${padded}`,
            `第${day.day}天`,
            `第${chineseNumber(day.day)}天`,
            String(day.day),
          ],
          [
            '日程 行程 天数 日期 旅行计划 itinerary day',
            SEASON_TERMS[season],
            `${SEASON_NAMES[season]}第${day.day}天`,
            day.dateLabel,
            day.subtitle,
            day.hotel.nameZh,
            day.hotel.nameJa,
            ...cities,
            ...regionTerms(day.region),
            ...dayNames,
          ],
        ),
      );
    }
  }

  return result;
}

function buildCommandIndex(
  hasStore: boolean,
  hasTools: boolean,
): SearchEntry[] {
  return COMMANDS.filter(({ action }) =>
    action.type === 'tool' ? hasTools : hasStore,
  ).map((command) =>
    makeEntry(
      `command:${command.action.type}:${command.action.value}`,
      command.title,
      command.description,
      { group: 'commands', command },
      [command.aliases, command.action.value],
      [
        '命令 快捷操作 command',
        command.action.type,
        command.action.type === 'tool' ? '工具 工具箱 实战工具 toolbox' : '',
        command.action.type === 'view' ? '视图 页面 打开 导航 view' : '',
        command.action.type === 'time' ? '主题 显示模式 切换' : '',
        command.action.type === 'season' ? '季节 切季 切换' : '',
      ],
    ),
  );
}

function searchEntries(
  index: readonly SearchEntry[],
  query: ParsedQuery,
  filter: FilterId,
): SearchResult {
  const counts: Record<GroupId, number> = {
    spots: 0,
    works: 0,
    days: 0,
    commands: 0,
    portals: 0,
  };

  const buckets: Record<GroupId, Array<{
    entry: SearchEntry;
    score: number;
    order: number;
  }>> = {
    spots: [],
    works: [],
    days: [],
    commands: [],
    portals: [],
  };

  let matchingTotal = 0;

  index.forEach((entry, order) => {
    const score = scoreEntry(entry, query);

    if (score < 0) {
      return;
    }

    const group = entry.target.group;
    counts[group] += 1;
    matchingTotal += 1;

    if (filter !== 'all' && filter !== group) {
      return;
    }

    if (
      filter === 'all' &&
      !query.active &&
      group !== 'commands' &&
      group !== 'portals'
    ) {
      return;
    }

    buckets[group].push({ entry, score, order });
  });

  const groupOrder = GROUPS.map(({ id }) => id).filter(
    (group) => buckets[group].length > 0,
  );

  for (const group of groupOrder) {
    buckets[group].sort(
      (a, b) => b.score - a.score || a.order - b.order,
    );
  }

  if (query.active) {
    groupOrder.sort((a, b) => {
      const scoreA = buckets[a][0]?.score ?? 0;
      const scoreB = buckets[b][0]?.score ?? 0;
      return scoreB - scoreA;
    });
  } else if (filter === 'all') {
    groupOrder.sort((a, b) => {
      const priority = (group: GroupId) => (group === 'commands' ? 0 : 1);
      return priority(a) - priority(b);
    });
  }

  const sections: ResultSection[] = [];
  const entries: SearchEntry[] = [];

  for (const group of groupOrder) {
    const groupEntries = buckets[group].map(({ entry }) => entry);

    sections.push({
      group,
      start: entries.length,
      entries: groupEntries,
    });

    entries.push(...groupEntries);
  }

  return { entries, sections, counts, matchingTotal };
}

function pausePlayback(store: TravelStoreApi): void {
  const state = store.getState();

  if (state.playback.isPlaying) {
    state.setPlayback({ isPlaying: false });
  }
}

function locateSpot(store: TravelStoreApi, spot: Spot): void {
  pausePlayback(store);

  const state = store.getState();
  const filters = state.mapFilters;

  const categories = new Set<SpotCategory>([
    spot.category,
    ...(spot.secondaryCategories ?? []),
  ]);

  const themes = new Set(spot.specialThemes ?? []);
  const categoryMatches =
    filters.categories.length === 0 ||
    filters.categories.some((category) => categories.has(category));

  const themeMatches =
    filters.specialThemes.length === 0 ||
    filters.specialThemes.some((theme) => themes.has(theme));

  const workMatches =
    filters.workId === null ||
    spot.works.some((work) => work.workId === filters.workId);

  state.setActiveRegionFilter(spot.region);

  store.getState().setMapFilters({
    categories: categoryMatches ? filters.categories : [],
    specialThemes: themeMatches ? filters.specialThemes : [],
    region: spot.region,
    workId: workMatches ? filters.workId : null,
    onlyActiveDay: false,
    showEasterEggs: filters.showEasterEggs || Boolean(spot.isEasterEgg),
  });

  store.getState().setActiveView('hero-atlas');
  store.getState().setSelectedPoiId(spot.id);
}

let cancelWorkReveal: (() => void) | null = null;

function revealWork(
  store: TravelStoreApi,
  work: CanonicalWorkDef,
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  cancelWorkReveal?.();

  let observer: MutationObserver | null = null;
  let timer: number | undefined;
  let frame: number | undefined;
  let cancelled = false;

  const stop = () => {
    cancelled = true;
    observer?.disconnect();

    if (timer !== undefined) {
      window.clearTimeout(timer);
    }

    if (frame !== undefined && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(frame);
    }

    if (cancelWorkReveal === stop) {
      cancelWorkReveal = null;
    }
  };

  cancelWorkReveal = stop;

  const findAndScroll = (): boolean => {
    if (cancelled || store.getState().activeView !== 'works-wall') {
      return true;
    }

    const exactId =
      document.getElementById(`work-${work.id}`) ??
      document.getElementById(`work-card-${work.id}`) ??
      document.getElementById(work.id);

    let element: HTMLElement | null =
      exactId instanceof HTMLElement ? exactId : null;

    if (!element) {
      for (const item of Array.from(
        document.querySelectorAll<HTMLElement>('[data-work-id], [data-work]'),
      )) {
        if (
          item.dataset['workId'] === work.id ||
          item.dataset['work'] === work.id
        ) {
          element = item;
          break;
        }
      }
    }

    if (!element) {
      const names = new Set([
        normalizeText(work.titleZh),
        normalizeText(work.titleJa),
      ]);

      const headings = document.querySelectorAll<HTMLElement>(
        'main h2, main h3, main h4, main article [data-title], [data-view="works-wall"] h2, [data-view="works-wall"] h3, [data-view="works-wall"] h4',
      );

      for (const heading of Array.from(headings)) {
        if (heading.closest('[data-travel-command-dialog]')) {
          continue;
        }

        const text = normalizeText(heading.textContent ?? '');

        if (names.has(text)) {
          element = heading.closest<HTMLElement>('article') ?? heading;
          break;
        }
      }
    }

    if (!element || element.closest('[data-travel-command-dialog]')) {
      return false;
    }

    element.scrollIntoView?.({
      block: 'center',
      inline: 'nearest',
      behavior: store.getState().reducedMotion ? 'auto' : 'smooth',
    });

    if (
      !store.getState().reducedMotion &&
      typeof element.animate === 'function'
    ) {
      element.animate(
        [
          { outline: '2px solid rgba(48, 148, 159, 0.95)', outlineOffset: '4px' },
          { outline: '2px solid rgba(48, 148, 159, 0)', outlineOffset: '8px' },
        ],
        { duration: 1500, easing: 'ease-out' },
      );
    }

    return true;
  };

  const start = () => {
    if (findAndScroll()) {
      stop();
      return;
    }

    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (findAndScroll()) {
          stop();
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }

    timer = window.setTimeout(stop, 2500);
  };

  if (typeof window.requestAnimationFrame === 'function') {
    frame = window.requestAnimationFrame(start);
  } else {
    timer = window.setTimeout(start, 0);
  }
}

function openWork(store: TravelStoreApi, work: CanonicalWorkDef): void {
  pausePlayback(store);

  const state = store.getState();
  state.setSelectedPoiId(null);
  state.setActiveRegionFilter('all');

  store.getState().setMapFilters({
    workId: work.id,
    region: 'all',
    onlyActiveDay: false,
  });

  store.getState().setActiveView('works-wall');
  revealWork(store, work);
}

function openDay(store: TravelStoreApi, day: DayPlan): void {
  pausePlayback(store);

  if (store.getState().season !== day.season) {
    store.getState().setSeason(day.season);
  }

  store.getState().setActiveRegionFilter('all');
  store.getState().setSelectedPoiId(null);
  store.getState().setActiveView('itinerary-studio');
  store.getState().setSelectedDay(day.day);
  store.getState().setPlayback({
    currentDay: day.day,
    isPlaying: false,
    progress: 0,
  });
}

function executeStoreCommand(
  store: TravelStoreApi,
  action: Exclude<CommandAction, { type: 'tool' }>,
): void {
  switch (action.type) {
    case 'season': {
      if (store.getState().season !== action.value) {
        pausePlayback(store);
        store.getState().setSeason(action.value);
      }
      return;
    }

    case 'time': {
      const state = store.getState();
      if (isNightMode(state.timeOfDay) !== (action.value === 'night')) {
        state.toggleTimeOfDay();
      }
      return;
    }

    case 'view': {
      if (action.value !== 'hero-atlas') {
        pausePlayback(store);
      }
      store.getState().setActiveView(action.value);
      return;
    }
  }
}

function actionLabel(target: Target): string {
  switch (target.group) {
    case 'spots':
      return '定位';
    case 'works':
      return '作品墙';
    case 'days':
      return '前往';
    case 'commands':
      return target.command.action.type === 'season' ||
        target.command.action.type === 'time'
        ? '切换'
        : '打开';
    case 'portals':
      return '访问';
  }
}

function SearchIcon(): React.ReactElement {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="10.5" cy="10.5" r="6.75" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

function ExternalIcon(): React.ReactElement {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 12 12 4M4.5 4H12v7.5" />
    </svg>
  );
}

function CloseIcon(): React.ReactElement {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 6 18 18M18 6 6 18" />
    </svg>
  );
}

interface ResultRowProps {
  entry: SearchEntry;
  cellId: string;
  index: number;
  active: boolean;
  hasStore: boolean;
  onActivate: (entry: SearchEntry) => void;
  onSelect: (index: number) => void;
  onStamp: ((spot: Spot) => void) | undefined;
}

const ResultRow = React.memo(function ResultRow({
  entry,
  cellId,
  index,
  active,
  hasStore,
  onActivate,
  onSelect,
  onStamp,
}: ResultRowProps): React.ReactElement {
  const { target } = entry;
  const portal = target.group === 'portals' ? target.link : null;
  const isCommand = target.group === 'commands';
  const isCompact = isCommand || portal !== null;
  const spot = target.group === 'spots' ? target.spot : null;
  const tabIndex = active ? 0 : -1;

  const disabled =
    !hasStore &&
    target.group !== 'portals' &&
    !(target.group === 'commands' && target.command.action.type === 'tool');

  const copy = (
    <span className="tcp-copy">
      <span className="tcp-title">{target.group === 'works' && target.work.titleJa &&
        target.work.titleJa !== target.work.titleZh ? (
          <>{target.work.titleZh} / <span lang="ja">{target.work.titleJa}</span></>
        ) : entry.title}</span>
      <span className="tcp-description">{entry.description}</span>
    </span>
  );

  return (
    <div
      role="row"
      aria-selected={active}
      className={`tcp-row${isCompact ? ' tcp-compact' : ''}`}
      data-active={active ? 'true' : 'false'}
      data-group={target.group}
      onFocusCapture={() => onSelect(index)}
      onPointerMove={(event) => {
        if (!active && event.pointerType === 'mouse' && event.buttons === 0) {
          onSelect(index);
        }
      }}
    >
      <div
        role="gridcell"
        id={cellId}
        className="tcp-cell"
        aria-label={`${entry.title}，${entry.description}`}
      >
        {portal ? (
          <a
            className="tcp-primary tcp-portal"
            data-palette-primary="true"
            href={portal.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={tabIndex}
            title={portal.note ?? portal.label}
            aria-label={`${portal.label}，在新标签页打开`}
          >
            {copy}
            <span className="tcp-jump" aria-hidden="true">
              <ExternalIcon />
            </span>
          </a>
        ) : (
          <button
            type="button"
            className="tcp-primary"
            data-palette-primary="true"
            onClick={() => onActivate(entry)}
            disabled={disabled}
            tabIndex={tabIndex}
            aria-label={`${actionLabel(target)}，${entry.title}`}
          >
            {copy}
            <span className="tcp-jump" aria-hidden="true">
              {actionLabel(target)}
            </span>
          </button>
        )}

        {(entry.links.length > 0 || (spot && onStamp)) && (
          <div className="tcp-actions" role="group" aria-label={`${entry.title}快捷入口`}>
            {entry.links.map((link) => (
              <a
                key={`${link.platform}:${link.url}`}
                className="tcp-pill"
                data-platform={link.platform}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={tabIndex}
                title={link.note ?? link.label}
                aria-label={`${entry.title}，${link.label}，在新标签页打开`}
              >
                {link.label}
                <ExternalIcon />
              </a>
            ))}

            {spot && onStamp && (
              <button
                type="button"
                className="tcp-pill tcp-stamp"
                tabIndex={tabIndex}
                onClick={() => onStamp(spot)}
                aria-label={`打开${spot.nameZh}的印章记录`}
              >
                盖章
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

const PALETTE_CSS = `
dialog[data-travel-command-dialog] {
  --tcp-bg: #f5f8fb;
  --tcp-surface: #ffffff;
  --tcp-ink: #172d42;
  --tcp-muted: #536b80;
  --tcp-faint: #697f91;
  --tcp-line: #dbe5ed;
  --tcp-soft: #eaf1f7;
  --tcp-accent: #225f88;
  --tcp-accent-solid: #225f88;
  --tcp-accent-ink: #ffffff;
  --tcp-tint: #e2f0fc;
  --tcp-outline: #5e9bca;
  --tcp-shadow: 0 28px 90px rgba(4, 19, 40, 0.27), 0 6px 24px rgba(4, 19, 40, 0.09);
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  box-sizing: border-box;
  width: 100%;
  max-width: none;
  min-width: 0;
  height: 100vh;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: max(20px, env(safe-area-inset-top, 0px)) max(20px, env(safe-area-inset-right, 0px)) max(20px, env(safe-area-inset-bottom, 0px)) max(20px, env(safe-area-inset-left, 0px));
  border: 0;
  outline: 0;
  background: rgba(8, 23, 40, 0.52);
  color: var(--tcp-ink);
  color-scheme: light;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Hiragino Sans", "Noto Sans CJK SC", sans-serif;
  font-size: 14px;
  line-height: 1.5;
  text-align: left;
  overflow: hidden;
  overscroll-behavior: contain;
  isolation: isolate;
  -webkit-text-size-adjust: 100%;
}
dialog[data-travel-command-dialog]:not([open]) {
  display: none;
}
dialog[data-travel-command-dialog][open] {
  display: grid;
  place-items: center;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}
dialog[data-travel-command-dialog]::backdrop {
  background: transparent;
}
dialog[data-travel-command-dialog][data-season="summer"] {
  --tcp-accent: #176b60;
  --tcp-accent-solid: #176b60;
  --tcp-tint: #ddf3eb;
  --tcp-outline: #3c9c8f;
  --tcp-soft: #e9f3ef;
}
dialog[data-travel-command-dialog][data-night="true"] {
  --tcp-bg: #101e2c;
  --tcp-surface: #172a3c;
  --tcp-ink: #eff6ff;
  --tcp-muted: #b4c8dc;
  --tcp-faint: #9cb5cb;
  --tcp-line: #314b63;
  --tcp-soft: #21384e;
  --tcp-accent: #a0d4ff;
  --tcp-accent-solid: #a0d4ff;
  --tcp-accent-ink: #102c44;
  --tcp-tint: #254863;
  --tcp-outline: #83bce9;
  --tcp-shadow: 0 30px 100px rgba(0, 0, 0, 0.48);
  color-scheme: dark;
  background: rgba(2, 9, 18, 0.72);
}
dialog[data-travel-command-dialog][data-night="true"][data-season="summer"] {
  --tcp-accent: #8edfc9;
  --tcp-accent-solid: #8edfc9;
  --tcp-accent-ink: #102e29;
  --tcp-tint: #234b49;
  --tcp-outline: #64bfaa;
}
[data-travel-command-dialog] *,
[data-travel-command-dialog] *::before,
[data-travel-command-dialog] *::after {
  box-sizing: border-box;
}
[data-travel-command-dialog] button,
[data-travel-command-dialog] input,
[data-travel-command-dialog] a {
  min-width: 0;
  max-width: 100%;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  text-transform: none;
  -webkit-tap-highlight-color: transparent;
}
[data-travel-command-dialog] button,
[data-travel-command-dialog] a {
  appearance: none;
  border: 0;
  margin: 0;
  text-decoration: none;
  cursor: pointer;
  background: none;
  touch-action: manipulation;
}
[data-travel-command-dialog] button:disabled {
  cursor: default;
  opacity: 0.65;
}
[data-travel-command-dialog] svg {
  display: block;
  flex: 0 0 auto;
}
[data-travel-command-dialog] button:focus-visible,
[data-travel-command-dialog] a:focus-visible {
  outline: 2px solid var(--tcp-outline);
  outline-offset: 2px;
  z-index: 2;
}
[data-travel-command-dialog] .tcp-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(960px, 100%);
  height: min(790px, 100%);
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--tcp-line);
  border-radius: 24px;
  background: var(--tcp-bg);
  box-shadow: var(--tcp-shadow);
}
[data-travel-command-dialog] .tcp-header {
  flex: 0 0 auto;
  min-width: 0;
  padding: 20px 22px 15px;
  background: var(--tcp-surface);
  border-bottom: 1px solid var(--tcp-line);
}
[data-travel-command-dialog] .tcp-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
  margin: 0 0 13px;
}
[data-travel-command-dialog] .tcp-heading h2 {
  min-width: 0;
  margin: 0;
  padding: 0;
  color: var(--tcp-ink);
  font: inherit;
  font-size: 18px;
  font-weight: 750;
  line-height: 1.4;
  letter-spacing: 0.015em;
}
[data-travel-command-dialog] .tcp-heading-left,
[data-travel-command-dialog] .tcp-heading-right {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 10px;
}
[data-travel-command-dialog] .tcp-season {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 3px 9px;
  border-radius: 99px;
  background: var(--tcp-tint);
  color: var(--tcp-accent);
  font-size: 11px;
  font-weight: 700;
}
[data-travel-command-dialog] .tcp-shortcut {
  color: var(--tcp-muted);
  font-size: 12px;
  white-space: nowrap;
}
[data-travel-command-dialog] kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  padding: 2px 6px;
  border: 1px solid var(--tcp-line);
  border-bottom-width: 2px;
  border-radius: 6px;
  background: var(--tcp-bg);
  color: var(--tcp-muted);
  font: inherit;
  font-size: 11px;
  line-height: 1.35;
}
[data-travel-command-dialog] .tcp-close,
[data-travel-command-dialog] .tcp-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  gap: 5px;
  min-height: 34px;
  padding: 5px 9px;
  border-radius: 9px;
  color: var(--tcp-muted);
  font-size: 12px;
}
[data-travel-command-dialog] .tcp-close:hover,
[data-travel-command-dialog] .tcp-clear:hover {
  color: var(--tcp-accent);
  background: var(--tcp-soft);
}
[data-travel-command-dialog] .tcp-search {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-width: 0;
  min-height: 54px;
  padding: 7px 13px;
  border: 1px solid var(--tcp-line);
  border-radius: 15px;
  background: var(--tcp-bg);
  color: var(--tcp-accent);
}
[data-travel-command-dialog] .tcp-search:focus-within {
  border-color: var(--tcp-outline);
  box-shadow: 0 0 0 3px var(--tcp-tint);
}
[data-travel-command-dialog] .tcp-input-wrap {
  position: relative;
  flex: 1 1 0%;
  min-width: 0;
  max-width: 100%;
}
[data-travel-command-dialog] .tcp-input {
  position: relative;
  display: block;
  z-index: 1;
  width: 100%;
  min-width: 0;
  height: 34px;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  border-radius: 0;
  outline: 0;
  box-shadow: none;
  background: transparent;
  color: var(--tcp-ink);
  caret-color: var(--tcp-accent);
  font-size: 16px;
  line-height: 34px;
}
[data-travel-command-dialog] .tcp-input::-webkit-search-cancel-button,
[data-travel-command-dialog] .tcp-input::-webkit-search-decoration {
  display: none;
}
[data-travel-command-dialog] .tcp-hint {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
  color: var(--tcp-faint);
  font-size: 14px;
  line-height: 34px;
}
[data-travel-command-dialog] .tcp-tabs {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
  margin-top: 14px;
  min-width: 0;
}
[data-travel-command-dialog] .tcp-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 0;
  min-height: 37px;
  padding: 6px 4px;
  border: 1px solid transparent;
  border-radius: 11px;
  color: var(--tcp-muted);
  font-size: 13px;
  font-weight: 600;
}
[data-travel-command-dialog] .tcp-tab:hover {
  background: var(--tcp-soft);
}
[data-travel-command-dialog] .tcp-tab[aria-pressed="true"] {
  background: var(--tcp-accent-solid);
  color: var(--tcp-accent-ink);
}
[data-travel-command-dialog] .tcp-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  padding: 0 4px;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
  border-radius: 5px;
  background: var(--tcp-soft);
  color: var(--tcp-muted);
}
[data-travel-command-dialog] .tcp-tab[aria-pressed="true"] .tcp-tab-count {
  background: rgba(255, 255, 255, 0.19);
  color: inherit;
}
[data-travel-command-dialog] .tcp-scroll {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  width: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--tcp-line) transparent;
  scroll-padding-block: 12px;
  padding: 15px 20px 22px;
  -webkit-overflow-scrolling: touch;
}
[data-travel-command-dialog] .tcp-grid,
[data-travel-command-dialog] .tcp-section {
  min-width: 0;
  max-width: 100%;
}
[data-travel-command-dialog] .tcp-section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 7px;
}
[data-travel-command-dialog] .tcp-section + .tcp-section {
  margin-top: 22px;
}
[data-travel-command-dialog] .tcp-section[data-group="commands"] {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
[data-travel-command-dialog] .tcp-section[data-group="portals"] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
[data-travel-command-dialog] .tcp-section-heading {
  grid-column: 1 / -1;
  min-width: 0;
}
[data-travel-command-dialog] .tcp-section-heading h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 3px 2px 6px;
  margin: 0;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--tcp-muted);
}
[data-travel-command-dialog] .tcp-section-count {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
[data-travel-command-dialog] .tcp-row {
  position: relative;
  display: flex;
  min-width: 0;
  width: 100%;
  max-width: 100%;
  border: 1px solid var(--tcp-line);
  border-radius: 14px;
  background: var(--tcp-surface);
}
[data-travel-command-dialog] .tcp-row[data-active="true"] {
  border-color: var(--tcp-outline);
  background: var(--tcp-tint);
  box-shadow: inset 3px 0 0 var(--tcp-accent);
}
[data-travel-command-dialog] .tcp-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  max-width: 100%;
  width: 100%;
  padding: 12px 13px;
}
[data-travel-command-dialog] .tcp-primary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 11px;
  min-width: 0;
  min-height: 42px;
  flex: 1 1 0%;
  padding: 0;
  border-radius: 8px;
  text-align: left;
}
[data-travel-command-dialog] .tcp-copy {
  display: flex;
  flex: 1 1 0%;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: normal;
}
[data-travel-command-dialog] .tcp-title {
  display: block;
  max-width: 100%;
  color: var(--tcp-ink);
  font-size: 14px;
  font-weight: 680;
  line-height: 1.52;
  white-space: normal;
  overflow-wrap: anywhere;
}
[data-travel-command-dialog] .tcp-description {
  display: block;
  max-width: 100%;
  color: var(--tcp-muted);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.55;
  white-space: normal;
  overflow-wrap: anywhere;
}
[data-travel-command-dialog] .tcp-jump {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  min-height: 32px;
  padding: 6px 11px;
  border-radius: 99px;
  background: var(--tcp-accent-solid);
  color: var(--tcp-accent-ink);
  line-height: 1.3;
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
}
[data-travel-command-dialog] .tcp-actions {
  display: flex;
  flex: 0 1 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-width: 0;
  max-width: 54%;
}
[data-travel-command-dialog] .tcp-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  flex: 0 1 auto;
  min-height: 32px;
  max-width: 100%;
  padding: 6px 9px;
  border: 1px solid var(--tcp-line);
  border-radius: 99px;
  background: var(--tcp-surface);
  color: var(--tcp-muted);
  font-size: 11.5px;
  line-height: 1.4;
  font-weight: 600;
  overflow-wrap: anywhere;
}
[data-travel-command-dialog] .tcp-pill:hover {
  border-color: var(--tcp-outline);
  color: var(--tcp-accent);
}
[data-travel-command-dialog] .tcp-pill[data-platform="google-maps"],
[data-travel-command-dialog] .tcp-pill[data-platform="pilgrimage-db"],
[data-travel-command-dialog] .tcp-pill[data-platform="official"] {
  color: var(--tcp-accent);
}
[data-travel-command-dialog] .tcp-stamp {
  color: var(--tcp-accent);
  border-style: dashed;
}
[data-travel-command-dialog] .tcp-compact .tcp-cell {
  padding: 11px 12px;
}
[data-travel-command-dialog] .tcp-compact .tcp-primary {
  align-self: stretch;
  gap: 8px;
}
[data-travel-command-dialog] .tcp-compact .tcp-title {
  font-size: 13px;
}
[data-travel-command-dialog] .tcp-compact .tcp-description {
  font-size: 11.5px;
}
[data-travel-command-dialog] .tcp-compact .tcp-jump {
  min-height: 26px;
  padding: 4px 7px;
  color: var(--tcp-accent);
  background: var(--tcp-soft);
  font-size: 11px;
}
[data-travel-command-dialog] .tcp-portal .tcp-jump {
  width: 28px;
  height: 28px;
  padding: 5px;
  border-radius: 50%;
}
[data-travel-command-dialog] .tcp-empty {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 12px;
  min-height: 220px;
  padding: 26px 12px;
  text-align: center;
  color: var(--tcp-muted);
  overflow-wrap: anywhere;
}
[data-travel-command-dialog] .tcp-empty strong {
  color: var(--tcp-ink);
  font-size: 16px;
}
[data-travel-command-dialog] .tcp-empty p {
  margin: 0;
  font-size: 13px;
}
[data-travel-command-dialog] .tcp-reset {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 38px;
  padding: 8px 15px;
  border-radius: 10px;
  background: var(--tcp-accent-solid);
  color: var(--tcp-accent-ink);
  font-size: 13px;
}
[data-travel-command-dialog] .tcp-footer {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  min-width: 0;
  padding: 11px 22px;
  border-top: 1px solid var(--tcp-line);
  background: var(--tcp-surface);
  color: var(--tcp-muted);
  font-size: 12px;
}
[data-travel-command-dialog] .tcp-key-help {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
[data-travel-command-dialog] .tcp-status {
  min-width: 0;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
[data-travel-command-dialog] .tcp-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@media (max-width: 760px) {
  dialog[data-travel-command-dialog] {
    padding: max(10px, env(safe-area-inset-top, 0px)) max(10px, env(safe-area-inset-right, 0px)) max(10px, env(safe-area-inset-bottom, 0px)) max(10px, env(safe-area-inset-left, 0px));
  }
  [data-travel-command-dialog] .tcp-panel {
    border-radius: 19px;
  }
  [data-travel-command-dialog] .tcp-header {
    padding: 15px 14px 12px;
  }
  [data-travel-command-dialog] .tcp-heading {
    margin-bottom: 10px;
  }
  [data-travel-command-dialog] .tcp-scroll {
    padding: 12px 12px 18px;
  }
  [data-travel-command-dialog] .tcp-section[data-group="commands"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  [data-travel-command-dialog] .tcp-cell {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px;
  }
  [data-travel-command-dialog] .tcp-primary {
    width: 100%;
    flex: 1 1 auto;
  }
  [data-travel-command-dialog] .tcp-actions {
    width: 100%;
    max-width: 100%;
    justify-content: flex-start;
  }
  [data-travel-command-dialog] .tcp-pill {
    min-height: 36px;
    padding: 7px 10px;
    font-size: 12px;
  }
  [data-travel-command-dialog] .tcp-jump {
    min-height: 36px;
  }
  [data-travel-command-dialog] .tcp-footer {
    padding: 10px 14px;
  }
  [data-travel-command-dialog] .tcp-compact .tcp-cell {
    height: 100%;
  }
}
@media (max-width: 530px) {
  [data-travel-command-dialog] .tcp-heading h2 {
    font-size: 17px;
  }
  [data-travel-command-dialog] .tcp-heading-left {
    gap: 8px;
  }
  [data-travel-command-dialog] .tcp-shortcut,
  [data-travel-command-dialog] .tcp-key-help {
    display: none;
  }
  [data-travel-command-dialog] .tcp-close {
    min-width: 36px;
    min-height: 36px;
    padding: 5px;
  }
  [data-travel-command-dialog] .tcp-search {
    min-height: 48px;
    gap: 8px;
    padding: 5px 10px;
    border-radius: 12px;
  }
  [data-travel-command-dialog] .tcp-hint {
    font-size: 13px;
  }
  [data-travel-command-dialog] .tcp-tabs {
    gap: 3px;
    margin-top: 10px;
  }
  [data-travel-command-dialog] .tcp-tab {
    flex-direction: column;
    gap: 1px;
    min-height: 47px;
    padding: 3px 1px;
    font-size: 12px;
    line-height: 1.3;
    border-radius: 9px;
  }
  [data-travel-command-dialog] .tcp-tab-count {
    padding: 0 4px;
    font-size: 10px;
  }
  [data-travel-command-dialog] .tcp-section[data-group="portals"] {
    grid-template-columns: minmax(0, 1fr);
  }
  [data-travel-command-dialog] .tcp-section[data-group="commands"] .tcp-cell {
    padding: 10px;
  }
  [data-travel-command-dialog] .tcp-section[data-group="commands"] .tcp-primary {
    gap: 5px;
  }
  [data-travel-command-dialog] .tcp-section[data-group="commands"] .tcp-title {
    font-size: 12.5px;
  }
  [data-travel-command-dialog] .tcp-section[data-group="commands"] .tcp-description {
    font-size: 11px;
  }
  [data-travel-command-dialog] .tcp-compact .tcp-jump {
    padding: 4px 6px;
    font-size: 10.5px;
  }
  [data-travel-command-dialog] .tcp-footer {
    padding: 8px 14px;
    font-size: 11px;
  }
  [data-travel-command-dialog] .tcp-section + .tcp-section {
    margin-top: 18px;
  }
}
@media (max-width: 340px) {
  [data-travel-command-dialog] .tcp-section[data-group="commands"] {
    grid-template-columns: minmax(0, 1fr);
  }
  [data-travel-command-dialog] .tcp-header {
    padding-inline: 10px;
  }
  [data-travel-command-dialog] .tcp-scroll {
    padding-inline: 9px;
  }
  [data-travel-command-dialog] .tcp-season {
    display: none;
  }
}
@media (max-height: 490px) {
  [data-travel-command-dialog] .tcp-heading {
    margin-bottom: 6px;
  }
  [data-travel-command-dialog] .tcp-header {
    padding-top: 8px;
    padding-bottom: 8px;
  }
  [data-travel-command-dialog] .tcp-tabs {
    margin-top: 7px;
  }
  [data-travel-command-dialog] .tcp-footer {
    padding-block: 6px;
  }
  [data-travel-command-dialog] .tcp-empty {
    min-height: 120px;
  }
}
@media (max-height: 320px) {
  [data-travel-command-dialog] .tcp-heading,
  [data-travel-command-dialog] .tcp-footer {
    display: none;
  }
  [data-travel-command-dialog] .tcp-tabs {
    margin-top: 5px;
  }
  [data-travel-command-dialog] .tcp-tab {
    min-height: 30px;
    flex-direction: row;
  }
}
@media (forced-colors: active) {
  [data-travel-command-dialog] .tcp-row[data-active="true"],
  [data-travel-command-dialog] .tcp-tab[aria-pressed="true"] {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }
}
@media (prefers-reduced-motion: reduce) {
  [data-travel-command-dialog] * {
    scroll-behavior: auto;
  }
}
`;

interface PaletteContentProps
  extends Omit<CommandPaletteModalProps, 'open'> {
  inputRef: React.RefObject<HTMLInputElement>;
}

function PaletteContent({
  inputRef,
  onClose,
  onOpenTool,
  onOpenStampModal,
  onLocateSpot,
}: PaletteContentProps): React.ReactElement {
  const sources = React.useMemo(getSources, []);
  const { store } = sources;

  const activeSeason = useTravelField(store, 'season') ?? 'winter';
  const timeOfDay = useTravelField(store, 'timeOfDay');
  const storedItineraries = useTravelField(store, 'itineraries');
  const itineraries = storedItineraries ?? sources.days;

  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const compositionRef = React.useRef(false);
  const pointerStartedOutside = React.useRef(false);

  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<FilterId>('all');
  const [cursor, setCursor] = React.useState(0);

  const instanceId = React.useId();
  const headingId = `${instanceId}-heading`;
  const resultsId = `${instanceId}-results`;
  const helpId = `${instanceId}-help`;
  const statusId = `${instanceId}-status`;

  const spotsById = React.useMemo(
    () => new Map(sources.spots.map((spot) => [spot.id, spot] as const)),
    [sources],
  );

  const staticIndex = React.useMemo(
    () => buildStaticIndex(sources),
    [sources],
  );

  const dayIndex = React.useMemo(
    () => buildDayIndex(itineraries, activeSeason, spotsById),
    [itineraries, activeSeason, spotsById],
  );

  const hasTools = typeof onOpenTool === 'function';

  const commandIndex = React.useMemo(
    () => buildCommandIndex(store !== null, hasTools),
    [store, hasTools],
  );

  const index = React.useMemo(
    () => [...staticIndex, ...dayIndex, ...commandIndex],
    [staticIndex, dayIndex, commandIndex],
  );

  const parsedQuery = React.useMemo(() => parseQuery(query), [query]);

  const result = React.useMemo(
    () => searchEntries(index, parsedQuery, filter),
    [index, parsedQuery, filter],
  );

  const activeIndex =
    result.entries.length === 0
      ? -1
      : Math.min(Math.max(0, cursor), result.entries.length - 1);

  const activeCellId =
    activeIndex >= 0 ? `${instanceId}-cell-${activeIndex}` : undefined;

  const isHome = !parsedQuery.active && filter === 'all';

  const resetPosition = React.useCallback(() => {
    setCursor(0);

    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, []);

  const updateQuery = React.useCallback(
    (value: string) => {
      setQuery(value);
      resetPosition();
    },
    [resetPosition],
  );

  const chooseFilter = React.useCallback(
    (next: FilterId) => {
      setFilter(next);
      resetPosition();
      inputRef.current?.focus({ preventScroll: true });
    },
    [inputRef, resetPosition],
  );

  const clearSearch = React.useCallback(() => {
    updateQuery('');
    inputRef.current?.focus({ preventScroll: true });
  }, [inputRef, updateQuery]);

  const resetSearch = React.useCallback(() => {
    setQuery('');
    setFilter('all');
    resetPosition();
    inputRef.current?.focus({ preventScroll: true });
  }, [inputRef, resetPosition]);

  const activate = React.useCallback(
    (entry: SearchEntry) => {
      const { target } = entry;

      if (target.group === 'portals') {
        return;
      }

      if (
        target.group === 'commands' &&
        target.command.action.type === 'tool'
      ) {
        if (onOpenTool) {
          const tool = target.command.action.value;
          onClose();
          onOpenTool(tool);
        }
        return;
      }

      if (!store) {
        return;
      }

      switch (target.group) {
        case 'spots':
          if (onLocateSpot) onLocateSpot(target.spot);
          else locateSpot(store, target.spot);
          break;

        case 'works':
          openWork(store, target.work);
          break;

        case 'days':
          openDay(store, target.day);
          break;

        case 'commands': {
          const action = target.command.action;
          if (action.type !== 'tool') {
            executeStoreCommand(store, action);
          }
          break;
        }
      }

      onClose();
    },
    [store, onClose, onOpenTool, onLocateSpot],
  );

  const openStamp = React.useCallback(
    (spot: Spot) => {
      if (onOpenStampModal) {
        onClose();
        onOpenStampModal(spot);
      }
    },
    [onClose, onOpenStampModal],
  );

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;

    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }

    const viewport = window.visualViewport;

    const resizeToViewport = () => {
      if (!viewport) {
        return;
      }

      const height = Math.max(1, Math.floor(viewport.height));
      const width = Math.max(1, Math.floor(viewport.width));

      dialog.style.height = `${height}px`;
      dialog.style.width = `${width}px`;
      dialog.style.top = `${Math.max(0, viewport.offsetTop)}px`;
      dialog.style.left = `${Math.max(0, viewport.offsetLeft)}px`;
      dialog.style.right = 'auto';
      dialog.style.bottom = 'auto';
    };

    resizeToViewport();
    viewport?.addEventListener('resize', resizeToViewport);
    viewport?.addEventListener('scroll', resizeToViewport);

    inputRef.current?.focus({ preventScroll: true });

    return () => {
      viewport?.removeEventListener('resize', resizeToViewport);
      viewport?.removeEventListener('scroll', resizeToViewport);

      const shouldRestore =
        document.activeElement === document.body ||
        document.activeElement === null ||
        dialog.contains(document.activeElement);

      if (typeof dialog.close === 'function' && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      root.style.overflow = previousRootOverflow;
      body.style.overflow = previousBodyOverflow;

      if (shouldRestore && previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [inputRef]);

  const moveCursor = React.useCallback(
    (direction: -1 | 1) => {
      const length = result.entries.length;

      if (length === 0) {
        return;
      }

      const next = (activeIndex + direction + length) % length;
      setCursor(next);

      inputRef.current?.focus({ preventScroll: true });

      const cell = document.getElementById(`${instanceId}-cell-${next}`);
      const scroll = scrollRef.current;

      if (!cell || !scroll) {
        return;
      }

      const row = cell.parentElement ?? cell;
      const rowRect = row.getBoundingClientRect();
      const scrollRect = scroll.getBoundingClientRect();
      const margin = 8;

      if (rowRect.top < scrollRect.top + margin) {
        scroll.scrollTop -= scrollRect.top + margin - rowRect.top;
      } else if (rowRect.bottom > scrollRect.bottom - margin) {
        scroll.scrollTop += rowRect.bottom - scrollRect.bottom + margin;
      }
    },
    [activeIndex, inputRef, instanceId, result.entries.length],
  );

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        compositionRef.current ||
        event.keyCode === 229
      ) {
        return;
      }

      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]',
          ),
        ).filter(
          (element) =>
            element.tabIndex >= 0 &&
            element.getAttribute('aria-hidden') !== 'true' &&
            !element.hasAttribute('hidden') &&
            element.getClientRects().length > 0,
        );

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (!first || !last) {
          event.preventDefault();
          inputRef.current?.focus({ preventScroll: true });
          return;
        }

        if (
          event.shiftKey &&
          (document.activeElement === first ||
            !dialog.contains(document.activeElement))
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            !dialog.contains(document.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }

        return;
      }

      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        moveCursor(event.key === 'ArrowUp' ? -1 : 1);
        return;
      }

      if (
        event.key === 'Enter' &&
        (event.target === inputRef.current ||
          event.target === dialog ||
          event.target === document ||
          event.target === window)
      ) {
        event.preventDefault();
        event.stopPropagation();

        if (event.repeat || !activeCellId) {
          return;
        }

        const cell = document.getElementById(activeCellId);
        const primary = cell?.querySelector<HTMLElement>(
          '[data-palette-primary="true"]',
        );

        if (
          primary instanceof HTMLButtonElement &&
          primary.disabled
        ) {
          cell?.querySelector<HTMLAnchorElement>('a[href]')?.click();
          return;
        }

        primary?.click();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [activeCellId, inputRef, moveCursor, onClose]);

  const status = isHome
    ? `${result.counts.spots} 处圣地 · ${result.counts.works} 部作品 · ${result.counts.days} 天行程`
    : result.entries.length > 0
      ? `${activeIndex + 1} / ${result.entries.length} 条结果`
      : '没有匹配结果';

  return (
    <dialog
      ref={dialogRef}
      data-travel-command-dialog=""
      data-season={activeSeason}
      data-night={isNightMode(timeOfDay) ? 'true' : 'false'}
      aria-modal="true"
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        if (!compositionRef.current) {
          onClose();
        }
      }}
      onPointerDown={(event) => {
        pointerStartedOutside.current = event.target === event.currentTarget;
      }}
      onPointerUp={(event) => {
        if (
          pointerStartedOutside.current &&
          event.target === event.currentTarget
        ) {
          pointerStartedOutside.current = false;
          onClose();
        }
      }}
      onPointerCancel={() => {
        pointerStartedOutside.current = false;
      }}
    >
      <style>{PALETTE_CSS}</style>

      <div className="tcp-panel">
        <header className="tcp-header">
          <div className="tcp-heading">
            <div className="tcp-heading-left">
              <h2 id={headingId}>搜索旅程</h2>
              <span className="tcp-season">
                {SEASON_NAMES[activeSeason]}
                {isNightMode(timeOfDay) ? ' · 夜' : ' · 昼'}
              </span>
            </div>

            <div className="tcp-heading-right">
              <span className="tcp-shortcut" aria-hidden="true">
                <kbd>Ctrl K</kbd> / <kbd>⌘ K</kbd>
              </span>
              <button
                type="button"
                className="tcp-close"
                onClick={onClose}
                aria-label="关闭搜索面板"
                title="关闭搜索面板（Esc）"
              >
                <CloseIcon />
                <span>关闭</span>
              </button>
            </div>
          </div>

          <div className="tcp-search">
            <SearchIcon />
            <div className="tcp-input-wrap">
              {!query && (
                <span className="tcp-hint" aria-hidden="true">
                  搜索圣地、作品、城市、Day 或命令
                </span>
              )}
              <input
                ref={inputRef}
                className="tcp-input"
                type="search"
                role="combobox"
                aria-label="搜索圣地、作品、日程、命令和官方门户"
                aria-autocomplete="list"
                aria-expanded="true"
                aria-haspopup="grid"
                aria-controls={resultsId}
                aria-activedescendant={activeCellId}
                aria-describedby={`${helpId} ${statusId}`}
                value={query}
                onChange={(event) => updateQuery(event.currentTarget.value)}
                onCompositionStart={() => {
                  compositionRef.current = true;
                }}
                onCompositionEnd={(event) => {
                  compositionRef.current = false;
                  updateQuery(event.currentTarget.value);
                }}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
              />
            </div>

            {query && (
              <button
                type="button"
                className="tcp-clear"
                onClick={clearSearch}
                aria-label="清空搜索内容"
              >
                <CloseIcon />
              </button>
            )}
          </div>

          <nav className="tcp-tabs" aria-label="搜索范围">
            <button
              type="button"
              className="tcp-tab"
              aria-pressed={filter === 'all'}
              onClick={() => chooseFilter('all')}
            >
              <span>全部</span>
              <span className="tcp-tab-count">{result.matchingTotal}</span>
            </button>
            {GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                className="tcp-tab"
                aria-pressed={filter === group.id}
                aria-label={`${group.title}，${result.counts[group.id]} 条`}
                onClick={() => chooseFilter(group.id)}
              >
                <span>{group.short}</span>
                <span className="tcp-tab-count">{result.counts[group.id]}</span>
              </button>
            ))}
          </nav>
        </header>

        <div className="tcp-scroll" ref={scrollRef}>
          <div
            className="tcp-grid"
            role="grid"
            aria-label="搜索结果"
            id={resultsId}
          >
            {result.sections.map((section) => (
              <div
                key={section.group}
                role="rowgroup"
                className="tcp-section"
                data-group={section.group}
                aria-label={GROUP_TITLES[section.group]}
              >
                <div className="tcp-section-heading" role="row">
                  <h3 role="columnheader">
                    <span>{GROUP_TITLES[section.group]}</span>
                    <span className="tcp-section-count">
                      {section.entries.length}
                    </span>
                  </h3>
                </div>

                {section.entries.map((entry, offset) => {
                  const indexInResults = section.start + offset;

                  return (
                    <ResultRow
                      key={entry.key}
                      entry={entry}
                      cellId={`${instanceId}-cell-${indexInResults}`}
                      index={indexInResults}
                      active={indexInResults === activeIndex}
                      hasStore={store !== null}
                      onActivate={activate}
                      onSelect={setCursor}
                      onStamp={onOpenStampModal ? openStamp : undefined}
                    />
                  );
                })}
              </div>
            ))}
          </div>

          {result.entries.length === 0 && (
            <div className="tcp-empty">
              <SearchIcon />
              <strong>没有找到匹配的内容</strong>
              <p>
                {filter === 'all'
                  ? '可以试试城市、作品日文名、分类或 Day 03。'
                  : '试试其他关键词，或切换到全部分组。'}
              </p>
              <button
                type="button"
                className="tcp-reset"
                onClick={resetSearch}
              >
                返回全部入口
              </button>
            </div>
          )}
        </div>

        <footer className="tcp-footer">
          <span className="tcp-key-help" aria-hidden="true">
            <kbd>↑</kbd>
            <kbd>↓</kbd>
            <span>选择</span>
            <kbd>Enter</kbd>
            <span>确认</span>
            <kbd>Tab</kbd>
            <span>外链</span>
            <kbd>Esc</kbd>
            <span>关闭</span>
          </span>

          <span
            className="tcp-status"
            id={statusId}
            aria-live="polite"
            aria-atomic="true"
          >
            {status}
          </span>

          <span className="tcp-sr" id={helpId}>
            使用上下方向键选择结果，回车执行主操作。
            使用 Tab 键访问所选结果的外部链接。
            按 Escape 关闭。外部链接在新标签页打开。
          </span>
        </footer>
      </div>
    </dialog>
  );
}

export function CommandPaletteModal({
  open,
  onClose,
  ...callbacks
}: CommandPaletteModalProps): React.ReactPortal | null {
  const [openedByShortcut, setOpenedByShortcut] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const visible = open || openedByShortcut;

  React.useEffect(() => {
    if (open && openedByShortcut) {
      setOpenedByShortcut(false);
    }
  }, [open, openedByShortcut]);

  const dismiss = React.useCallback(() => {
    setOpenedByShortcut(false);
    onClose();
  }, [onClose]);

  React.useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.keyCode === 229 ||
        event.altKey ||
        event.shiftKey ||
        !(event.ctrlKey || event.metaKey) ||
        (event.key.toLowerCase() !== 'k' && event.code !== 'KeyK')
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (event.repeat) {
        return;
      }

      if (visible) {
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
      } else {
        setOpenedByShortcut(true);
      }
    };

    window.addEventListener('keydown', handleShortcut, true);

    return () => {
      window.removeEventListener('keydown', handleShortcut, true);
    };
  }, [visible]);

  if (!visible || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <PaletteContent
      {...callbacks}
      inputRef={inputRef}
      onClose={dismiss}
    />,
    document.body,
  );
}

export default CommandPaletteModal;
