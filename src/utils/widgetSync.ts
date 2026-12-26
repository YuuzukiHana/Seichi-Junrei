import {
  getEntityAliasIds,
  resolveCanonicalPoiId,
} from '../data/pois/entity-dedup';
import { REGION_META } from '../types/travel';
import type { DayPlan, Season, Spot, TransportLeg } from '../types/travel';

export type TodaySpotRoleLabel = '当日首站' | '下一站' | '当日末站';

export interface TodayWidgetSnapshot {
  season: Season;
  day: number;
  dateLabel: string;
  dayTitle: string;
  regionLabel: string;
  spotRoleLabel: TodaySpotRoleLabel;
  nextSpotName: string;
  nextSpotNameJa: string;
  nextSpotTimeSlot: string;
  nextSpotLat: number;
  nextSpotLng: number;
  hotelNameZh: string;
  isPrivateOnsen: boolean;
  transitWarning: string;
  stampCount: number;
  updatedAt: string;
}

const WIDGET_STORAGE_KEY = 'seichi-today-widget-v1';
const OLED_STORAGE_KEY = 'seichi-oled-night-v1';
const NATIVE_TIMEOUT_MS = 5000;

const LAST_SERVICE_PATTERN =
  /末班|末车|末車|末船|尾班|末便|终电|終電|终班|終バス|終便|最終列車|最終便|最后一?班|最后一?趟|last\s+(?:train|bus|ferry|departure)/i;

const DISRUPTION_PATTERN =
  /停运|停運|停驶|停航|停开|封路|封山|取消|欠航|運休|延误|遅延|晚点|停飞|停摆|风浪|大风|強風|强风|暴雪|大雪|暴雨|台风|台風|浓雾|结冰|道路管制|運転見合わせ/;

const TRANSFER_PATTERN =
  /换乘|換乘|转乘|轉乘|换车|转车|中转|接驳|衔接|乘换|乗り?換え?|乗り?継ぎ?|时间紧|赶不上|错过|预留|转线|转站|transfer|connection/i;

const FERRY_PATTERN = /渡轮|渡輪|渡船|船班|船期|汽船|フェリー|ferry/i;

interface TransitAlert {
  priority: number;
  text: string;
}

function getTransitAlert(leg: TransportLeg): TransitAlert | undefined {
  const note = leg.note?.trim() || '';
  const line = leg.lineName?.trim() || '';
  const source = `${line} ${note}`;
  const isFerry = leg.mode === 'ferry' || FERRY_PATTERN.test(source);

  let priority: number;
  let reminder: string;

  if (LAST_SERVICE_PATTERN.test(source)) {
    priority = 0;
    reminder = '请提前核对末班时间';
  } else if (DISRUPTION_PATTERN.test(source)) {
    priority = 1;
    reminder = '出发前请确认当日运行公告';
  } else if (isFerry) {
    priority = 2;
    reminder = '请核对渡轮船期、登船时间及停航公告';
  } else if (TRANSFER_PATTERN.test(source)) {
    priority = 3;
    reminder = '请预留充足的换乘时间';
  } else if (leg.mode === 'ropeway') {
    priority = 4;
    reminder = '请确认索道末班时间和风力停运公告';
  } else if (leg.mode === 'sleeper-train') {
    priority = 4;
    reminder = '请提前确认寝台列车的车票和发车时间';
  } else if (leg.reservationRequired) {
    priority = 5;
    reminder = '本段交通需提前预约';
  } else {
    return undefined;
  }

  const route = line || [leg.from, leg.to].filter(Boolean).join(' → ');
  const advice = note || reminder;
  const prefix =
    isFerry && !FERRY_PATTERN.test(`${route} ${advice}`)
      ? `渡轮 ${route}`.trim()
      : route;

  const text =
    prefix && !advice.includes(prefix)
      ? `${prefix}｜${advice}`
      : advice;

  return { priority, text };
}

function buildTransitWarning(dayPlan: DayPlan): string {
  const alerts: TransitAlert[] = [];

  for (const leg of dayPlan.transports ?? []) {
    const alert = getTransitAlert(leg);
    if (alert) {
      alerts.push(alert);
    }
  }

  alerts.sort((left, right) => left.priority - right.priority);

  const messages = new Set<string>();

  for (const alert of alerts) {
    messages.add(alert.text);
    if (messages.size >= 2) {
      break;
    }
  }

  const weather = dayPlan.weatherSeasonalNote?.trim();

  if (
    weather &&
    !Array.from(messages).some((message) => message.includes(weather))
  ) {
    messages.add(weather);
  }

  return (
    Array.from(messages).join(' · ') ||
    '出发前请核对当天的交通班次和天气。'
  );
}

/**
 * 根据当日已打卡印章进度计算当前应前往的景点：
 * - 若当日尚无打卡进度，明确标为「当日首站」，取首个有效景点；
 * - 若当日已有部分打卡，取首个尚未打卡的有效景点并标为「下一站」；
 * - 若当日全部有效景点已打卡，取最后一个有效景点并标为「当日末站」。
 * 坐标缺失时使用成对的零值，消费端据此关闭直达导航。
 */
export function buildTodayWidgetSnapshot(
  season: Season,
  dayPlan: DayPlan,
  poiMap: Record<string, Spot>,
  stampCount: number,
  collectedStamps?: Record<string, unknown>,
): TodayWidgetSnapshot {
  const validItems = (dayPlan.spots ?? []).filter(({ poiId }) => {
    const spot = poiMap[poiId];
    return Boolean(spot?.nameZh?.trim() || spot?.nameJa?.trim());
  });

  const hasSeasonStamp = (poiId: string): boolean => {
    if (!collectedStamps) {
      return false;
    }

    const canonicalId = resolveCanonicalPoiId(poiId);
    const candidateKeys = new Set<string>([
      canonicalId,
      poiId,
      ...getEntityAliasIds(canonicalId),
    ]);

    for (const key of candidateKeys) {
      if (!Object.prototype.hasOwnProperty.call(collectedStamps, key)) {
        continue;
      }
      const entry = collectedStamps[key];
      if (!entry || typeof entry !== 'object') {
        continue;
      }
      const stampSeason = (entry as { season?: unknown }).season;
      if (stampSeason === season) {
        return true;
      }
    }

    for (const entry of Object.values(collectedStamps)) {
      if (!entry || typeof entry !== 'object') {
        continue;
      }
      const typed = entry as { poiId?: unknown; season?: unknown };
      if (
        typeof typed.poiId === 'string' &&
        resolveCanonicalPoiId(typed.poiId) === canonicalId &&
        typed.season === season
      ) {
        return true;
      }
    }

    return false;
  };

  const visitedCount = collectedStamps
    ? validItems.filter((item) => hasSeasonStamp(item.poiId)).length
    : 0;

  let nextItem = validItems[0];
  let spotRoleLabel: TodaySpotRoleLabel = '当日首站';

  if (visitedCount > 0) {
    const nextUnvisited = validItems.find(
      (item) => !hasSeasonStamp(item.poiId),
    );

    if (nextUnvisited) {
      nextItem = nextUnvisited;
      spotRoleLabel = '下一站';
    } else if (validItems.length > 0) {
      nextItem = validItems[validItems.length - 1];
      spotRoleLabel = '当日末站';
    }
  }

  const nextSpot = nextItem ? poiMap[nextItem.poiId] : undefined;
  const lat = nextSpot?.lat ?? Number.NaN;
  const lng = nextSpot?.lng ?? Number.NaN;

  const hasCoordinates =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    (lat !== 0 || lng !== 0);

  const hotel = dayPlan.hotel;

  return {
    season,
    day: dayPlan.day,
    dateLabel: dayPlan.dateLabel?.trim() || '',
    dayTitle:
      dayPlan.title?.trim() ||
      dayPlan.subtitle?.trim() ||
      dayPlan.baseCity?.trim() ||
      '',
    regionLabel:
      REGION_META[dayPlan.region]?.nameZh ||
      dayPlan.baseCity?.trim() ||
      '',
    spotRoleLabel,
    nextSpotName:
      nextSpot?.nameZh?.trim() || nextSpot?.nameJa?.trim() || '',
    nextSpotNameJa: nextSpot?.nameJa?.trim() || '',
    nextSpotTimeSlot:
      nextItem?.timeSlot?.trim() || nextSpot?.bestTime?.trim() || '',
    nextSpotLat: hasCoordinates ? lat : 0,
    nextSpotLng: hasCoordinates ? lng : 0,
    hotelNameZh:
      hotel?.nameZh?.trim() || hotel?.nameJa?.trim() || '',
    isPrivateOnsen: Boolean(hotel?.isPrivateOnsen),
    transitWarning: buildTransitWarning(dayPlan),
    stampCount: Number.isFinite(stampCount)
      ? Math.max(0, Math.trunc(stampCount))
      : 0,
    updatedAt: new Date().toISOString(),
  };
}

type WidgetBridgeReply =
  | void
  | boolean
  | {
      success?: boolean;
      updated?: boolean;
      synced?: boolean;
      ok?: boolean;
    };

interface SeichiWidgetBridge {
  updateWidget(
    snapshot: TodayWidgetSnapshot,
  ): WidgetBridgeReply | Promise<WidgetBridgeReply>;
}

interface WidgetCapacitor {
  platform?: string;
  getPlatform?: () => string;
  isNativePlatform?: () => boolean;
  Plugins?: {
    SeichiWidgetBridge?: SeichiWidgetBridge;
  };
}

function getAndroidRuntime(): WidgetCapacitor | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  try {
    const capacitor = (
      window as Window & { Capacitor?: WidgetCapacitor }
    ).Capacitor;

    if (!capacitor) {
      return undefined;
    }

    const platform = capacitor.getPlatform?.() || capacitor.platform;

    if (platform && platform !== 'android') {
      return undefined;
    }

    if (capacitor.isNativePlatform?.() === false) {
      return undefined;
    }

    if (
      platform === 'android' ||
      typeof capacitor.Plugins?.SeichiWidgetBridge?.updateWidget ===
        'function'
    ) {
      return capacitor;
    }

    return undefined;
  } catch {
    return undefined;
  }
}

export function isAndroidWidgetHost(): boolean {
  return getAndroidRuntime() !== undefined;
}

function writeLocal(
  key: string,
  value: boolean | TodayWidgetSnapshot,
): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Android 插件接收扁平快照，负责写入 SharedPreferences 并通知
 * AppWidgetManager 刷新已添加到桌面的组件。
 */
async function pushNativeWidget(
  bridge: SeichiWidgetBridge,
  snapshot: TodayWidgetSnapshot,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeout = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), NATIVE_TIMEOUT_MS);
    });

    const reply = await Promise.race([
      bridge.updateWidget(snapshot),
      timeout,
    ]);

    if (reply === false) {
      return false;
    }

    if (typeof reply === 'object' && reply !== null) {
      return (
        reply.success !== false &&
        reply.updated !== false &&
        reply.synced !== false &&
        reply.ok !== false
      );
    }

    return true;
  } catch {
    return false;
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

// 原生写入按调用顺序执行，避免快速切日时较早的请求覆盖新的行程。
let nativeWriteQueue: Promise<boolean> = Promise.resolve(false);

export async function syncTodayWidgetSnapshot(
  snapshot: TodayWidgetSnapshot,
): Promise<{ syncedNative: boolean; savedLocal: boolean }> {
  const payload: TodayWidgetSnapshot = { ...snapshot };
  const savedLocal = writeLocal(WIDGET_STORAGE_KEY, payload);

  try {
    const bridge =
      getAndroidRuntime()?.Plugins?.SeichiWidgetBridge;

    if (!bridge || typeof bridge.updateWidget !== 'function') {
      return { syncedNative: false, savedLocal };
    }

    const dispatch = () => pushNativeWidget(bridge, payload);
    const request = nativeWriteQueue.then(dispatch, dispatch);

    nativeWriteQueue = request;

    const syncedNative = await request;

    return { syncedNative, savedLocal };
  } catch {
    return { syncedNative: false, savedLocal };
  }
}

export function loadOledNightPreference(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    const value = window.localStorage.getItem(OLED_STORAGE_KEY);
    return value === 'true' || value === '1';
  } catch {
    return false;
  }
}

export function applyOledNightAttribute(enabled: boolean): void {
  if (
    typeof document !== 'undefined' &&
    document.documentElement?.dataset
  ) {
    document.documentElement.dataset.oled = enabled ? 'true' : 'false';
  }
}

export function saveOledNightPreference(enabled: boolean): void {
  writeLocal(OLED_STORAGE_KEY, enabled);
  applyOledNightAttribute(enabled);
}
