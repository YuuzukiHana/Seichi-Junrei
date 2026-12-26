import * as React from 'react';
import { isAndroidNativeApp, saveAndroidFile } from '../../utils/nativeBridge';
import { createPortal } from 'react-dom';
import type { DayPlan, DaySpotItem, Season, Spot } from '../../types/travel';
import type { CollectedStamp } from '../../types/stamps';
import { STAMP_DESIGN_CATALOG } from '../../types/stamps';

export interface TravelJournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  activeDay: number;
  dayPlans: DayPlan[];
  poiMap: Record<string, Spot>;
  collectedStamps: Record<string, CollectedStamp>;
}

interface JournalEntry {
  title: string;
  body: string;
  weather: string;
  mood: string;
  moment: string;
  createdOn: string;
  photos: string[];
}

type JournalBook = Record<string, JournalEntry>;

interface RoutePoint {
  item: DaySpotItem;
  spot: Spot | undefined;
  stamp: CollectedStamp | undefined;
}

interface JournalDay {
  key: string;
  season: Season;
  day: number;
  plan: DayPlan | undefined;
  entry: JournalEntry;
  route: RoutePoint[];
}

interface JournalFile {
  file: File;
  text?: string;
}

type StorageIssue = 'quota' | 'unavailable' | 'corrupt' | 'conflict';

interface StorageState {
  entries: JournalBook;
  raw: string | null | undefined;
  dirty: boolean;
  locked: boolean;
  issue: StorageIssue | null;
}

type Tick = (message?: string) => void;

type JournalSheet =
  | { kind: 'files'; files: JournalFile[]; requested: boolean }
  | { kind: 'photo'; key: string; index: number; src: string }
  | { kind: 'restore'; entries: JournalBook; original: string | null | undefined }
  | { kind: 'print'; days: JournalDay[] }
  | {
      kind: 'confirm';
      title: string;
      description: string;
      action: string;
      accept: () => void;
      offerBackup?: boolean;
    };

const STORAGE_KEY = 'seichi-travel-journal-v1';
const STORAGE_LIMIT = 4_800_000;
const TEXT_RESERVE = 150_000;
const MAX_BACKUP_BYTES = 16 * 1024 * 1024;
const MAX_INPUT_BYTES = 32 * 1024 * 1024;
const MAX_PHOTO_CHARS = 160_000;
const SMALL_PHOTO_CHARS = 16_500;
const MAX_TITLE = 96;
const MAX_BODY = 20_000;
const MAX_MOMENT = 300;
const PHOTO_LIMIT = 4;
const JPEG_PREFIX = 'data:image/jpeg;base64,';
const SEASONS: Season[] = ['winter', 'summer'];
const DAYS = Array.from({ length: 30 }, (_, index) => index + 1);
const WEATHER = ['晴', '雪', '海风', '细雨', '蓝调夜景', '多云', '雾'];
const MOODS = ['雀跃', '松弛', '平静', '感动', '想念', '惊喜', '疲倦', '不舍'];

const EMPTY_ENTRY: JournalEntry = {
  title: '',
  body: '',
  weather: '',
  mood: '',
  moment: '',
  createdOn: '',
  photos: [],
};

const ISSUE_TEXT: Record<StorageIssue, string> = {
  quota: '本机存储空间不足。可以先备份日记，再压缩相片或释放浏览器空间。',
  unavailable: '暂时无法访问本机存储。当前编辑仍保留在本页，请先导出 JSON 备份。',
  corrupt: '本机存档未通过完整性检查。原数据已保留，可导出原文件或恢复备份。',
  conflict: '另一窗口已更改这本日记。请先备份当前内容，再选择要保留的版本。',
};

const useDOMEffect =
  typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function validDay(value: number): number {
  return Number.isFinite(value) ? Math.min(30, Math.max(1, Math.floor(value))) : 1;
}

function dayKey(season: Season, day: number): string {
  return `${season}-${pad(day)}`;
}

function seasonName(season: Season): string {
  return season === 'winter' ? '冬季' : '夏季';
}

function seasonTitle(season: Season): string {
  return season === 'winter' ? '冬日巡礼' : '夏日巡礼';
}

function seasonEnglish(season: Season): string {
  return season === 'winter' ? 'WINTER' : 'SUMMER';
}

function localDate(): string {
  const date = new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fileTime(): string {
  const date = new Date();
  return `${localDate()}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function hasEntry(entry: JournalEntry): boolean {
  return Boolean(
    entry.title ||
      entry.body ||
      entry.weather ||
      entry.mood ||
      entry.moment ||
      entry.photos.length,
  );
}

function updateBook(
  book: JournalBook,
  key: string,
  patch: Partial<JournalEntry>,
): JournalBook {
  const previous = book[key] ?? EMPTY_ENTRY;
  const next: JournalEntry = {
    ...previous,
    ...patch,
    createdOn: previous.createdOn || localDate(),
  };
  const result = { ...book };
  if (hasEntry(next)) {
    result[key] = next;
  } else {
    delete result[key];
  }
  return result;
}

function encodeBook(entries: JournalBook): string {
  return JSON.stringify({ version: 1, entries });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function messageOf(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : '操作未能完成，请检查文件和设备可用空间。';
}

function quotaError(error: unknown): boolean {
  if (!isRecord(error)) return false;
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

function validateDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function jpegSize(src: string): { width: number; height: number } {
  if (
    !src.startsWith(JPEG_PREFIX) ||
    src.length > MAX_PHOTO_CHARS ||
    src.length < JPEG_PREFIX.length + 24
  ) {
    throw new Error('相片格式或体积不符合日记存档要求。');
  }

  const encoded = src.slice(JPEG_PREFIX.length);
  if (encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new Error('相片编码不完整。');
  }

  let data: string;
  try {
    data = atob(encoded);
  } catch {
    throw new Error('无法读取相片编码。');
  }

  const byte = (index: number) => data.charCodeAt(index);
  const word = (index: number) => byte(index) * 256 + byte(index + 1);

  if (word(0) !== 0xffd8 || word(data.length - 2) !== 0xffd9) {
    throw new Error('相片文件已损坏。');
  }

  let offset = 2;
  while (offset + 8 < data.length) {
    if (byte(offset) !== 0xff) break;
    while (offset < data.length && byte(offset) === 0xff) offset += 1;

    const marker = byte(offset);
    offset += 1;

    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;

    const length = word(offset);
    if (length < 2 || offset + length > data.length) break;

    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const height = word(offset + 3);
      const width = word(offset + 5);
      if (
        length < 8 ||
        width < 1 ||
        height < 1 ||
        width > 1600 ||
        height > 1600
      ) {
        throw new Error('备份中的相片尺寸不受支持。');
      }
      return { width, height };
    }
    offset += length;
  }

  throw new Error('无法确认相片尺寸。');
}

function readEntryString(
  value: Record<string, unknown>,
  name: string,
  limit: number,
): string {
  const field = value[name];
  if (typeof field !== 'string' || field.length > limit || field.includes('\u0000')) {
    throw new Error(`日记字段 ${name} 格式不正确。`);
  }
  return field;
}

function decodeBook(raw: string): JournalBook {
  if (!raw || raw.length > MAX_BACKUP_BYTES) {
    throw new Error('备份为空或超出可读取的容量。');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error('文件不是有效的 JSON 日记备份。');
  }

  if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.entries)) {
    throw new Error('无法识别日记存档版本。');
  }

  const records = Object.entries(parsed.entries);
  if (records.length > 60) throw new Error('日记记录数量超过 60 天。');

  const entries: JournalBook = {};
  for (const [key, value] of records) {
    if (!/^(winter|summer)-(0[1-9]|[12]\d|30)$/.test(key) || !isRecord(value)) {
      throw new Error('备份中存在无法识别的季节或日期。');
    }

    const weather = readEntryString(value, 'weather', 32);
    const mood = readEntryString(value, 'mood', 32);
    const createdOn = readEntryString(value, 'createdOn', 10);

    if (
      (weather && !WEATHER.includes(weather)) ||
      (mood && !MOODS.includes(mood)) ||
      !validateDate(createdOn)
    ) {
      throw new Error(`${key} 的日期或标签不正确。`);
    }

    if (!Array.isArray(value.photos) || value.photos.length > PHOTO_LIMIT) {
      throw new Error(`${key} 的相片数量不正确。`);
    }

    const photos: string[] = [];
    for (const photo of value.photos as unknown[]) {
      if (typeof photo !== 'string') throw new Error(`${key} 的相片数据不正确。`);
      jpegSize(photo);
      photos.push(photo);
    }

    const entry: JournalEntry = {
      title: readEntryString(value, 'title', MAX_TITLE),
      body: readEntryString(value, 'body', MAX_BODY),
      moment: readEntryString(value, 'moment', MAX_MOMENT),
      weather,
      mood,
      createdOn,
      photos,
    };

    if (hasEntry(entry)) entries[key] = entry;
  }

  if (encodeBook(entries).length > STORAGE_LIMIT) {
    throw new Error('备份超过本日记的安全存储容量，当前存档未变更。');
  }

  return entries;
}

function countPhotos(book: JournalBook): number {
  return Object.values(book).reduce((sum, entry) => sum + entry.photos.length, 0);
}

function useJournalStorage(open: boolean) {
  const [state, setState] = React.useState<StorageState>({
    entries: {},
    raw: undefined,
    dirty: false,
    locked: false,
    issue: null,
  });
  const current = React.useRef(state);
  const timer = React.useRef<number | null>(null);

  const publish = React.useCallback((next: StorageState) => {
    current.current = next;
    setState(next);
  }, []);

  const stopTimer = React.useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const reload = React.useCallback((): boolean => {
    stopTimer();
    let raw: string | null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      publish({ ...current.current, issue: 'unavailable' });
      return false;
    }

    try {
      const entries = raw === null ? {} : decodeBook(raw);
      publish({ entries, raw, dirty: false, locked: false, issue: null });
      return true;
    } catch {
      publish({ ...current.current, raw, locked: true, issue: 'corrupt' });
      return false;
    }
  }, [publish, stopTimer]);

  const write = React.useCallback(
    (
      entries: JournalBook,
      replace = false,
      expectedRaw?: string | null,
    ): StorageIssue | null => {
      stopTimer();
      const before = current.current;
      const fail = (issue: StorageIssue): StorageIssue => {
        publish({ ...before, issue });
        return issue;
      };

      if (before.locked && !replace) return fail('corrupt');

      let external: string | null;
      try {
        external = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        return fail('unavailable');
      }

      if (replace) {
        if (expectedRaw !== undefined && external !== expectedRaw) {
          return fail('conflict');
        }
      } else if (
        external !== before.raw &&
        !(before.raw === undefined && external === null)
      ) {
        return fail('conflict');
      }

      const raw = encodeBook(entries);
      if (raw.length > STORAGE_LIMIT) return fail('quota');

      try {
        window.localStorage.setItem(STORAGE_KEY, raw);
      } catch (error) {
        return fail(quotaError(error) ? 'quota' : 'unavailable');
      }

      publish({ entries, raw, dirty: false, locked: false, issue: null });
      return null;
    },
    [publish, stopTimer],
  );

  const flush = React.useCallback((): StorageIssue | null => {
    stopTimer();
    if (!current.current.dirty) return null;
    return write(current.current.entries);
  }, [stopTimer, write]);

  const edit = React.useCallback(
    (key: string, patch: Partial<JournalEntry>) => {
      const before = current.current;
      const entries = updateBook(before.entries, key, patch);
      publish({ ...before, entries, dirty: true });
      stopTimer();
      timer.current = window.setTimeout(flush, 320);
    },
    [flush, publish, stopTimer],
  );

  useDOMEffect(() => {
    if (!open) return;

    if (current.current.dirty) flush();
    else reload();

    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      if (current.current.dirty) flush();
      else reload();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };

    const onPageHide = () => {
      flush();
    };

    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (flush() && current.current.dirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
      stopTimer();
    };
  }, [open, flush, reload, stopTimer]);

  return { ...state, current, edit, flush, write, reload };
}

type JournalStorage = ReturnType<typeof useJournalStorage>;

function buildDays(
  plans: DayPlan[],
  spots: Record<string, Spot>,
  stamps: Record<string, CollectedStamp>,
  book: JournalBook,
): JournalDay[] {
  const planIndex = new Map<string, DayPlan>();
  const stampIndex = new Map<string, CollectedStamp>();

  for (const plan of plans) {
    if (plan.day >= 1 && plan.day <= 30) {
      planIndex.set(dayKey(plan.season, plan.day), plan);
    }
  }

  for (const stamp of Object.values(stamps)) {
    if (!stamp || !stamp.poiId) continue;
    const key = `${stamp.season}:${stamp.poiId}`;
    const previous = stampIndex.get(key);
    if (!previous || stamp.collectedAt > previous.collectedAt) {
      stampIndex.set(key, stamp);
    }
  }

  const result: JournalDay[] = [];
  for (const season of SEASONS) {
    for (const day of DAYS) {
      const key = dayKey(season, day);
      const plan = planIndex.get(key);
      const route = (plan?.spots ?? []).map((item) => ({
        item,
        spot: Object.prototype.hasOwnProperty.call(spots, item.poiId)
          ? spots[item.poiId]
          : undefined,
        stamp: stampIndex.get(`${season}:${item.poiId}`),
      }));
      result.push({
        key,
        season,
        day,
        plan,
        entry: book[key] ?? EMPTY_ENTRY,
        route,
      });
    }
  }

  return result;
}

function pointName(point: RoutePoint): string {
  return point.spot?.nameZh || point.spot?.nameJa || point.item.poiId;
}

function coordinates(spot: Spot | undefined): string {
  if (
    !spot ||
    !Number.isFinite(spot.lat) ||
    !Number.isFinite(spot.lng) ||
    Math.abs(spot.lat) > 90 ||
    Math.abs(spot.lng) > 180
  ) {
    return '';
  }
  return `${spot.lat.toFixed(6)}, ${spot.lng.toFixed(6)}`;
}

function stampName(stamp: CollectedStamp): string {
  return STAMP_DESIGN_CATALOG[stamp.stampDesignId]?.nameZh || '巡礼纪念朱印';
}

function stampDate(stamp: CollectedStamp): string {
  return stamp.collectedAt.slice(0, 10);
}

function routeLine(point: RoutePoint): string {
  const position = coordinates(point.spot);
  return [
    point.item.timeSlot,
    pointName(point),
    position ? `（${position}）` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function hotelLine(day: JournalDay): string {
  const hotel = day.plan?.hotel;
  if (!hotel) return '';
  return [
    hotel.nameZh || hotel.nameJa,
    hotel.area,
    hotel.isPrivateOnsen ? '私汤住宿' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

function titleOf(day: JournalDay): string {
  return day.entry.title.trim() || day.plan?.title || `${seasonTitle(day.season)} · Day ${pad(day.day)}`;
}

function dateOf(day: JournalDay): string {
  return day.plan?.dateLabel || day.entry.createdOn || `Day ${pad(day.day)}`;
}

function quoteOf(point: RoutePoint): { label: string; text: string } | null {
  const spot = point.spot;
  if (!spot) return null;

  const suzuran = spot.suzuranMeta;
  if (suzuran?.excerptQuote.trim()) {
    const source = ['《铃兰》', suzuran.chapter].filter(Boolean).join(' · ');
    return {
      label: '引《铃兰》',
      text: `${suzuran.excerptQuote.trim()}\n——${source}`,
    };
  }

  const sourceText = [spot.animeScene, point.item.highlight]
    .filter(Boolean)
    .join('\n');
  const match = /「([^「」\r\n]{2,500})」|“([^“”\r\n]{2,500})”|『([^『』\r\n]{2,500})』/.exec(
    sourceText,
  );
  const quote = match?.[1] || match?.[2] || match?.[3];

  if (quote && spot.works.length > 0) {
    const singleWork = spot.works.length === 1 ? spot.works[0] : undefined;
    const source = singleWork
      ? `《${singleWork.titleZh}》· ${spot.nameZh}`
      : `${spot.nameZh} · 作品取景资料`;
    return {
      label: '插入作品引语',
      text: `“${quote}”\n——${source}`,
    };
  }

  if (spot.animeScene.trim()) {
    const works = spot.works.map((work) => `《${work.titleZh}》`).join('、');
    return {
      label: '插入取景描述',
      text: `${works ? `${works} · ` : ''}${spot.nameZh}\n${spot.animeScene.trim()}`,
    };
  }

  return null;
}

function dayStats(days: JournalDay[]) {
  const places = new Set<string>();
  const stamps = new Set<string>();
  let written = 0;
  let photos = 0;
  let planned = 0;

  for (const day of days) {
    written += hasEntry(day.entry) ? 1 : 0;
    photos += day.entry.photos.length;
    if (day.plan) planned += 1;

    for (const point of day.route) {
      const key = `${day.season}:${point.item.poiId}`;
      places.add(key);
      if (point.stamp) stamps.add(key);
    }
  }

  return {
    written,
    photos,
    planned,
    places: places.size,
    stamps: stamps.size,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (image.naturalWidth && image.naturalHeight) resolve(image);
      else reject(new Error('相片尺寸无效。'));
    };
    image.onerror = () => reject(new Error('设备无法解码这张相片，请尝试 JPEG 或 PNG 文件。'));
    image.src = src;
  });
}

function readBlob(blob: Blob, asText: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onabort = () => reject(new Error('文件读取已取消。'));
    reader.onerror = () => reject(new Error('无法读取所选文件。'));
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('文件内容无法识别。'));
    };
    if (asText) reader.readAsText(blob, 'utf-8');
    else reader.readAsDataURL(blob);
  });
}

async function fileImage(file: File): Promise<HTMLImageElement> {
  if (file.size <= 0 || file.size > MAX_INPUT_BYTES) {
    throw new Error('单张相片需小于 32 MB。');
  }
  const mime = file.type.toLowerCase();
  const allowedMime = /^image\/(jpeg|jpg|pjpeg|png|webp|avif|heic|heif|bmp|gif)$/;
  const allowedName = /\.(jpe?g|png|webp|avif|heic|heif|bmp|gif)$/i;
  if (mime ? !allowedMime.test(mime) : !allowedName.test(file.name)) {
    throw new Error('请选择手机相册里的实拍图片。');
  }

  if (typeof URL.createObjectURL === 'function') {
    const url = URL.createObjectURL(file);
    try {
      return await loadImage(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return loadImage(await readBlob(file, false));
}

async function compressPhoto(
  source: File | string,
  target: number,
): Promise<string> {
  if (target < 3500) throw new Error('剩余空间不足以保存新相片。');

  const image = typeof source === 'string' ? await loadImage(source) : await fileImage(source);
  const canvas = document.createElement('canvas');

  try {
    const width = image.naturalWidth;
    const height = image.naturalHeight;

    if (width * height > 90_000_000) {
      throw new Error('原图尺寸过大，请从相册选择尺寸较小的版本。');
    }

    const limit = Math.min(MAX_PHOTO_CHARS, target);
    let scale = Math.min(1, (limit <= 25_000 ? 800 : 1440) / Math.max(width, height));
    let quality = limit <= 25_000 ? 0.76 : 0.85;

    for (let attempt = 0; attempt < 12; attempt += 1) {
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));

      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('设备无法初始化相片画布。');

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const result = canvas.toDataURL('image/jpeg', quality);
      if (!result.startsWith(JPEG_PREFIX)) {
        throw new Error('设备未能完成 JPEG 编码。');
      }

      if (result.length <= limit) {
        jpegSize(result);
        return result;
      }

      const ratio = Math.sqrt(limit / result.length);
      scale *= Math.max(0.42, Math.min(0.87, ratio * 0.95));
      quality = Math.max(0.52, quality - 0.045);
    }

    throw new Error('相片压缩后仍超出可用空间。');
  } finally {
    canvas.width = 1;
    canvas.height = 1;
    image.removeAttribute('src');
  }
}

async function validatePhotos(book: JournalBook, tick: Tick): Promise<void> {
  const total = countPhotos(book);
  let finished = 0;
  for (const entry of Object.values(book)) {
    for (const photo of entry.photos) {
      tick(`正在检查相片 ${finished + 1} / ${total}`);
      const dimensions = jpegSize(photo);
      const image = await loadImage(photo);
      if (
        image.naturalWidth !== dimensions.width ||
        image.naturalHeight !== dimensions.height
      ) {
        image.removeAttribute('src');
        throw new Error('备份相片的尺寸信息与实际内容不符。');
      }
      image.removeAttribute('src');
      finished += 1;
      tick();
    }
  }
}

function escapeMarkdown(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/([\\`*_\[\]{}()#!|~])/g, '\\$1')
    .replace(/^(\s*)([-+])(?=\s)/gm, '$1\\$2')
    .replace(/^(\s*)(\d+)\.(?=\s)/gm, '$1$2\\.')
    .replace(/\n/g, '  \n');
}

function markdownJournal(days: JournalDay[], includePhotos: boolean): string {
  const lines: string[] = [];
  const definitions: string[] = [];
  const seasons = SEASONS.filter((season) => days.some((day) => day.season === season));
  const entire = dayStats(days);

  if (seasons.length > 1) {
    lines.push(
      '# 冬与夏 · 日本巡礼日记',
      '',
      `**${days.length} 天** · 已写 ${entire.written} 篇 · 相片 ${entire.photos} 张 · 朱印 ${entire.stamps} 枚`,
      '',
      '---',
      '',
    );
  }

  for (const season of seasons) {
    const volume = days.filter((day) => day.season === season);
    const stats = dayStats(volume);
    const first = volume[0];
    const last = volume[volume.length - 1];
    if (!first || !last) continue;

    lines.push(
      `# ${seasonTitle(season)} · 旅行手账`,
      '',
      `> ${seasonEnglish(season)} TRAVEL JOURNAL`,
      `>`,
      `> Day ${pad(first.day)} — Day ${pad(last.day)} · 共 ${volume.length} 天`,
      `>`,
      `> 已写 ${stats.written} 篇 · 相片 ${stats.photos} 张 · 巡礼地点 ${stats.places} 处 · 已盖朱印 ${stats.stamps} 枚`,
      '',
    );

    if (first.plan?.dateLabel || last.plan?.dateLabel) {
      lines.push(
        `**行程日期**　${escapeMarkdown(
          [first.plan?.dateLabel, last.plan?.dateLabel]
            .filter((value, index, all) => value && all.indexOf(value) === index)
            .join(' — '),
        )}`,
        '',
      );
    }

    const cities = Array.from(
      new Set(volume.map((day) => day.plan?.baseCity).filter((city): city is string => Boolean(city))),
    );

    if (cities.length) {
      lines.push(`**沿途城市**　${cities.map(escapeMarkdown).join(' → ')}`, '');
    }

    if (stats.planned < volume.length) {
      lines.push(`本卷已关联 ${stats.planned} 天行程。尚未载入的行程保留原有日记内容。`, '');
    }

    lines.push('---', '');

    for (const day of volume) {
      const { entry, plan, route } = day;
      const stampStats = dayStats([day]);
      lines.push(`## Day ${pad(day.day)} · ${escapeMarkdown(titleOf(day))}`, '');

      const details = [
        plan?.dateLabel ? `**日期**　${escapeMarkdown(plan.dateLabel)}` : '',
        plan?.baseCity ? `**驻地**　${escapeMarkdown(plan.baseCity)}` : '',
        entry.weather ? `**天气**　${escapeMarkdown(entry.weather)}` : '',
        entry.mood ? `**心情**　${escapeMarkdown(entry.mood)}` : '',
        entry.createdOn ? `**记录于**　${entry.createdOn}` : '',
      ].filter(Boolean);

      if (details.length) lines.push(details.join('  \n'), '');

      if (entry.title.trim() && plan?.title && entry.title.trim() !== plan.title) {
        lines.push(`**今日行程**　${escapeMarkdown(plan.title)}`, '');
      }

      if (!entry.weather && plan?.weatherSeasonalNote) {
        lines.push(`**季节天气提示**　${escapeMarkdown(plan.weatherSeasonalNote)}`, '');
      }

      if (entry.moment.trim()) {
        lines.push(
          '> **今日最佳瞬间**',
          '>',
          ...entry.moment.split(/\r?\n/).map((line) => `> ${escapeMarkdown(line)}`),
          '',
        );
      }

      if (entry.body.trim()) {
        lines.push('### 旅途随笔', '', escapeMarkdown(entry.body), '');
      }

      if (entry.photos.length && includePhotos) {
        lines.push('### 胶片相册', '');
        entry.photos.forEach((photo, index) => {
          const id = `photo-${day.key}-${index + 1}`;
          const label = `${seasonName(season)} Day ${pad(day.day)} · 相片 ${pad(index + 1)}`;
          lines.push(`![${label}][${id}]`, '');
          definitions.push(`[${id}]: <${photo}>`);
        });
      } else if (entry.photos.length) {
        lines.push(`**随行相片**　${entry.photos.length} 张`, '');
      }

      if (route.length) {
        lines.push('### 今日路线', '');
        route.forEach((point, index) => {
          const position = coordinates(point.spot);
          const name = escapeMarkdown(pointName(point));
          const time = escapeMarkdown(point.item.timeSlot);
          const location = [point.spot?.prefecture, point.spot?.city]
            .filter(Boolean)
            .join(' · ');
          const detailsList = [
            location ? escapeMarkdown(location) : '',
            position ? `\`${position}\`` : '',
            point.item.stayMinutes > 0 ? `停留 ${point.item.stayMinutes} 分钟` : '',
          ].filter(Boolean);

          lines.push(
            `${index + 1}. **${time}${time ? ' · ' : ''}${name}**${point.stamp ? '　✓ 已盖印' : ''}`,
          );
          if (detailsList.length) lines.push(`   - ${detailsList.join(' · ')}`);
          if (point.item.highlight) {
            lines.push(`   - ${escapeMarkdown(point.item.highlight)}`);
          }
          if (point.item.customNote) {
            lines.push(`   - 行程笔记　${escapeMarkdown(point.item.customNote)}`);
          }
        });
        lines.push('');
      } else if (!plan) {
        lines.push('当日行程尚未载入。', '');
      }

      if (plan?.hotel) {
        lines.push('### 今夜入住', '', escapeMarkdown(hotelLine(day)), '');
        if (plan.hotel.nameJa && plan.hotel.nameJa !== plan.hotel.nameZh) {
          lines.push(escapeMarkdown(plan.hotel.nameJa), '');
        }
      }

      lines.push(
        `### 朱印手帖 · ${stampStats.stamps} / ${stampStats.places}`,
        '',
      );

      const printedStamps = new Set<string>();
      for (const point of route) {
        const stamp = point.stamp;
        if (!stamp || printedStamps.has(stamp.poiId)) continue;
        printedStamps.add(stamp.poiId);
        lines.push(
          `- **${escapeMarkdown(stampName(stamp))}** · ${escapeMarkdown(pointName(point))} · ${escapeMarkdown(stampDate(stamp))}`,
        );
        if (stamp.weatherTag) {
          lines.push(`  - 天气　${escapeMarkdown(stamp.weatherTag)}`);
        }
        if (stamp.diaryNote) {
          lines.push(`  - ${escapeMarkdown(stamp.diaryNote)}`);
        }
      }

      lines.push('', '---', '');
    }
  }

  if (definitions.length) lines.push(...definitions, '');
  return lines.join('\n');
}

function textFile(name: string, text: string, type: string): JournalFile {
  return { file: new File([text], name, { type }), text };
}

function downloadFile(file: File): void {
  if (typeof URL.createObjectURL !== 'function') {
    throw new Error('当前环境未提供文件下载接口。');
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

interface NativeFileSystem {
  writeFile: (options: {
    path: string;
    data: string;
    directory: 'CACHE' | 'DOCUMENTS';
    recursive: boolean;
  }) => Promise<{ uri: string }>;
}

interface NativeShare {
  share: (options: { title: string; files: string[] }) => Promise<unknown>;
}

interface NativeBridge {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    Filesystem?: NativeFileSystem;
    Share?: NativeShare;
  };
}

interface ShareNavigator {
  share?: (data: { title: string; files: File[] }) => Promise<void>;
  canShare?: (data: { files: File[] }) => boolean;
}

function nativePlugins(): NativeBridge['Plugins'] {
  const bridge = (window as Window & { Capacitor?: NativeBridge }).Capacitor;
  if (!bridge) return undefined;
  try {
    if (bridge.isNativePlatform && !bridge.isNativePlatform()) return undefined;
    if (!bridge.isNativePlatform && bridge.getPlatform?.() === 'web') return undefined;
    return bridge.Plugins;
  } catch {
    return undefined;
  }
}

async function saveNative(
  file: File,
  filesystem: NativeFileSystem,
  directory: 'CACHE' | 'DOCUMENTS',
): Promise<string> {
  const dataURL = await readBlob(file, false);
  const comma = dataURL.indexOf(',');
  if (comma < 0) throw new Error('无法准备本机文件数据。');
  const path = `TravelJournal/${Date.now()}-${file.name}`;
  const result = await filesystem.writeFile({
    path,
    data: dataURL.slice(comma + 1),
    directory,
    recursive: true,
  });
  return result.uri;
}

function readableSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(2)} MB`
    : `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
}

function shareSupported(files: File[]): boolean {
  const api = navigator as unknown as ShareNavigator;
  if (!api.share) return false;
  try {
    return api.canShare ? api.canShare({ files }) : true;
  } catch {
    return false;
  }
}

async function shareFiles(files: File[]): Promise<void> {
  const api = navigator as unknown as ShareNavigator;
  if (api.share && shareSupported(files)) {
    await api.share({ title: '我的巡礼日记', files });
    return;
  }

  const plugins = nativePlugins();
  if (plugins?.Filesystem && plugins.Share) {
    const uris: string[] = [];
    for (const file of files) {
      uris.push(await saveNative(file, plugins.Filesystem, 'CACHE'));
    }
    await plugins.Share.share({ title: '我的巡礼日记', files: uris });
    return;
  }

  throw new Error('当前设备未开放文件分享，请先保存文件。');
}

const CANVAS_WIDTH = 560;
const PAPER_HEIGHT = 792;
const CONTENT_LEFT = 42;
const CONTENT_WIDTH = CANVAS_WIDTH - CONTENT_LEFT * 2;
const PAGE_TOP = 54;
const PAGE_BOTTOM = 48;
const SCREEN_HEIGHT_LIMIT = 4080;
const FONT_SANS = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const FONT_SERIF = '"Songti SC","Noto Serif CJK SC","SimSun",serif';

type DrawContext = CanvasRenderingContext2D;

interface DrawingBand {
  height: number;
  keepNext: boolean;
  draw: (context: DrawContext, y: number) => void | Promise<void>;
}

interface DrawingPage {
  season: Season;
  start: number;
  end: number;
  bands: DrawingBand[];
  used: number;
}

interface InkPalette {
  paper: string;
  text: string;
  muted: string;
  accent: string;
  soft: string;
  line: string;
  seal: string;
  film: string;
}

function inkPalette(season: Season): InkPalette {
  return season === 'winter'
    ? {
        paper: '#f5f6f3',
        text: '#203544',
        muted: '#526c7b',
        accent: '#315e79',
        soft: '#e4edf0',
        line: '#bacbd1',
        seal: '#ad443e',
        film: '#20343e',
      }
    : {
        paper: '#f8f6eb',
        text: '#203c36',
        muted: '#4c6c60',
        accent: '#236856',
        soft: '#e1eee2',
        line: '#bacfc1',
        seal: '#ac463b',
        film: '#183b34',
      };
}

function canvasText(
  context: DrawContext,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  options: {
    serif?: boolean;
    bold?: boolean;
    align?: CanvasTextAlign;
    maxWidth?: number;
  } = {},
): void {
  context.save();
  context.fillStyle = color;
  context.textAlign = options.align ?? 'left';
  context.textBaseline = 'middle';
  context.font = `${options.bold ? '700' : '400'} ${size}px ${
    options.serif ? FONT_SERIF : FONT_SANS
  }`;
  if (options.maxWidth !== undefined) {
    context.fillText(text, x, y, options.maxWidth);
  } else {
    context.fillText(text, x, y);
  }
  context.restore();
}

function canvasLine(
  context: DrawContext,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  dashed = false,
): void {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = 0.8;
  if (dashed) context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
  context.restore();
}

interface GraphemeSegmenter {
  segment: (value: string) => Iterable<{ segment: string }>;
}

function createSegmenter(): GraphemeSegmenter | null {
  if (typeof Intl === 'undefined') return null;
  const constructor = (
    Intl as unknown as {
      Segmenter?: new (
        locale: string,
        options: { granularity: 'grapheme' },
      ) => GraphemeSegmenter;
    }
  ).Segmenter;

  try {
    return constructor ? new constructor('zh-CN', { granularity: 'grapheme' }) : null;
  } catch {
    return null;
  }
}

const graphemeSegmenter = createSegmenter();

function wrapText(
  context: DrawContext,
  text: string,
  width: number,
  size: number,
  serif: boolean,
  bold: boolean,
): string[] {
  context.font = `${bold ? '700' : '400'} ${size}px ${serif ? FONT_SERIF : FONT_SANS}`;
  const lines: string[] = [];

  for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (!paragraph) {
      lines.push('');
      continue;
    }

    const characters = graphemeSegmenter
      ? Array.from(graphemeSegmenter.segment(paragraph), (piece) => piece.segment)
      : Array.from(paragraph);

    let line = '';
    for (const character of characters) {
      const append = line + character;
      if (!line || context.measureText(append).width <= width) {
        line = append;
        continue;
      }

      if (
        /^[，。！？、：；）》】」』…,.!?)]$/.test(character) &&
        context.measureText(append).width <= width + size
      ) {
        lines.push(append);
        line = '';
        continue;
      }

      const space = line.lastIndexOf(' ');
      if (space > line.length * 0.55 && /^[A-Za-z0-9]/.test(character)) {
        lines.push(line.slice(0, space));
        line = line.slice(space + 1) + character;
      } else {
        lines.push(line);
        line = character;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function drawPostmark(context: DrawContext, day: JournalDay, x: number, y: number): void {
  const ink = inkPalette(day.season);
  context.save();
  context.translate(x, y);
  context.rotate(-0.15);
  context.strokeStyle = ink.seal;
  context.lineWidth = 1.6;

  for (const radius of [41, 36]) {
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
  }

  canvasLine(context, -31, -10, 31, -10, ink.seal);
  canvasLine(context, -31, 12, 31, 12, ink.seal);

  canvasText(context, '巡  礼', 0, -21, 10, ink.seal, { align: 'center', bold: true });
  canvasText(context, `DAY ${pad(day.day)}`, 0, 1, 13, ink.seal, {
    align: 'center',
    bold: true,
  });
  canvasText(context, dateOf(day), 0, 23, 8, ink.seal, {
    align: 'center',
    maxWidth: 54,
  });

  context.restore();
}

function makeBands(day: JournalDay, meter: DrawContext): DrawingBand[] {
  const bands: DrawingBand[] = [];
  const ink = inkPalette(day.season);
  const left = CONTENT_LEFT;
  const width = CONTENT_WIDTH;
  const entry = day.entry;

  const add = (
    height: number,
    draw: DrawingBand['draw'],
    keepNext = false,
  ) => {
    bands.push({ height, draw, keepNext });
  };

  const gap = (height: number) => {
    add(height, () => undefined);
  };

  const text = (
    value: string,
    options: {
      size?: number;
      lineHeight?: number;
      color?: string;
      serif?: boolean;
      bold?: boolean;
      indent?: number;
      quote?: boolean;
      keepNext?: boolean;
    } = {},
  ) => {
    if (!value) return;
    const size = options.size ?? 16;
    const lineHeight = options.lineHeight ?? 29;
    const indent = options.indent ?? 0;
    const available = width - indent - (options.quote ? 18 : 0);
    const lines = wrapText(
      meter,
      value,
      available - 2,
      size,
      options.serif ?? false,
      options.bold ?? false,
    );

    lines.forEach((line, index) => {
      add(
        line ? lineHeight : Math.ceil(lineHeight * 0.65),
        (context, y) => {
          if (options.quote) {
            context.fillStyle = ink.soft;
            context.fillRect(left, y, width, lineHeight);
            context.fillStyle = ink.accent;
            context.fillRect(left, y, 3, lineHeight);
          }

          if (line) {
            canvasText(
              context,
              line,
              left + indent,
              y + lineHeight / 2,
              size,
              options.color ?? ink.text,
              {
                serif: options.serif ?? false,
                bold: options.bold ?? false,
                maxWidth: available,
              },
            );
          }
        },
        (options.keepNext ?? false) && index === lines.length - 1,
      );
    });
  };

  const heading = (label: string) => {
    add(
      37,
      (context, y) => {
        canvasText(context, label, left, y + 19, 11, ink.accent, {
          bold: true,
          maxWidth: width - 16,
        });
        canvasLine(context, left, y + 33, left + width, y + 33, ink.line);
      },
      true,
    );
  };

  add(
    111,
    (context, y) => {
      context.fillStyle = ink.soft;
      context.fillRect(left, y + 3, width, 102);
      context.fillStyle = ink.accent;
      context.fillRect(left, y + 3, 5, 102);

      canvasText(context, `${seasonEnglish(day.season)}  /  JAPAN`, left + 17, y + 24, 10, ink.accent, {
        bold: true,
      });
      canvasText(context, `Day ${pad(day.day)}`, left + 15, y + 58, 39, ink.text, {
        serif: true,
        bold: true,
      });
      canvasText(
        context,
        [day.plan?.baseCity, dateOf(day)].filter(Boolean).join('   /   '),
        left + 18,
        y + 87,
        12,
        ink.muted,
        { maxWidth: width - 132 },
      );
      drawPostmark(context, day, left + width - 57, y + 54);
    },
    true,
  );

  gap(6);
  text(titleOf(day), {
    size: 25,
    lineHeight: 37,
    serif: true,
    bold: true,
    keepNext: true,
  });

  if (entry.title.trim() && day.plan?.title && day.plan.title !== entry.title.trim()) {
    text(day.plan.title, { size: 13, lineHeight: 23, color: ink.muted });
  }

  const meta = [
    entry.weather && `天气 / ${entry.weather}`,
    entry.mood && `心情 / ${entry.mood}`,
    day.route.length > 0 && `${day.route.length} 站`,
    `${dayStats([day]).stamps} 枚朱印`,
  ]
    .filter(Boolean)
    .join('   ·   ');

  text(meta, { size: 12, lineHeight: 26, color: ink.accent, bold: true });
  gap(9);

  if (entry.moment.trim()) {
    heading('01   /   今日最佳瞬间');
    text(entry.moment, {
      size: 18,
      lineHeight: 33,
      color: ink.accent,
      serif: true,
      bold: true,
      indent: 15,
      quote: true,
    });
    gap(12);
  }

  if (entry.body.trim()) {
    heading('NOTES   /   旅途随笔');
    gap(5);
    text(entry.body, { size: 17, lineHeight: 31, serif: true });
    gap(14);
  }

  if (entry.photos.length) {
    heading(`FILM   /   随行相片   ${pad(entry.photos.length)}`);
    const groups: string[][] = [];
    const photos = entry.photos;
    let cursor = 0;

    if (photos.length % 2 === 1 && photos[0]) {
      groups.push([photos[0]]);
      cursor = 1;
    }

    while (cursor < photos.length) {
      groups.push(photos.slice(cursor, cursor + 2));
      cursor += 2;
    }

    let photoNumber = 1;
    for (const group of groups) {
      const cellWidth = group.length === 1 ? width : (width - 10) / 2;
      const sizes = group.map(jpegSize);
      const idealHeight = Math.max(
        ...sizes.map((size) => (cellWidth * size.height) / size.width),
      );
      const imageHeight = Math.round(
        Math.min(group.length === 1 ? 470 : 320, Math.max(150, idealHeight)),
      );
      const start = photoNumber;
      photoNumber += group.length;

      add(imageHeight + 37, async (context, y) => {
        for (let index = 0; index < group.length; index += 1) {
          const src = group[index];
          if (!src) continue;

          const x = left + index * (cellWidth + 10);
          const image = await loadImage(src);
          const ratio = Math.min(
            (cellWidth - 8) / image.naturalWidth,
            (imageHeight - 8) / image.naturalHeight,
          );
          const imageWidth = image.naturalWidth * ratio;
          const drawnHeight = image.naturalHeight * ratio;

          context.fillStyle = ink.film;
          context.fillRect(x, y + 5, cellWidth, imageHeight);
          context.drawImage(
            image,
            x + (cellWidth - imageWidth) / 2,
            y + 5 + (imageHeight - drawnHeight) / 2,
            imageWidth,
            drawnHeight,
          );
          image.removeAttribute('src');

          canvasText(context, `FRAME  ${pad(start + index)}`, x, y + imageHeight + 19, 9, ink.muted, {
            bold: true,
          });
          canvasText(context, dateOf(day), x + cellWidth, y + imageHeight + 19, 9, ink.muted, {
            align: 'right',
            maxWidth: cellWidth - 72,
          });
        }
      });
    }
    gap(6);
  }

  if (day.route.length) {
    heading(`ROUTE   /   今日路线   ·   ${day.route.length} 站`);

    day.route.forEach((point, index) => {
      const label = `${pad(index + 1)}   ${point.item.timeSlot}   ${pointName(point)}`;
      text(label, {
        size: 15,
        lineHeight: 27,
        bold: true,
        keepNext: true,
      });

      const location = [
        point.spot?.city,
        coordinates(point.spot),
        point.item.stayMinutes > 0 ? `${point.item.stayMinutes} min` : '',
      ]
        .filter(Boolean)
        .join('   ·   ');

      if (location) {
        text(location, { size: 12, lineHeight: 22, color: ink.muted, indent: 22 });
      }

      if (point.stamp) {
        text(`印   ${stampName(point.stamp)}   ${stampDate(point.stamp)}`, {
          size: 12,
          lineHeight: 23,
          color: ink.seal,
          bold: true,
          indent: 22,
        });
      }

      add(12, (context, y) => {
        canvasLine(context, left + 22, y + 4, left + width, y + 4, ink.line, true);
      });
    });
  }

  if (hotelLine(day)) {
    heading('STAY   /   今夜入住');
    text(hotelLine(day), { size: 15, lineHeight: 27, bold: true });
  }

  add(43, (context, y) => {
    canvasLine(context, left, y + 12, left + width, y + 12, ink.line);
    canvasText(
      context,
      `DAY ${pad(day.day)}  /  ${seasonEnglish(day.season)}  ·  ${seasonTitle(day.season)}`,
      left,
      y + 28,
      10,
      ink.muted,
      { bold: true },
    );
    const label = entry.createdOn ? `记录于 ${entry.createdOn}` : dateOf(day);
    canvasText(context, label, left + width, y + 28, 10, ink.muted, {
      align: 'right',
      maxWidth: 196,
    });
  });

  return bands;
}

function paginateDrawings(
  days: JournalDay[],
  maxHeight: number,
  paper: boolean,
): DrawingPage[] {
  const measure = document.createElement('canvas');
  const context = measure.getContext('2d');
  if (!context) throw new Error('无法初始化文字排版画布。');

  const capacity = maxHeight - PAGE_TOP - PAGE_BOTTOM;
  const pages: DrawingPage[] = [];

  const startPage = (day: JournalDay): DrawingPage => {
    const page: DrawingPage = {
      season: day.season,
      start: day.day,
      end: day.day,
      bands: [],
      used: 0,
    };
    pages.push(page);
    return page;
  };

  for (const day of days) {
    const bands = makeBands(day, context);
    const totalHeight = bands.reduce((sum, band) => sum + band.height, 0);
    let page = pages[pages.length - 1];

    if (
      !page ||
      paper ||
      page.season !== day.season ||
      (page.used > 0 && page.used + totalHeight > capacity)
    ) {
      page = startPage(day);
    }

    for (let index = 0; index < bands.length; index += 1) {
      const band = bands[index];
      if (!band) continue;

      const next = bands[index + 1];
      const requested = band.height + (band.keepNext && next ? next.height : 0);
      if (page.used > 0 && page.used + requested > capacity) {
        page = startPage(day);
      }

      if (band.height > capacity) throw new Error('单个排版区块超出设备画布容量。');
      page.bands.push(band);
      page.used += band.height;
      page.end = day.day;
    }
  }

  measure.width = 1;
  measure.height = 1;
  return pages;
}

function paintPageBackground(
  context: DrawContext,
  page: DrawingPage,
  height: number,
  index: number,
  total: number,
  paper: boolean,
): void {
  const palette = inkPalette(page.season);
  context.fillStyle = paper ? '#ffffff' : palette.paper;
  context.fillRect(0, 0, CANVAS_WIDTH, height);

  if (!paper) {
    context.fillStyle = palette.film;
    context.fillRect(0, 0, 21, height);
    context.fillRect(CANVAS_WIDTH - 21, 0, 21, height);

    for (let y = 10; y < height - 10; y += 24) {
      context.fillStyle = '#e3e7da';
      context.fillRect(5, y, 11, 13);
      context.fillRect(CANVAS_WIDTH - 16, y, 11, 13);
    }

    context.fillStyle = palette.line;
    for (let y = 6; y < height; y += 6) {
      context.fillRect(28, y, 0.6, 1.2);
      context.fillRect(CANVAS_WIDTH - 29, y, 0.6, 1.2);
    }
  }

  const range = page.start === page.end
    ? `DAY ${pad(page.start)}`
    : `DAY ${pad(page.start)} — ${pad(page.end)}`;

  canvasText(context, `SEICHI   /   ${seasonEnglish(page.season)} TRAVEL JOURNAL`, CONTENT_LEFT, 25, 10, palette.accent, {
    bold: true,
  });
  canvasText(context, range, CANVAS_WIDTH - CONTENT_LEFT, 25, 10, palette.muted, {
    align: 'right',
    bold: true,
  });
  canvasLine(context, CONTENT_LEFT, 41, CANVAS_WIDTH - CONTENT_LEFT, 41, palette.line);

  canvasLine(
    context,
    CONTENT_LEFT,
    height - 37,
    CANVAS_WIDTH - CONTENT_LEFT,
    height - 37,
    palette.line,
  );
  canvasText(context, '旅 の 記 録    /    巡 礼 日 记', CONTENT_LEFT, height - 21, 10, palette.muted);
  canvasText(
    context,
    `${pad(index + 1)}   /   ${pad(total)}`,
    CANVAS_WIDTH - CONTENT_LEFT,
    height - 21,
    10,
    palette.accent,
    { align: 'right', bold: true },
  );
}

class JournalCanvasError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JournalCanvasError';
  }
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  type: 'image/jpeg' | 'image/png',
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const quality = type === 'image/jpeg' ? 0.93 : undefined;

    const fallback = () => {
      try {
        const url = canvas.toDataURL(type, quality);
        const comma = url.indexOf(',');
        if (!url.startsWith(`data:${type}`) || comma < 0) {
          throw new JournalCanvasError('设备未能编码画布。');
        }
        const binary = atob(url.slice(comma + 1));
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index += 1) {
          bytes[index] = binary.charCodeAt(index);
        }
        resolve(new Blob([bytes.buffer], { type }));
      } catch {
        reject(new JournalCanvasError('画布超过设备可用内存。'));
      }
    };

    if (typeof canvas.toBlob !== 'function') {
      fallback();
      return;
    }

    try {
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size > 0 && blob.type === type) resolve(blob);
          else fallback();
        },
        type,
        quality,
      );
    } catch {
      fallback();
    }
  });
}

async function renderDrawingPage(
  page: DrawingPage,
  index: number,
  total: number,
  paper: boolean,
  tick: Tick,
): Promise<Blob> {
  const height = paper ? PAPER_HEIGHT : Math.ceil(PAGE_TOP + page.used + PAGE_BOTTOM);
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH * 2;
  canvas.height = height * 2;

  try {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new JournalCanvasError('设备无法建立高清画布。');

    try {
      context.fillStyle = '#d93428';
      context.fillRect(canvas.width - 1, canvas.height - 1, 1, 1);
      const pixel = context.getImageData(canvas.width - 1, canvas.height - 1, 1, 1);
      if ((pixel.data[0] ?? 0) < 150) throw new Error('canvas');
    } catch {
      throw new JournalCanvasError('设备画布尺寸受限。');
    }

    context.scale(2, 2);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    paintPageBackground(context, page, height, index, total, paper);

    let y = PAGE_TOP;
    let bandNumber = 0;

    for (const band of page.bands) {
      tick();
      await band.draw(context, y);
      y += band.height;
      bandNumber += 1;

      if (bandNumber % 65 === 0) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
        tick();
      }
    }

    return await encodeCanvas(canvas, paper ? 'image/jpeg' : 'image/png');
  } finally {
    canvas.width = 1;
    canvas.height = 1;
  }
}

function pdfFromImages(images: Blob[]): Blob {
  if (!images.length) throw new Error('没有可装订的页面。');

  const parts: BlobPart[] = [];
  const offsets: number[] = [0];
  let offset = 0;

  const append = (part: string | Blob) => {
    parts.push(part);
    offset += typeof part === 'string' ? part.length : part.size;
  };
  const begin = (id: number) => {
    offsets[id] = offset;
    append(`${id} 0 obj\n`);
  };

  append('%PDF-1.4\n');
  append(new Blob([new Uint8Array([37, 226, 227, 207, 211, 10]).buffer]));

  begin(1);
  append('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  begin(2);
  const children = images.map((_, index) => `${3 + index * 3} 0 R`).join(' ');
  append(`<< /Type /Pages /Count ${images.length} /Kids [${children}] >>\nendobj\n`);

  images.forEach((image, index) => {
    const pageId = 3 + index * 3;
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    const drawing = 'q\n595.28 0 0 841.89 0 0 cm\n/Sheet Do\nQ\n';

    begin(pageId);
    append(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Sheet ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );

    begin(imageId);
    append(
      `<< /Type /XObject /Subtype /Image /Width ${CANVAS_WIDTH * 2} /Height ${PAPER_HEIGHT * 2} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>\nstream\n`,
    );
    append(image);
    append('\nendstream\nendobj\n');

    begin(contentId);
    append(`<< /Length ${drawing.length} >>\nstream\n`);
    append(drawing);
    append('endstream\nendobj\n');
  });

  const xref = offset;
  append(`xref\n0 ${offsets.length}\n`);
  append('0000000000 65535 f \n');

  for (let index = 1; index < offsets.length; index += 1) {
    const position = offsets[index];
    if (position === undefined) throw new Error('PDF 页面索引不完整。');
    append(`${String(position).padStart(10, '0')} 00000 n \n`);
  }

  append(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );

  return new Blob(parts, { type: 'application/pdf' });
}

function exportName(days: JournalDay[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return '巡礼日记';

  const volume = first.season === last.season ? seasonTitle(first.season) : '冬夏巡礼';
  const range = days.length === 1
    ? `Day${pad(first.day)}`
    : days.length === 30 && first.season === last.season
      ? '全30天'
      : `精选${days.length}天`;

  return `${volume}-${range}`;
}

async function makeDrawingFiles(
  days: JournalDay[],
  paper: boolean,
  tick: Tick,
  maximum = SCREEN_HEIGHT_LIMIT,
): Promise<JournalFile[]> {
  if (!days.length) throw new Error('请先选择要导出的日期。');

  tick('正在计算文字与相片的排版…');
  await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  tick();

  const pages = paginateDrawings(days, paper ? PAPER_HEIGHT : maximum, paper);
  const images: Blob[] = [];
  const name = exportName(days);

  try {
    for (let index = 0; index < pages.length; index += 1) {
      const page = pages[index];
      if (!page) continue;
      tick(`正在绘制${paper ? '手账页' : '高清长图'} ${index + 1} / ${pages.length}`);
      const blob = await renderDrawingPage(page, index, pages.length, paper, tick);
      tick();
      images.push(blob);
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }
  } catch (error) {
    if (error instanceof JournalCanvasError && !paper && maximum > 2040) {
      images.length = 0;
      tick('正在依据设备画布容量重新分页…');
      return makeDrawingFiles(days, false, tick, 2040);
    }
    throw error;
  }

  tick();
  if (paper) {
    tick('正在装订离线 PDF…');
    const pdf = pdfFromImages(images);
    return [
      {
        file: new File([pdf], `${name}-A4.pdf`, { type: 'application/pdf' }),
      },
    ];
  }

  return images.map((image, index) => ({
    file: new File(
      [image],
      `${name}${images.length > 1 ? `-卷${pad(index + 1)}` : ''}-2x.png`,
      { type: 'image/png' },
    ),
  }));
}

type IconName =
  | 'book'
  | 'close'
  | 'left'
  | 'right'
  | 'calendar'
  | 'camera'
  | 'plus'
  | 'pin'
  | 'check'
  | 'download'
  | 'share'
  | 'print'
  | 'backup'
  | 'trash'
  | 'edit'
  | 'arrow'
  | 'copy'
  | 'image'
  | 'sun'
  | 'snow'
  | 'chevron';

const ICON_PATHS: Record<IconName, string> = {
  book: 'M4 4h6a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4z M20 4h-4a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h4z M7 8h3 M7 12h3',
  close: 'M6 6l12 12M18 6L6 18',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 3v4M17 3v4M3 10h18M7 14h2M12 14h2M7 17h2',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  plus: 'M12 5v14M5 12h14',
  pin: 'M12 22s7-7 7-13a7 7 0 1 0-14 0c0 6 7 13 7 13z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0z',
  check: 'M4 12l5 5L20 6',
  download: 'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
  share: 'M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0z M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0z M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0z M8 11l8-5M8 13l8 5',
  print: 'M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6z M17 11h1',
  backup: 'M4 5h16v5H4z M4 14h16v5H4z M7 7.5h1M7 16.5h1',
  trash: 'M4 7h16M9 4h6M6 7l1 14h10l1-14M10 11v6M14 11v6',
  edit: 'M4 16L16 4l4 4L8 20H4z M13 7l4 4M4 20h16',
  arrow: 'M4 12h16M14 6l6 6-6 6',
  copy: 'M9 9h11v12H9z M15 9V3H4v12h5',
  image: 'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5M16 8h.1',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  snow: 'M12 2v20M3.5 7l17 10M3.5 17l17-10M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4M17 18l-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1',
  chevron: 'M5 9l7 7 7-7',
};

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function Landscape({ season }: { season: Season }) {
  return (
    <svg
      className="tj-landscape"
      viewBox="0 0 380 122"
      fill="none"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMaxYMax meet"
    >
      <circle cx="291" cy="36" r="23" fill="currentColor" opacity=".12" />
      <circle cx="291" cy="36" r="19" stroke="currentColor" opacity=".4" />
      <path
        d="M0 93L60 59 98 79 150 30 207 80 244 54 300 92 346 63 380 84V122H0Z"
        fill="currentColor"
        opacity=".08"
      />
      <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity=".55">
        <path d="M0 93L60 59 98 79 150 30 207 80 244 54 300 92 346 63 380 84" />
        <path d="M121 57l13-2 8 6 8-9 12 5 8-9" />
        <path d="M0 102Q57 94 118 101T238 100T380 96" />
        <path d="M0 106Q57 98 118 105T238 104T380 100" />
        <path d="M49 97V55m-8 10h16M286 97V61m-8 7h16M49 63Q156 78 286 66" />
        <path d="M157 95V81q0-5 5-5h70l13 10v9z" />
        <path d="M166 80h10v7h-10zM182 80h10v7h-10zM198 80h10v7h-10zM214 80h10v7h-10zM231 81l8 6h-8z" />
        <path d="M157 91h88M174 95a3 3 0 1 0 6 0m44 0a3 3 0 1 0 6 0" />
        {season === 'winter' ? (
          <path d="M106 20v12m-5-9 10 6m-10 0 10-6M224 26v10m-4-7 8 4m-8 0 8-4M336 24v12m-5-9 10 6m-10 0 10-6" />
        ) : (
          <path d="M89 33q7-7 14 0 8-7 15 0M222 18q6-6 12 0 6-6 12 0M326 42q5-5 10 0 6-5 11 0" />
        )}
      </g>
    </svg>
  );
}

function DaySeal({ day }: { day: JournalDay }) {
  return (
    <div className="tj-seal" aria-label={`${seasonName(day.season)}第 ${day.day} 天`}>
      <span>巡 礼</span>
      <strong>{pad(day.day)}</strong>
      <span>{seasonEnglish(day.season)}</span>
    </div>
  );
}

function DayGrid({
  days,
  selected,
  multiple,
  onChoose,
}: {
  days: JournalDay[];
  selected: number[];
  multiple: boolean;
  onChoose: (day: number) => void;
}) {
  return (
    <div className="tj-grid" role="group" aria-label={multiple ? '选择导出日期' : '选择日记日期'}>
      {days.map((item) => {
        const chosen = selected.includes(item.day);
        const written = hasEntry(item.entry);
        const stamped = item.route.some((point) => Boolean(point.stamp));
        return (
          <button
            type="button"
            key={item.key}
            className="tj-day"
            aria-pressed={chosen}
            aria-current={!multiple && chosen ? 'date' : undefined}
            aria-label={`Day ${pad(item.day)}${written ? '，已写日记' : ''}${stamped ? '，已有朱印' : ''}${item.entry.photos.length ? `，${item.entry.photos.length} 张相片` : ''}`}
            title={[item.plan?.dateLabel, item.plan?.title].filter(Boolean).join(' · ')}
            onClick={() => onChoose(item.day)}
          >
            <span>{pad(item.day)}</span>
            <span className="tj-day-dots" aria-hidden="true">
              {written && <i />}
              {stamped && <i className="tj-dot-seal" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function FileViewer({
  files,
  requested,
}: {
  files: JournalFile[];
  requested: boolean;
}) {
  const [index, setIndex] = React.useState(0);
  const [preview, setPreview] = React.useState('');
  const [message, setMessage] = React.useState(
    requested ? '已向浏览器提交下载请求。' : '',
  );
  const [working, setWorking] = React.useState(false);
  const [showText, setShowText] = React.useState(false);
  const textRef = React.useRef<HTMLTextAreaElement>(null);
  const asset = files[index] ?? files[0];
  const file = asset?.file;

  React.useEffect(() => {
    setPreview('');
    setShowText(false);
    if (!file?.type.startsWith('image/')) return;
    let active = true;
    let objectURL = '';

    if (typeof URL.createObjectURL === 'function') {
      objectURL = URL.createObjectURL(file);
      setPreview(objectURL);
    } else {
      void readBlob(file, false)
        .then((url) => {
          if (active) setPreview(url);
        })
        .catch((error: unknown) => {
          if (active) setMessage(messageOf(error));
        });
    }

    return () => {
      active = false;
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [file]);

  React.useEffect(() => {
    if (showText) {
      textRef.current?.focus();
      textRef.current?.select();
    }
  }, [showText]);

  if (!asset || !file) return null;

  const availablePlugins = nativePlugins();
  const nativeShare = Boolean(availablePlugins?.Filesystem && availablePlugins.Share);
  const canShare = nativeShare || shareSupported([file]);
  const canShareAll = files.length > 1 &&
    (nativeShare || shareSupported(files.map((item) => item.file)));

  const execute = async (operation: () => Promise<void>) => {
    if (working) return;
    setWorking(true);
    setMessage('');
    try {
      await operation();
    } catch (error) {
      if (!(isRecord(error) && error.name === 'AbortError')) {
        setMessage(messageOf(error));
      }
    } finally {
      setWorking(false);
    }
  };

  const save = () => {
    void execute(async () => {
      if (isAndroidNativeApp()) {
        setMessage(await saveAndroidFile(file.name, file));
        return;
      }
      const plugins = nativePlugins();
      if (plugins?.Filesystem) {
        try {
          await saveNative(file, plugins.Filesystem, 'DOCUMENTS');
          setMessage('已保存到设备的 Documents / TravelJournal 文件夹。');
          return;
        } catch {
          downloadFile(file);
          setMessage('系统文件接口不可用，已向浏览器提交下载请求。');
          return;
        }
      }
      downloadFile(file);
      setMessage('已向浏览器提交下载请求。');
    });
  };

  const copy = () => {
    void execute(async () => {
      if (asset.text === undefined) return;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(asset.text);
          setMessage('已复制完整文件内容。');
          return;
        } catch {
          setShowText(true);
        }
      }
      setShowText(true);
      setMessage('文字已选中，请使用系统复制功能。');
      textRef.current?.select();
    });
  };

  return (
    <div className="tj-stack">
      <div className="tj-file-summary">
        <span className="tj-file-icon">
          <Icon name={file.type.startsWith('image/') ? 'image' : 'book'} size={24} />
        </span>
        <div>
          <strong>{file.name}</strong>
          <p className="tj-muted">{readableSize(file.size)} · 本机生成</p>
        </div>
      </div>

      {files.length > 1 && (
        <>
          <p className="tj-note">
            内容较长，已按设备画布容量分成 {files.length} 卷，全部文字和相片均保留。
          </p>
          <div className="tj-row tj-between">
            <button
              type="button"
              className="tj-btn"
              disabled={index === 0 || working}
              onClick={() => {
                setIndex((value) => value - 1);
                setMessage('');
              }}
            >
              <Icon name="left" /> 上一卷
            </button>
            <strong>{index + 1} / {files.length}</strong>
            <button
              type="button"
              className="tj-btn"
              disabled={index >= files.length - 1 || working}
              onClick={() => {
                setIndex((value) => value + 1);
                setMessage('');
              }}
            >
              下一卷 <Icon name="right" />
            </button>
          </div>
        </>
      )}

      <div className="tj-row">
        <button type="button" className="tj-btn tj-primary" disabled={working} onClick={save}>
          <Icon name="download" /> 保存文件
        </button>
        {canShare && (
          <button
            type="button"
            className="tj-btn"
            disabled={working}
            onClick={() => void execute(() => shareFiles([file]))}
          >
            <Icon name="share" /> 分享
          </button>
        )}
        {canShareAll && (
          <button
            type="button"
            className="tj-btn"
            disabled={working}
            onClick={() => void execute(() => shareFiles(files.map((item) => item.file)))}
          >
            分享全部
          </button>
        )}
        {asset.text !== undefined && (
          <button type="button" className="tj-btn" disabled={working} onClick={copy}>
            <Icon name="copy" /> 复制内容
          </button>
        )}
      </div>

      {(message || working) && (
        <p className="tj-note" role="status">{working ? '正在准备文件…' : message}</p>
      )}

      {file.type.startsWith('image/') && (
        <>
          <p className="tj-muted">
            高清原图宽 {CANVAS_WIDTH * 2} 像素。支持图片菜单的手机也可长按下方图片保存。
          </p>
          {preview && <img className="tj-export-preview" src={preview} alt={file.name} />}
        </>
      )}

      {file.type === 'application/pdf' && (
        <p className="tj-note">A4 纵向图像版 PDF，已内嵌文字与相片，无需额外字体。</p>
      )}

      {asset.text !== undefined && (
        <>
          <button
            type="button"
            className="tj-link"
            onClick={() => setShowText((value) => !value)}
          >
            {showText ? '收起文件内容' : '查看并选取文件内容'}
          </button>
          {showText && (
            <textarea
              ref={textRef}
              className="tj-input tj-code"
              rows={9}
              readOnly
              aria-label="完整文件内容"
              value={asset.text}
              onFocus={(event) => event.currentTarget.select()}
            />
          )}
        </>
      )}

      {!canShare && (
        <p className="tj-muted">
          当前运行环境未开放系统文件分享。可使用下载功能，或在支持文件保存的浏览器中打开。
        </p>
      )}
    </div>
  );
}

function PrintDocument({ days }: { days: JournalDay[] }) {
  const stats = dayStats(days);
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return null;

  return (
    <div className="tj-paper">
      <section className="tj-print-cover">
        <div className="tj-print-kicker">JAPAN / SEICHI TRAVEL JOURNAL</div>
        <div>
          <div className="tj-print-season">{seasonEnglish(first.season)}</div>
          <h1>{seasonTitle(first.season)}</h1>
          <p className="tj-print-subtitle">旅途手账 · 纪念合订本</p>
          <Landscape season={first.season} />
        </div>
        <div className="tj-print-cover-bottom">
          <strong>
            Day {pad(first.day)}{first.day !== last.day ? ` — Day ${pad(last.day)}` : ''}
          </strong>
          <p>{days.length} 天 · {stats.written} 篇随笔 · {stats.photos} 张相片 · {stats.stamps} 枚朱印</p>
          <p>
            {Array.from(
              new Set(days.map((day) => day.plan?.baseCity).filter(Boolean)),
            ).join(' → ')}
          </p>
        </div>
      </section>

      {days.map((day) => (
        <article className="tj-print-day" key={day.key}>
          <header className="tj-print-day-header">
            <div>
              <div className="tj-print-kicker">
                {seasonEnglish(day.season)} / DAY {pad(day.day)}
              </div>
              <h2>{titleOf(day)}</h2>
              <p>
                {[dateOf(day), day.plan?.baseCity, day.entry.weather, day.entry.mood]
                  .filter(Boolean)
                  .join('　·　')}
              </p>
            </div>
            <DaySeal day={day} />
          </header>

          {day.entry.moment.trim() && (
            <blockquote>
              <small>今日最佳瞬间</small>
              {day.entry.moment}
            </blockquote>
          )}

          {day.entry.body.trim() && (
            <section>
              <h3>旅途随笔</h3>
              <div className="tj-print-prose">{day.entry.body}</div>
            </section>
          )}

          {day.entry.photos.length > 0 && (
            <section>
              <h3>胶片相册</h3>
              <div className="tj-print-photos">
                {day.entry.photos.map((photo, index) => (
                  <figure key={`${day.key}-${index}`}>
                    <img
                      src={photo}
                      alt={`Day ${pad(day.day)} 相片 ${index + 1}`}
                      loading="eager"
                    />
                    <figcaption>
                      FRAME {pad(index + 1)}　/　{dateOf(day)}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          {day.route.length > 0 && (
            <section>
              <h3>今日路线 · {dayStats([day]).stamps} 枚朱印</h3>
              <ol className="tj-print-route">
                {day.route.map((point, index) => (
                  <li key={`${point.item.poiId}-${index}`}>
                    <div>
                      <strong>{point.item.timeSlot}　{pointName(point)}</strong>
                      <span>
                        {[point.spot?.city, coordinates(point.spot)]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      {point.item.highlight && <p>{point.item.highlight}</p>}
                    </div>
                    {point.stamp && <em>印　{stampName(point.stamp)}</em>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {hotelLine(day) && (
            <section className="tj-print-hotel">
              <h3>今夜入住</h3>
              <p>{hotelLine(day)}</p>
            </section>
          )}

          <footer>
            {seasonTitle(day.season)}　/　DAY {pad(day.day)}
            {day.entry.createdOn && <span>记录于 {day.entry.createdOn}</span>}
          </footer>
        </article>
      ))}
    </div>
  );
}

function PrintViewer({
  days,
  onPDF,
}: {
  days: JournalDay[];
  onPDF: () => void;
}) {
  const content = React.useRef<HTMLDivElement>(null);
  const [preparing, setPreparing] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;
    const images = Array.from(content.current?.querySelectorAll('img') ?? []);

    const ready = async () => {
      try {
        for (const image of images) {
          if (!active) return;

          if (typeof image.decode === 'function') {
            try {
              await image.decode();
            } catch {
              if (!image.naturalWidth) throw new Error('打印页中的相片无法解码。');
            }
          } else if (!image.complete) {
            await new Promise<void>((resolve, reject) => {
              image.onload = () => resolve();
              image.onerror = () => reject(new Error('打印页中的相片无法读取。'));
            });
          }

          if (!image.naturalWidth) throw new Error('打印页中的相片无法读取。');
        }

        if (active) setPreparing(false);
      } catch (failure) {
        if (active) {
          setError(messageOf(failure));
          setPreparing(false);
        }
      }
    };

    void ready();
    return () => {
      active = false;
    };
  }, [days]);

  const print = () => {
    if (typeof window.print !== 'function') {
      setError('设备未开放系统打印，请使用离线 PDF。');
      return;
    }
    try {
      window.print();
    } catch {
      setError('系统打印未能启动，请使用离线 PDF。');
    }
  };

  return (
    <>
      <style>{PRINT_CSS}</style>
      <div className="tj-print-tools tj-no-print">
        <div className="tj-row">
          <button
            type="button"
            className="tj-btn tj-primary"
            disabled={preparing || Boolean(error)}
            onClick={print}
          >
            <Icon name="print" /> {preparing ? '准备相片中…' : '打印 / 保存 PDF'}
          </button>
          <button type="button" className="tj-btn" onClick={onPDF}>
            <Icon name="download" /> 离线 PDF
          </button>
        </div>
        <p className="tj-muted">
          {error || '建议选择 A4 纵向并关闭浏览器页眉页脚。系统未弹出打印窗口时可直接生成离线 PDF。'}
        </p>
      </div>
      <div ref={content}>
        <PrintDocument days={days} />
      </div>
    </>
  );
}

function colorBrightness(value: string): number | null {
  const color = value.trim();
  const hex = /^#([a-f\d]{3}|[a-f\d]{6})$/i.exec(color);
  let channels: number[] | null = null;

  if (hex?.[1]) {
    const expanded = hex[1].length === 3
      ? Array.from(hex[1], (digit) => digit + digit).join('')
      : hex[1];
    channels = [0, 2, 4].map((index) => parseInt(expanded.slice(index, index + 2), 16));
  } else if (/^rgba?\(/i.test(color)) {
    const values = color.match(/[\d.]+/g)?.map(Number);
    if (values && values.length >= 3) {
      if (values[3] !== undefined && values[3] < 0.2) return null;
      channels = values;
    }
  }

  if (!channels || channels.some((channel) => !Number.isFinite(channel))) return null;
  return (channels[0] ?? 0) * 0.299 +
    (channels[1] ?? 0) * 0.587 +
    (channels[2] ?? 0) * 0.114;
}

function useJournalFrame(
  marker: React.RefObject<HTMLSpanElement | null>,
  host: React.RefObject<HTMLDivElement | null>,
  dismiss: () => void,
  layer: string,
  volume: Season,
  initialSeason: Season,
) {
  const dismissRef = React.useRef(dismiss);
  useDOMEffect(() => {
    dismissRef.current = dismiss;
  });

  useDOMEffect(() => {
    const node = host.current;
    if (!node) return;

    const previous = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const resize = () => {
      const viewport = window.visualViewport;
      const normalScale = !viewport || viewport.scale < 1.1;
      const height = viewport && normalScale ? viewport.height : window.innerHeight;
      const top = viewport && normalScale ? viewport.offsetTop : 0;
      node.style.setProperty('--tj-vh', `${Math.round(height)}px`);
      node.style.setProperty('--tj-top', `${Math.round(top)}px`);
    };

    resize();

    const activePanel = () =>
      node.querySelector<HTMLElement>('.tj-pop') ??
      node.querySelector<HTMLElement>('.tj-window') ??
      node;

    const focusable = () =>
      Array.from(
        activePanel().querySelectorAll<HTMLElement>(
          'button:not([disabled]),input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),select:not([disabled]),a[href],summary,[tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hidden && element.getClientRects().length > 0);

    const keydown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismissRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const panel = activePanel();
      const candidates = focusable();
      const first = candidates[0];
      const last = candidates[candidates.length - 1];

      if (!first || !last) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }

      if (!panel.contains(document.activeElement) || document.activeElement === panel) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus({ preventScroll: true });
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    const keepFocus = (event: FocusEvent) => {
      const panel = activePanel();
      if (event.target instanceof Node && !panel.contains(event.target)) {
        panel.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', keydown, true);
    document.addEventListener('focusin', keepFocus);
    window.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('scroll', resize);

    node.querySelector<HTMLElement>('.tj-main-close')?.focus({ preventScroll: true });

    return () => {
      document.removeEventListener('keydown', keydown, true);
      document.removeEventListener('focusin', keepFocus);
      window.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('scroll', resize);
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [host]);

  useDOMEffect(() => {
    if (!layer) return;
    const previous = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const panel = host.current?.querySelector<HTMLElement>('.tj-pop');
    panel?.focus({ preventScroll: true });

    return () => {
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [host, layer]);

  useDOMEffect(() => {
    const root = host.current;
    const source = marker.current?.parentElement ?? document.body;
    if (!root) return;

    const ancestors: HTMLElement[] = [];
    let element: HTMLElement | null = source;
    while (element) {
      ancestors.push(element);
      element = element.parentElement;
    }

    const media = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

    const update = () => {
      let night: boolean | undefined;
      let brightness: number | null = null;

      for (const ancestor of ancestors) {
        const attributes = [
          ancestor.getAttribute('data-theme'),
          ancestor.getAttribute('data-mode'),
          ancestor.getAttribute('data-time'),
          ancestor.getAttribute('data-color-scheme'),
          ancestor.getAttribute('data-appearance'),
          ancestor.getAttribute('data-theme-mode'),
          ancestor.className,
        ]
          .filter((value): value is string => typeof value === 'string')
          .join(' ')
          .toLowerCase();

        if (
          ancestor.getAttribute('data-night') === 'true' ||
          ancestor.getAttribute('data-dark') === 'true' ||
          /(^|[\s_-])(dark|night|midnight)(?=$|[\s_-])/.test(attributes)
        ) {
          night = true;
          break;
        }

        if (
          ancestor.getAttribute('data-night') === 'false' ||
          ancestor.getAttribute('data-dark') === 'false' ||
          /(^|[\s_-])(light|day|daytime)(?=$|[\s_-])/.test(attributes)
        ) {
          night = false;
          break;
        }

        if (brightness === null) {
          const computed = window.getComputedStyle(ancestor);
          const candidates = [
            computed.getPropertyValue('--bg'),
            computed.getPropertyValue('--bg-base'),
            computed.getPropertyValue('--bg-primary'),
            computed.getPropertyValue('--surface'),
            computed.getPropertyValue('--color-bg'),
            computed.backgroundColor,
          ];
          for (const candidate of candidates) {
            brightness = colorBrightness(candidate);
            if (brightness !== null) break;
          }
        }
      }

      if (night === undefined) {
        night = brightness !== null ? brightness < 130 : Boolean(media?.matches);
      }

      root.dataset.tjMode = night ? 'night' : 'day';
      const computed = window.getComputedStyle(source);

      const copyColor = (name: string, candidates: string[]) => {
        root.style.removeProperty(name);
        if (volume !== initialSeason) return;

        for (const candidate of candidates) {
          const value = computed.getPropertyValue(candidate).trim();
          if (
            value &&
            colorBrightness(value) !== null &&
            typeof CSS !== 'undefined' &&
            CSS.supports('color', value)
          ) {
            root.style.setProperty(name, value);
            break;
          }
        }
      };

      copyColor('--tj-host-surface', [
        '--surface',
        '--surface-1',
        '--panel-bg',
        '--card-bg',
        '--bg-primary',
        '--paper',
        '--color-surface',
      ]);
      copyColor('--tj-host-accent', [
        '--accent',
        '--accent-primary',
        '--primary',
        '--color-accent',
        '--theme-accent',
      ]);
      copyColor('--tj-host-text', [
        '--text-primary',
        '--text',
        '--ink',
        '--color-text',
      ]);
    };

    update();

    const observer = typeof MutationObserver === 'undefined'
      ? null
      : new MutationObserver(update);
    for (const ancestor of ancestors) observer?.observe(ancestor, { attributes: true });

    if (media?.addEventListener) media.addEventListener('change', update);
    else media?.addListener(update);

    return () => {
      observer?.disconnect();
      if (media?.removeEventListener) media.removeEventListener('change', update);
      else media?.removeListener(update);
    };
  }, [host, marker, volume, initialSeason]);
}

function JournalDesk({
  season: initialSeason,
  activeDay,
  dayPlans,
  poiMap,
  collectedStamps,
  onClose,
  storage,
}: TravelJournalModalProps & { storage: JournalStorage }) {
  const [volume, setVolume] = React.useState<Season>(initialSeason);
  const [dayNumber, setDayNumber] = React.useState(() => validDay(activeDay));
  const [tab, setTab] = React.useState<'write' | 'export' | 'data'>('write');
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<number[]>([validDay(activeDay)]);
  const [includePhotos, setIncludePhotos] = React.useState(true);
  const [compactUploads, setCompactUploads] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [busy, setBusy] = React.useState('');
  const [sheet, setSheet] = React.useState<JournalSheet | null>(null);

  const marker = React.useRef<HTMLSpanElement>(null);
  const host = React.useRef<HTMLDivElement>(null);
  const scroll = React.useRef<HTMLDivElement>(null);
  const bodyInput = React.useRef<HTMLTextAreaElement>(null);
  const photoInput = React.useRef<HTMLInputElement>(null);
  const backupInput = React.useRef<HTMLInputElement>(null);
  const pastedBackup = React.useRef<HTMLTextAreaElement>(null);
  const routeSection = React.useRef<HTMLElement>(null);
  const operation = React.useRef<symbol | null>(null);
  const backdropDown = React.useRef(true);

  const days = React.useMemo(
    () => buildDays(dayPlans, poiMap, collectedStamps, storage.entries),
    [dayPlans, poiMap, collectedStamps, storage.entries],
  );

  const volumeDays = days.filter((day) => day.season === volume);
  const current = volumeDays[dayNumber - 1]!;
  const entry = current.entry;
  const stats = dayStats(volumeDays);
  const currentStats = dayStats([current]);
  const selectedDays = volumeDays.filter((day) => selected.includes(day.day));
  const selectedStats = dayStats(selectedDays);
  const allPhotoCount = countPhotos(storage.entries);
  const storageCharacters = storage.raw?.length ?? 0;
  const storagePercent = Math.min(100, (storageCharacters / STORAGE_LIMIT) * 100);

  const run = async (label: string, work: (tick: Tick) => Promise<void>) => {
    if (operation.current) return;
    const id = Symbol('journal-work');
    operation.current = id;
    setBusy(label);
    setNotice('');

    const tick: Tick = (message) => {
      if (operation.current !== id) throw new Error('操作已取消。');
      if (message) setBusy(message);
    };

    try {
      await work(tick);
    } catch (error) {
      if (operation.current === id) setNotice(messageOf(error));
    } finally {
      if (operation.current === id) {
        operation.current = null;
        setBusy('');
      }
    }
  };

  const cancelWork = () => {
    operation.current = null;
    setBusy('');
    setNotice('已停止当前操作。');
  };

  React.useEffect(() => () => {
    operation.current = null;
  }, []);

  React.useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const present = (files: JournalFile[]) => {
    if (!files.length) return;
    let requested = false;
    const first = files[0];

    if (files.length === 1 && first && !isAndroidNativeApp() && !nativePlugins()?.Filesystem) {
      try {
        downloadFile(first.file);
        requested = true;
      } catch {
        requested = false;
      }
    }

    setSheet({ kind: 'files', files, requested });
  };

  const backup = () => {
    storage.flush();
    const value = JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: storage.current.current.entries,
    });
    present([
      textFile(`巡礼日记-冬夏备份-${fileTime()}.json`, value, 'application/json;charset=utf-8'),
    ]);
  };

  const dismiss = () => {
    if (operation.current) {
      cancelWork();
      return;
    }

    if (sheet) {
      setSheet(null);
      return;
    }

    const issue = storage.flush();

    if (issue && storage.current.current.dirty) {
      setSheet({
        kind: 'confirm',
        title: '还有未保存的日记',
        description: `${ISSUE_TEXT[issue]} 现在关闭可能丢失本次改动。`,
        action: '仍然关闭',
        accept: onClose,
        offerBackup: true,
      });
      return;
    }
    onClose();
  };

  useJournalFrame(
    marker,
    host,
    dismiss,
    busy ? 'busy' : sheet?.kind ?? '',
    volume,
    initialSeason,
  );

  const chooseDay = (day: number) => {
    storage.flush();
    const next = validDay(day);
    setDayNumber(next);
    setSelected([next]);
    setCalendarOpen(false);
    setNotice('');
    if (scroll.current) scroll.current.scrollTop = 0;
  };

  const chooseSeason = (season: Season) => {
    if (season === volume) return;
    storage.flush();
    setVolume(season);
    setSelected([dayNumber]);
    setCalendarOpen(false);
    setNotice('');
    if (scroll.current) scroll.current.scrollTop = 0;
  };

  const chooseTab = (next: 'write' | 'export' | 'data') => {
    storage.flush();
    setTab(next);
    setCalendarOpen(false);
    if (scroll.current) scroll.current.scrollTop = 0;
  };

  const edit = (patch: Partial<JournalEntry>) => storage.edit(current.key, patch);

  const insert = (value: string) => {
    if (!value) return;
    const element = bodyInput.current;
    const body = storage.current.current.entries[current.key]?.body ?? '';
    const start = element ? element.selectionStart : body.length;
    const end = element ? element.selectionEnd : body.length;
    const before = body.slice(0, start);
    const after = body.slice(end);
    const leading = before && !before.endsWith('\n') ? '\n' : '';
    const trailing = after.startsWith('\n') ? '' : '\n';
    const addition = `${leading}${value}${trailing}`;
    const next = before + addition + after;

    if (next.length > MAX_BODY) {
      setNotice(`插入后会超过 ${MAX_BODY.toLocaleString()} 字符，请先整理正文。`);
      return;
    }

    edit({ body: next });
    const position = before.length + addition.length;
    window.requestAnimationFrame(() => {
      if (!element?.isConnected) return;
      element.focus({ preventScroll: true });
      element.setSelectionRange(position, position);
      element.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (position === next.length) element.scrollTop = element.scrollHeight;
    });
  };

  const addPhotos = (files: File[]) => {
    if (!files.length) return;
    const key = current.key;
    const free = PHOTO_LIMIT - (storage.current.current.entries[key]?.photos.length ?? 0);
    if (free <= 0) {
      setNotice('每天最多保存 4 张相片。');
      return;
    }

    if (storage.flush()) {
      setNotice('请先处理存档提示，当前相片尚未写入。');
      return;
    }

    const chosen = files.slice(0, free);
    void run('正在准备相片…', async (tick) => {
      let added = 0;
      const errors: string[] = [];

      for (let index = 0; index < chosen.length; index += 1) {
        const file = chosen[index];
        if (!file) continue;
        tick(`正在压缩相片 ${index + 1} / ${chosen.length}`);

        try {
          const before = storage.current.current;
          const budget = STORAGE_LIMIT - TEXT_RESERVE - encodeBook(before.entries).length - 180;
          const desired = compactUploads ? SMALL_PHOTO_CHARS : 148_000;
          let photo = await compressPhoto(file, Math.min(desired, budget));
          tick();

          const add = (src: string): StorageIssue | null => {
            const latest = storage.current.current;
            const item = latest.entries[key] ?? EMPTY_ENTRY;
            if (item.photos.length >= PHOTO_LIMIT) {
              throw new Error('这一天的相册已满。');
            }
            const next = updateBook(latest.entries, key, {
              photos: [...item.photos, src],
            });
            if (encodeBook(next).length > STORAGE_LIMIT - TEXT_RESERVE) {
              return 'quota';
            }
            return storage.write(next);
          };

          let issue = add(photo);
          if (issue === 'quota' && photo.length > SMALL_PHOTO_CHARS) {
            tick('空间有限，正在为新相片调整尺寸…');
            photo = await compressPhoto(photo, SMALL_PHOTO_CHARS);
            tick();
            issue = add(photo);
          }

          if (issue) {
            errors.push(ISSUE_TEXT[issue]);
            break;
          }
          added += 1;
        } catch (error) {
          tick();
          errors.push(messageOf(error));
        }
      }

      tick();
      const result = [
        added ? `已保存 ${added} 张相片。` : '',
        files.length > free ? `本日最多还能添加 ${free} 张。` : '',
        ...Array.from(new Set(errors)),
      ].filter(Boolean);
      setNotice(result.join(' '));
    });
  };

  const removePhoto = (key: string, index: number, src: string) => {
    setSheet({
      kind: 'confirm',
      title: '移除这张相片？',
      description: '相片会从日记存档中移除，手机相册里的原图不受影响。',
      action: '移除相片',
      accept: () => {
        const currentBook = storage.current.current.entries;
        const item = currentBook[key];
        if (!item || item.photos[index] !== src) {
          setNotice('相册内容已变化，请重新选择相片。');
          return;
        }
        storage.edit(key, { photos: item.photos.filter((_, photoIndex) => photoIndex !== index) });
        const issue = storage.flush();
        setNotice(issue ? ISSUE_TEXT[issue] : '已移除相片。');
      },
    });
  };

  const movePhotoFirst = (key: string, index: number, src: string) => {
    const item = storage.current.current.entries[key];
    if (!item || item.photos[index] !== src) {
      setSheet(null);
      setNotice('相册内容已变化，请重新选择相片。');
      return;
    }
    storage.edit(key, { photos: [src, ...item.photos.filter((_, photoIndex) => photoIndex !== index)] });
    const issue = storage.flush();
    setSheet(null);
    setNotice(issue ? ISSUE_TEXT[issue] : '已设为本日首图。');
  };

  const importBackup = (input: File | string) => {
    storage.flush();
    void run('正在读取日记备份…', async (tick) => {
      if (typeof input !== 'string' && input.size > MAX_BACKUP_BYTES) {
        throw new Error('备份文件超过 16 MB，无法安全读取。');
      }
      const raw = typeof input === 'string' ? input : await readBlob(input, true);
      tick('正在核对日记格式…');
      const entries = decodeBook(raw.replace(/^\uFEFF/, '').trim());
      await validatePhotos(entries, tick);
      tick();

      let original: string | null;
      try {
        original = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        throw new Error(ISSUE_TEXT.unavailable);
      }

      setSheet({ kind: 'restore', entries, original });
    });
  };

  const restore = (
    incoming: JournalBook,
    original: string | null | undefined,
    merge: boolean,
  ) => {
    const latest = storage.current.current;
    const entries = merge ? { ...latest.entries, ...incoming } : incoming;
    const issue = storage.write(entries, true, original);
    setSheet(null);
    if (issue) {
      setNotice(`恢复未写入。${ISSUE_TEXT[issue]}`);
    } else {
      setNotice(`已恢复 ${Object.keys(incoming).length} 天日记及 ${countPhotos(incoming)} 张相片。`);
      if (pastedBackup.current) pastedBackup.current.value = '';
    }
  };

  const optimizePhotos = () => {
    if (!allPhotoCount) return;
    setSheet({
      kind: 'confirm',
      title: '压缩整本日记的相片？',
      description: '将较大的相片转为省空间版本。此操作会降低图像细节，建议先保存 JSON 备份。所有相片处理成功后才会一次写入。',
      action: '开始压缩',
      offerBackup: true,
      accept: () => {
        void run('正在整理相册…', async (tick) => {
          const before = storage.current.current;
          const book: JournalBook = {};
          let done = 0;
          const total = countPhotos(before.entries);

          for (const [key, item] of Object.entries(before.entries)) {
            const photos: string[] = [];
            for (const photo of item.photos) {
              tick(`正在整理相片 ${done + 1} / ${total}`);
              if (photo.length > SMALL_PHOTO_CHARS) {
                const compressed = await compressPhoto(photo, SMALL_PHOTO_CHARS);
                tick();
                photos.push(compressed.length < photo.length ? compressed : photo);
              } else {
                photos.push(photo);
              }
              done += 1;
            }
            book[key] = { ...item, photos };
          }

          tick();
          if (before.entries !== storage.current.current.entries) {
            throw new Error('整理期间日记发生变化，原存档已保留。');
          }

          const saved = encodeBook(before.entries).length - encodeBook(book).length;
          const issue = storage.write(book);
          if (issue) throw new Error(ISSUE_TEXT[issue]);
          setNotice(`相册整理完成，节省约 ${Math.max(0, saved / 1024).toFixed(0)} K 字符。`);
        });
      },
    });
  };

  const replaceLocal = () => {
    let expected: string | null;
    try {
      expected = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      setNotice(ISSUE_TEXT.unavailable);
      return;
    }
    setSheet({
      kind: 'confirm',
      title: '使用当前内容覆盖本机存档？',
      description: '本机原有版本会被当前窗口中的全部冬夏日记替换。请确认已保留需要的版本。',
      action: '确认覆盖',
      offerBackup: true,
      accept: () => {
        const issue = storage.write(storage.current.current.entries, true, expected);
        setNotice(issue ? ISSUE_TEXT[issue] : '本机存档已更新。');
      },
    });
  };

  const reloadLocal = () => {
    const reload = () => {
      setNotice(storage.reload() ? '已重新载入本机存档。' : '暂时无法载入本机存档。');
    };
    if (storage.current.current.dirty) {
      setSheet({
        kind: 'confirm',
        title: '重新读取本机版本？',
        description: '当前窗口里尚未保存的修改将被本机存档替换。',
        action: '重新读取',
        accept: reload,
        offerBackup: true,
      });
    } else {
      reload();
    }
  };

  const exportMarkdown = (items: JournalDay[]) => {
    if (!items.length) return;

    void run('正在编排 Markdown 游记…', async (tick) => {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      tick();
      const markdown = markdownJournal(items, includePhotos);
      tick();
      present([
        textFile(
          `${items.length === 60 ? '冬夏巡礼-全60天' : exportName(items)}.md`,
          markdown,
          'text/markdown;charset=utf-8',
        ),
      ]);
    });
  };

  const exportDrawing = (items: JournalDay[], paper: boolean) => {
    if (!items.length) return;
    setSheet(null);
    void run(paper ? '正在制作 A4 手账…' : '正在制作高清图文长图…', async (tick) => {
      const files = await makeDrawingFiles(items, paper, tick);
      tick();
      present(files);
    });
  };

  const toggleSelected = (day: number) => {
    setSelected((previous) =>
      previous.includes(day)
        ? previous.filter((item) => item !== day)
        : [...previous, day].sort((a, b) => a - b),
    );
  };

  const saveStatus = storage.issue
    ? storage.dirty ? '未保存' : '存档提示'
    : storage.dirty
      ? '保存中'
      : '已存本机';

  const activeLayer = Boolean(busy || sheet);

  const sheetTitle = busy
    ? '正在制作'
    : sheet?.kind === 'files'
      ? '导出完成'
      : sheet?.kind === 'photo'
        ? '随行相片'
        : sheet?.kind === 'restore'
          ? '恢复日记备份'
          : sheet?.kind === 'print'
            ? '手账打印预览'
            : sheet?.kind === 'confirm'
              ? sheet.title
              : '';

  return (
    <>
      <span ref={marker} hidden aria-hidden="true" />
      {createPortal(
        <div
          ref={host}
          className="tj-root"
          data-tj-season={volume}
          onPointerDown={(event) => {
            backdropDown.current = event.target === event.currentTarget;
          }}
          onClick={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget && backdropDown.current) dismiss();
            backdropDown.current = true;
          }}
        >
          <style>{JOURNAL_CSS}</style>
          <div
            className="tj-window"
            role="dialog"
            aria-modal="true"
            aria-label="冬夏六十天巡礼日记"
            tabIndex={-1}
          >
            <header className="tj-header">
              <div className="tj-brand">
                <span className="tj-brand-icon"><Icon name="book" size={24} /></span>
                <div>
                  <h1>巡礼日记</h1>
                  <div className="tj-kicker">TRAVEL JOURNAL · 60 DAYS</div>
                </div>
              </div>
              <div className="tj-header-right">
                <span
                  className={`tj-status${storage.issue ? ' tj-status-alert' : ''}`}
                  role="status"
                >
                  <i />{saveStatus}
                </span>
                <button
                  type="button"
                  className="tj-icon-btn tj-main-close"
                  aria-label="关闭巡礼日记"
                  title="关闭 · Esc"
                  onClick={dismiss}
                >
                  <Icon name="close" size={22} />
                </button>
              </div>
            </header>

            <nav className="tj-nav" aria-label="日记功能">
              <div className="tj-season-switch" role="group" aria-label="切换季节">
                {SEASONS.map((season) => (
                  <button
                    type="button"
                    key={season}
                    aria-pressed={volume === season}
                    onClick={() => chooseSeason(season)}
                  >
                    <Icon name={season === 'winter' ? 'snow' : 'sun'} size={16} />
                    {season === 'winter' ? '冬' : '夏'}
                  </button>
                ))}
              </div>
              <div className="tj-tabs">
                {([
                  ['write', '写日记', 'edit'],
                  ['export', '导出', 'download'],
                  ['data', '备份', 'backup'],
                ] as const).map(([value, label, icon]) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={tab === value}
                    onClick={() => chooseTab(value)}
                  >
                    <Icon name={icon} size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </nav>

            {storage.issue && (
              <div className="tj-warning" role="alert">
                <span>{ISSUE_TEXT[storage.issue]}</span>
                {tab !== 'data' && (
                  <button type="button" className="tj-link" onClick={() => chooseTab('data')}>
                    管理存档
                  </button>
                )}
              </div>
            )}

            <div className="tj-scroll" ref={scroll}>
              {tab === 'write' && (
                <div className="tj-layout">
                  <aside className="tj-side">
                    <div className="tj-day-nav">
                      <button
                        type="button"
                        className="tj-icon-btn"
                        aria-label="前一天"
                        disabled={dayNumber === 1}
                        onClick={() => chooseDay(dayNumber - 1)}
                      >
                        <Icon name="left" />
                      </button>
                      <button
                        type="button"
                        className="tj-calendar-toggle"
                        aria-expanded={calendarOpen}
                        onClick={() => setCalendarOpen((value) => !value)}
                      >
                        <Icon name="calendar" size={17} />
                        <strong>Day {pad(dayNumber)}</strong>
                        <span>/ 30</span>
                        <Icon name="chevron" size={14} />
                      </button>
                      <button
                        type="button"
                        className="tj-icon-btn"
                        aria-label="后一天"
                        disabled={dayNumber === 30}
                        onClick={() => chooseDay(dayNumber + 1)}
                      >
                        <Icon name="right" />
                      </button>
                    </div>

                    <div className="tj-calendar-panel" data-open={calendarOpen ? 'yes' : 'no'}>
                      <div className="tj-row tj-between">
                        <span className="tj-section-label">{seasonTitle(volume)} · 卷目</span>
                        <span className="tj-muted">{stats.written} / 30 篇</span>
                      </div>
                      <div className="tj-progress" aria-hidden="true">
                        <i style={{ width: `${(stats.written / 30) * 100}%` }} />
                      </div>
                      <DayGrid
                        days={volumeDays}
                        selected={[dayNumber]}
                        multiple={false}
                        onChoose={chooseDay}
                      />
                      <div className="tj-legend">
                        <span><i />已写</span>
                        <span><i className="tj-dot-seal" />有朱印</span>
                      </div>
                      <div className="tj-side-stats">
                        <div><strong>{stats.photos}</strong><span>随行相片</span></div>
                        <div><strong>{stats.stamps}</strong><span>沿途朱印</span></div>
                      </div>
                      <button
                        type="button"
                        className="tj-btn tj-wide"
                        onClick={() => chooseTab('export')}
                      >
                        <Icon name="download" /> 装订这段旅程
                      </button>
                    </div>
                  </aside>

                  <main className="tj-editor">
                    <section className="tj-hero">
                      <Landscape season={volume} />
                      <div className="tj-hero-copy">
                        <div className="tj-kicker">
                          {seasonEnglish(volume)} · DAY {pad(dayNumber)}
                        </div>
                        <h2>{current.plan?.baseCity || seasonTitle(volume)}</h2>
                        <p>{current.plan?.dateLabel || entry.createdOn || '巡礼手账'}</p>
                      </div>
                      <DaySeal day={current} />
                    </section>

                    {current.plan?.title && (
                      <div className="tj-plan-title">
                        <Icon name="pin" />
                        <div>
                          <strong>{current.plan.title}</strong>
                          {current.plan.subtitle && <p>{current.plan.subtitle}</p>}
                        </div>
                      </div>
                    )}

                    <section className="tj-writing tj-stack">
                      <label className="tj-field">
                        <span className="tj-label">
                          <span>今日标题</span>
                          <small>{entry.title.length} / {MAX_TITLE}</small>
                        </span>
                        <input
                          key={`${current.key}-title`}
                          className="tj-input tj-title-input"
                          type="text"
                          value={entry.title}
                          maxLength={MAX_TITLE}
                          autoComplete="off"
                          onChange={(event) => edit({ title: event.currentTarget.value })}
                          onBlur={storage.flush}
                        />
                      </label>

                      <div className="tj-tag-field" role="group" aria-label="今日天气">
                        <div className="tj-label">
                          <span>天气</span>
                          {entry.weather && (
                            <button type="button" className="tj-link" onClick={() => edit({ weather: '' })}>
                              清除
                            </button>
                          )}
                        </div>
                        <div className="tj-tags">
                          {WEATHER.map((weather) => (
                            <button
                              type="button"
                              className="tj-tag"
                              key={weather}
                              aria-pressed={entry.weather === weather}
                              onClick={() => edit({ weather: entry.weather === weather ? '' : weather })}
                            >
                              {weather}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="tj-tag-field" role="group" aria-label="今日心情">
                        <div className="tj-label">
                          <span>心情</span>
                          {entry.mood && (
                            <button type="button" className="tj-link" onClick={() => edit({ mood: '' })}>
                              清除
                            </button>
                          )}
                        </div>
                        <div className="tj-tags">
                          {MOODS.map((mood) => (
                            <button
                              type="button"
                              className="tj-tag"
                              key={mood}
                              aria-pressed={entry.mood === mood}
                              onClick={() => edit({ mood: entry.mood === mood ? '' : mood })}
                            >
                              {mood}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="tj-field">
                        <label className="tj-label" htmlFor="tj-journal-body">
                          <span>旅途随笔</span>
                          <small>{entry.body.length.toLocaleString()} / {MAX_BODY.toLocaleString()}</small>
                        </label>
                        <div className="tj-writing-tools">
                          <button
                            type="button"
                            className="tj-small-btn"
                            disabled={!current.route.length}
                            onClick={() => insert(current.route.map(routeLine).join('\n'))}
                          >
                            <Icon name="pin" size={15} /> 插入今日路线
                          </button>
                          <button
                            type="button"
                            className="tj-small-btn"
                            disabled={!current.route.length}
                            onClick={() => routeSection.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'start',
                            })}
                          >
                            地名与作品引语 <Icon name="arrow" size={14} />
                          </button>
                        </div>
                        <textarea
                          key={`${current.key}-body`}
                          id="tj-journal-body"
                          ref={bodyInput}
                          className="tj-input tj-prose"
                          rows={8}
                          maxLength={MAX_BODY}
                          value={entry.body}
                          onChange={(event) => edit({ body: event.currentTarget.value })}
                          onBlur={storage.flush}
                        />
                      </div>

                      <label className="tj-field tj-moment">
                        <span className="tj-label">
                          <span>今日最佳瞬间</span>
                          <small>{entry.moment.length} / {MAX_MOMENT}</small>
                        </span>
                        <textarea
                          key={`${current.key}-moment`}
                          className="tj-input"
                          rows={2}
                          maxLength={MAX_MOMENT}
                          value={entry.moment}
                          onChange={(event) => edit({ moment: event.currentTarget.value })}
                          onBlur={storage.flush}
                        />
                      </label>
                    </section>

                    <section className="tj-section tj-stack">
                      <div className="tj-section-heading">
                        <div>
                          <div className="tj-kicker">FILM ROLL</div>
                          <h3>随行相片</h3>
                        </div>
                        <span className="tj-counter">{entry.photos.length} / {PHOTO_LIMIT}</span>
                      </div>
                      <input
                        ref={photoInput}
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        aria-label="从相册选择实拍图"
                        onChange={(event) => {
                          const files = Array.from(event.currentTarget.files ?? []);
                          event.currentTarget.value = '';
                          addPhotos(files);
                        }}
                      />

                      <div className="tj-photos">
                        {Array.from({ length: PHOTO_LIMIT }, (_, index) => {
                          const photo = entry.photos[index];
                          return photo ? (
                            <button
                              type="button"
                              className="tj-photo"
                              key={`${current.key}-frame-${index}`}
                              aria-label={`查看第 ${index + 1} 张相片`}
                              onClick={() => setSheet({ kind: 'photo', key: current.key, index, src: photo })}
                            >
                              <img src={photo} alt={`第 ${index + 1} 张随行相片`} />
                              <span>{pad(index + 1)}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="tj-photo tj-photo-empty"
                              key={`${current.key}-frame-${index}`}
                              aria-label={`添加第 ${index + 1} 张相片`}
                              onClick={() => photoInput.current?.click()}
                            >
                              <Icon name={index === entry.photos.length ? 'camera' : 'plus'} size={22} />
                              <span>{pad(index + 1)}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="tj-row tj-between">
                        <label className="tj-check">
                          <input
                            type="checkbox"
                            checked={compactUploads}
                            onChange={(event) => setCompactUploads(event.currentTarget.checked)}
                          />
                          省空间上传
                        </label>
                        <button
                          type="button"
                          className="tj-btn"
                          disabled={entry.photos.length >= PHOTO_LIMIT}
                          onClick={() => photoInput.current?.click()}
                        >
                          <Icon name="camera" /> 选择相片
                        </button>
                      </div>
                      <p className="tj-muted">
                        {compactUploads
                          ? '省空间模式适合长途旅行，每张相片控制在约 16 K 字符内。'
                          : '自动校正方向并压缩为 JPEG，最长边 1440 像素。'}
                        相片仅保存在本机，原图不会被改动。
                      </p>
                    </section>

                    <section className="tj-section tj-stack" ref={routeSection}>
                      <div className="tj-section-heading">
                        <div>
                          <div className="tj-kicker">ON THE ROUTE</div>
                          <h3>沿途拾记</h3>
                        </div>
                        <span className="tj-stamp-count">
                          朱印 {currentStats.stamps} / {currentStats.places}
                        </span>
                      </div>

                      {current.route.length ? (
                        <>
                          <p className="tj-muted">
                            点选地名、坐标或原文，即可写入正文光标所在处。
                          </p>
                          <ol className="tj-route">
                            {current.route.map((point, index) => {
                              const quote = quoteOf(point);
                              const position = coordinates(point.spot);
                              const stamp = point.stamp;
                              return (
                                <li key={`${point.item.poiId}-${index}`}>
                                  <div className="tj-route-number">{pad(index + 1)}</div>
                                  <div className="tj-route-content">
                                    <div className="tj-route-head">
                                      <div>
                                        <div className="tj-route-time">{point.item.timeSlot}</div>
                                        <strong>{pointName(point)}</strong>
                                      </div>
                                      {stamp && <span className="tj-small-seal">已盖印</span>}
                                    </div>

                                    {(point.spot?.city || position) && (
                                      <p className="tj-coordinate">
                                        {[point.spot?.city, position].filter(Boolean).join(' · ')}
                                      </p>
                                    )}
                                    {point.item.highlight && <p>{point.item.highlight}</p>}

                                    {point.spot?.works.length ? (
                                      <div className="tj-works">
                                        {point.spot.works.map((work) => (
                                          <span key={work.workId}>《{work.titleZh}》</span>
                                        ))}
                                      </div>
                                    ) : null}

                                    {point.spot?.suzuranMeta?.excerptQuote && (
                                      <blockquote className="tj-excerpt">
                                        {point.spot.suzuranMeta.excerptQuote}
                                        <cite>《铃兰》· {point.spot.suzuranMeta.chapter}</cite>
                                      </blockquote>
                                    )}

                                    {stamp && (
                                      <div className="tj-stamp-note">
                                        <strong>{stampName(stamp)}</strong>
                                        <span>{stampDate(stamp)}{stamp.weatherTag ? ` · ${stamp.weatherTag}` : ''}</span>
                                        {stamp.diaryNote && <p>{stamp.diaryNote}</p>}
                                      </div>
                                    )}

                                    <div className="tj-row tj-route-buttons">
                                      <button
                                        type="button"
                                        className="tj-small-btn"
                                        onClick={() => insert(pointName(point))}
                                      >
                                        <Icon name="plus" size={13} /> 地名
                                      </button>
                                      {position && (
                                        <button
                                          type="button"
                                          className="tj-small-btn"
                                          onClick={() => insert(`${pointName(point)}（${position}）`)}
                                        >
                                          坐标
                                        </button>
                                      )}
                                      {quote && (
                                        <button
                                          type="button"
                                          className="tj-small-btn"
                                          onClick={() => insert(quote.text)}
                                        >
                                          {quote.label}
                                        </button>
                                      )}
                                      {stamp && (
                                        <button
                                          type="button"
                                          className="tj-small-btn"
                                          onClick={() => insert(
                                            [
                                              `${stampName(stamp)} · ${pointName(point)} · ${stampDate(stamp)}`,
                                              stamp.diaryNote,
                                            ].filter(Boolean).join('\n'),
                                          )}
                                        >
                                          朱印手记
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        </>
                      ) : (
                        <p className="tj-note">
                          {current.plan
                            ? '这一天还没有安排巡礼地点。'
                            : '尚未载入这一天的路线。仍可独立记录日记、天气和相片。'}
                        </p>
                      )}

                      {hotelLine(current) && (
                        <div className="tj-hotel">
                          <div>
                            <div className="tj-kicker">STAY / 今夜入住</div>
                            <strong>{hotelLine(current)}</strong>
                          </div>
                          <button
                            type="button"
                            className="tj-small-btn"
                            onClick={() => insert(`今夜入住：${hotelLine(current)}`)}
                          >
                            写入日记
                          </button>
                        </div>
                      )}
                    </section>

                    <div className="tj-editor-footer">
                      <button
                        type="button"
                        className="tj-btn"
                        disabled={dayNumber === 1}
                        onClick={() => chooseDay(dayNumber - 1)}
                      >
                        <Icon name="left" size={16} /> 前一天
                      </button>
                      <button
                        type="button"
                        className="tj-btn tj-primary"
                        onClick={() => {
                          setSelected([dayNumber]);
                          chooseTab('export');
                        }}
                      >
                        导出本日
                      </button>
                      <button
                        type="button"
                        className="tj-btn"
                        disabled={dayNumber === 30}
                        onClick={() => chooseDay(dayNumber + 1)}
                      >
                        后一天 <Icon name="right" size={16} />
                      </button>
                    </div>
                  </main>
                </div>
              )}

              {tab === 'export' && (
                <main className="tj-workspace">
                  <div className="tj-page-title">
                    <div className="tj-kicker">THE JOURNAL PRESS</div>
                    <h2>把旅程装订成册</h2>
                    <p>{seasonTitle(volume)} · 所有排版与文件生成均在本机完成。</p>
                  </div>

                  <div className="tj-export-layout">
                    <section className="tj-card tj-stack tj-selection">
                      <div className="tj-section-heading">
                        <h3>选择日期</h3>
                        <span className="tj-counter">{selectedDays.length} 天</span>
                      </div>

                      <div className="tj-row">
                        <button type="button" className="tj-small-btn" onClick={() => setSelected([dayNumber])}>
                          本日
                        </button>
                        <button
                          type="button"
                          className="tj-small-btn"
                          disabled={!stats.written}
                          onClick={() => setSelected(volumeDays.filter((day) => hasEntry(day.entry)).map((day) => day.day))}
                        >
                          已写 {stats.written} 天
                        </button>
                        <button type="button" className="tj-small-btn" onClick={() => setSelected([...DAYS])}>
                          本季全选
                        </button>
                        <button type="button" className="tj-link" onClick={() => setSelected([])}>
                          清空
                        </button>
                      </div>

                      <DayGrid
                        days={volumeDays}
                        selected={selected}
                        multiple
                        onChoose={toggleSelected}
                      />

                      <div className="tj-legend">
                        <span><i />已写</span>
                        <span><i className="tj-dot-seal" />有朱印</span>
                      </div>

                      <div className="tj-selection-summary">
                        <div><strong>{selectedStats.written}</strong><span>篇日记</span></div>
                        <div><strong>{selectedStats.photos}</strong><span>张相片</span></div>
                        <div><strong>{selectedStats.stamps}</strong><span>枚朱印</span></div>
                      </div>
                      {selectedDays.length > 0 && selectedStats.planned < selectedDays.length && (
                        <p className="tj-note">
                          已选日期中有 {selectedDays.length - selectedStats.planned} 天未载入行程，将保留已有日记与相片。
                        </p>
                      )}
                    </section>

                    <div className="tj-stack">
                      <section className="tj-card tj-stack">
                        <div className="tj-export-heading">
                          <span className="tj-format">01</span>
                          <div>
                            <div className="tj-kicker">PNG / 2× RESOLUTION</div>
                            <h3>电影感图文长图</h3>
                          </div>
                        </div>
                        <p className="tj-description">
                          日期邮戳、胶片齿孔、旅途随笔、原比例相片与路线节点。输出宽度 1120 像素，超长内容自动分卷。
                        </p>
                        <button
                          type="button"
                          className="tj-btn tj-primary"
                          disabled={!selectedDays.length}
                          onClick={() => exportDrawing(selectedDays, false)}
                        >
                          <Icon name="image" /> 导出高清 PNG · {selectedDays.length} 天
                        </button>
                      </section>

                      <section className="tj-card tj-stack">
                        <div className="tj-export-heading">
                          <span className="tj-format">02</span>
                          <div>
                            <div className="tj-kicker">MARKDOWN / UTF-8</div>
                            <h3>完整 Markdown 游记</h3>
                          </div>
                        </div>
                        <p className="tj-description">
                          自动编排季节封面、每日标题、天气心情、住宿、坐标、相片与集章统计。
                        </p>
                        <label className="tj-check">
                          <input
                            type="checkbox"
                            checked={includePhotos}
                            onChange={(event) => setIncludePhotos(event.currentTarget.checked)}
                          />
                          在 Markdown 内嵌相片
                        </label>
                        {includePhotos && (
                          <p className="tj-muted">
                            使用离线图片引用。部分博客和笔记应用会限制 DataURL 图片，可关闭此项导出纯文字版。
                          </p>
                        )}
                        <div className="tj-row">
                          <button
                            type="button"
                            className="tj-btn tj-primary"
                            onClick={() => exportMarkdown(volumeDays)}
                          >
                            <Icon name="download" size={16} /> 本季 30 天
                          </button>
                          <button
                            type="button"
                            className="tj-btn"
                            onClick={() => exportMarkdown(days)}
                          >
                            冬夏 60 天
                          </button>
                          <button
                            type="button"
                            className="tj-btn"
                            disabled={!selectedDays.length}
                            onClick={() => exportMarkdown(selectedDays)}
                          >
                            精选 {selectedDays.length} 天
                          </button>
                        </div>
                      </section>

                      <section className="tj-card tj-stack">
                        <div className="tj-export-heading">
                          <span className="tj-format">03</span>
                          <div>
                            <div className="tj-kicker">A4 / PRINT-READY</div>
                            <h3>可打印旅行手账</h3>
                          </div>
                        </div>
                        <p className="tj-description">
                          独立封面、每日分章、清晰的路线索引和相片排版。支持系统打印及本机生成图像版 PDF。
                        </p>
                        <div className="tj-row">
                          <button
                            type="button"
                            className="tj-btn tj-primary"
                            disabled={!selectedDays.length}
                            onClick={() => setSheet({ kind: 'print', days: selectedDays })}
                          >
                            <Icon name="print" /> 打印预览
                          </button>
                          <button
                            type="button"
                            className="tj-btn"
                            disabled={!selectedDays.length}
                            onClick={() => exportDrawing(selectedDays, true)}
                          >
                            <Icon name="download" /> 离线 PDF
                          </button>
                        </div>
                      </section>
                    </div>
                  </div>
                </main>
              )}

              {tab === 'data' && (
                <main className="tj-workspace tj-data-workspace">
                  <div className="tj-page-title">
                    <div className="tj-kicker">PRIVATE ARCHIVE / OFFLINE</div>
                    <h2>日记与本机存档</h2>
                    <p>冬夏两卷分别记录，统一备份。日记不上传到网络。</p>
                  </div>

                  <div className="tj-stack">
                    <section className="tj-card tj-stack">
                      <div className="tj-section-heading">
                        <h3>我的六十天</h3>
                        <span className="tj-counter">{Object.keys(storage.entries).length} / 60</span>
                      </div>
                      <div className="tj-volume-summary">
                        {SEASONS.map((season) => {
                          const seasonStats = dayStats(days.filter((day) => day.season === season));
                          return (
                            <div key={season}>
                              <div className="tj-row">
                                <Icon name={season === 'winter' ? 'snow' : 'sun'} />
                                <strong>{seasonTitle(season)}</strong>
                              </div>
                              <p>{seasonStats.written} 篇日记 · {seasonStats.photos} 张相片</p>
                              <div className="tj-progress">
                                <i style={{ width: `${(seasonStats.written / 30) * 100}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div>
                        <div className="tj-row tj-between">
                          <strong>存储用量</strong>
                          <span className="tj-muted">
                            {(storageCharacters / 1_000_000).toFixed(2)} / 4.80 M 字符
                          </span>
                        </div>
                        <div
                          className={`tj-progress tj-storage-bar${storagePercent > 80 ? ' tj-storage-high' : ''}`}
                          role="progressbar"
                          aria-label="日记存储用量"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(storagePercent)}
                        >
                          <i style={{ width: `${storagePercent}%` }} />
                        </div>
                      </div>

                      <p className="tj-muted">
                        显示本机已写入的 JSON 字符数。浏览器实际容量还受设备和同一站点其他资料影响。
                        清除应用数据或卸载应用可能移除存档。
                      </p>

                      <div className="tj-row">
                        <button
                          type="button"
                          className="tj-btn"
                          disabled={!allPhotoCount}
                          onClick={optimizePhotos}
                        >
                          压缩相册 · {allPhotoCount} 张
                        </button>
                        <button
                          type="button"
                          className="tj-btn"
                          onClick={() => {
                            const issue = storage.flush();
                            if (issue) setNotice(ISSUE_TEXT[issue]);
                            else if (storage.current.current.issue) reloadLocal();
                            else setNotice('本机存档已保存。');
                          }}
                        >
                          <Icon name="check" /> 保存并检查
                        </button>
                      </div>
                    </section>

                    <section className="tj-card tj-stack">
                      <div className="tj-export-heading">
                        <span className="tj-format"><Icon name="backup" size={21} /></span>
                        <div>
                          <div className="tj-kicker">JSON / VERSION 1</div>
                          <h3>备份与恢复</h3>
                        </div>
                      </div>
                      <p className="tj-description">
                        备份包含全部日记、标签与压缩相片。行程和朱印继续由旅行应用管理，恢复日记不会改变它们。
                      </p>
                      <input
                        ref={backupInput}
                        type="file"
                        accept=".json,application/json,text/json"
                        hidden
                        aria-label="选择 JSON 日记备份"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = '';
                          if (file) importBackup(file);
                        }}
                      />
                      <div className="tj-row">
                        <button type="button" className="tj-btn tj-primary" onClick={backup}>
                          <Icon name="download" /> 导出 JSON
                        </button>
                        <button
                          type="button"
                          className="tj-btn"
                          onClick={() => backupInput.current?.click()}
                        >
                          从文件恢复
                        </button>
                      </div>

                      <details className="tj-details">
                        <summary>从复制的 JSON 内容恢复</summary>
                        <div className="tj-stack">
                          <textarea
                            ref={pastedBackup}
                            className="tj-input tj-code"
                            rows={5}
                            maxLength={MAX_BACKUP_BYTES}
                            aria-label="粘贴日记 JSON 内容"
                            spellCheck={false}
                          />
                          <button
                            type="button"
                            className="tj-btn"
                            onClick={() => {
                              const text = pastedBackup.current?.value.trim();
                              if (text) importBackup(text);
                              else setNotice('请先粘贴 JSON 内容。');
                            }}
                          >
                            检查备份内容
                          </button>
                        </div>
                      </details>
                    </section>

                    {storage.issue && (
                      <section className="tj-card tj-stack">
                        <h3>处理存档提示</h3>
                        <p className="tj-description">{ISSUE_TEXT[storage.issue]}</p>
                        <div className="tj-row">
                          <button type="button" className="tj-btn" onClick={reloadLocal}>
                            重新读取本机版本
                          </button>
                          {storage.raw !== undefined && storage.raw !== null && (
                            <button
                              type="button"
                              className="tj-btn"
                              onClick={() => {
                                const raw = storage.current.current.raw;
                                if (raw !== undefined && raw !== null) {
                                  present([
                                    textFile(
                                      `巡礼日记-原存档-${fileTime()}.json`,
                                      raw,
                                      'application/json;charset=utf-8',
                                    ),
                                  ]);
                                }
                              }}
                            >
                              导出原存档
                            </button>
                          )}
                          {(storage.issue === 'conflict' || storage.locked) && (
                            <button type="button" className="tj-btn tj-danger" onClick={replaceLocal}>
                              用当前内容覆盖本机
                            </button>
                          )}
                        </div>
                      </section>
                    )}
                  </div>
                </main>
              )}
            </div>

            {notice && !activeLayer && (
              <div className="tj-notice" role="status">
                <span>{notice}</span>
                <button
                  type="button"
                  className="tj-icon-btn"
                  aria-label="关闭提示"
                  onClick={() => setNotice('')}
                >
                  <Icon name="close" size={17} />
                </button>
              </div>
            )}
          </div>

          {activeLayer && (
            <div
              className="tj-shade"
              onClick={(event) => {
                event.stopPropagation();
                if (event.target === event.currentTarget && !busy) dismiss();
              }}
            >
              <div
                className={`tj-pop${sheet?.kind === 'print' && !busy ? ' tj-pop-print' : ''}`}
                role={sheet?.kind === 'confirm' && !busy ? 'alertdialog' : 'dialog'}
                aria-modal="true"
                aria-label={sheetTitle}
                tabIndex={-1}
              >
                <header className="tj-pop-head tj-no-print">
                  <h2>{sheetTitle}</h2>
                  <button
                    type="button"
                    className="tj-icon-btn"
                    aria-label={busy ? '停止操作' : '关闭当前面板'}
                    onClick={dismiss}
                  >
                    <Icon name="close" />
                  </button>
                </header>

                <div className="tj-pop-body">
                  {busy ? (
                    <div className="tj-working" aria-live="polite">
                      <div className="tj-spinner" aria-hidden="true" />
                      <strong>{busy}</strong>
                      <button type="button" className="tj-btn" onClick={cancelWork}>停止</button>
                    </div>
                  ) : sheet?.kind === 'files' ? (
                    <FileViewer files={sheet.files} requested={sheet.requested} />
                  ) : sheet?.kind === 'photo' ? (
                    <div className="tj-stack">
                      <img
                        className="tj-full-photo"
                        src={sheet.src}
                        alt={`随行相片 ${sheet.index + 1}`}
                      />
                      <div className="tj-row tj-between">
                        {sheet.index > 0 && (
                          <button
                            type="button"
                            className="tj-btn"
                            onClick={() => movePhotoFirst(sheet.key, sheet.index, sheet.src)}
                          >
                            设为首图
                          </button>
                        )}
                        <button
                          type="button"
                          className="tj-btn tj-danger"
                          onClick={() => removePhoto(sheet.key, sheet.index, sheet.src)}
                        >
                          <Icon name="trash" /> 移除相片
                        </button>
                      </div>
                    </div>
                  ) : sheet?.kind === 'restore' ? (
                    <div className="tj-stack">
                      <div className="tj-selection-summary">
                        <div><strong>{Object.keys(sheet.entries).length}</strong><span>篇日记</span></div>
                        <div><strong>{countPhotos(sheet.entries)}</strong><span>张相片</span></div>
                        <div>
                          <strong>
                            {Object.keys(sheet.entries).filter((key) => Boolean(storage.entries[key])).length}
                          </strong>
                          <span>个同日记录</span>
                        </div>
                      </div>
                      <p className="tj-description">
                        备份格式与相片已通过检查。合并会使用备份中的同日内容，并保留其他日期。整本替换会移除备份中没有的当前日记。
                      </p>
                      <div className="tj-row">
                        <button
                          type="button"
                          className="tj-btn tj-primary"
                          onClick={() => restore(sheet.entries, sheet.original, true)}
                        >
                          合并恢复
                        </button>
                        <button
                          type="button"
                          className="tj-btn tj-danger"
                          onClick={() => {
                            const incoming = sheet.entries;
                            const original = sheet.original;
                            setSheet({
                              kind: 'confirm',
                              title: '确认整本替换？',
                              description: `当前冬夏日记将替换为备份中的 ${Object.keys(incoming).length} 篇日记和 ${countPhotos(incoming)} 张相片。`,
                              action: '整本替换',
                              accept: () => restore(incoming, original, false),
                              offerBackup: true,
                            });
                          }}
                        >
                          整本替换
                        </button>
                      </div>
                    </div>
                  ) : sheet?.kind === 'confirm' ? (
                    <div className="tj-stack">
                      <p className="tj-description">{sheet.description}</p>
                      <div className="tj-row">
                        <button
                          type="button"
                          className="tj-btn"
                          onClick={() => setSheet(null)}
                        >
                          取消
                        </button>
                        {sheet.offerBackup && (
                          <button type="button" className="tj-btn" onClick={backup}>
                            先备份
                          </button>
                        )}
                        <button
                          type="button"
                          className="tj-btn tj-danger"
                          onClick={() => {
                            const accept = sheet.accept;
                            setSheet(null);
                            accept();
                          }}
                        >
                          {sheet.action}
                        </button>
                      </div>
                    </div>
                  ) : sheet?.kind === 'print' ? (
                    <PrintViewer
                      days={sheet.days}
                      onPDF={() => exportDrawing(sheet.days, true)}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

export function TravelJournalModal(props: TravelJournalModalProps) {
  const storage = useJournalStorage(props.isOpen);
  if (!props.isOpen || typeof document === 'undefined') return null;
  return (
    <JournalDesk
      key={`${props.season}-${validDay(props.activeDay)}`}
      {...props}
      storage={storage}
    />
  );
}

export default TravelJournalModal;

const JOURNAL_CSS = `
.tj-root {
  --tj-bg: #e8eff3;
  --tj-surface-base: #f9fbfc;
  --tj-panel: #ffffff;
  --tj-ink-base: #1d3545;
  --tj-muted: #546e7e;
  --tj-accent-base: #2d6484;
  --tj-on-accent: #ffffff;
  --tj-soft: #e2edf4;
  --tj-border: #cedde5;
  --tj-rule: #dbe6ec;
  --tj-verm: #ab403c;
  --tj-verm-soft: #fbeae7;
  --tj-gold: #9b712c;
  --tj-shadow: 0 24px 90px rgba(10,29,42,.28);
  --tj-surface: var(--tj-surface-base);
  --tj-accent: var(--tj-accent-base);
  --tj-ink: var(--tj-ink-base);
  --tj-radius: 16px;
  --tj-serif: "Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif;
  --tj-sans: -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;
  position: fixed;
  z-index: 2147483000;
  inset: var(--tj-top,0px) 0 auto;
  height: 100vh;
  height: var(--tj-vh,100dvh);
  width: 100%;
  max-width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  padding-top: max(24px,env(safe-area-inset-top));
  padding-bottom: max(24px,env(safe-area-inset-bottom));
  background: rgba(9,24,34,.56);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: var(--tj-ink);
  font: 400 14px/1.65 var(--tj-sans);
  letter-spacing: normal;
  text-align: left;
  text-transform: none;
  -webkit-text-size-adjust: 100%;
  color-scheme: light;
  isolation: isolate;
  overflow: hidden;
  overscroll-behavior: contain;
}
.tj-root[data-tj-season="summer"] {
  --tj-bg: #e9f0e8;
  --tj-surface-base: #fafbf5;
  --tj-panel: #fffef9;
  --tj-ink-base: #213d37;
  --tj-muted: #506f63;
  --tj-accent-base: #246d5b;
  --tj-soft: #e0eee5;
  --tj-border: #cbded3;
  --tj-rule: #dbe8dd;
  --tj-verm: #a94335;
  --tj-verm-soft: #f9ebe3;
  --tj-gold: #906529;
}
.tj-root[data-tj-mode="night"] {
  --tj-bg: #121f2b;
  --tj-surface-base: #192b39;
  --tj-panel: #203747;
  --tj-ink-base: #e7f1f7;
  --tj-muted: #aac1cf;
  --tj-accent-base: #9eccec;
  --tj-on-accent: #122e42;
  --tj-soft: #29475b;
  --tj-border: #395465;
  --tj-rule: #324a5b;
  --tj-verm: #ffaca4;
  --tj-verm-soft: #4b3035;
  --tj-gold: #e9c486;
  --tj-shadow: 0 24px 90px rgba(0,0,0,.46);
  color-scheme: dark;
}
.tj-root[data-tj-season="summer"][data-tj-mode="night"] {
  --tj-bg: #101f1e;
  --tj-surface-base: #172d2a;
  --tj-panel: #1d3933;
  --tj-ink-base: #e4f3eb;
  --tj-muted: #a9c9bc;
  --tj-accent-base: #96dcc1;
  --tj-on-accent: #10392e;
  --tj-soft: #284b41;
  --tj-border: #395b50;
  --tj-rule: #315047;
  --tj-verm: #ffae99;
  --tj-verm-soft: #4e322f;
  --tj-gold: #e9c586;
}
@supports (color: color-mix(in srgb, white 80%, black)) {
  .tj-root {
    --tj-surface: color-mix(in srgb,var(--tj-surface-base) 84%,var(--tj-host-surface,var(--tj-surface-base)));
    --tj-accent: color-mix(in srgb,var(--tj-accent-base) 84%,var(--tj-host-accent,var(--tj-accent-base)));
    --tj-ink: color-mix(in srgb,var(--tj-ink-base) 92%,var(--tj-host-text,var(--tj-ink-base)));
  }
}
.tj-root,.tj-root *,.tj-root *::before,.tj-root *::after {
  box-sizing: border-box;
}
.tj-root * {
  min-width: 0;
}
.tj-root [hidden] {
  display: none !important;
}
.tj-root h1,.tj-root h2,.tj-root h3,.tj-root p,.tj-root figure,
.tj-root blockquote,.tj-root ol,.tj-root ul {
  margin: 0;
  padding: 0;
}
.tj-root h1,.tj-root h2,.tj-root h3,
.tj-root p,.tj-root span,.tj-root strong,.tj-root small,.tj-root blockquote,
.tj-root li,.tj-root cite,.tj-root label {
  overflow-wrap: anywhere;
  word-break: normal;
}
.tj-root h1,.tj-root h2,.tj-root h3 {
  color: inherit;
  font-family: var(--tj-serif);
  font-weight: 700;
  line-height: 1.38;
  letter-spacing: .025em;
}
.tj-root h1 { font-size: 23px; }
.tj-root h2 { font-size: 25px; }
.tj-root h3 { font-size: 20px; }
.tj-root img {
  display: block;
  max-width: 100%;
  height: auto;
}
.tj-root svg {
  display: block;
  flex: none;
}
.tj-root button,.tj-root input,.tj-root textarea,.tj-root select {
  font: inherit;
  line-height: 1.5;
  color: inherit;
  letter-spacing: inherit;
  margin: 0;
}
.tj-root button {
  appearance: none;
  -webkit-appearance: none;
  background: none;
  border: 0;
  border-radius: 0;
  padding: 0;
  max-width: 100%;
  cursor: pointer;
  text-align: center;
  text-decoration: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color .16s ease,border-color .16s ease,color .16s ease,transform .16s ease;
}
.tj-root button:disabled {
  opacity: .43;
  cursor: default;
}
.tj-root button:focus-visible,.tj-root input:focus-visible,
.tj-root textarea:focus-visible,.tj-root summary:focus-visible {
  outline: 3px solid var(--tj-accent);
  outline-offset: 3px;
}
.tj-root button:not(:disabled):active { transform: translateY(1px); }
.tj-root .tj-window,.tj-root .tj-pop {
  outline: none;
}
.tj-root .tj-window {
  position: relative;
  width: min(1080px,100%);
  height: min(900px,100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--tj-bg);
  border: 1px solid var(--tj-border);
  border-radius: 25px;
  box-shadow: var(--tj-shadow);
  overflow: hidden;
}
.tj-root .tj-header,.tj-root .tj-nav,.tj-root .tj-pop-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--tj-surface);
}
.tj-root .tj-header {
  padding: 19px 26px 15px;
}
.tj-root .tj-brand,.tj-root .tj-header-right,.tj-root .tj-row,
.tj-root .tj-export-heading,.tj-root .tj-file-summary {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tj-root .tj-row {
  flex-wrap: wrap;
  gap: 9px;
}
.tj-root .tj-between { justify-content: space-between; }
.tj-root .tj-brand-icon,.tj-root .tj-format,.tj-root .tj-file-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 13px;
  background: var(--tj-soft);
  color: var(--tj-accent);
  font: 700 22px/1 var(--tj-serif);
}
.tj-root .tj-kicker {
  font-family: var(--tj-sans);
  font-size: 10px;
  font-weight: 700;
  line-height: 1.65;
  color: var(--tj-accent);
  letter-spacing: .15em;
}
.tj-root .tj-header-right { gap: 15px; }
.tj-root .tj-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--tj-muted);
  font-size: 12px;
  white-space: nowrap;
}
.tj-root .tj-status i,.tj-root .tj-legend i,.tj-root .tj-day-dots i {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tj-accent);
  flex: none;
}
.tj-root .tj-status-alert { color: var(--tj-verm); }
.tj-root .tj-status-alert i,.tj-root .tj-dot-seal { background: var(--tj-verm) !important; }
.tj-root .tj-icon-btn {
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  border: 1px solid var(--tj-border);
  background: var(--tj-panel);
  color: var(--tj-ink);
}
.tj-root .tj-nav {
  padding: 0 26px 14px;
  border-bottom: 1px solid var(--tj-border);
}
.tj-root .tj-season-switch,.tj-root .tj-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
}
.tj-root .tj-season-switch {
  padding: 3px;
  background: var(--tj-bg);
  border-radius: 13px;
}
.tj-root .tj-season-switch button,.tj-root .tj-tabs button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px;
  min-height: 37px;
  border-radius: 10px;
  color: var(--tj-muted);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}
.tj-root .tj-season-switch button[aria-pressed="true"] {
  background: var(--tj-accent);
  color: var(--tj-on-accent);
}
.tj-root .tj-tabs button[aria-pressed="true"] {
  background: var(--tj-soft);
  color: var(--tj-accent);
}
.tj-root .tj-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--tj-border) transparent;
  scroll-padding: 18px;
}
.tj-root .tj-layout {
  width: 100%;
  display: grid;
  grid-template-columns: 260px minmax(0,1fr);
  gap: 21px;
  align-items: start;
  padding: 22px 25px 28px;
}
.tj-root .tj-side,.tj-root .tj-card {
  background: var(--tj-surface);
  border: 1px solid var(--tj-border);
  border-radius: var(--tj-radius);
}
.tj-root .tj-side {
  padding: 17px;
  position: sticky;
  top: 18px;
}
.tj-root .tj-day-nav {
  display: flex;
  justify-content: space-between;
  gap: 5px;
  align-items: center;
}
.tj-root .tj-day-nav .tj-icon-btn {
  width: 36px;
  height: 36px;
  border-color: transparent;
  background: var(--tj-soft);
  color: var(--tj-accent);
}
.tj-root .tj-calendar-toggle {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 5px;
  min-height: 39px;
  color: var(--tj-accent);
  font-variant-numeric: tabular-nums;
}
.tj-root .tj-calendar-toggle strong {
  font-size: 17px;
  white-space: nowrap;
}
.tj-root .tj-calendar-toggle span {
  font-size: 12px;
  white-space: nowrap;
  color: var(--tj-muted);
}
.tj-root .tj-calendar-toggle svg:last-child { display: none; }
.tj-root .tj-calendar-panel {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.tj-root .tj-section-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--tj-accent);
  letter-spacing: .035em;
}
.tj-root .tj-progress {
  width: 100%;
  height: 5px;
  border-radius: 9px;
  overflow: hidden;
  background: var(--tj-rule);
}
.tj-root .tj-progress i {
  display: block;
  height: 100%;
  background: var(--tj-accent);
  border-radius: inherit;
  transition: width .25s ease;
}
.tj-root .tj-grid {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(6,minmax(0,1fr));
  gap: 6px;
}
.tj-root .tj-day {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 38px;
  aspect-ratio: .9;
  border: 1px solid var(--tj-border);
  background: var(--tj-panel);
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.tj-root .tj-day[aria-pressed="true"] {
  color: var(--tj-on-accent);
  background: var(--tj-accent);
  border-color: var(--tj-accent);
}
.tj-root .tj-day-dots {
  height: 5px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 3px;
  margin-top: 1px;
}
.tj-root .tj-day-dots i {
  width: 4px;
  height: 4px;
}
.tj-root .tj-day[aria-pressed="true"] .tj-day-dots i {
  background: var(--tj-on-accent);
}
.tj-root .tj-day[aria-pressed="true"] .tj-day-dots .tj-dot-seal {
  background: #ffbd9f !important;
  box-shadow: 0 0 0 .5px #9f493d;
}
.tj-root .tj-legend {
  display: flex;
  gap: 16px;
  align-items: center;
  font-size: 11px;
  color: var(--tj-muted);
}
.tj-root .tj-legend span { display: inline-flex; align-items: center; gap: 6px; }
.tj-root .tj-side-stats,.tj-root .tj-selection-summary {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 8px;
  background: var(--tj-soft);
  padding: 13px 8px;
  border-radius: 13px;
}
.tj-root .tj-side-stats div,.tj-root .tj-selection-summary div {
  display: grid;
  text-align: center;
  gap: 2px;
  color: var(--tj-muted);
  font-size: 12px;
}
.tj-root .tj-side-stats strong,.tj-root .tj-selection-summary strong {
  font: 700 25px/1.2 var(--tj-serif);
  color: var(--tj-accent);
}
.tj-root .tj-editor {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tj-root .tj-hero {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  min-height: 143px;
  padding: 20px 26px;
  overflow: hidden;
  background: var(--tj-surface);
  border: 1px solid var(--tj-border);
  border-radius: var(--tj-radius);
}
.tj-root .tj-hero::before {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: 5px;
  background: var(--tj-accent);
}
.tj-root .tj-landscape {
  position: absolute;
  display: block;
  width: 72%;
  max-width: 440px;
  bottom: 0;
  right: 0;
  pointer-events: none;
  color: var(--tj-accent);
  opacity: .66;
}
.tj-root .tj-hero-copy {
  position: relative;
  z-index: 1;
  max-width: calc(100% - 100px);
}
.tj-root .tj-hero h2 {
  margin-top: 5px;
  font-size: clamp(25px,3vw,37px);
  color: var(--tj-ink);
}
.tj-root .tj-hero p {
  margin-top: 4px;
  color: var(--tj-muted);
  font-size: 13px;
}
.tj-root .tj-seal {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  width: 85px;
  height: 85px;
  transform: rotate(-10deg);
  border: 2px solid currentColor;
  outline: 1px solid currentColor;
  outline-offset: -6px;
  border-radius: 50%;
  color: var(--tj-verm);
  font-family: var(--tj-serif);
  background: var(--tj-surface);
  line-height: 1.1;
}
.tj-root .tj-seal span {
  font: 700 9px/1.1 var(--tj-sans);
  letter-spacing: .11em;
}
.tj-root .tj-seal strong {
  display: block;
  padding: 1px 9px;
  margin: 4px 0;
  border-block: 1px solid currentColor;
  font: 700 27px/1.1 var(--tj-serif);
}
.tj-root .tj-plan-title {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 3px 6px;
  color: var(--tj-accent);
}
.tj-root .tj-plan-title svg { margin-top: 3px; }
.tj-root .tj-plan-title p { font-size: 12px; color: var(--tj-muted); }
.tj-root .tj-stack {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 16px;
}
.tj-root .tj-writing,.tj-root .tj-section,.tj-root .tj-card {
  padding: 22px;
  border: 1px solid var(--tj-border);
  background: var(--tj-surface);
  border-radius: var(--tj-radius);
}
.tj-root .tj-writing { gap: 21px; }
.tj-root .tj-section { scroll-margin-top: 15px; }
.tj-root .tj-field,.tj-root .tj-tag-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tj-root .tj-label,.tj-root .tj-section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.tj-root .tj-label {
  font-size: 14px;
  font-weight: 700;
}
.tj-root .tj-label small {
  font-size: 11px;
  font-weight: 400;
  color: var(--tj-muted);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.tj-root .tj-input {
  display: block;
  width: 100%;
  max-width: 100%;
  padding: 12px 14px;
  background-color: var(--tj-panel);
  border: 1px solid var(--tj-border);
  border-radius: 12px;
  font-size: 16px;
  color: var(--tj-ink);
  resize: vertical;
  overflow-wrap: anywhere;
  box-shadow: none;
  caret-color: var(--tj-accent);
}
.tj-root .tj-input:focus {
  border-color: var(--tj-accent);
  outline: 2px solid var(--tj-soft);
  outline-offset: 1px;
}
.tj-root .tj-title-input {
  border-width: 0 0 1px;
  border-radius: 0;
  background: transparent;
  font: 700 23px/1.6 var(--tj-serif);
  padding: 3px 2px 9px;
}
.tj-root .tj-input.tj-title-input:focus {
  outline: none;
}
.tj-root .tj-tags,.tj-root .tj-writing-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}
.tj-root .tj-tag {
  background: var(--tj-panel);
  border-radius: 22px;
  border: 1px solid var(--tj-border);
  color: var(--tj-muted);
  padding: 7px 15px;
  font-size: 13px;
  font-weight: 500;
  min-height: 36px;
}
.tj-root .tj-tag[aria-pressed="true"] {
  color: var(--tj-accent);
  border-color: var(--tj-accent);
  background: var(--tj-soft);
  font-weight: 700;
}
.tj-root .tj-prose {
  min-height: 255px;
  font: 400 17px/32px var(--tj-serif);
  padding: 9px 14px 13px;
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent 31px,
    var(--tj-rule) 31px,
    var(--tj-rule) 32px
  );
  background-position: 0 8px;
  background-attachment: local;
  white-space: pre-wrap;
  tab-size: 2;
}
.tj-root .tj-moment {
  border-inline-start: 3px solid var(--tj-accent);
  padding: 11px 14px 10px;
  border-radius: 0 12px 12px 0;
  background: var(--tj-soft);
}
.tj-root .tj-moment .tj-label { color: var(--tj-accent); }
.tj-root .tj-moment .tj-input {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  font: 600 18px/1.8 var(--tj-serif);
}
.tj-root .tj-moment .tj-input:focus { outline-offset: 3px; }
.tj-root .tj-btn,.tj-root .tj-small-btn,.tj-root .tj-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--tj-accent);
  font-size: 13px;
  line-height: 1.4;
  font-weight: 600;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.tj-root .tj-btn {
  min-height: 42px;
  padding: 10px 16px;
  background: var(--tj-panel);
  border: 1px solid var(--tj-border);
  border-radius: 12px;
}
.tj-root .tj-small-btn {
  padding: 7px 11px;
  min-height: 34px;
  background: var(--tj-soft);
  border-radius: 9px;
  font-size: 12px;
}
.tj-root .tj-link {
  font-size: 12px;
  padding: 4px 2px;
  min-height: 28px;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.tj-root .tj-primary {
  background: var(--tj-accent);
  border-color: var(--tj-accent);
  color: var(--tj-on-accent);
}
.tj-root .tj-danger {
  color: var(--tj-verm);
  background: var(--tj-verm-soft);
  border-color: var(--tj-verm);
}
.tj-root .tj-wide { width: 100%; }
.tj-root .tj-counter,.tj-root .tj-stamp-count,.tj-root .tj-small-seal {
  flex: none;
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--tj-accent);
  background: var(--tj-soft);
}
.tj-root .tj-stamp-count,.tj-root .tj-small-seal {
  color: var(--tj-verm);
  background: var(--tj-verm-soft);
}
.tj-root .tj-small-seal {
  padding: 3px 7px;
  border: 1px solid currentColor;
  border-radius: 5px;
  transform: rotate(-5deg);
  font-size: 11px;
}
.tj-root .tj-photos {
  display: grid;
  grid-template-columns: repeat(4,minmax(0,1fr));
  gap: 10px;
}
.tj-root .tj-photo {
  position: relative;
  overflow: hidden;
  display: grid;
  place-items: center;
  aspect-ratio: .89;
  width: 100%;
  background: var(--tj-soft);
  color: var(--tj-accent);
  border-radius: 10px;
  border: 3px solid var(--tj-panel);
  box-shadow: 0 0 0 1px var(--tj-border);
}
.tj-root .tj-photo img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tj-root .tj-photo span {
  position: absolute;
  bottom: 5px;
  left: 5px;
  font-size: 10px;
  line-height: 1;
  padding: 4px 5px;
  border-radius: 4px;
  background: rgba(13,31,37,.65);
  color: #fff;
  font-variant-numeric: tabular-nums;
}
.tj-root .tj-photo-empty {
  background: var(--tj-bg);
  border: 1px dashed var(--tj-border);
  box-shadow: none;
}
.tj-root .tj-photo-empty span {
  background: transparent;
  color: var(--tj-muted);
}
.tj-root .tj-muted,.tj-root .tj-note {
  color: var(--tj-muted);
  font-size: 12px;
  line-height: 1.75;
}
.tj-root .tj-note {
  padding: 11px 13px;
  background: var(--tj-soft);
  color: var(--tj-ink);
  border-radius: 10px;
}
.tj-root .tj-description {
  color: var(--tj-muted);
  line-height: 1.85;
  font-size: 14px;
}
.tj-root .tj-check {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  min-height: 32px;
  color: var(--tj-ink);
  font-size: 13px;
  cursor: pointer;
}
.tj-root .tj-check input {
  flex: none;
  appearance: auto;
  width: 18px;
  height: 18px;
  accent-color: var(--tj-accent);
  cursor: pointer;
}
.tj-root .tj-route {
  display: flex;
  flex-direction: column;
  list-style: none;
}
.tj-root .tj-route li {
  position: relative;
  display: grid;
  grid-template-columns: 31px minmax(0,1fr);
  gap: 12px;
  padding-bottom: 23px;
}
.tj-root .tj-route li:last-child { padding-bottom: 0; }
.tj-root .tj-route li:not(:last-child)::before {
  position: absolute;
  content: "";
  top: 34px;
  bottom: 3px;
  left: 15px;
  border-left: 1px dashed var(--tj-border);
}
.tj-root .tj-route-number {
  display: grid;
  place-items: center;
  width: 31px;
  height: 31px;
  border: 1px solid var(--tj-accent);
  border-radius: 50%;
  color: var(--tj-accent);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.tj-root .tj-route-content {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tj-root .tj-route-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
}
.tj-root .tj-route-head strong { font-size: 16px; }
.tj-root .tj-route-time {
  font-size: 11px;
  font-weight: 700;
  color: var(--tj-accent);
  font-variant-numeric: tabular-nums;
}
.tj-root .tj-route-content p {
  color: var(--tj-muted);
  font-size: 13px;
  line-height: 1.75;
}
.tj-root .tj-route-content .tj-coordinate {
  font-family: ui-monospace,SFMono-Regular,Consolas,monospace;
  font-size: 12px;
  color: var(--tj-accent);
}
.tj-root .tj-works {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 7px;
  font-size: 12px;
  color: var(--tj-muted);
}
.tj-root .tj-excerpt {
  padding: 9px 13px;
  border-left: 2px solid var(--tj-accent);
  color: var(--tj-accent);
  font: 400 15px/1.8 var(--tj-serif);
  white-space: pre-wrap;
}
.tj-root .tj-excerpt cite {
  display: block;
  font: 400 11px/1.6 var(--tj-sans);
  margin-top: 4px;
}
.tj-root .tj-stamp-note {
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: var(--tj-verm-soft);
  color: var(--tj-verm);
  border-radius: 9px;
  padding: 10px 12px;
  font-size: 12px;
}
.tj-root .tj-stamp-note p {
  color: var(--tj-ink);
  white-space: pre-wrap;
}
.tj-root .tj-route-buttons { gap: 6px; margin-top: 2px; }
.tj-root .tj-hotel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px dashed var(--tj-border);
}
.tj-root .tj-hotel .tj-small-btn { flex: none; }
.tj-root .tj-editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 3px 0 5px;
}
.tj-root .tj-workspace {
  max-width: 980px;
  width: 100%;
  margin: 0 auto;
  padding: 25px 26px 36px;
}
.tj-root .tj-page-title {
  margin-bottom: 21px;
}
.tj-root .tj-page-title h2 {
  margin: 3px 0 5px;
  font-size: 29px;
}
.tj-root .tj-page-title p {
  color: var(--tj-muted);
  font-size: 13px;
}
.tj-root .tj-export-layout {
  display: grid;
  grid-template-columns: minmax(265px,.86fr) minmax(0,1.4fr);
  align-items: start;
  gap: 18px;
}
.tj-root .tj-selection {
  position: sticky;
  top: 16px;
}
.tj-root .tj-selection .tj-day {
  min-height: 40px;
  aspect-ratio: 1;
}
.tj-root .tj-selection-summary {
  grid-template-columns: repeat(3,minmax(0,1fr));
  padding: 17px 8px;
}
.tj-root .tj-data-workspace { max-width: 760px; }
.tj-root .tj-volume-summary {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 12px;
}
.tj-root .tj-volume-summary > div {
  padding: 15px;
  border-radius: 12px;
  background: var(--tj-soft);
  color: var(--tj-accent);
}
.tj-root .tj-volume-summary p {
  font-size: 12px;
  margin: 6px 0 11px;
  color: var(--tj-muted);
}
.tj-root .tj-volume-summary .tj-progress { background: var(--tj-panel); }
.tj-root .tj-storage-bar { margin-top: 9px; height: 8px; }
.tj-root .tj-storage-high i { background: var(--tj-verm); }
.tj-root .tj-details {
  border-top: 1px solid var(--tj-border);
  padding-top: 12px;
  color: var(--tj-accent);
  font-size: 13px;
}
.tj-root .tj-details summary {
  cursor: pointer;
  font-weight: 600;
  padding: 5px 0;
}
.tj-root .tj-details .tj-stack { margin-top: 10px; }
.tj-root .tj-code {
  font-family: ui-monospace,SFMono-Regular,Consolas,monospace;
  font-size: 13px;
  word-break: break-all;
  overflow: auto;
  white-space: pre-wrap;
  min-height: 110px;
}
.tj-root .tj-warning,.tj-root .tj-notice {
  position: relative;
  z-index: 2;
  flex: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  line-height: 1.6;
  padding: 10px 24px;
}
.tj-root .tj-warning {
  color: var(--tj-verm);
  background: var(--tj-verm-soft);
  border-bottom: 1px solid var(--tj-border);
  max-height: 25vh;
  overflow-y: auto;
}
.tj-root .tj-warning .tj-link { color: inherit; flex: none; }
.tj-root .tj-notice {
  background: var(--tj-accent);
  color: var(--tj-on-accent);
  max-height: 26vh;
  overflow-y: auto;
}
.tj-root .tj-notice .tj-icon-btn {
  color: inherit;
  background: transparent;
  border: 0;
  width: 30px;
  height: 30px;
}
.tj-root .tj-shade {
  position: absolute;
  z-index: 5;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  padding-top: max(24px,env(safe-area-inset-top));
  padding-bottom: max(24px,env(safe-area-inset-bottom));
  background: rgba(7,21,29,.62);
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
}
.tj-root .tj-pop {
  display: flex;
  flex-direction: column;
  width: min(560px,100%);
  max-height: 100%;
  min-height: 0;
  background: var(--tj-surface);
  color: var(--tj-ink);
  border: 1px solid var(--tj-border);
  border-radius: 20px;
  box-shadow: var(--tj-shadow);
  overflow: hidden;
}
.tj-root .tj-pop-head {
  padding: 15px 20px;
  border-bottom: 1px solid var(--tj-border);
}
.tj-root .tj-pop-head h2 { font-size: 21px; }
.tj-root .tj-pop-body {
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 21px;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
.tj-root .tj-pop-print { width: min(920px,100%); }
.tj-root .tj-pop-print .tj-pop-body { background: var(--tj-bg); }
.tj-root .tj-print-tools {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 9px;
  padding-bottom: 17px;
}
.tj-root .tj-full-photo {
  width: 100%;
  max-height: 62vh;
  object-fit: contain;
  border-radius: 12px;
  background: var(--tj-bg);
}
.tj-root .tj-export-preview {
  width: 100%;
  height: auto;
  border: 1px solid var(--tj-border);
  border-radius: 7px;
  -webkit-touch-callout: default;
  user-select: auto;
}
.tj-root .tj-working {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  text-align: center;
  padding: 24px 3px;
}
.tj-root .tj-spinner {
  width: 36px;
  height: 36px;
  border: 3px solid var(--tj-border);
  border-top-color: var(--tj-accent);
  border-radius: 50%;
  animation: tj-journal-spin .85s linear infinite;
}
@keyframes tj-journal-spin {
  to { transform: rotate(360deg); }
}
.tj-root .tj-paper {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  color: #253b43;
  background: #fff;
  font: 400 15px/1.8 var(--tj-serif);
  color-scheme: light;
  --tj-accent: #375e6c;
  --tj-verm: #a7433b;
  --tj-surface: #fff;
}
.tj-root .tj-paper > section,.tj-root .tj-print-day {
  padding: clamp(20px,5vw,56px);
  border-bottom: 10px solid var(--tj-bg);
}
.tj-root .tj-print-cover {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 70px;
  min-height: 620px;
  overflow: hidden;
}
.tj-root .tj-print-cover .tj-landscape {
  position: relative;
  inset: auto;
  max-width: 100%;
  width: 100%;
  margin: 20px 0 0;
}
.tj-root .tj-print-kicker {
  font: 700 11px/1.5 var(--tj-sans);
  letter-spacing: .16em;
  color: #436979;
}
.tj-root .tj-print-season {
  font: 600 16px/1.5 var(--tj-sans);
  letter-spacing: .28em;
  color: #527382;
}
.tj-root .tj-print-cover h1 {
  font-size: clamp(35px,6vw,63px);
  letter-spacing: .1em;
  margin: 9px 0;
}
.tj-root .tj-print-subtitle {
  font-size: 17px;
  letter-spacing: .14em;
}
.tj-root .tj-print-cover-bottom {
  border-top: 1px solid #9eafb8;
  padding-top: 19px;
}
.tj-root .tj-print-cover-bottom strong { font-size: 24px; }
.tj-root .tj-print-day-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding-bottom: 20px;
  border-bottom: 2px solid #355b69;
}
.tj-root .tj-print-day h2 {
  margin: 6px 0;
  font-size: 29px;
}
.tj-root .tj-print-day h3 {
  font-size: 18px;
  margin: 21px 0 10px;
  padding-bottom: 7px;
  border-bottom: 1px solid #ccd7dc;
}
.tj-root .tj-print-day blockquote {
  margin: 20px 0;
  padding: 11px 18px;
  border-left: 3px solid #517887;
  font-size: 18px;
  white-space: pre-wrap;
}
.tj-root .tj-print-day blockquote small {
  display: block;
  font: 600 11px/1.8 var(--tj-sans);
  color: #527382;
  margin-bottom: 4px;
}
.tj-root .tj-print-prose {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 2;
  font-size: 16px;
}
.tj-root .tj-print-photos {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 13px;
}
.tj-root .tj-print-photos figure:only-child { grid-column: 1 / -1; }
.tj-root .tj-print-photos img {
  width: 100%;
  height: 210px;
  object-fit: contain;
  background: #f4f6f5;
}
.tj-root .tj-print-photos figure:only-child img { height: 300px; }
.tj-root .tj-print-photos figcaption {
  margin-top: 5px;
  color: #506873;
  font: 400 10px/1.5 var(--tj-sans);
  letter-spacing: .04em;
}
.tj-root .tj-print-route {
  list-style: decimal;
  padding-left: 22px;
}
.tj-root .tj-print-route li {
  padding: 9px 0;
  border-bottom: 1px dotted #aebfc5;
}
.tj-root .tj-print-route li span,.tj-root .tj-print-route li em {
  display: block;
  font: 400 12px/1.7 var(--tj-sans);
  color: #4c6876;
}
.tj-root .tj-print-route li em { color: #a7433b; }
.tj-root .tj-print-route li p { font-size: 13px; }
.tj-root .tj-print-day footer {
  margin-top: 26px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding-top: 13px;
  border-top: 1px solid #9eafb8;
  font: 400 11px/1.6 var(--tj-sans);
  color: #4c6876;
}
@media (hover:hover) {
  .tj-root .tj-btn:not(:disabled):not(.tj-primary):not(.tj-danger):hover,
  .tj-root .tj-icon-btn:not(:disabled):hover,
  .tj-root .tj-tag:not(:disabled):hover,
  .tj-root .tj-day:not(:disabled):not([aria-pressed="true"]):hover {
    background: var(--tj-soft);
    border-color: var(--tj-accent);
    color: var(--tj-accent);
  }
  .tj-root .tj-primary:not(:disabled):hover { filter: brightness(1.08); }
  .tj-root .tj-small-btn:not(:disabled):hover {
    background: var(--tj-accent);
    color: var(--tj-on-accent);
  }
  .tj-root .tj-link:hover { text-decoration-thickness: 2px; }
}
@media (max-width:850px) {
  .tj-root .tj-layout {
    grid-template-columns: 229px minmax(0,1fr);
    gap: 14px;
    padding: 15px;
  }
  .tj-root .tj-side { padding: 13px; }
  .tj-root .tj-grid { gap: 5px; }
  .tj-root .tj-day { min-height: 35px; font-size: 12px; }
  .tj-root .tj-writing,.tj-root .tj-section,.tj-root .tj-card { padding: 17px; }
  .tj-root .tj-export-layout { grid-template-columns: minmax(245px,.8fr) minmax(0,1.2fr); gap: 13px; }
  .tj-root .tj-workspace { padding: 20px 17px 30px; }
  .tj-root .tj-hero { padding: 19px; }
}
@media (max-width:700px) {
  .tj-root {
    padding: 0;
    align-items: stretch;
    background: var(--tj-bg);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .tj-root .tj-window {
    width: 100%;
    height: 100%;
    max-height: 100%;
    border-radius: 0;
    border: 0;
    box-shadow: none;
  }
  .tj-root .tj-header {
    padding: 12px 16px 10px;
    padding-top: max(12px,env(safe-area-inset-top));
    padding-left: max(16px,env(safe-area-inset-left));
    padding-right: max(16px,env(safe-area-inset-right));
  }
  .tj-root .tj-brand { gap: 9px; }
  .tj-root .tj-brand-icon { width: 38px; height: 38px; border-radius: 11px; }
  .tj-root h1 { font-size: 21px; }
  .tj-root .tj-brand .tj-kicker { font-size: 9px; letter-spacing: .1em; }
  .tj-root .tj-header-right { gap: 10px; }
  .tj-root .tj-status { font-size: 11px; gap: 5px; }
  .tj-root .tj-nav {
    padding: 0 14px 11px;
    padding-left: max(14px,env(safe-area-inset-left));
    padding-right: max(14px,env(safe-area-inset-right));
    gap: 8px;
  }
  .tj-root .tj-season-switch,.tj-root .tj-tabs { gap: 2px; }
  .tj-root .tj-season-switch button,.tj-root .tj-tabs button {
    font-size: 13px;
    gap: 4px;
    padding: 8px 10px;
    min-height: 38px;
  }
  .tj-root .tj-layout {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    padding: 12px;
    padding-left: max(12px,env(safe-area-inset-left));
    padding-right: max(12px,env(safe-area-inset-right));
    padding-bottom: max(22px,calc(env(safe-area-inset-bottom) + 12px));
    gap: 12px;
  }
  .tj-root .tj-side,.tj-root .tj-selection {
    position: static;
    width: 100%;
  }
  .tj-root .tj-side {
    padding: 8px 11px;
    border-radius: 13px;
  }
  .tj-root .tj-day-nav .tj-icon-btn { width: 39px; height: 39px; }
  .tj-root .tj-calendar-toggle {
    min-height: 40px;
    gap: 8px;
  }
  .tj-root .tj-calendar-toggle svg:last-child {
    display: block;
    transition: transform .15s ease;
  }
  .tj-root .tj-calendar-toggle[aria-expanded="true"] svg:last-child {
    transform: rotate(180deg);
  }
  .tj-root .tj-calendar-panel {
    margin: 12px 2px 6px;
    padding-top: 13px;
    border-top: 1px solid var(--tj-border);
  }
  .tj-root .tj-calendar-panel[data-open="no"] { display: none; }
  .tj-root .tj-grid { gap: 7px; }
  .tj-root .tj-day,.tj-root .tj-selection .tj-day {
    aspect-ratio: 1.1;
    min-height: 43px;
    font-size: 14px;
    border-radius: 10px;
  }
  .tj-root .tj-editor { gap: 12px; }
  .tj-root .tj-hero { min-height: 124px; padding: 17px 19px; }
  .tj-root .tj-hero-copy { max-width: calc(100% - 80px); }
  .tj-root .tj-hero h2 { font-size: 28px; }
  .tj-root .tj-hero .tj-landscape { width: 85%; opacity: .47; }
  .tj-root .tj-seal { width: 71px; height: 71px; }
  .tj-root .tj-seal strong { font-size: 22px; margin: 3px 0; }
  .tj-root .tj-seal span { font-size: 8px; }
  .tj-root .tj-plan-title { padding: 0 5px; }
  .tj-root .tj-writing,.tj-root .tj-section,.tj-root .tj-card {
    padding: 16px;
    border-radius: 15px;
  }
  .tj-root .tj-writing { gap: 19px; }
  .tj-root .tj-tag { min-height: 38px; padding: 7px 13px; }
  .tj-root .tj-input { font-size: 16px; }
  .tj-root .tj-title-input { font-size: 21px; }
  .tj-root .tj-prose { font-size: 17px; min-height: 230px; padding-inline: 11px; }
  .tj-root .tj-moment .tj-input { font-size: 17px; }
  .tj-root .tj-small-btn { min-height: 37px; }
  .tj-root .tj-btn { min-height: 44px; padding: 10px 13px; }
  .tj-root .tj-photos { gap: 7px; }
  .tj-root .tj-photo { border-width: 2px; }
  .tj-root .tj-photo-empty { border-width: 1px; }
  .tj-root .tj-photo span { font-size: 9px; bottom: 3px; left: 3px; }
  .tj-root .tj-route li { grid-template-columns: 28px minmax(0,1fr); gap: 9px; }
  .tj-root .tj-route-number { width: 28px; height: 28px; font-size: 11px; }
  .tj-root .tj-route li:not(:last-child)::before { left: 13px; }
  .tj-root .tj-route-head strong { font-size: 15px; }
  .tj-root .tj-route-content .tj-coordinate { font-size: 11px; }
  .tj-root .tj-hotel { flex-wrap: wrap; }
  .tj-root .tj-editor-footer .tj-btn { font-size: 12px; padding: 10px 12px; }
  .tj-root .tj-workspace {
    padding: 19px 12px 25px;
    padding-left: max(12px,env(safe-area-inset-left));
    padding-right: max(12px,env(safe-area-inset-right));
    padding-bottom: max(25px,calc(env(safe-area-inset-bottom) + 12px));
  }
  .tj-root .tj-page-title { padding: 0 5px; margin-bottom: 15px; }
  .tj-root .tj-page-title h2 { font-size: 25px; }
  .tj-root .tj-export-layout {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
  }
  .tj-root .tj-export-layout > .tj-stack { gap: 14px; }
  .tj-root .tj-volume-summary { gap: 9px; }
  .tj-root .tj-volume-summary > div { padding: 12px; }
  .tj-root .tj-volume-summary .tj-row { gap: 6px; }
  .tj-root .tj-warning,.tj-root .tj-notice {
    padding: 9px 14px;
    font-size: 12px;
    gap: 8px;
  }
  .tj-root .tj-notice { padding-bottom: max(9px,env(safe-area-inset-bottom)); }
  .tj-root .tj-shade {
    padding: 13px;
    padding-top: max(13px,env(safe-area-inset-top));
    padding-bottom: max(13px,env(safe-area-inset-bottom));
  }
  .tj-root .tj-pop { max-height: 100%; border-radius: 17px; }
  .tj-root .tj-pop-head { padding: 12px 15px; }
  .tj-root .tj-pop-head h2 { font-size: 19px; }
  .tj-root .tj-pop-body { padding: 16px; }
  .tj-root .tj-pop-print .tj-pop-body { padding: 10px; }
  .tj-root .tj-print-cover { min-height: 455px; gap: 40px; }
  .tj-root .tj-print-day-header { gap: 9px; }
  .tj-root .tj-print-day h2 { font-size: 22px; }
  .tj-root .tj-print-photos img { height: 145px; }
  .tj-root .tj-print-photos figure:only-child img { height: 220px; }
  .tj-root .tj-print-photos { gap: 8px; }
}
@media (max-width:380px) {
  .tj-root .tj-header { padding-inline: 12px; }
  .tj-root .tj-header-right { gap: 7px; }
  .tj-root .tj-brand .tj-kicker { font-size: 8px; letter-spacing: .07em; }
  .tj-root .tj-nav { padding-inline: 11px; }
  .tj-root .tj-tabs button { padding-inline: 8px; }
  .tj-root .tj-tabs button svg { display: none; }
  .tj-root .tj-season-switch button { padding-inline: 10px; }
  .tj-root .tj-tag { padding-inline: 11px; }
  .tj-root .tj-day,.tj-root .tj-selection .tj-day { min-height: 39px; }
  .tj-root .tj-grid { gap: 5px; }
  .tj-root .tj-writing,.tj-root .tj-section,.tj-root .tj-card { padding: 14px; }
  .tj-root .tj-editor-footer { gap: 5px; }
  .tj-root .tj-editor-footer .tj-btn { padding-inline: 8px; }
}
@media (max-width:320px) {
  .tj-root .tj-brand-icon,.tj-root .tj-status i { display: none; }
  .tj-root .tj-brand .tj-kicker { display: none; }
  .tj-root .tj-day,.tj-root .tj-selection .tj-day { min-height: 35px; font-size: 12px; }
  .tj-root .tj-season-switch button svg { display: none; }
  .tj-root .tj-header,.tj-root .tj-nav { gap: 5px; }
  .tj-root .tj-volume-summary { grid-template-columns: minmax(0,1fr); }
}
@media (max-height:530px) and (orientation:landscape) {
  .tj-root { padding-block: 0; }
  .tj-root .tj-window { border-radius: 0; }
  .tj-root .tj-header { padding-block: 7px; }
  .tj-root .tj-brand .tj-kicker { display: none; }
  .tj-root .tj-nav { padding-bottom: 7px; }
  .tj-root .tj-side,.tj-root .tj-selection { position: static; }
}
@media (prefers-reduced-motion:reduce) {
  .tj-root *,.tj-root *::before,.tj-root *::after {
    transition: none !important;
    animation-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

const PRINT_CSS = `
@page {
  size: A4 portrait;
  margin: 16mm 16mm 18mm;
}
@media print {
  html,body {
    width: auto !important;
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    overflow: visible !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    color: #182e35 !important;
    position: static !important;
    transform: none !important;
  }
  body > *:not(.tj-root) {
    display: none !important;
  }
  .tj-root,.tj-root .tj-shade,.tj-root .tj-pop,.tj-root .tj-pop-body {
    display: block !important;
    position: static !important;
    inset: auto !important;
    width: auto !important;
    max-width: none !important;
    height: auto !important;
    max-height: none !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    overflow: visible !important;
    transform: none !important;
    filter: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    color: #182e35 !important;
    isolation: auto !important;
    visibility: visible !important;
    contain: none !important;
  }
  .tj-root .tj-window,.tj-root .tj-no-print,.tj-root button,
  .tj-root input,.tj-root textarea {
    display: none !important;
  }
  .tj-root .tj-paper,.tj-root .tj-paper * {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
    color-scheme: light;
  }
  .tj-root .tj-paper {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    background: #fff !important;
    color: #182e35 !important;
    font-size: 11pt;
    line-height: 1.8;
  }
  .tj-root .tj-paper > section,.tj-root .tj-print-day {
    padding: 0 !important;
    border-bottom: none !important;
    margin: 0 !important;
    overflow: visible !important;
  }
  .tj-root .tj-print-cover {
    display: flex !important;
    flex-direction: column !important;
    justify-content: space-between !important;
    min-height: 235mm !important;
    gap: 14mm !important;
    padding-block: 8mm !important;
    page-break-after: always;
    break-after: page;
  }
  .tj-root .tj-print-cover h1 { font-size: 42pt; }
  .tj-root .tj-print-cover .tj-landscape {
    width: 100% !important;
    max-height: 74mm;
  }
  .tj-root .tj-print-day + .tj-print-day {
    page-break-before: always;
    break-before: page;
  }
  .tj-root .tj-print-day-header,
  .tj-root .tj-print-day h3,
  .tj-root .tj-print-day h2,
  .tj-root .tj-print-day header {
    page-break-after: avoid;
    break-after: avoid-page;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .tj-root .tj-print-day h2 { font-size: 23pt; }
  .tj-root .tj-print-day h3 { font-size: 14pt; margin-top: 8mm; }
  .tj-root .tj-print-prose {
    white-space: pre-wrap !important;
    overflow-wrap: anywhere !important;
    font-size: 11.5pt;
    line-height: 1.95;
    widows: 3;
    orphans: 3;
  }
  .tj-root .tj-print-day p,.tj-root .tj-print-day blockquote {
    widows: 3;
    orphans: 3;
  }
  .tj-root .tj-print-day blockquote,
  .tj-root .tj-print-photos figure,
  .tj-root .tj-print-route li,
  .tj-root .tj-print-hotel,
  .tj-root .tj-print-day footer {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .tj-root .tj-print-photos {
    display: grid !important;
    grid-template-columns: repeat(2,minmax(0,1fr)) !important;
    gap: 4mm !important;
  }
  .tj-root .tj-print-photos img {
    height: 60mm !important;
    max-width: 100% !important;
    object-fit: contain !important;
    background: #f5f6f5 !important;
  }
  .tj-root .tj-print-photos figure:only-child img { height: 88mm !important; }
  .tj-root .tj-print-day footer {
    margin-top: 8mm;
    font-size: 9pt;
  }
  .tj-root .tj-print-day .tj-seal {
    width: 22mm;
    height: 22mm;
    color: #a43f36 !important;
    background: #fff !important;
  }
}
`;
