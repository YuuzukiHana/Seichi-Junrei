// @vitest-environment node

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import * as lzStringModule from 'lz-string';

import { ALL_POIS, POI_MAP } from '../../src/data/pois/index';
import { WINTER_DAYS } from '../../src/data/winter/index';
import { SUMMER_DAYS } from '../../src/data/summer/index';
import { dateTripDays } from '../../src/utils/tripDates';

import {
  CURRENT_ITINERARY_BASELINE_FINGERPRINT,
  MAX_QR_BYTE_LENGTH,
  buildShareUrl,
  compactSharePayload,
  computeItineraryBaselineFingerprint,
  decodeSharePayload,
  decodeSharePayloadDetailed,
  decodeSharePayloadWithRegistry,
  encodeSharePayload,
  generateShareQrDataUrl,
  generateShareQrWithFallback,
  getSharePoiRegistryInfo,
} from '../../src/utils/share';

import type { CollectedStamp } from '../../src/types/stamps';
import type {
  ShareImportMeta,
  SharePayload,
  TravelStoreState,
} from '../../src/types/store';
import type { DayPlan, Season } from '../../src/types/travel';

const lzString =
  (
    lzStringModule as typeof lzStringModule & {
      default?: typeof lzStringModule;
    }
  ).default ?? lzStringModule;

const STORAGE_KEY = 'seichi-junrei-state-v1';
const BACKUP_KEY = 'seichi-junrei-backup-v1';
const HISTORY_KEY = 'seichi-junrei-history-v1';

const BASE_URL = 'https://travel.example.jp/journey/';
const SEASONS = ['winter', 'summer'] as const;
const ENCODER = new TextEncoder();

const DIFFERENT_BASELINE =
  (
    CURRENT_ITINERARY_BASELINE_FINGERPRINT.startsWith('0')
      ? '1'
      : '0'
  ) + CURRENT_ITINERARY_BASELINE_FINGERPRINT.slice(1);

type SharedDay = SharePayload['itineraries'][Season][number];

class MemoryStorage implements Storage {
  private readonly records = new Map<string, string>();

  readonly writes: string[] = [];

  failWriteKey: string | null = null;
  failRemoveKey: string | null = null;

  get length(): number {
    return this.records.size;
  }

  key(index: number): string | null {
    return Array.from(this.records.keys())[index] ?? null;
  }

  getItem(key: string): string | null {
    return this.records.get(String(key)) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failWriteKey === key) {
      const error = new Error('存储空间不足');
      error.name = 'QuotaExceededError';
      throw error;
    }

    this.records.set(String(key), String(value));
    this.writes.push(`set:${key}`);
  }

  removeItem(key: string): void {
    if (this.failRemoveKey === key) {
      throw new Error('当前存储键无法删除');
    }

    this.records.delete(String(key));
    this.writes.push(`remove:${key}`);
  }

  clear(): void {
    this.records.clear();
    this.writes.push('clear');
  }

  snapshot(): Array<[string, string]> {
    return Array.from(this.records.entries()).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
  }
}

interface HistoryReplacement {
  state: unknown;
  title: string;
  href: string;
}

function createBrowser() {
  const location = new URL(BASE_URL);
  const localStorage = new MemoryStorage();
  const replacements: HistoryReplacement[] = [];

  const history = {
    state: { page: 'journey', navigationId: 17 } as unknown,

    replaceState(
      state: unknown,
      title: string,
      url?: string | URL | null,
    ): void {
      if (url !== undefined && url !== null) {
        const next = new URL(String(url), location.href);

        if (next.origin !== location.origin) {
          throw new Error('地址替换必须保持相同来源');
        }

        location.href = next.href;
      }

      this.state = state;

      replacements.push({
        state,
        title,
        href: location.href,
      });
    },
  };

  return {
    location,
    localStorage,
    history,
    replacements,
  };
}

let browser: ReturnType<typeof createBrowser>;

beforeEach(() => {
  vi.resetModules();

  browser = createBrowser();

  vi.stubGlobal('window', browser);
  vi.stubGlobal('localStorage', browser.localStorage);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function reloadStore() {
  vi.resetModules();
  return import('../../src/store/useTravelStore');
}

function firstPlanWithSpots(plans: readonly DayPlan[]): DayPlan {
  const plan = plans.find((day) => day.spots.length > 0);

  if (!plan) {
    throw new Error('测试所需的真实行程没有景点');
  }

  return plan;
}

const WINTER_PLAN = firstPlanWithSpots(WINTER_DAYS);
const SUMMER_PLAN = firstPlanWithSpots(SUMMER_DAYS);

const WINTER_POI = WINTER_PLAN.spots[0]!.poiId;
const SUMMER_POI = SUMMER_PLAN.spots[0]!.poiId;

function createSharedDays(
  plans: readonly DayPlan[],
  includeHotels: boolean,
): SharedDay[] {
  return plans.map((plan) => {
    const day: SharedDay = {
      day: plan.day,
      poiIds: plan.spots.map((spot) => spot.poiId),
    };

    if (includeHotels) {
      day.hotelNameZh = plan.hotel.nameZh;
    }

    return day;
  });
}

function createFullPayload(includeHotels = false): SharePayload {
  return {
    v: 1,
    season: 'summer',
    itineraries: {
      winter: createSharedDays(WINTER_DAYS, includeHotels),
      summer: createSharedDays(SUMMER_DAYS, includeHotels),
    },
    stamps: [],
  };
}

function getSharedDay(
  payload: SharePayload,
  season: Season,
  day: number,
): SharedDay {
  const result = payload.itineraries[season].find(
    (entry) => entry.day === day,
  );

  if (!result) {
    throw new Error(`分享行程中缺少 ${season} 第 ${day} 天`);
  }

  return result;
}

function getPlan(
  state: TravelStoreState,
  season: Season,
  day: number,
): DayPlan {
  const result = state.itineraries[season].find(
    (entry) => entry.day === day,
  );

  if (!result) {
    throw new Error(`本地行程中缺少 ${season} 第 ${day} 天`);
  }

  return result;
}

function currentWinterNote(
  state: TravelStoreState,
): string | undefined {
  return getPlan(state, 'winter', WINTER_PLAN.day).spots[0]?.customNote;
}

function createStamp(
  poiId: string,
  season: Season,
  diaryNote: string,
): CollectedStamp {
  const poi = POI_MAP[poiId];

  if (!poi) {
    throw new Error(`真实景点目录中缺少 ${poiId}`);
  }

  return {
    poiId,
    stampDesignId: poi.stampDesignId,
    collectedAt: '2026-02-08T09:30:00.000Z',
    season,
    diaryNote,
    weatherTag: '晴',
  };
}

function createIncomingPayload(): SharePayload {
  const payload = createFullPayload();

  getSharedDay(payload, 'winter', WINTER_PLAN.day).notes = {
    [WINTER_POI]: '分享者记录的冬日车站',
  };

  getSharedDay(
    payload,
    'summer',
    SUMMER_PLAN.day,
  ).hotelNameZh = '分享者选择的海边旅馆';

  payload.stamps.push(
    createStamp(SUMMER_POI, 'summer', '海风与夕阳'),
  );

  return payload;
}

function setIncomingUrl(payload: SharePayload): string {
  const encoded = encodeURIComponent(encodeSharePayload(payload));

  browser.location.href =
    `${BASE_URL}?share=${encoded}&tab=studio#day-3`;

  return browser.location.href;
}

function setIncomingCode(code: string): string {
  browser.location.href =
    `${BASE_URL}?share=${encodeURIComponent(code)}&tab=studio#day-3`;

  return browser.location.href;
}

function byteLength(text: string): number {
  return ENCODER.encode(text).byteLength;
}

function expectPng(dataUrl: string): void {
  const prefix = 'data:image/png;base64,';

  expect(dataUrl.startsWith(prefix)).toBe(true);

  const binary = globalThis.atob(dataUrl.slice(prefix.length));

  expect(binary.length).toBeGreaterThan(100);
  expect(binary.slice(0, 8)).toBe('\x89PNG\r\n\x1a\n');
  expect(binary.slice(12, 16)).toBe('IHDR');
  expect(binary.slice(-8, -4)).toBe('IEND');

  const dimension = (offset: number): number =>
    binary.charCodeAt(offset) * 0x1000000 +
    binary.charCodeAt(offset + 1) * 0x10000 +
    binary.charCodeAt(offset + 2) * 0x100 +
    binary.charCodeAt(offset + 3);

  const width = dimension(16);
  const height = dimension(20);

  expect(width).toBeGreaterThan(0);
  expect(height).toBe(width);
}

function compressJson(value: unknown): string {
  return lzString.compressToEncodedURIComponent(JSON.stringify(value));
}

function readCompactWire(payload: SharePayload): unknown {
  const code = encodeSharePayload(payload);
  const json = lzString.decompressFromEncodedURIComponent(code);

  if (!json) {
    throw new Error('无法读取紧凑分享数据');
  }

  return JSON.parse(json) as unknown;
}

function readWireRecord(payload: SharePayload): Record<string, unknown> {
  const value = readCompactWire(payload);

  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    throw new Error('紧凑分享数据必须是对象');
  }

  return value as Record<string, unknown>;
}

function createLegacyDefaultCode(
  token: 'D0' | 'D1' = 'D1',
): string {
  return compressJson({
    c: 1,
    s: 's',
    w: token,
    u: token,
    t: [],
  });
}

function createAsciiUrl(size: number): string {
  const prefix = 'https://travel.example.jp/';

  if (size < prefix.length) {
    throw new RangeError('目标字节数不足以容纳地址前缀');
  }

  return prefix + 'a'.repeat(size - prefix.length);
}

/**
 * 固定种子的高变化文本用于覆盖真实压缩容量边界。
 * 每次测试均产生相同内容，不依赖网络、系统时间或随机数源。
 */
function createVariedText(length: number): string {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  let seed = 0x67452301;
  const characters: string[] = [];

  for (let index = 0; index < length; index += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    characters.push(alphabet.charAt(seed >>> 26));
  }

  return characters.join('');
}

function createLargePayload(length: number): SharePayload {
  const payload = createFullPayload();

  getSharedDay(payload, 'winter', WINTER_PLAN.day).notes = {
    [WINTER_POI]: createVariedText(length),
  };

  return payload;
}

describe('本地旅行存档与分享预览', () => {
  it('日期在两季独立保存，刷新和撤销保持路线与备注，重置本季保留出发日', async () => {
    const initial = (await reloadStore()).useTravelStore;
    const originalDates = initial.getState().tripStartDates;
    initial.getState().updateSpotNote('winter', WINTER_PLAN.day, 0, '改期前的笔记');
    expect(initial.getState().setTripStartDate('winter', '2031-02-29')).toBe(false);
    expect(initial.getState().setTripStartDate('winter', '2031-12-31')).toBe(true);
    expect(initial.getState().tripStartDates.summer).toBe(originalDates.summer);
    const store = (await reloadStore()).useTravelStore;
    expect(store.getState().itineraries.winter[1].dateLabel).toBe('2032年1月1日（周四）');
    expect(currentWinterNote(store.getState())).toBe('改期前的笔记');
    store.getState().undo();
    expect(store.getState().tripStartDates).toEqual(originalDates);
    store.getState().redo();
    expect(store.getState().tripStartDates.winter).toBe('2031-12-31');
    store.getState().resetSeasonItinerary('winter');
    expect(store.getState().itineraries.winter[29].dateISO).toBe('2032-01-29');
  });

  it('日期可通过分享和 JSON 跨设备还原，预览不改日期，旧分享保留当前日期', async () => {
    const store = (await reloadStore()).useTravelStore;
    const dates = { winter: '2028-02-29', summer: '2032-06-30' };
    const original = store.getState().tripStartDates;
    const payload = { ...createFullPayload(true), tripStartDates: dates };
    const result = decodeSharePayloadDetailed(encodeSharePayload(payload));
    expect(result.encodedBaseline).toBe(CURRENT_ITINERARY_BASELINE_FINGERPRINT);
    expect(result.baselineMismatch).toBe(false);
    expect(result.payload?.tripStartDates).toEqual(dates);
    expect(compactSharePayload(payload).tripStartDates).toEqual(dates);
    expect(store.getState().stageShareImport(result.payload!)).toBe(true);
    expect(store.getState().tripStartDates).toEqual(original);
    expect(store.getState().confirmPendingShareImport()).toBe(true);
    expect(store.getState().tripStartDates).toEqual(dates);
    const json = store.getState().exportStateJson();
    expect(store.getState().restorePreImportBackup()).toBe(true);
    expect(store.getState().tripStartDates).toEqual(original);
    expect(store.getState().importStateJson(json).ok).toBe(true);
    expect(store.getState().tripStartDates).toEqual(dates);
    expect(store.getState().importFromSharePayload(createFullPayload()).status).toBe('imported');
    expect(store.getState().tripStartDates).toEqual(dates);
    expect(store.getState().importStateJson(json.replace('2028-02-29', '2029-02-29')).ok).toBe(false);
    expect(store.getState().tripStartDates).toEqual(dates);
  });

  it('正常刷新后完整保留景点备注和撤销记录', async () => {
    const first = await reloadStore();
    const note = '本地记录\n下午三点乘车，带上相机 📷';

    first.useTravelStore.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      note,
    );

    const edited = first.useTravelStore.getState();

    expect(currentWinterNote(edited)).toBe(note);
    expect(edited.past).toHaveLength(1);
    expect(browser.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(browser.localStorage.getItem(HISTORY_KEY)).not.toBeNull();

    const persistedBefore = browser.localStorage.snapshot();
    const writesBefore = browser.localStorage.writes.slice();

    const second = await reloadStore();
    const refreshed = second.useTravelStore.getState();

    expect(currentWinterNote(refreshed)).toBe(note);
    expect(refreshed.past).toHaveLength(1);
    expect(refreshed.future).toHaveLength(0);
    expect(refreshed.pendingShareImport).toBeNull();
    expect(refreshed.preImportBackup).toBeNull();

    expect(browser.localStorage.snapshot()).toEqual(persistedBefore);
    expect(browser.localStorage.writes).toEqual(writesBefore);

    refreshed.undo();

    expect(currentWinterNote(second.useTravelStore.getState())).toBe(
      WINTER_PLAN.spots[0]?.customNote,
    );

    const third = await reloadStore();

    expect(third.useTravelStore.getState().future).toHaveLength(1);

    third.useTravelStore.getState().redo();

    expect(currentWinterNote(third.useTravelStore.getState())).toBe(
      note,
    );
  });

  it('带有效分享参数启动只创建预览，保留原备注、印章和历史', async () => {
    const first = await reloadStore();

    first.useTravelStore.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '我的本地行程',
    );

    const localStamp = createStamp(
      WINTER_POI,
      'winter',
      '本地印章日记',
    );

    first.useTravelStore.getState().collectStamp(localStamp);

    const original = first.useTravelStore.getState();

    expect(original.past).toHaveLength(1);

    const payload = createIncomingPayload();
    const sourceUrl = setIncomingUrl(payload);
    const historyState = browser.history.state;
    const persistedBefore = browser.localStorage.snapshot();
    const writesBefore = browser.localStorage.writes.slice();

    const second = await reloadStore();
    const state = second.useTravelStore.getState();

    expect(state.season).toBe('winter');
    expect(state.itineraries).toEqual(original.itineraries);
    expect(currentWinterNote(state)).toBe('我的本地行程');
    expect(state.collectedStamps).toEqual(original.collectedStamps);
    expect(state.past).toEqual(original.past);
    expect(state.past).toHaveLength(1);
    expect(state.future).toHaveLength(0);
    expect(state.preImportBackup).toBeNull();

    expect(state.pendingShareImport?.payload).toStrictEqual(payload);
    expect(state.pendingShareImport?.sourceUrl).toBe(sourceUrl);

    expect(state.pendingShareImport).toMatchObject({
      modifiedWinterDays: 1,
      modifiedSummerDays: 1,
      stampCount: 1,
      noteCount: 1,
      baselineMismatch: false,
      encodedBaseline: CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    });

    expect(state.pendingShareImport?.baselineWarning).toBeUndefined();

    expect(
      Number.isFinite(
        Date.parse(state.pendingShareImport!.detectedAt),
      ),
    ).toBe(true);

    expect(browser.location.href).toBe(
      `${BASE_URL}?tab=studio#day-3`,
    );

    expect(browser.location.searchParams.has('share')).toBe(false);
    expect(browser.location.searchParams.get('tab')).toBe('studio');
    expect(browser.location.hash).toBe('#day-3');
    expect(browser.replacements).toHaveLength(1);
    expect(browser.replacements[0]?.state).toBe(historyState);
    expect(browser.replacements[0]?.title).toBe('');

    expect(browser.localStorage.snapshot()).toEqual(persistedBefore);
    expect(browser.localStorage.writes).toEqual(writesBefore);

    expect(second.hydrateShareFromUrl()).toBe(false);
    expect(browser.replacements).toHaveLength(1);
    expect(second.useTravelStore.getState().pendingShareImport).toBe(
      state.pendingShareImport,
    );
  });

  it('放弃预览保持本地数据以及撤销和重做栈的对象引用', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '第一次编辑',
    );

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '第二次编辑',
    );

    store.getState().undo();

    const before = store.getState();

    expect(before.past).toHaveLength(1);
    expect(before.future).toHaveLength(1);

    const contents = browser.localStorage.snapshot();
    const writes = browser.localStorage.writes.slice();

    setIncomingUrl(createIncomingPayload());

    expect(module.hydrateShareFromUrl()).toBe(true);
    expect(store.getState().pendingShareImport).not.toBeNull();

    store.getState().dismissPendingShareImport();

    const after = store.getState();

    expect(after.pendingShareImport).toBeNull();
    expect(after.preImportBackup).toBeNull();
    expect(after.season).toBe(before.season);
    expect(after.itineraries).toBe(before.itineraries);
    expect(after.collectedStamps).toBe(before.collectedStamps);
    expect(after.past).toBe(before.past);
    expect(after.future).toBe(before.future);
    expect(currentWinterNote(after)).toBe('第一次编辑');
    expect(browser.localStorage.snapshot()).toEqual(contents);
    expect(browser.localStorage.writes).toEqual(writes);
    expect(after.confirmPendingShareImport()).toBe(false);
    expect(after.restorePreImportBackup()).toBe(false);

    const refreshed = await reloadStore();

    expect(refreshed.useTravelStore.getState().pendingShareImport)
      .toBeNull();

    expect(refreshed.useTravelStore.getState().future).toHaveLength(1);

    refreshed.useTravelStore.getState().redo();

    expect(currentWinterNote(refreshed.useTravelStore.getState())).toBe(
      '第二次编辑',
    );
  });

  it('确认导入后先保存备份，继续编辑并刷新后仍可恢复原始备注和印章', async () => {
    const first = await reloadStore();
    const store = first.useTravelStore;
    const originalNote = '仅属于本地的冬季笔记';

    const localStamp = createStamp(
      WINTER_POI,
      'winter',
      '导入前不能丢失的日记',
    );

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      originalNote,
    );

    store.getState().collectStamp(localStamp);
    store.getState().setTimeOfDay('night');

    const original = store.getState();
    const payload = createIncomingPayload();

    setIncomingUrl(payload);

    const second = await reloadStore();
    const importedStore = second.useTravelStore;
    const preview = importedStore.getState();

    expect(preview.past).toHaveLength(1);
    expect(preview.pendingShareImport).not.toBeNull();

    const writesBefore = browser.localStorage.writes.length;

    expect(preview.confirmPendingShareImport()).toBe(true);

    const imported = importedStore.getState();

    expect(imported.pendingShareImport).toBeNull();
    expect(imported.season).toBe('summer');
    expect(imported.timeOfDay).toBe('night');
    expect(imported.past).toHaveLength(preview.past.length + 1);
    expect(imported.future).toHaveLength(0);

    expect(imported.past[imported.past.length - 1]).toEqual(
      original.itineraries,
    );

    expect(currentWinterNote(imported)).toBe(
      '分享者记录的冬日车站',
    );

    expect(
      getPlan(imported, 'summer', SUMMER_PLAN.day).hotel.nameZh,
    ).toBe('分享者选择的海边旅馆');

    expect(imported.collectedStamps).toEqual({
      [SUMMER_POI]: payload.stamps[0],
    });

    expect(imported.preImportBackup).not.toBeNull();
    expect(imported.preImportBackup?.season).toBe('winter');
    expect(imported.preImportBackup?.itineraries).toEqual(
      original.itineraries,
    );
    expect(imported.preImportBackup?.itineraries).not.toBe(
      preview.itineraries,
    );
    expect(imported.preImportBackup?.collectedStamps).toEqual({
      [WINTER_POI]: localStamp,
    });

    expect(
      browser.localStorage.writes.slice(writesBefore, writesBefore + 2),
    ).toEqual([
      `set:${BACKUP_KEY}`,
      `set:${STORAGE_KEY}`,
    ]);

    const storedBackup = browser.localStorage.getItem(BACKUP_KEY);

    expect(storedBackup).not.toBeNull();
    expect(JSON.parse(storedBackup!)).toEqual(imported.preImportBackup);
    expect(browser.location.searchParams.has('share')).toBe(false);
    expect(imported.confirmPendingShareImport()).toBe(false);

    const noteAfterImport = '导入后又重新整理的本地备注 📝';

    imported.updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      noteAfterImport,
    );

    const edited = importedStore.getState();

    expect(currentWinterNote(edited)).toBe(noteAfterImport);
    expect(browser.localStorage.getItem(BACKUP_KEY)).toBe(storedBackup);

    const third = await reloadStore();
    const refreshedStore = third.useTravelStore;
    const refreshed = refreshedStore.getState();

    expect(currentWinterNote(refreshed)).toBe(noteAfterImport);
    expect(refreshed.pendingShareImport).toBeNull();
    expect(refreshed.preImportBackup).toEqual(imported.preImportBackup);
    expect(refreshed.past).toHaveLength(edited.past.length);
    expect(browser.replacements).toHaveLength(1);

    const historyLength = refreshed.past.length;

    expect(refreshed.restorePreImportBackup()).toBe(true);

    const restored = refreshedStore.getState();

    expect(restored.season).toBe('winter');
    expect(restored.timeOfDay).toBe('night');
    expect(restored.itineraries).toEqual(original.itineraries);
    expect(currentWinterNote(restored)).toBe(originalNote);
    expect(restored.collectedStamps).toEqual({
      [WINTER_POI]: localStamp,
    });

    expect(restored.preImportBackup).toBeNull();
    expect(restored.pendingShareImport).toBeNull();
    expect(restored.past).toHaveLength(historyLength + 1);
    expect(restored.future).toHaveLength(0);
    expect(restored.past[restored.past.length - 1]).toEqual(
      refreshed.itineraries,
    );

    expect(browser.localStorage.getItem(BACKUP_KEY)).toBeNull();
    expect(restored.restorePreImportBackup()).toBe(false);

    const fourth = await reloadStore();
    const finalState = fourth.useTravelStore.getState();

    expect(finalState.preImportBackup).toBeNull();
    expect(currentWinterNote(finalState)).toBe(originalNote);
    expect(finalState.collectedStamps).toEqual({
      [WINTER_POI]: localStamp,
    });

    finalState.undo();

    expect(currentWinterNote(fourth.useTravelStore.getState())).toBe(
      noteAfterImport,
    );
  });

  it('手动粘贴导入与确认预览共用备份和撤销行为', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '手动导入前的本地记录',
    );

    const before = store.getState();
    const payload = createIncomingPayload();

    expect(before.stageShareImport(payload, BASE_URL)).toBe(true);

    setIncomingUrl(payload);
    store.getState().importFromSharePayload(payload);

    const imported = store.getState();

    expect(imported.pendingShareImport).toBeNull();
    expect(imported.preImportBackup?.itineraries).toEqual(
      before.itineraries,
    );
    expect(imported.past).toHaveLength(before.past.length + 1);
    expect(currentWinterNote(imported)).toBe('分享者记录的冬日车站');
    expect(browser.localStorage.getItem(BACKUP_KEY)).not.toBeNull();
    expect(browser.location.searchParams.has('share')).toBe(false);

    imported.undo();

    expect(currentWinterNote(store.getState())).toBe(
      '手动导入前的本地记录',
    );

    store.getState().redo();

    expect(currentWinterNote(store.getState())).toBe(
      '分享者记录的冬日车站',
    );

    const current = store.getState();
    current.clearPreImportBackup();

    expect(store.getState().preImportBackup).toBeNull();
    expect(store.getState().itineraries).toBe(current.itineraries);
    expect(store.getState().past).toBe(current.past);
    expect(browser.localStorage.getItem(BACKUP_KEY)).toBeNull();

    const refreshed = await reloadStore();

    expect(refreshed.useTravelStore.getState().preImportBackup)
      .toBeNull();
  });

  it('差异分享可以独立预览和导入，调用方后续改动不会污染预览', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    const full = createIncomingPayload();
    const compact = compactSharePayload(full);

    expect(compact.itineraries.winter).toHaveLength(1);
    expect(compact.itineraries.summer).toHaveLength(1);

    expect(store.getState().stageShareImport(compact)).toBe(true);

    const pending = store.getState().pendingShareImport;

    expect(pending?.modifiedWinterDays).toBe(1);
    expect(pending?.modifiedSummerDays).toBe(1);
    expect(pending?.stampCount).toBe(1);
    expect(pending?.noteCount).toBe(1);

    compact.itineraries.winter[0]!.poiIds.length = 0;
    compact.stamps[0]!.diaryNote = '外部对象被改动';

    expect(pending?.payload).toStrictEqual(compactSharePayload(full));
    expect(browser.localStorage.length).toBe(0);

    expect(store.getState().confirmPendingShareImport()).toBe(true);

    const state = store.getState();

    expect(state.itineraries.winter).toHaveLength(30);
    expect(state.itineraries.summer).toHaveLength(30);
    expect(currentWinterNote(state)).toBe('分享者记录的冬日车站');
    expect(state.collectedStamps[SUMMER_POI]?.diaryNote).toBe(
      '海风与夕阳',
    );

    const unchanged = WINTER_DAYS.find(
      (day) => day.day !== WINTER_PLAN.day,
    )!;

    expect(getPlan(state, 'winter', unchanged.day)).toEqual(
      dateTripDays([unchanged], state.tripStartDates.winter)[0],
    );
  });

  it('无效分享数据无法改变当前状态或已存在的预览', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    expect(
      store.getState().stageShareImport(createIncomingPayload()),
    ).toBe(true);

    const original = store.getState();
    const invalid = createFullPayload();

    invalid.itineraries.winter[0]!.poiIds = [
      'unregistered-custom-spot',
    ];

    expect(original.stageShareImport(invalid)).toBe(false);

    original.importFromSharePayload(invalid);

    expect(store.getState()).toBe(original);
    expect(browser.localStorage.length).toBe(0);

    const duplicateDay = createFullPayload();

    duplicateDay.itineraries.winter[1]!.day =
      duplicateDay.itineraries.winter[0]!.day;

    expect(original.stageShareImport(duplicateDay)).toBe(false);

    const duplicateStamp = createIncomingPayload();

    duplicateStamp.stamps.push({ ...duplicateStamp.stamps[0]! });

    expect(original.stageShareImport(duplicateStamp)).toBe(false);
    expect(store.getState()).toBe(original);
  });

  it('清除空白、损坏和目录校验失败的分享参数，保留其他查询内容', async () => {
    const module = await reloadStore();
    const initial = module.useTravelStore.getState();

    const unavailable = createFullPayload();

    unavailable.itineraries.winter[0]!.poiIds = [
      'not-in-the-local-poi-catalog',
    ];

    const codes = [
      '',
      '%20%20',
      '%ZZ',
      'not-a-valid-share-code',
      encodeURIComponent(encodeSharePayload(unavailable)),
    ];

    for (const code of codes) {
      browser.location.href =
        `${BASE_URL}?q=a%20b&share=${code}&tab=studio&tab=map#day-3`;

      expect(module.hydrateShareFromUrl()).toBe(false);

      expect(browser.location.href).toBe(
        `${BASE_URL}?q=a%20b&tab=studio&tab=map#day-3`,
      );

      expect(module.useTravelStore.getState()).toBe(initial);
    }

    expect(browser.replacements).toHaveLength(codes.length);
    expect(browser.localStorage.length).toBe(0);
  });

  it('删除全部 share 参数并保留原始编码、重复参数和哈希中的同名文本', async () => {
    const module = await reloadStore();

    browser.location.href =
      `${BASE_URL}?share=one&name=a%20b&sh%61re=two&name=c+d&x=%7E` +
      '#share=keep-this';

    const previousState = browser.history.state;

    expect(module.clearShareParamFromUrl()).toBe(true);

    expect(browser.location.href).toBe(
      `${BASE_URL}?name=a%20b&name=c+d&x=%7E#share=keep-this`,
    );

    expect(browser.history.state).toBe(previousState);
    expect(browser.replacements).toHaveLength(1);
    expect(module.clearShareParamFromUrl()).toBe(false);
    expect(browser.replacements).toHaveLength(1);

    browser.location.href = `${BASE_URL}?share=one#day-9`;

    expect(module.clearShareParamFromUrl()).toBe(true);
    expect(browser.location.href).toBe(`${BASE_URL}#day-9`);
  });

  it('浏览器缺少 replaceState 时安全返回，不直接覆盖本地行程', async () => {
    const module = await reloadStore();

    setIncomingUrl(createIncomingPayload());

    vi.stubGlobal('window', {
      location: browser.location,
      localStorage: browser.localStorage,
      history: { state: browser.history.state },
    });

    expect(module.clearShareParamFromUrl()).toBe(false);
    expect(module.hydrateShareFromUrl()).toBe(true);

    const state = module.useTravelStore.getState();

    expect(state.pendingShareImport).not.toBeNull();
    expect(state.itineraries.winter).toEqual(dateTripDays(WINTER_DAYS, state.tripStartDates.winter));
    expect(state.preImportBackup).toBeNull();
    expect(browser.localStorage.length).toBe(0);
  });

  it('拒绝结构损坏的备份和历史，不破坏正常的主存档', async () => {
    const first = await reloadStore();

    first.useTravelStore.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '正常主存档',
    );

    const rawMain = browser.localStorage.getItem(STORAGE_KEY);

    browser.localStorage.setItem(
      BACKUP_KEY,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        season: 'winter',
        itineraries: {
          winter: WINTER_DAYS.slice(0, 29),
          summer: SUMMER_DAYS,
        },
        collectedStamps: {},
      }),
    );

    browser.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        v: 1,
        anchor: 'unrelated-itinerary',
        past: [[{ day: -1 }]],
        future: [],
      }),
    );

    const second = await reloadStore();
    const state = second.useTravelStore.getState();

    expect(state.preImportBackup).toBeNull();
    expect(state.restorePreImportBackup()).toBe(false);
    expect(state.past).toHaveLength(0);
    expect(state.future).toHaveLength(0);
    expect(currentWinterNote(state)).toBe('正常主存档');
    expect(browser.localStorage.getItem(STORAGE_KEY)).toBe(rawMain);
  });

  it('备份或主存档写入失败时保留原行程、原备份和待确认预览', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '第一次导入前的记录',
    );

    store.getState().importFromSharePayload(createIncomingPayload());

    expect(store.getState().preImportBackup).not.toBeNull();

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '第二次导入前的记录',
    );

    expect(store.getState().stageShareImport(createFullPayload()))
      .toBe(true);

    const original = store.getState();
    const saved = browser.localStorage.snapshot();

    for (const key of [BACKUP_KEY, STORAGE_KEY]) {
      browser.localStorage.failWriteKey = key;

      expect(store.getState().confirmPendingShareImport()).toBe(false);

      expect(store.getState()).toBe(original);
      expect(currentWinterNote(store.getState())).toBe(
        '第二次导入前的记录',
      );
      expect(store.getState().pendingShareImport).not.toBeNull();
      expect(browser.localStorage.snapshot()).toEqual(saved);

      browser.localStorage.failWriteKey = null;
    }

    expect(store.getState().confirmPendingShareImport()).toBe(true);
    expect(store.getState().pendingShareImport).toBeNull();
  });

  it('删除备份失败时撤回恢复操作，保留现有主存档', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '恢复目标',
    );

    store.getState().importFromSharePayload(createIncomingPayload());

    const before = store.getState();
    const saved = browser.localStorage.snapshot();

    browser.localStorage.failRemoveKey = BACKUP_KEY;

    expect(before.restorePreImportBackup()).toBe(false);
    expect(store.getState()).toBe(before);
    expect(browser.localStorage.snapshot()).toEqual(saved);

    browser.localStorage.failRemoveKey = null;

    expect(store.getState().restorePreImportBackup()).toBe(true);
    expect(currentWinterNote(store.getState())).toBe('恢复目标');
  });
});

describe('Compact Wire v1 无损分享编码', () => {
  it('真实双季 60 天默认路线使用 D0，完整 URL 小于 260 字节并生成 PNG', async () => {
    const payload = createFullPayload();

    expect(payload.itineraries.winter).toHaveLength(30);
    expect(payload.itineraries.summer).toHaveLength(30);
    expect(payload.stamps).toHaveLength(0);

    expect(readCompactWire(payload)).toStrictEqual({
      c: 1,
      s: 's',
      w: 'D0',
      u: 'D0',
      t: [],
      b: CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    });

    const code = encodeSharePayload(payload);
    const url = buildShareUrl(payload, BASE_URL);

    expect(byteLength(url)).toBeLessThan(260);
    expect(encodeSharePayload(payload)).toBe(code);

    const decoded = decodeSharePayload(code);

    expect(decoded).toStrictEqual(payload);
    expect(decoded?.itineraries.winter).toHaveLength(30);
    expect(decoded?.itineraries.summer).toHaveLength(30);

    for (const season of SEASONS) {
      for (const day of decoded!.itineraries[season]) {
        expect(Object.keys(day).sort()).toEqual(['day', 'poiIds']);
      }
    }

    expect(
      decodeSharePayload(new URL(url).searchParams.get('share')!),
    ).toStrictEqual(payload);

    expectPng(await generateShareQrDataUrl(url));
  }, 30000);

  it('全部显式默认酒店使用 D1，解码后保留每一天的酒店字段', () => {
    const payload = createFullPayload(true);
    payload.season = 'winter';

    expect(readCompactWire(payload)).toStrictEqual({
      c: 1,
      s: 'w',
      w: 'D1',
      u: 'D1',
      t: [],
      b: CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    });

    const decoded = decodeSharePayload(encodeSharePayload(payload));

    expect(decoded).toStrictEqual(payload);
    expect(byteLength(buildShareUrl(payload, BASE_URL))).toBeLessThan(
      260,
    );

    for (const season of SEASONS) {
      for (const day of decoded!.itineraries[season]) {
        expect(
          Object.prototype.hasOwnProperty.call(day, 'hotelNameZh'),
        ).toBe(true);
      }
    }
  });

  it('混合默认酒店、空备注、自定义景点、重复景点和空行程严格往返', () => {
    const payload = createFullPayload();

    const winterDay = getSharedDay(
      payload,
      'winter',
      WINTER_PLAN.day,
    );

    winterDay.hotelNameZh = WINTER_PLAN.hotel.nameZh;
    winterDay.notes = {};

    const summerDay = getSharedDay(
      payload,
      'summer',
      SUMMER_PLAN.day,
    );

    summerDay.poiIds = [
      SUMMER_POI,
      'custom-海边车站',
      SUMMER_POI,
      '0',
      'custom-🚃',
    ];

    summerDay.hotelNameZh = '';
    summerDay.notes = {
      [SUMMER_POI]: '第一行\n第二行',
      'custom-海边车站': '',
      'custom-🚃': '列车 + 海风 & 日落',
    };

    const other = payload.itineraries.winter.find(
      (day) => day.day !== WINTER_PLAN.day,
    )!;

    other.poiIds = [];
    other.hotelNameZh = '临时更换的旅馆';

    payload.stamps = [
      createStamp(WINTER_POI, 'winter', '雪中的车站'),
      createStamp(SUMMER_POI, 'summer', '盛夏的风'),
    ];

    const before = JSON.stringify(payload);
    const code = encodeSharePayload(payload);

    expect(decodeSharePayload(code)).toStrictEqual(payload);
    expect(decodeSharePayload(encodeURIComponent(code)))
      .toStrictEqual(payload);
    expect(decodeSharePayload(code.replace(/\+/g, ' ')))
      .toStrictEqual(payload);
    expect(JSON.stringify(payload)).toBe(before);

    const decoded = decodeSharePayload(code)!;

    decoded.itineraries.winter[0]!.poiIds.push('changed-after-decode');

    expect(decodeSharePayload(code)).toStrictEqual(payload);
    expect(JSON.stringify(payload)).toBe(before);
  });

  it('保留显式 undefined 与缺失字段之间的区别', () => {
    const payload = createFullPayload();
    const first = payload.itineraries.winter[0]!;
    const second = payload.itineraries.summer[1]!;

    Object.defineProperty(first, 'hotelNameZh', {
      value: undefined,
      enumerable: true,
      writable: true,
      configurable: true,
    });

    Object.defineProperty(second, 'notes', {
      value: undefined,
      enumerable: true,
      writable: true,
      configurable: true,
    });

    const stamp = createStamp(WINTER_POI, 'winter', '雪夜');

    Object.defineProperty(stamp, 'weatherTag', {
      value: undefined,
      enumerable: true,
      writable: true,
      configurable: true,
    });

    payload.stamps.push(stamp);

    const decoded = decodeSharePayload(encodeSharePayload(payload));

    expect(decoded).toStrictEqual(payload);

    expect(
      Object.prototype.hasOwnProperty.call(
        decoded!.itineraries.winter[0],
        'hotelNameZh',
      ),
    ).toBe(true);

    expect(
      Object.prototype.hasOwnProperty.call(
        decoded!.itineraries.summer[1],
        'notes',
      ),
    ).toBe(true);

    expect(
      Object.prototype.hasOwnProperty.call(
        decoded!.stamps[0],
        'weatherTag',
      ),
    ).toBe(true);

    expect(
      Object.prototype.hasOwnProperty.call(
        decoded!.itineraries.winter[1],
        'hotelNameZh',
      ),
    ).toBe(false);
  });

  it('精简函数移除未修改日期，原始输入和剩余对象保持独立', () => {
    const defaults = createFullPayload(true);

    expect(compactSharePayload(defaults)).toStrictEqual({
      v: 1,
      season: 'summer',
      itineraries: {
        winter: [],
        summer: [],
      },
      stamps: [],
    });

    const incoming = createIncomingPayload();
    const before = JSON.stringify(incoming);
    const compact = compactSharePayload(incoming);

    expect(compact.itineraries.winter).toHaveLength(1);
    expect(compact.itineraries.summer).toHaveLength(1);
    expect(compact.stamps).toEqual(incoming.stamps);

    expect(decodeSharePayload(encodeSharePayload(compact)))
      .toStrictEqual(compact);

    compact.itineraries.winter[0]!.notes![WINTER_POI] = '独立修改';
    compact.itineraries.winter[0]!.poiIds.length = 0;
    compact.stamps[0]!.diaryNote = '独立日记';

    expect(JSON.stringify(incoming)).toBe(before);
    expect(incoming.itineraries.winter).toHaveLength(30);
    expect(incoming.itineraries.summer).toHaveLength(30);
  });

  it('全部 60 天日期与景点顺序反转后仍小于 1800 字节并生成单张 PNG', async () => {
    const payload = createFullPayload();

    for (const season of SEASONS) {
      payload.itineraries[season].reverse();

      for (const day of payload.itineraries[season]) {
        day.poiIds.reverse();
      }
    }

    const code = encodeSharePayload(payload);
    const url = buildShareUrl(payload, BASE_URL);

    expect(byteLength(url)).toBeLessThan(1800);
    expect(decodeSharePayload(code)).toStrictEqual(payload);

    const result = await generateShareQrWithFallback(url, payload);

    expect(result.ok).toBe(true);
    expect(result.mode).toBe('single');

    if (!result.ok) {
      throw new Error(result.fallbackReason);
    }

    expect(result.byteLength).toBe(byteLength(url));
    expectPng(result.dataUrl);
  }, 30000);

  it('跨天打乱全部真实景点后仍保留每一天的顺序和景点数量', () => {
    const payload = createFullPayload();
    let seed = 0x13579bdf;

    for (const season of SEASONS) {
      const days = payload.itineraries[season];
      const ids = days.flatMap((day) => day.poiIds);

      for (let index = ids.length - 1; index >= 1; index -= 1) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

        const target = seed % (index + 1);
        const current = ids[index]!;

        ids[index] = ids[target]!;
        ids[target] = current;
      }

      let offset = 0;

      for (const day of days) {
        const count = day.poiIds.length;
        day.poiIds = ids.slice(offset, offset + count);
        offset += count;
      }

      expect(offset).toBe(ids.length);
    }

    const url = buildShareUrl(payload, BASE_URL);

    expect(byteLength(url)).toBeLessThan(1800);
    expect(decodeSharePayload(encodeSharePayload(payload)))
      .toStrictEqual(payload);
  });

  it('可读取历史原始 v1 JSON 分享码及百分号编码后的旧链接', () => {
    const payload = createIncomingPayload();
    const historicalCode = compressJson(payload);

    expect(decodeSharePayload(historicalCode)).toStrictEqual(payload);

    expect(
      decodeSharePayload(encodeURIComponent(historicalCode)),
    ).toStrictEqual(payload);

    expect(
      decodeSharePayload(historicalCode.replace(/\+/g, ' ')),
    ).toStrictEqual(payload);

    expect(decodeSharePayload(`${historicalCode}A`)).toBeNull();
    expect(decodeSharePayload(historicalCode.slice(0, -3))).toBeNull();
    expect(decodeSharePayload('%E0%A4%A')).toBeNull();
    expect(decodeSharePayload('')).toBeNull();
  });

  it('拒绝越界索引、非法酒店标记、重复日期和危险备注键', () => {
    const base = {
      c: 1,
      s: 'w',
      w: 'D0',
      u: 'D0',
      t: [],
    };

    const dangerousNotes: unknown = JSON.parse(
      '{"__proto__":"污染","constructor":"非法"}',
    );

    const invalidValues: unknown[] = [
      { ...base, c: 2 },
      { ...base, s: 'winter' },
      { ...base, w: 'D2' },
      { ...base, w: [[0, 0]] },
      { ...base, w: [[31, 0]] },
      { ...base, w: [[1, [-1]]] },
      { ...base, w: [[1, [ALL_POIS.length]]] },
      { ...base, w: [[1, [0.5]]] },
      { ...base, w: [[1, [null]]] },
      { ...base, w: [[1, 1]] },
      { ...base, w: [[1, 0, 2]] },
      { ...base, w: [[1, 0, null, dangerousNotes]] },
      { ...base, w: [[1, 0], [1, 0]] },
      { ...base, w: [[1, 0, null, {}, 'extra']] },
      { ...base, w: [[1, ['__proto__']]] },
      { ...base, w: [[1, ['constructor']]] },
      { ...base, x: [[30], [], [], [], []] },
      { ...base, x: [[0, 0], [], [], [], []] },
      { ...base, t: [{ poiId: WINTER_POI }] },
      { ...base, unknown: true },
    ];

    for (const value of invalidValues) {
      expect(decodeSharePayload(compressJson(value))).toBeNull();
    }

    expect(
      Object.prototype.hasOwnProperty.call(Object.prototype, '污染'),
    ).toBe(false);
  });

  it('紧凑编码的已知景点索引和自定义字符串能够共存', () => {
    const firstPoi = ALL_POIS[0]!;

    const code = compressJson({
      c: 1,
      s: 'w',
      w: [[1, [0, 'custom-id', 0], null, { 'custom-id': '备注' }]],
      u: [],
      t: [],
    });

    expect(decodeSharePayload(code)).toStrictEqual({
      v: 1,
      season: 'winter',
      itineraries: {
        winter: [
          {
            day: 1,
            poiIds: [firstPoi.id, 'custom-id', firstPoi.id],
            notes: { 'custom-id': '备注' },
          },
        ],
        summer: [],
      },
      stamps: [],
    });
  });

  it.each([
    ['android', 'https://localhost/?token=local#day-1'],
    ['android', 'https://custom-webview.example/app/?share=old#map'],
    ['ios', 'capacitor://localhost/index.html?token=local#day-1'],
    ['web', 'https://localhost/?share=old#map'],
  ])('从 %s 的 %s 分享时使用公开站点并去掉本机参数', (platform, href) => {
    vi.stubGlobal('window', {
      location: { href },
      Capacitor: platform === 'web' ? undefined : {
        isNativePlatform: () => true,
        getPlatform: () => platform,
      },
    });

    const payload = createFullPayload();
    const url = new URL(buildShareUrl(payload));
    expect(url.origin + url.pathname).toBe('https://yuuzukihana.github.io/Seichi-Junrei/');
    expect(url.hash).toBe('');
    expect([...url.searchParams.keys()]).toEqual(['share']);
    expect(decodeSharePayload(url.searchParams.get('share')!)).toStrictEqual(payload);
  });

  it.each(['https://travel.example.jp/route/', 'http://localhost:4303/'])(
    '网页分享沿用当前部署路径 %s、参数和片段',
    (base) => {
      browser.location.href = base + '?tab=map&share=old#day-2';
      const payload = createFullPayload();
      const url = new URL(buildShareUrl(payload));
      expect(url.origin + url.pathname).toBe(base);
      expect(url.searchParams.get('tab')).toBe('map');
      expect(url.hash).toBe('#day-2');
      expect(decodeSharePayload(url.searchParams.get('share')!)).toStrictEqual(payload);
    },
  );

  it('分享地址保留其他参数和片段，并移除网址中的登录信息', () => {
    const payload = createFullPayload();

    const url = new URL(
      buildShareUrl(
        payload,
        'https://user:password@travel.example.jp/route/?tab=map#day-2',
      ),
    );

    expect(url.username).toBe('');
    expect(url.password).toBe('');
    expect(url.pathname).toBe('/route/');
    expect(url.searchParams.get('tab')).toBe('map');
    expect(url.hash).toBe('#day-2');
    expect(decodeSharePayload(url.searchParams.get('share')!))
      .toStrictEqual(payload);

    expect(() =>
      buildShareUrl(payload, 'javascript:alert(1)'),
    ).toThrow(TypeError);
  });
});

describe('二维码真实字节容量与分段回退', () => {
  it('拒绝空串、空白输入及超过真实容量的链接', async () => {
    expect(MAX_QR_BYTE_LENGTH).toBe(2953);

    await expect(generateShareQrDataUrl('')).rejects.toBeInstanceOf(
      TypeError,
    );

    await expect(
      generateShareQrDataUrl('   \n\t'),
    ).rejects.toBeInstanceOf(TypeError);

    const oversized = createAsciiUrl(3100);

    expect(byteLength(oversized)).toBe(3100);

    await expect(
      generateShareQrDataUrl(oversized),
    ).rejects.toBeInstanceOf(RangeError);

    await expect(
      generateShareQrDataUrl(createAsciiUrl(2954)),
    ).rejects.toBeInstanceOf(RangeError);

    const unicode = `${BASE_URL}${'旅'.repeat(1000)}`;

    expect(unicode.length).toBeLessThan(MAX_QR_BYTE_LENGTH);
    expect(byteLength(unicode)).toBeGreaterThan(MAX_QR_BYTE_LENGTH);

    await expect(
      generateShareQrDataUrl(unicode),
    ).rejects.toBeInstanceOf(RangeError);
  });

  for (const [size, level] of [
    [1273, 'H'],
    [1274, 'Q'],
    [1663, 'Q'],
    [1664, 'M'],
    [2331, 'M'],
    [2332, 'L'],
    [2953, 'L'],
  ] as const) {
    it(`精确编码 ${size} 字节并选择 ${level} 级纠错`, async () => {
      const url = createAsciiUrl(size);
      const result = await generateShareQrWithFallback(url);

      expect(result.ok).toBe(true);
      expect(result.mode).toBe('single');

      if (!result.ok) {
        throw new Error(result.fallbackReason);
      }

      expect(result.byteLength).toBe(size);
      expect(result.errorCorrectionLevel).toBe(level);
      expectPng(result.dataUrl);
    }, 30000);
  }

  it('直接生成恰好 2953 字节的单张 Byte 模式二维码', async () => {
    const url = createAsciiUrl(MAX_QR_BYTE_LENGTH);

    expect(byteLength(url)).toBe(MAX_QR_BYTE_LENGTH);
    expectPng(await generateShareQrDataUrl(url));
  }, 30000);

  for (const source of ['payload', 'url'] as const) {
    it(`通过 ${source} 生成超长备注的分段二维码并无损重组`, async () => {
      const payload = createLargePayload(5200);
      const url = buildShareUrl(payload, BASE_URL);
      const code = encodeSharePayload(payload);

      expect(byteLength(url)).toBeGreaterThan(MAX_QR_BYTE_LENGTH);

      const result =
        source === 'payload'
          ? await generateShareQrWithFallback(url, payload)
          : await generateShareQrWithFallback(url);

      expect(result.ok).toBe(false);
      expect(result.mode).toBe('overflow-fallback');

      if (result.ok) {
        throw new Error('超长分享数据未进入二维码分段流程');
      }

      expect(result.byteLength).toBe(byteLength(url));
      expect(result.maxByteLength).toBe(2953);
      expect(result.fallbackUrl).toBe(url);
      expect(result.fallbackReason.length).toBeGreaterThan(0);
      expect(result.parts.length).toBeGreaterThan(1);
      expect(result.parts.length).toBeLessThanOrEqual(8);

      const sessions = new Set<string>();
      const chunks: string[] = [];

      result.parts.forEach((part, position) => {
        expect(part.index).toBe(position + 1);
        expect(part.total).toBe(result.parts.length);
        expect(byteLength(part.text)).toBeLessThanOrEqual(2953);

        const fields = part.text.split('.');

        expect(fields).toHaveLength(5);

        const [magic, session, sequence, total, chunk] = fields;

        expect(magic).toBe('SEICHI1');
        expect(session).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(Number(sequence)).toBe(part.index);
        expect(Number(total)).toBe(part.total);
        expect(chunk).toMatch(/^[A-Za-z0-9+-]+$/);

        sessions.add(session!);
        chunks.push(chunk!);

        expectPng(part.dataUrl);
      });

      expect(sessions.size).toBe(1);

      const reconstructed = chunks.join('');

      expect(reconstructed).toBe(code);
      expect(decodeSharePayload(reconstructed)).toStrictEqual(payload);
    }, 60000);
  }

  it('超过八张二维码时返回完整链接与 JSON 备份提示，不输出残缺分段', async () => {
    const payload = createLargePayload(40000);
    const code = encodeSharePayload(payload);
    const url = buildShareUrl(payload, BASE_URL);

    expect(code.length).toBeGreaterThan(MAX_QR_BYTE_LENGTH * 8);

    const result = await generateShareQrWithFallback(url, payload);

    expect(result.ok).toBe(false);
    expect(result.mode).toBe('overflow-fallback');

    if (result.ok) {
      throw new Error('超出八张二维码容量的数据未触发链接回退');
    }

    expect(result.parts).toStrictEqual([]);
    expect(result.maxByteLength).toBe(MAX_QR_BYTE_LENGTH);
    expect(result.fallbackUrl).toBe(url);
    expect(result.fallbackReason).toContain('8');
    expect(result.fallbackReason).toContain('复制');
    expect(result.fallbackReason).toContain('JSON');

    expect(
      decodeSharePayload(
        new URL(result.fallbackUrl).searchParams.get('share')!,
      ),
    ).toStrictEqual(payload);
  }, 30000);

  it('无法提取有效分享码的超长地址安全降级为复制链接', async () => {
    const url = createAsciiUrl(3100);
    const result = await generateShareQrWithFallback(url);

    expect(result.ok).toBe(false);

    if (result.ok) {
      throw new Error('超长地址错误地进入单张二维码流程');
    }

    expect(result.mode).toBe('overflow-fallback');
    expect(result.byteLength).toBe(3100);
    expect(result.maxByteLength).toBe(2953);
    expect(result.fallbackUrl).toBe(url);
    expect(result.parts).toHaveLength(0);
    expect(result.fallbackReason).toContain('复制');
    expect(result.fallbackReason).toContain('JSON');
  });
});

describe('分享码稳定 POI 索引注册表与字典防错位校验', () => {
  it('在注册表末尾只追加新扩库景点时，历史分享码仍 100% 无损解码为原地点', () => {
    const registryInfo = getSharePoiRegistryInfo();

    const payload: SharePayload = {
      v: 1,
      season: 'winter',
      itineraries: {
        winter: [
          {
            day: 1,
            poiIds: [
              registryInfo.ids[1]!,
              registryInfo.ids[0]!,
              registryInfo.ids[12]!,
            ],
          },
        ],
        summer: [],
      },
      stamps: [],
    };

    const code = encodeSharePayload(payload);

    const appendedRegistry = [
      ...registryInfo.ids,
      'poi-exp-appended-kyodai-01',
      'poi-exp-appended-ocean-02',
    ];

    expect(
      decodeSharePayloadWithRegistry(code, appendedRegistry),
    ).toStrictEqual(payload);
  });

  it('调换注册表中任意两项顺序后，前缀摘要校验立即拒绝旧码（返回 null），绝不静默指向错误地点', () => {
    const registryInfo = getSharePoiRegistryInfo();

    const payload: SharePayload = {
      v: 1,
      season: 'winter',
      itineraries: {
        winter: [
          {
            day: 1,
            poiIds: [
              registryInfo.ids[1]!,
              registryInfo.ids[0]!,
            ],
          },
        ],
        summer: [],
      },
      stamps: [],
    };

    const code = encodeSharePayload(payload);
    const swapped = registryInfo.ids.slice();

    const first = swapped[0]!;
    swapped[0] = swapped[1]!;
    swapped[1] = first;

    expect(decodeSharePayloadWithRegistry(code, swapped)).toBeNull();
  });

  it('分享码索引表与 ALL_POIS 展示顺序解耦，默认冻结 247 个基础 POI 下标且无重复', () => {
    const registryInfo = getSharePoiRegistryInfo();

    expect(registryInfo.length).toBeGreaterThanOrEqual(247);
    expect(new Set(registryInfo.ids).size).toBe(registryInfo.length);
  });
});

describe('Compact Wire v1 跨版本行程基线指纹保护', () => {
  it('指纹使用规范化 UTF-8 FNV-1a，覆盖日号、景点顺序、季节和酒店名称', () => {
    const sample = {
      day: 1,
      poiIds: ['駅', '海'],
      hotelNameZh: '旅館',
    } as const;

    const canonical = '[[[1,["駅","海"],"旅館"]],[]]';

    const expectedHash = ENCODER.encode(canonical).reduce(
      (hash, byte) => Math.imul(hash ^ byte, 0x01000193) >>> 0,
      0x811c9dc5,
    );

    const fingerprint = computeItineraryBaselineFingerprint(
      [sample],
      [],
    );

    expect(fingerprint).toMatch(/^[0-9a-f]{8}$/);
    expect(fingerprint).toBe(
      expectedHash.toString(16).padStart(8, '0'),
    );

    expect(
      computeItineraryBaselineFingerprint(
        [{ ...sample, day: 2 }],
        [],
      ),
    ).not.toBe(fingerprint);

    expect(
      computeItineraryBaselineFingerprint(
        [{ ...sample, poiIds: ['海', '駅'] }],
        [],
      ),
    ).not.toBe(fingerprint);

    expect(
      computeItineraryBaselineFingerprint(
        [{ ...sample, poiIds: ['駅', '海', '神社'] }],
        [],
      ),
    ).not.toBe(fingerprint);

    expect(
      computeItineraryBaselineFingerprint(
        [{ ...sample, hotelNameZh: '海边旅館' }],
        [],
      ),
    ).not.toBe(fingerprint);

    expect(
      computeItineraryBaselineFingerprint([], [sample]),
    ).not.toBe(fingerprint);

    expect(
      computeItineraryBaselineFingerprint(
        [{ day: 1, poiIds: [] }],
        [],
      ),
    ).not.toBe(
      computeItineraryBaselineFingerprint(
        [{ day: 1, poiIds: [], hotelNameZh: '' }],
        [],
      ),
    );
  });

  it('真实冬夏 60 天的指纹可重复计算，规范化日期排序不会修改输入', () => {
    const full = createFullPayload(true);
    const winter = full.itineraries.winter;
    const summer = full.itineraries.summer;

    expect(CURRENT_ITINERARY_BASELINE_FINGERPRINT)
      .toMatch(/^[0-9a-f]{8}$/);

    expect(computeItineraryBaselineFingerprint()).toBe(
      CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    );

    expect(
      computeItineraryBaselineFingerprint(winter, summer),
    ).toBe(CURRENT_ITINERARY_BASELINE_FINGERPRINT);

    expect(
      computeItineraryBaselineFingerprint(winter),
    ).toBe(CURRENT_ITINERARY_BASELINE_FINGERPRINT);

    expect(
      computeItineraryBaselineFingerprint(undefined, summer),
    ).toBe(CURRENT_ITINERARY_BASELINE_FINGERPRINT);

    winter.reverse();
    summer.reverse();

    const before = JSON.stringify(full);

    expect(
      computeItineraryBaselineFingerprint(winter, summer),
    ).toBe(CURRENT_ITINERARY_BASELINE_FINGERPRINT);

    expect(JSON.stringify(full)).toBe(before);
    expect(winter[0]!.day).toBe(30);
    expect(summer[0]!.day).toBe(30);
  });

  it('新生成的 D0 和 D1 默认短码均写入当前指纹，同基线解码无需版本确认', () => {
    for (const includeHotels of [false, true]) {
      const payload = createFullPayload(includeHotels);
      const code = encodeSharePayload(payload);
      const wire = readWireRecord(payload);
      const token = includeHotels ? 'D1' : 'D0';

      expect(wire['w']).toBe(token);
      expect(wire['u']).toBe(token);
      expect(wire['b']).toBe(
        CURRENT_ITINERARY_BASELINE_FINGERPRINT,
      );

      const result = decodeSharePayloadDetailed(code);

      expect(result.payload).toStrictEqual(payload);
      expect(result.usesDefaultOmission).toBe(true);
      expect(result.encodedBaseline).toBe(
        CURRENT_ITINERARY_BASELINE_FINGERPRINT,
      );
      expect(result.currentBaseline).toBe(
        CURRENT_ITINERARY_BASELINE_FINGERPRINT,
      );
      expect(result.baselineMismatch).toBe(false);
      expect(result.baselineWarning).toBeUndefined();

      expect(
        decodeSharePayloadDetailed(code, {
          expectedBaseline: CURRENT_ITINERARY_BASELINE_FINGERPRINT,
        }),
      ).toStrictEqual(result);

      expect(
        decodeSharePayloadDetailed(encodeURIComponent(code)),
      ).toStrictEqual(result);

      expect(
        decodeSharePayloadDetailed(code.replace(/\+/g, ' ')),
      ).toStrictEqual(result);

      expect(decodeSharePayload(code)).toStrictEqual(payload);

      expect(
        decodeSharePayloadWithRegistry(
          code,
          getSharePoiRegistryInfo().ids,
        ),
      ).toStrictEqual(payload);

      expect(byteLength(buildShareUrl(payload, BASE_URL)))
        .toBeLessThan(260);
    }
  });

  it('真实默认短码遇到夏季第一天酒店更新时明确返回版本差异和中文提醒', () => {
    const payload = createFullPayload(true);
    const code = encodeSharePayload(payload);
    const updated = createFullPayload(true);
    const changedDay = getSharedDay(updated, 'summer', 1);

    changedDay.hotelNameZh =
      `${changedDay.hotelNameZh ?? ''}（新版住宿安排）`;

    const updatedBaseline = computeItineraryBaselineFingerprint(
      updated.itineraries.winter,
      updated.itineraries.summer,
    );

    expect(updatedBaseline).not.toBe(
      CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    );

    const result = decodeSharePayloadDetailed(code, {
      expectedBaseline: updatedBaseline,
    });

    expect(result.payload).toStrictEqual(payload);
    expect(result.usesDefaultOmission).toBe(true);
    expect(result.baselineMismatch).toBe(true);
    expect(result.encodedBaseline).toBe(
      CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    );
    expect(result.currentBaseline).toBe(updatedBaseline);
    expect(result.baselineWarning).toContain('旧版默认路线');
    expect(result.baselineWarning).toContain('新版默认日程');
    expect(result.baselineWarning).toContain('确认');
    expect(result.baselineWarning?.trim().length).toBeGreaterThan(0);

    const sameVersion = decodeSharePayloadDetailed(code);

    expect(sameVersion.baselineMismatch).toBe(false);
    expect(sameVersion.baselineWarning).toBeUndefined();
    expect(decodeSharePayload(code)).toStrictEqual(payload);
  });

  it('没有 b 的旧版 D1 链接只创建带警告的预览，确认后先备份并支持刷新恢复', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;
    const localNote = '旧分享链接打开前的冬季行程备注';

    const localStamp = createStamp(
      WINTER_POI,
      'winter',
      '导入旧路线前的本地印章',
    );

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      localNote,
    );

    store.getState().collectStamp(localStamp);

    store.getState().updateDayHotel(
      'summer',
      SUMMER_PLAN.day,
      { nameZh: '我已预订的夏季酒店' },
    );

    store.getState().setTimeOfDay('night');

    const before = store.getState();
    const savedBefore = browser.localStorage.snapshot();
    const writesBefore = browser.localStorage.writes.slice();

    const legacyCode = createLegacyDefaultCode('D1');
    const decoded = decodeSharePayloadDetailed(legacyCode);

    expect(decoded.payload).toStrictEqual(createFullPayload(true));
    expect(decoded.usesDefaultOmission).toBe(true);
    expect(decoded.encodedBaseline).toBeNull();
    expect(decoded.baselineMismatch).toBe(true);
    expect(decoded.baselineWarning).toContain('未记录路线指纹');

    const sourceUrl = setIncomingCode(legacyCode);

    expect(module.hydrateShareFromUrl()).toBe(true);

    const preview = store.getState();

    expect(preview.pendingShareImport).not.toBeNull();
    expect(preview.pendingShareImport).toMatchObject({
      sourceUrl,
      baselineMismatch: true,
      encodedBaseline: null,
      modifiedWinterDays: 0,
      modifiedSummerDays: 0,
      stampCount: 0,
      noteCount: 0,
    });

    expect(preview.pendingShareImport?.baselineWarning).toBe(
      decoded.baselineWarning,
    );

    expect(preview.pendingShareImport?.payload).toStrictEqual(
      createFullPayload(true),
    );

    expect(preview.season).toBe(before.season);
    expect(preview.timeOfDay).toBe('night');
    expect(preview.itineraries).toBe(before.itineraries);
    expect(preview.collectedStamps).toBe(before.collectedStamps);
    expect(preview.past).toBe(before.past);
    expect(preview.future).toBe(before.future);
    expect(preview.preImportBackup).toBeNull();
    expect(currentWinterNote(preview)).toBe(localNote);

    expect(
      getPlan(preview, 'summer', SUMMER_PLAN.day).hotel.nameZh,
    ).toBe('我已预订的夏季酒店');

    expect(browser.localStorage.snapshot()).toEqual(savedBefore);
    expect(browser.localStorage.writes).toEqual(writesBefore);
    expect(browser.location.href).toBe(
      `${BASE_URL}?tab=studio#day-3`,
    );

    expect(module.hydrateShareFromUrl()).toBe(false);
    expect(store.getState().pendingShareImport).toBe(
      preview.pendingShareImport,
    );

    const writeStart = browser.localStorage.writes.length;

    expect(preview.confirmPendingShareImport()).toBe(true);

    const imported = store.getState();

    expect(imported.pendingShareImport).toBeNull();
    expect(imported.season).toBe('summer');
    expect(imported.timeOfDay).toBe('night');
    expect(imported.itineraries.winter).toEqual(dateTripDays(WINTER_DAYS, imported.tripStartDates.winter));
    expect(imported.itineraries.summer).toEqual(dateTripDays(SUMMER_DAYS, imported.tripStartDates.summer));
    expect(imported.collectedStamps).toEqual({});
    expect(imported.preImportBackup?.season).toBe(before.season);
    expect(imported.preImportBackup?.itineraries).toEqual(
      before.itineraries,
    );
    expect(imported.preImportBackup?.collectedStamps).toEqual(
      before.collectedStamps,
    );

    expect(
      browser.localStorage.writes.slice(writeStart, writeStart + 2),
    ).toEqual([
      `set:${BACKUP_KEY}`,
      `set:${STORAGE_KEY}`,
    ]);

    expect(browser.localStorage.getItem(BACKUP_KEY)).not.toBeNull();

    const refreshedModule = await reloadStore();
    const refreshedStore = refreshedModule.useTravelStore;

    expect(refreshedStore.getState().pendingShareImport).toBeNull();
    expect(refreshedStore.getState().preImportBackup).toEqual(
      imported.preImportBackup,
    );

    expect(
      refreshedStore.getState().restorePreImportBackup(),
    ).toBe(true);

    const restored = refreshedStore.getState();

    expect(restored.season).toBe(before.season);
    expect(restored.timeOfDay).toBe('night');
    expect(restored.itineraries).toEqual(before.itineraries);
    expect(restored.collectedStamps).toEqual(before.collectedStamps);
    expect(currentWinterNote(restored)).toBe(localNote);

    expect(
      getPlan(restored, 'summer', SUMMER_PLAN.day).hotel.nameZh,
    ).toBe('我已预订的夏季酒店');

    expect(restored.preImportBackup).toBeNull();
    expect(browser.localStorage.getItem(BACKUP_KEY)).toBeNull();

    const finalModule = await reloadStore();

    expect(
      finalModule.useTravelStore.getState().itineraries,
    ).toEqual(before.itineraries);

    expect(
      finalModule.useTravelStore.getState().collectedStamps,
    ).toEqual(before.collectedStamps);
  });

  it('显式写出全部 60 天景点和酒店时跨基线解码不会触发版本提醒', () => {
    const payload = createFullPayload(true);
    const registry = getSharePoiRegistryInfo().ids;

    for (const season of SEASONS) {
      for (const day of payload.itineraries[season]) {
        day.poiIds.push(registry[0]!, registry[1]!);
        day.hotelNameZh =
          `${day.hotelNameZh ?? ''}（${season} 第 ${day.day} 天另订）`;
      }
    }

    const code = encodeSharePayload(payload);
    const wire = readWireRecord(payload);

    expect(wire).not.toHaveProperty('b');
    expect(wire['w']).toHaveLength(30);
    expect(wire['u']).toHaveLength(30);
    expect(wire['d']).toBeDefined();

    for (const field of ['w', 'u'] as const) {
      const days = wire[field];

      if (!Array.isArray(days)) {
        throw new Error('完整写出的季节应为日期数组');
      }

      for (const day of days) {
        expect(Array.isArray(day)).toBe(true);
        expect(Array.isArray(day[1])).toBe(true);
        expect(day[1]).not.toBe(0);
        expect(day[2]).not.toBe(1);
        expect(typeof day[2]).toBe('string');
      }
    }

    const result = decodeSharePayloadDetailed(code, {
      expectedBaseline: DIFFERENT_BASELINE,
    });

    expect(result.payload).toStrictEqual(payload);
    expect(result.usesDefaultOmission).toBe(false);
    expect(result.baselineMismatch).toBe(false);
    expect(result.encodedBaseline).toBeNull();
    expect(result.currentBaseline).toBe(DIFFERENT_BASELINE);
    expect(result.baselineWarning).toBeUndefined();

    const tagged = decodeSharePayloadDetailed(
      compressJson({
        ...wire,
        b: CURRENT_ITINERARY_BASELINE_FINGERPRINT,
      }),
      { expectedBaseline: DIFFERENT_BASELINE },
    );

    expect(tagged.payload).toStrictEqual(payload);
    expect(tagged.usesDefaultOmission).toBe(false);
    expect(tagged.baselineMismatch).toBe(false);
    expect(tagged.encodedBaseline).toBe(
      CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    );
    expect(tagged.baselineWarning).toBeUndefined();
  });

  it('仅有单日 poiToken 等于 0 时也必须记录基线并识别旧码', () => {
    const payload: SharePayload = {
      v: 1,
      season: 'winter',
      itineraries: {
        winter: [
          {
            day: WINTER_PLAN.day,
            poiIds: WINTER_PLAN.spots.map((spot) => spot.poiId),
          },
        ],
        summer: [],
      },
      stamps: [],
    };

    const wire = readWireRecord(payload);

    expect(wire['w']).toStrictEqual([[WINTER_PLAN.day, 0]]);
    expect(wire['u']).toStrictEqual([]);
    expect(wire['b']).toBe(
      CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    );

    const current = decodeSharePayloadDetailed(
      encodeSharePayload(payload),
    );

    expect(current.payload).toStrictEqual(payload);
    expect(current.usesDefaultOmission).toBe(true);
    expect(current.baselineMismatch).toBe(false);

    const changed = decodeSharePayloadDetailed(
      encodeSharePayload(payload),
      { expectedBaseline: DIFFERENT_BASELINE },
    );

    expect(changed.baselineMismatch).toBe(true);
    expect(changed.baselineWarning).toContain('新版默认日程');

    delete wire['b'];

    const legacy = decodeSharePayloadDetailed(compressJson(wire));

    expect(legacy.payload).toStrictEqual(payload);
    expect(legacy.usesDefaultOmission).toBe(true);
    expect(legacy.encodedBaseline).toBeNull();
    expect(legacy.baselineMismatch).toBe(true);
    expect(legacy.baselineWarning?.length).toBeGreaterThan(0);
  });

  it('仅有单日 hotelToken 等于 1 时仍能识别酒店基线依赖', () => {
    const payload: SharePayload = {
      v: 1,
      season: 'summer',
      itineraries: {
        winter: [],
        summer: [
          {
            day: SUMMER_PLAN.day,
            poiIds: [],
            hotelNameZh: SUMMER_PLAN.hotel.nameZh,
          },
        ],
      },
      stamps: [],
    };

    const wire = readWireRecord(payload);

    expect(wire['w']).toStrictEqual([]);
    expect(wire['u']).toStrictEqual([
      [SUMMER_PLAN.day, [], 1],
    ]);
    expect(wire['b']).toBe(
      CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    );

    const current = decodeSharePayloadDetailed(
      encodeSharePayload(payload),
    );

    expect(current.payload).toStrictEqual(payload);
    expect(current.usesDefaultOmission).toBe(true);
    expect(current.baselineMismatch).toBe(false);

    const changed = decodeSharePayloadDetailed(
      encodeSharePayload(payload),
      { expectedBaseline: DIFFERENT_BASELINE },
    );

    expect(changed.baselineMismatch).toBe(true);
    expect(changed.baselineWarning).toContain('酒店');

    delete wire['b'];

    const legacy = decodeSharePayloadDetailed(compressJson(wire));

    expect(legacy.payload).toStrictEqual(payload);
    expect(legacy.usesDefaultOmission).toBe(true);
    expect(legacy.encodedBaseline).toBeNull();
    expect(legacy.baselineMismatch).toBe(true);
    expect(legacy.baselineWarning?.length).toBeGreaterThan(0);
  });

  it('注册表索引 0 和 1、字符串酒店名称与传统全量 JSON 均不会误报', () => {
    const registry = getSharePoiRegistryInfo().ids;

    const explicitCode = compressJson({
      c: 1,
      s: 'w',
      w: [[1, [0, 1, 0], '1']],
      u: [[2, [1, 0], '0']],
      b: CURRENT_ITINERARY_BASELINE_FINGERPRINT,
      t: [],
    });

    const explicit = decodeSharePayloadDetailed(explicitCode, {
      expectedBaseline: DIFFERENT_BASELINE,
    });

    expect(explicit.payload).toStrictEqual({
      v: 1,
      season: 'winter',
      itineraries: {
        winter: [
          {
            day: 1,
            poiIds: [registry[0], registry[1], registry[0]],
            hotelNameZh: '1',
          },
        ],
        summer: [
          {
            day: 2,
            poiIds: [registry[1], registry[0]],
            hotelNameZh: '0',
          },
        ],
      },
      stamps: [],
    });

    expect(explicit.usesDefaultOmission).toBe(false);
    expect(explicit.baselineMismatch).toBe(false);
    expect(explicit.baselineWarning).toBeUndefined();

    const historicalPayload = createFullPayload(true);
    const historicalCode = compressJson(historicalPayload);

    const historical = decodeSharePayloadDetailed(
      historicalCode,
      { expectedBaseline: DIFFERENT_BASELINE },
    );

    expect(historical).toStrictEqual({
      payload: historicalPayload,
      usesDefaultOmission: false,
      encodedBaseline: null,
      currentBaseline: DIFFERENT_BASELINE,
      baselineMismatch: false,
    });

    expect(decodeSharePayload(historicalCode)).toStrictEqual(
      historicalPayload,
    );
  });

  it('不同指纹的 D0 分享在应用启动时进入预览，取消后原备份与主存档保持原样', async () => {
    const first = await reloadStore();
    const store = first.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '第一份本地存档',
    );

    store.getState().importFromSharePayload(createIncomingPayload());

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '已有备份时继续编辑',
    );

    const before = store.getState();

    expect(before.preImportBackup).not.toBeNull();

    const contents = browser.localStorage.snapshot();
    const writes = browser.localStorage.writes.slice();

    const code = compressJson({
      c: 1,
      s: 's',
      w: 'D0',
      u: 'D0',
      t: [],
      b: DIFFERENT_BASELINE,
    });

    const sourceUrl = setIncomingCode(code);
    const second = await reloadStore();
    const preview = second.useTravelStore.getState();

    expect(preview.pendingShareImport).toMatchObject({
      sourceUrl,
      baselineMismatch: true,
      encodedBaseline: DIFFERENT_BASELINE,
    });

    expect(preview.pendingShareImport?.baselineWarning).toContain(
      '旧版默认路线',
    );

    expect(preview.itineraries).toEqual(before.itineraries);
    expect(preview.collectedStamps).toEqual(before.collectedStamps);
    expect(preview.preImportBackup).toEqual(before.preImportBackup);
    expect(preview.past).toEqual(before.past);

    expect(browser.localStorage.snapshot()).toEqual(contents);
    expect(browser.localStorage.writes).toEqual(writes);

    preview.dismissPendingShareImport();

    const dismissed = second.useTravelStore.getState();

    expect(dismissed.pendingShareImport).toBeNull();
    expect(dismissed.itineraries).toBe(preview.itineraries);
    expect(dismissed.collectedStamps).toBe(preview.collectedStamps);
    expect(dismissed.preImportBackup).toBe(preview.preImportBackup);
    expect(dismissed.past).toBe(preview.past);
    expect(dismissed.future).toBe(preview.future);

    expect(browser.localStorage.snapshot()).toEqual(contents);
    expect(browser.localStorage.writes).toEqual(writes);
    expect(browser.location.searchParams.has('share')).toBe(false);
  });

  it('手动预览兼容原有 payload 调用、第三参数元数据、来源网址和原始分享码', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;
    const payload = createFullPayload(true);
    const initial = store.getState();

    expect(initial.stageShareImport(payload)).toBe(true);

    expect(store.getState().pendingShareImport).toMatchObject({
      baselineMismatch: false,
      encodedBaseline: null,
    });

    expect(
      store.getState().pendingShareImport?.baselineWarning,
    ).toBeUndefined();

    const metadata: ShareImportMeta = {
      baselineMismatch: true,
      baselineWarning: '旧版默认路线中的住宿安排已经发生变化。',
      encodedBaseline: DIFFERENT_BASELINE,
    };

    expect(
      store.getState().stageShareImport(payload, BASE_URL, metadata),
    ).toBe(true);

    const withMeta = store.getState().pendingShareImport;

    expect(withMeta).toMatchObject({
      sourceUrl: BASE_URL,
      baselineMismatch: true,
      baselineWarning: '旧版默认路线中的住宿安排已经发生变化。',
      encodedBaseline: DIFFERENT_BASELINE,
    });

    metadata.baselineMismatch = false;
    metadata.baselineWarning = '外部修改';
    metadata.encodedBaseline = null;

    expect(withMeta?.baselineMismatch).toBe(true);
    expect(withMeta?.encodedBaseline).toBe(DIFFERENT_BASELINE);
    expect(withMeta?.baselineWarning).toBe(
      '旧版默认路线中的住宿安排已经发生变化。',
    );

    const legacyCode = createLegacyDefaultCode('D1');

    const sourceUrl =
      `${BASE_URL}?share=${encodeURIComponent(legacyCode)}`;

    expect(
      store.getState().stageShareImport(payload, sourceUrl),
    ).toBe(true);

    expect(store.getState().pendingShareImport).toMatchObject({
      sourceUrl,
      baselineMismatch: true,
      encodedBaseline: null,
    });

    expect(
      store.getState().stageShareImport(legacyCode),
    ).toBe(true);

    const fromCode = store.getState().pendingShareImport;

    expect(fromCode).not.toBe(withMeta);
    expect(fromCode?.payload).toStrictEqual(payload);
    expect(fromCode?.baselineMismatch).toBe(true);
    expect(fromCode?.encodedBaseline).toBeNull();
    expect(fromCode?.baselineWarning).toContain('旧版默认路线');

    expect(
      store.getState().stageShareImport(
        legacyCode,
        undefined,
        { baselineMismatch: false },
      ),
    ).toBe(true);

    expect(
      store.getState().pendingShareImport?.baselineMismatch,
    ).toBe(true);

    const beforeInvalid = store.getState();

    expect(
      beforeInvalid.stageShareImport('invalid-share-code'),
    ).toBe(false);

    expect(store.getState()).toBe(beforeInvalid);

    expect(
      store.getState().stageShareImport(encodeSharePayload(payload)),
    ).toBe(true);

    const current = store.getState();

    expect(current.pendingShareImport?.baselineMismatch).toBe(false);
    expect(current.pendingShareImport?.baselineWarning).toBeUndefined();
    expect(current.pendingShareImport?.encodedBaseline).toBe(
      CURRENT_ITINERARY_BASELINE_FINGERPRINT,
    );

    expect(current.itineraries).toBe(initial.itineraries);
    expect(current.collectedStamps).toBe(initial.collectedStamps);
    expect(current.past).toBe(initial.past);
    expect(current.future).toBe(initial.future);
    expect(browser.localStorage.writes).toStrictEqual([]);
  });

  it('旧解码接口返回的 payload 保留基线来源，手动导入旧码仍先进入确认预览', async () => {
    const module = await reloadStore();
    const codec = await import('../../src/utils/share');
    const store = module.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '手动旧码导入前的备注',
    );

    const original = store.getState();
    const contents = browser.localStorage.snapshot();
    const writes = browser.localStorage.writes.slice();

    const legacyCode = createLegacyDefaultCode('D1');
    const payload = codec.decodeSharePayload(legacyCode);

    if (!payload) {
      throw new Error('旧版 D1 分享码应能解码');
    }

    expect(payload).toStrictEqual(createFullPayload(true));
    expect(Object.keys(payload).sort()).toStrictEqual([
      'itineraries',
      'season',
      'stamps',
      'v',
    ]);

    expect(codec.getDecodedShareMetadata(payload)).toMatchObject({
      baselineMismatch: true,
      encodedBaseline: null,
    });

    expect(original.stageShareImport(payload)).toBe(true);
    expect(
      store.getState().pendingShareImport?.baselineMismatch,
    ).toBe(true);

    store.getState().dismissPendingShareImport();
    store.getState().importFromSharePayload(payload);

    const preview = store.getState();

    expect(preview.pendingShareImport?.baselineMismatch).toBe(true);
    expect(preview.pendingShareImport?.baselineWarning).toContain(
      '旧版默认路线',
    );

    expect(preview.itineraries).toBe(original.itineraries);
    expect(preview.collectedStamps).toBe(original.collectedStamps);
    expect(preview.preImportBackup).toBeNull();
    expect(currentWinterNote(preview)).toBe('手动旧码导入前的备注');

    expect(browser.localStorage.snapshot()).toEqual(contents);
    expect(browser.localStorage.writes).toEqual(writes);

    const pending = preview.pendingShareImport;

    if (!pending) {
      throw new Error('旧版路线必须进入预览');
    }

    preview.importFromSharePayload(pending.payload);

    expect(store.getState()).toBe(preview);
    expect(browser.localStorage.writes).toEqual(writes);

    expect(preview.confirmPendingShareImport()).toBe(true);
    expect(store.getState().preImportBackup?.itineraries).toEqual(
      original.itineraries,
    );

    expect(store.getState().restorePreImportBackup()).toBe(true);
    expect(currentWinterNote(store.getState())).toBe(
      '手动旧码导入前的备注',
    );
  });

  it('基线差异不能绕过注册表摘要校验，追加注册表时仍保留版本提醒', () => {
    const registry = getSharePoiRegistryInfo().ids;
    const originalPois = WINTER_PLAN.spots.map((spot) => spot.poiId);

    const payload: SharePayload = {
      v: 1,
      season: 'winter',
      itineraries: {
        winter: [
          {
            day: WINTER_PLAN.day,
            poiIds: [...originalPois, registry[0]!, registry[1]!],
            hotelNameZh: WINTER_PLAN.hotel.nameZh,
          },
        ],
        summer: [],
      },
      stamps: [],
    };

    const code = encodeSharePayload(payload);
    const appended = [...registry, 'poi-regression-appended-2027'];

    const compatible = decodeSharePayloadDetailed(code, {
      registry: appended,
      expectedBaseline: DIFFERENT_BASELINE,
    });

    expect(compatible.payload).toStrictEqual(payload);
    expect(compatible.usesDefaultOmission).toBe(true);
    expect(compatible.baselineMismatch).toBe(true);
    expect(compatible.baselineWarning).toContain('酒店');

    const swapped = registry.slice();
    const initialFirst = swapped[0]!;

    swapped[0] = swapped[1]!;
    swapped[1] = initialFirst;

    const incompatible = decodeSharePayloadDetailed(code, {
      registry: swapped,
      expectedBaseline: DIFFERENT_BASELINE,
    });

    expect(incompatible).toStrictEqual({
      payload: null,
      usesDefaultOmission: false,
      encodedBaseline: null,
      currentBaseline: DIFFERENT_BASELINE,
      baselineMismatch: false,
    });

    expect(decodeSharePayloadWithRegistry(code, swapped)).toBeNull();
  });

  it('非法指纹字段类型、损坏压缩数据和非法结构不能创建预览或覆盖现有预览', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    expect(
      store.getState().stageShareImport(createLegacyDefaultCode()),
    ).toBe(true);

    const original = store.getState();

    const baseWire = {
      c: 1,
      s: 's',
      w: 'D1',
      u: 'D1',
      t: [],
    };

    const invalidCodes = [
      compressJson({ ...baseWire, b: null }),
      compressJson({ ...baseWire, b: 12345678 }),
      compressJson({ ...baseWire, b: true }),
      compressJson({ ...baseWire, b: [] }),
      compressJson({ ...baseWire, b: { value: 'deadbeef' } }),
      compressJson({
        ...baseWire,
        b: DIFFERENT_BASELINE,
        w: [[1, 0], [1, 0]],
      }),
      compressJson({
        ...baseWire,
        b: DIFFERENT_BASELINE,
        u: [[1, 0, 7]],
      }),
      compressJson({
        ...baseWire,
        b: DIFFERENT_BASELINE,
        x: [[0], [], [], [], []],
      }),
      '%E0%A4%A',
      'not-a-valid-share-code',
      `${createLegacyDefaultCode()}A`,
    ];

    for (const code of invalidCodes) {
      const result = decodeSharePayloadDetailed(code);

      expect(result).toStrictEqual({
        payload: null,
        usesDefaultOmission: false,
        encodedBaseline: null,
        currentBaseline: CURRENT_ITINERARY_BASELINE_FINGERPRINT,
        baselineMismatch: false,
      });

      expect(decodeSharePayload(code)).toBeNull();
      expect(store.getState().stageShareImport(code)).toBe(false);
      expect(store.getState()).toBe(original);

      setIncomingCode(code);

      expect(module.hydrateShareFromUrl()).toBe(false);
      expect(browser.location.searchParams.has('share')).toBe(false);
      expect(store.getState()).toBe(original);
    }

    expect(browser.localStorage.snapshot()).toStrictEqual([]);
    expect(browser.localStorage.writes).toStrictEqual([]);
  });

  it('旧版路线确认时写入失败会保留版本差异元数据，重试成功后可恢复原存档', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '写入失败后仍需保留的备注',
    );

    const local = store.getState();

    setIncomingCode(createLegacyDefaultCode('D1'));

    expect(module.hydrateShareFromUrl()).toBe(true);

    const preview = store.getState();
    const saved = browser.localStorage.snapshot();

    expect(preview.pendingShareImport?.baselineMismatch).toBe(true);
    expect(preview.pendingShareImport?.encodedBaseline).toBeNull();

    const warning = preview.pendingShareImport?.baselineWarning;

    expect(warning?.length).toBeGreaterThan(0);

    for (const key of [BACKUP_KEY, STORAGE_KEY]) {
      browser.localStorage.failWriteKey = key;

      expect(
        store.getState().confirmPendingShareImport(),
      ).toBe(false);

      const failed = store.getState();

      expect(failed).toBe(preview);
      expect(failed.pendingShareImport).toBe(
        preview.pendingShareImport,
      );
      expect(failed.pendingShareImport?.baselineMismatch).toBe(true);
      expect(failed.pendingShareImport?.baselineWarning).toBe(warning);
      expect(failed.itineraries).toBe(local.itineraries);
      expect(failed.preImportBackup).toBeNull();
      expect(browser.localStorage.snapshot()).toEqual(saved);

      browser.localStorage.failWriteKey = null;
    }

    expect(store.getState().confirmPendingShareImport()).toBe(true);

    const imported = store.getState();

    expect(imported.pendingShareImport).toBeNull();
    expect(imported.preImportBackup?.itineraries).toEqual(
      local.itineraries,
    );

    expect(imported.restorePreImportBackup()).toBe(true);

    const restored = store.getState();

    expect(restored.itineraries).toEqual(local.itineraries);
    expect(currentWinterNote(restored)).toBe(
      '写入失败后仍需保留的备注',
    );
    expect(restored.preImportBackup).toBeNull();
    expect(browser.localStorage.getItem(BACKUP_KEY)).toBeNull();
  });

  it('importFromSharePayload 精确区分待确认(pending)、成功(imported)与写入/校验失败(failed)', async () => {
    const module = await reloadStore();
    const store = module.useTravelStore;

    store.getState().updateSpotNote(
      'winter',
      WINTER_PLAN.day,
      0,
      '本地原始备注',
    );

    // 1. 旧版无基线指纹分段码：必须返回 pending 且不得修改当前存档
    const legacyCode = createLegacyDefaultCode('D1');
    const liveShare = await import('../../src/utils/share');
    const legacyPayload = liveShare.decodeSharePayload(legacyCode);
    expect(legacyPayload).not.toBeNull();
    const pendingRes = store.getState().importFromSharePayload(legacyPayload!);
    expect(pendingRes.status).toBe('pending');
    expect(store.getState().pendingShareImport?.baselineMismatch).toBe(true);
    expect(currentWinterNote(store.getState())).toBe('本地原始备注');

    // 重复提交同一暂存 payload 仍返回 pending
    const repeatPending = store
      .getState()
      .importFromSharePayload(store.getState().pendingShareImport!.payload);
    expect(repeatPending.status).toBe('pending');
    store.getState().dismissPendingShareImport();

    // 2. 存储写入失败时返回 failed 并附带错误提示，不污染当前存档
    const validIncoming = createIncomingPayload();
    browser.localStorage.failWriteKey = STORAGE_KEY;
    const failedWrite = store.getState().importFromSharePayload(validIncoming);
    expect(failedWrite.status).toBe('failed');
    expect(failedWrite.error?.length).toBeGreaterThan(0);
    expect(currentWinterNote(store.getState())).toBe('本地原始备注');
    browser.localStorage.failWriteKey = null;

    // 3. 合法新版本分享载荷写入成功返回 imported 并保存导入前备份
    const okRes = store.getState().importFromSharePayload(validIncoming);
    expect(okRes.status).toBe('imported');
    expect(store.getState().pendingShareImport).toBeNull();
    expect(store.getState().preImportBackup).not.toBeNull();
  });
});
