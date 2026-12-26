import * as lzStringModule from 'lz-string';
import * as qrCodeModule from 'qrcode';

import {
  SHARE_POI_REGISTRY,
  SHARE_POI_REGISTRY_BASE_V1,
} from '../data/poi-share-registry';
import { WINTER_DAYS } from '../data/winter/index';
import { SUMMER_DAYS } from '../data/summer/index';
import { STAMP_DESIGN_CATALOG } from '../types/stamps';
import type { CollectedStamp } from '../types/stamps';
import type { SharePayload } from '../types/store';
import type { DayPlan, Season } from '../types/travel';
import { getRuntimePlatform } from './nativeBridge';
import { isTripStartDates, type TripStartDates } from './tripDates';

function resolveLibrary<T extends object>(source: T): T {
  return (source as T & { default?: T }).default ?? source;
}

const lzString = resolveLibrary(lzStringModule);
const qrcode = resolveLibrary(qrCodeModule);

const DAY_COUNT = 30;
const MAX_CODE_CHARS = 512 * 1024;
const MAX_JSON_CHARS = 2 * 1024 * 1024;
const MAX_QR_PARTS = 8;
const QR_MARGIN = 4;

export const MAX_QR_BYTE_LENGTH = 2953;

const LZ_URI_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';

type SharedDay = SharePayload['itineraries'][Season][number];
type PoiToken = 0 | Array<number | string>;
type HotelToken = 1 | string | null;
type WireDay = [
  number,
  PoiToken,
  HotelToken?,
  Record<string, string>?,
];
type WireSeason = 'D0' | 'D1' | WireDay[];
type QrLevel = 'H' | 'Q' | 'M' | 'L';

interface CompactWireV1 {
  c: 1;
  s: 'w' | 's';
  w: WireSeason;
  u: WireSeason;
  t: CollectedStamp[];
  a?: TripStartDates;
  b?: string;
  d?: [number, string];
  x?: number[][];
}

interface BaselineDay {
  day: number;
  poiIds: readonly string[];
  hotelNameZh?: string;
}

type DefaultDay = Required<BaselineDay>;

export interface ShareDecodeResult {
  payload: SharePayload | null;
  usesDefaultOmission: boolean;
  encodedBaseline: string | null;
  currentBaseline: string;
  baselineMismatch: boolean;
  baselineWarning?: string;
}

type DecodedBaselineMetadata = Pick<
  ShareDecodeResult,
  'baselineMismatch' | 'baselineWarning' | 'encodedBaseline'
>;

interface ExpandedCompactWire {
  payload: SharePayload;
  usesDefaultOmission: boolean;
  encodedBaseline: string | null;
}

/**
 * 兼容只接收 SharePayload 的旧调用链。
 * 元数据独立保存，不向分享内容添加字段，也不会改变 JSON 序列化结果。
 */
const decodedBaselineMetadata = new WeakMap<
  SharePayload,
  Readonly<DecodedBaselineMetadata>
>();

export function getDecodedShareMetadata(
  payload: SharePayload,
): Readonly<DecodedBaselineMetadata> | undefined {
  return decodedBaselineMetadata.get(payload);
}

export interface ShareQrFallbackPart {
  index: number;
  total: number;
  text: string;
  dataUrl: string;
}

export type ShareQrResult =
  | {
      ok: true;
      mode: 'single';
      dataUrl: string;
      byteLength: number;
      errorCorrectionLevel: 'H' | 'Q' | 'M' | 'L';
    }
  | {
      ok: false;
      mode: 'overflow-fallback';
      byteLength: number;
      maxByteLength: number;
      fallbackReason: string;
      fallbackUrl: string;
      parts: ShareQrFallbackPart[];
    };

function indexDefaultDays(plans: readonly DayPlan[]): DefaultDay[] {
  return plans
    .map((plan) => ({
      day: plan.day,
      poiIds: plan.spots.map((spot) => spot.poiId),
      hotelNameZh: plan.hotel.nameZh,
    }))
    .sort((a, b) => a.day - b.day);
}

// 整数索引使用独立冻结的只追加注册表，与 ALL_POIS 展示顺序解耦。
const POI_IDS: readonly string[] = SHARE_POI_REGISTRY;

const POI_INDEX = new Map<string, number>(
  POI_IDS.map((id, index) => [id, index] as const),
);

function computeRegistryDigest(
  ids: readonly string[],
  prefixLength: number,
): string {
  let hash = 0x811c9dc5;

  for (let i = 0; i < prefixLength; i += 1) {
    const text = ids[i] ?? '';

    for (let j = 0; j < text.length; j += 1) {
      hash ^= text.charCodeAt(j);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }

    hash ^= 0x0a;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }

  return hash.toString(36);
}

function findMaxPoiIndex(season: WireSeason): number {
  if (!Array.isArray(season)) {
    return -1;
  }

  let maxIndex = -1;

  for (const day of season) {
    const token = day[1];

    if (Array.isArray(token)) {
      for (const entry of token) {
        if (typeof entry === 'number' && entry > maxIndex) {
          maxIndex = entry;
        }
      }
    }
  }

  return maxIndex;
}

export function getSharePoiRegistryInfo(): {
  length: number;
  digest: string;
  ids: readonly string[];
} {
  return {
    length: POI_IDS.length,
    digest: computeRegistryDigest(POI_IDS, POI_IDS.length),
    ids: POI_IDS,
  };
}

const DEFAULT_DAYS: Record<Season, readonly DefaultDay[]> = {
  winter: indexDefaultDays(WINTER_DAYS),
  summer: indexDefaultDays(SUMMER_DAYS),
};

/**
 * 指纹规范固定为 UTF-8 JSON 数组。
 * 外层依次为冬季、夏季，季内按日号升序排列。
 * 每天依次记录日号、原始景点顺序、酒店中文名。
 * 未提供酒店名称时写入 null，保留它与空字符串的区别。
 */
function canonicalizeBaselineDays(
  days: readonly BaselineDay[],
): Array<readonly [number, readonly string[], string | null]> {
  return days
    .slice()
    .sort((a, b) => a.day - b.day)
    .map(
      (day) =>
        [
          day.day,
          day.poiIds.slice(),
          day.hotelNameZh ?? null,
        ] as const,
    );
}

export function computeItineraryBaselineFingerprint(
  winterDays?: readonly {
    day: number;
    poiIds: readonly string[];
    hotelNameZh?: string;
  }[],
  summerDays?: readonly {
    day: number;
    poiIds: readonly string[];
    hotelNameZh?: string;
  }[],
): string {
  const canonical = JSON.stringify([
    canonicalizeBaselineDays(winterDays ?? DEFAULT_DAYS.winter),
    canonicalizeBaselineDays(summerDays ?? DEFAULT_DAYS.summer),
  ]);

  const bytes = new TextEncoder().encode(canonical);
  let hash = 0x811c9dc5;

  bytes.forEach((byte) => {
    hash = Math.imul(hash ^ byte, 0x01000193);
  });

  return (hash >>> 0).toString(16).padStart(8, '0');
}

export const CURRENT_ITINERARY_BASELINE_FINGERPRINT: string =
  computeItineraryBaselineFingerprint();

function getDefaultDay(
  season: Season,
  day: number,
): DefaultDay | undefined {
  const entry = DEFAULT_DAYS[season][day - 1];
  return entry?.day === day ? entry : undefined;
}

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    return false;
  }

  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasFields(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): value is Record<string, unknown> {
  return (
    isRecord(value) &&
    required.every((key) => hasOwn(value, key)) &&
    Object.keys(value).every(
      (key) => required.includes(key) || optional.includes(key),
    )
  );
}

function isSeason(value: unknown): value is Season {
  return value === 'winter' || value === 'summer';
}

function isDayNumber(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= DAY_COUNT
  );
}

function isPoiId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    !/[\u0000-\u001F\u007F]/.test(value) &&
    value !== '__proto__' &&
    value !== 'constructor' &&
    value !== 'prototype'
  );
}

function isNotes(value: unknown): value is Record<string, string> {
  if (!isRecord(value)) {
    return false;
  }

  for (const [poiId, note] of Object.entries(value)) {
    if (!isPoiId(poiId) || typeof note !== 'string') {
      return false;
    }
  }

  return true;
}

function isValidItinerary(value: unknown): boolean {
  if (!Array.isArray(value) || value.length > DAY_COUNT) {
    return false;
  }

  const seenDays = new Set<number>();

  for (const item of value) {
    if (
      !hasFields(
        item,
        ['day', 'poiIds'],
        ['hotelNameZh', 'notes'],
      )
    ) {
      return false;
    }

    const { day, poiIds, hotelNameZh, notes } = item;

    if (!isDayNumber(day) || seenDays.has(day)) {
      return false;
    }

    seenDays.add(day);

    if (!Array.isArray(poiIds)) {
      return false;
    }

    for (const poiId of poiIds) {
      if (!isPoiId(poiId)) {
        return false;
      }
    }

    if (hotelNameZh !== undefined && typeof hotelNameZh !== 'string') {
      return false;
    }

    if (notes !== undefined && !isNotes(notes)) {
      return false;
    }
  }

  return true;
}

function isValidStamp(value: unknown): value is CollectedStamp {
  if (
    !hasFields(
      value,
      ['poiId', 'stampDesignId', 'collectedAt', 'season', 'diaryNote'],
      ['weatherTag'],
    )
  ) {
    return false;
  }

  const {
    poiId,
    stampDesignId,
    collectedAt,
    season,
    diaryNote,
    weatherTag,
  } = value;

  return (
    isPoiId(poiId) &&
    typeof stampDesignId === 'string' &&
    hasOwn(STAMP_DESIGN_CATALOG, stampDesignId) &&
    typeof collectedAt === 'string' &&
    collectedAt.trim().length > 0 &&
    isSeason(season) &&
    typeof diaryNote === 'string' &&
    (weatherTag === undefined || typeof weatherTag === 'string')
  );
}

function isStampList(value: unknown): value is CollectedStamp[] {
  if (!Array.isArray(value)) {
    return false;
  }

  for (const stamp of value) {
    if (!isValidStamp(stamp)) {
      return false;
    }
  }

  return true;
}

function isSharePayload(value: unknown): value is SharePayload {
  if (!hasFields(value, ['v', 'season', 'itineraries', 'stamps'], ['tripStartDates'])) {
    return false;
  }

  const { v, season, itineraries, stamps } = value;

  return (
    v === 1 &&
    (value.tripStartDates === undefined || isTripStartDates(value.tripStartDates)) &&
    isSeason(season) &&
    hasFields(itineraries, ['winter', 'summer']) &&
    isValidItinerary(itineraries['winter']) &&
    isValidItinerary(itineraries['summer']) &&
    isStampList(stamps)
  );
}

function matchesDefaultOrder(
  day: SharedDay,
  baseline: DefaultDay | undefined,
): boolean {
  return (
    baseline !== undefined &&
    day.day === baseline.day &&
    day.poiIds.length === baseline.poiIds.length &&
    day.poiIds.every((id, index) => id === baseline.poiIds[index])
  );
}

function isUnmodifiedDay(season: Season, day: SharedDay): boolean {
  const baseline = getDefaultDay(season, day.day);

  return (
    baseline !== undefined &&
    matchesDefaultOrder(day, baseline) &&
    (
      day.hotelNameZh === undefined ||
      day.hotelNameZh === baseline.hotelNameZh
    ) &&
    (
      day.notes === undefined ||
      Object.keys(day.notes).length === 0
    )
  );
}

function cloneSharedDay(day: SharedDay): SharedDay {
  const result: SharedDay = {
    ...day,
    poiIds: day.poiIds.slice(),
  };

  if (day.notes !== undefined) {
    result.notes = { ...day.notes };
  }

  return result;
}

/**
 * 仅供主动创建差异分享时使用。
 * 编码器始终保留调用方传入的日期集合、排列和可选字段。
 */
export function compactSharePayload(
  payload: SharePayload,
): SharePayload {
  if (!isSharePayload(payload)) {
    throw new TypeError('分享数据不符合版本 1 的行程结构。');
  }

  function changedDays(season: Season): SharedDay[] {
    return payload.itineraries[season]
      .filter((day) => !isUnmodifiedDay(season, day))
      .map(cloneSharedDay);
  }

  return {
    v: 1,
    season: payload.season,
    ...(payload.tripStartDates && { tripStartDates: { ...payload.tripStartDates } }),
    itineraries: {
      winter: changedDays('winter'),
      summer: changedDays('summer'),
    },
    stamps: payload.stamps.map((stamp) => ({ ...stamp })),
  };
}

function encodeWireDay(
  season: Season,
  day: SharedDay,
): WireDay {
  const baseline = getDefaultDay(season, day.day);

  const poiToken: PoiToken = matchesDefaultOrder(day, baseline)
    ? 0
    : day.poiIds.map((id) => POI_INDEX.get(id) ?? id);

  if (day.hotelNameZh === undefined && day.notes === undefined) {
    return [day.day, poiToken];
  }

  const hotelToken: HotelToken =
    day.hotelNameZh === undefined
      ? null
      : day.hotelNameZh === baseline?.hotelNameZh
        ? 1
        : day.hotelNameZh;

  if (day.notes !== undefined) {
    return [day.day, poiToken, hotelToken, day.notes];
  }

  return [day.day, poiToken, hotelToken];
}

function encodeWireSeason(
  season: Season,
  days: readonly SharedDay[],
): WireSeason {
  const defaults = DEFAULT_DAYS[season];

  const isDefaultRoute =
    days.length === DAY_COUNT &&
    defaults.length === DAY_COUNT &&
    days.every(
      (day, index) =>
        day.day === index + 1 &&
        day.notes === undefined &&
        matchesDefaultOrder(day, defaults[index]),
    );

  if (isDefaultRoute) {
    if (days.every((day) => day.hotelNameZh === undefined)) {
      return 'D0';
    }

    if (
      days.every(
        (day, index) =>
          hasOwn(day, 'hotelNameZh') &&
          day.hotelNameZh === defaults[index]?.hotelNameZh,
      )
    ) {
      return 'D1';
    }
  }

  return days.map((day) => encodeWireDay(season, day));
}

/**
 * 只读取 WireDay 的标记位置。
 * 景点索引数组内部的数字 0 和 1 属于注册表索引。
 */
function seasonUsesDefaultOmission(value: unknown): boolean {
  if (value === 'D0' || value === 'D1') {
    return true;
  }

  return (
    Array.isArray(value) &&
    value.length <= DAY_COUNT &&
    value.some(
      (entry: unknown) =>
        Array.isArray(entry) &&
        (entry[1] === 0 || entry[2] === 1),
    )
  );
}

function usesDefaultOmission(
  winter: unknown,
  summer: unknown,
): boolean {
  return (
    seasonUsesDefaultOmission(winter) ||
    seasonUsesDefaultOmission(summer)
  );
}

/**
 * JSON 本身不能区分缺失字段和显式 undefined。
 * x 只在输入含有这种字段时记录其数组位置。
 */
function explicitUndefinedIndices<T extends object>(
  entries: readonly T[],
  key: keyof T,
): number[] {
  const indices: number[] = [];

  entries.forEach((entry, index) => {
    if (hasOwn(entry, key) && entry[key] === undefined) {
      indices.push(index);
    }
  });

  return indices;
}

function createCompactWire(payload: SharePayload): CompactWireV1 {
  const { winter, summer } = payload.itineraries;
  const wireWinter = encodeWireSeason('winter', winter);
  const wireSummer = encodeWireSeason('summer', summer);

  const wire: CompactWireV1 = {
    c: 1,
    s: payload.season === 'winter' ? 'w' : 's',
    w: wireWinter,
    u: wireSummer,
    t: payload.stamps,
    ...(payload.tripStartDates && { a: payload.tripStartDates }),
  };

  if (usesDefaultOmission(wireWinter, wireSummer)) {
    wire.b = CURRENT_ITINERARY_BASELINE_FINGERPRINT;
  }

  const maxIndex = Math.max(
    findMaxPoiIndex(wireWinter),
    findMaxPoiIndex(wireSummer),
  );

  if (maxIndex >= 0) {
    const prefixLength = maxIndex + 1;
    wire.d = [
      prefixLength,
      computeRegistryDigest(POI_IDS, prefixLength),
    ];
  }

  const undefinedFields = [
    explicitUndefinedIndices(winter, 'hotelNameZh'),
    explicitUndefinedIndices(winter, 'notes'),
    explicitUndefinedIndices(summer, 'hotelNameZh'),
    explicitUndefinedIndices(summer, 'notes'),
    explicitUndefinedIndices(payload.stamps, 'weatherTag'),
  ];

  if (undefinedFields.some((indices) => indices.length > 0)) {
    wire.x = undefinedFields;
  }

  return wire;
}

function decodePoiToken(
  token: unknown,
  baseline: DefaultDay | undefined,
  registry: readonly string[],
  allowedLength: number,
): string[] | null {
  if (token === 0) {
    return baseline ? baseline.poiIds.slice() : null;
  }

  if (!Array.isArray(token)) {
    return null;
  }

  const result: string[] = [];

  for (const entry of token) {
    if (typeof entry === 'string') {
      if (!isPoiId(entry)) {
        return null;
      }

      result.push(entry);
      continue;
    }

    if (
      typeof entry !== 'number' ||
      !Number.isInteger(entry) ||
      entry < 0 ||
      entry >= allowedLength ||
      entry >= registry.length
    ) {
      return null;
    }

    const poiId = registry[entry];

    if (poiId === undefined) {
      return null;
    }

    result.push(poiId);
  }

  return result;
}

function decodeWireDay(
  season: Season,
  value: unknown,
  registry: readonly string[],
  allowedLength: number,
): SharedDay | null {
  if (
    !Array.isArray(value) ||
    value.length < 2 ||
    value.length > 4
  ) {
    return null;
  }

  const [day, poiToken, hotelToken, notes] = value as unknown[];

  if (!isDayNumber(day)) {
    return null;
  }

  const baseline = getDefaultDay(season, day);
  const poiIds = decodePoiToken(
    poiToken,
    baseline,
    registry,
    allowedLength,
  );

  if (poiIds === null) {
    return null;
  }

  const result: SharedDay = { day, poiIds };

  if (hotelToken === 1) {
    if (!baseline) {
      return null;
    }

    result.hotelNameZh = baseline.hotelNameZh;
  } else if (typeof hotelToken === 'string') {
    result.hotelNameZh = hotelToken;
  } else if (hotelToken !== undefined && hotelToken !== null) {
    return null;
  }

  if (notes !== undefined) {
    if (!isNotes(notes)) {
      return null;
    }

    result.notes = notes;
  }

  return result;
}

function decodeWireSeason(
  season: Season,
  value: unknown,
  registry: readonly string[],
  allowedLength: number,
): SharedDay[] | null {
  if (value === 'D0' || value === 'D1') {
    const defaults = DEFAULT_DAYS[season];

    if (
      defaults.length !== DAY_COUNT ||
      !defaults.every((day, index) => day.day === index + 1)
    ) {
      return null;
    }

    return defaults.map((baseline): SharedDay => {
      const day: SharedDay = {
        day: baseline.day,
        poiIds: baseline.poiIds.slice(),
      };

      if (value === 'D1') {
        day.hotelNameZh = baseline.hotelNameZh;
      }

      return day;
    });
  }

  if (!Array.isArray(value) || value.length > DAY_COUNT) {
    return null;
  }

  const result: SharedDay[] = [];
  const seenDays = new Set<number>();

  for (const entry of value) {
    const day = decodeWireDay(season, entry, registry, allowedLength);

    if (!day || seenDays.has(day.day)) {
      return null;
    }

    seenDays.add(day.day);
    result.push(day);
  }

  return result;
}

function restoreUndefinedFields(
  entries: readonly object[],
  field: 'hotelNameZh' | 'notes' | 'weatherTag',
  indices: unknown,
): boolean {
  if (!Array.isArray(indices) || indices.length > entries.length) {
    return false;
  }

  for (const index of indices) {
    if (
      typeof index !== 'number' ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= entries.length
    ) {
      return false;
    }

    const entry = entries[index];

    if (!entry || hasOwn(entry, field)) {
      return false;
    }

    Object.defineProperty(entry, field, {
      value: undefined,
      enumerable: true,
      configurable: true,
      writable: true,
    });
  }

  return true;
}

function decodeCompactWire(
  value: unknown,
  registry: readonly string[] = POI_IDS,
): ExpandedCompactWire | null {
  if (
    !hasFields(
      value,
      ['c', 's', 'w', 'u', 't'],
      ['a', 'b', 'd', 'x'],
    )
  ) {
    return null;
  }

  const { c, s, w, u, t, a, b, d, x } = value;

  if (
    c !== 1 ||
    (a !== undefined && !isTripStartDates(a)) ||
    (s !== 'w' && s !== 's') ||
    !isStampList(t) ||
    (b !== undefined && typeof b !== 'string')
  ) {
    return null;
  }

  const dependsOnBaseline = usesDefaultOmission(w, u);
  const encodedBaseline = typeof b === 'string' ? b : null;

  let allowedLength = registry.length;

  if (d !== undefined) {
    if (
      !Array.isArray(d) ||
      d.length !== 2 ||
      typeof d[0] !== 'number' ||
      !Number.isInteger(d[0]) ||
      d[0] < 1 ||
      d[0] > registry.length ||
      typeof d[1] !== 'string' ||
      d[1].length === 0
    ) {
      return null;
    }

    if (computeRegistryDigest(registry, d[0]) !== d[1]) {
      return null;
    }

    allowedLength = d[0];
  } else {
    // 早期 v1 分享只允许使用冻结的基础注册表前缀。
    allowedLength = Math.min(
      registry.length,
      SHARE_POI_REGISTRY_BASE_V1.length,
    );
  }

  const winter = decodeWireSeason('winter', w, registry, allowedLength);
  const summer = decodeWireSeason('summer', u, registry, allowedLength);

  if (winter === null || summer === null) {
    return null;
  }

  if (x !== undefined) {
    if (
      !Array.isArray(x) ||
      x.length !== 5 ||
      !restoreUndefinedFields(winter, 'hotelNameZh', x[0]) ||
      !restoreUndefinedFields(winter, 'notes', x[1]) ||
      !restoreUndefinedFields(summer, 'hotelNameZh', x[2]) ||
      !restoreUndefinedFields(summer, 'notes', x[3]) ||
      !restoreUndefinedFields(t, 'weatherTag', x[4])
    ) {
      return null;
    }
  }

  const payload: SharePayload = {
    v: 1,
    season: s === 'w' ? 'winter' : 'summer',
    ...(a && { tripStartDates: a }),
    itineraries: { winter, summer },
    stamps: t,
  };

  if (!isSharePayload(payload)) {
    return null;
  }

  return {
    payload,
    usesDefaultOmission: dependsOnBaseline,
    encodedBaseline,
  };
}

/**
 * 按 lz-string URI 编码的字典增长规则预检解压长度。
 * 只记录词条长度，在实际解压前拒绝截断、非法引用和超限数据。
 */
function measureDecodedLength(code: string): number {
  const totalBits = code.length * 6;
  let position = 0;

  function readBits(width: number): number {
    if (position + width > totalBits) {
      return -1;
    }

    let value = 0;

    for (let bit = 0; bit < width; bit += 1) {
      const character = code.charAt(Math.floor(position / 6));
      const chunk = LZ_URI_ALPHABET.indexOf(character);

      if (chunk < 0) {
        return -1;
      }

      const offset = 5 - (position % 6);
      value |= ((chunk >> offset) & 1) << bit;
      position += 1;
    }

    return value;
  }

  const first = readBits(2);

  if (first !== 0 && first !== 1) {
    return -1;
  }

  position += first === 0 ? 8 : 16;

  if (position > totalBits) {
    return -1;
  }

  const lengths: number[] = [0, 0, 0, 1];

  let previousLength = 1;
  let written = 1;
  let width = 3;

  while (position < totalBits) {
    const entry = readBits(width);

    if (entry < 0 || entry > lengths.length) {
      return -1;
    }

    if (entry === 2) {
      return written;
    }

    let length: number;

    if (entry < 2) {
      position += entry === 0 ? 8 : 16;

      if (position > totalBits) {
        return -1;
      }

      lengths.push(1);
      length = 1;
    } else if (entry === lengths.length) {
      length = previousLength + 1;
    } else {
      const knownLength = lengths[entry];

      if (knownLength === undefined || knownLength <= 0) {
        return -1;
      }

      length = knownLength;
    }

    written += length;

    if (written > MAX_JSON_CHARS) {
      return -1;
    }

    lengths.push(previousLength + 1);
    previousLength = length;

    if (lengths.length >= 2 ** width) {
      width += 1;
    }
  }

  return -1;
}

export function encodeSharePayload(payload: SharePayload): string {
  if (!isSharePayload(payload)) {
    throw new TypeError('分享数据不符合版本 1 的行程结构。');
  }

  if (JSON.stringify(payload).length > MAX_JSON_CHARS) {
    throw new RangeError('分享数据超过允许的文本长度。');
  }

  const json = JSON.stringify(createCompactWire(payload));

  if (json.length > MAX_JSON_CHARS) {
    throw new RangeError('分享数据超过允许的文本长度。');
  }

  const code = lzString.compressToEncodedURIComponent(json);

  if (!code || code.length > MAX_CODE_CHARS) {
    throw new RangeError('压缩后的分享码超过允许长度。');
  }

  return code;
}

function createBaselineWarning(encodedBaseline: string | null): string {
  const reason =
    encodedBaseline === null
      ? '该分享码基于旧版默认路线生成，未记录路线指纹，无法核实原日程是否与当前版本一致。'
      : '该分享码基于旧版默认路线生成，与当前应用内置的路线版本不同。';

  return (
    reason +
    '导入时，分享码中未写入的景点顺序或酒店将采用新版默认日程，请确认后再导入。'
  );
}

/**
 * 解析原始 Wire 标记后再展开日程，保留对内置路线的依赖信息。
 * expectedBaseline 只用于指纹比较，日程仍由当前应用的 DEFAULT_DAYS 展开。
 */
export function decodeSharePayloadDetailed(
  code: string,
  options?: {
    registry?: readonly string[];
    expectedBaseline?: string;
  },
): ShareDecodeResult {
  const currentBaseline =
    options?.expectedBaseline ??
    CURRENT_ITINERARY_BASELINE_FINGERPRINT;

  const registry = options?.registry ?? POI_IDS;

  const invalid: ShareDecodeResult = {
    payload: null,
    usesDefaultOmission: false,
    encodedBaseline: null,
    currentBaseline,
    baselineMismatch: false,
  };

  if (
    typeof code !== 'string' ||
    code.length === 0 ||
    code.length > MAX_CODE_CHARS * 3
  ) {
    return invalid;
  }

  try {
    const normalized = decodeURIComponent(code).replace(/ /g, '+');

    if (
      normalized.length === 0 ||
      normalized.length > MAX_CODE_CHARS ||
      !/^[A-Za-z0-9+-]+$/.test(normalized)
    ) {
      return invalid;
    }

    const expectedLength = measureDecodedLength(normalized);

    if (expectedLength <= 0 || expectedLength > MAX_JSON_CHARS) {
      return invalid;
    }

    const json = lzString.decompressFromEncodedURIComponent(normalized);

    if (
      typeof json !== 'string' ||
      json.length !== expectedLength ||
      json.length > MAX_JSON_CHARS
    ) {
      return invalid;
    }

    if (lzString.compressToEncodedURIComponent(json) !== normalized) {
      return invalid;
    }

    const parsed: unknown = JSON.parse(json);

    if (isSharePayload(parsed)) {
      decodedBaselineMetadata.set(
        parsed,
        Object.freeze({
          baselineMismatch: false,
          encodedBaseline: null,
        }),
      );

      return {
        ...invalid,
        payload: parsed,
      };
    }

    const expanded = decodeCompactWire(parsed, registry);

    if (
      expanded === null ||
      JSON.stringify(expanded.payload).length > MAX_JSON_CHARS
    ) {
      return invalid;
    }

    const {
      payload,
      usesDefaultOmission: dependsOnBaseline,
      encodedBaseline,
    } = expanded;

    const baselineMismatch =
      dependsOnBaseline &&
      (
        encodedBaseline === null ||
        encodedBaseline !== currentBaseline
      );

    const metadata: DecodedBaselineMetadata = {
      baselineMismatch,
      encodedBaseline,
    };

    if (baselineMismatch) {
      metadata.baselineWarning = createBaselineWarning(encodedBaseline);
    }

    decodedBaselineMetadata.set(payload, Object.freeze(metadata));

    return {
      payload,
      usesDefaultOmission: dependsOnBaseline,
      currentBaseline,
      ...metadata,
    };
  } catch {
    return invalid;
  }
}

/**
 * 支持 Compact Wire v1、历史 v1 JSON、百分号编码及表单加号转换。
 * 可传入自定义注册表用于只追加兼容与乱序拒绝回归测试。
 */
export function decodeSharePayloadWithRegistry(
  code: string,
  registry: readonly string[],
): SharePayload | null {
  return decodeSharePayloadDetailed(code, { registry }).payload;
}

export function decodeSharePayload(code: string): SharePayload | null {
  return decodeSharePayloadDetailed(code).payload;
}

const PUBLIC_SHARE_URL = 'https://yuuzukihana.github.io/Seichi-Junrei/';

function defaultShareBase(): string {
  // WebView 的本地源只在本机有效，分享时也不带出它的参数和片段。
  const platform = getRuntimePlatform();
  if (platform === 'android-apk' || platform === 'ios-app') {
    return PUBLIC_SHARE_URL;
  }
  const current =
    typeof window !== 'undefined' ? window.location?.href : undefined;
  if (!current || !/^https?:\/\//i.test(current) || /^https:\/\/localhost(?:[/?#]|$)/i.test(current)) {
    return PUBLIC_SHARE_URL;
  }
  return current;
}

export function buildShareUrl(
  payload: SharePayload,
  baseUrl?: string,
): string {
  const fallback = defaultShareBase();
  const url = new URL(baseUrl ?? fallback, fallback);

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new TypeError('分享链接只支持 HTTP 或 HTTPS 协议。');
  }

  url.username = '';
  url.password = '';
  url.searchParams.set('share', encodeSharePayload(payload));

  return url.href;
}

function encodeQrText(text: string): Uint8Array {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new TypeError('二维码需要非空分享链接。');
  }

  return new TextEncoder().encode(text);
}

function selectQrLevel(byteLength: number): QrLevel {
  if (byteLength > MAX_QR_BYTE_LENGTH) {
    throw new RangeError(
      `分享链接超过单张二维码 ${MAX_QR_BYTE_LENGTH} 字节的最大容量。`,
    );
  }

  if (byteLength <= 1273) {
    return 'H';
  }

  if (byteLength <= 1663) {
    return 'Q';
  }

  if (byteLength <= 2331) {
    return 'M';
  }

  return 'L';
}

/**
 * 显式使用单个 Byte 段，使容量计算与实际编码模式保持一致。
 * 整数倍像素缩放和四模块静区用于保持二维码边缘清晰。
 */
async function renderQr(
  bytes: Uint8Array,
  errorCorrectionLevel: QrLevel,
): Promise<string> {
  const segments = [
    {
      mode: 'byte' as const,
      data: bytes,
    },
  ];

  const symbol = qrcode.create(segments, {
    errorCorrectionLevel,
  });

  const moduleCount = symbol.modules.size + QR_MARGIN * 2;
  const pixelsPerModule = Math.max(
    8,
    Math.ceil(1024 / moduleCount),
  );

  return qrcode.toDataURL(segments, {
    type: 'image/png',
    errorCorrectionLevel,
    margin: QR_MARGIN,
    width: moduleCount * pixelsPerModule,
    color: {
      dark: '#000000FF',
      light: '#FFFFFFFF',
    },
  });
}

export async function generateShareQrDataUrl(
  url: string,
): Promise<string> {
  const bytes = encodeQrText(url);
  const level = selectQrLevel(bytes.byteLength);

  return renderQr(bytes, level);
}

/**
 * 会话标识用于区分不同分享码的分段。
 * 内容相同的分享码产生相同标识。
 */
function createPartSession(code: string): string {
  let hash = 0x811c9dc5;

  for (let index = 0; index < code.length; index += 1) {
    hash = Math.imul(hash ^ code.charCodeAt(index), 0x01000193);
  }

  return (hash >>> 0).toString(16).padStart(8, '0');
}

function getFallbackShareCode(
  url: string,
  payload?: SharePayload,
): string | null {
  if (payload !== undefined) {
    return encodeSharePayload(payload);
  }

  const parsed = new URL(url, 'http://localhost/');
  const code = parsed.searchParams.get('share');

  if (!code || decodeSharePayload(code) === null) {
    return null;
  }

  return decodeURIComponent(code).replace(/ /g, '+');
}

export async function generateShareQrWithFallback(
  url: string,
  payload?: SharePayload,
): Promise<ShareQrResult> {
  const bytes = encodeQrText(url);
  const byteLength = bytes.byteLength;

  if (byteLength <= MAX_QR_BYTE_LENGTH) {
    const errorCorrectionLevel = selectQrLevel(byteLength);
    const dataUrl = await renderQr(bytes, errorCorrectionLevel);

    return {
      ok: true,
      mode: 'single',
      dataUrl,
      byteLength,
      errorCorrectionLevel,
    };
  }

  const overflow = {
    ok: false as const,
    mode: 'overflow-fallback' as const,
    byteLength,
    maxByteLength: MAX_QR_BYTE_LENGTH,
    fallbackUrl: url,
  };

  function linkOnly(reason: string): ShareQrResult {
    return {
      ...overflow,
      fallbackReason:
        `${reason}请复制完整分享链接，或导出 JSON 备份后传输。`,
      parts: [],
    };
  }

  let code: string | null;

  try {
    code = getFallbackShareCode(url, payload);
  } catch (error) {
    console.warn('无法从超长分享链接生成分段数据。', error);
    return linkOnly('分享数据无法安全编码。');
  }

  if (code === null) {
    return linkOnly('链接超出单张二维码容量，且未找到有效分享码。');
  }

  const session = createPartSession(code);
  const prefix = `SEICHI1.${session}.`;

  // 序号和总数均限定在 1 至 8，头部始终具有相同的字节长度。
  const headerLength = new TextEncoder().encode(
    `${prefix}${MAX_QR_PARTS}.${MAX_QR_PARTS}.`,
  ).byteLength;

  const chunkCapacity = MAX_QR_BYTE_LENGTH - headerLength;

  // lz-string 的 URI 字母表全部为 ASCII，每个字符占一个字节。
  const total = Math.max(2, Math.ceil(code.length / chunkCapacity));

  if (total > MAX_QR_PARTS) {
    return linkOnly(
      `分享数据需要 ${total} 张分段二维码，超过 ${MAX_QR_PARTS} 张上限。`,
    );
  }

  const chunkSize = Math.ceil(code.length / total);
  const parts: ShareQrFallbackPart[] = [];

  try {
    for (let index = 1; index <= total; index += 1) {
      const start = (index - 1) * chunkSize;
      const chunk = code.slice(start, start + chunkSize);
      const text = `${prefix}${index}.${total}.${chunk}`;

      if (
        chunk.length === 0 ||
        new TextEncoder().encode(text).byteLength > MAX_QR_BYTE_LENGTH
      ) {
        return linkOnly('分段内容无法在容量限制内完整保存。');
      }

      const dataUrl = await generateShareQrDataUrl(text);

      parts.push({
        index,
        total,
        text,
        dataUrl,
      });
    }
  } catch (error) {
    console.warn('分段二维码生成失败。', error);
    return linkOnly('分段二维码生成失败，完整链接仍可使用。');
  }

  return {
    ...overflow,
    fallbackReason:
      `分享链接共 ${byteLength} 字节，超过单张二维码的容量。` +
      `请按顺序扫描全部 ${total} 张分段二维码，或复制完整链接。`,
    parts,
  };
}
