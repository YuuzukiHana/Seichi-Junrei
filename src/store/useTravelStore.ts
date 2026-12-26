import { create } from 'zustand';

import {
  POI_MAP,
  getEntityAliasIds,
  resolveCanonicalPoiId,
} from '../data/pois/index';
import { WINTER_DAYS } from '../data/winter/index';
import { SUMMER_DAYS } from '../data/summer/index';
import { SOYA_DAY, upgradeSoyaTemplate } from '../data/soya-route';
import {
  compactSharePayload,
  decodeSharePayloadDetailed,
  getDecodedShareMetadata,
} from '../utils/share';
import { resolveThemeVariant } from '../types/theme';
import {
  dateTripDays,
  isCalendarDate,
  isTripStartDate,
  isTripStartDates,
  nextTripStartDate,
  SAMPLE_START_DATES,
  type TripStartDates,
} from '../utils/tripDates';

import type { CollectedStamp } from '../types/stamps';
import type {
  MapFilterState,
  PendingShareImport,
  ShareImportBackup,
  ShareImportMeta,
  SharePayload,
  TravelStoreState,
} from '../types/store';
import type {
  DayPlan,
  DaySpotItem,
  HotelStay,
  LuggageForwardingNote,
  Season,
  TransportLeg,
} from '../types/travel';

const STORAGE_KEY = 'seichi-junrei-state-v1';
export const BACKUP_STORAGE_KEY = 'seichi-junrei-backup-v1';
const HISTORY_STORAGE_KEY = 'seichi-junrei-history-v1';

const STATE_VERSION = 1;
const DAY_COUNT = 30;
const HISTORY_LIMIT = 30;
const SEASONS = ['winter', 'summer'] as const;

type Itineraries = TravelStoreState['itineraries'];
type StampBook = TravelStoreState['collectedStamps'];
type SharedDay = SharePayload['itineraries'][Season][number];
type TravelHistory = Pick<TravelStoreState, 'past' | 'future'>;

type PersistedState = Pick<
  TravelStoreState,
  | 'season'
  | 'tripStartDates'
  | 'timeOfDay'
  | 'reducedMotion'
  | 'preloaderSeen'
  | 'itineraries'
  | 'collectedStamps'
>;

type TravelData = Pick<
  TravelStoreState,
  'season' | 'tripStartDates' | 'itineraries' | 'collectedStamps'
>;

type Guard<T> = (value: unknown) => value is T;
type ValidationRule = (value: unknown) => boolean;

const DEFAULT_ITINERARIES: Itineraries = {
  winter: WINTER_DAYS,
  summer: SUMMER_DAYS,
};

function dateItineraries(days: Itineraries, starts: TripStartDates): Itineraries {
  function withDates(season: Season): DayPlan[] {
    const result = dateTripDays(days[season], starts[season]);
    const index = SOYA_DAY - 1;
    const current = DEFAULT_ITINERARIES[season][index];
    if (current && result[index]?.day === SOYA_DAY) {
      result[index] = upgradeSoyaTemplate(result[index], current);
    }
    return result;
  }
  return {
    winter: withDates('winter'),
    summer: withDates('summer'),
  };
}

// History snapshots already store the complete route. Their Day 1 civil dates
// keep date changes and route changes on the same undo/redo stack.
function snapshotDates(days: Itineraries): TripStartDates {
  const winter = days.winter[0]?.dateISO;
  const summer = days.summer[0]?.dateISO;
  return {
    winter: isTripStartDate(winter) ? winter : SAMPLE_START_DATES.winter,
    summer: isTripStartDate(summer) ? summer : SAMPLE_START_DATES.summer,
  };
}

function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }

  return JSON.parse(JSON.stringify(value)) as T;
}

function hasOwn(object: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isNonNegativeNumber(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0
  );
}

function isDateText(value: unknown): value is string {
  return (
    isString(value) &&
    value.trim().length > 0 &&
    Number.isFinite(Date.parse(value))
  );
}

function isDayNumber(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= DAY_COUNT
  );
}

function isSpotIndex(index: number, length: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < length;
}

function isPoiId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value !== '__proto__' &&
    value !== 'constructor' &&
    value !== 'prototype' &&
    hasOwn(POI_MAP, value) &&
    POI_MAP[value] != null
  );
}

function oneOf<T extends string>(...values: T[]): Guard<T> {
  const allowed = new Set<string>(values);

  return (value: unknown): value is T =>
    typeof value === 'string' && allowed.has(value);
}

function optional(rule: ValidationRule): ValidationRule {
  return (value: unknown): boolean =>
    value === undefined || rule(value);
}

function arrayOf<T>(guard: Guard<T>): Guard<T[]> {
  return (value: unknown): value is T[] => {
    if (!Array.isArray(value)) {
      return false;
    }

    for (const entry of value) {
      if (!guard(entry)) {
        return false;
      }
    }

    return true;
  };
}

function objectSchema<T extends object>(
  rules: Record<keyof T, ValidationRule>,
): Guard<T> {
  const keys = Object.keys(rules) as Array<keyof T & string>;

  return (value: unknown): value is T => {
    if (!isRecord(value)) {
      return false;
    }

    for (const key of Object.keys(value)) {
      if (!hasOwn(rules, key)) {
        return false;
      }
    }

    for (const key of keys) {
      const field = hasOwn(value, key) ? value[key] : undefined;

      if (!rules[key](field)) {
        return false;
      }
    }

    return true;
  };
}

const isSeason = oneOf('winter', 'summer');
const isTimeOfDay = oneOf('day', 'night');

const isRegion = oneOf(
  'hokkaido',
  'tohoku',
  'kanto',
  'chubu',
  'kansai',
  'chugoku-shikoku',
  'kyushu',
);

const isTrainLivery = oneOf(
  'shinkansen',
  'enoden',
  'tarumi',
  'tsugaru-stove',
  'nagasaki-tram',
  'sunrise-sleeper',
  'hokuto-hokkaido',
  'keihan-uji',
);

const isTransportMode = oneOf(
  'shinkansen',
  'limited-express',
  'local-rail',
  'scenic-rail',
  'sleeper-train',
  'ferry',
  'tram',
  'bus',
  'taxi',
  'walk',
  'ropeway',
);

const isPrivateBathType = oneOf(
  'in-room-rotenburo',
  'reservable-kashikiri',
  'both',
);

const isHotelStay = objectSchema<HotelStay>({
  nameZh: isString,
  nameJa: isString,
  area: isString,
  isPrivateOnsen: isBoolean,
  privateBathType: optional(isPrivateBathType),
  priceRangeJpy: isString,
  estimatedNightJpy: isNonNegativeNumber,
  bookingTip: isString,
  poiId: optional(isPoiId),
});

const isDaySpotItem = objectSchema<DaySpotItem>({
  poiId: isPoiId,
  timeSlot: isString,
  stayMinutes: isNonNegativeNumber,
  highlight: isString,
  mealOrDessertNote: optional(isString),
  customNote: optional(isString),
});

const isTransportLeg = objectSchema<TransportLeg>({
  from: isString,
  to: isString,
  mode: isTransportMode,
  lineName: isString,
  durationMin: isNonNegativeNumber,
  costJpy: isNonNegativeNumber,
  passCovered: isBoolean,
  reservationRequired: optional(isBoolean),
  note: isString,
});

const isLuggageForwardingNote = objectSchema<LuggageForwardingNote>({
  fromCity: isString,
  toHotelArea: isString,
  carrier: oneOf('Yamato Takkyubin'),
  estimatedJpy: isNonNegativeNumber,
  tip: isString,
});

const isDayPlan = objectSchema<DayPlan>({
  day: isDayNumber,
  season: isSeason,
  dateISO: optional(isCalendarDate),
  dateLabel: isString,
  title: isString,
  subtitle: isString,
  region: isRegion,
  baseCity: isString,
  trainLivery: isTrainLivery,
  paceSummary: isString,
  weatherSeasonalNote: isString,
  spots: arrayOf(isDaySpotItem),
  transports: arrayOf(isTransportLeg),
  hotel: isHotelStay,
  luggageForwarding: optional(isLuggageForwardingNote),
  dayPlanB: isString,
  estimatedDailyCostJpy: isNonNegativeNumber,
});

const hasStampFields = objectSchema<CollectedStamp>({
  poiId: isPoiId,
  stampDesignId: isString,
  collectedAt: isDateText,
  season: isSeason,
  diaryNote: isString,
  weatherTag: optional(isString),
});

function isCollectedStamp(value: unknown): value is CollectedStamp {
  return (
    hasStampFields(value) &&
    POI_MAP[value.poiId]?.stampDesignId === value.stampDesignId
  );
}

function isStampBook(value: unknown): value is StampBook {
  if (!isRecord(value)) {
    return false;
  }

  for (const [poiId, stamp] of Object.entries(value)) {
    if (!isCollectedStamp(stamp) || stamp.poiId !== poiId) {
      return false;
    }
  }

  return true;
}

function isNotesRecord(value: unknown): value is Record<string, string> {
  if (!isRecord(value)) {
    return false;
  }

  for (const [poiId, note] of Object.entries(value)) {
    if (!isPoiId(poiId) || !isString(note)) {
      return false;
    }
  }

  return true;
}

const isPoiIdList = arrayOf(isPoiId);

const hasSharedDayFields = objectSchema<SharedDay>({
  day: isDayNumber,
  poiIds: isPoiIdList,
  hotelNameZh: optional(isString),
  notes: optional(isNotesRecord),
});

function isSharedDay(value: unknown): value is SharedDay {
  if (!hasSharedDayFields(value)) {
    return false;
  }

  if (value.notes !== undefined) {
    const poiIds = new Set(value.poiIds);

    for (const poiId of Object.keys(value.notes)) {
      if (!poiIds.has(poiId)) {
        return false;
      }
    }
  }

  return true;
}

function hasDistinctDays<T extends { day: number }>(
  value: unknown,
  guard: Guard<T>,
): value is T[] {
  if (!Array.isArray(value) || value.length > DAY_COUNT) {
    return false;
  }

  const seenDays = new Set<number>();

  for (const entry of value) {
    if (
      !guard(entry) ||
      !isDayNumber(entry.day) ||
      seenDays.has(entry.day)
    ) {
      return false;
    }

    seenDays.add(entry.day);
  }

  return true;
}

function isCompleteSeason(
  value: unknown,
  season: Season,
): value is DayPlan[] {
  return (
    hasDistinctDays(value, isDayPlan) &&
    value.length === DAY_COUNT &&
    value.every((plan) => plan.season === season)
  );
}

const isCompleteItineraries = objectSchema<Itineraries>({
  winter: (value) => isCompleteSeason(value, 'winter'),
  summer: (value) => isCompleteSeason(value, 'summer'),
});

const isShareImportBackup = objectSchema<ShareImportBackup>({
  savedAt: isDateText,
  season: isSeason,
  tripStartDates: optional(isTripStartDates),
  itineraries: isCompleteItineraries,
  collectedStamps: isStampBook,
});

// 差异分享允许只携带改动日期，未携带的日期由默认行程补齐。
const isSharedItineraries = objectSchema<SharePayload['itineraries']>({
  winter: (value) => hasDistinctDays(value, isSharedDay),
  summer: (value) => hasDistinctDays(value, isSharedDay),
});

const hasShareFields = objectSchema<SharePayload>({
  v: (value) => value === STATE_VERSION,
  season: isSeason,
  tripStartDates: optional(isTripStartDates),
  itineraries: isSharedItineraries,
  stamps: arrayOf(isCollectedStamp),
});

function isValidSharePayload(value: unknown): value is SharePayload {
  if (!hasShareFields(value)) {
    return false;
  }

  const seenStamps = new Set<string>();

  for (const stamp of value.stamps) {
    if (seenStamps.has(stamp.poiId)) {
      return false;
    }

    seenStamps.add(stamp.poiId);
  }

  return true;
}

function isShareImportMeta(value: unknown): value is ShareImportMeta {
  if (!isRecord(value)) {
    return false;
  }

  const {
    baselineMismatch,
    baselineWarning,
    encodedBaseline,
  } = value;

  return (
    (baselineMismatch === undefined || isBoolean(baselineMismatch)) &&
    (baselineWarning === undefined || isString(baselineWarning)) &&
    (
      encodedBaseline === undefined ||
      encodedBaseline === null ||
      isString(encodedBaseline)
    )
  );
}

function createDefaultMapFilters(): MapFilterState {
  return {
    categories: [],
    specialThemes: [],
    showEasterEggs: false,
    workId: null,
    region: 'all',
    onlyActiveDay: false,
  };
}

function createDefaultPersistedState(): PersistedState {
  const tripStartDates = {
    winter: nextTripStartDate('winter'),
    summer: nextTripStartDate('summer'),
  };
  return {
    season: 'winter',
    tripStartDates,
    timeOfDay: 'day',
    reducedMotion: false,
    preloaderSeen: false,
    itineraries: dateItineraries(deepClone(DEFAULT_ITINERARIES), tripStartDates),
    collectedStamps: {},
  };
}

function serializeState(state: PersistedState, pretty = false): string {
  const snapshot = {
    v: STATE_VERSION,
    season: state.season,
    tripStartDates: state.tripStartDates,
    timeOfDay: state.timeOfDay,
    reducedMotion: state.reducedMotion,
    preloaderSeen: state.preloaderSeen,
    itineraries: state.itineraries,
    collectedStamps: state.collectedStamps,
  };

  return JSON.stringify(snapshot, null, pretty ? 2 : undefined);
}

function parsePersistedState(
  value: unknown,
  fallback: PersistedState,
  source: 'storage' | 'import',
): PersistedState {
  if (!isRecord(value)) {
    throw new Error('旅行存档必须是 JSON 对象。');
  }

  if (
    (hasOwn(value, 'v') && value['v'] !== STATE_VERSION) ||
    (hasOwn(value, 'version') && value['version'] !== STATE_VERSION)
  ) {
    throw new Error('不支持此旅行存档版本。');
  }

  const strict = source === 'import';
  const rawItineraries = value['itineraries'];

  function readField<T>(
    raw: unknown,
    guard: Guard<T>,
    defaultValue: T,
    label: string,
    required = false,
  ): T {
    if (guard(raw)) {
      return raw;
    }

    if (strict && (required || raw !== undefined)) {
      throw new Error(`${label}数据缺失或格式不正确。`);
    }

    return defaultValue;
  }

  function readSeasonDays(season: Season): DayPlan[] {
    const rawDays = isRecord(rawItineraries)
      ? rawItineraries[season]
      : undefined;

    if (isCompleteSeason(rawDays, season)) {
      return rawDays.slice().sort((a, b) => a.day - b.day);
    }

    if (strict) {
      const seasonLabel = season === 'winter' ? '冬季' : '夏季';

      throw new Error(
        `${seasonLabel}行程校验失败，请检查 30 天的日期、景点、交通及酒店数据。`,
      );
    }

    return fallback.itineraries[season];
  }

  const itineraries = {
    winter: readSeasonDays('winter'),
    summer: readSeasonDays('summer'),
  };
  const tripStartDates = readField(
    value['tripStartDates'], isTripStartDates, snapshotDates(itineraries), '出发日期',
  );

  return {
    tripStartDates,
    season: readField(
      value['season'],
      isSeason,
      fallback.season,
      '季节',
    ),
    timeOfDay: readField(
      value['timeOfDay'],
      isTimeOfDay,
      fallback.timeOfDay,
      '昼夜模式',
    ),
    reducedMotion: readField(
      value['reducedMotion'],
      isBoolean,
      fallback.reducedMotion,
      '减少动态效果设置',
    ),
    preloaderSeen: readField(
      value['preloaderSeen'],
      isBoolean,
      fallback.preloaderSeen,
      '启动动画设置',
    ),
    // Keep old snapshots unmodified until the history anchor has been verified.
    itineraries: source === 'storage' ? itineraries : dateItineraries(itineraries, tripStartDates),
    collectedStamps: readField(
      value['collectedStamps'],
      isStampBook,
      fallback.collectedStamps,
      '印章记录',
      true,
    ),
  };
}

function loadPersistedState(): PersistedState {
  const defaults = createDefaultPersistedState();

  if (typeof window === 'undefined') {
    return defaults;
  }

  try {
    const stored = window.localStorage?.getItem(STORAGE_KEY);

    if (stored == null) {
      return defaults;
    }

    const parsed: unknown = JSON.parse(stored);
    return parsePersistedState(parsed, defaults, 'storage');
  } catch (error) {
    console.warn('无法读取旅行存档，已恢复默认状态。', error);
    return defaults;
  }
}

function savePersistedState(state: PersistedState): boolean {
  if (typeof window === 'undefined') {
    return true;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, serializeState(state));
    return true;
  } catch (error) {
    console.warn('旅行存档写入失败，当前修改仍保留在内存中。', error);
    return false;
  }
}

function loadPreImportBackup(): ShareImportBackup | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const stored = window.localStorage?.getItem(BACKUP_STORAGE_KEY);

    if (stored == null) {
      return null;
    }

    const parsed: unknown = JSON.parse(stored);

    if (!isShareImportBackup(parsed)) {
      console.warn('导入前备份结构不完整，已保留当前旅行存档。');
      return null;
    }

    for (const season of SEASONS) {
      parsed.itineraries[season].sort((a, b) => a.day - b.day);
    }

    return parsed;
  } catch (error) {
    console.warn('无法读取导入前备份，当前旅行存档未受影响。', error);
    return null;
  }
}

function removeStoredBackup(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }

  try {
    window.localStorage.removeItem(BACKUP_STORAGE_KEY);
    return true;
  } catch (error) {
    console.warn('无法删除导入前备份，已保留可恢复的数据。', error);
    return false;
  }
}

/**
 * 分享导入先写备份，再写主存档。
 * 恢复备份先写主存档，再删除备份。
 * 第二次写入失败时撤回第一次写入，内存状态只在两步都成功后提交。
 */
function persistShareReplacement(next: TravelStoreState): boolean {
  if (typeof window === 'undefined') {
    return true;
  }

  try {
    const storage = window.localStorage;
    const mainJson = serializeState(next);
    const backup = next.preImportBackup;

    const firstKey = backup === null ? STORAGE_KEY : BACKUP_STORAGE_KEY;
    const firstValue =
      backup === null ? mainJson : JSON.stringify(backup);

    const originalValue = storage.getItem(firstKey);

    storage.setItem(firstKey, firstValue);

    try {
      if (backup !== null) {
        storage.setItem(STORAGE_KEY, mainJson);
      } else {
        storage.removeItem(BACKUP_STORAGE_KEY);
      }
    } catch (error) {
      try {
        if (originalValue === null) {
          storage.removeItem(firstKey);
        } else {
          storage.setItem(firstKey, originalValue);
        }
      } catch (rollbackError) {
        console.error('旅行存档回滚失败，请保留现有备份。', rollbackError);
      }

      throw error;
    }

    return true;
  } catch (error) {
    console.warn('无法安全保存分享导入操作，当前行程未被替换。', error);
    return false;
  }
}

function syncDocumentAppearance(state: PersistedState): void {
  if (
    typeof document === 'undefined' ||
    !document.documentElement?.dataset
  ) {
    return;
  }

  const dataset = document.documentElement.dataset;

  dataset['theme'] = resolveThemeVariant(state.season, state.timeOfDay);
  dataset['reducedMotion'] = String(state.reducedMotion);
}

function pushSnapshot(
  stack: Itineraries[],
  itineraries: Itineraries,
): Itineraries[] {
  return [...stack, deepClone(itineraries)].slice(-HISTORY_LIMIT);
}

/**
 * 历史单独持久化，主存档及 JSON 导出继续使用原有 v1 结构。
 * 从当前路线向栈底逐步记录变化日期，避免重复存储整套双季行程。
 */
const serializedDays = new WeakMap<DayPlan, string>();

function serializeDay(day: DayPlan): string {
  const cached = serializedDays.get(day);

  if (cached !== undefined) {
    return cached;
  }

  const json = JSON.stringify(day);
  serializedDays.set(day, json);

  return json;
}

function historyAnchor(itineraries: Itineraries): string {
  const text = JSON.stringify(itineraries);
  let hash = 0x811c9dc5;

  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }

  return `${text.length}-${(hash >>> 0).toString(16)}`;
}

function encodeHistoryStack(
  current: Itineraries,
  stack: readonly Itineraries[],
): DayPlan[][] {
  const patches: DayPlan[][] = [];
  let previous = current;

  const start = Math.max(0, stack.length - HISTORY_LIMIT);

  for (let index = stack.length - 1; index >= start; index -= 1) {
    const snapshot = stack[index];

    if (!snapshot) {
      continue;
    }

    const patch: DayPlan[] = [];

    for (const season of SEASONS) {
      for (const day of snapshot[season]) {
        const existing = previous[season][day.day - 1];

        if (
          !existing ||
          (
            existing !== day &&
            serializeDay(existing) !== serializeDay(day)
          )
        ) {
          patch.push(day);
        }
      }
    }

    patches.push(patch);
    previous = snapshot;
  }

  return patches;
}

function decodeHistoryStack(
  current: Itineraries,
  value: unknown,
): Itineraries[] | null {
  if (!Array.isArray(value) || value.length > HISTORY_LIMIT) {
    return null;
  }

  const stack: Itineraries[] = [];
  let previous = current;

  for (const patch of value) {
    if (
      !Array.isArray(patch) ||
      patch.length > DAY_COUNT * SEASONS.length
    ) {
      return null;
    }

    const snapshot: Itineraries = {
      winter: previous.winter.slice(),
      summer: previous.summer.slice(),
    };

    const seen = new Set<string>();

    for (const entry of patch) {
      if (!isDayPlan(entry)) {
        return null;
      }

      const key = `${entry.season}-${entry.day}`;

      if (seen.has(key)) {
        return null;
      }

      seen.add(key);
      snapshot[entry.season][entry.day - 1] = entry;
    }

    stack.push(snapshot);
    previous = snapshot;
  }

  return stack.reverse();
}

function loadHistory(current: Itineraries): TravelHistory {
  const empty: TravelHistory = { past: [], future: [] };

  if (typeof window === 'undefined') {
    return empty;
  }

  try {
    const storage = window.localStorage;

    if (!storage || storage.getItem(STORAGE_KEY) === null) {
      return empty;
    }

    const stored = storage.getItem(HISTORY_STORAGE_KEY);

    if (stored === null) {
      return empty;
    }

    const parsed: unknown = JSON.parse(stored);

    if (
      !isRecord(parsed) ||
      parsed['v'] !== STATE_VERSION ||
      parsed['anchor'] !== historyAnchor(current)
    ) {
      return empty;
    }

    const past = decodeHistoryStack(current, parsed['past']);
    const future = decodeHistoryStack(current, parsed['future']);

    if (past === null || future === null) {
      return empty;
    }

    return { past, future };
  } catch (error) {
    console.warn('无法读取旅行撤销历史，主存档仍可使用。', error);
    return empty;
  }
}

function isStorageQuotaError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (
      error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    )
  );
}

function saveHistory(state: TravelStoreState): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const storage = window.localStorage;
    const past = encodeHistoryStack(state.itineraries, state.past);
    const future = encodeHistoryStack(state.itineraries, state.future);

    if (past.length === 0 && future.length === 0) {
      storage.removeItem(HISTORY_STORAGE_KEY);
      return;
    }

    const anchor = historyAnchor(state.itineraries);
    let trimmed = false;

    while (past.length > 0 || future.length > 0) {
      try {
        storage.setItem(
          HISTORY_STORAGE_KEY,
          JSON.stringify({
            v: STATE_VERSION,
            anchor,
            past,
            future,
          }),
        );

        if (trimmed) {
          console.warn('本地存储空间不足，已优先保存最近的撤销历史。');
        }

        return;
      } catch (error) {
        if (!isStorageQuotaError(error)) {
          throw error;
        }

        trimmed = true;

        // 每组差异按最新到最旧排列，移除末项不会破坏较新的记录。
        if (future.length > 0 && future.length >= past.length) {
          future.pop();
        } else {
          past.pop();
        }
      }
    }

    storage.removeItem(HISTORY_STORAGE_KEY);
    console.warn('本地存储空间不足，撤销历史仍保留在内存中。');
  } catch (error) {
    console.warn('无法写入旅行撤销历史，主存档保持有效。', error);
  }
}

function createSpotItem(
  poiId: string,
  timeSlot?: string,
): DaySpotItem | undefined {
  if (!isPoiId(poiId)) {
    return undefined;
  }

  const poi = POI_MAP[poiId];

  if (!poi) {
    return undefined;
  }

  return {
    poiId,
    timeSlot: timeSlot ?? (poi.bestTime || '自由安排'),
    stayMinutes: poi.recommendedDurationMin ?? 60,
    highlight: poi.animeScene || poi.tips || poi.nameZh,
  };
}

function draftDay(
  days: DayPlan[],
  dayNumber: number,
): DayPlan | undefined {
  if (!isDayNumber(dayNumber)) {
    return undefined;
  }

  const index = days.findIndex((plan) => plan.day === dayNumber);
  const original = days[index];

  if (!original) {
    return undefined;
  }

  const draft: DayPlan = {
    ...original,
    spots: original.spots.slice(),
  };

  days[index] = draft;
  return draft;
}

function moveSpot(
  days: DayPlan[],
  fromDay: number,
  toDay: number,
  spotIndex: number,
  targetIndex?: number,
): boolean {
  const source = draftDay(days, fromDay);

  if (!source || !isSpotIndex(spotIndex, source.spots.length)) {
    return false;
  }

  const destination =
    fromDay === toDay ? source : draftDay(days, toDay);

  if (!destination) {
    return false;
  }

  const requestedIndex = targetIndex ?? destination.spots.length;

  if (
    !Number.isInteger(requestedIndex) ||
    requestedIndex < 0 ||
    requestedIndex > destination.spots.length
  ) {
    return false;
  }

  const insertionIndex =
    source === destination
      ? Math.min(requestedIndex, destination.spots.length - 1)
      : requestedIndex;

  if (source === destination && insertionIndex === spotIndex) {
    return false;
  }

  const [item] = source.spots.splice(spotIndex, 1);

  if (!item) {
    return false;
  }

  destination.spots.splice(insertionIndex, 0, item);
  return true;
}

function buildSpotBuckets(
  spots: readonly DaySpotItem[],
): Map<string, DaySpotItem[]> {
  const buckets = new Map<string, DaySpotItem[]>();

  for (const spot of spots.slice().reverse()) {
    const bucket = buckets.get(spot.poiId);

    if (bucket) {
      bucket.push(spot);
    } else {
      buckets.set(spot.poiId, [spot]);
    }
  }

  return buckets;
}

interface PendingDayOrder {
  plan: DayPlan;
  order: SharedDay;
  matched: Array<DaySpotItem | undefined>;
}

function applyDayOrders(
  days: DayPlan[],
  orders: readonly SharedDay[],
  mode: 'optimize' | 'share',
): boolean {
  if (orders.length === 0) {
    return mode === 'share';
  }

  if (orders.length > DAY_COUNT) {
    return false;
  }

  const pending: PendingDayOrder[] = [];
  const remainingSpots: DaySpotItem[] = [];
  const seenDays = new Set<number>();

  let countDifference = 0;
  let orderChanged = false;

  for (const order of orders) {
    if (!isSharedDay(order) || seenDays.has(order.day)) {
      return false;
    }

    seenDays.add(order.day);

    const plan = draftDay(days, order.day);

    if (!plan) {
      return false;
    }

    countDifference += plan.spots.length - order.poiIds.length;

    if (
      plan.spots.length !== order.poiIds.length ||
      plan.spots.some(
        (spot, index) => spot.poiId !== order.poiIds[index],
      )
    ) {
      orderChanged = true;
    }

    const localBuckets = buildSpotBuckets(plan.spots);

    const matched = order.poiIds.map((poiId) =>
      localBuckets.get(poiId)?.pop(),
    );

    localBuckets.forEach((bucket) => {
      for (const item of bucket.reverse()) {
        remainingSpots.push(item);
      }
    });

    pending.push({ plan, order, matched });
  }

  if (
    mode === 'optimize' &&
    (countDifference !== 0 || !orderChanged)
  ) {
    return false;
  }

  const crossDayBuckets = buildSpotBuckets(remainingSpots);

  for (const { plan, order, matched } of pending) {
    const reordered: DaySpotItem[] = [];

    for (const poiId of order.poiIds) {
      const index = reordered.length;

      let item =
        matched[index] ?? crossDayBuckets.get(poiId)?.pop();

      if (!item && mode === 'share') {
        item = createSpotItem(poiId);
      }

      if (!item) {
        return false;
      }

      const customNote =
        order.notes !== undefined && hasOwn(order.notes, poiId)
          ? order.notes[poiId]
          : undefined;

      reordered.push(
        customNote === undefined
          ? item
          : { ...item, customNote },
      );
    }

    plan.spots = reordered;

    if (mode === 'share' && order.hotelNameZh !== undefined) {
      plan.hotel = {
        ...plan.hotel,
        nameZh: order.hotelNameZh,
      };
    }
  }

  return true;
}

function buildSharedTravelData(payload: SharePayload, currentDates: TripStartDates): TravelData | null {
  if (!isValidSharePayload(payload)) {
    return null;
  }

  const itineraries = deepClone(DEFAULT_ITINERARIES);

  for (const season of SEASONS) {
    if (
      !applyDayOrders(
        itineraries[season],
        payload.itineraries[season],
        'share',
      )
    ) {
      return null;
    }
  }

  const collectedStamps: StampBook = {};

  for (const stamp of payload.stamps) {
    collectedStamps[stamp.poiId] = { ...stamp };
  }

  const tripStartDates = { ...(payload.tripStartDates ?? currentDates) };
  return {
    season: payload.season,
    tripStartDates,
    itineraries: dateItineraries(itineraries, tripStartDates),
    collectedStamps,
  };
}

/**
 * 兼容只传入已展开 payload 和来源网址的调用方。
 * 仅在两份路线的日期、景点顺序、酒店均匹配时采用网址中的基线信息。
 */
function sameSharedRoute(
  left: SharePayload,
  right: SharePayload,
): boolean {
  return SEASONS.every((season) => {
    const first = left.itineraries[season];
    const second = right.itineraries[season];

    return (
      left.tripStartDates?.[season] === right.tripStartDates?.[season] &&
      first.length === second.length &&
      first.every((day, index) => {
        const other = second[index];

        return (
          other !== undefined &&
          day.day === other.day &&
          day.hotelNameZh === other.hotelNameZh &&
          day.poiIds.length === other.poiIds.length &&
          day.poiIds.every(
            (poiId, position) => poiId === other.poiIds[position],
          )
        );
      })
    );
  });
}

function readSourceShareMetadata(
  payload: SharePayload,
  sourceUrl: string,
): ShareImportMeta | undefined {
  try {
    const code = new URL(
      sourceUrl,
      'http://localhost/',
    ).searchParams.get('share');

    if (!code) {
      return undefined;
    }

    const decoded = decodeSharePayloadDetailed(code);

    if (
      decoded.payload !== null &&
      sameSharedRoute(payload, decoded.payload)
    ) {
      return decoded;
    }

    return undefined;
  } catch {
    return undefined;
  }
}

function createPendingImport(
  payload: SharePayload,
  sourceUrl?: string,
  meta?: ShareImportMeta,
): PendingShareImport {
  const snapshot = deepClone(payload);
  const modified = compactSharePayload(snapshot).itineraries;

  let noteCount = 0;

  for (const season of SEASONS) {
    for (const day of snapshot.itineraries[season]) {
      if (day.notes !== undefined) {
        noteCount += Object.keys(day.notes).length;
      }
    }
  }

  const pending: PendingShareImport = {
    payload: snapshot,
    detectedAt: new Date().toISOString(),
    modifiedWinterDays: modified.winter.length,
    modifiedSummerDays: modified.summer.length,
    stampCount: snapshot.stamps.length,
    noteCount,
    baselineMismatch: meta?.baselineMismatch === true,
    encodedBaseline: meta?.encodedBaseline ?? null,
  };

  if (sourceUrl !== undefined) {
    pending.sourceUrl = sourceUrl;
  }

  if (meta?.baselineWarning !== undefined) {
    pending.baselineWarning = meta.baselineWarning;
  }

  if (
    pending.baselineMismatch &&
    !pending.baselineWarning?.trim()
  ) {
    pending.baselineWarning =
      '该分享码基于旧版默认路线生成。未写入的景点顺序或酒店将采用当前版本的默认日程，请确认后再导入。';
  }

  return pending;
}

/**
 * 仅移除查询字符串中的 share 参数。
 * 保留其他参数的原始百分号编码、顺序、重复参数和页面片段。
 */
export function clearShareParamFromUrl(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    const location = window.location;

    if (
      !location ||
      typeof window.history?.replaceState !== 'function'
    ) {
      return false;
    }

    const search = location.search ?? '';

    if (!search || !new URLSearchParams(search).has('share')) {
      return false;
    }

    const fields = search.replace(/^\?/, '').split('&');

    const remaining = fields.filter((field) => {
      const separator = field.indexOf('=');
      const key = separator < 0 ? field : field.slice(0, separator);

      return !new URLSearchParams(`&${key}`).has('share');
    });

    const query = remaining.join('&');
    const href = location.href ?? '';
    const base = href.split(/[?#]/, 1)[0] || location.pathname || '/';

    const hashIndex = href.indexOf('#');
    const hash =
      hashIndex >= 0 ? href.slice(hashIndex) : location.hash ?? '';

    const cleanHref =
      `${base}${query.length > 0 ? `?${query}` : ''}${hash}`;

    window.history.replaceState(window.history.state, '', cleanHref);

    return true;
  } catch (error) {
    console.warn('无法从当前地址移除旅行分享参数。', error);
    return false;
  }
}

// 已经完成双存储写入的状态不会被普通订阅再次写入主存档。
const persistedReplacements = new WeakSet<TravelStoreState>();

export const useTravelStore = create<TravelStoreState>(
  (set, get): TravelStoreState => {
    const initialState = loadPersistedState();
    const initialHistory = loadHistory(initialState.itineraries);
    initialState.itineraries = dateItineraries(initialState.itineraries, initialState.tripStartDates);
    const initialBackup = loadPreImportBackup();

    function editSeason(
      season: Season,
      change: (days: DayPlan[]) => boolean,
    ): void {
      if (!isSeason(season)) {
        return;
      }

      const state = get();
      const days = state.itineraries[season].slice();

      if (!change(days)) {
        return;
      }

      set({
        itineraries: {
          ...state.itineraries,
          [season]: days,
        },
        past: pushSnapshot(state.past, state.itineraries),
        future: [],
      });
    }

    function editDay(
      season: Season,
      day: number,
      change: (plan: DayPlan) => boolean,
    ): void {
      editSeason(season, (days) => {
        const plan = draftDay(days, day);
        return plan !== undefined && change(plan);
      });
    }

    function commitTravelReplacement(
      state: TravelStoreState,
      travel: TravelData,
      backup: ShareImportBackup | null,
    ): boolean {
      const next: TravelStoreState = {
        ...state,
        season: travel.season,
        tripStartDates: travel.tripStartDates,
        itineraries: travel.itineraries,
        collectedStamps: travel.collectedStamps,
        past: pushSnapshot(state.past, state.itineraries),
        future: [],
        transitioning: null,
        pendingShareImport: null,
        preImportBackup: backup,
      };

      if (!persistShareReplacement(next)) {
        return false;
      }

      persistedReplacements.add(next);
      set(next, true);
      clearShareParamFromUrl();

      return true;
    }

    function commitShareImport(payload: SharePayload): boolean {
      const travel = buildSharedTravelData(payload, get().tripStartDates);

      if (travel === null) {
        return false;
      }

      const state = get();

      const backup: ShareImportBackup = deepClone({
        savedAt: new Date().toISOString(),
        season: state.season,
        tripStartDates: state.tripStartDates,
        itineraries: state.itineraries,
        collectedStamps: state.collectedStamps,
      });

      if (!isShareImportBackup(backup)) {
        console.warn('当前行程无法生成完整备份，已停止分享导入。');
        return false;
      }

      return commitTravelReplacement(state, travel, backup);
    }

    return {
      ...initialState,
      ...initialHistory,

      activeView: 'hero-atlas',
      activeCollectionTab: 'ferris-wheel',
      activeRegionFilter: 'all',
      selectedDay: 1,
      selectedPoiId: null,
      transitioning: null,
      pendingShareImport: null,
      preImportBackup: initialBackup,
      mapFilters: createDefaultMapFilters(),

      playback: {
        isPlaying: false,
        currentDay: 1,
        progress: 0,
        speed: 1,
      },

      setTripStartDate(season, startDate) {
        if (!isSeason(season) || !isTripStartDate(startDate)) return false;
        const state = get();
        if (state.tripStartDates[season] === startDate) return true;
        set({
          tripStartDates: { ...state.tripStartDates, [season]: startDate },
          itineraries: {
            ...state.itineraries,
            [season]: dateTripDays(state.itineraries[season], startDate),
          },
          past: pushSnapshot(state.past, state.itineraries),
          future: [],
        });
        return true;
      },

      setSeason(next) {
        if (!isSeason(next) || get().season === next) {
          return;
        }

        set({
          season: next,
          transitioning:
            next === 'summer'
              ? 'winter-to-summer'
              : 'summer-to-winter',
        });
      },

      setTimeOfDay(next) {
        if (!isTimeOfDay(next) || get().timeOfDay === next) {
          return;
        }

        set({
          timeOfDay: next,
          transitioning:
            next === 'night' ? 'day-to-night' : 'night-to-day',
        });
      },

      toggleTimeOfDay() {
        const state = get();

        state.setTimeOfDay(
          state.timeOfDay === 'day' ? 'night' : 'day',
        );
      },

      setActiveView(view) {
        set({ activeView: view });
      },

      setActiveCollectionTab(tab) {
        set({ activeCollectionTab: tab });
      },

      setActiveRegionFilter(region) {
        if (region === 'all' || isRegion(region)) {
          set({ activeRegionFilter: region });
        }
      },

      setSelectedDay(day) {
        if (!Number.isFinite(day)) {
          return;
        }

        set({
          selectedDay: Math.max(
            1,
            Math.min(DAY_COUNT, Math.trunc(day)),
          ),
        });
      },

      setSelectedPoiId(poiId) {
        if (poiId === null || isPoiId(poiId)) {
          set({ selectedPoiId: poiId });
        }
      },

      jumpToRegionItinerary(region) {
        const state = get();

        const firstDay = state.itineraries[state.season].find(
          (plan) => plan.region === region,
        );

        if (!firstDay) {
          return;
        }

        set({
          selectedDay: firstDay.day,
          activeRegionFilter: region,
          activeView: 'itinerary-studio',
          mapFilters: {
            ...state.mapFilters,
            region,
          },
        });
      },

      toggleReducedMotion() {
        set((state) => ({
          reducedMotion: !state.reducedMotion,
        }));
      },

      markPreloaderSeen() {
        if (!get().preloaderSeen) {
          set({ preloaderSeen: true });
        }
      },

      clearTransition() {
        if (get().transitioning !== null) {
          set({ transitioning: null });
        }
      },

      reorderDaySpots(season, day, oldIndex, newIndex) {
        editSeason(season, (days) => {
          const plan = days.find((entry) => entry.day === day);

          if (
            !plan ||
            !isSpotIndex(oldIndex, plan.spots.length) ||
            !isSpotIndex(newIndex, plan.spots.length) ||
            oldIndex === newIndex
          ) {
            return false;
          }

          return moveSpot(days, day, day, oldIndex, newIndex);
        });
      },

      moveSpotAcrossDays(
        season,
        fromDay,
        toDay,
        spotIndex,
        targetIndex,
      ) {
        editSeason(season, (days) =>
          moveSpot(
            days,
            fromDay,
            toDay,
            spotIndex,
            targetIndex,
          ),
        );
      },

      addSpotToDay(season, day, poiId, timeSlot) {
        if (timeSlot !== undefined && !isString(timeSlot)) {
          return;
        }

        const item = createSpotItem(poiId, timeSlot);

        if (!item) {
          return;
        }

        editDay(season, day, (plan) => {
          plan.spots.push(item);
          return true;
        });
      },

      removeSpotFromDay(season, day, spotIndex) {
        editDay(season, day, (plan) => {
          if (!isSpotIndex(spotIndex, plan.spots.length)) {
            return false;
          }

          plan.spots.splice(spotIndex, 1);
          return true;
        });
      },

      updateDayHotel(season, day, patch) {
        if (!isRecord(patch)) {
          return;
        }

        editDay(season, day, (plan) => {
          const updatedHotel = {
            ...plan.hotel,
            ...patch,
          };

          if (!isHotelStay(updatedHotel)) {
            return false;
          }

          const changedKeys = Object.keys(
            patch,
          ) as Array<keyof HotelStay>;

          if (
            !changedKeys.some(
              (key) => updatedHotel[key] !== plan.hotel[key],
            )
          ) {
            return false;
          }

          plan.hotel = updatedHotel;
          return true;
        });
      },

      updateSpotNote(season, day, spotIndex, customNote) {
        if (!isString(customNote)) {
          return;
        }

        editDay(season, day, (plan) => {
          if (!isSpotIndex(spotIndex, plan.spots.length)) {
            return false;
          }

          const item = plan.spots[spotIndex];

          if (!item || item.customNote === customNote) {
            return false;
          }

          plan.spots[spotIndex] = {
            ...item,
            customNote,
          };

          return true;
        });
      },

      applyOptimizedDayOrder(season, day, orderedPoiIds) {
        get().applyOptimizedMultiDayOrder(season, [
          { day, orderedPoiIds },
        ]);
      },

      applyOptimizedMultiDayOrder(season, updates) {
        if (
          !Array.isArray(updates) ||
          updates.length === 0 ||
          updates.length > DAY_COUNT
        ) {
          return;
        }

        const orders: SharedDay[] = [];

        for (const update of updates) {
          if (
            !update ||
            !isDayNumber(update.day) ||
            !isPoiIdList(update.orderedPoiIds)
          ) {
            return;
          }

          orders.push({
            day: update.day,
            poiIds: update.orderedPoiIds,
          });
        }

        editSeason(season, (days) =>
          applyDayOrders(days, orders, 'optimize'),
        );
      },

      resetSeasonItinerary(season) {
        editSeason(season, (days) => {
          const defaults = deepClone(
            DEFAULT_ITINERARIES[season],
          );

          days.splice(0, days.length, ...dateTripDays(defaults, get().tripStartDates[season]));
          return true;
        });
      },

      undo() {
        const state = get();
        const previous = state.past[state.past.length - 1];

        if (!previous) {
          return;
        }

        const tripStartDates = snapshotDates(previous);
        set({
          tripStartDates,
          itineraries: dateItineraries(previous, tripStartDates),
          past: state.past.slice(0, -1),
          future: pushSnapshot(state.future, state.itineraries),
        });
      },

      redo() {
        const state = get();
        const next = state.future[state.future.length - 1];

        if (!next) {
          return;
        }

        const tripStartDates = snapshotDates(next);
        set({
          tripStartDates,
          itineraries: dateItineraries(next, tripStartDates),
          past: pushSnapshot(state.past, state.itineraries),
          future: state.future.slice(0, -1),
        });
      },

      collectStamp(entry) {
        if (!isCollectedStamp(entry)) {
          return;
        }

        const canonicalId = resolveCanonicalPoiId(entry.poiId);
        const normalizedEntry: CollectedStamp = {
          ...entry,
          poiId: canonicalId,
        };

        set((state) => {
          const nextStamps: StampBook = { ...state.collectedStamps };

          for (const aliasId of getEntityAliasIds(canonicalId)) {
            if (aliasId !== canonicalId) {
              delete nextStamps[aliasId];
            }
          }

          nextStamps[canonicalId] = normalizedEntry;

          return { collectedStamps: nextStamps };
        });
      },

      updateStampDiary(poiId, diaryNote, weatherTag) {
        if (
          !isPoiId(poiId) ||
          !isString(diaryNote) ||
          (weatherTag !== undefined && !isString(weatherTag))
        ) {
          return;
        }

        const { collectedStamps } = get();
        const canonicalId = resolveCanonicalPoiId(poiId);
        const existingKey = hasOwn(collectedStamps, canonicalId)
          ? canonicalId
          : hasOwn(collectedStamps, poiId)
            ? poiId
            : getEntityAliasIds(canonicalId).find((id) =>
                hasOwn(collectedStamps, id),
              );

        const existing = existingKey
          ? collectedStamps[existingKey]
          : undefined;

        if (!existingKey || !existing) {
          return;
        }

        if (
          existingKey === canonicalId &&
          existing.diaryNote === diaryNote &&
          (
            weatherTag === undefined ||
            existing.weatherTag === weatherTag
          )
        ) {
          return;
        }

        const updated: CollectedStamp = {
          ...existing,
          poiId: canonicalId,
          diaryNote,
        };

        if (weatherTag !== undefined) {
          updated.weatherTag = weatherTag;
        }

        const nextStamps: StampBook = { ...collectedStamps };

        for (const aliasId of getEntityAliasIds(canonicalId)) {
          if (aliasId !== canonicalId) {
            delete nextStamps[aliasId];
          }
        }

        nextStamps[canonicalId] = updated;

        set({
          collectedStamps: nextStamps,
        });
      },

      setMapFilters(patch) {
        const current = get().mapFilters;

        set({
          mapFilters: {
            categories:
              patch.categories?.slice() ?? current.categories,
            specialThemes:
              patch.specialThemes?.slice() ??
              current.specialThemes,
            showEasterEggs:
              patch.showEasterEggs ?? current.showEasterEggs,
            workId:
              patch.workId === undefined
                ? current.workId
                : patch.workId,
            region: patch.region ?? current.region,
            onlyActiveDay:
              patch.onlyActiveDay ?? current.onlyActiveDay,
          },
        });
      },

      resetMapFilters() {
        set({ mapFilters: createDefaultMapFilters() });
      },

      setPlayback(patch) {
        const playback = { ...get().playback };

        if (isBoolean(patch.isPlaying)) {
          playback.isPlaying = patch.isPlaying;
        }

        if (isDayNumber(patch.currentDay)) {
          playback.currentDay = patch.currentDay;
        }

        if (isNonNegativeNumber(patch.progress)) {
          playback.progress = patch.progress;
        }

        if (
          patch.speed === 0.5 ||
          patch.speed === 1 ||
          patch.speed === 2
        ) {
          playback.speed = patch.speed;
        }

        set({ playback });
      },

      exportStateJson() {
        return serializeState(get(), true);
      },

      importStateJson(json) {
        if (!isString(json) || json.trim().length === 0) {
          return {
            ok: false,
            error: '请输入有效的旅行存档 JSON。',
          };
        }

        let restored: PersistedState;

        try {
          const parsed: unknown = JSON.parse(
            json.replace(/^\uFEFF/, ''),
          );

          restored = parsePersistedState(
            parsed,
            get(),
            'import',
          );
        } catch (error) {
          if (error instanceof SyntaxError) {
            return {
              ok: false,
              error: 'JSON 语法错误，请检查存档文件是否完整。',
            };
          }

          return {
            ok: false,
            error:
              error instanceof Error
                ? error.message
                : '旅行存档校验失败。',
          };
        }

        set({
          ...restored,
          past: [],
          future: [],
          transitioning: null,
          pendingShareImport: null,
        });

        return { ok: true };
      },

      importFromSharePayload(payload) {
        const state = get();

        if (
          state.pendingShareImport?.baselineMismatch === true &&
          state.pendingShareImport.payload === payload
        ) {
          return { status: 'pending' };
        }

        const metadata = getDecodedShareMetadata(payload);

        if (metadata?.baselineMismatch === true) {
          const staged = state.stageShareImport(payload, undefined, metadata);
          return staged
            ? { status: 'pending' }
            : {
                status: 'failed',
                error: '旧版或跨版本分享数据无法生成安全预览，当前行程未被替换。',
              };
        }

        const committed = commitShareImport(payload);
        return committed
          ? { status: 'imported' }
          : {
              status: 'failed',
              error: '分享导入未能写入本地存档（校验未通过或存储空间不足），当前行程未被替换。',
            };
      },

      stageShareImport(
        input: SharePayload | string,
        sourceUrl?: string,
        meta?: ShareImportMeta,
      ): boolean {
        if (
          (sourceUrl !== undefined && !isString(sourceUrl)) ||
          (meta !== undefined && !isShareImportMeta(meta))
        ) {
          return false;
        }

        const decoded =
          typeof input === 'string'
            ? decodeSharePayloadDetailed(input)
            : undefined;

        const payload = decoded ? decoded.payload : input;

        if (!isValidSharePayload(payload)) {
          return false;
        }

        let detectedMeta: ShareImportMeta | undefined =
          decoded ?? getDecodedShareMetadata(payload);

        if (
          detectedMeta === undefined &&
          meta === undefined &&
          sourceUrl !== undefined
        ) {
          detectedMeta = readSourceShareMetadata(payload, sourceUrl);
        }

        // 已从原始分享码确认的版本差异不可被缺失或否定的元数据消除。
        const effectiveMeta =
          detectedMeta?.baselineMismatch === true
            ? detectedMeta
            : meta ?? detectedMeta;

        const pendingShareImport = createPendingImport(
          payload,
          sourceUrl,
          effectiveMeta,
        );

        set({ pendingShareImport });

        return true;
      },

      confirmPendingShareImport() {
        const pending = get().pendingShareImport;

        if (!pending) {
          return false;
        }

        return commitShareImport(pending.payload);
      },

      dismissPendingShareImport() {
        if (get().pendingShareImport !== null) {
          set({ pendingShareImport: null });
        }

        clearShareParamFromUrl();
      },

      restorePreImportBackup() {
        const state = get();
        const backup = state.preImportBackup;

        if (!backup || !isShareImportBackup(backup)) {
          return false;
        }

        const tripStartDates = backup.tripStartDates ?? snapshotDates(backup.itineraries);
        const restored: TravelData = deepClone({
          season: backup.season,
          tripStartDates,
          itineraries: dateItineraries(backup.itineraries, tripStartDates),
          collectedStamps: backup.collectedStamps,
        });

        return commitTravelReplacement(state, restored, null);
      },

      clearPreImportBackup() {
        if (!removeStoredBackup()) {
          return;
        }

        if (get().preImportBackup !== null) {
          set({ preImportBackup: null });
        }
      },
    };
  },
);

useTravelStore.subscribe((state, previous) => {
  const alreadyPersisted = persistedReplacements.delete(state);

  const appearanceChanged =
    state.season !== previous.season ||
    state.timeOfDay !== previous.timeOfDay ||
    state.reducedMotion !== previous.reducedMotion;

  if (appearanceChanged) {
    syncDocumentAppearance(state);
  }

  const itinerariesChanged =
    state.itineraries !== previous.itineraries;

  const persistedStateChanged =
    appearanceChanged ||
    state.preloaderSeen !== previous.preloaderSeen ||
    itinerariesChanged ||
    state.collectedStamps !== previous.collectedStamps;

  if (
    persistedStateChanged &&
    !alreadyPersisted &&
    !savePersistedState(state)
  ) {
    return;
  }

  if (
    itinerariesChanged ||
    state.past !== previous.past ||
    state.future !== previous.future
  ) {
    saveHistory(state);
  }
});

/**
 * 启动时只创建待确认预览，保留分享码的基线检测结果。
 * 合法、空白及损坏的分享参数均在本次处理结束时移除。
 */
export function hydrateShareFromUrl(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  let shareDetected = false;

  try {
    const location = window.location;
    const params = new URLSearchParams(location?.search ?? '');

    if (!params.has('share')) {
      return false;
    }

    shareDetected = true;

    const code = params.get('share');

    if (!code || code.trim().length === 0) {
      return false;
    }

    const decoded = decodeSharePayloadDetailed(code);

    if (!isValidSharePayload(decoded.payload)) {
      return false;
    }

    const sourceUrl = location?.href;

    return useTravelStore
      .getState()
      .stageShareImport(decoded.payload, sourceUrl, decoded);
  } catch (error) {
    console.warn('旅行分享链接解析失败。', error);
    return false;
  } finally {
    if (shareDetected) {
      clearShareParamFromUrl();
    }
  }
}

syncDocumentAppearance(useTravelStore.getState());

if (typeof window !== 'undefined') {
  hydrateShareFromUrl();
}
